# Roadmap

Status: ✅ done and verified · 🟡 partial · ⬜ not started.
Each milestone ends with passing checks, updated docs, and a review. **The next milestone
starts only after explicit approval.** Budget: about 16 focused hours per week.

The plan was re-baselined on 2026-12-16 to the seven-role LangGraph direction
(`PROJECT_BRIEF.md`). It replaces the earlier n8n/MCP sprint plan.

## Already in place (before the re-baseline)

- ✅ Next.js UI preview (fictional data, scripted Milo, `/project`, `/how-it-works`).
  Original clickable prototype: https://claude.ai/artifact/JzKKihrZUoTS5akdZFYiJA
- ✅ FastAPI app factory, settings, health checks; SQLAlchemy and Alembic configured
- ✅ `calculate_cash_flow` (Decimal dollars) with unit tests

## Month 1: local fictional-data prototype

### Week 1: foundations and contracts ✅ (Milestone 1, 2026-12-16)
| Deliverable | Completion criterion | Status |
|---|---|---|
| Repository audit; revised brief and architecture | `PROJECT_BRIEF.md`, `ARCHITECTURE.md` separate goals, choices, open items, verified behavior | ✅ |
| Graph-state and seven-role contracts | `agents/contracts.py`; contract tests pass | ✅ |
| Integer-cents budget calculator | Reference 90,000 − 82,000 = 8,000 and −4,000 shortfall; surplus/exact/shortfall/invalid/zero tests | ✅ |
| FastAPI endpoint | `POST /tools/budget`; 422 on invalid bodies | ✅ |
| Minimal deterministic LangGraph path | Orchestrator → decision support → gateway → safety → finalize; labelled infrastructure demo | ✅ |
| Initial scenario dataset + runner | `evals/scenarios/budget_v1.json` (12 dev cases); `make eval` | ✅ |
| Reproducible dependencies | `uv.lock` (D-027, replaced the macOS-only `pylock.toml`); fresh environment from the lock passes tests | ✅ |

### Added on request: glass UI redesign ✅ (2026-12-16, branch `feat/glass-ui`)
Not one of Week 1's deliverables. The web preview was rebuilt in a glass style (design
concept: https://claude.ai/artifact/S73v7g58wfPmN16jsMmpE1): floating dock, 3D tilt and
parallax orbs, a new roles screen (now `/roles`, D-029), sliders in the Decision Lab. A second pass made it
finance-first: balance on a deep-emerald card with a balance chart, spending donut, 3D coins
and a floating budget card, real icons (lucide-react), and shorter page descriptions. It is still fictional data
with no model. Checks: lint, typecheck, 16 `node:test` tests at the time (17 after the PR 1 review fixes; including the role
drift test and the chart-data checks), and `next build` (all 12 routes; at the time it warned about the Next.js 16.4.3 security
advisories, fixed later by D-030).

### PR 1 review fixes (branch `fix/pr1-review`, 2026-12-16)
Maintenance only, no new features. These are engineering changes; none measures student outcomes.
- ✅ Cross-platform `uv.lock` replaces the macOS-only `pylock.toml` (D-027). A fresh environment
  from the lock passes the tests on macOS; running the tests on Linux is not yet verified (no CI yet).
- ✅ Model provider recorded: Anthropic API direct, Claude Sonnet 5.5 (D-028); configuration
  reserved for Week 2, no SDK yet.
- ✅ Functional role names and the `/roles` screen replace the character names (D-029).
- ✅ Proposal reviewed and summarized in `PROPOSAL_SUMMARY.md`; brief reconciled (D-023).
- 🟡 Follow-up (PR #4, in review): Next.js 16.4.3 → 16.5.2, fixing fifteen published
  Next.js advisories (eight were missing from `npm audit`'s database), plus patch updates to
  lint tooling (D-030, branch `fix/nextjs-security`).

### Week 2: orchestrator and decision support with a model ⬜
- Model adapter for the Anthropic API (Claude Sonnet 5.5, `MODEL_ID`, D-028) and a fake
  adapter for tests; the SDK dependency is added with the adapter, not before
- Orchestrator infers intent from `message`; scenario `intent` becomes an expected value
- Decision support extracts inputs and writes explanations; numbers still come only from the tool
- Pause/resume for clarification (`interrupt` + checkpointer); timeouts and bounded retries
- Real-model smoke tests, labelled and opt-in; traces record model, prompt version, usage
- **Done when:** dev scenarios pass with the fake adapter; real-model results are reported
  separately, including failures

### Week 3: retrieval and remaining roles ⬜
- Choose an embedding model; ingest a small reviewed budgeting/cash-flow collection into pgvector
- Retrieval tool with source IDs and explicit insufficient-evidence handling
- Narrow implementations of learner profile, learning planning, behavioral support,
  resource navigation (resource fixtures labelled as fixtures unless verified)
- **Done when:** each role has at least one passing scenario, and retrieval baseline failures are recorded

### Week 4: connect and report ⬜
- Connect the narrow workflow end to end; minimal student interface (replacing the outdated n8n preview text)
- Evaluation report: which of the seven roles work, which are incomplete, observed failures
- Single-agent baseline with equivalent tools and content
- Held-out scenario split, authored separately from dev cases

## Month 2: direction (not yet planned in detail) ⬜
Improve assessment, permitted memory, retrieval, adaptive support, and coordination based
on observed failures. Harden account access. Run comparative evaluations. Package with
Docker; choose an AWS service after reviewing cost and operations. No cloud provisioning
or participant research without approval.
