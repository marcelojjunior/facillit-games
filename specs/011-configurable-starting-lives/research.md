# Research: Choose the starting lives in LEVA

## D1. Generic settings in the contract

- **Decision**: contract revision 5 adds `GameDefinition.settings?:
  readonly GameSetting[]`, where a setting is a whole number with `id`,
  Portuguese `label`, `min`, `max`, and `initial`. The shell draws the counter
  from these data and passes the chosen values to `computeTotals` (third
  parameter) and to the round entry (`RoundEntryProps.settings`).
- **Rationale**: the choice lives in setup, which is shell code, and
  constitution II forbids the shell from naming a game. Declarative data
  keeps the game the only owner of its rules, and the shell draws one control
  type. A third parameter on `computeTotals` keeps rules pure: the value is an
  input, not module state.
- **Alternatives considered**:
  - `if (gameId === 'leva')` in Setup: forbidden by constitution II and by
    the owner.
  - A game-provided setup component (like `RoundEntry`): more freedom than
    one whole number needs, and every game would redraw the same counter with
    its own accessibility.
  - Putting the value inside each round: the rules would see it, but it would
    be repeated in every round and could differ between rounds.

## D2. Persistence: optional field, schemaVersion stays 1

- **Decision**: `Match.settings?: SettingValues`, present only for games that
  declare settings. The envelope stays at `schemaVersion: 1`.
- **Rationale**:
  - The change is backward compatible. A payload without the field is valid
    and loads with the defaults (spec FR-010). Constitution VII requires a
    bump only for an *incompatible* change.
  - A bump would need `migrateFrom1` that only adds the defaults: more code
    for the same result.
  - A bump would also make a build cached before this feature discard every
    new save as `unsupported_version`. With the optional field, the old build
    ignores the unknown field (`parseMatch` ignores extra fields) and plays
    with 5.
  - For games without settings, the saved shape is byte-for-byte as today.
- **Alternatives considered**: bump to 2 with a migration (rejected for the
  reasons above); a separate storage key (two writes for one mutation, and
  they could drift).

## D3. Damaged saved value

- **Decision**: `resolveSettings(declared, stored)`:
  - field or key absent → the default;
  - present but not an integer within `[min, max]` → `null`, and the load
    discards with `wrong_shape` (the existing "damaged data" notice);
  - keys the game does not declare → dropped.
- **Rationale**: the constitution VII rule "reading degrades safely" and
  spec FR-011. Clamping a bad value would silently change a match's result.
  Dropping unknown keys lets a game remove a setting later without
  discarding matches.

## D4. The lock

- **Decision**: a new pure operation `setSetting` guarded by
  `['setting_up']`; any other status → `invalid_status`. The UI shows the
  counter only in setup.
- **Rationale**: the lock is the same guard every setup-only operation already
  uses (`addPlayer`, `movePlayer`), so it holds for another tab and for any
  future caller, not only for the UI.

## D5. New match and rematch

- **Decision**: `createMatch` writes the declared defaults; `createRematch`
  copies the finished match's `settings`, like it copies `players`.
- **Rationale**: owner decisions of 2026-12-22. First pass: a new match always
  starts at 5. Second pass: "Revanche" keeps the previous lives, so the 5 applies
  only to a match created from scratch. The finished match's `settings`
  were already checked by the load step (or written by `setSetting`), so
  copying them needs no new check. A finished match saved before this feature
  loads with the defaults, so its rematch starts at 5.
- **Alternatives considered**: resetting the rematch to the defaults (the
  first reading; replaced by the owner's answer).

## D6. The counter

- **Decision**: a `role="group"` named by the label. Inside it:
  - − and + buttons use `smallIconButton` (44 px, `btn-3d btn-plain`), with
    `aria-label` "Diminuir {label}" / "Aumentar {label}" (label in lower case)
    and native `disabled` at the limits;
  - the value sits between them in `<output aria-live="polite">`.
- **Rationale**: spec 004 ui-parts, constitution VI. The group gives the
  number its context for screen readers. `output` with polite live region
  announces the change without stealing focus. Native `disabled` removes the
  button from the tab order and announces it.
- **Amended (third clarify pass, 2026-12-22)**: native `disabled` dropped
  focus to the page when a press reached the limit. The buttons now use
  `aria-disabled="true"` (same disabled look, press ignored), so focus stays;
  the setup's reorder arrows (spec 010) share the rule. Moving focus to the
  opposite button was rejected: it moves the user without being asked. The
  `<output>` is `aria-atomic` and holds a visually hidden "{label}: " before
  the number, so the announcement carries the label.
- **Alternatives considered**: `<input type="number">` (typing is out of
  scope; small spinners on mobile); a slider (imprecise at 360 px).

## D7. Shell tests without naming a game

- **Decision**: the shell's browser test defines an inline game with one
  setting through `defineGame`, as `contract-rev4.browser.test.tsx` does. No
  new fixture folder, no change to the test registry.
- **Rationale**: spec 003 FR-025 (shell tests use test games only), with the
  smallest footprint; existing fixture-game tests are not affected.

## D8. `evaluate` parameter is required

- **Decision**: `Game.evaluate(rounds, players, settings)` takes the values as
  a required parameter. `defineGame` fills any missing key with its default
  before `computeTotals`, so `{}` is valid for games without settings.
- **Rationale**: a required parameter makes the compiler list every call
  site (store, persistence, tests), so none silently falls back to 5.

## D9. The value during the match

- **Decision**: in `InProgress.tsx`, below the round title, one line per
  declared setting, "{label}: {value}", from `game.settings` and
  `match.settings`; nothing when the game declares none.
- **Rationale**: owner decision (second pass). Built from the declaration, so
  the shell names no game (constitution II). Plain text under the `h1`, not a
  live region: the value does not change during the match.
- **Alternatives considered**: a badge next to the title (competes with the
  finish and menu buttons at 360 px); showing it in the round entry (each
  game would have to draw it).
