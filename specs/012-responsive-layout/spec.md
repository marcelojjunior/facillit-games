# Feature Specification: Responsive layout for tablet and desktop

**Feature Branch**: `feature/responsive-layout`

**Created**: 2026-12-22

**Status**: Draft (clarified 2026-12-22)

**Input**: User description (translated from Portuguese): "Players use an iPad
in landscape and have to scroll while the sides of the screen stay empty.
Today the whole app is locked to a 448 px column." Base: the UI/UX designer's
proposal of 2026-12-22 (`OpenBot/Shared/projetos/ux-facillit-responsivo/`,
outside the repository: `proposta.md`, before prints, mockups with and without
the games adapted, and a reference stylesheet that is not production code).

## Note on the reader of this spec

**The group at the table.** On a phone held upright nothing changes. On an
iPad in landscape the app uses 38% of the width today, and recording a round
of a 5-player LEVA match needs 756 px of scrolling. This spec opens the
content up to 1152 px and, on tablets and computers, splits the match into two
columns: the standings on the left, the round entry on the right, with
"Confirmar rodada" at the bottom of the round column.

**Whoever adds the next game.** The shell gives the round entry more room and
says how wide it can be; each game decides how to use it, inside its own
folder. The game contract (`GameDefinition`) does not change, and a game that
does nothing keeps working, only wider.

## Clarifications

### Session 2026-12-22

Owner's decisions on the four questions of the designer's proposal, relayed by
the project manager (translated from Portuguese, written out in full).

- Q: From 640 px wide, does "Confirmar rodada" become the footer of the round
  column, centered in it, instead of the full-width strip? → A: Yes. In the
  two-column layout, the button becomes the sticky footer of the round column.
  On a phone held upright, nothing changes.
- Q: Can the maximum width be 1152 px? → A: Yes, 1152 px. The header, the
  notices, the main content, and the loading frame all use the same maximum
  width and the same side margin.
- Q: Does the adaptation of the LEVA and MECHE-MECHE round entries (players in
  2 columns when they fit) enter this delivery? → A: Yes, in the same
  delivery. The LEVA entry and the MECHE-MECHE entry put the players in 2
  columns when they fit, using container queries inside `src/games/<id>/`. The
  shell only marks the container and stays generic.
- Q: Does the phone in landscape also get the two columns? → A: No. The phone
  in landscape stays as it is today: one column, with the confirm bar across
  the full width. This departs from the proposal, which used the 640–1023 px
  band for both the phone in landscape and the iPad held upright. The plan
  defines how to tell the two apart (suggestion: the two columns need a
  minimum width and a minimum height, so a phone in landscape, about 430 px
  tall or less, stays out). The compact confirm bar for short screens in the
  proposal (a 48 px button on a phone in landscape) may stay, as long as every
  target stays at least 44 px. The iPad held upright follows the proposal
  (two columns).

### Session 2026-12-22 (second pass)

Answers to the analysis findings, from the project manager (translated from
Portuguese). The first is a technical correction attributed to the project
manager; the others confirm readings of the owner's decisions above.

- Q: What width does a game's round entry get in the two-column layout (the
  spec said up to about 744 px)? → A: Correction by the project manager:
  "about 744 px" was the project manager's own estimate taken from the
  proposal, not an owner decision. With the 1152 px frame, the round column is
  about 328 to 688 px wide and the entry inside its card about 296 to 656 px.
  FR-017, FR-022, and the round entry contract use these numbers.
- Q: In the two-column layout, does the confirm bar stay on screen whenever the
  page scrolls? → A: No. The bar is the footer of the round column: it stays
  stuck to the bottom of the screen while the round entry runs past it, and
  otherwise sits right under the entry. It is not always on screen; this is
  what was shown to the owner ("right below the guesses"). FR-006 and the
  10-player edge case say so.
- Q: Does the phone in landscape also keep the 448 px content and today's
  dialogs, not only the single column? → A: Yes, the owner decided "stays as
  today, one column". The compact bar for short screens (48 px button) stays.
- Q: Which single term names each layout? → A: The two-column layout is the
  `two-col` variant; its refinement from 1024 px wide is `lg` (written
  `two-col:lg:`); the compact bar of short screens is the `short` variant. The
  spec, plan, tasks, and checklists use these terms only.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Record a round on a tablet without scrolling (Priority: P1)

The group plays on an iPad, in landscape or upright. The standings sit on the
left and the round entry on the right; "Confirmar rodada" sits right under the
entry, at the bottom of the round column, and stays visible while the entry
scrolls.

**Why this priority**: it is the request. Recording the round is the most
repeated interaction (constitution VI).

**Independent Test**: at 1180×820, open a 5-player LEVA match in round 5:
the standings are on the left, the entry on the right with every player
visible, and "Confirmar rodada" is visible without scrolling the page.

