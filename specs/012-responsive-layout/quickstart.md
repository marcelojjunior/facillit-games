# Quickstart: validate the responsive layout

## Automated

```bash
pnpm build && pnpm test && pnpm typecheck && pnpm lint && pnpm format:check
```

Expect: `src/shell/ui/responsive.browser.test.tsx` green at 360×640, 740×360,
820×1180, and 1180×820, in light and dark; the updated 1280×800 test in
`layout.browser.test.tsx` green; the LEVA and MECHE-MECHE entry and match
browser tests green (2 columns from 576 px of container width; no page scroll
at 1180×820 and 820×1180 with 5 players); `tests/shell-boundary.test.ts` and
`tests/static-build.test.ts` green; island JS still ≤ 90 KiB gzip.

## By hand in a desktop browser (`pnpm dev`, device mode, light and dark)

Use a 5-player LEVA match in round 5 and a 5-player MECHE-MECHE match.

1. **360×640**: as before this feature. One column, bar fixed across the full
   width, 56 px button. Open "Corrigir rodada" on a round: "Salvar" visible
   without scrolling the dialog (SC-005).
2. **740×360 (phone in landscape)**: one column at most 448 px wide, bar
   across the full width, button 48 px tall (FR-011). No sideways scroll.
   Dialogs are 448 px wide. Fix dialog and finish dialog: actions visible.
3. **820×1180 (iPad upright)**: two columns; the bar is under the entry,
   column-wide, rounded, button centered. No page scroll (SC-002). Tab from
   the top: header, left column, entry, "Confirmar rodada" (SC-006). Make a
   round invalid: reasons show inside the bar; tab through the entry: no
   focused control hides behind the bar (FR-010).
4. **1180×820 (iPad in landscape)**: two columns, left column 384 px; LEVA and
   MECHE-MECHE players in 2 columns, row by row; no page scroll (SC-001).
   Setup with 5 players: "Iniciar partida" visible; finish the match:
   "Revanche" visible (SC-007). History dialog 768 px wide; fix dialog 672 px,
   with players in 2 columns.
5. **1440×900**: content centered at 1152 px; header, notices, and main share
   the same edges; reload and watch the loading frame: its header has the same
   edges as the app header.
6. **200% zoom at 1280×800**: one column (the viewport is 640×400 CSS px).
7. **Reduced motion** (DevTools rendering): no animation; the confetti still
   covers the whole screen at 1180×820.
8. At every size above: no sideways scroll on any screen (SC-004), in both
   themes (SC-008).

## Risks not verified by the designer (real devices)

Run these before release; record the device, OS, and browser.

1. **Safari on a real iPad (iPadOS 16+)**, upright and in landscape: the
   sticky bar stays stuck while scrolling, its translucent blur shows, and
   `scroll-padding-bottom` keeps a focused control above the bar (external
   keyboard, Tab).
2. **Dark theme on a real tablet**: the stuck bar and the stuck dialog actions
   use the dark surface; no light band behind them.
3. **Virtual keyboard**: on an iPad, type a name in setup and a number in the
   entry: the focused field stays visible and the bar does not cover it. On an
   Android tablet in landscape, the keyboard may shrink the viewport below
   480 px tall and switch to one column while typing; check that the focused
   field keeps focus and its value, and that the layout comes back when the
   keyboard closes.
4. **Split View / Slide Over on iPad**: a narrow window gets one column; a
   half-screen window on a large iPad may get two.
