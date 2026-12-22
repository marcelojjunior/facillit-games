---

description: "Task list for 011-configurable-starting-lives"
---

# Tasks: Choose the starting lives in LEVA

**Input**: [spec.md](./spec.md), [plan.md](./plan.md),
[research.md](./research.md), [data-model.md](./data-model.md),
[contracts/game-contract-rev5.md](./contracts/game-contract-rev5.md),
[quickstart.md](./quickstart.md)

Rules:

- Tests first (constitution III).
- The shell never names a game; shell tests use test games only (spec 003
  FR-025).
- No file under `src/games/meche-meche/` changes (SC-004).
- Tokens only; ≥ 44×44 px.
- Before each commit, the full gate (`pnpm build && pnpm test && pnpm
  typecheck && pnpm lint && pnpm format:check`).
- Commits only with the owner's authorization; no AI attribution.

Re-done on 2026-12-22 after the second clarify pass: the rematch keeps the
previous values (T004, T005, T015), and the value shows during the match
(T022, T023). IDs are kept; the new tasks are numbered after T021 and sit in
Phase 4.

## Phase 1: Setup

- [x] T001 Commit the spec before any code (constitution VIII): `specs/011-configurable-starting-lives/`, as `docs(specs): specify configurable starting lives`

## Phase 2: Foundational — contract rev5, match, persistence, store (blocks every story)

- [x] T002 Write failing tests in `src/shell/game/contract.test.ts`, `describe('settings (rev5)')` (FR-001, FR-003):
  - each invalid declaration throws: empty id, empty label, duplicate id, non-integer `min`/`max`/`initial`, `min > max`, `initial` outside `[min, max]`;
  - `Game.settings` passes through, and is `[]` when absent;
  - `evaluate(rounds, players, { x: 3 })` gives `computeTotals` 3, and `{}` gives the default;
  - `resolveSettings` returns the defaults for `undefined`, `null` for a non-object, the default for a missing key, `null` for 0.5 / below `min` / above `max` / a string, and drops undeclared keys.
- [x] T003 Implement contract rev5 in `src/shell/game/contract.ts` per [contracts/game-contract-rev5.md](./contracts/game-contract-rev5.md). Update the module doc comment (spec 011).
  - `GameSetting`, `SettingValues`, `GameDefinition.settings?`, `Game.settings`.
  - `computeTotals` third parameter; required `settings` on `evaluate`; `RoundEntryProps.settings`; exported `resolveSettings`.
  - Update every caller the compiler lists:
    - `evaluate(…, match.settings ?? {})` in `src/shell/match/store.ts`, `src/shell/match/persistence.ts`, `src/shell/ui/flow.browser.test.tsx`, `tests/two-games.test.ts`, `src/games/leva/rules.test.ts`, and the existing calls in `contract.test.ts`;
    - `settings={match.settings ?? {}}` on the entry in `src/shell/ui/screens/InProgress.tsx` and `src/shell/ui/parts/FixSheet.tsx`;
    - a `settings` prop (default `{}`) in `tests/fixtures/games/round-entry-harness.tsx`;
    - `settings: []` in `stubGame` of `src/games/registry.test.ts`.
  - Make T002 pass.
- [x] T004 Write failing tests in `src/shell/match/match.test.ts`, with an inline test game declaring one setting (`defineGame`, as in `src/shell/ui/contract-rev4.browser.test.tsx`):
  - `createMatch` stores the defaults; a game without settings stores no `settings` field;
  - `setSetting`: in setup sets the value; `in_progress` and `finished` → `invalid_status`; unknown id → `setting_not_found`; non-integer, below `min`, above `max` → `setting_out_of_range`; no match → `no_match`;
  - `addPlayer`, `removePlayer`, `movePlayer`, `start` keep `settings`;
  - `createRematch` after a match played with a changed value (e.g. 3) stores that value, with the same players (FR-008a); `setSetting` still works on the rematch in setup;
  - `createMatch` after that finished match stores the defaults (FR-008a, "Nova partida").