**Acceptance Scenarios**:

1. **Given** a viewport 1180×820 and a match in progress, **When** the match
   screen shows, **Then** the round title, the finish and more buttons, the
   match settings line, and the standings are in the left column, and the
   round entry is in the right column, with "Confirmar rodada" at its bottom.
2. **Given** a viewport 820×1180 (iPad upright), **When** the match screen
   shows, **Then** it also uses the two columns, with a narrower left column.
3. **Given** the two-column layout and an entry taller than the screen,
   **When** the page scrolls, **Then** the confirm bar stays stuck to the
   bottom of the screen inside the round column, and the button stays centered
   in the bar.
4. **Given** the two-column layout and a rejected round, **When** the reasons
   show, **Then** they appear inside the bar, right above the button, as on
   the phone.
5. **Given** the two-column layout, **When** the player moves through the
   screen with Tab, **Then** focus goes through the header, the left column
   from top to bottom, then the round entry, and ends on "Confirmar rodada",
   and no focused control is hidden behind the bar.

---

### User Story 2 - The phone stays as it is (Priority: P1)

On a phone, upright or in landscape, the app looks and works as today: one
column up to 448 px and the confirm bar fixed across the bottom of the screen.

**Why this priority**: the phone is the reference screen (constitution VI),
and the owner decided that the phone in landscape does not get two columns.

**Independent Test**: at 360×640 and at 740×360, open a match: one column,
the confirm bar across the full width at the bottom, "Confirmar rodada"
visible without scrolling.

**Acceptance Scenarios**:

1. **Given** a viewport 360×640, **When** any screen shows, **Then** it is
   laid out as before this feature.
2. **Given** a viewport 740×360 (phone in landscape), **When** the match
   screen shows, **Then** it is one column at most 448 px wide, and the
   confirm bar is fixed across the full width at the bottom.
3. **Given** a viewport 740×360, **When** the match screen shows, **Then** the
   confirm button is at least 48 px tall (not 56) and the bar's top spacing is
   smaller, so the bar takes less of the short screen.
4. **Given** any size, **When** the fix-round dialog or the finish dialog
   opens with content taller than the dialog, **Then** its action buttons
   ("Cancelar"/"Salvar", "Continuar"/"Finalizar") stay visible at the
   bottom of the dialog without scrolling it.

---

### User Story 3 - The other screens use the width (Priority: P2)

On a tablet or computer, the game list, the setup, the winner screen, and the
history, finish, and fix dialogs use the extra width, so the main action is
not pushed below the fold.

**Why this priority**: it removes scrolling around the match (setup and
winner), but the match itself (US1) matters more.

**Independent Test**: at 1180×820 with 5 players, "Iniciar partida" in setup
and "Revanche" on the winner screen are visible without scrolling.

**Acceptance Scenarios**:

1. **Given** the two-column layout, **When** the game list shows, **Then** the
   greeting is at most 640 px wide and the games are in a grid of 2 columns,
   or 3 from 1024 px wide.
2. **Given** the two-column layout, **When** setup shows, **Then** the
   heading spans the width, the players are on the left, and the settings,
   "Iniciar partida", and "Abandonar" are on the right, at the top; the whole
   setup is at most 896 px wide.
3. **Given** the two-column layout, **When** the winner screen shows,
   **Then** the ribbon, the mascot, the winner names, and the podium (at most
   512 px, centered) are on the left, and the standings, "Revanche", and
   "Nova partida" are on the right.
4. **Given** the two-column layout, **When** the history or finish dialog
   opens, **Then** it is up to 768 px wide; the fix-round dialog is up to
   672 px wide; every other dialog stays at most 448 px wide.

---

### User Story 4 - The games use the wider entry (Priority: P2)

LEVA and MECHE-MECHE put the players of the round entry in 2 columns when the
entry area is wide enough, so a 5-player round fits an iPad in landscape
without scrolling.

