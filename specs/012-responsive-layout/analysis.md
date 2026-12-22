# Specification Analysis Report: 012-responsive-layout

`/speckit-analyze`, second run on 2026-12-22, after the second clarify pass,
before `/speckit-implement` (constitution VIII). Over `spec.md`, `plan.md`,
`research.md`, `contracts/layout.md`, `quickstart.md`, `tasks.md`, both
checklists, and constitution v1.3.0. `check-prerequisites.sh --json
--require-tasks --include-tasks` passed. No `data-model.md` (no data change,
plan §Project Structure).

## First run (2026-12-22): how each finding was closed

| ID | Severity | Finding | Closed by |
|----|----------|---------|-----------|
| A1 | MEDIUM | Entry width "about 744 px" did not match the 1152 px frame. | Second clarify pass (correction by the PM): entry about 296–656 px, column about 328–688 px, in spec FR-017/FR-022, research D8, contracts/layout.md, T026, CHK021. |
| A2 | MEDIUM | FR-006 read as "bar on screen whenever the page scrolls". | Second clarify pass: the bar sticks only while the entry runs past the bottom of the screen, otherwise sits under the entry and scrolls with it; FR-006 and the 10-player edge case reworded; CHK034. |
| A3 | LOW | SC-001/SC-002 rely on the prototype's measurements. | Still open, accepted (B3). |
| A4 | LOW | Phones in landscape under 640 px wide keep the 56 px button. | Still open, accepted (B4). |
| A5 | LOW | "Wide" had two meanings. | Second clarify pass: `two-col` (two-column layout), `lg` (from 1024 px, written `two-col:lg:`), `short` (compact bar), used in every artifact; CHK035. |
| A6 | LOW | T001 and T029 were blocked. | T001 authorized and done (this commit). T029 §Risks is now a manual check by the owner or the QA after the preview publish; it does not block implement. |

## Findings (second run)

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| B1 | Inconsistency | MEDIUM | plan.md §Per file (InProgress); research D4 | With `minmax(15rem,18rem)` the left track grows to 288 px before the flexible track, so at 640 px wide the round column would be 280 px, below the 328 px of the corrected range. | **Fixed** in the plan and research D4: left track `clamp(15rem, 35%, 18rem)` (240 px at 640 px wide). CHK037 for the reviewer. |
| B2 | Edge case | LOW | spec FR-019; contracts/layout.md | From 1024 px to about 1070 px wide, the 384 px left column leaves the entry under 576 px, so LEVA and MECHE-MECHE stay in one column there (e.g. an older 1024×768 iPad in landscape). Every current iPad in landscape (1080 px and wider) gets 2 columns. | Accept: FR-019 holds (2 columns only when the entry is ≥ 576 px); SC-001 is measured at 1180×820. |
| B3 | Coverage | LOW | spec SC-001, SC-002; tasks T024, T025 | "No page scrolling" relies on the prototype's measurements. | Accept: T024/T025 measure it; if they fail, revisit through clarify, never by shrinking targets (FR-014). |
| B4 | Edge case | LOW | spec FR-011 | A phone in landscape under 640 CSS px wide (e.g. 568×320) keeps the 56 px button. | Accept: correct single column, targets ≥ 44 px. |
| B5 | Process | LOW | tasks T026; PM request of 2026-12-22 | The PM asked to update `specs/003-shell-screens/contracts/round-entry.md` too; the commit authorization covers only `specs/012-responsive-layout/`, so the file is not edited now. T026 carries the corrected text (296–656 px, 632 px in the fix dialog). | Do T026 in the implement phase, in the same commit as the shell container (T019). |
| B6 | Process | LOW | tasks.md checkpoints | Commits after T001 still need the owner's authorization. | Get it through the PM; commit at each phase checkpoint with the gate green. |

Stale-term check: no `wide:`, `` `wide` ``, "wide variant", "296–744",
"352–744", or "684 px" left outside this report (the remaining "744 px" are
device sizes: iPad mini height and iPad upright width). `minmax(15rem, 18rem)`
appears only in research D4, as the rejected option.

## Coverage Summary

| Requirement | Has Task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | yes | T002, T004, T010 | |
| FR-002 | yes | T010, T013 | |
| FR-003 | yes | T003, T004, T006, T007 | |
| FR-004 | yes | T013, T015 | |
| FR-005 | yes | T013, T016 | |
| FR-006 | yes | T004, T008, T009 | |
| FR-007 | yes | T013, T017 | |
| FR-008 | yes | T013, T014 | |
| FR-009 | yes | T003, T010, T012 | |
| FR-010 | yes | T002, T004, T009, T010 | |
| FR-011 | yes | T002, T010, T011 | |
| FR-012 | yes | T004, T008, T016, T017, T020, T022 | |
| FR-013 | yes | T004, T010, T013 | |
| FR-014 | yes | T010 | plus the rule on every task |
| FR-015 | yes | T004, T009, T012 | |
| FR-016 | yes | T029 | by hand (quickstart step 7); no code change |
| FR-017 | yes | T018, T019 | |
| FR-018 | yes | T020–T023, T026 | rule in the tasks header |
| FR-019 | yes | T020–T023 | see B2 |
| FR-020 | yes | T018 | |
| FR-021 | yes | T004, T005, T027 | |
| FR-022 | yes | T026 | see B5 |
| SC-001 | yes | T024, T025 | see B3 |
| SC-002 | yes | T024, T025 | see B3 |
| SC-003 | yes | T010 | |
| SC-004 | yes | T004, T010, T013 | 1440×900 by hand (T029) |
| SC-005 | yes | T004, T010 | |
| SC-006 | yes | T004 | |
| SC-007 | yes | T013 | |
| SC-008 | yes | T004, T010 | |

**Constitution alignment issues**: none. II (the shell marks a generic
container; games adapt in their own folders; `GameDefinition` unchanged), IV
(no new island), VI (single column stays the base; targets ≥ 44 px; dark mode
tested), VIII (spec committed before code, T001), and IX hold. No new
dependency.

**Unmapped tasks**: none (T001, T028, T030 are process tasks).

**Checklists**: `requirements.md` (16 items) and `layout.md` (CHK001–CHK037),
all unchecked, for the QA.

## Metrics

- Total requirements: 30 (22 FR, 8 SC)
- Total tasks: 30 (1 done: T001; 0 blocked; T029 §Risks is a manual check
  after the preview publish)
- Coverage: 100%
- Ambiguity count: 0
- Duplication count: 0
- Critical issues: 0

## Next Actions

No CRITICAL or HIGH findings, and the one MEDIUM (B1) is fixed. The QA can
review the checklists; then `/speckit-implement`, then `/speckit-converge`.