- [x] T005 Implement in `src/shell/match/types.ts` (`Match.settings?`, codes `setting_not_found`, `setting_out_of_range`) and `src/shell/match/match.ts` (`setSetting(match, settingId, value, context)` with `guard(match, ['setting_up'], context)`; defaults in `createMatch`, through `resolveSettings(game.settings, undefined)`, only when the game declares settings; `createRematch` copies `settings` when present, like `players`). Add Portuguese `errorCopy` for both codes in `src/shell/ui/copy.ts`. Make T004 pass.
- [x] T006 Write failing tests in `src/shell/match/persistence.test.ts` with the same inline game:
  - a payload without `settings` loads with the defaults and `notice: null` (FR-010, SC-003);
  - `settings: { x: 0 }` (out of range), `{ x: 1.5 }`, and `settings: 3` discard with `wrong_shape` (FR-011);
  - an undeclared key is dropped;
  - for a game without settings, serialize → parse gives a match with no `settings` field (saved shape unchanged).
- [x] T007 Implement the load step in `src/shell/match/persistence.ts` per data-model.md:
  - `parseMatch` keeps the raw `settings`;
  - after `unknown_game`, `resolveSettings`, and `null` → `discard('wrong_shape')`;
  - attach only when `game.settings` is not empty;
  - pass the values to `evaluate`.
  - Update the "load steps" doc comment. Make T006 pass.
- [x] T008 Add `setSetting(settingId, value)` to `MatchStore` in `src/shell/match/store.ts`, through `apply` like `movePlayer`; `toView` passes `next.settings ?? {}` to `evaluate`. In `src/shell/match/store.test.ts`, add a `setSetting` step before `start` in the reload test (FR-009), and a case where a `setSetting` written by another store instance reaches this one through the storage event (spec Edge Cases, "another tab").

**Checkpoint**: gate green; MECHE-MECHE and the fixture games compile unchanged.

## Phase 3: User Story 1 — Choose the lives before the match (P1) 🎯 MVP

**Goal**: a counter in setup; LEVA starts every player with the chosen lives. **Independent test**: LEVA, Ana and Bia, minus twice, start; "3 vidas"; Ana guesses 1, takes 0: "2 vidas".

- [x] T009 [US1] Create `src/shell/ui/contract-rev5.browser.test.tsx` (expected to fail first; FR-002, FR-006, FR-007) through `MatchApp` with an inline test game declaring one setting (label, `min` 1, `max` 4, `initial` 2) whose `RoundEntry` renders `settings`:
  - setup shows a group named by the label, with the value 2 between "Diminuir {label}" and "Aumentar {label}";
  - minus once: 1, and minus is disabled; plus three times: 4, and plus is disabled;
  - the value is in an `output` with `aria-live="polite"`;
  - start: the entry shows the value, and the standings' totals are computed from it (FR-003);
  - in progress there is no counter (FR-008);
  - a test game without settings shows no counter in setup (US3);
  - at 360 px with 10 players, nothing scrolls sideways and both buttons are ≥ 44×44 px (SC-005).
- [x] T010 [P] [US1] Add `labels.decrease(label)` / `labels.increase(label)` ("Diminuir {label}" / "Aumentar {label}", label in lower case, `pt-BR`) in `src/shell/ui/copy.ts`, and `MinusIcon` in `src/shell/ui/parts/icons.tsx` (same `Icon` wrapper as `PlusIcon`).
- [x] T011 [US1] In `src/shell/ui/screens/Setup.tsx`, when `game.settings` is not empty, add one `card-3d` below the players card and above the start button. Make T009 pass.
  - Each setting is a `role="group"` labelled by its label.
  - − / + use `smallIconButton`, native `disabled` at the limits, and call `act(() => store.setSetting(id, value ∓ 1))`.
  - The value sits in `<output aria-live="polite">` between them.
  - Update the doc comment (spec 011).
