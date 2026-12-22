# Research: Responsive layout for tablet and desktop

Decisions behind [plan.md](./plan.md). The designer's prototype stylesheet
(`prototipo/proposta.css`, outside the repository) is a visual reference only:
it targets the current DOM with `:has()` selectors; production code uses
Tailwind utilities in the components.

## D1 — Telling the phone in landscape from the iPad upright

**Decision**: one custom variant, `two-col`, defined in `src/styles/global.css`
next to the existing `dark` variant:

```css
@custom-variant two-col (@media (width >= 40rem) and (height >= 30rem));
@custom-variant short (@media (width >= 40rem) and (height < 30rem));
```

Every two-column rule is written `two-col:` and every rule of the 1024 px refinement
`two-col:lg:` (stacked variants), so no `lg:` rule can apply in a short window.
`short:` is used only by the confirm bar (FR-011).

**Rationale**: width alone cannot separate the two cases: phones in landscape
span 667–932 px, iPads upright 744–834 px. Height can: the tallest phone
viewport in landscape is about 430 px (less with the browser bars), the
shortest tablet in landscape about 744 px (iPad mini), an iPad upright 1024 px
or more, and a laptop window about 600 px or more. 30rem (480 px) sits in the
gap, with room on the phone side. The same rule sends short desktop windows
and 200% zoom on a 1440×900 laptop (720×450) to the single column, which is
the right reflow (WCAG 1.4.10).

**Alternatives rejected**:
- `orientation: landscape`: an iPad in landscape is landscape too, so it would
  also lose the two columns.
- A larger width breakpoint (768 or 960 px): the iPhone Pro Max in landscape
  (932 px) is wider than an iPad upright (820 px); no width works.
- `pointer`/`hover` media features or user-agent sniffing: phones and tablets
  are both coarse touch devices; sniffing is fragile and not CSS.

## D2 — One confirm bar, two positions

**Decision**: keep the single `ConfirmBar`. Single column: `fixed`, full
width, as today. Two columns: `two-col:sticky two-col:bottom-0`, inside a
right-column wrapper that holds the round entry card and the bar, with the
bar's rounded corners and no top border. The section's bottom padding that
reserves room for the fixed bar (`pb-28`/`pb-72`) applies only in the single
column.

**Rationale**: one element keeps one `data-testid="confirm-round"`, one
double-submit lock, and one place for the rejection reasons. A sticky element
is stuck to the viewport only while its wrapper is on screen, which is exactly
"stays visible while the entry scrolls, sits under the entry otherwise".

**Constraint**: no ancestor of the bar between it and the page may have an
`overflow` other than `visible` (sticky would stick to that ancestor instead).
None does today; the new wrappers must not add one.

## D3 — Focus not hidden behind the bar (WCAG 2.4.11)

**Decision**: the bar carries `data-confirm-bar` and, when it lists problems,
`data-problems`. `global.css` sets on `html`:

```css
html:has([data-confirm-bar]) { scroll-padding-bottom: 7rem; }
html:has([data-confirm-bar][data-problems]) { scroll-padding-bottom: 18rem; }
```

The two values are the room the match screen already reserves for the bar
(`pb-28` = 7rem, `pb-72` = 18rem), so the two stay in step.

**Alternatives rejected**: measuring the bar with a `ResizeObserver` and
writing a CSS variable (JavaScript for a CSS problem); a single large value
(wastes space when scrolling to any focused control).

## D4 — Columns by wrapping, not by grid row spans

**Decision**: in `InProgress`, wrap the left blocks (title row, settings line,
standings) in one `div` and the right blocks (entry card, confirm bar) in
another; the section becomes `two-col:grid` with two column tracks. The left
track is `clamp(15rem, 35%, 18rem)`, not `minmax(15rem, 18rem)`: a `minmax`
track grows to its maximum before the flexible track, which would leave the
round column at 280 px at 640 px wide; `clamp` keeps it at 240 px there, so
the round column never gets narrower than a phone's (about 328 px). Setup and
Winner do the same with their own blocks. The dialogs stay where they are:
closed they take no space, open they are in the top layer.

**Rationale**: wrapping keeps the page order (FR-012) and is simpler than the
prototype's `grid-row` spans, which depend on how many blocks exist (the
settings line is optional).

## D5 — One frame width for header, notices, main, and loading frame

