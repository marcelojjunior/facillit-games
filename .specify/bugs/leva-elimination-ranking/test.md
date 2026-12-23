# Bug Verification: LEVA ranking ignores the order of elimination

- **Slug**: leva-elimination-ranking
- **Tested**: 2026-12-23
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The owner's two cases no longer rank everyone 1st: case 1 gives 1, 2, 3, 4, 5
and case 2 gives 1, 1, 2, 3, 4, in the standings during the match and on the
winner screen. No regressions; MECHE-MECHE and the test games are unchanged.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | `src/games/leva/match.browser.test.tsx` › owner case 2 (Chromium, real screens) | pass | 1 starting life; rounds 1–3 seeded in the save (one out per round), round 4 tapped on screen (Duda and Edu miss by 1); standings before and after round 4 and the winner screen read 1º Duda, 1º Edu, 2º Caio, 3º Bia, 4º Ana |
| Reproduction (pre-fix) | same test with the two code files stashed | fail (as expected) | standings read `1º Duda, 1º Edu, 2º Ana, …` (Ana, Bia, Caio all 2º) |
| New / updated tests | `pnpm exec vitest run src/games/leva src/shell/game src/games/meche-meche` | pass | 7 files, 208 tests on HEAD 3d3877b |
| New tests without the fix | same 3 files with `contract.ts` and `leva/rules.ts` stashed | 7 failed, 124 passed | the 4 guard tests pass both ways by design |
| Regression suite | `pnpm test` | pass | 42 files, 715 tests |
| Type-check | `pnpm typecheck` | pass | 104 files, 0 errors, 0 warnings, 0 hints |
| Lint | `pnpm lint` | pass | exit 0 |
| Format | `pnpm format:check` | pass | all files use Prettier style |
| Build | `pnpm build` | pass | 1 page built |
| MECHE-MECHE unchanged | `git diff develop -- src/games/meche-meche tests/fixtures` | pass | empty diff; its tests pass |

## Output Excerpts

```text
× owner case 2: one out per round, the last two out together share 1st
AssertionError: expected [ '1º Duda', '1º Edu', '2º Ana', …(2) ] to deeply equal [ Array(5) ]
 Tests  7 failed | 124 passed (131)        ← without the fix
 Test Files  42 passed (42)
      Tests  715 passed (715)              ← with the fix
```

## Residual Risks

- Case 1 is pinned by unit tests through `evaluate`; on screen the entry ends
  the match when one player is left, so the last player cannot be tapped to
  0 alone. The ranking rule is the same function in both paths.
- Not checked by hand on a phone; the browser test drives the real screens in
  Chromium.

## Recommendation

Close the bug: verified end to end on the owner's case 2 and by unit tests on
case 1, ties, negative lives, mid-match standings and starting lives 1, 2 and 10.