- [x] T012 [US1] Write failing tests in `src/games/leva/rules.test.ts` (FR-012, SC-002):
  - normal: `computeTotals` with `{ startingLives: 3 }` and one miss of 1 → 2;
  - edge: 1 life and one miss → 0 (out); 1 life and every player misses in round 1 → `nextRound` reports nobody alive (the "Ninguém sobrou" path of spec 007); 10 lives, no round → 10;
  - tie: two players at 7 with equal losses → both winners;
  - `nextRound(rounds, players, { startingLives: 3 })` reports lives from 3;
  - `leva.evaluate(rounds, players, {})` starts from 5;
  - `leva.settings` equals the declaration.
  - Replace the `STARTING_LIVES` test.
- [x] T013 [US1] Implement in `src/games/leva/` (FR-004, FR-005) and make T012 pass:
  - `index.ts`: declare `settings: [{ id: 'startingLives', label: 'Vidas iniciais', min: 1, max: 10, initial: 5 }]`;
  - `rules.ts`: remove `STARTING_LIVES`; add `startingLives(settings)` using the declared default; `computeTotals` and `nextRound(rounds, players, settings)` start from it; the header comment says "the chosen starting lives (spec 011)";
  - `RoundEntry.tsx`: pass `settings` to `nextRound`.
- [x] T014 [US1] In `src/games/leva/RoundEntry.browser.test.tsx`, add a case with `settings={{ startingLives: 3 }}` showing "3 vidas" in round 1; the existing cases keep 5 through the harness default.

**Checkpoint**: gate green; commit `feat: choose the starting lives in LEVA`.

## Phase 4: User Story 2 — The choice holds for the whole match (P1)

**Goal**: reload, fix, and results use the chosen value; old saves load with 5. **Independent test**: LEVA with 7 lives, two rounds, reload, fix round 1; totals from 7.

- [x] T015 [US2] Extend `src/shell/ui/contract-rev5.browser.test.tsx`:
  - setup with the value changed, then unmount and remount from storage: same value (US2-1);
  - a seeded in-progress match with a non-default value: the standings come from it after remount (US2-2);
  - fixing round 1 recomputes from it (US2-3);
  - a seeded match without `settings` loads with the default and no notice (US2-5, SC-003);
  - a seeded `settings` out of range shows the "dados danificados" notice (FR-011);
  - finish a match played with a non-default value: "Revanche" shows the same players and that value (FR-008a, US2-7); abandon it, then "Nova partida" for the same test game shows the default (FR-008a).
- [x] T016 [US2] Fix whatever T015 shows (expected: nothing beyond Phase 2).
- [x] T022 [US2] Extend `src/shell/ui/contract-rev5.browser.test.tsx` (expected to fail first), FR-008b, US2-6:
  - in progress, the test game with a non-default value shows one `match-setting` line "{label}: {value}" right after the round title;
  - a test game with two settings shows two lines, in declaration order;
  - a test game without settings shows no `match-setting` line;
  - setup and the results screen show no such line;
  - at 360 px with a long label, nothing scrolls sideways.
- [x] T023 [US2] Add `labels.settingValue(label, value)` ("{label}: {value}") in `src/shell/ui/copy.ts`, and in `src/shell/ui/screens/InProgress.tsx` render, below the round title, one `<p data-testid="match-setting">` per `game.settings` entry with `match.settings?.[id] ?? initial`; nothing when `game.settings` is empty; tokens only. Update the doc comment (spec 011). Make T022 pass.

## Phase 5: User Story 3 — Games without a choice stay as they are (P2)

- [x] T017 [US3] In `tests/two-games.test.ts`, assert that MECHE-MECHE's `settings` is `[]` (so neither the counter nor the in-match line renders for it, T009/T022) and that LEVA declares `startingLives` (1–10, 5); keep every existing assertion.

