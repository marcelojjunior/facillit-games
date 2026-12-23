/**
 * LEVA end to end through the real screens (spec 007 SC-001, SC-004, US1,
 * US2; spec 009 SC-001, the starter of every round). Lives in the game folder so no shell file names the game. Lives are
 * hand-computed constants, never recomputed by the rules.
 */
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-react';

import { serializeState, STORAGE_KEY } from '../../shell/match/persistence';
import { roundCopy } from '../../shell/ui/copy';
import MatchApp from '../../shell/ui/MatchApp';
import { createRegistry } from '../registry';
import leva from '.';

const registry = createRegistry([leva]);

async function open(): Promise<RenderResult> {
  return render(<MatchApp registry={registry} />);
}

async function expectScreen(screen: RenderResult, name: string) {
  await expect.element(screen.getByTestId('match-app')).toHaveAttribute('data-screen', name);
}

function tap(screen: RenderResult, name: string) {
  return screen.getByRole('button', { name, exact: true }).click();
}

function row(screen: RenderResult, name: string) {
  return screen.getByTestId('standings').getByTestId('standing-row').filter({ hasText: name });
}

const label = (cards: number, n: number, step: 'palpite' | 'levou') =>
  cards > 1
    ? String(n)
    : step === 'palpite'
      ? n === 1
        ? 'Leva'
        : 'Não leva'
      : n === 1
        ? 'Levou'
        : 'Não levou';

async function guess(screen: RenderResult, cards: number, guesses: Record<string, number>) {
  await expect
    .element(screen.getByTestId('leva-cards'))
    .toHaveTextContent(cards === 1 ? '1 carta' : `${cards} cartas`);
  for (const [name, n] of Object.entries(guesses)) {
    await tap(screen, `${name}: palpite ${label(cards, n, 'palpite')}`);
  }
}

async function result(
  screen: RenderResult,
  next: number,
  cards: number,
  taken: Record<string, number>,
) {
  await screen.getByTestId('leva-step').click();
  for (const [name, n] of Object.entries(taken)) {
    await tap(screen, `${name}: levou ${label(cards, n, 'levou')}`);
  }
  await screen.getByTestId('confirm-round').click();
  await expect.element(screen.getByText(roundCopy(next), { exact: true })).toBeVisible();
}

async function expectLives(screen: RenderResult, lives: Record<string, number>) {
  for (const [name, n] of Object.entries(lives)) {
    await expect
      .element(row(screen, name))
      .toMatchTextContent(new RegExp(`${n} ${Math.abs(n) === 1 ? 'vida' : 'vidas'}$`));
  }
}

function playing(screen: RenderResult): string[] {
  return [
    ...screen
      .getByTestId('round-entry')
      .element()
      .querySelectorAll('[data-testid="leva-player"] [title]'),
  ].map((element) => element.textContent ?? '');
}

/** The list on screen, in setup order, and the only row marked "Começa". */
function expectStarter(screen: RenderResult, order: readonly string[], starter: string) {
  expect(playing(screen)).toEqual(order);
  const marked = [
    ...screen.getByTestId('round-entry').element().querySelectorAll('[data-testid="leva-player"]'),
  ].filter((element) => element.textContent?.includes('Começa'));
  expect(marked.map((element) => element.querySelector('[title]')?.textContent)).toEqual([starter]);
}

beforeEach(() => {
  localStorage.clear();
});

