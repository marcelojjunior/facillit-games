/**
 * MECHE-MECHE round entry (spec 005 FR-002, FR-012, FR-014, research D4; the
 * round-entry contract of spec 003, rule 7).
 */
import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import {
  RoundEntryHarness,
  submitControls,
} from '../../../tests/fixtures/games/round-entry-harness';
import mecheMeche from '.';

const names = ['Ana', 'Bia', 'Caio', 'Duda', 'Edu', 'Fabi', 'Gil'];
const seven = names.map((name) => ({ id: `p-${name}`, name }));
const { RoundEntry } = mecheMeche;

function pressed(root: HTMLElement): string[] {
  return [...root.querySelectorAll('button[aria-pressed="true"]')].map(
    (button) => button.getAttribute('aria-label') ?? '',
  );
}

/** Everything pressed except the "no score" buttons, which start pressed. */
function chosen(root: HTMLElement): string[] {
  return pressed(root).filter((label) => !label.endsWith('sem pontuação'));
}

describe('MECHE-MECHE RoundEntry', () => {
  it('renders an empty round: every player with no score and no bonus', async () => {
    const screen = await render(
      <RoundEntryHarness Entry={RoundEntry} players={seven} emitted={[]} />,
    );
    expect(chosen(screen.container)).toEqual([]);
    expect(pressed(screen.container)).toHaveLength(7);
    expect(submitControls(screen.container)).toEqual([]);
  });

  it('renders a valid value', async () => {
    const screen = await render(
      <RoundEntryHarness
        Entry={RoundEntry}
        players={seven}
        initial={{ scores: { 'p-Ana': 70 }, bonus: ['p-Ana'] }}
        emitted={[]}
      />,
    );
    expect(chosen(screen.container).sort()).toEqual(['Ana: 70 pontos', 'Bônus de +10 para Ana']);
  });

  it.each([42, null, 'texto', [], { scores: 'x' }, { bonus: 5 }, { scores: { 'p-Ana': 'x' } }])(
    'renders garbage %j as an empty round, without throwing',
    async (garbage) => {
      const screen = await render(
        <RoundEntryHarness Entry={RoundEntry} players={seven} initial={garbage} emitted={[]} />,
      );
      await expect.element(screen.getByText('Ana', { exact: true })).toBeVisible();
      expect(chosen(screen.container)).toEqual([]);
    },
  );

  it('emits a round the rules accept after a normal interaction', async () => {
    const emitted: unknown[] = [];
    const screen = await render(
      <RoundEntryHarness Entry={RoundEntry} players={seven} emitted={emitted} />,
    );
    await screen.getByRole('button', { name: 'Ana: 70 pontos', exact: true }).click();
    await screen.getByRole('button', { name: 'Bia: 60 pontos', exact: true }).click();
    await screen.getByRole('button', { name: 'Bônus de +10 para Caio', exact: true }).click();

    const last = emitted.at(-1);
    expect(last).toEqual({ scores: { 'p-Ana': 70, 'p-Bia': 60 }, bonus: ['p-Caio'] });
    expect(mecheMeche.validateRound(last, seven)).toEqual({ ok: true });
  });

  it('shows a taken score as taken for the others, and frees it when given up', async () => {
    const emitted: unknown[] = [];
    const screen = await render(
      <RoundEntryHarness Entry={RoundEntry} players={seven} emitted={emitted} />,
    );
    await screen.getByRole('button', { name: 'Ana: 70 pontos', exact: true }).click();
    await expect
      .element(screen.getByRole('button', { name: 'Bia: 70 pontos, já é de Ana', exact: true }))
      .toBeDisabled();

    // Re-tapping her own score clears it.
    await screen.getByRole('button', { name: 'Ana: 70 pontos', exact: true }).click();
    expect(emitted.at(-1)).toEqual({ scores: {}, bonus: [] });
    await expect
      .element(screen.getByRole('button', { name: 'Bia: 70 pontos', exact: true }))
      .toBeEnabled();
  });

  it('"—" clears a score; the bonus toggles off again', async () => {
    const emitted: unknown[] = [];
    const screen = await render(
      <RoundEntryHarness Entry={RoundEntry} players={seven} emitted={emitted} />,
    );
    await screen.getByRole('button', { name: 'Bia: 60 pontos', exact: true }).click();
    await screen.getByRole('button', { name: 'Bia: sem pontuação', exact: true }).click();
    await screen.getByRole('button', { name: 'Bônus de +10 para Bia', exact: true }).click();
    await screen.getByRole('button', { name: 'Bônus de +10 para Bia', exact: true }).click();
    expect(emitted.at(-1)).toEqual({ scores: {}, bonus: [] });
  });

  it('fits 7 players at 360 px: no sideways scroll, every target ≥ 44×44 (FR-014)', async () => {
    const screen = await render(
      <RoundEntryHarness Entry={RoundEntry} players={seven} emitted={[]} />,
    );
    await expect.element(screen.getByText('Gil', { exact: true })).toBeVisible();
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
    const small = [...screen.container.querySelectorAll('button')]
      .map((button) => button.getBoundingClientRect())
      .filter((box) => box.width < 43.5 || box.height < 43.5);
    expect(small).toEqual([]);
  });
});

describe('MECHE-MECHE RoundEntry in a size container (spec 012 FR-019)', () => {
  const five = seven.slice(0, 5);

  async function rowsAt(width: number) {
    const screen = await render(
      <div className="@container" style={{ width }}>
        <RoundEntryHarness Entry={RoundEntry} players={five} emitted={[]} />
      </div>,
    );
    const root = (screen.container.querySelector('.\\@container') as Element)
      .firstElementChild as Element;
    return [...root.children].map((row) => row.getBoundingClientRect());
  }

  it('at 600 px: two players per row, Tab in roster order', async () => {
    const [first, second, third] = (await rowsAt(600)) as [DOMRect, DOMRect, DOMRect];
    expect(Math.abs(first.top - second.top)).toBeLessThanOrEqual(1);
    expect(first.right).toBeLessThanOrEqual(second.left);
    expect(third.top).toBeGreaterThanOrEqual(first.bottom);

    const order: string[] = [];
    (document.activeElement as HTMLElement | null)?.blur();
    for (let step = 0; step < 40; step += 1) {
      await userEvent.tab();
      const label = document.activeElement?.getAttribute('aria-label') ?? '';
      const name = five.find(
        (player) => label.startsWith(`${player.name}:`) || label.endsWith(` ${player.name}`),
      )?.name;
      if (name !== undefined && order.at(-1) !== name) order.push(name);
    }
    expect(order.slice(0, five.length)).toEqual(five.map((player) => player.name));
  });

  it('at 320 px: one column', async () => {
    const [first, second] = (await rowsAt(320)) as [DOMRect, DOMRect];
    expect(second.top).toBeGreaterThanOrEqual(first.bottom);
  });
});
