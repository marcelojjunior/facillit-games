# Bug Assessment: Tied positions skip numbers; LEVA hides negative lives

- **Slug**: dense-ranking-negative-lives
- **Created**: 2026-12-17
- **Source**: pasted text (user report relayed by the project manager, with two
  phone photos of the LEVA standings during a match)
- **Verdict**: valid (rule change requested by the owner; the code follows the
  current specs)
- **Severity**: medium

## Report (summarized)

A user playing LEVA reported two problems in the in-match standings:

1. With lives 4, 4, 3, 3, 2 the standings read **1º, 1º, 3º, 3º, 5º**. The
   owner expects **1º, 1º, 2º, 2º, 3º**: a tie must not skip the next place.
   This lives in the shell, so it applies to every game (MECHE-MECHE too), and
   the owner wants that.
2. In LEVA every player who is out shows 0 lives and ties with the others who
   are out. The owner wants the real balance kept and shown: a player out at
   -1 ranks above one out at -3, and the standings read "-1 vida" and
   "-3 vidas".

## Symptom

- Positions use standard competition ranking (1, 1, 3); the owner wants dense
  ranking (1, 1, 2).
- LEVA lives are floored at 0, so eliminated players all tie at 0; the owner
  wants the unfloored balance.

## Reproduction

1. Start a LEVA match with 5 players.
2. Enter rounds until the lives are 4, 4, 3, 3, 2 → standings show 1º, 1º, 3º,
   3º, 5º (photo IMG_4330).
3. Enter a round where a player with 1 life misses by 3 → they show 0 lives,
   not -2, and tie with any other player already out.

## Suspected Code Paths

- `src/shell/game/contract.ts:220` — `positionsOf` sets
  `position = players.length - remaining.length + 1`, which skips places after
  a tie.
- `src/shell/game/contract.ts:105-109` — the `positions` doc comment states
  "1, 1, 3".
- `src/shell/ui/parts/podiumSteps.ts:3-5` — comment describes the missing
  position case (1, 1, 3), which dense ranking makes impossible.
- `src/games/leva/rules.ts:113-122` — `computeTotals` wraps the sum in
  `Math.max(0, …)`.
- `src/games/leva/RoundEntry.tsx:43-45` — `livesLabel` checks `lives === 1`,
  so -1 would read "-1 vidas".

## Root Cause Hypothesis

Both behaviors are exactly what the specs ask for (spec 003 research D2 and
`contracts/round-entry.md`: "1, 1, 3"; spec 007 FR-009, research D3,
data-model: "never below 0"). They are owner-requested rule changes, not
implementation errors. Confidence: high.

## Proposed Remediation

**Preferred**:

- `positionsOf`: keep a counter that starts at 1 and goes up by 1 after each
  peel (each group of winners). Positions become dense: 1, 1, 2, 2, 3.
- LEVA `computeTotals`: drop the `Math.max(0, …)` floor. Elimination stays at
  `<= 0` (`nextRound` already keeps players with `> 0`). `scoreRound` already
  gives 0 to players who do not play a round, so a player out loses nothing
  more in normal play.
- `livesLabel`: `Math.abs(lives) === 1` for the singular, like `PointsBadge`.
- Update the specs in the same change: spec 003 research D2 and
  `contracts/round-entry.md`; spec 004 research D6 and data-model podium
  table; spec 007 spec.md (FR-009, acceptance 7, edge case, key entity, a new
  clarification), data-model, research D3, plan.

**Files likely to change**:

- `src/shell/game/contract.ts`, `src/shell/game/contract.test.ts`
- `src/shell/ui/parts/podiumSteps.ts`, `src/shell/ui/parts/podiumSteps.test.ts`
- `src/shell/ui/winner.browser.test.tsx`
- `src/games/meche-meche/match.browser.test.tsx` (positions 1, 1, 3, 5, 3 →
  1, 1, 2, 3, 2)
- `src/games/leva/rules.ts`, `src/games/leva/rules.test.ts`
- `src/games/leva/RoundEntry.tsx`, `src/games/leva/match.browser.test.tsx`
- specs listed above

**Tests to add or update**:

- Shell: totals 4, 4, 3, 3, 2 → positions 1, 1, 2, 2, 3.
- LEVA: `computeTotals` keeps the negative balance (1 life missing by 3 → -2);
  two players out at -1 and -3 → the -1 is placed above the -3.
- Update tests that assert 1, 1, 3 or the 0 floor.

## Risks & Considerations

- **Podium shows more players**: with dense ranking positions 1–3 always
  exist when there are 3 distinct totals, so the podium can list more names
  (e.g. 1, 1, 2, 2, 3 puts all five players on it). This is the owner's
  intent; no layout change is planned.
- **Fixing a past round** (spec 007 research D3 rationale): the 0 floor also
  absorbed a fix that puts a player out earlier while later stored rounds
  still include them. Without the floor those later rounds keep charging that
  player, so their balance goes lower than at the moment they went out. Rare
  and only after a fix; recorded in the spec as accepted.
- No persisted schema change: totals are derived from stored rounds, never
  stored.

## Open Questions

- None blocking.
