# Implementation Plan: Choose the starting lives in LEVA

**Branch**: `feature/configurable-starting-lives` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

**Re-done on 2026-12-22** after the second clarify pass. This plan reflects
both passes of 2026-12-22: the first (range, counter, lock, new match at the
default) and the second (rematch keeps the previous value; the value shows
during the match).

## Summary

Game contract revision 5 lets a game declare per-match whole-number settings
(`settings: { id, label, min, max, initial }[]`). The shell draws one − / +
counter per setting in setup, keeps the chosen values in an optional
`Match.settings` field, locks them once the match starts (a new pure
operation, `setSetting`, allowed only in setup), and passes them to the game's
`computeTotals` and round entry. "Nova partida" starts at the defaults;
"Revanche" keeps the values of the match it repeats. During the match, a line
"{label}: {value}" per setting shows below the round title ("Vidas iniciais:
7"). LEVA declares `startingLives` (1–10, default
5) and drops the `STARTING_LIVES` constant. The saved state stays at
schemaVersion 1: the field is optional, and a match saved without it loads
with the defaults. MECHE-MECHE declares nothing and does not change. No
constitution amendment is needed.

## Technical Context

**Language/Version**: TypeScript ~6.0.3 (strictest), React 19.3.1, Astro 7.4.4
**Primary Dependencies**: none new
**Storage**: `localStorage` key `facillit-games:state`, schemaVersion 1
unchanged; new optional `match.settings` (research D2)
**Testing**: Vitest `unit` (`contract.test.ts`, `match.test.ts`,
`persistence.test.ts`, `store.test.ts`, LEVA `rules.test.ts`) and `browser`
(a contract-rev5 shell test with an inline test game, LEVA browser tests)
**Target Platform**: static site, mobile browsers, 360×640 first
**Project Type**: client-side web app (shell + one game)
**Performance Goals**: n/a
**Constraints**: island JS ≤ 90 KiB gzip (`tests/static-build.test.ts`);
44 px targets; tokens only; the shell never names a game
**Scale/Scope**: one setting today (LEVA); 1–10; 2–10 players

## Constitution Check

| Principle | Verdict | Note |
|---|---|---|
| I Pure client-side | PASS | No network, no dependency. |
| II A game is a plugin | PASS | The game declares the setting; the shell draws the counter and the in-match line from data. No `gameId` test, no game name in `src/shell/` (`tests/shell-boundary.test.ts` keeps guarding it). MECHE-MECHE's folder untouched. |
| III Pure rules | PASS | `computeTotals` and `nextRound` receive the value as an argument; `resolveSettings` and `setSetting` are pure. LEVA tests: normal (3 lives), edge (1 and 10 lives), tie (7 lives). |
| IV `client:only` | PASS | Setup is already inside the island. |
| V strict | PASS | `SettingValues = Readonly<Record<string, number>>`; stored data stays `unknown` until `resolveSettings` checks it; no casts, no `any`. |
| VI Mobile-first | PASS | 44 px buttons (`smallIconButton`), one row per setting, fits 360 px; the in-match line is one short text line under the title, wraps instead of scrolling; dark mode through tokens. |
| VII Versioned schema | PASS | Backward-compatible addition: old payloads load with defaults; invalid values are discarded with the existing notice (research D2). No bump is required because nothing incompatible changes. |
| VIII Spec before code | PASS (gate) | `spec.md` and this plan committed before code (T001). |
| IX Language | PASS | Code and docs in English; "Vidas iniciais", "Diminuir …", "Aumentar …" are UI copy. |

Post-design re-check: PASS (no change after research, data model, and
contract rev5). Re-check after the second clarify pass: PASS. The rematch
change is one field copied in a pure operation; the line is shell-only,
built from declared data, and has no new dependency.

## Design

See [research.md](./research.md), [data-model.md](./data-model.md), and
[contracts/game-contract-rev5.md](./contracts/game-contract-rev5.md).

- **Contract** (`src/shell/game/contract.ts`):
  - new `GameSetting` and `SettingValues` types;
  - `GameDefinition.settings?`, `Game.settings` (always an array);
  - `computeTotals(roundScores, players, settings)`;
  - `Game.evaluate(rounds, players, settings)`;
  - `RoundEntryProps.settings`;
  - `defineGame` validates the declarations and fills missing values with
    defaults before calling `computeTotals`;
  - pure `resolveSettings(declared, stored)`.
