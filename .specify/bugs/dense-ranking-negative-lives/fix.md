# Bug Fix: Dense ranking for ties; LEVA keeps negative lives

- **Slug**: dense-ranking-negative-lives
- **Fixed**: 2026-12-17
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

Tied players now share a position without skipping the next one (4, 4, 3, 3, 2
→ 1, 1, 2, 2, 3) for every game, and LEVA keeps a player's real balance below 0
(−1, −3) so players out by a smaller margin rank higher.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `src/shell/game/contract.ts` | modified | `positionsOf` counts positions per peel (`position += 1`) instead of `players − remaining + 1`; `positions` doc says dense ranking. |
| `src/shell/ui/parts/podiumSteps.ts` | modified | Comment only: positions are dense; a step is missing only with fewer than three distinct places. |
| `src/games/leva/rules.ts` | modified | `computeTotals` drops `Math.max(0, …)`; header comment says out at ≤ 0 with the real balance kept. |
| `src/games/leva/RoundEntry.tsx` | modified | `livesLabel` uses `Math.abs(lives) === 1`, so −1 reads "-1 vida". |
| `src/shell/game/contract.test.ts` | updated + added test | Tie test now 1, 1, 2, 3; new 4, 4, 3, 3, 2 → 1, 1, 2, 2, 3. |
| `src/shell/ui/parts/podiumSteps.test.ts` | updated + added test | 1, 1, 2 shares the top step; 1, 1, 2, 3 puts all four on the podium. |
| `src/shell/ui/scoreboard.browser.test.tsx` | updated + added test | Medals gold, silver, silver, bronze; plain badge from 4th. |
| `src/shell/ui/winner.browser.test.tsx` | updated test | Tie podium steps now `['2', '1']`. |
| `src/games/meche-meche/match.browser.test.tsx` | updated test | Third distinct score now bronze (was plain). |
| `src/games/leva/rules.test.ts` | updated + added test | Clamp test now −2; new: out at −1 places above out at −3; nextRound lives −1. |
| `src/games/leva/match.browser.test.tsx` | updated test | Expects Caio at −1 ("-1 vida"). |
| `specs/003-shell-screens/research.md` | modified | D2: dense ranking, revised 2026-12-17. |
| `specs/003-shell-screens/contracts/round-entry.md` | modified | Positions: ties share without skipping. |
| `specs/004-game-style-ui/spec.md`, `research.md`, `data-model.md` | modified | Tie examples and podium table use dense positions. |
| `specs/007-leva/spec.md`, `data-model.md`, `research.md`, `plan.md` | modified | No floor at 0; out at ≤ 0; clarification session 2026-12-17; accepted risk recorded in research D3. |

## Diff Highlights

```ts
// contract.ts — positionsOf
let position = 1;
while (remaining.length > 0) {
  // … peel resolveWinners
  for (const player of peeled) positions[player.id] = position;
  position += 1;
}

// leva/rules.ts — computeTotals
roundScores.reduce((sum, scores) => sum + (scores[player.id] ?? 0), STARTING_LIVES)
```

## Tests Added or Updated

- `contract.test.ts` › "ranks 4, 4, 3, 3, 2 as 1, 1, 2, 2, 3 (dense ranking)"
- `leva/rules.test.ts` › "places a player out at −1 above one out at −3"
- `leva/rules.test.ts` › "keeps the real balance below 0 (1 life, misses by 3 → −2)"
- `podiumSteps.test.ts` › "1, 1, 2, 3 → three steps, every player on the podium"
- `scoreboard.browser.test.tsx` › "gives a plain badge from 4th"

## Local Verification

- `pnpm typecheck` → 0 errors, 0 warnings, 0 hints (101 files)
- `pnpm test` → 40 files, 594 tests passed
- `pnpm lint` → clean
- `pnpm format:check` → all files use Prettier style
- Manual checks: none in the browser; the LEVA match browser test pins "-1 vida".

## Deviations from Assessment

- Scope grew beyond the request's file list: specs 003 (round-entry
  contract) and 004 (spec, research, data-model) also described the old
  ranking, and the scoreboard, winner, MECHE-MECHE match and podiumSteps
  tests pinned it.

## Follow-ups

- `tasks.md` of specs 003 (T010), 005 (T013) and 007 (T006) still describe
  the old behaviour; left unchanged as historical checklists.
- Owner to confirm: ranking by balance means a player out last at −1 can
  place below players out earlier at 0.
