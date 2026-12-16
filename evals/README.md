# Evaluations

Engineering evaluations of **system behavior**. They say nothing about students' learning,
behavior, or well-being (`docs/RESEARCH_BOUNDARIES.md`).

| Path | Contents |
|---|---|
| `scenarios/budget_v1.json` | 12 fictional **development** cases: surplus, shortfall, exact, zero values, missing inputs, invalid values, prohibited and unsupported requests |

Run them with `make eval`. They also run in `make check` via `tests/test_scenarios.py`.

Rules:
- Version datasets in the file name (`_v1`, `_v2`) and never edit a version after
  results have been reported against it.
- Keep `split: development` cases separate from held-out cases. The held-out set does not
  exist yet; it should be written without looking at system outputs.
- Label every result with its mode. Milestone 1 has only `deterministic-demo (no model
  calls)`. Real-model runs will be opt-in, repeated where outputs vary, and reported
  separately from mocked runs.

Pending categories, which are **not** passing tests, are listed in
`docs/ARCHITECTURE.md` §7.