- **Match** (`src/shell/match/types.ts`, `match.ts`):
  - optional `Match.settings`;
  - `createMatch` writes the defaults; `createRematch` copies the finished
    match's `settings`, like `players` (FR-008a);
  - new `setSetting(match, settingId, value, context)`, allowed only in
    `setting_up`;
  - new error codes `setting_not_found` and `setting_out_of_range`.
- **Persistence** (`persistence.ts`): `parseMatch` keeps the raw field; after
  the game lookup, `resolveSettings`; `null` → discard `wrong_shape`;
  `evaluate` receives the values.
- **Store** (`store.ts`): `setSetting(settingId, value)` through `apply`;
  `toView` passes `match.settings` to `evaluate`.
- **Copy** (`copy.ts`): `errorCopy` for the two codes;
  `labels.decrease(label)` / `labels.increase(label)` →
  "Diminuir vidas iniciais" / "Aumentar vidas iniciais".
- **Icons** (`parts/icons.tsx`): new `MinusIcon` (same `Icon` wrapper);
  `PlusIcon` already exists.
- **Setup** (`screens/Setup.tsx`): when `game.settings` is not empty, one
  `card-3d` below the players card and above "Iniciar partida". Each setting
  is a `role="group"` labelled by its label. Inside, − and + use
  `smallIconButton` (44 px) and are `aria-disabled` at the limits (they keep
  focus; third clarify pass); the value sits in an
  `<output aria-live="polite" aria-atomic="true">` between them, read as
  "{label}: {value}".
- **In progress** (`InProgress.tsx`, `parts/FixSheet.tsx`): pass `settings` to
  the round entry. In `InProgress.tsx`, below the round title, for each
  `game.settings` entry, one `<p data-testid="match-setting">` with
  `labels.settingValue(label, value)` → "Vidas iniciais: 7" (FR-008b). With
  no settings, nothing renders. It is not shown in setup (the counter is
  there) or in results.
- **LEVA** (`src/games/leva/`):
  - `index.ts` declares
    `{ id: 'startingLives', label: 'Vidas iniciais', min: 1, max: 10, initial: 5 }`;
  - `rules.ts`: `STARTING_LIVES` is removed, `startingLives(settings)` reads
    the value (default from the declaration), and `computeTotals` and
    `nextRound(rounds, players, settings)` use it;
  - `RoundEntry.tsx` passes `settings` to `nextRound`.
- **Docs**:
  - `specs/002-game-contract/contracts/game-contract.md` and
    `match-store.md`: pointer to rev5, `setSetting`, `Match.settings`;
  - `specs/003-shell-screens/contracts/screens.md`: setup counter and the
    in-match line;
  - `specs/007-leva/spec.md`: a pointer that spec 011 supersedes "always 5".


## Project Structure

### Documentation (this feature)

```text
specs/011-configurable-starting-lives/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/game-contract-rev5.md
├── tasks.md
└── checklists/
    ├── requirements.md
    └── contract.md
```

### Source Code

```text
src/shell/game/contract.ts (+ contract.test.ts)       # rev5 types, resolveSettings
src/shell/match/types.ts                               # Match.settings, error codes
src/shell/match/match.ts (+ match.test.ts)             # setSetting, defaults, rematch keeps
src/shell/match/persistence.ts (+ persistence.test.ts) # load step
src/shell/match/store.ts (+ store.test.ts)             # store.setSetting, toView
src/shell/ui/copy.ts                                   # error copy, aria-labels, settingValue
src/shell/ui/parts/icons.tsx                           # MinusIcon
src/shell/ui/screens/Setup.tsx                         # counter card
src/shell/ui/screens/InProgress.tsx                    # settings → RoundEntry, in-match line
src/shell/ui/parts/FixSheet.tsx                        # settings → RoundEntry
src/shell/ui/contract-rev5.browser.test.tsx            # inline test game
tests/fixtures/games/round-entry-harness.tsx           # settings prop
src/games/leva/{index,rules,RoundEntry}.ts(x) (+ tests)
```

`src/games/meche-meche/` and the two fixture games are not changed: their
two-parameter `computeTotals` stays assignable to the three-parameter type.

**Structure Decision**: the existing single-project layout.

## Complexity Tracking

No violations.
