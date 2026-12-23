import { describe, expect, it } from 'vitest';

import {
  defineGame,
  resolveSettings,
  type GameDefinition,
  type GameSetting,
  type PlayerRef,
  type Scores,
} from './contract';

/**
 * A tiny game used only here: each round is `{ points: Record<id, number> }`,
 * totals are sums, highest total wins. It records the order its functions run
 * so the test can assert `evaluate` calls them as validate → score → totals →
 * winners (research D2).
 */
interface PointsRound {
  readonly points: Readonly<Record<string, number>>;
}

function makeGame(overrides: Partial<GameDefinition<PointsRound>> = {}) {
  const calls: string[] = [];

  const definition: GameDefinition<PointsRound> = {
    id: 'tiny-game',
    name: 'Jogo Pequeno',
    minPlayers: 2,
    maxPlayers: 4,
    validateRound: (input, players) => {
      calls.push('validate');
      if (typeof input !== 'object' || input === null || !('points' in input)) {
        return { ok: false, reasons: [{ code: 'not_an_object', message: 'Rodada inválida.' }] };
      }
      const { points } = input;
      if (typeof points !== 'object' || points === null) {
        return { ok: false, reasons: [{ code: 'not_an_object', message: 'Rodada inválida.' }] };
      }
      const record: Record<string, number> = {};
      for (const player of players) {
        const value: unknown = Reflect.get(points, player.id);
        if (typeof value !== 'number') {
          return {
            ok: false,
            reasons: [{ code: 'missing_player', message: `Faltam pontos de ${player.name}.` }],
          };
        }
        record[player.id] = value;
      }
      return { ok: true, round: { points: record } };
    },
    scoreRound: (round) => {
      calls.push('score');
      return round.points;
    },
    computeTotals: (roundScores, players) => {
      calls.push('totals');
      const totals: Record<string, number> = {};
      for (const player of players) {
        totals[player.id] = roundScores.reduce((sum, scores) => sum + (scores[player.id] ?? 0), 0);
      }
      return totals;
    },
    resolveWinners: (totals, players) => {
      calls.push('winners');
      const best = Math.max(...players.map((player) => totals[player.id] ?? 0));
      return players.filter((player) => totals[player.id] === best).map((player) => player.id);
    },
    RoundEntry: () => null,
    ...overrides,
  };

  return { game: defineGame(definition), calls };
}

const players: readonly PlayerRef[] = [
  { id: 'p1', name: 'Ana' },
  { id: 'p2', name: 'Bia' },
];