describe('a full LEVA match (SC-001, SC-004)', () => {
  it('matches the hand-computed lives, cards, and winner', async () => {
    let screen = await open();
    await screen.getByTestId('game-option').filter({ hasText: 'LEVA' }).click();
    for (const name of ['Ana', 'Bia', 'Caio', 'Duda']) {
      await screen.getByTestId('player-name-input').fill(name);
      await screen.getByTestId('add-player').click();
      await expect.element(screen.getByTestId('player-name-input')).toHaveValue('');
    }
    await screen.getByTestId('start-match').click();
    await expectScreen(screen, 'in-progress');
    await expectLives(screen, { Ana: 5, Bia: 5, Caio: 5, Duda: 5 });

    // Round 1, 1 card, Ana starts: everybody right → 5 5 5 5.
    expectStarter(screen, ['Ana', 'Bia', 'Caio', 'Duda'], 'Ana');
    await guess(screen, 1, { Ana: 1, Bia: 0, Caio: 0, Duda: 0 });
    await result(screen, 2, 1, { Ana: 1, Bia: 0, Caio: 0, Duda: 0 });
    await expectLives(screen, { Ana: 5, Bia: 5, Caio: 5, Duda: 5 });

    // Round 2, 2 cards, Bia starts: Bia 2/0 −2, Caio 0/1 −1, Duda 2/0 −2 → 5 3 4 3.
    expectStarter(screen, ['Ana', 'Bia', 'Caio', 'Duda'], 'Bia');
    await guess(screen, 2, { Ana: 1, Bia: 2, Caio: 0, Duda: 2 });
    await result(screen, 3, 2, { Ana: 1, Bia: 0, Caio: 1, Duda: 0 });
    await expectLives(screen, { Ana: 5, Bia: 3, Caio: 4, Duda: 3 });

    // Round 3, 3 cards, Caio starts, one trick cancelled (2 of 3 taken): Ana 0/1 −1,
    // Bia 3/0 −3, Duda 3/0 −3 → 4 0 4 0. Bia and Duda are out.
    expectStarter(screen, ['Ana', 'Bia', 'Caio', 'Duda'], 'Caio');
    await guess(screen, 3, { Ana: 0, Bia: 3, Caio: 1, Duda: 3 });
    await result(screen, 4, 3, { Ana: 1, Bia: 0, Caio: 1, Duda: 0 });
    await expectLives(screen, { Ana: 4, Bia: 0, Caio: 4, Duda: 0 });

    // Round 4: the count goes on, 4 cards (FR-010 as revised). Duda, next
    // after Caio, is out, so Ana starts. The guesses
    // survive a reload (SC-004).
    expectStarter(screen, ['Ana', 'Caio'], 'Ana');
    await guess(screen, 4, { Ana: 1, Caio: 1 });
    await screen.unmount();
    screen = await open();
    await expect
      .element(screen.getByRole('button', { name: 'Caio: palpite 1', exact: true }))
      .toHaveAttribute('aria-pressed', 'true');
    // Caio 1/0 −1 → 4 3.
    await result(screen, 5, 4, { Ana: 1, Caio: 0 });
    await expectLives(screen, { Ana: 4, Caio: 3 });

    // Round 5, 5 cards, Caio starts (Bia, next after Ana, is out): Ana 1/0 −1, Caio 0/2 −2 → 3 1.
    expectStarter(screen, ['Ana', 'Caio'], 'Caio');
    await guess(screen, 5, { Ana: 1, Caio: 0 });
    await result(screen, 6, 5, { Ana: 0, Caio: 2 });
    await expectLives(screen, { Ana: 3, Caio: 1 });

    // Round 6, 6 cards, Ana starts (Duda is out): Caio 2/0 −2 → 3 −1 (the real
    // balance, "-1 vida", below Bia and Duda at 0). Ana is left.
    expectStarter(screen, ['Ana', 'Caio'], 'Ana');
    await guess(screen, 6, { Ana: 1, Caio: 2 });
    await result(screen, 7, 6, { Ana: 1, Caio: 0 });
    await expectLives(screen, { Ana: 3, Bia: 0, Caio: -1, Duda: 0 });
    await expect.element(screen.getByTestId('leva-over')).toMatchTextContent('Vitória de Ana!');
    await expect.element(screen.getByTestId('confirm-round')).toBeDisabled();

    await screen.getByTestId('finish-match').click();
    await screen.getByTestId('confirm-finish').click();
    await expectScreen(screen, 'winner');
    await expect.element(screen.getByTestId('winner-names')).toMatchTextContent('Ana');
    await expect.element(screen.getByTestId('podium')).toMatchTextContent('3 vidas');
  });

  it('accepts results adding up to more than the cards (owner, after testing)', async () => {
    const screen = await open();
    await screen.getByTestId('game-option').filter({ hasText: 'LEVA' }).click();
    for (const name of ['Ana', 'Bia']) {
      await screen.getByTestId('player-name-input').fill(name);
      await screen.getByTestId('add-player').click();
      await expect.element(screen.getByTestId('player-name-input')).toHaveValue('');
    }
    await screen.getByTestId('start-match').click();
    // Both took the single card: 2 of 1. Scored as entered → Ana 1/1, Bia 0/1 −1.
    await guess(screen, 1, { Ana: 1, Bia: 0 });
    await result(screen, 2, 1, { Ana: 1, Bia: 1 });
    await expectLives(screen, { Ana: 5, Bia: 4 });
  });
});

