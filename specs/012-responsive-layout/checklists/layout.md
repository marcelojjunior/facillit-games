# Layout Checklist: Responsive layout for tablet and desktop

**Purpose**: Review the quality of the layout, accessibility, and plugin
boundary requirements before implementation
**Created**: 2026-12-22
**Feature**: [spec.md](../spec.md)

**Review Ownership**: This checklist is a reviewer-owned requirements-quality
review artifact. Mark an item `[x]` only when the reviewer determines the
requirements-quality criterion is satisfied.
**Marker Semantics**: `[x]` means the criterion has been reviewed and
satisfied for requirements quality. It does not mean implementation work is
complete.

## Layout selection

- [x] CHK001 Is the condition for each layout stated in measurable viewport terms (width and height in CSS px), with no reliance on device type or orientation? [Clarity, Spec §FR-001, research D1]
- [x] CHK002 Is a phone in landscape (740×360 and similar) unambiguously in the single-column layout, as the owner decided? [Consistency, Spec §Clarifications Q4, §FR-001, §SC-003]
- [x] CHK003 Is an iPad upright (744–834 px wide) unambiguously in the two-column layout? [Consistency, Spec §FR-001, US1]
- [x] CHK004 Are short windows and 200% zoom covered (single column as reflow)? [Edge Case, Spec §Edge Cases, research D1]
- [x] CHK005 Is the 1024 px refinement defined only inside the two-column layout, so it can never apply to a short screen? [Consistency, Spec §FR-001, §FR-006, contracts/layout.md]

## Single column unchanged

- [x] CHK006 Is it explicit that the single-column layout changes only in FR-009, FR-010, and FR-011? [Completeness, Spec §FR-002]
- [x] CHK007 Is the compact bar on short screens specified with sizes that keep every target ≥ 44 px? [Clarity, Spec §FR-011, §FR-014, constitution VI]

## Per screen (two columns)

- [x] CHK008 Is the content width and margin shared by header, notices, main, and loading frame stated with numbers? [Clarity, Spec §FR-003]
- [x] CHK009 Are the game list, setup, match, and winner layouts each specified (which block goes left, which right, widths)? [Completeness, Spec §FR-004–FR-007]
- [x] CHK010 Is the confirm bar's behavior in the two-column layout specified for both cases (page scrolls / does not scroll), including where rejection reasons show? [Completeness, Spec §FR-006]
- [x] CHK011 Are dialog widths specified for every dialog, including those that stay at 448 px? [Completeness, Spec §FR-008]
- [x] CHK012 Is it stated that the standings have no scroll area of their own? [Clarity, Spec §FR-006]

## Accessibility

- [x] CHK013 Is it required that the page order never changes and that reading and Tab order follow left column then right column? [Completeness, Spec §FR-012, §SC-006]
- [x] CHK014 Is "focus not hidden" (WCAG 2.2 SC 2.4.11) required with and without rejection reasons, and is it testable? [Measurability, Spec §FR-010, §SC-006]
- [x] CHK015 Is the no-horizontal-scroll rule stated with its one exception (the full history area)? [Clarity, Spec §FR-013, §SC-004]
- [x] CHK016 Are the 44 px targets required in every layout, with nothing made smaller on a tablet? [Completeness, Spec §FR-014]
- [x] CHK017 Are both themes required in every layout, with the stuck surfaces on design tokens only? [Completeness, Spec §FR-015, §SC-008]
- [x] CHK018 Is reduced motion and the full-screen confetti covered? [Coverage, Spec §FR-016]
- [x] CHK019 Are the fix-round and finish dialog actions required visible without scrolling at every size? [Completeness, Spec §FR-009, §SC-005]

## Plugin boundary

- [x] CHK020 Is it required that the shell marks the entry area as a container without naming a game, and that `GameDefinition` does not change? [Consistency, Spec §FR-017, constitution II]
- [x] CHK021 Is the width range a game's entry may receive stated (about 296–656 px in the round column, up to about 632 px in the fix dialog)? [Clarity, Spec §FR-017, contracts/layout.md]
- [x] CHK022 Is it stated that an entry must not depend on viewport breakpoints, and why? [Clarity, Spec §FR-018]
- [x] CHK023 Is the LEVA and MECHE-MECHE 2-column rule specified with a threshold, an order (row by row), and the parts that span? [Clarity, Spec §FR-019]
- [x] CHK024 Is a game that does not adapt guaranteed to keep working? [Coverage, Spec §FR-020]
- [x] CHK025 Is the documentation change to `specs/003-shell-screens/contracts/round-entry.md` required and scoped (docs only)? [Completeness, Spec §FR-022, plan §Docs]

## Replaced requirements

- [x] CHK026 Are spec 004 FR-017b and spec 003 FR-024 / research D10 replaced in the two-column layout only, with the single column keeping them? [Consistency, Spec §FR-021]
- [x] CHK027 Is there a task to leave a pointer in each replaced document? [Traceability, Spec §FR-021, tasks.md]

## Measurability

- [x] CHK028 Do SC-001 and SC-002 name the match (game, players, round) and the viewport, so "no page scrolling" is checkable? [Measurability, Spec §SC-001, §SC-002]
- [x] CHK029 Are all four browser test sizes the PM required (740×360, 820×1180, 1180×820, 360×640) covered by success criteria? [Coverage, Spec §SC-003–SC-006]

## Risks not verified (real devices)

- [x] CHK030 Is Safari on a real iPad (sticky bar, blur, scroll padding with an external keyboard) listed as a by-hand check before release? [Coverage, quickstart §Risks 1, research D10]
- [x] CHK031 Is the dark theme on a real tablet (stuck bar and dialog actions) listed as a by-hand check? [Coverage, quickstart §Risks 2, research D10]
- [x] CHK032 Is the virtual keyboard listed, including an Android tablet shrinking the viewport below 480 px while typing (focus and value kept)? [Coverage, quickstart §Risks 3, Spec §Edge Cases, research D10]
- [x] CHK033 Is iPad Split View / Slide Over listed? [Coverage, quickstart §Risks 4]

## Notes

- Items are born unchecked. The author does not mark items; the QA reviews
  them.
- Where each answer is: spec §FR/§SC/§Edge Cases/§Clarifications; plan
  §Constitution Check and §Design; research D1–D10; contracts/layout.md;
  quickstart §Risks.
- CHK030–CHK033 are checks of the device risks the designer could not verify;
  they are answered by the quickstart, and run by hand at T029.

## Second clarify pass (2026-12-22)

- [x] CHK034 Is the confirm bar's behavior defined when the page scrolls only because the left column is long (10 players): it stays under the entry and scrolls with it? [Clarity, Spec §FR-006, §Edge Cases, §Clarifications second pass]
- [x] CHK035 Is each layout named by one term only across spec, plan, tasks, and checklists (`two-col`, `lg`, `short`)? [Consistency, Spec §FR-001, §Clarifications second pass]
- [x] CHK036 Are the entry and column widths consistent with the 1152 px frame (entry about 296–656 px, column about 328–688 px) in spec, research, and both contracts? [Consistency, Spec §FR-017, §FR-022, research D8, contracts/layout.md]
- [x] CHK037 Is the left column defined so that, at the smallest two-column viewport, the round column is not narrower than on a phone? [Edge Case, research D4, plan §Per file]

Note for the reviewer: no item had been marked. CHK021 was reworded to the
corrected widths (second pass); CHK034–CHK037 were added for that pass.
