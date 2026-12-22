/**
 * Spec 012, measured: the two-column layout on tablets and computers, the
 * single column on phones (upright and in landscape), the other screens, and
 * the round entry container (SC-001–SC-008, FR-001–FR-022).
 */
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-react';

import { highestWins, lowestWins } from '../../../tests/fixtures/games/registry';
import LowestWinsEntry from '../../../tests/fixtures/games/lowest-wins/RoundEntry';
import * as lowestRules from '../../../tests/fixtures/games/lowest-wins/rules';
import { createRegistry } from '../../games/registry';
import { defineGame, type PlayerRef } from '../game/contract';
import { serializeState, STORAGE_KEY } from '../match/persistence';
import type { Match } from '../match/types';
import { labels } from './copy';
import MatchApp from './MatchApp';

/** Same rules as lowest-wins, room for 10. */
const manyPlayers = defineGame<lowestRules.PointsRound>({
  id: 'many-players',
  name: 'Muitos Jogadores',
  minPlayers: 2,
  maxPlayers: 10,
  validateRound: lowestRules.validateRound,
  scoreRound: lowestRules.scoreRound,
  computeTotals: lowestRules.computeTotals,
  resolveWinners: lowestRules.resolveWinners,
  RoundEntry: LowestWinsEntry,
});
const registry = createRegistry([manyPlayers, highestWins, lowestWins]);

const TEN: PlayerRef[] = [
  'Maria Eduarda Albuquerque Silv',
  'Bruno',
  'Carla',
  'Davi',
  'Eva',
  'Fábio',
  'Gabriela',
  'Heitor',
  'Isis',
  'João',
].map((name, index) => ({ id: `p${index}`, name }));

function rounds(players: readonly PlayerRef[], count: number) {
  return Array.from({ length: count }, (_, round) => ({
    points: Object.fromEntries(players.map((player, index) => [player.id, (round * index) % 9])),
  }));
}

function match(players: number, status: Match['status'] = 'in_progress'): Match {
  const roster = TEN.slice(0, players);
  return {
    gameId: manyPlayers.id,
    status,
    players: roster,
    rounds: status === 'setting_up' ? [] : rounds(roster, 4),
    // One point typed: confirming it is rejected (the others are missing).
    ...(status === 'in_progress' ? { draft: { points: { p0: 1 } } } : {}),
  };
}

async function open(viewport: readonly [number, number], seeded: Match | null, dark = false) {
  await page.viewport(...viewport);
  localStorage.clear();
  if (seeded !== null) {
    localStorage.setItem(STORAGE_KEY, serializeState(seeded));
  }
  if (dark) {
    document.documentElement.dataset.theme = 'dark';
  }
  return render(<MatchApp registry={registry} />);
}

const box = (element: Element) => element.getBoundingClientRect();
const byTestId = (id: string) => {
  const element = document.querySelector(`[data-testid="${id}"]`);
  if (element === null) throw new Error(`no ${id}`);
  return element;
};
const bar = () => {
  const element = document.querySelector('[data-confirm-bar]');
  if (element === null) throw new Error('no confirm bar');
  return element;
};

function expectNoHorizontalScroll(where: string): void {
  expect(document.documentElement.scrollWidth, `${where}: horizontal scroll`).toBeLessThanOrEqual(
    window.innerWidth,
  );
}

/** Tab through the rejected round: every focused field stays above the bar (WCAG 2.4.11). */
async function expectFocusAboveBar(screen: RenderResult, where: string): Promise<void> {
  await screen.getByTestId('confirm-round').click();
  await expect.element(screen.getByText(labels.roundProblems)).toBeVisible();
  const inputs = [...byTestId('round-entry').querySelectorAll('input')];
  expect(inputs.length).toBeGreaterThan(0);
  inputs[0]?.focus();
  for (const input of inputs) {
    expect(document.activeElement, where).toBe(input);
    const field = box(input);
    expect(field.top, `${where}: field below the top`).toBeGreaterThanOrEqual(0);
    expect(field.bottom, `${where}: field hidden by the bar`).toBeLessThanOrEqual(
      box(bar()).top + 1,
    );
    await userEvent.tab();
  }
}

