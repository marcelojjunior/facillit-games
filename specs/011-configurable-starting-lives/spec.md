# Feature Specification: Choose the starting lives in LEVA

**Feature Branch**: `feature/configurable-starting-lives`

**Created**: 2026-12-22

**Status**: Implemented (2026-12-22). Differences from the plan, all
behavior-neutral:

- `computeTotals(roundScores, players, settings?)`: the third parameter is
  optional, not required, so games without settings (MECHE-MECHE and the test
  fixtures) keep their two-argument function unchanged; the shell always
  passes the values (see [contracts/game-contract-rev5.md](./contracts/game-contract-rev5.md)).
- LEVA keeps a named declaration, `STARTING_LIVES_SETTING`, instead of
  dropping the constant; `startingLives(settings)` reads it.
- The test game with a setting lives in `tests/fixtures/games/with-lives.ts`
  (shared by the match, persistence, and store tests) instead of one inline
  copy per test file.
- The saved settings are checked in `parsePersistedState` (right after the
  game is found), not inside `parseMatch`; the result is the same.

**Input**: User description (translated from Portuguese): "Players asked to
choose how many lives a LEVA match is played with: 3 for a quick game, 7 for a
long one. If nobody changes it, the default stays 5. Today the value is fixed."

## Note on the reader of this spec

**The group at the table.** Today every LEVA match starts with 5 lives each
(spec 007). A quick game or a long game is not possible without playing on
paper.

**Whoever adds the next game.** The choice is made in setup, which is shared by
every game, and the shell never names a game (constitution II). So the game
declares what can be chosen and the shell draws the control and keeps the
value. This spec revises the game contract (revision 5) so that any game can
declare such a choice, and a game that declares none, like MECHE-MECHE, does
not change.

## Clarifications

### Session 2026-12-22

Owner's decisions, relayed by the project manager (translated from
Portuguese).

- Q: Which values can be chosen, and what is the default? → A: from 1 to 10
  lives; the default is 5.
- Q: What does the control look like, and where is it? → A: a counter with a
  minus button and a plus button and the number between them, in the match
  setup, starting at 5.
- Q: Can the value change after the match starts? → A: no. Once the match
  starts the value is locked; it cannot change in the middle of the match. To
  change it, the group starts another match.
- Q: Does a new match remember the previous choice? → A: no. The counter of a
  new match always starts at 5, without remembering the previous choice.

### Session 2026-12-22 (second pass)

Owner's answers to the two open questions of the first draft, relayed by the
project manager (translated from Portuguese).

- Q: Does "Revanche" go back to 5 or keep the previous lives? → A: it keeps
  them. A rematch with the same players starts with the lives of the previous
  match: if they played with 3, the rematch starts with 3. This complements
  the previous decision: the counter starts at 5 only in a new match created
  from scratch ("Nova partida").
- Q: Is the chosen value shown during the match? → A: yes. During the match,
  "Vidas iniciais: N" appears below the round title. It is generic in the
  shell, built from the settings the game declares, without naming LEVA; a
  game without settings, like MECHE-MECHE, shows nothing.

### Session 2026-12-22 (third pass)

Owner's request after the QA browser review, relayed by the project manager
(translated from Portuguese): "the owner asked, before the PR, that the
counter keep focus at the limit and announce the value with the label."

- Q: What happens to focus when − reaches the minimum or + the maximum? → A:
  focus stays on that button. It looks and reads as disabled, and a press
  there does nothing, but it is not removed from the tab order. The setup's
  reorder arrows (spec 010) use the same buttons and follow the same rule.
- Q: What does a screen reader hear when the value changes? → A: the label
  with the value, e.g. "Vidas iniciais: 4", built from the setting's label
  without naming LEVA; not the number alone.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Choose the lives before the match (Priority: P1)

In LEVA's setup, next to the players, there is a lives counter showing 5, with
a minus button and a plus button. The group taps them to choose the lives for
this match, then starts it. Every player starts with that number of lives.

**Why this priority**: it is the request.

**Independent Test**: set up LEVA with Ana and Bia, tap minus twice, start;
round 1 shows "3 vidas" for both; Ana guesses 1 and takes 0; she has 2 lives.

