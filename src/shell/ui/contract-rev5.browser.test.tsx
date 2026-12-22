/**
 * Spec 011, game contract revision 5 (contracts/game-contract-rev5.md), shell
 * side: a counter per declared setting in setup, and the chosen value reaches
 * the totals and the round entry, holds through reloads, fixes, and the
 * rematch, and shows during the match. The real app at 360×640.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-react';

import * as lowestRules from '../../../tests/fixtures/games/lowest-wins/rules';
import { createRegistry } from '../../games/registry';
import { defineGame, type GameDefinition, type RoundEntryProps } from '../game/contract';
import { serializeState, STORAGE_KEY } from '../match/persistence';
import type { Match } from '../match/types';
import { discardCopy, labels } from './copy';
import MatchApp from './MatchApp';

const LEVEL = { id: 'level', label: 'Nível', min: 1, max: 4, initial: 2 };
const players = [
  { id: 'p-ana', name: 'Ana' },
  { id: 'p-bia', name: 'Bia' },
];

/** Shows the setting value it was given; its button emits Ana 10, Bia 0. */
function SeenSetting({ settings, onChange }: RoundEntryProps) {
  return (
    <>
      <p data-testid="seen-setting">{settings.level}</p>
      <button
        type="button"
        data-testid="emit-round"
        onClick={() => onChange({ points: { 'p-ana': 10, 'p-bia': 0 } })}
      >
        Ana 10
      </button>
    </>
  );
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
const points = (screen: RenderResult, name: string) =>
  screen
    .getByTestId('standings')
    .getByTestId('standing-row')
    .filter({ hasText: name })
    .getByTestId('points');
const settingLines = (screen: RenderResult) =>
  [...screen.container.querySelectorAll('[data-testid="match-setting"]')].map(
    (element) => element.textContent,
  );

beforeEach(() => {
  localStorage.clear();
});

describe('setting counter in setup (FR-002, FR-004, FR-005)', () => {
  it('shows the default between labelled buttons, off at the limits', async () => {
    seed({ gameId: 'rev-five', status: 'setting_up', players, rounds: [] });
    const screen = await render(<MatchApp registry={createRegistry([game()])} />);

    await expect
      .element(counterValue(screen))
      .toHaveTextContent(labels.settingValue(LEVEL.label, 2));
    expect(counterValue(screen).element().getAttribute('aria-atomic')).toBe('true');
    expect(counterValue(screen).element().tagName).toBe('OUTPUT');
    expect(counterValue(screen).element().getAttribute('aria-live')).toBe('polite');
    expect(labels.decrease(LEVEL.label)).toBe('Diminuir nível');
    expect(labels.increase(LEVEL.label)).toBe('Aumentar nível');

    await decrease(screen).click();
    await expect
      .element(counterValue(screen))
      .toHaveTextContent(labels.settingValue(LEVEL.label, 1));
    await expect.element(decrease(screen)).toHaveAttribute('aria-disabled', 'true');

    await increase(screen).click();
    await increase(screen).click();
    await increase(screen).click();
    await expect
      .element(counterValue(screen))
      .toHaveTextContent(labels.settingValue(LEVEL.label, 4));
    await expect.element(increase(screen)).toHaveAttribute('aria-disabled', 'true');
    await expect.element(decrease(screen)).toHaveAttribute('aria-disabled', 'false');
  });

  it('keeps focus on the button at each limit, and a press there does nothing (spec 011 third clarify pass)', async () => {
    seed({ gameId: 'rev-five', status: 'setting_up', players, rounds: [] });
    const screen = await render(<MatchApp registry={createRegistry([game()])} />);

    (decrease(screen).element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect
      .element(counterValue(screen))
      .toHaveTextContent(labels.settingValue(LEVEL.label, 1));
    expect(document.activeElement, 'focus stays at the minimum').toBe(decrease(screen).element());
    await userEvent.keyboard('{Enter}');
    await expect
      .element(counterValue(screen))
      .toHaveTextContent(labels.settingValue(LEVEL.label, 1));
    expect(screen.container.querySelector('[role="alert"]')).toBeNull();

    (increase(screen).element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}{Enter}{Enter}');
    await expect
      .element(counterValue(screen))
      .toHaveTextContent(labels.settingValue(LEVEL.label, 4));
    expect(document.activeElement, 'focus stays at the maximum').toBe(increase(screen).element());
    await userEvent.keyboard('{Enter}');
    await expect
      .element(counterValue(screen))
      .toHaveTextContent(labels.settingValue(LEVEL.label, 4));
    expect(screen.container.querySelector('[role="alert"]')).toBeNull();
  });

  it('announces the value with the setting label, not the number alone (spec 011 third clarify pass)', async () => {
    seed({ gameId: 'rev-five', status: 'setting_up', players, rounds: [] });
    const screen = await render(<MatchApp registry={createRegistry([game()])} />);

    await increase(screen).click();
    await expect
      .element(counterValue(screen))
      .toHaveTextContent(labels.settingValue(LEVEL.label, 3));
    expect(counterValue(screen).element().textContent).toBe('Nível: 3');
  });

  it('starts with the chosen value: entry and totals use it, and the counter is gone (FR-003, FR-006, FR-008)', async () => {
    seed({ gameId: 'rev-five', status: 'setting_up', players, rounds: [] });
    const screen = await render(<MatchApp registry={createRegistry([game()])} />);

    await increase(screen).click();
    await expect
      .element(counterValue(screen))
      .toHaveTextContent(labels.settingValue(LEVEL.label, 3));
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

describe('the choice holds for the whole match (US2)', () => {
  it('keeps the value set in setup after a reload (US2-1)', async () => {
    seed({ gameId: 'rev-five', status: 'setting_up', players, rounds: [] });
    let screen = await render(<MatchApp registry={createRegistry([game()])} />);
    await increase(screen).click();
    await expect
      .element(counterValue(screen))
      .toHaveTextContent(labels.settingValue(LEVEL.label, 3));

    await screen.unmount();
    screen = await render(<MatchApp registry={createRegistry([game()])} />);
    await expect
      .element(counterValue(screen))
      .toHaveTextContent(labels.settingValue(LEVEL.label, 3));
  });

  it('computes the standings and a fixed round from the saved value (US2-2, US2-3)', async () => {
    seed({
      gameId: 'rev-five',
      status: 'in_progress',
      players,
      rounds: [{ points: { 'p-ana': 1, 'p-bia': 2 } }],
      settings: { level: 3 },
    });
    const screen = await render(<MatchApp registry={createRegistry([game()])} />);
    await expect.element(points(screen, 'Ana')).toHaveTextContent('4 pts');
    await expect.element(points(screen, 'Bia')).toHaveTextContent('5 pts');

    await screen.getByTestId('open-history').click();
    await screen.getByTestId('history-round').nth(0).click();
    const sheet = screen.getByRole('dialog');
    await expect.element(sheet.getByTestId('seen-setting')).toHaveTextContent('3');
    await sheet.getByTestId('emit-round').click();
    await screen.getByTestId('save-fix').click();

    await expect.element(points(screen, 'Ana')).toHaveTextContent('13 pts');
    await expect.element(points(screen, 'Bia')).toHaveTextContent('3 pts');
  });

  it('loads a match saved without the value with the default, and no notice (US2-5, SC-003)', async () => {
    seed({ gameId: 'rev-five', status: 'in_progress', players, rounds: [] });
    const screen = await render(<MatchApp registry={createRegistry([game()])} />);
    await expect.element(points(screen, 'Ana')).toHaveTextContent('2 pts');
    expect(screen.container.querySelector('[role="alert"]')).toBeNull();
  });

  it('discards a saved value out of range as damaged (FR-011)', async () => {
    seed({
      gameId: 'rev-five',
      status: 'in_progress',
      players,
      rounds: [],
      settings: { level: 9 },
    });
    const screen = await render(<MatchApp registry={createRegistry([game()])} />);
    await expect.element(screen.getByText(discardCopy.wrong_shape)).toBeVisible();
  });

  it('"Revanche" keeps the players and the value; "Nova partida" goes back to the default (FR-008a, US2-7)', async () => {
    seed({
      gameId: 'rev-five',
      status: 'in_progress',
      players,
      rounds: [{ points: { 'p-ana': 1, 'p-bia': 2 } }],
      settings: { level: 3 },
    });
    const screen = await render(<MatchApp registry={createRegistry([game()])} />);
    await screen.getByTestId('finish-match').click();
    await screen.getByTestId('confirm-finish').click();

    await screen.getByTestId('rematch').click();
    await expect
      .element(counterValue(screen))
      .toHaveTextContent(labels.settingValue(LEVEL.label, 3));
    await expect.element(screen.getByText('Ana', { exact: true })).toBeVisible();
    await expect.element(screen.getByText('Bia', { exact: true })).toBeVisible();

    await screen.getByTestId('start-match').click();
    await screen.getByTestId('finish-match').click();
    await screen.getByTestId('confirm-finish').click();
    await screen.getByTestId('new-match').click();
    await screen.getByTestId('game-option').click();
    await expect
      .element(counterValue(screen))
      .toHaveTextContent(labels.settingValue(LEVEL.label, 2));
  });
});

describe('the value shows during the match (FR-008b, US2-6)', () => {
  const SPEED = { id: 'speed', label: 'Velocidade', min: 0, max: 3, initial: 1 };

  it('shows one line per setting right after the round title, in declaration order', async () => {
    seed({
      gameId: 'rev-five',
      status: 'in_progress',
      players,
      rounds: [],
      settings: { level: 3, speed: 0 },
    });
    const screen = await render(
      <MatchApp registry={createRegistry([game({ settings: [LEVEL, SPEED] })])} />,
    );
    await expect.element(points(screen, 'Ana')).toBeVisible();
    expect(settingLines(screen)).toEqual([
      labels.settingValue('Nível', 3),
      labels.settingValue('Velocidade', 0),
    ]);
    expect(labels.settingValue('Nível', 3)).toBe('Nível: 3');
    const title = screen.getByRole('heading', { level: 1 }).element();
    const first = screen.getByTestId('match-setting').nth(0).element();
    expect(title.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      first.getBoundingClientRect().top,
    );
  });

  it('shows no line for a game without settings', async () => {
    seed({ gameId: 'rev-five', status: 'in_progress', players, rounds: [] });
    const screen = await render(<MatchApp registry={createRegistry([game({ settings: [] })])} />);
    await expect.element(points(screen, 'Ana')).toBeVisible();
    expect(settingLines(screen)).toEqual([]);
  });

  it('shows no line in setup or on the results screen', async () => {
    seed({ gameId: 'rev-five', status: 'setting_up', players, rounds: [], settings: { level: 3 } });
    const screen = await render(<MatchApp registry={createRegistry([game()])} />);
    await expect
      .element(counterValue(screen))
      .toHaveTextContent(labels.settingValue(LEVEL.label, 3));
    expect(settingLines(screen)).toEqual([]);

    await screen.getByTestId('start-match').click();
    await expect.poll(() => settingLines(screen)).toEqual(['Nível: 3']);
    await screen.getByTestId('finish-match').click();
    await screen.getByTestId('confirm-finish').click();
    await expect.element(screen.getByTestId('rematch')).toBeVisible();
    expect(settingLines(screen)).toEqual([]);
  });

  it('wraps a long label at 360 px without sideways scroll', async () => {
    const long = { ...LEVEL, label: 'Quantidade inicial de vidas de cada jogadora nesta partida' };
    seed({ gameId: 'rev-five', status: 'in_progress', players, rounds: [] });
    const screen = await render(
      <MatchApp registry={createRegistry([game({ settings: [long] })])} />,
    );
    await expect.element(screen.getByTestId('match-setting')).toBeVisible();
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  });
});
