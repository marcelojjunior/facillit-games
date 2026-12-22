---

description: "Task list for 012-responsive-layout"
---

# Tasks: Responsive layout for tablet and desktop

**Input**: [spec.md](./spec.md), [plan.md](./plan.md),
[research.md](./research.md), [contracts/layout.md](./contracts/layout.md),
[quickstart.md](./quickstart.md)

Rules:

- Tests first: each story's browser tests are written and fail before its
  code.
- The shell never names a game; shell tests use fixture games only (spec 003
  FR-025, `tests/shell-boundary.test.ts`).
- Layout classes in the shell use the `two-col:`, `two-col:lg:`, and `short:`
  variants only, never bare `sm:`/`md:`/`lg:` (contracts/layout.md).
- Game entries use container variants only (`@xl:`), never viewport variants
  (FR-018).
- Page order never changes: no `order-*`, no `*-reverse` (FR-012).
- Tokens only; every target ≥ 44×44 px.
- Before each commit, the full gate (`pnpm build && pnpm test && pnpm
  typecheck && pnpm lint && pnpm format:check`).
- Commits only with the owner's authorization; no AI attribution.

Browser tests resize with `page.viewport(width, height)` (as in
`src/shell/ui/layout.browser.test.tsx`) and restore 360×640 after each test.
"No horizontal scroll" means `document.documentElement.scrollWidth <=
innerWidth`; "visible without scrolling" means the element's bounding box is
inside the viewport (or the dialog) at scroll 0.

## Phase 1: Setup

- [x] T001 Commit the spec before any code (constitution VIII): `specs/012-responsive-layout/`, as `docs(specs): specify responsive layout` (authorized by the owner through the PM on 2026-12-22; local commit only, no push).

## Phase 2: Foundational (blocks every story)

- [ ] T002 Add the `two-col` and `short` custom variants and the match-screen scroll padding (`html:has([data-confirm-bar])` 7rem; with `[data-problems]` 18rem) to `src/styles/global.css`, per plan §Design (FR-001, FR-010, FR-011, research D1, D3).
- [ ] T003 Add `frameWidth` and `dialogActions` class strings to `src/shell/ui/parts/styles.ts`, per plan §Design (FR-003, FR-009, research D5, D7).

**Checkpoint**: the gate is green; nothing on screen changes yet.

## Phase 3: User Story 1 — Play a match on a tablet (P1) 🎯 MVP

**Goal**: two columns on the match screen, with the confirm bar as the round
column's sticky footer and a shared 1152 px frame.

**Independent test**: at 820×1180 and 1180×820, a match shows standings left,
entry right, the bar under the entry; the Tab order and focus rules hold.

- [ ] T004 [US1] Write failing tests in new `src/shell/ui/responsive.browser.test.tsx`, `describe('two columns')`, at 820×1180 and 1180×820 (FR-001), with a fixture game and 5 players:
  - header, notices, and `main` share the same left and right edges, `main` at most 1152 px wide (FR-003);
  - the standings sit left of the round entry, side by side (FR-006);
  - the confirm bar lies within the right column (left edge ≥ entry left edge, width = column width), the button centered in it, and the bar bottom ≤ viewport bottom (FR-006, FR-021, SC-005);
  - the page has no horizontal scroll (FR-013, SC-004);
  - Tab from the top reaches header, left column, entry, then "Confirmar rodada", in that order (FR-012, SC-006);
  - with 10 players (so the page scrolls) and a rejected round (reasons showing), each control focused by Tab in the entry has its bottom above the bar's top (FR-010, SC-006);
  - the same checks with the dark theme on (FR-015, SC-008).
- [ ] T005 [US1] Change the "wide screens (spec 004 FR-017b)" test in `src/shell/ui/layout.browser.test.tsx` (1280×800) to check the button centered in the round column's bar, not in the viewport (FR-021).
- [ ] T006 [US1] Extend `tests/static-build.test.ts`: the built loading frame header carries the `frameWidth` classes (`max-w-md`, `two-col:max-w-6xl`) (FR-003).
- [ ] T007 [P] [US1] Use `frameWidth` for the header and `main` in `src/shell/ui/MatchApp.tsx`, the notices in `src/shell/ui/parts/Notices.tsx`, and the header in `src/components/LoadingFrame.astro` (FR-003). Makes T006 and the frame checks of T004 pass.
- [ ] T008 [US1] In `src/shell/ui/screens/InProgress.tsx`: wrap the title row, settings line, and standings in a left wrapper and the round entry card plus `ConfirmBar` in a right wrapper, in the current page order; the section becomes the `two-col:` grid of plan §Design (`two-col:lg:` 384 px left column); keep `pb-28`/`pb-72` for the single column only (FR-006, FR-012, research D4).
- [ ] T009 [US1] In `src/shell/ui/parts/ConfirmBar.tsx`: add `data-confirm-bar` and `data-problems` (when reasons show); under `two-col:` make the bar `sticky bottom-0`, column-wide, rounded, with the inner `max-w-md` lifted; the base stays fixed and full-width (FR-006, FR-010, FR-015, research D2). Makes T004 and T005 pass.

