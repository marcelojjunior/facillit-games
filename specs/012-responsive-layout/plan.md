# Implementation Plan: Responsive layout for tablet and desktop

**Branch**: `feature/responsive-layout` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

**Input**: [spec.md](./spec.md), after the clarify session of 2026-12-22 (the
owner's four decisions) and its second pass (the analysis findings). This
plan reflects both.

## Summary

The app gets a second layout. A custom Tailwind variant, `two-col` (viewport at
least 640 px wide **and** 480 px tall), turns on two columns and a 1152 px
frame; everything else, including every phone in landscape, keeps today's
448 px single column ([research](./research.md) D1). On the match screen the
left column holds the title, actions, settings line, and standings, and the
right column holds the round entry with the confirm bar as its sticky footer
(D2, D4). Setup, winner, the game list, and three dialogs use the width too.
At every size the fix and finish dialogs keep their actions visible (D7) and
the page keeps focused controls clear of the bar (D3); short landscape
screens get a compact bar (`short` variant, FR-011). The shell marks the round
entry as a size container (D8); LEVA and MECHE-MECHE put their players in 2
columns from 576 px of container width, inside their own folders. No stored
data, no game contract, and no dependency changes.

**How the phone in landscape is told apart from the iPad upright**: by height.
Width cannot do it (phones in landscape are 667–932 px wide, iPads upright
744–834 px). The two columns require `width >= 40rem and height >= 30rem`
(480 px): phones in landscape are about 430 px tall or less, the smallest
tablet in landscape about 744 px. Short windows and 200% zoom on a laptop also
fall to the single column, which is the correct reflow (D1).

## Technical Context

**Language/Version**: TypeScript ~6.0.3 (strict), React 19.3.1, Astro 7.4.4
**Primary Dependencies**: Tailwind 4 (already installed: `@custom-variant`,
container queries, stacked variants); none new
**Storage**: N/A (no change to `localStorage` or `schemaVersion`)
**Testing**: Vitest `browser` project (Chromium, default 360×640, resized with
`page.viewport()`); `tests/static-build.test.ts` for the loading frame
**Target Platform**: static site; phones first, then tablets (iPadOS 16+
Safari, Chrome) and desktop browsers
**Project Type**: client-side web app (shell + two games)
**Performance Goals**: no change to island JavaScript beyond class strings
**Constraints**: island JS ≤ 90 KiB gzip; 44 px targets; tokens only; page
order unchanged; the shell never names a game
**Scale/Scope**: 4 screens, 3 dialog widths, 2 game entries; sizes tested
360×640, 740×360, 820×1180, 1180×820 (1440×900 by hand)

## Constitution Check

*Gate: before research, and again after design.*

| Principle | Status | Note |
|---|---|---|
| I. Pure client-side | PASS | CSS only; no network, no server. |
| II. A game is a plugin | PASS | The shell marks a generic container (`@container` on the round entry card and on a wrapper in the fix sheet) and names no game. LEVA and MECHE-MECHE adapt in `src/games/<id>/RoundEntry.tsx`. `GameDefinition` unchanged. `tests/shell-boundary.test.ts` still applies. |
| III. Pure, tested rules | N/A | No rule changes. |
| IV. `client:only` island | PASS | No new island. `LoadingFrame.astro` imports a class string from `parts/styles.ts` at build time; it reads no match state. |
| V. TypeScript `strict` | PASS | One new optional prop (`Dialog.size`), typed as a union. |
| VI. Mobile-first | PASS | The single column is unchanged and stays the base; the two columns are progressive (`two-col:`). Targets stay ≥ 44 px (the compact bar button is 48 px). On a tablet the confirm button sits under the entry it confirms. Dark mode is tested in every layout. |
| VII. Versioned schema | N/A | No stored data change. |
| VIII. Spec before code | PASS | `spec.md` is committed before any code (T001). The replaced requirements of specs 003 and 004 are recorded in this spec's clarify session and get pointers (T027). |
| IX. English in the repo | PASS | No new user-visible copy; all docs and code in English. |
| Fixed stack | PASS | No new dependency or layer. |

**Re-check after design**: PASS. The new wrappers, the `size` prop, and the
two variants add no dependency and no game knowledge to the shell.

## Design

### Variants and global rules (`src/styles/global.css`)

```css
@custom-variant two-col (@media (width >= 40rem) and (height >= 30rem));
@custom-variant short (@media (width >= 40rem) and (height < 30rem));

html:has([data-confirm-bar]) { scroll-padding-bottom: 7rem; }
html:has([data-confirm-bar][data-problems]) { scroll-padding-bottom: 18rem; }
```

The 1024 px refinements are written `two-col:lg:` (D1). Shell layout code uses
no bare `sm:`/`md:`/`lg:`, so no two-column rule reaches a short screen.

### Shared class strings (`src/shell/ui/parts/styles.ts`)

- `frameWidth`: `mx-auto max-w-md px-4 two-col:max-w-6xl two-col:px-6`, used by the
  `MatchApp` header and `main`, `Notices`, and `LoadingFrame.astro` (D5).
- `dialogActions`: the sticky action row of a dialog, on the surface token
  (D7).

### Per file

| File | Change | FR |
|---|---|---|
| `src/styles/global.css` | `two-col` and `short` variants; scroll padding | FR-001, FR-010, FR-011 |
| `src/shell/ui/parts/styles.ts` | `frameWidth`, `dialogActions` | FR-003, FR-009 |
| `src/shell/ui/MatchApp.tsx` | header and `main` use `frameWidth` | FR-003 |
| `src/shell/ui/parts/Notices.tsx` | uses `frameWidth` | FR-003 |
| `src/components/LoadingFrame.astro` | header uses `frameWidth` | FR-003 |
| `src/shell/ui/screens/InProgress.tsx` | left and right wrappers in page order; the section becomes `two-col:grid two-col:grid-cols-[clamp(15rem,35%,18rem)_minmax(0,1fr)] two-col:lg:grid-cols-[24rem_minmax(0,1fr)] two-col:items-start`, gap 24/32 px; `pb-28`/`pb-72` only in one column; `@container` on the entry card; finish dialog `size="table"` with `dialogActions`; history dialog `size="table"` | FR-006, FR-008, FR-009, FR-012, FR-017 |
| `src/shell/ui/parts/ConfirmBar.tsx` | `data-confirm-bar`, `data-problems`; `two-col:sticky two-col:inset-x-auto two-col:rounded-card two-col:border-t-0` (rounded, no top border, research D2); inner and button lose `max-w-md` only under `two-col:`; `short:pt-2`, button `short:min-h-12` | FR-006, FR-010, FR-011, FR-021 |
| `src/shell/ui/parts/Dialog.tsx` | `size?: 'default' \| 'table' \| 'entry'` → `two-col:max-w-3xl` / `two-col:max-w-2xl` | FR-008 |
| `src/shell/ui/parts/FixSheet.tsx` | `size="entry"`; `@container` wrapper around `RoundEntry`; `dialogActions` | FR-008, FR-009, FR-017 |
| `src/shell/ui/screens/GameList.tsx` | greeting `two-col:max-w-160`; list `two-col:grid two-col:grid-cols-2 two-col:lg:grid-cols-3` | FR-004 |
| `src/shell/ui/screens/Setup.tsx` | `two-col:grid two-col:grid-cols-2 two-col:max-w-4xl`; heading spans both; players card left; settings card and actions right, at the top | FR-005 |
| `src/shell/ui/screens/Winner.tsx` | left (ribbon, mascot, names, podium) and right (standings, actions) wrappers; `two-col:grid two-col:grid-cols-2` | FR-007 |
| `src/shell/ui/parts/Podium.tsx` | `mx-auto max-w-lg` (512 px) | FR-007 |
| `src/games/leva/RoundEntry.tsx` | root `grid gap-3 @xl:grid-cols-2`; the card-count row and the step button `@xl:col-span-2` | FR-019 |
| `src/games/meche-meche/RoundEntry.tsx` | root `grid gap-3 @xl:grid-cols-2` | FR-019 |

The exact utilities are the Developer's call as long as the widths and
behaviors of the spec hold; the designer's `prototipo/proposta.css` is a
visual reference, not code to copy.

### What does not change

- The confetti is `fixed inset-0` already: it covers the whole screen in every
  layout (FR-016). Reduced motion is untouched.
- Every dialog other than history, finish, and fix stays `max-w-md`.
- The single column: every class added is behind `two-col:` or `short:`, except
  the dialog actions (FR-009), the scroll padding (FR-010), and the
  `@container` marks, which do not change the layout by themselves.

### Docs (part of the delivery)

- `specs/003-shell-screens/contracts/round-entry.md`: a rule 8, "Width": the
  entry runs in a size container about 296–656 px wide (up to about 632 px in
  the fix dialog); it may use container
  variants (`@xl:` and so on) and must not use viewport breakpoints (FR-022).
- `specs/004-game-style-ui/spec.md` FR-017b, `specs/003-shell-screens/spec.md`
  FR-024, and `specs/003-shell-screens/research.md` D10: a one-line pointer
  "In the two-column layout, replaced by spec 012 FR-021" (FR-021).

### Tests

See research D9.

- New `src/shell/ui/responsive.browser.test.tsx` (shell, fixture games): layout
  per size, bar position, scroll width, Tab order, focus not hidden, dialog
  actions, dark theme.
- `src/shell/ui/layout.browser.test.tsx`: the 1280×800 "wide screens (spec 004
  FR-017b)" test now checks the button centered in the column's bar.
