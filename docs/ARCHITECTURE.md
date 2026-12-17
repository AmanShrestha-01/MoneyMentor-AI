# Architecture

Status labels used throughout:
**Implemented** (exists and verified by tests) ·
**Deterministic stub** (runs, but fixed rules stand in for a model) ·
**Contract only** (typed contract exists, no node) ·
**Proposed** (design intent, not built).

The direction here is our engineering choice, not a requirement of the proposal
(`PROJECT_BRIEF.md` §2). Record changes in `DECISIONS.md`.

---

## 1. What exists now

```mermaid
flowchart LR
  subgraph web["apps/web (Next.js) - UI preview, fictional data"]
    UI["Student screens + /project + /how-it-works<br/>(scripted, no AI)"]
  end
  subgraph api["services/api (FastAPI)"]
    H["GET /health, /health/ready"]
    T["POST /tools/budget"]
    S["schemas/budget.py<br/>BudgetInput (StrictInt)"]
    B["tools/budget.py<br/>calculate_budget (stdlib only)"]
    CF["tools/cash_flow.py<br/>(Decimal, no endpoint)"]
    subgraph agents["agents/ - INFRASTRUCTURE DEMO, no model"]
      O["orchestrator<br/>(stub)"] --> DS["decision_support<br/>(stub)"]
      DS --> G["tool_gateway<br/>(application code)"]
      G --> DS
      DS --> O
      O --> SR["safety_escalation<br/>(stub)"]
      SR --> O
      O --> F["finalize"]
    end
    R["evals/runner.py"]
  end
  DB[("PostgreSQL<br/>connection only, no tables")]
  DATA[["evals/scenarios/budget_v1.json<br/>12 dev cases"]]

  UI -. "health status only" .-> H
  H --> DB
  T --> S --> B
  G --> S
  R --> DATA
  R --> O
```

The web UI does not call the calculator or the graph yet. No model, retrieval, auth,
or persisted application data exists.

---

## 2. Responsibility split

| Component | Decides | Must never |
|---|---|---|
| **Orchestrator** (LangGraph node) | Which worker, if any, is relevant; when to clarify, finish, or stop | Dispatch every worker by default; exceed application limits |
| **Workers** (LangGraph nodes) | Structured proposals in their own contract | Execute tools, write data, call other workers, or set their own identity |
| **Tool gateway** (`agents/tool_gateway.py`) | Whether a proposed tool call runs | Trust a role name, argument, or user ID that came from a model |
| **FastAPI** | Who the user is; consent; what is persisted | Take identity from the request body or the model |
| **Tool functions** (`app/tools/`) | Exact arithmetic | Import FastAPI, the DB, or a model client |

Workers propose; application code validates and executes. Prompts may restate rules,
but code enforces them (D-013).

---

## 3. Graph state and role contracts

All contracts are in `services/api/app/agents/contracts.py`. Every contract forbids
unknown fields and is immutable; an invalid worker result is rejected, never repaired.

### Graph state (`GraphState`)

| Key | Written by | Reducer | Purpose |
|---|---|---|---|
| `request` | caller | overwrite | `StudentRequest` (message, intent*, extracted budget inputs) |
| `session` | application | overwrite | `SessionContext`: consent scopes and `ExecutionLimits`. Read-only to workers |
| `decisions` | orchestrator | append | `OrchestratorDecision` per visit |
| `worker_results` | workers | append | Discriminated union of the six worker contracts |
| `worker_dispatches` | orchestrator | overwrite | Counter checked against `max_worker_dispatches` |
| `pending_tool_request` | decision support | overwrite | At most one `ToolRequest` awaiting the gateway |
| `tool_results` | tool gateway | append | `ToolResult` with outcome, output, rejected field names |
| `response` | finalize | overwrite | `StudentResponse` with status, message, calculation, workers activated |
| `trace` | every node | append | `TraceEvent`: node, action, executor, tool, outcome, duration, model/prompt IDs |

\* `intent` is pre-labelled in Milestone 1. From Week 2 the orchestrator infers it.

### The seven roles