**Acceptance Scenarios**:

1. **Given** LEVA in setup, **When** the screen shows, **Then** the lives
   counter shows 5.
2. **Given** the counter at 5, **When** minus is tapped twice, **Then** it
   shows 3; **When** plus is tapped four times from there, **Then** it shows 7.
3. **Given** the counter at 3, **When** the match starts, **Then** every player
   has 3 lives in round 1 and each player's lives are 3 minus the lives lost.
4. **Given** the counter at 1, **When** it shows, **Then** minus is disabled;
   at 10, plus is disabled. The button that reached the limit keeps focus
   (third clarify pass).
5. **Given** nobody touched the counter, **When** the match starts, **Then**
   every player has 5 lives, as before this feature.

---

### User Story 2 - The choice holds for the whole match (Priority: P1)

Once the match starts, the chosen lives are part of it: a reload, fixing a past
round, and the winner screen all use them.

**Why this priority**: a value that is lost on reload, or that changes the
result of a match in progress, would make the feature worse than none.

**Independent Test**: start LEVA with 7 lives, play two rounds, reload; the
lives shown equal 7 minus the lives lost; fix round 1; the totals are
recomputed from 7.

**Acceptance Scenarios**:

1. **Given** the counter changed in setup, **When** the page reloads before
   the start, **Then** the counter shows the chosen value.
2. **Given** a match started with 7 lives, **When** the page reloads, **Then**
   the standings and the round entry show lives computed from 7.
3. **Given** a match in progress, **When** a past round is fixed, **Then** the
   totals are recomputed from the chosen lives.
4. **Given** a match in progress, **When** any screen shows, **Then** there is
   no way to change the lives; to play with other lives, the group starts
   another match.
5. **Given** a match saved before this feature, **When** the app opens,
   **Then** the match continues with 5 lives, its rounds and players intact,
   and no notice.
6. **Given** a match started with 7 lives, **When** a round is being entered,
   **Then** "Vidas iniciais: 7" shows below the round title.
7. **Given** a finished match played with 3 lives, **When** "Revanche" is
   chosen, **Then** setup shows the same players and the counter at 3, which
   can still be changed before the start.

---

### User Story 3 - Games without a choice stay as they are (Priority: P2)

MECHE-MECHE has nothing to choose, so its setup looks and works as today. A
future game can declare its own choice without changing the shell.

**Why this priority**: it protects the plugin boundary; no player-visible
change.

**Independent Test**: set up MECHE-MECHE: no counter; the game's folder is
unchanged.

**Acceptance Scenarios**:

1. **Given** MECHE-MECHE in setup, **When** the screen shows, **Then** there is
   no counter; during its match there is no settings line below the round
   title.
2. **Given** a test game that declares a choice, **When** its setup shows,
   **Then** the shell draws a counter with that game's label, limits, and
   default, and the game's totals receive the chosen value.

---

### Edge Cases

- **New match after a match with 3 lives**: "Nova partida" shows the counter
  at 5; the previous choice is not remembered. "Revanche" shows 3, the lives
  of the previous match, like it keeps the players.
- **Rematch of a match saved before this feature**: it loads with 5 lives
  (FR-010), so the rematch starts at 5.
- **1 life**: any miss puts a player out; if every player misses in the same
  round, nobody is alive, and the existing "Ninguém sobrou" path of spec 007
  applies.
- **10 lives**: no ceiling on cards (spec 007), so a long match just goes on.
- **Adding, removing, renaming, or moving players after changing the counter**:
  the counter keeps its value.
- **Another tab changes the counter during setup**: this tab follows, like any
  other change (spec 002).
- **Saved value damaged** (not a whole number, or outside the limits): the
  saved match is discarded with the existing "damaged data" notice, like any
  other damaged field.
- **Abandoning the match**: the choice goes with it.

## Requirements *(mandatory)*

### Functional Requirements

#### Contract (plugin boundary)

- **FR-001**: Game contract revision 5: a game MAY declare per-match settings.
  Each setting is a whole number with a Portuguese label, a minimum, a
  maximum, and a default between them. A game that declares none MUST work
  unchanged, with no file of its folder changed.