afterEach(() => {
  delete document.documentElement.dataset.theme;
});

afterAll(async () => {
  await page.viewport(360, 640);
});

const TWO_COLUMNS = [
  [820, 1180],
  [1180, 820],
] as const;

describe('two columns (US1, FR-003, FR-006, FR-010, FR-012, FR-021)', () => {
  for (const viewport of [[640, 480], [768, 1024], ...TWO_COLUMNS] as const) {
    it(`the round title is whole in the side column at ${viewport.join('×')}`, async () => {
      const screen = await open(viewport, match(5));
      const title = screen.getByRole('heading', { level: 1 });
      await expect.element(title).toHaveTextContent('Rodada 5');
      const element = title.element();
      expect(element.scrollWidth, 'title cut').toBeLessThanOrEqual(element.clientWidth);
      const side = box(byTestId('match-side'));
      for (const part of [element, byTestId('finish-match')]) {
        expect(box(part).left).toBeGreaterThanOrEqual(side.left - 1);
        expect(box(part).right).toBeLessThanOrEqual(side.right + 1);
      }
    });
  }

  for (const viewport of TWO_COLUMNS) {
    for (const dark of [false, true]) {
      it(`match screen at ${viewport.join('×')}${dark ? ', dark' : ''}`, async () => {
        const screen = await open(viewport, match(5), dark);
        await expect.element(screen.getByTestId('round-entry')).toBeVisible();

        const header = box(document.querySelector('header') as Element);
        const main = box(document.querySelector('main') as Element);
        expect(Math.abs(header.left - main.left)).toBeLessThanOrEqual(1);
        expect(Math.abs(header.right - main.right)).toBeLessThanOrEqual(1);
        expect(main.width).toBeLessThanOrEqual(1152);

        const side = box(byTestId('match-side'));
        const entry = box(byTestId('round-entry'));
        const column = box(byTestId('match-round'));
        expect(side.right).toBeLessThanOrEqual(entry.left);
        expect(box(byTestId('standings')).right).toBeLessThanOrEqual(entry.left);

        const confirmBar = box(bar());
        expect(confirmBar.left).toBeGreaterThanOrEqual(column.left - 1);
        expect(confirmBar.right).toBeLessThanOrEqual(column.right + 1);
        expect(confirmBar.bottom).toBeLessThanOrEqual(window.innerHeight);
        const button = box(byTestId('confirm-round'));
        expect(
          Math.abs(button.left + button.width / 2 - (confirmBar.left + confirmBar.width / 2)),
        ).toBeLessThanOrEqual(2);
        expectNoHorizontalScroll(viewport.join('×'));
      });
    }

    it(`Tab order is header, left column, entry, confirm at ${viewport.join('×')}`, async () => {
      const screen = await open(viewport, match(5));
      await expect.element(screen.getByTestId('round-entry')).toBeVisible();
      const zone = (element: Element | null): number => {
        if (element?.closest('header')) return 0;
        if (element?.closest('[data-testid="match-side"]')) return 1;
        if (element?.closest('[data-testid="round-entry"]')) return 2;
        if (element?.closest('[data-confirm-bar]')) return 3;
        return -1;
      };
      const zones: number[] = [];
      (document.activeElement as HTMLElement | null)?.blur();
      for (let step = 0; step < 40 && zones.at(-1) !== 3; step += 1) {
        await userEvent.tab();
        zones.push(zone(document.activeElement));
      }
      expect(zones.filter((z) => z >= 0)).toEqual([...zones.filter((z) => z >= 0)].sort());
      expect(new Set(zones)).toEqual(new Set([0, 1, 2, 3]));
    });

    for (const dark of [false, true]) {
      it(`10 players, rejected round: focus stays above the bar at ${viewport.join('×')}${dark ? ', dark' : ''}`, async () => {
        const screen = await open(viewport, match(10), dark);
        await expectFocusAboveBar(screen, viewport.join('×'));
      });
    }
  }
});

