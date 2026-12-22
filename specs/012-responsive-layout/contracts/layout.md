# Contract: Layouts and the round entry container

**Consumers**: every shell screen, every game's `RoundEntry`.
**Breaking**: no. `GameDefinition` does not change; a game that ignores this
contract keeps working (spec FR-020).

## Layouts

| Layout | Condition (CSS viewport) | Frame | Examples |
|---|---|---|---|
| Single column | width < 640 px **or** height < 480 px | `max-w-md` (448 px), 16 px margin | phones upright and in landscape, short windows, 200% zoom |
| Two columns | width ≥ 640 px **and** height ≥ 480 px | `max-w-6xl` (1152 px), 24 px margin | iPad upright, iPad in landscape, laptop |
| Two columns, `lg` | the above **and** width ≥ 1024 px | same | iPad in landscape, laptop |
| Short (bar only) | width ≥ 640 px **and** height < 480 px | single column | phone in landscape |

Tailwind variants: `two-col:` (two columns), `two-col:lg:` (two columns from 1024 px),
`short:` (compact confirm bar). Shell code MUST NOT use bare `sm:`/`lg:` for
layout, so that no two-column rule leaks into a short screen.

## Widths in the two-column layout

| Element | Width |
|---|---|
| Frame (header, notices, main, loading frame) | ≤ 1152 px |
| Game list greeting | ≤ 640 px |
| Setup | ≤ 896 px, two equal columns |
| Match, left column | 240–288 px (`clamp(15rem, 35%, 18rem)`); 384 px from 1024 px wide |
| Match, right column | the rest (about 328–688 px) |
| Winner | two equal columns; podium ≤ 512 px |
| History and finish dialogs | ≤ 768 px |
| Fix-round dialog | ≤ 672 px |
| Other dialogs | ≤ 448 px |

## The round entry container (for game authors)

The shell renders `RoundEntry` inside an element with
`container-type: inline-size` (Tailwind `@container`), both on the match
screen and in the fix-round dialog.

- **Width**: about 296 px (360 px phone) to about 656 px (tablet or computer column); in
  the fix dialog up to about 632 px.
- **A game MAY** use container variants (`@md:`, `@xl:` = 36rem = 576 px, …)
  to use the width, for example 2 columns of players.
- **A game MUST NOT** use viewport breakpoints (`sm:`, `lg:`, `two-col:`) inside
  its entry: the same entry shows at different widths in the column and in the
  dialog.
- **Order**: a multi-column entry MUST keep the page order equal to the
  reading order (row by row), with no `order` or `*-reverse`.
- Every other rule of [round-entry.md](../../003-shell-screens/contracts/round-entry.md)
  still applies (44 px targets, tokens only, no submit).

## Fixed and sticky parts

| Part | Single column | Two columns |
|---|---|---|
| Confirm bar | `fixed`, full viewport width, bottom | `sticky` footer of the round column, column width, rounded |
| Fix and finish dialog actions | sticky at the dialog bottom | same |
| `html` scroll padding (match screen) | 7rem; 18rem with problems | same |
