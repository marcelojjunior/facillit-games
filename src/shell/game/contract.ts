/**
 * The game contract (constitution Principles II, III, V).
 *
 * A game is written against its own round type `R` through `GameDefinition<R>`.
 * `defineGame` closes over `R` and returns a `Game`, which has no type
 * parameter, so the registry can hold games of different shapes without `any`
 * (research D2). The shell only ever sees `Game`.
 *
 * See specs/002-game-contract/contracts/game-contract.md and, for the round
 * entry and positions, specs/003-shell-screens/contracts/round-entry.md.
 * Revision 5 (spec 011, specs/011-configurable-starting-lives/contracts/
 * game-contract-rev5.md) lets a game declare per-match whole-number settings.
 */
import type { ComponentType } from 'react'; // type-only: rules load no React runtime

export interface PlayerRef {
  readonly id: string;
  readonly name: string;
}

/** Points keyed by player id. */
export type Scores = Readonly<Record<string, number>>;

/** A whole number the group chooses per match in setup (spec 011, FR-001). */
export interface GameSetting {
  /** Unique within the game. */
  readonly id: string;
  /** Portuguese, shown in setup and during the match. */
  readonly label: string;
  readonly min: number;
  readonly max: number;
  /** The default, `min <= initial <= max`. */
  readonly initial: number;
}

/** Chosen value by setting id. */
export type SettingValues = Readonly<Record<string, number>>;

export interface RoundRejection {
  /** Stable English identifier, e.g. 'rank_out_of_range'. */
  readonly code: string;
  /** Portuguese text shown to the player as is. */
  readonly message: string;
}

export type RoundValidation<R> =
  | { readonly ok: true; readonly round: R }
  | { readonly ok: false; readonly reasons: readonly RoundRejection[] };

/**
 * What the shell gives a game's round entry (research D1 of spec 003). The
 * entry is a controlled editor of one round as a JSON-serializable value; it
 * renders no submit button, because the shell owns confirm, save, and cancel.
 */
export interface RoundEntryProps {
  /** Match players, in roster order. */
  readonly players: readonly PlayerRef[];
  /**
   * The stored draft, or the stored input of the round being fixed. May be
   * `undefined` or any shape an earlier version stored: render an empty entry
   * for anything unrecognised, never throw (FR-012).
   */
  readonly value: unknown;
  /** Report every edit. The value MUST be JSON-serializable. */
  readonly onChange: (value: unknown) => void;
  /** Reasons from the last rejected confirm or save; may be empty. */
  readonly reasons: readonly RoundRejection[];
  /**
   * The stored rounds confirmed before the one being edited: all of them for
   * the next round, those before it when fixing one (spec 007 FR-002). As
   * stored: parse tolerantly, never throw. Games may ignore it.
   */
  readonly rounds: readonly unknown[];
  /** The match's chosen setting values, defaults filled in (spec 011). Games may ignore it. */
  readonly settings: SettingValues;
}

/** Portuguese label of a total: `one` for ±1, `other` otherwise (spec 007 FR-003). */
export interface TotalUnit {
  readonly one: string;
  readonly other: string;
}

export type RoundEntryComponent = ComponentType<RoundEntryProps>;

/**
 * What a game declares. The four rule functions MUST be pure (FR-005): no
 * storage, DOM, clock, randomness, input mutation, or module-level state.
 *
 * Property syntax (not method syntax) on purpose: it keeps parameter checks
 * contravariant under `strictFunctionTypes`, so a mismatched game does not
 * type-check by accident (research D2).
 */
export interface GameDefinition<R> {
  /** kebab-case, equal to the game's folder name (FR-001). */
  readonly id: string;
  /** Display name, Portuguese (user-facing copy). */
  readonly name: string;
  readonly minPlayers: number;
  readonly maxPlayers: number;
  /** The only way a value becomes an `R` (research D1). Never throws on bad input. */
  readonly validateRound: (input: unknown, players: readonly PlayerRef[]) => RoundValidation<R>;
  readonly scoreRound: (round: R, players: readonly PlayerRef[]) => Scores;
  /**
   * `evaluate` always passes `settings` with every declared id (spec 011). It is
   * optional in the type so a game without settings keeps a two-parameter
   * function that its own tests call directly.
   */
  readonly computeTotals: (
    roundScores: readonly Scores[],
    players: readonly PlayerRef[],
    settings?: SettingValues,
  ) => Scores;
  /**
   * Winner ids; more than one on a tie (FR-004). `evaluate` always passes
   * `roundScores`, every round's scores in order, so a game can break ties by
   * history (bug leva-elimination-ranking). It is optional in the type so a
   * game that ranks by totals keeps a two-parameter function.
   */
  readonly resolveWinners: (
    totals: Scores,
    players: readonly PlayerRef[],
    roundScores?: readonly Scores[],
  ) => readonly string[];
  /** The game's own screen piece for entering a round (spec 003, FR-009). */
  readonly RoundEntry: RoundEntryComponent;
  /** Decorative picture for the game list badge; the shell's trophy when absent (spec 006). */
  readonly Icon?: ComponentType;
  /** Unit of the totals; the shell's "pts" when absent (spec 007). */
  readonly unit?: TotalUnit;
  /** Per-match choices the shell draws as counters in setup (spec 011). */
  readonly settings?: readonly GameSetting[];
}