**Checkpoint**: US1 works on its own; 360×640 looks as before.

## Phase 4: User Story 2 — The phone stays as it is (P1)

**Goal**: phones upright and in landscape keep one 448 px column and the
full-width bar; dialog actions are always visible.

**Independent test**: at 360×640 and 740×360, one column with the bar fixed
across the full width; the fix and finish dialogs show their actions.

- [ ] T010 [US2] Write failing tests in `src/shell/ui/responsive.browser.test.tsx`, `describe('single column')`, at 360×640 and 740×360 (FR-001):
  - `main` at most 448 px wide and centered; the bar spans the full viewport width at the bottom (FR-002, SC-003);
  - at 740×360 the confirm button is at least 48 px and under 56 px tall; at 360×640 it is 56 px (FR-011, FR-014);
  - no horizontal scroll (FR-013, SC-004); "Confirmar rodada" inside the viewport (SC-005);
  - with 10 players, the fix-round dialog's "Salvar" and the finish dialog's "Finalizar" are inside the dialog's visible box without scrolling it (FR-009, SC-005);
  - with a rejected round, a focused control in the entry stays above the bar (FR-010);
  - the same checks with the dark theme on (SC-008).
- [ ] T011 [US2] Add the `short:` compact bar to `src/shell/ui/parts/ConfirmBar.tsx` (smaller top padding, button `short:min-h-12`) (FR-011; after T009, same file).
- [ ] T012 [US2] Apply `dialogActions` to the action row in `src/shell/ui/parts/FixSheet.tsx` and to the finish dialog's actions in `src/shell/ui/screens/InProgress.tsx` (FR-009, FR-015, research D7; after T008, same file). Makes T010 pass.

**Checkpoint**: US1 and US2 pass together.

## Phase 5: User Story 3 — The other screens use the width (P2)

**Goal**: game list, setup, winner, and the wide dialogs use the two-column
layout.

**Independent test**: at 1180×820 with 5 players, "Iniciar partida" and
"Revanche" are visible without scrolling; the dialogs have their widths.

- [ ] T013 [US3] Write failing tests in `src/shell/ui/responsive.browser.test.tsx`, `describe('other screens')`:
  - at 1180×820: the game list in 3 columns and the greeting at most 640 px; at 820×1180, 2 columns (FR-004);
  - setup at most 896 px wide, players card left, "Iniciar partida" right and inside the viewport with 5 players (FR-005, SC-007);
  - winner: podium at most 512 px wide and left of the standings; "Revanche" inside the viewport with 5 players (FR-007, SC-007);
  - history and finish dialogs at most 768 px and wider than 448 px; fix dialog at most 672 px; home, rename, abandon, remove-last-round, and more-actions dialogs at most 448 px (FR-008);
  - at 740×360 every dialog is at most 448 px wide (FR-002);
  - no horizontal scroll on each screen at 820×1180 and 1180×820 (SC-004).
- [ ] T014 [US3] Add `size?: 'default' | 'table' | 'entry'` to `src/shell/ui/parts/Dialog.tsx` (`two-col:max-w-3xl`, `two-col:max-w-2xl`); pass `size="table"` to the history and finish dialogs in `src/shell/ui/screens/InProgress.tsx` and `size="entry"` in `src/shell/ui/parts/FixSheet.tsx` (FR-008, research D6).
- [ ] T015 [P] [US3] Two-column game list in `src/shell/ui/screens/GameList.tsx` (FR-004).
- [ ] T016 [P] [US3] Two-column setup in `src/shell/ui/screens/Setup.tsx`, page order kept (FR-005, FR-012).
- [ ] T017 [P] [US3] Two-column winner in `src/shell/ui/screens/Winner.tsx` and the 512 px podium in `src/shell/ui/parts/Podium.tsx`, page order kept (FR-007, FR-012). With T014–T016, makes T013 pass.

**Checkpoint**: all shell screens adapt; 360×640 unchanged.

