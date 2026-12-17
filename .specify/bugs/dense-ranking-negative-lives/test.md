# Bug Verification: Dense ranking for ties; LEVA keeps negative lives

- **Slug**: dense-ranking-negative-lives
- **Tested**: 2026-12-17
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The reported standings (1, 1, 3, 3, 5 for lives 4, 4, 3, 3, 2) no longer
reproduce: the rules now give 1, 1, 2, 2, 3, and LEVA keeps −1 and −3 with −1
ranked higher. The full suite, type-check, lint and format check pass.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | `contract.test.ts` 4, 4, 3, 3, 2 case; `leva/rules.test.ts` −1 vs −3 case | pass | Unit level; not reproduced by hand in a browser. |
| New / updated tests | `pnpm test` | pass | Includes the browser project (Chromium): scoreboard, winner, both match tests. |
| Regression suite | `pnpm test` | pass | 40 files, 594 tests. |
| Type-check | `pnpm typecheck` | pass | 0 errors, 0 warnings, 0 hints. |
| Lint | `pnpm lint` | pass | No findings. |
| Format | `pnpm format:check` | pass | All files use Prettier style. |

## Output Excerpts

```text
Result (101 files): - 0 errors - 0 warnings - 0 hints
Test Files  40 passed (40)
     Tests  594 passed (594)
$ eslint .            (no output)
All matched files use Prettier code style!
```

## Residual Risks

- Fixing a past round so a player goes out earlier lets later stored rounds
  keep charging that player (the 0 floor used to absorb this).
- Ranking is by balance, not by the order players went out.
- With dense ranking the podium can hold more players (1, 1, 2, 2, 3 puts five
  on it).

## Recommendation

Ready for the owner's review on the local branch; nothing is committed. Close
once the owner accepts the residual risks above.
