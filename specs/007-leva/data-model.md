# Data Model: LEVA

All values are game-owned JSON stored by the existing match store (schemaVersion
1, unchanged).

## LevaRound (confirmed round)

```text
{ cards: integer ≥ 1,
  guesses: { [playerId]: integer 0..cards },
  taken:   { [playerId]: integer 0..cards } }
```

Validation (`validateRound`, Portuguese messages):

| Code | When |
|---|---|
| `invalid_shape` | not an object, or `cards` not an integer ≥ 1 |
| `no_players` | `guesses` empty |
| `unknown_player` | an id not in the match |
| `missing_guess` / `missing_taken` | a participant without guess or result (message names the player) |
| `value_out_of_range` | a guess or result outside 0..cards |

Participants = keys of `guesses`; `taken` must have exactly the same keys.

## Lives (totals)

`lives(p) = 5 − Σ_rounds |guess − taken|`, with no floor (it can go below 0);
out when ≤ 0. Revised by the owner, 2026-12-17. Since
[spec 011](../011-configurable-starting-lives/data-model.md), the 5 is the
match's chosen starting lives (`settings.startingLives`, 1 to 10, default 5).

Ranking (revised 2026-12-23): most lives first; on equal lives, the later
round of elimination (the first round after which `lives ≤ 0`; still alive
counts as last); the same lives and round tie. Derived from the rounds, never
stored.

## NextRound (derived, never stored)

`nextRound(rounds, players) → { cards, alive: PlayerRef[], lives: Scores }`

- no valid rounds → cards 1
- else → last.cards + 1 (also after an elimination: FR-010 as revised)

## Draft (round being typed)

```text
{ cards, step: 'guess' | 'taken', guesses: {...}, taken: {...} }
```

Tolerant reading: anything unrecognised → empty draft at step `guess`.
`validateRound` ignores `step`.
