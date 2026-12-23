/**
 * LEVA rules (specs/007-leva, data-model.md): every player starts with the
 * chosen starting lives (spec 011; 1 to 10, default 5); in each round each
 * player guesses how many tricks they will take and loses the difference to
 * what they took; at 0 lives or fewer a player is out,
 * keeping the real balance (it can go below 0); the most lives win, and on
 * equal lives whoever went out later.
 *
 * Pure (Principle III): no DOM, storage, clock, or randomness; input stays
 * `unknown` until checked.
 */
import type {
  GameDefinition,
  GameSetting,
  PlayerRef,
  RoundRejection,
  RoundValidation,
  Scores,
  SettingValues,
} from '../../shell/game/contract';

/** The group picks it in setup (spec 011). */
export const STARTING_LIVES_SETTING: GameSetting = {
  id: 'startingLives',
  label: 'Vidas iniciais',
  min: 1,
  max: 10,
  initial: 5,
};

/** The chosen starting lives, or the default when none is given. */
export function startingLives(settings: SettingValues = {}): number {
  return settings[STARTING_LIVES_SETTING.id] ?? STARTING_LIVES_SETTING.initial;
}

/** One round as stored: its cards, and the guess and result of each player who played it. */
export interface LevaRound {
  readonly cards: number;
  readonly guesses: Readonly<Record<string, number>>;
  readonly taken: Readonly<Record<string, number>>;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function rejectAll(reasons: RoundRejection[]): RoundValidation<LevaRound> {
  return { ok: false, reasons };
}

function reject(code: string, message: string): RoundValidation<LevaRound> {
  return rejectAll([{ code, message }]);
}

export function cardsLabel(cards: number): string {
  return cards === 1 ? '1 carta' : `${cards} cartas`;
}

export const validateRound: GameDefinition<LevaRound>['validateRound'] = (input, players) => {
  if (!isRecord(input)) {
    return reject('invalid_shape', 'Rodada em formato inválido.');
  }
  const { cards } = input;
  const guesses = input.guesses ?? {};
  const taken = input.taken ?? {};
  if (
    typeof cards !== 'number' ||
    !Number.isInteger(cards) ||
    cards < 1 ||
    !isRecord(guesses) ||
    !isRecord(taken)
  ) {
    return reject('invalid_shape', 'Rodada em formato inválido.');
  }
  if (Object.keys(guesses).length === 0) {
    return reject('no_players', 'A rodada não tem jogadores.');
  }
  const known = new Set(players.map((player) => player.id));
  if ([...Object.keys(guesses), ...Object.keys(taken)].some((id) => !known.has(id))) {
    return reject('unknown_player', 'A rodada cita um jogador que não está na partida.');
  }

  const inRange = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= cards;

  const reasons: RoundRejection[] = [];
  const outGuesses: Record<string, number> = {};
  const outTaken: Record<string, number> = {};
  for (const player of players) {
    const guess = guesses[player.id];
    const took = taken[player.id];
    if (guess === undefined && took === undefined) {
      continue;
    }
    if (guess === undefined) {
      reasons.push({ code: 'missing_guess', message: `Falta o palpite de ${player.name}.` });
    } else if (took === undefined) {
      reasons.push({ code: 'missing_taken', message: `Falta quantas ${player.name} levou.` });
    } else if (!inRange(guess) || !inRange(took)) {
      reasons.push({
        code: 'value_out_of_range',
        message: `${player.name}: o valor tem que ser de 0 a ${cards}.`,
      });
    } else {
      outGuesses[player.id] = guess;
      outTaken[player.id] = took;
    }
  }
  if (reasons.length > 0) {
    return rejectAll(reasons);
  }

  // ponytail: no limit on the total taken; the owner wants any entry scored (spec 007 FR-007).
  return { ok: true, round: { cards, guesses: outGuesses, taken: outTaken } };
};

export const scoreRound: GameDefinition<LevaRound>['scoreRound'] = (round, players) =>
  Object.fromEntries(
    players.map((player) => {
      const guess = round.guesses[player.id];
      const took = round.taken[player.id];
      return [
        player.id,
        guess === undefined || took === undefined ? 0 : 0 - Math.abs(guess - took),
      ];
    }),
  );

export const computeTotals: GameDefinition<LevaRound>['computeTotals'] = (
  roundScores,
  players,
  settings,
) =>
  Object.fromEntries(
    players.map((player) => [
      player.id,
      roundScores.reduce((sum, scores) => sum + (scores[player.id] ?? 0), startingLives(settings)),
    ]),
  );

/**
 * The round (0-based) after which `id` first had 0 lives or fewer, or
 * `Infinity` while alive. Lives never go up, so the balance before round 1 is
 * the total minus every loss: no starting lives needed (spec 011).
 */
function outAfter(id: string, total: number, roundScores: readonly Scores[]): number {
  let balance = roundScores.reduce((sum, scores) => sum - (scores[id] ?? 0), total);
  for (const [index, scores] of roundScores.entries()) {
    balance += scores[id] ?? 0;
    if (balance <= 0) {
      return index;
    }
  }
  return Infinity;
}

/**
 * The most lives win; on equal lives, whoever went out later (bug
 * leva-elimination-ranking). The same lives and round of elimination tie.
 * Without `roundScores`, lives only.
 */
export const resolveWinners: GameDefinition<LevaRound>['resolveWinners'] = (
  totals,
  players,
  roundScores = [],
) => {
  const ranked = players.map((player) => {
    const lives = totals[player.id] ?? 0;
    return { id: player.id, lives, out: outAfter(player.id, lives, roundScores) };
  });
  const lives = Math.max(...ranked.map((player) => player.lives));
  const top = ranked.filter((player) => player.lives === lives);
  const out = Math.max(...top.map((player) => player.out));
  return top.filter((player) => player.out === out).map((player) => player.id);
};

/**
 * The first player of `among` (ids) found going forward in cyclic roster order
 * from `fromId`, inclusive (spec 009 FR-003); `undefined` when `among` is empty.
 */
export function firstFrom(
  players: readonly PlayerRef[],
  fromId: string,
  among: readonly string[],
): PlayerRef | undefined {
  const start = Math.max(
    0,
    players.findIndex((player) => player.id === fromId),
  );
  return players
    .map((_, offset) => players[(start + offset) % players.length])
    .find((player): player is PlayerRef => player !== undefined && among.includes(player.id));
}

export interface NextRound {
  readonly cards: number;
  /** Players with lives left, in roster order. */
  readonly alive: readonly PlayerRef[];
  readonly lives: Scores;
  /** The id the next rotation starts from: the player after the last starter (spec 009). */
  readonly from: string;
  /** Who guesses first in the next round: `firstFrom(players, from, alive)`. */
  readonly starter: PlayerRef | undefined;
}

/**
 * The round to deal after the stored `rounds` (spec 007 research D4): 1 card
 * at the start, else one more than the round before, also after an
 * elimination (FR-010 as revised). Rounds the rules do not accept are skipped,
 * and do not advance the starter either (spec 009 FR-005). Each round's
 * starter is picked among that round's own players (spec 009 FR-003). Lives
 * count from the match's starting lives (spec 011).
 */
export function nextRound(
  rounds: readonly unknown[],
  players: readonly PlayerRef[],
  settings: SettingValues = {},
): NextRound {
  const scores: Scores[] = [];
  let cards = 1;
  let from = players[0]?.id ?? '';
  for (const input of rounds) {
    const result = validateRound(input, players);
    if (result.ok) {
      scores.push(scoreRound(result.round, players));
      cards = result.round.cards + 1;
      const starter = firstFrom(players, from, Object.keys(result.round.guesses));
      const at = players.findIndex((player) => player.id === starter?.id);
      from = players[(at + 1) % players.length]?.id ?? from;
    }
  }
  const lives = computeTotals(scores, players, settings);
  const alive = players.filter((player) => (lives[player.id] ?? 0) > 0);
  const starter = firstFrom(
    players,
    from,
    alive.map((player) => player.id),
  );
  return { cards, alive, lives, from, starter };
}