describe('single column (US2, FR-002, FR-009, FR-010, FR-011)', () => {
  const PHONES = [
    [360, 640],
    [740, 360],
  ] as const;

  for (const viewport of PHONES) {
    for (const dark of [false, true]) {
      it(`match screen at ${viewport.join('×')}${dark ? ', dark' : ''}`, async () => {
        const screen = await open(viewport, match(5), dark);
        await expect.element(screen.getByTestId('round-entry')).toBeVisible();
        const main = box(document.querySelector('main') as Element);
        expect(main.width).toBeLessThanOrEqual(448);
        expect(
          Math.abs(main.left - (document.documentElement.clientWidth - main.right)),
        ).toBeLessThanOrEqual(1);
        expect(box(bar()).width).toBeGreaterThanOrEqual(document.documentElement.clientWidth - 1);
        expect(box(byTestId('match-side')).bottom).toBeLessThanOrEqual(
          box(byTestId('round-entry')).top,
        );

        const button = box(byTestId('confirm-round'));
        if (viewport[1] < 480) {
          expect(button.height).toBeGreaterThanOrEqual(48);
          expect(button.height).toBeLessThan(56);
        } else {
          expect(button.height).toBeGreaterThanOrEqual(56);
        }
        expectNoHorizontalScroll(viewport.join('×'));
      });
    }

    it(`10 players: the fix and finish dialog actions are visible at ${viewport.join('×')}`, async () => {
      const screen = await open(viewport, match(10));
      await screen.getByTestId('open-history').click();
      await screen.getByTestId('history-round').first().click();
      const fixDialog = document.querySelector('dialog[open]') as Element;
      const save = box(byTestId('save-fix'));
      expect(save.top).toBeGreaterThanOrEqual(box(fixDialog).top);
      expect(save.bottom).toBeLessThanOrEqual(Math.min(box(fixDialog).bottom, window.innerHeight));
      expectNoHorizontalScroll('fix dialog');
      await screen.getByRole('button', { name: labels.cancel, exact: true }).click();

      await screen.getByTestId('finish-match').click();
      const finishDialog = document.querySelector('dialog[open]') as Element;
      const finish = box(byTestId('confirm-finish'));
      expect(finish.top).toBeGreaterThanOrEqual(box(finishDialog).top);
      expect(finish.bottom).toBeLessThanOrEqual(
        Math.min(box(finishDialog).bottom, window.innerHeight),
      );
    });

    for (const dark of [false, true]) {
      it(`10 players, rejected round: focus stays above the bar at ${viewport.join('×')}${dark ? ', dark' : ''}`, async () => {
        const screen = await open(viewport, match(10), dark);
        await expectFocusAboveBar(screen, viewport.join('×'));
      });
    }
  }
});

