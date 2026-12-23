# Bug Assessment: LEVA ranking ignores the order of elimination

- **Slug**: leva-elimination-ranking
- **Created**: 2026-12-23
- **Source**: pasted text (owner's report, relayed by the Project Manager)
- **Verdict**: valid
- **Severity**: high

## Report (verbatim or summarized)

The owner played LEVA with 5 people:

1. Every player went out at exactly 0 lives, in different rounds, and the final
   ranking put everyone in 1st place.
2. The last two had 1 life each, both missed their guess and reached 0 in the
   same round. Again everyone was 1st, including those who went out earlier.

Rule decided by the owner (not to be reopened):

- **Lives first**: more lives ranks higher, as today. Ana out in round 3 at 0
  and Bruno out in round 5 at −2 → Ana ranks above Bruno.
- **Equal lives**: whoever went out later ranks higher. A player still alive
  counts as out last, and already ranks above by lives (> 0).
- **Equal lives and same elimination round**: a tie, with the existing dense
  ranking (1, 1, 2, …).
- Expected: case 1 → 1, 2, 3, 4, 5 in reverse order of elimination; case 2 →
  1, 1, 2, 3, 4.

## Symptom

LEVA ranks players by lives only. Players out stop playing and keep their
balance, so every player out at 0 ties, in the final ranking and in the
standings during the match. Expected: equal lives are broken by the round of
elimination, later ranking higher.

## Reproduction

1. Start a LEVA match with 5 players and 1 starting life (any starting lives
   reproduce it; 1 makes it short).
2. Round 1 (1 card): one player misses by 1 (0 lives, out); the others guess
   right. Repeat in rounds 2 and 3 for one more player each.
3. Round 4: the last two players both miss by 1 (both at 0, out).
4. The winner screen shows every player in 1st place. Expected 1, 1, 2, 3, 4.
   With one player out per round to the end, expected 1, 2, 3, 4, 5.

## Suspected Code Paths

- `src/games/leva/rules.ts:140` `resolveWinners` — keeps the players with the
  highest `totals` only; it has no data about when a player went out.
- `src/shell/game/contract.ts:306` `positionsOf` — peels places by calling
  `resolveWinners(totals, remaining)`, so the same tie reaches every position,
  the standings during the match and the winner screen.
- `src/shell/game/contract.ts:115` `GameDefinition.resolveWinners` — the type
  gives a game only `totals` and `players`, though `evaluate` already holds
  `roundScores` (line 368).

## Root Cause Hypothesis

`resolveWinners` receives only the final lives. LEVA lives never go up (each
round scores 0 or less), and a player out plays no more rounds, so players out
at the same balance cannot be told apart from `totals`. The order of
elimination is in the per-round scores, which the shell has but does not pass.
Confidence: high (confirmed by reading the code; the Project Manager found the
same cause).

## Proposed Remediation

**Preferred**: give `resolveWinners` an optional, generic third parameter,
`roundScores?: readonly Scores[]` (the scores of every round, in order), and
pass it from `evaluate` in both calls (first winners and `positionsOf`). Games
that ignore it keep a two-parameter function, so MECHE-MECHE and the fixtures
need no change, and the shell names no game.

In LEVA, compute each player's elimination round from those scores: the
balance before round 1 is `total − sum(scores)`; walking forward, the first
round after which the balance is ≤ 0 is the round the player went out; a player
never at ≤ 0 is still alive (out "last", `Infinity`). This needs no starting
lives (spec 011 works for any value) and no new saved data (save stays
schemaVersion 1). `resolveWinners` keeps the players with the most lives and,
among them, the latest elimination round. Without `roundScores` it falls back
to lives only (today's behaviour).

**Alternatives**:
- Pass `settings` and rebuild the balance from the starting lives — more
  coupling, same result.
- Read elimination from `guesses` in the stored rounds — `resolveWinners` sees
  scores, not rounds; it would need the raw rounds, a bigger contract change.
- Encode the elimination round into `totals` (e.g. a tiebreak fraction) — the
  shell shows totals as lives, so the numbers would be wrong.

**Files likely to change**:
- `src/shell/game/contract.ts`
- `src/games/leva/rules.ts`
- `src/shell/game/contract.test.ts`
- `src/games/leva/rules.test.ts`
- `specs/002-game-contract/contracts/game-contract.md` (signature)
- `specs/007-leva/spec.md` (FR-012, clarification)

**Tests to add or update**:
- LEVA `resolveWinners`: case 1 (all out at 0, different rounds → 1–5); case 2
  (last two out at 0 in the same round → 1, 1, 2, 3, 4); Ana out at 0 in round
  3 above Bruno out at −2 in round 5; equal negative lives broken by round;
  no `roundScores` → lives only.
- Standings during the match (`evaluate` positions with players still alive).
- Starting lives other than 5 (1 and 10).
- Contract: `evaluate` passes `roundScores` to `resolveWinners` in every peel.
- MECHE-MECHE behaviour unchanged (existing tests stay green, no diff).

## Risks & Considerations

- Contract change (spec 002): the parameter is optional, so existing games
  and fixtures still type-check and behave the same.
- Spec 007 clarification "Can the last players all reach 0 in the same round
  and tie? → A: no" is contradicted by the owner's case 2; record the new
  decision in a clarification session and update FR-012.
- The winner screen for case 2 shows two winners; the LEVA entry keeps its
  "Ninguém sobrou." text when no one is alive (unchanged).
- No save migration: the elimination round is derived on every evaluation.

## Open Questions

- None. The owner's rule is decided.