## Phase 6: Polish

- [x] T018 [P] Docs:
  - `specs/002-game-contract/contracts/game-contract.md`: pointer to rev5;
  - `specs/002-game-contract/contracts/match-store.md`: `setSetting`, `Match.settings`, the load step;
  - `specs/003-shell-screens/contracts/round-entry.md`: `settings` prop pointer;
  - `specs/003-shell-screens/contracts/screens.md`: the setup counter and the in-match line;
  - `specs/007-leva/spec.md`: a pointer under Clarifications that spec 011 supersedes "always 5; there is no setting" and the 5 in FR-005, FR-009, and the rematch case (a rematch now keeps the previous lives); a pointer to spec 011 also in User Story 1 scenario 3 ("every player has 5 lives");
  - `specs/007-leva/data-model.md`: a pointer to spec 011 at "Lives (totals)" (`lives(p) = 5 − Σ` becomes the chosen starting lives − Σ).
- [x] T019 Grep for the old terms (`STARTING_LIVES`, "5 lives", "starts with 5", "5 vidas") in `src/` and `tests/`: `STARTING_LIVES` none left; "5 vidas" / "5 lives" only where a test checks the default 5 (e.g. `src/games/leva/RoundEntry.browser.test.tsx`) or an unrelated total (`contract-rev4.browser.test.tsx`). In `specs/` and `.specify/bugs/` they may stay only as history (spec 007 carries the T018 pointer).
- [x] T020 Run [quickstart.md](./quickstart.md) by hand at 360×640, light and dark, with VoiceOver for step 9. Confirm `git diff --stat origin/develop -- src/games/meche-meche` is empty (SC-004) and the island budget test is green.
- [x] T021 Mark `specs/011-configurable-starting-lives/spec.md` **Status** as Implemented, recording any difference (constitution VIII).

## Phase 7: Counter focus and announcement (third clarify pass)

- [x] T024 [US1] Browser tests, expected to fail first:
  - `src/shell/ui/contract-rev5.browser.test.tsx`: with the keyboard, focus stays on − at the minimum and on + at the maximum, and a press there changes nothing and shows no error; the `<output>` is `aria-atomic` and its text is `labels.settingValue(label, value)`; the limit checks use `aria-disabled`;
  - `src/shell/ui/player-order.browser.test.tsx`: after "Subir Caio" brings Caio to the top, focus stays on that arrow; the end checks use `aria-disabled`.
- [x] T025 [US1] In `src/shell/ui/screens/Setup.tsx`, one `stepButton(off, onClick)` helper gives the counter and the reorder arrows `aria-disabled` and ignores a press when off (no native `disabled`); the `<output>` gets `aria-atomic="true"` and a visually hidden "{label}: " before the number. In `src/styles/global.css`, `.btn-3d[aria-disabled='true']` looks like `:disabled` and gets no press effect. Make T024 pass.
- [x] T026 [P] Docs: FR-007 and US1-4 here, research D6, plan, quickstart steps 2 and 9, `specs/003-shell-screens/contracts/screens.md`, and spec 010 FR-002 (pointer).

## Dependencies

- T001 → everything.
- T002 → T003 → T004 → T005 → T006 → T007 → T008 → Phases 3–5.
- T009 → T011; T010 parallel with T009; T012 → T013 → T014.
- Phase 3 → Phase 4. In Phase 4: T015 → T016; T022 → T023 (independent of T015). T017 after T013. T018 parallel with Phases 4–5.
- T019, T020, T021 last.
- Phase 7 (third clarify pass): T024 → T025; T026 parallel.

## Implementation strategy

MVP is Phase 3: after it, a group can pick the lives and play. Phase 4 proves
the value survives reloads, fixes, old saves, and the rematch, and adds the
in-match line (T022–T023). Phase 5 is one assertion.