**Why this priority**: with the shell alone, a 5-player LEVA match on an iPad
in landscape still scrolls 324 px; with the games adapted, it does not scroll
(designer's measurements).

**Independent Test**: at 1180×820, a 5-player LEVA match shows the players as
Ana, Bruno / Carla, Diego / Eduarda, and the page does not scroll; the same
for MECHE-MECHE.

**Acceptance Scenarios**:

1. **Given** a round entry area at least 576 px wide, **When** the LEVA or
   MECHE-MECHE entry shows, **Then** the players are in 2 columns, in roster
   order row by row, and the parts that are not a player (LEVA's card count
   and step button) span both columns.
2. **Given** a round entry area narrower than 576 px (any phone, the iPad
   upright), **When** the entry shows, **Then** it is one column, as today.
3. **Given** the fix-round dialog at its full width (672 px), **When** a LEVA
   or MECHE-MECHE round is fixed, **Then** the entry also uses 2 columns.
4. **Given** a game that does not adapt its entry, **When** it is played on a
   tablet, **Then** it works as before, only wider.

### Edge Cases

- **Phone in landscape on a large phone** (932×430 or smaller viewport): one
  column, as today. The two columns need both enough width and enough height.
- **Short desktop window, or 200% zoom on a laptop** (for example 1440×900 at
  200%, a 720×450 viewport): one column, as on a phone; at 400% zoom too.
  Nothing scrolls sideways (WCAG 1.4.10).
- **Very wide screen** (above 1152 px plus margins): the content stays
  1152 px wide and centered.
- **A rejection on a tablet**: the bar grows with the reasons, inside the
  round column; it never covers the standings.
- **Confetti** on the winner screen covers the whole screen, as today, and
  stays off under reduced motion.
- **The loading frame** (shown until the app runs) uses the same width and
  margin as the app header, so the logo does not jump when the app loads.
- **A game without settings**: the left column of the match has no settings
  line; nothing else changes.
- **The virtual keyboard on a tablet** (typing a player name): the layout
  stays usable; checked by hand on a real device (quickstart).
- **10 players**: both columns keep working; the left column grows and the
  page scrolls. The confirm bar stays right under the entry and scrolls with
  it; it sticks to the bottom of the screen only while the entry runs past
  the bottom of the screen (FR-006).

## Requirements *(mandatory)*

### Functional Requirements

#### Layouts

- **FR-001**: The app MUST have two layouts. The **single-column layout**
  applies when the viewport is narrower than 640 CSS px **or** shorter than
  480 CSS px (every phone, upright or in landscape, and short windows). The
  **two-column layout** applies when the viewport is at least 640 px wide
  **and** at least 480 px tall (an iPad upright or in landscape, a computer).
  From 1024 px wide, the two-column layout uses its `lg` refinement (FR-006).
  In the plan and the code, the two-column layout is the `two-col` variant and
  the compact bar of short screens the `short` variant (FR-011).
- **FR-002**: The single-column layout MUST look and behave as before this
  feature: content at most 448 px wide and centered, and the confirm bar fixed
  across the full width at the bottom of the screen. The only changes are
  FR-009 (dialog actions), FR-010 (focus not hidden), and FR-011 (compact bar
  on short screens).
- **FR-003**: In the two-column layout, the content MUST be at most 1152 px
  wide and centered. The app header, the notices, the main content, and the
  loading frame MUST share the same maximum width and the same side margin
  (16 px in the single-column layout, 24 px in the two-column layout).

#### Screens in the two-column layout

- **FR-004**: Game list: the greeting at most 640 px wide; the games in a grid
  of 2 columns, 3 from 1024 px wide.
- **FR-005**: Setup, at most 896 px wide: the heading across the width; the
  players' card on the left; the settings card (when the game has settings),
  "Iniciar partida", and "Abandonar" on the right, at the top.
- **FR-006**: Match in progress: a left column 240 to 288 px wide (384 px from
  1024 px wide) with the round title, the finish and more buttons, the match
  settings line (spec 011 FR-008b), and the standings; a right column with the
  round entry and, under it, the confirm bar as the sticky footer of that
  column. The bar is as wide as the column, keeps its translucent background,
  and has rounded corners; the button stays centered in the bar. While the
  round entry runs past the bottom of the screen, the bar stays stuck to the
  bottom of the screen; otherwise it sits right under the entry and scrolls
  with it (it is not always on screen). Rejection reasons show inside the
  bar, above the button. The standings have no scroll area of their own.
- **FR-007**: Winner: the ribbon, the mascot, the winner names, and the podium
  (at most 512 px wide, centered) on the left; the standings, "Revanche", and
  "Nova partida" on the right.
- **FR-008**: Dialogs: the history and the finish dialogs up to 768 px wide;
  the fix-round dialog up to 672 px wide; every other dialog (home, rename,
  abandon, remove the last round, more actions) at most 448 px wide, as today.

#### Every layout

- **FR-009**: The fix-round and finish dialogs MUST keep their action buttons
  visible at the bottom of the dialog, without scrolling the dialog, at every
  viewport size; the content above them scrolls.
- **FR-010**: On the match screen, a control that receives keyboard focus MUST
  NOT be hidden behind the confirm bar, with or without rejection reasons
  showing (WCAG 2.2 SC 2.4.11).
- **FR-011**: When the viewport is at least 640 px wide and shorter than
  480 px (a phone in landscape), the confirm button MUST be at least 48 px tall
  instead of 56 px and the bar's top spacing smaller. Every tappable element
  stays at least 44×44 px.
- **FR-012**: The order of the elements in the page MUST NOT change on any
  screen: the columns only place blocks side by side, never reorder them. The
  reading order and the Tab order follow the left column, then the right
  column.
- **FR-013**: No screen MAY scroll horizontally at any viewport size, except
  the full history inside its own area (spec 003 FR-023).
- **FR-014**: Every tappable element MUST stay at least 44×44 px in every
  layout; nothing is made smaller on a tablet.
- **FR-015**: Both themes MUST work in every layout: the stuck confirm bar and
  the stuck dialog actions use the theme's surface colors (design tokens
  only), never a literal color.