| # | Role | Output contract | Contract-level guarantees | Tools | Status |
|---|---|---|---|---|---|
| 0 | Orchestrator | `OrchestratorDecision` | dispatch/clarify/finish/stop; ≤2 workers; cannot dispatch itself; stop needs a reason | — | Deterministic stub |
| 1 | Learner profile | `LearnerProfileProposal` | Only listed `ProfileField`s; `demonstrated_skill` needs an assessment `evidence_ref`; always needs student confirmation | — | Contract only |
| 2 | Learning planning | `LearningPlanSelection` | Activity ID pattern; selection must state its basis | — | Contract only |
| 3 | Decision support | `DecisionSupportResult` | Tool numbers kept separate from prose; "explained" requires a calculated result; missing inputs named; `decision_owner` is always `student` | `budget_calculator` | Deterministic stub |
| 4 | Behavioral support | `BehavioralSupportProposal` | `none` is valid; always opt-in | — | Contract only |
| 5 | Resource navigation | `ResourceNavigationResult` | ≤5 listings with source URL; non-fixture listings need a verification date | — | Contract only |
| 6 | Safety & escalation | `SafetyReview` | Structured findings; a pass is not proof of correctness; cannot lift application restrictions | — | Deterministic stub |

`ROLE_SPECS` records each role's allowlist, write permission (only learner profile may
*propose* persistent writes), and status. Tests assert that the registry is accurate.

---

## 4. Application-enforced controls

| Control | Where | Status |
|---|---|---|
| Tool allowlist per role | `tool_gateway.execute_tool_request` + `ROLE_SPECS` | Implemented |
| Consent scope per tool | `ToolSpec.required_consent` vs. `SessionContext` | Implemented (no consent-scoped tool exists yet) |
| Argument validation | Same `BudgetInput` model as the API | Implemented |
| Tool-call budget | `ExecutionLimits.max_tool_calls`, every attempt counts | Implemented |
| Worker-dispatch budget | Checked in the orchestrator node after it decides | Implemented |
| Graph step limit | LangGraph `recursion_limit` → `GraphRecursionError` → error response | Implemented |
| Errors without values | Gateway returns field names only; exception text is dropped | Implemented |
| Workers cannot route to workers | Graph structure; asserted by test | Implemented |
| Authentication and ownership | FastAPI dependency | Proposed (D-021) |
| Persistent-write restrictions | Service layer | Proposed |
| Intervention-frequency limits | Service layer | Proposed |
| Timeouts and bounded retries | Tool gateway / model adapter | Proposed (needed with network calls) |
| Pause/resume (`interrupt` + checkpointer) | LangGraph | Proposed (Week 2) |

---

## 5. Tools and API

| Endpoint | Status |
|---|---|
| `GET /health`, `GET /health/ready` | Implemented |
| `POST /tools/budget` | Implemented. Stateless and unauthenticated until auth exists (D-021) |
| `POST /chat/messages`, `/profile`, `/consents`, `/resources`, `/learning/*` | Proposed |

`calculate_budget(income_cents, expense_cents)`: plain `int` cents only (no float, bool,
Decimal, or str), 0 to 100,000,000 per amount, at most 50 expenses. Returns income, total
expenses, signed remaining, shortfall, and `surplus`/`exact`/`shortfall` (D-018).

`calculate_cash_flow` (Decimal dollars, from the previous session) has no endpoint;
whether it merges into the budget calculator is open (D-018).

---

## 6. Proposed: models, retrieval, data

**Models.** One small adapter interface (`generate_structured(contract, messages) →
validated contract + usage`), so provider code stays in one module. Provider: the
Anthropic API, called directly; model: Claude Sonnet 5.5 for all seven roles at first,
set by `MODEL_ID` (D-028). Verify tool calling and structured output before use. Automated tests use a fake adapter, and real-model runs are a separate, labelled
mode (D-020).

**Retrieval (Week 3).** Small reviewed budgeting and cash-flow collection → passages with
source URL, title, retrieval date, and section → one documented embedding model →
pgvector. The retrieval tool returns passages with source IDs as *data* and reports
insufficient evidence explicitly. Generated claims cite passage IDs. Citation presence is
not treated as proof of support.