- **FR-002**: For each setting a game declares, the shell MUST show a counter
  in setup and keep the chosen value with the match. The shell MUST NOT name a
  game to do so (constitution II).
- **FR-003**: The game's totals and its round entry MUST receive the match's
  chosen values; a match's totals MUST be computed from them.

#### LEVA

- **FR-004**: LEVA MUST declare one setting, the starting lives, from 1 to 10,
  default 5.
- **FR-005**: Every player MUST start with the chosen lives. A player's lives
  MUST be the chosen lives minus all the lives lost so far, with no floor
  (replaces "5" in spec 007 FR-005 and FR-009).

#### The counter

- **FR-006**: The counter MUST show the value between a minus button and a
  plus button, starting at the setting's default.
- **FR-007**: Minus MUST be disabled at the minimum and plus at the maximum:
  it looks and reads as disabled and a press does nothing, but it MUST keep
  focus, so reaching a limit never drops focus to the page (third clarify
  pass). Both MUST be at least 44×44 px, use the shell's 3D button style and
  tokens (spec 004 ui-parts), and have Portuguese accessible names that name
  the setting; when the value changes, screen readers MUST hear it with the
  setting's label, "{label}: {value}" (e.g. "Vidas iniciais: 4"), not the
  number alone.
- **FR-008**: The chosen value MUST be changeable only in setup; once the
  match starts it MUST stay as it is until the match ends. To change it, the
  group starts another match.
- **FR-008a**: A new match created from scratch ("Nova partida") MUST start
  each counter at the setting's default, without remembering an earlier
  choice. A rematch ("Revanche") MUST start each counter at the value of the
  match it repeats; the group can still change it in setup.
- **FR-008b**: During the match, below the round title, the shell MUST show
  one line per declared setting, "{label}: {value}" (LEVA: "Vidas iniciais:
  7"), built from the game's declaration without naming a game. A game
  without settings MUST show no such line.

#### Persistence

- **FR-009**: The chosen value MUST be saved on every change (constitution
  VII) and survive a reload.
- **FR-010**: A match saved without a chosen value (before this feature) MUST
  load and continue with the setting's default (5 lives for LEVA); it MUST NOT
  be discarded.
- **FR-011**: A saved value that is not a whole number within the setting's
  limits MUST be treated as damaged data: the saved match is discarded with
  the existing notice.

#### Rules

- **FR-012**: LEVA's rules MUST stay pure functions, with tests for a normal
  case, an edge case, and a tie using a chosen value other than 5
  (constitution III).

### Key Entities

- **Setting**: something a game lets the group choose per match: label,
  minimum, maximum, default. Declared by the game.
- **Chosen value**: the value of each setting for one match, chosen in setup
  and kept with the match.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Going from the default 5 to 3 or to 7 takes exactly 2 taps.
- **SC-002**: In every test, a LEVA match started with 1, 5, or 10 lives shows
  that number for every player in round 1, and each total equals the chosen
  lives minus the lives lost.
- **SC-003**: In every test, a match saved before this feature loads with 5
  lives, its players, and its rounds.
- **SC-004**: MECHE-MECHE shows no counter and no settings line, and no file
  in its folder changes.
- **SC-005**: At 360×640 with 10 players, LEVA's setup has no sideways scroll
  and every control is at least 44×44 px.

## Open Questions

None. The two questions of the first draft (rematch, showing the value) were
answered in the second clarify pass of 2026-12-22 (FR-008a, FR-008b).

## Assumptions

- **Copy**: the setting's label is "Vidas iniciais"; the buttons are named
  "Diminuir vidas iniciais" and "Aumentar vidas iniciais"; the line during the
  match reads "Vidas iniciais: 7".
- **Placement**: the counter sits in setup, in its own raised card below the
  players and above "Iniciar partida".
- **No typing**: the value changes only through the buttons.
- **Spec 007**: its Clarification "always 5; there is no setting" and the "5"
  in FR-005, FR-009, and the rematch edge case (now: the previous match's
  lives) are superseded here; spec 007
  gets a pointer to this spec.
