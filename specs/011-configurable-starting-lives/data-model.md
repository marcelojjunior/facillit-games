# Data Model: Choose the starting lives in LEVA

## GameSetting (declared by a game; contract rev5)

| Field | Type | Rule |
|---|---|---|
| `id` | string | non-empty; unique within the game |
| `label` | string | Portuguese, non-empty (e.g. "Vidas iniciais") |
| `min` | number | integer |
| `max` | number | integer, ≥ `min` |
| `initial` | number | integer, `min ≤ initial ≤ max` |

A declaration that breaks a rule is a contract error (`defineGame` throws).

LEVA: `{ id: 'startingLives', label: 'Vidas iniciais', min: 1, max: 10, initial: 5 }`.

## SettingValues

`Readonly<Record<string, number>>`: chosen value by setting id.

## Match (spec 002), one optional field added

```ts
interface Match {
  // … gameId, status, players, rounds, draft? (unchanged)
  /** Chosen setting values (spec 011); only for games that declare settings. */
  readonly settings?: SettingValues;
}
```

Persisted as is inside the schemaVersion 1 envelope, for example:

```json
{ "schemaVersion": 1, "match": { "gameId": "leva", "status": "in_progress",
  "players": [], "rounds": [], "settings": { "startingLives": 3 } } }
```

## resolveSettings (pure)

```text
resolveSettings(declared: readonly GameSetting[], stored: unknown) → SettingValues | null
```

| Stored | Result |
|---|---|
| `undefined` (field absent) | defaults |
| not a plain object | `null` |
| key absent | that setting's default |
| value not an integer, or outside `[min, max]` | `null` |
| key not declared | dropped |

## Load steps (persistence data-model of spec 002), one step added

After "game not in registry → `unknown_game`":

- `resolveSettings(game.settings, raw.settings)` → `null` → discard
  `wrong_shape`;
- otherwise the match gets `settings` only when `game.settings` is not
  empty;
- then `evaluate(rounds, players, settings)` → not ok → `invalid_round`
  (as before).

## Match operations

| Operation | Change |
|---|---|
| `createMatch` | adds `settings` = defaults when the game declares any |
| `createRematch` | copies the finished match's `settings`, like `players` (FR-008a) |
| `setSetting(match, settingId, value, context)` | new, below |
| all others | unchanged; they keep `settings` as is |

### setSetting

| Case | Result |
|---|---|
| no match | `no_match` |
| status ≠ `setting_up` | `invalid_status` (the lock) |
| `settingId` not declared by the game | `setting_not_found` |
| `value` not an integer, or outside `[min, max]` | `setting_out_of_range` |
| otherwise | `ok`, `settings[settingId] = value` |

## LEVA

- `startingLives(settings) = settings.startingLives ?? 5` (5 from the
  declaration, not a separate constant).
- `lives(p) = startingLives − Σ |guess − taken|` over the rounds `p` played
  (replaces `5 − Σ` in spec 007's data model).
