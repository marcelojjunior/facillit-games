# Specification Analysis Report: 011-configurable-starting-lives

`/speckit-analyze`, run on 2026-12-22 before `/speckit-implement`
(constitution VIII), over `spec.md`, `plan.md`, `tasks.md`, research,
data-model, contract rev5, and constitution v1.3.0. Read-only; the two text
fixes the QA asked for (A1, A2) were applied afterwards, before T001.
Extension hooks: none registered (`.specify/extensions.yml` has `hooks: {}`).

## Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| A1 | Inconsistency | LOW | tasks.md T018; specs/007-leva/data-model.md:28; specs/007-leva/spec.md US1 scenario 3 | T018 points only spec 007's spec.md Clarifications to 011; its data model ("lives(p) = 5 − Σ") and US1 scenario ("has 5 lives") would still read as current. | Extend T018 with pointers in both places (QA). **Applied.** |
| A2 | Coverage | LOW | spec.md SC-005; quickstart.md step 1 | SC-005 (10 players, 360 px, no sideways scroll) is tested only with a test game (T009); the by-hand run does not check it in LEVA. | Add "with 10 players, no sideways scroll at 360 px" to quickstart step 1 (QA). **Applied.** |
| A3 | Coverage | LOW | spec.md SC-002; tasks.md T012, T014 | SC-002 names 1, 5, and 10 lives "for every player in round 1". Rules tests cover 1, 5 (evaluate default), and 10; the browser test covers 3 and the harness default 5. | Accept: the rules tests prove the numbers; the entry only renders what `nextRound` returns. |
| A4 | Terminology | LOW | spec.md ("default"); contract rev5, data-model (`initial`) | The spec says "default"; the contract field is `initial`. | Accept: data-model and contract define `initial` as the default. |
| A5 | Process | LOW | tasks.md; constitution VIII | tasks.md ends at T021 and does not list `/speckit-converge`, which closes the cycle. | Run `/speckit-converge` after the last task; it appends any unbuilt work. |
| A6 | Process | LOW | tasks.md Phase 2 checkpoint | Only Phase 3 names a commit; the owner authorized one commit per phase. | Commit at each phase checkpoint with the gate green. |

## Coverage Summary

| Requirement | Has Task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | yes | T002, T003 | |
| FR-002 | yes | T009, T011 | |
| FR-003 | yes | T002, T003, T009 | |
| FR-004 | yes | T012, T013, T017 | |
| FR-005 | yes | T012, T013 | |
| FR-006 | yes | T009, T010, T011 | |
| FR-007 | yes | T009, T010, T011, T020 | VoiceOver by hand |
| FR-008 | yes | T004, T005, T009 | |
| FR-008a | yes | T004, T005, T015 | |
| FR-008b | yes | T022, T023 | |
| FR-009 | yes | T008, T015 | |
| FR-010 | yes | T006, T007, T015 | |
| FR-011 | yes | T006, T007, T015 | |
| FR-012 | yes | T012 | |
| SC-001 | yes | T009, T020 | 2 taps, quickstart step 2 |
| SC-002 | yes | T012, T014 | see A3 |
| SC-003 | yes | T006, T015 | |
| SC-004 | yes | T017, T020 | |
| SC-005 | yes | T009, T020 | see A2 |

**Constitution alignment issues**: none. II (inline test games, no game name
in the shell), III (rules receive the value as a parameter), VII
(backward-compatible optional field, damaged values discarded), and VIII
(spec committed before code, T001) all hold.

**Unmapped tasks**: none (T001, T016, T018–T021 are process and docs tasks).

## Metrics

- Total requirements: 19 (14 FR, 5 SC)
- Total tasks: 23
- Coverage: 100%
- Ambiguity count: 0
- Duplication count: 0
- Critical issues: 0

## Next Actions

No CRITICAL or HIGH findings: proceed to `/speckit-implement`, then
`/speckit-converge`.
