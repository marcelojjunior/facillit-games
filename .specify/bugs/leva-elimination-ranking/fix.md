# Bug Fix: LEVA ranking ignores the order of elimination

- **Slug**: leva-elimination-ranking
- **Fixed**: 2026-12-23
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

`resolveWinners` now gets every round's scores as an optional third argument,
and LEVA uses them to break equal lives by the round of elimination: the later
one out ranks higher, and the same lives and round tie. Positions, standings
during the match and the winner screen all follow, since the shell peels places
with the same function.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `src/shell/game/contract.ts` | modified | `GameDefinition.resolveWinners` gains `roundScores?: readonly Scores[]`; `evaluate` passes `roundScores` to the first call and to every peel in `positionsOf`. No game is named. |
| `src/games/leva/rules.ts` | modified | New `outAfter` (round after which the balance first reached ≤ 0, `Infinity` while alive; balance before round 1 = total − every loss, so any starting lives work). `resolveWinners`: most lives, then latest `outAfter`; without `roundScores`, lives only. Header comment updated. |
| `src/games/leva/rules.test.ts` | added tests | 9 cases in "elimination order breaks equal lives". |
| `src/shell/game/contract.test.ts` | added test | `evaluate` passes the round scores on every peel. |
| `src/games/leva/match.browser.test.tsx` | added test | Owner case 2 through the real screens. |
| `specs/002-game-contract/contracts/game-contract.md` | modified | `resolveWinners` signature and note. |
| `specs/002-game-contract/spec.md` | modified | FR-004 mentions the optional third argument. |
| `specs/007-leva/spec.md` | modified | Clarification session 2026-12-23; the 2026-11-08 "no same-round tie" answer marked revised; FR-012 revised. |
| `specs/007-leva/research.md` | modified | D3 revised 2026-12-23. |
| `specs/007-leva/data-model.md` | modified | Ranking paragraph. |

## Diff Highlights

```ts
// contract.ts
readonly resolveWinners: (
  totals: Scores,
  players: readonly PlayerRef[],
  roundScores?: readonly Scores[],
) => readonly string[];
// evaluate
const winners = definition.resolveWinners(totals, players, roundScores);
positions: positionsOf(totals, players, roundScores, winners),

// leva/rules.ts
function outAfter(id, total, roundScores) {
  let balance = roundScores.reduce((sum, scores) => sum - (scores[id] ?? 0), total);
  for (const [index, scores] of roundScores.entries()) {
    balance += scores[id] ?? 0;
    if (balance <= 0) return index;
  }
  return Infinity;
}
```

## Tests Added or Updated

- `leva/rules.test.ts` › owner case 1: all out at 0 in different rounds → 1, 2, 3, 4, 5 (1 starting life)
- `leva/rules.test.ts` › owner case 2: the last two out in the same round share 1st → 1, 1, 2, 3, 4
- `leva/rules.test.ts` › lives come first: Ana out in round 3 at 0 ranks above Bruno out in round 5 at −2
- `leva/rules.test.ts` › equal negative lives: the later one out ranks higher
- `leva/rules.test.ts` › equal lives and same round of elimination tie, dense below them
- `leva/rules.test.ts` › standings during the match: players out rank by round, the living by lives (2 lives)
- `leva/rules.test.ts` › 10 starting lives: out at 0 in round 6 ranks above out at 0 in round 4
- `leva/rules.test.ts` › players still alive with equal lives tie
- `leva/rules.test.ts` › without round scores it ranks by lives only
- `contract.test.ts` › passes the round scores to resolveWinners on every peel
- `leva/match.browser.test.tsx` › owner case 2: one out per round, the last two out together share 1st (standings before and after the last round, winner screen)

## Local Verification

- Without the fix (code files stashed, tests kept): 7 failed, 124 passed in
  the three test files. The 4 guard tests (lives first, same-round tie, alive
  tie, no round scores) pass both ways by design.
- With the fix: `pnpm typecheck` → 0 errors, 0 warnings, 0 hints (104 files);
  `pnpm test` → 42 files, 715 tests passed; `pnpm lint` → exit 0;
  `pnpm format:check` → clean; `pnpm build` → 1 page built.
- `git diff -- src/games/meche-meche tests/fixtures` → empty (MECHE-MECHE and
  the test games unchanged).

## Deviations from Assessment

- Added one browser test (`src/games/leva/match.browser.test.tsx`) and
  updated `specs/007-leva/research.md` and `data-model.md`, not listed in
  the assessment's files.

## Follow-ups

- `specs/007-leva/tasks.md` and `specs/011-configurable-starting-lives/contracts/game-contract-rev5.md`
  still show the two-parameter `resolveWinners`; left as historical records.