## Phase 6: User Story 4 — Games use the width (P2)

**Goal**: the round entry runs in a size container; LEVA and MECHE-MECHE put
players in 2 columns from 576 px.

**Independent test**: at 1180×820 and 820×1180, 5-player LEVA (round 5) and
MECHE-MECHE matches need no page scroll.

- [ ] T018 [US4] Write failing tests in `src/shell/ui/responsive.browser.test.tsx`, `describe('round entry container')`: the round entry card and the fix sheet's entry wrapper have computed `container-type: inline-size`; a fixture entry that ignores the container fills the area in one column (FR-017, FR-020).
- [ ] T019 [US4] Mark the containers: `@container` on the round entry card in `src/shell/ui/screens/InProgress.tsx` and on a wrapper around `RoundEntry` in `src/shell/ui/parts/FixSheet.tsx`, naming no game (FR-017, constitution II). Makes T018 pass.
- [ ] T020 [P] [US4] Write failing tests in `src/games/leva/RoundEntry.browser.test.tsx`: inside a 600 px `@container` wrapper, players 1 and 2 share a row and player 3 starts the next (row by row), the card-count row and the step button span both columns, and Tab follows roster order; inside a 320 px wrapper, one column (FR-012, FR-019).
- [ ] T021 [P] [US4] Implement in `src/games/leva/RoundEntry.tsx`: root `grid gap-3 @xl:grid-cols-2`; non-player rows `@xl:col-span-2` (FR-019). Makes T020 pass.
- [ ] T022 [P] [US4] Write failing tests in `src/games/meche-meche/RoundEntry.browser.test.tsx`, as T020 for its player blocks (FR-012, FR-019).
- [ ] T023 [P] [US4] Implement in `src/games/meche-meche/RoundEntry.tsx`: root `grid gap-3 @xl:grid-cols-2` (FR-019). Makes T022 pass.
- [ ] T024 [P] [US4] Add to `src/games/leva/match.browser.test.tsx`: a 5-player match in round 5, with all 5 players still in (the worst case), at 1180×820 and 820×1180 has `scrollHeight <= innerHeight` (SC-001, SC-002; needs US1).
- [ ] T025 [P] [US4] Add to `src/games/meche-meche/match.browser.test.tsx`: a 5-player match at 1180×820 and 820×1180 has `scrollHeight <= innerHeight` (SC-001, SC-002; needs US1).
- [ ] T026 [US4] Add rule 8, "Width", to `specs/003-shell-screens/contracts/round-entry.md`: the entry runs in a size container about 296–656 px wide (up to about 632 px in the fix dialog); it may use container variants and must not use viewport breakpoints; no `GameDefinition` change (FR-018, FR-022).

**Checkpoint**: every story passes; the shell still names no game.

## Phase 7: Polish

- [ ] T027 Add a one-line pointer "In the two-column layout, replaced by spec 012 FR-021" to `specs/004-game-style-ui/spec.md` FR-017b, `specs/003-shell-screens/spec.md` FR-024, and `specs/003-shell-screens/research.md` D10 (FR-021).
- [ ] T028 Run the full gate; confirm island JS ≤ 90 KiB gzip (`tests/static-build.test.ts`) and `tests/shell-boundary.test.ts` green.
- [ ] T029 Run [quickstart.md](./quickstart.md) by hand (five sizes, zoom, reduced motion and confetti (FR-016), both themes) and its §Risks on real devices (Safari on an iPad, dark theme, virtual keyboard on iPad and Android tablet, Split View); record device, OS, and browser. §Risks is a manual check by the owner or the QA on a real iPad and an Android tablet, after the build is published to the preview; it does not block `/speckit-implement` or T030.
- [ ] T030 Run `/speckit-converge` (QA) after the last task; it appends any unbuilt work.

## Dependencies

- T001 (done) → everything. T002, T003 → every story.
- US1 (T004–T009) → US2 (T011 after T009; T012 after T008) and US4 T024–T025.
- US3 T014 edits `InProgress.tsx` and `FixSheet.tsx`: run after T008 and T012.
- US4 T019 edits `InProgress.tsx` and `FixSheet.tsx`: run after T014.
- T020–T023 (games) only need T002 and can run in parallel with the shell
  phases; T024–T025 need US1 and T021/T023.
- T026, T027 any time after T001. T028–T030 last.

## Parallel opportunities

- T007 alongside T005/T006.
- T015, T016, T017 together (different files).
- T020–T025 in two lanes, LEVA and MECHE-MECHE.