export type RoundVerdict =
  { readonly ok: true } | { readonly ok: false; readonly reasons: readonly RoundRejection[] };

export type Evaluation =
  | {
      readonly ok: true;
      readonly roundScores: readonly Scores[];
      readonly totals: Scores;
      readonly winners: readonly string[];
      /**
       * Position of each player (1 = best), keyed by id: winners are 1, the
       * winners among the rest come next, and so on. Ties share a position and
       * do not skip the next one (dense ranking: 1, 1, 2). Zero rounds →
       * everyone is 1.
       */
      readonly positions: Scores;
    }
  | {
      readonly ok: false;
      readonly roundIndex: number;
      readonly reasons: readonly RoundRejection[];
    };

/** A game as the shell sees it: no round type, only closed results. */
export interface Game {
  readonly id: string;
  readonly name: string;
  readonly minPlayers: number;
  readonly maxPlayers: number;
  readonly validateRound: (input: unknown, players: readonly PlayerRef[]) => RoundVerdict;
  /** Pass `match.settings ?? {}`; missing keys get their defaults (spec 011). */
  readonly evaluate: (
    rounds: readonly unknown[],
    players: readonly PlayerRef[],
    settings: SettingValues,
  ) => Evaluation;
  readonly RoundEntry: RoundEntryComponent;
  readonly Icon?: ComponentType;
  readonly unit?: TotalUnit;
  /** Always a list; `[]` when the game declares none. */
  readonly settings: readonly GameSetting[];
}

/** Implemented in src/games/registry.ts; typed here so the shell never imports from src/games/. */
export interface Registry {
  readonly list: () => readonly Game[];
  readonly get: (id: string) => Game | undefined;
}

const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function isSettingValue(setting: GameSetting, value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= setting.min &&
    value <= setting.max
  );
}

/**
 * The values of a match's settings from what is stored (spec 011, research D3):
 * an absent field or key gets the default, undeclared keys are dropped, and any
 * present value that is not a whole number within the limits gives `null`.
 */
export function resolveSettings(
  declared: readonly GameSetting[],
  stored: unknown,
): SettingValues | null {
  if (
    stored !== undefined &&
    (typeof stored !== 'object' || stored === null || Array.isArray(stored))
  ) {
    return null;
  }
  const values: Record<string, number> = {};
  for (const setting of declared) {
    const value: unknown =
      stored !== undefined && Object.hasOwn(stored, setting.id)
        ? Reflect.get(stored, setting.id)
        : undefined;
    if (value === undefined) {
      values[setting.id] = setting.initial;
    } else if (isSettingValue(setting, value)) {
      values[setting.id] = value;
    } else {
      return null;
    }
  }
  return values;
}

/**
 * Programming errors (FR-009a): a broken game declaration or a rule function
 * that breaks the contract. They throw so the game's own tests catch them;
 * player input and stored data never reach this path.
 */
function contractError(gameId: string, message: string): Error {
  return new Error(`Game "${gameId}" breaks the game contract: ${message}`);
}

function assertScores(
  gameId: string,
  source: string,
  scores: Scores,
  players: readonly PlayerRef[],
): void {
  const expected = new Set(players.map((player) => player.id));
  const actual = Object.keys(scores);

  for (const id of actual) {
    if (!expected.has(id)) {
      throw contractError(gameId, `${source} returned a score for unknown player "${id}".`);
    }
    const value = scores[id];
    if (!Number.isInteger(value)) {
      throw contractError(gameId, `${source} returned ${String(value)}, not a finite integer.`);
    }
  }
  if (actual.length !== expected.size) {
    throw contractError(gameId, `${source} must return exactly one score per player.`);
  }
}

