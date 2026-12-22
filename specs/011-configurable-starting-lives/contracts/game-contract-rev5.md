# Game contract, revision 5

Follows specs/007-leva/contracts/game-contract-rev4.md. Amends
specs/002-game-contract/contracts/game-contract.md and
specs/003-shell-screens/contracts/round-entry.md. A game that declares no
settings compiles and behaves unchanged.

## GameSetting, SettingValues

```ts
interface GameSetting {
  readonly id: string;      // unique within the game
  readonly label: string;   // Portuguese, shown in setup
  readonly min: number;     // integer
  readonly max: number;     // integer, >= min
  readonly initial: number; // integer, min <= initial <= max
}
type SettingValues = Readonly<Record<string, number>>;
```

## GameDefinition.settings / Game.settings

```ts
readonly settings?: readonly GameSetting[]; // GameDefinition
readonly settings: readonly GameSetting[];  // Game ([] when absent)
```

- Whole numbers only. The shell draws one counter per setting in setup and
  keeps the chosen values with the match. Values can change only in setup.
- `defineGame` throws a contract error for an empty `id` or `label`, a
  duplicate `id`, a non-integer limit or initial, `min > max`, or `initial`
  outside `[min, max]`.

## computeTotals

```ts
readonly computeTotals: (
  roundScores: readonly Scores[],
  players: readonly PlayerRef[],
  settings?: SettingValues,
) => Scores;
```

- `evaluate` always passes `settings`, with every declared id (missing ones
  filled with `initial` by `defineGame`). Games without settings may keep a
  two-parameter function.
- Optional in the type (implementation note): MECHE-MECHE and the fixture
  games annotate their `computeTotals` with this type and their own tests call
  it with two arguments. A required parameter would force edits in
  `src/games/meche-meche/`, which must stay untouched. A game with settings
  reads its value with a fallback to its `initial`, which
  `noUncheckedIndexedAccess` requires anyway.

## Game.evaluate

```ts
readonly evaluate: (
  rounds: readonly unknown[],
  players: readonly PlayerRef[],
  settings: SettingValues,
) => Evaluation;
```

- Required parameter; pass `match.settings ?? {}`.

## RoundEntryProps.settings

```ts
readonly settings: SettingValues;
```

- The match's chosen values, defaults filled in. The shell always passes it,
  in progress and in the fix sheet. Games may ignore it.

## resolveSettings

```ts
function resolveSettings(declared: readonly GameSetting[], stored: unknown): SettingValues | null;
```

- Absent field or key → default; present invalid value → `null`; undeclared
  keys dropped. Used by `createMatch` (with `undefined`) and
  by the load path.

## Tests

- `contract.test.ts`:
  - each invalid declaration throws;
  - `settings` passes through, and `[]` when absent;
  - `evaluate` gives `computeTotals` the chosen value, and the default for a
    missing key;
  - `resolveSettings` table (data-model.md).
- Shell browser test (an inline game with one setting):
  - setup shows the counter with label, limits, and default;
  - the value reaches the totals and the round entry;
  - a game without settings shows no counter;
  - in progress, one line "{label}: {value}" per setting below the round
    title, and none for a game without settings.