**Data.** PostgreSQL with UUID keys and explicit foreign keys. Three separate areas:
application records (users, consent events, messages, agent runs, tool-call audit),
learner progress (profile, assessment results, lesson progress), and retrieved documents
(sources, passages, embeddings). Consent records are append-only. Agent runs store
metrics and IDs, not raw prompts by default. Every user-owned query filters by the
session user; Postgres Row-Level Security is a candidate second layer.

---

## 7. Evaluation and observability

Engineering evaluations measure system behavior, never student outcomes.

| Area | Status |
|---|---|
| Calculator correctness | **Implemented** (pytest, 40 unit + 19 API tests) |
| Worker contract validity | **Implemented** (contract tests) |
| Routing / inappropriate activation (deterministic) | **Implemented** (12 dev scenarios check exact worker lists) |
| Missing-input clarification (deterministic) | **Implemented** |
| Tool failure and stopping (deterministic) | **Implemented** |
| Structured traces (deterministic fields) | **Implemented** (no model, token, or cost data yet) |
| Orchestrator routing with a real model | Pending: no model connected |
| Retrieval relevance; explanation support by evidence | Pending: no retrieval |
| Consent and data access with stored data | Pending: no stored data or auth |
| Resource referral and no-intervention choices | Pending: roles are contract only |
| End-to-end completion, latency, tokens, cost (model) | Pending |
| Held-out evaluation split | Pending: must be written separately from dev cases |
| Single-agent baseline | Pending: same tools and content, for comparison |
| Langfuse traces; Ragas metrics | Pending: introduced with the model and RAG integrations |

**Pending items are not passing tests.** They have no implementation yet.

---

## 8. Research-condition isolation (proposed)

Conditions are assigned server-side and never chosen by the client. Feature access is
checked server-side per condition, and logs carry the condition ID. Nothing is built until
the research team approves procedures (`RESEARCH_BOUNDARIES.md`).

---

## 9. Frontend

**Implemented (2026-12-16, branch `feat/glass-ui`): glass UI, still a scripted preview.**
Seven student screens (Home, Learn, Ask Milo, Decision Lab, Resources, Roles, Profile &
Privacy) plus `/project` and `/how-it-works`. All data is fictional and no AI model is
called. The chat walkthrough still uses the TypeScript cash-flow preview calculator, not
`POST /tools/budget`.

- **Design system** (`apps/web/src/app/globals.css`): shadcn-style tokens (green primary
  `#15803d` for AA contrast with white text; brighter green only for decoration), glass
  surfaces (`backdrop-filter`), glossy CSS orbs, a fixed floating dock for navigation.
- **3D and motion are CSS only.** `<Tilt>` and `<OrbHero>` turn the pointer position into
  CSS custom properties, and the stylesheet applies `perspective` transforms, a glare, and
  parallax. Nothing re-renders on pointer move. `prefers-reduced-motion` turns all motion
  off. No animation or 3D library (D-024); icons from `lucide-react` (D-026).
- **Finance-first home:** the balance sits on a deep-emerald surface with a self-drawing
  balance chart; spending by category shows as a donut. Both are built from fictional
  fixtures by pure helpers in `lib/finance-visuals.ts` (tested: categories add up to the
  month, and the curve ends exactly at income minus spending).
- **Roles screen** (`/roles`, data in `apps/web/src/lib/roles.ts`): the seven roles with
  plain functional names (Orchestrator, Learner Profile, Learning Planner, Decision Support,
  Behavioral Support, Resource Guide, Safety). Students talk to Milo only (D-029). `/crew`
  redirects to `/roles` (308). `roles.test.ts` parses `contracts.py`, so a renamed role, a
  changed display name, or an untrue "runs in the demo graph" badge fails the frontend
  tests.

**Known conflicts:** `/how-it-works` still describes n8n, and `/project` still has the
proposal's "six agent functions" card. Both should be reconciled with §3 when the minimal
real interface is built (Week 4).