export function defineGame<R>(definition: GameDefinition<R>): Game {
  const { id, name, minPlayers, maxPlayers } = definition;

  if (!KEBAB_CASE.test(id)) {
    throw contractError(id, 'id must be kebab-case.');
  }
  if (!Number.isInteger(minPlayers) || !Number.isInteger(maxPlayers)) {
    throw contractError(id, 'player limits must be integers.');
  }
  if (minPlayers < 1 || minPlayers > maxPlayers) {
    throw contractError(id, 'player limits must satisfy 1 <= minPlayers <= maxPlayers.');
  }
  if (typeof definition.RoundEntry !== 'function') {
    throw contractError(id, 'RoundEntry must be a component.');
  }
  if (definition.Icon !== undefined && typeof definition.Icon !== 'function') {
    throw contractError(id, 'Icon, when present, must be a component.');
  }
  const { unit } = definition;
  if (
    unit !== undefined &&
    (typeof unit !== 'object' ||
      typeof unit.one !== 'string' ||
      typeof unit.other !== 'string' ||
      unit.one === '' ||
      unit.other === '')
  ) {
    throw contractError(id, 'unit, when present, must have non-empty one and other.');
  }
  const settings = definition.settings ?? [];
  const settingIds = new Set<string>();
  for (const setting of settings) {
    if (setting.id === '' || setting.label === '') {
      throw contractError(id, 'every setting needs a non-empty id and label.');
    }
    if (settingIds.has(setting.id)) {
      throw contractError(id, `setting "${setting.id}" is declared twice.`);
    }
    settingIds.add(setting.id);
    if (
      !Number.isInteger(setting.min) ||
      !Number.isInteger(setting.max) ||
      !isSettingValue(setting, setting.initial)
    ) {
      throw contractError(
        id,
        `setting "${setting.id}" needs integer limits with min <= initial <= max.`,
      );
    }
  }

  /**
   * Positions by peeling winners (research D2 of spec 003): the game's own
   * resolveWinners decides every place, so the shell never needs to know
   * whether the highest or the lowest total wins.
   */
  const positionsOf = (
    totals: Scores,
    players: readonly PlayerRef[],
    roundScores: readonly Scores[],
    firstWinners: readonly string[],
  ): Scores => {
    const positions: Record<string, number> = {};
    let remaining = [...players];
    let next: readonly string[] = firstWinners;
    let position = 1;
    while (remaining.length > 0) {
      const winners = new Set(next);
      const peeled = remaining.filter((player) => winners.has(player.id));
      if (peeled.length === 0 || peeled.length !== winners.size) {
        throw contractError(id, 'resolveWinners must return at least one of the given players.');
      }
      for (const player of peeled) {
        positions[player.id] = position;
      }
      position += 1;
      remaining = remaining.filter((player) => !winners.has(player.id));
      if (remaining.length > 0) {
        next = definition.resolveWinners(totals, remaining, roundScores);
      }
    }
    return positions;
  };

  const validate = (input: unknown, players: readonly PlayerRef[]): RoundValidation<R> => {
    const result = definition.validateRound(input, players);
    if (!result.ok && result.reasons.length === 0) {
      throw contractError(id, 'validateRound rejected a round without any reason.');
    }
    return result;
  };

  return {
    id,
    name,
    minPlayers,
    maxPlayers,

    validateRound: (input, players) => {
      const result = validate(input, players);
      return result.ok ? { ok: true } : { ok: false, reasons: result.reasons };
    },

    evaluate: (rounds, players, chosen) => {
      const roundScores: Scores[] = [];

      for (const [roundIndex, input] of rounds.entries()) {
        const result = validate(input, players);
        if (!result.ok) {
          return { ok: false, roundIndex, reasons: result.reasons };
        }
        const scores = definition.scoreRound(result.round, players);
        assertScores(id, 'scoreRound', scores, players);
        roundScores.push(scores);
      }

      const values = Object.fromEntries(
        settings.map((setting) => [setting.id, chosen[setting.id] ?? setting.initial]),
      );
      const totals = definition.computeTotals(roundScores, players, values);
      assertScores(id, 'computeTotals', totals, players);

      // FR-004: with no rounds played, everyone is tied, whatever the game's
      // winner direction or starting totals.
      if (rounds.length === 0) {
        const everyone = players.map((player) => player.id);
        const positions = Object.fromEntries(everyone.map((playerId) => [playerId, 1]));
        return { ok: true, roundScores, totals, winners: everyone, positions };
      }

      const winners = definition.resolveWinners(totals, players, roundScores);
      return {
        ok: true,
        roundScores,
        totals,
        winners,
        positions: positionsOf(totals, players, roundScores, winners),
      };
    },

    RoundEntry: definition.RoundEntry,
    ...(definition.Icon === undefined ? {} : { Icon: definition.Icon }),
    ...(unit === undefined ? {} : { unit }),
    settings,
  };
}
