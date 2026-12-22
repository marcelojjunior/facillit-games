/**
 * `highest-wins` rules plus one setting, 1–10, default 5 (spec 011). For the
 * shell's settings tests; never imported by src/ (FR-025 of spec 002).
 */
import { createRegistry } from '../../../src/games/registry';
import { defineGame } from '../../../src/shell/game/contract';
import * as highestRules from './highest-wins/rules';
import { highestWins, lowestWins } from './registry';

export const withLives = defineGame<highestRules.RanksRound>({
  id: 'with-lives',
  name: 'Com Vidas',
  minPlayers: 2,
  maxPlayers: 4,
  validateRound: highestRules.validateRound,
  scoreRound: highestRules.scoreRound,
  computeTotals: highestRules.computeTotals,
  resolveWinners: highestRules.resolveWinners,
  RoundEntry: () => null,
  settings: [{ id: 'lives', label: 'Vidas iniciais', min: 1, max: 10, initial: 5 }],
});

/** The test registry plus `with-lives`. */
export const settingsRegistry = createRegistry([highestWins, lowestWins, withLives]);