- `tests/static-build.test.ts`: the loading frame header carries the frame
  width classes.
- Each game's `RoundEntry.browser.test.tsx` (2 columns at a ≥ 576 px container,
  1 column below) and `match.browser.test.tsx` (no page scroll at 1180×820 and
  820×1180 with 5 players).

## Project Structure

### Documentation (this feature)

```text
specs/012-responsive-layout/
├── spec.md
├── plan.md               # this file
├── research.md           # D1–D10
├── contracts/layout.md   # layouts, widths, and the round entry container
├── quickstart.md         # by hand, at five sizes and on a real iPad
├── checklists/
│   ├── requirements.md   # spec quality
│   └── layout.md         # layout, accessibility, and plugin boundary
├── tasks.md
└── analysis.md
```

No `data-model.md`: no stored data or entity changes (spec, Key Entities).

### Source Code (repository root)

```text
src/
├── styles/global.css                  # variants, scroll padding
├── components/LoadingFrame.astro      # frame width
├── shell/ui/
│   ├── MatchApp.tsx                   # frame width
│   ├── responsive.browser.test.tsx    # new
│   ├── layout.browser.test.tsx        # 1280×800 test updated
│   ├── parts/{styles.ts, ConfirmBar.tsx, Dialog.tsx, FixSheet.tsx, Notices.tsx, Podium.tsx}
│   └── screens/{GameList.tsx, Setup.tsx, InProgress.tsx, Winner.tsx}
└── games/
    ├── leva/{RoundEntry.tsx, RoundEntry.browser.test.tsx, match.browser.test.tsx}
    └── meche-meche/{RoundEntry.tsx, RoundEntry.browser.test.tsx, match.browser.test.tsx}
tests/static-build.test.ts             # loading frame width
```

**Structure Decision**: the existing single project; shell files under
`src/shell/ui/`, game files only inside their own folders.

## Complexity Tracking

No constitution violations.