describe('other screens (US3, FR-004, FR-005, FR-007, FR-008)', () => {
  const columns = (elements: readonly Element[]) =>
    new Set(elements.map((element) => Math.round(box(element).left))).size;

  it('game list: 3 columns in landscape, 2 upright, greeting ≤ 640 px', async () => {
    let screen = await open([1180, 820], null);
    await expect.element(screen.getByTestId('game-option').first()).toBeVisible();
    expect(columns(screen.getByTestId('game-option').elements())).toBe(3);
    const greeting = screen.getByText(labels.greetingTitle).element().closest('div') as Element;
    expect(box(greeting).width).toBeLessThanOrEqual(640);
    expectNoHorizontalScroll('game list 1180');
    await screen.unmount();

    screen = await open([820, 1180], null);
    expect(columns(screen.getByTestId('game-option').elements())).toBe(2);
    expectNoHorizontalScroll('game list 820');
  });

  for (const viewport of TWO_COLUMNS) {
    it(`setup at ${viewport.join('×')}: ≤ 896 px, players left, start visible`, async () => {
      const screen = await open(viewport, match(5, 'setting_up'));
      const start = screen.getByTestId('start-match');
      await expect.element(start).toBeVisible();
      const section = box(document.querySelector('main section') as Element);
      expect(section.width).toBeLessThanOrEqual(896);
      const players = box(byTestId('player-name-input').closest('.card-3d') as Element);
      expect(players.right).toBeLessThanOrEqual(box(start.element()).left);
      expect(box(start.element()).bottom).toBeLessThanOrEqual(window.innerHeight);
      expectNoHorizontalScroll('setup');
    });

    it(`winner at ${viewport.join('×')}: podium ≤ 512 px left of the standings, rematch visible`, async () => {
      const screen = await open(viewport, match(5, 'finished'));
      await expect.element(screen.getByTestId('winner-names')).toBeVisible();
      const podium = box(byTestId('podium'));
      expect(podium.width).toBeLessThanOrEqual(512);
      expect(podium.right).toBeLessThanOrEqual(box(byTestId('standings')).left);
      expect(box(byTestId('rematch')).bottom).toBeLessThanOrEqual(window.innerHeight);
      expectNoHorizontalScroll('winner');
    });
  }

  async function dialogWidths(viewport: readonly [number, number]) {
    const screen = await open(viewport, match(5));
    const width = () => box(document.querySelector('dialog[open]') as Element).width;
    const close = () => screen.getByRole('button', { name: labels.cancel, exact: true }).click();
    const widths: Record<string, number> = {};

    await screen.getByTestId('open-history').click();
    widths.history = width();
    await screen.getByTestId('history-round').first().click();
    widths.fix = width();
    expectNoHorizontalScroll('fix');
    await close();
    await screen.getByTestId('finish-match').click();
    widths.finish = width();
    await screen.getByRole('button', { name: labels.keepPlaying, exact: true }).click();
    await screen.getByRole('button', { name: labels.moreActions, exact: true }).click();
    widths.menu = width();
    await screen.getByRole('button', { name: labels.abandon, exact: true }).click();
    widths.abandon = width();
    return widths;
  }

  it('dialog widths in two columns (1180×820)', async () => {
    const widths = await dialogWidths([1180, 820]);
    for (const wide of ['history', 'finish'] as const) {
      expect(widths[wide], wide).toBeLessThanOrEqual(768);
      expect(widths[wide], wide).toBeGreaterThan(448);
    }
    expect(widths.fix).toBeLessThanOrEqual(672);
    expect(widths.fix).toBeGreaterThan(448);
    expect(widths.menu).toBeLessThanOrEqual(448);
    expect(widths.abandon).toBeLessThanOrEqual(448);
  });

  it('every dialog ≤ 448 px on a phone in landscape (740×360)', async () => {
    const widths = await dialogWidths([740, 360]);
    for (const [name, width] of Object.entries(widths)) {
      expect(width, name).toBeLessThanOrEqual(448);
    }
  });
});

describe('round entry container (US4, FR-018, FR-020)', () => {
  it('the entry card and the fix dialog wrapper are inline-size containers', async () => {
    const screen = await open([1180, 820], match(5));
    const card = byTestId('round-entry');
    expect(getComputedStyle(card).containerType).toBe('inline-size');
    // A game that ignores the container just fills the column.
    const root = card.firstElementChild as Element;
    const padding = parseFloat(getComputedStyle(card).paddingLeft) * 2;
    expect(Math.abs(box(root).width - (box(card).width - padding))).toBeLessThanOrEqual(1);

    await screen.getByTestId('open-history').click();
    await screen.getByTestId('history-round').first().click();
    const fixEntry = document.querySelector('dialog[open] input')?.closest('.\\@container');
    expect(fixEntry).not.toBeNull();
    expect(getComputedStyle(fixEntry as Element).containerType).toBe('inline-size');
  });
});