- **FR-016**: Reduced motion MUST still remove every animation; the confetti
  keeps covering the whole screen.

#### Plugin boundary

- **FR-017**: The shell MUST mark the round entry area, on the match screen
  and in the fix-round dialog, as a size container, so a game can adapt its
  entry to the width it gets (about 296 px on a 360 px phone to about 656 px
  in the round column, which is about 328 to 688 px wide). The shell MUST NOT name a game for this (constitution II), and
  `GameDefinition` MUST NOT change.
- **FR-018**: A round entry MAY adapt to its container's width; it MUST NOT
  depend on the viewport width, because the same entry shows in the round
  column and in the fix-round dialog at different widths.
- **FR-019**: The LEVA and MECHE-MECHE round entries MUST put the players in 2
  columns when the entry area is at least 576 px wide, in roster order row by
  row (the same order as reading), with the parts that are not a player
  spanning both columns. Narrower, they stay in one column, as today.
- **FR-020**: A game that does not adapt its entry MUST keep working: one
  column, as wide as the area.

#### Specs replaced

- **FR-021**: In the **two-column layout only**, this spec replaces:
  - spec 004 FR-017b (the confirm button centered in its bar at any viewport
    width, the bar being the full viewport width): the button is centered in
    the round column's bar (FR-006);
  - spec 003 FR-024 and research D10 (the confirm bar fixed to the bottom of
    the viewport, across its full width): the bar is the sticky footer of the
    round column.

  In the single-column layout they hold unchanged, and spec 004 FR-016 (thumb
  reach at 360×640) holds everywhere. This follows the way spec 004 replaced
  spec 003 FR-020.
- **FR-022**: The round entry contract
  (`specs/003-shell-screens/contracts/round-entry.md`) MUST say that the entry
  runs in a container from about 296 to about 656 px wide (up to about 632 px
  in the fix-round dialog) and may use
  container queries, not viewport breakpoints (FR-017, FR-018). This is a
  documentation change; `GameDefinition` does not change.

### Key Entities

None. No stored data changes (no `schemaVersion` change, constitution VII).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At 1180×820, a 5-player LEVA match in round 5 and a 5-player
  MECHE-MECHE match need no page scrolling (designer's prototype: 756 px and
  712 px before).
- **SC-002**: At 820×1180, the same matches need no page scrolling (396 px and
  352 px before).
- **SC-003**: At 360×640 and 740×360, the match screen is one column at most
  448 px wide, with the confirm bar fixed across the full width at the bottom.
- **SC-004**: At 360×640, 740×360, 820×1180, 1180×820, and 1440×900, no screen
  scrolls horizontally.
- **SC-005**: At those five sizes, "Confirmar rodada" is fully visible without
  scrolling, and "Salvar" of the fix-round dialog is visible without scrolling
  the dialog.
- **SC-006**: At 820×1180 and 1180×820, the Tab order on the match screen is
  header, left column, round entry, "Confirmar rodada", and no focused control
  is hidden behind the bar.
- **SC-007**: At 1180×820 with 5 players, "Iniciar partida" in setup and
  "Revanche" on the winner screen are visible without scrolling (124 px and
  242 px below the fold before).
- **SC-008**: SC-003 to SC-006 also hold in the dark theme.

## Open Questions

None. The four questions of the proposal were answered in the clarify
session of 2026-12-22; the analysis findings and the reading of "the phone in
landscape stays as today" (448 px content and dialogs too) were settled in
its second pass.

## Assumptions

- **Phone in landscape**: everything stays as today (448 px column, dialogs at
  448 px, game list in one column), except what applies at every size (FR-009,
  FR-010) and the compact bar (FR-011). Confirmed in the second clarify pass.
- **Thresholds**: 640 px and 1024 px are the existing Tailwind `sm` and `lg`
  breakpoints; 480 px of height separates the largest phone in landscape
  (about 430 px) from the smallest tablet in landscape (about 744 px).
- **Copy**: no new user-visible text.
- **Measurements**: the "before" numbers come from the designer's captures of
  production on 2026-12-22 (light theme, reduced motion); the "after" numbers
  from the prototype stylesheet injected over production.
- **Not verified by the designer**, carried to the quickstart and the
  checklist: Safari on a real iPad, the dark theme, and the virtual keyboard.