describe('defineGame', () => {
  it('exposes the static fields', () => {
    const { game } = makeGame();

    expect(game).toMatchObject({
      id: 'tiny-game',
      name: 'Jogo Pequeno',
      minPlayers: 2,
      maxPlayers: 4,
    });
  });

  describe('validateRound', () => {
    it('accepts a valid round without exposing the typed round', () => {
      const { game } = makeGame();

      expect(game.validateRound({ points: { p1: 10, p2: 20 } }, players)).toEqual({ ok: true });
    });

    it("returns the game's reasons unchanged", () => {
      const { game } = makeGame();

      expect(game.validateRound({ points: { p1: 10 } }, players)).toEqual({
        ok: false,
        reasons: [{ code: 'missing_player', message: 'Faltam pontos de Bia.' }],
      });
    });
  });

  describe('evaluate', () => {
    it('returns round scores in order, totals, and winners', () => {
      const { game } = makeGame();

      const evaluation = game.evaluate(
        [{ points: { p1: 10, p2: 20 } }, { points: { p1: 30, p2: 5 } }],
        players,
        {},
      );

      expect(evaluation).toEqual({
        ok: true,
        roundScores: [
          { p1: 10, p2: 20 },
          { p1: 30, p2: 5 },
        ],
        totals: { p1: 40, p2: 25 },
        winners: ['p1'],
        positions: { p1: 1, p2: 2 },
      });
    });

    it('calls the rule functions in the order validate → score → totals → winners', () => {
      const { game, calls } = makeGame();

      game.evaluate([{ points: { p1: 1, p2: 2 } }], players, {});

      // The second 'winners' is the peel that places the remaining player
      // (spec 003, research D2).
      expect(calls).toEqual(['validate', 'score', 'totals', 'winners', 'winners']);
    });

    it('rejects at the first invalid stored round, with its index and reasons', () => {
      const { game } = makeGame();

      const evaluation = game.evaluate(
        [{ points: { p1: 1, p2: 2 } }, { points: { p1: 3 } }, 'garbage'],
        players,
        {},
      );

      expect(evaluation).toEqual({
        ok: false,
        roundIndex: 1,
        reasons: [{ code: 'missing_player', message: 'Faltam pontos de Bia.' }],
      });
    });

    it('makes every player a winner when there are no rounds (FR-004)', () => {
      // A lowest-wins game whose totals start above zero for one player would
      // otherwise pick a single winner from no play at all.
      const { game } = makeGame({
        computeTotals: (_scores, ps) => Object.fromEntries(ps.map((p, i) => [p.id, i])),
        resolveWinners: () => ['p1'],
      });

      const evaluation = game.evaluate([], players, {});

      expect(evaluation).toMatchObject({
        ok: true,
        winners: ['p1', 'p2'],
        positions: { p1: 1, p2: 1 },
      });
    });
  });

  describe('positions (spec 003, research D2)', () => {
    const four: readonly PlayerRef[] = [
      { id: 'p1', name: 'Ana' },
      { id: 'p2', name: 'Bia' },
      { id: 'p3', name: 'Caio' },
      { id: 'p4', name: 'Duda' },
    ];
    const round = (p1: number, p2: number, p3: number, p4: number) => ({
      points: { p1, p2, p3, p4 },
    });

    it('ranks every player by peeling the winners (normal case)', () => {
      const { game } = makeGame();

      expect(game.evaluate([round(30, 10, 20, 0)], four, {})).toMatchObject({
        positions: { p1: 1, p3: 2, p2: 3, p4: 4 },
      });
    });

    it('shares a position on a tie without skipping the next one (1, 1, 2)', () => {
      const { game } = makeGame();

      expect(game.evaluate([round(30, 30, 10, 20)], four, {})).toMatchObject({
        positions: { p1: 1, p2: 1, p4: 2, p3: 3 },
      });
    });

    it('ranks 4, 4, 3, 3, 2 as 1, 1, 2, 2, 3 (dense ranking)', () => {
      const { game } = makeGame();
      const five: readonly PlayerRef[] = [...four, { id: 'p5', name: 'Eva' }];

      expect(
        game.evaluate([{ points: { p1: 4, p2: 4, p3: 3, p4: 3, p5: 2 } }], five, {}),
      ).toMatchObject({
        positions: { p1: 1, p2: 1, p3: 2, p4: 2, p5: 3 },
      });
    });

    it('puts everyone in first place when every total ties', () => {
      const { game } = makeGame();

      expect(game.evaluate([round(5, 5, 5, 5)], four, {})).toMatchObject({
        positions: { p1: 1, p2: 1, p3: 1, p4: 1 },
      });
    });

    it('follows the game when the lowest total wins', () => {
      const { game } = makeGame({
        resolveWinners: (totals, ps) => {
          const best = Math.min(...ps.map((p) => totals[p.id] ?? 0));
          return ps.filter((p) => totals[p.id] === best).map((p) => p.id);
        },
      });

      expect(game.evaluate([round(30, 10, 20, -5)], four, {})).toMatchObject({
        winners: ['p4'],
        positions: { p4: 1, p2: 2, p3: 3, p1: 4 },
      });
    });

    it('passes the round scores to resolveWinners on every peel', () => {
      const seen: (readonly Scores[] | undefined)[] = [];
      const { game } = makeGame({
        resolveWinners: (totals, ps, roundScores) => {
          seen.push(roundScores);
          const best = Math.max(...ps.map((p) => totals[p.id] ?? 0));
          return ps.filter((p) => totals[p.id] === best).map((p) => p.id);
        },
      });

      const evaluation = game.evaluate([round(1, 2, 3, 4), round(0, 0, 0, 1)], four, {});
      expect(seen).toHaveLength(4);
      for (const roundScores of seen) {
        expect(roundScores).toEqual([
          { p1: 1, p2: 2, p3: 3, p4: 4 },
          { p1: 0, p2: 0, p3: 0, p4: 1 },
        ]);
      }
      expect(evaluation).toMatchObject({ positions: { p4: 1, p3: 2, p2: 3, p1: 4 } });
    });

    it.each([
      ['an empty list', () => []],
      ['an id outside the remaining players', () => ['intruder']],
    ])('throws when resolveWinners returns %s while peeling', (_label, winners) => {
      const { game } = makeGame({ resolveWinners: winners });

      expect(() => game.evaluate([round(1, 2, 3, 4)], four, {})).toThrow(/game contract/);
    });
  });

  describe('RoundEntry (spec 003, FR-009)', () => {
    it('defineGame throws when RoundEntry is not a component', () => {
      // A broken import can reach defineGame without a component at run time,
      // whatever the types say; the check catches it at module load.
      const overrides: Partial<GameDefinition<PointsRound>> = { RoundEntry: () => null };
      Reflect.set(overrides, 'RoundEntry', undefined);

      expect(() => makeGame(overrides)).toThrow(/RoundEntry/);
    });

    it('passes the round entry through unchanged', () => {
      const RoundEntry = () => null;
      const { game } = makeGame({ RoundEntry });

      expect(game.RoundEntry).toBe(RoundEntry);
    });
  });

  describe('Icon (spec 006, contracts/game-icon.md)', () => {
    it('passes an icon through unchanged', () => {
      const Icon = () => null;
      const { game } = makeGame({ Icon });

      expect(game.Icon).toBe(Icon);
    });

    it('leaves it undefined when the game declares none', () => {
      expect(makeGame().game.Icon).toBeUndefined();
    });

    it('throws when an icon is present and not a component', () => {
      const overrides: Partial<GameDefinition<PointsRound>> = {};
      Reflect.set(overrides, 'Icon', 'cards');

      expect(() => makeGame(overrides)).toThrow(/Icon/);
    });
  });

  describe('unit (spec 007 FR-003, contracts/game-contract-rev4.md)', () => {
    it('passes a unit through unchanged', () => {
      const unit = { one: 'vida', other: 'vidas' };
      expect(makeGame({ unit }).game.unit).toBe(unit);
    });

    it('leaves it undefined when the game declares none', () => {
      expect(makeGame().game.unit).toBeUndefined();
    });

    it.each([
      ['a string', 'vidas'],
      ['an empty one', { one: '', other: 'vidas' }],
      ['a missing other', { one: 'vida' }],
    ])('throws for %s', (_label, unit) => {
      const overrides: Partial<GameDefinition<PointsRound>> = {};
      Reflect.set(overrides, 'unit', unit);

      expect(() => makeGame(overrides)).toThrow(/unit/);
    });
  });

  describe('settings (rev5, spec 011 FR-001, FR-003)', () => {
    const lives: GameSetting = { id: 'x', label: 'Vidas iniciais', min: 1, max: 10, initial: 5 };

    it('passes the declared settings through', () => {
      expect(makeGame({ settings: [lives] }).game.settings).toEqual([lives]);
    });

    it('is an empty list when the game declares none', () => {
      expect(makeGame().game.settings).toEqual([]);
    });

    it.each([
      ['an empty id', [{ ...lives, id: '' }]],
      ['an empty label', [{ ...lives, label: '' }]],
      ['a duplicate id', [lives, { ...lives, label: 'Outra' }]],
      ['a non-integer min', [{ ...lives, min: 1.5 }]],
      ['a non-integer max', [{ ...lives, max: 9.5 }]],
      ['a non-integer initial', [{ ...lives, initial: 4.5 }]],
      ['min above max', [{ ...lives, min: 6, max: 4 }]],
      ['initial below min', [{ ...lives, initial: 0 }]],
      ['initial above max', [{ ...lives, initial: 11 }]],
    ])('defineGame throws for %s', (_label, settings) => {
      expect(() => makeGame({ settings })).toThrow(/setting/);
    });

    it('gives computeTotals the chosen value, and the default for a missing key', () => {
      const { game } = makeGame({
        settings: [lives],
        computeTotals: (_scores, ps, settings) =>
          Object.fromEntries(ps.map((p) => [p.id, settings?.x ?? 0])),
      });

      expect(game.evaluate([], players, { x: 3 })).toMatchObject({ totals: { p1: 3, p2: 3 } });
      expect(game.evaluate([], players, {})).toMatchObject({ totals: { p1: 5, p2: 5 } });
    });
  });

  describe('resolveSettings (rev5, spec 011 FR-010, FR-011)', () => {
    const declared: readonly GameSetting[] = [
      { id: 'x', label: 'Vidas iniciais', min: 1, max: 10, initial: 5 },
      { id: 'y', label: 'Outra', min: 0, max: 2, initial: 0 },
    ];

    it('returns the defaults when nothing is stored', () => {
      expect(resolveSettings(declared, undefined)).toEqual({ x: 5, y: 0 });
    });

    it('keeps stored values and fills a missing key with its default', () => {
      expect(resolveSettings(declared, { x: 3 })).toEqual({ x: 3, y: 0 });
    });

    it('drops keys the game does not declare', () => {
      expect(resolveSettings(declared, { x: 10, z: 9 })).toEqual({ x: 10, y: 0 });
    });

    it('returns an empty record for a game without settings', () => {
      expect(resolveSettings([], undefined)).toEqual({});
    });

    it.each([
      ['a number', 3],
      ['null', null],
      ['an array', [3]],
      ['a fraction', { x: 0.5 }],
      ['a value below min', { x: 0 }],
      ['a value above max', { x: 11 }],
      ['a string', { x: '3' }],
    ])('returns null for %s', (_label, stored) => {
      expect(resolveSettings(declared, stored)).toBeNull();
    });
  });

  describe('programming errors (FR-009a)', () => {
    it.each([
      ['a non-integer minPlayers', { minPlayers: 1.5 }],
      ['a non-integer maxPlayers', { maxPlayers: 3.5 }],
      ['minPlayers below 1', { minPlayers: 0 }],
      ['minPlayers above maxPlayers', { minPlayers: 5, maxPlayers: 4 }],
      ['an id that is not kebab-case', { id: 'Tiny_Game' }],
      ['an id with a trailing hyphen', { id: 'tiny-' }],
    ])('defineGame throws for %s', (_label, override) => {
      expect(() => makeGame(override)).toThrow();
    });

    const badScores: [string, (ps: readonly PlayerRef[]) => Scores][] = [
      ['a non-integer score', () => ({ p1: 1.5, p2: 0 })],
      ['a non-finite score', () => ({ p1: Number.POSITIVE_INFINITY, p2: 0 })],
      ['a missing player', () => ({ p1: 1 })],
      ['an id that is not in the match', () => ({ p1: 1, p2: 2, intruder: 3 })],
    ];

    it.each(badScores)('evaluate throws when scoreRound returns %s (FR-001a)', (_label, score) => {
      const { game } = makeGame({ scoreRound: (_round, ps) => score(ps) });

      expect(() => game.evaluate([{ points: { p1: 1, p2: 2 } }], players, {})).toThrow();
    });

    it.each(badScores)(
      'evaluate throws when computeTotals returns %s (FR-001a)',
      (_label, score) => {
        const { game } = makeGame({ computeTotals: (_scores, ps) => score(ps) });

        expect(() => game.evaluate([{ points: { p1: 1, p2: 2 } }], players, {})).toThrow();
      },
    );

    it('throws when a game rejects with an empty reasons list (FR-003)', () => {
      const { game } = makeGame({ validateRound: () => ({ ok: false, reasons: [] }) });

      expect(() => game.validateRound({}, players)).toThrow();
      expect(() => game.evaluate([{}], players, {})).toThrow();
    });
  });
});