describe('elimination order in the standings (bug leva-elimination-ranking)', () => {
  /** Standings as "position name", top to bottom. */
  function standings(screen: RenderResult): string[] {
    return [
      ...screen.getByTestId('standings').element().querySelectorAll('[data-testid="standing-row"]'),
    ].map(
      (element) =>
        `${element.querySelector('[data-testid="medal"]')?.textContent} ${element.querySelector('[title]')?.textContent}`,
    );
  }

  it('owner case 2: one out per round, the last two out together share 1st', async () => {
    // 1 starting life: Ana, Bia, Caio go out at 0 in rounds 1, 2, 3.
    const ids = ['Ana', 'Bia', 'Caio', 'Duda', 'Edu'];
    const play = (cards: number, playing: string[], miss: string) => ({
      cards,
      guesses: Object.fromEntries(playing.map((id) => [id, 0])),
      taken: Object.fromEntries(playing.map((id) => [id, id === miss ? 1 : 0])),
    });
    localStorage.setItem(
      STORAGE_KEY,
      serializeState({
        gameId: leva.id,
        status: 'in_progress',
        players: ids.map((id) => ({ id, name: id })),
        settings: { startingLives: 1 },
        rounds: [play(1, ids, 'Ana'), play(2, ids.slice(1), 'Bia'), play(3, ids.slice(2), 'Caio')],
      }),
    );
    const screen = await open();
    await expect.element(screen.getByTestId('leva-cards')).toHaveTextContent('4 cartas');
    expect(standings(screen)).toEqual(['1º Duda', '1º Edu', '2º Caio', '3º Bia', '4º Ana']);

    // Round 4: Duda and Edu both miss by 1 → both out at 0 in the same round.
    await guess(screen, 4, { Duda: 0, Edu: 0 });
    await result(screen, 5, 4, { Duda: 1, Edu: 1 });
    await expectLives(screen, { Ana: 0, Bia: 0, Caio: 0, Duda: 0, Edu: 0 });
    expect(standings(screen)).toEqual(['1º Duda', '1º Edu', '2º Caio', '3º Bia', '4º Ana']);

    await screen.getByTestId('finish-match').click();
    await screen.getByTestId('confirm-finish').click();
    await expectScreen(screen, 'winner');
    await expect.element(screen.getByTestId('winner-names')).toMatchTextContent(/Duda.*Edu/);
    expect(standings(screen)).toEqual(['1º Duda', '1º Edu', '2º Caio', '3º Bia', '4º Ana']);
  });
});

describe('a whole round on one screen (spec 012 SC-001, SC-002)', () => {
  const ids = ['Ana', 'Bia', 'Caio', 'Duda', 'Edu'];
  const zeros = Object.fromEntries(ids.map((id) => [id, 0]));

  afterAll(async () => {
    await page.viewport(360, 640);
  });

  // Round 5 with all 5 players still in: 5 rows of 6 buttons, the worst case.
  for (const viewport of [
    [1180, 820],
    [820, 1180],
  ] as const) {
    it(`5 players in round 5 fit without scrolling at ${viewport.join('×')}`, async () => {
      await page.viewport(viewport[0], viewport[1]);
      localStorage.setItem(
        STORAGE_KEY,
        serializeState({
          gameId: leva.id,
          status: 'in_progress',
          players: ids.map((id) => ({ id, name: id })),
          rounds: [1, 2, 3, 4].map((cards) => ({ cards, guesses: zeros, taken: zeros })),
        }),
      );
      const screen = await open();
      await expect.element(screen.getByTestId('leva-cards')).toHaveTextContent('5 cartas');
      expect(playing(screen)).toEqual(ids);
      expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight);
    });
  }
});
