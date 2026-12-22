/**
 * Spec 011, game contract revision 5 (contracts/game-contract-rev5.md), shell
 * side: a counter per declared setting in setup, and the chosen value reaches
 * the totals and the round entry. The real app at 360×640.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-react';

import * as lowestRules from '../../../tests/fixtures/games/lowest-wins/rules';
import { createRegistry } from '../../games/registry';
import { defineGame, type GameDefinition, type RoundEntryProps } from '../game/contract';
import { serializeState, STORAGE_KEY } from '../match/persistence';
import type { Match } from '../match/types';
import { labels } from './copy';
import MatchApp from './MatchApp';

const LEVEL = { id: 'level', label: 'Nível', min: 1, max: 4, initial: 2 };
const players = [
  { id: 'p-ana', name: 'Ana' },
  { id: 'p-bia', name: 'Bia' },
];

/** Shows the setting value it was given. */
function SeenSetting({ settings }: RoundEntryProps) {
  return <p data-testid="seen-setting">{settings.level}</p>;
}

function game(extra: Partial<GameDefinition<lowestRules.PointsRound>> = {}) {
  return defineGame({
    id: 'rev-five',
    name: 'Rev Five',
    minPlayers: 2,
    maxPlayers: 10,
    validateRound: lowestRules.validateRound,
    scoreRound: lowestRules.scoreRound,
    // Every total starts at the chosen level (FR-003).
    computeTotals: (scores, ps, settings) =>
      Object.fromEntries(
        ps.map((p) => [
          p.id,
          scores.reduce((sum, round) => sum + (round[p.id] ?? 0), settings?.level ?? 0),
        ]),
      ),
    resolveWinners: lowestRules.resolveWinners,
    RoundEntry: SeenSetting,
    settings: [LEVEL],
    ...extra,
  });
}

function seed(match: Match): void {
  localStorage.setItem(STORAGE_KEY, serializeState(match));
}

const decrease = (screen: RenderResult) =>
  screen.getByRole('button', { name: labels.decrease(LEVEL.label), exact: true });
const increase = (screen: RenderResult) =>
  screen.getByRole('button', { name: labels.increase(LEVEL.label), exact: true });
const counterValue = (screen: RenderResult) =>
  screen.getByRole('group', { name: LEVEL.label }).getByRole('status');

beforeEach(() => {
  localStorage.clear();
});

describe('setting counter in setup (FR-002, FR-004, FR-005)', () => {
  it('shows the default between labelled buttons, disabled at the limits', async () => {
    seed({ gameId: 'rev-five', status: 'setting_up', players, rounds: [] });
    const screen = await render(<MatchApp registry={createRegistry([game()])} />);

    await expect.element(counterValue(screen)).toHaveTextContent('2');
    expect(counterValue(screen).element().tagName).toBe('OUTPUT');
    expect(counterValue(screen).element().getAttribute('aria-live')).toBe('polite');
    expect(labels.decrease(LEVEL.label)).toBe('Diminuir nível');
    expect(labels.increase(LEVEL.label)).toBe('Aumentar nível');

    await decrease(screen).click();
    await expect.element(counterValue(screen)).toHaveTextContent('1');
    await expect.element(decrease(screen)).toBeDisabled();

    await increase(screen).click();
    await increase(screen).click();
    await increase(screen).click();
    await expect.element(counterValue(screen)).toHaveTextContent('4');
    await expect.element(increase(screen)).toBeDisabled();
    await expect.element(decrease(screen)).toBeEnabled();
  });

  it('starts with the chosen value: entry and totals use it, and the counter is gone (FR-003, FR-006, FR-008)', async () => {
    seed({ gameId: 'rev-five', status: 'setting_up', players, rounds: [] });
    const screen = await render(<MatchApp registry={createRegistry([game()])} />);

    await increase(screen).click();
    await expect.element(counterValue(screen)).toHaveTextContent('3');
    await screen.getByTestId('start-match').click();

    await expect
      .element(screen.getByTestId('round-entry').getByTestId('seen-setting'))
      .toHaveTextContent('3');
    await expect
      .element(
        screen
          .getByTestId('standings')
          .getByTestId('standing-row')
          .filter({ hasText: 'Ana' })
          .getByTestId('points'),
      )
      .toHaveTextContent('3 pts');
    expect(screen.container.querySelector('[role="group"] output')).toBeNull();
    expect(
      screen.container.querySelector(`[aria-label="${labels.increase(LEVEL.label)}"]`),
    ).toBeNull();
  });

  it('shows no counter for a game without settings (US3)', async () => {
    seed({ gameId: 'rev-five', status: 'setting_up', players, rounds: [] });
    const screen = await render(<MatchApp registry={createRegistry([game({ settings: [] })])} />);

    await expect.element(screen.getByTestId('start-match')).toBeVisible();
    expect(screen.container.querySelector('output')).toBeNull();
  });

  it('fits 10 players at 360 px: no sideways scroll, both buttons ≥ 44×44 (SC-005)', async () => {
    const ten = Array.from({ length: 10 }, (_, index) => ({
      id: `p${index}`,
      name: `Jogadora número ${index + 1} da Silva`,
    }));
    seed({ gameId: 'rev-five', status: 'setting_up', players: ten, rounds: [] });
    const screen = await render(<MatchApp registry={createRegistry([game()])} />);

    await expect.element(increase(screen)).toBeVisible();
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
    for (const button of [decrease(screen), increase(screen)]) {
      const box = button.element().getBoundingClientRect();
      expect(box.width).toBeGreaterThanOrEqual(43.5);
      expect(box.height).toBeGreaterThanOrEqual(43.5);
    }
  });
});