**Decision**: a `frameWidth` class string in `src/shell/ui/parts/styles.ts`
(`mx-auto max-w-md px-4 two-col:max-w-6xl two-col:px-6`), used by the `MatchApp`
header and `main`, `Notices`, and `src/components/LoadingFrame.astro`, which
imports it in its frontmatter (a build-time string, no island).

**Rationale**: today the four repeat `max-w-md px-4`; one constant makes the
logo jump on load impossible by construction (FR-003). Tailwind scans
`styles.ts`, so the classes are generated.

## D6 — Dialog widths

**Decision**: `Dialog` gains an optional `size` prop: `'default'` (448 px,
today), `'table'` (`two-col:max-w-3xl`, 768 px: history, finish), `'entry'`
(`two-col:max-w-2xl`, 672 px: fix round). In the single column every dialog stays
at 448 px.

## D7 — Dialog actions always visible

**Decision**: a `dialogActions` class string in `parts/styles.ts`: `sticky
bottom-0` with the dialog's surface background, a hairline top shadow, and
negative side and bottom margins equal to the dialog padding, so the
background reaches the dialog edges. Used by the action rows of `FixSheet`
and the finish dialog, at every size (FR-009). A modal `<dialog>` already
scrolls its own content (`overflow: auto` for `:modal` in the user-agent
stylesheet), so the row sticks to the dialog's bottom.

## D8 — The round entry as a size container

**Decision**: Tailwind 4's built-in container queries, no plugin. The shell
adds `@container` to the round entry card (`data-testid="round-entry"`) and to
a wrapper around `RoundEntry` in `FixSheet`. Games use container variants:
LEVA and MECHE-MECHE turn their player list into `grid @xl:grid-cols-2`
(36rem = 576 px), and the non-player rows get `@xl:col-span-2`.

**Rationale**: the same entry shows in the round column (about 296–656 px) and in
the fix dialog (about 288–632 px); only the container knows the real width (FR-018).
`container-type: inline-size` applies inline-size and style containment only,
so it does not create a containing block for fixed descendants.

**Widths reached** (card padding 16 px each side): phone upright 296 px; phone
in landscape about 384 px; smallest two-column viewport (640 px, left column at
its 240 px minimum) about 296 px; iPad upright about 396–446 px; iPad in
landscape and wider about 656 px (the 1152 px frame caps the round column at
about 688 px); fix dialog at 672 px about 632 px. Two columns therefore appear on an
iPad in landscape, a laptop, and the full-width fix dialog, as in the
designer's mockups.

## D9 — Tests at several viewport sizes

**Decision**: a new browser test file, `src/shell/ui/responsive.browser.test.tsx`,
using `page.viewport(width, height)` (already used by
`layout.browser.test.tsx`) and restoring 360×640 after each block. Checks:

- no horizontal scroll: `document.documentElement.scrollWidth <= innerWidth`;
- "Confirmar rodada" and "Salvar" fully inside the viewport or the dialog
  (`getBoundingClientRect`);
- columns: the round entry's left edge is right of the standings' right edge
  in two columns, and both share a left edge in one column;
- Tab order with `userEvent.tab()`, recording `data-testid`s;
- focus not hidden: after focusing the last player's control, its rectangle
  ends above the bar's top;
- the same checks with `data-theme="dark"` set on `<html>`.

The existing "wide screens (spec 004 FR-017b)" test at 1280×800 becomes a
two-column check: the button is centered in its bar, not in the viewport.
The shell tests use the fixture games; the "no page scroll" outcomes for LEVA
and MECHE-MECHE (SC-001, SC-002) are tested in each game's
`match.browser.test.tsx`.

## D10 — Risks not verified by the designer

- **Safari on a real iPad**: `position: sticky` inside a grid item,
  `:has()` (Safari 15.4+), container queries (Safari 16+), `dvh` units.
  iPadOS 16 or newer is assumed. Checked by hand (quickstart).
- **Dark theme**: the prototype was captured in light only. The bar and the
  dialog actions use surface tokens; the browser tests repeat the layout
  checks in dark, and the quickstart checks contrast by eye.
- **Virtual keyboard**: on iPadOS the keyboard shrinks the visual viewport,
  not the layout viewport, so the layout does not switch while typing. Some
  Android tablets may shrink the layout viewport; in landscape that can fall
  below 480 px and switch setup to one column while a name is typed. Accepted
  if it happens (the layout stays usable); checked by hand.
