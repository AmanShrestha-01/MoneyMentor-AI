# MoneyMentor

**Learn Money. Make smarter decisions.**

MoneyMentor is an academic research prototype: a bounded, student-controlled, agentic AI
platform for financial **education** and **decision support** for college students. It
supports the research project *Adaptive Agentic AI Financial Capability and Well-Being
Intervention for Underserved College Students*.

**Faculty supervisor:** Dr. Md Rahman, Professor and Associate Chair, Department of
Computer Science, Morgan State University.

> **Status: Month 1, Milestone 1 (2026-12-16).** The backend has an integer-cents budget
> calculator (`POST /tools/budget`), typed contracts for the graph state and seven agent
> roles, and a **deterministic LangGraph infrastructure demonstration**. It is not an
> autonomous agent, and **no AI model is connected**. The web app has a new glass
> interface, but it is still a scripted preview with fictional data. See
> [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md) and [docs/ROADMAP.md](docs/ROADMAP.md).

MoneyMentor is **not** a financial adviser. It never accesses bank accounts, moves money,
applies for financial products, or makes decisions for students. See
[docs/RESEARCH_BOUNDARIES.md](docs/RESEARCH_BOUNDARIES.md).

## What it looks like

![MoneyMentor home screen: an emerald balance card with a chart, a floating 3D budget card with coins, quick actions, a spending donut, and learning progress](docs/images/glass-home.png)

The web app reads like a student finance app: the month's balance sits on a deep-emerald
glass card with a chart that draws itself, spending shows as a donut, and a floating 3D
budget card is circled by spinning coins. Cards are frosted glass and tilt toward the
pointer. All motion and 3D is plain CSS (no 3D library), icons come from
[lucide](https://lucide.dev), and everything stops moving for anyone with reduced motion
turned on. Every amount shown is fictional.

| Screen | Route | What a student can do |
|---|---|---|
| Home | `/` | This month's budget, the next lesson, learning progress, goals, quick questions |
| Learn | `/learning` | Lesson path, a five-minute lesson, a quick check, a confidence rating |
| Ask Milo | `/chat` | A scripted walkthrough: consent, an exact calculation, options, "the choice is yours" |
| Decision Lab | `/decision-lab` | Cash-flow and loan calculators with sliders and visual breakdowns |
| Resources | `/resources` | Verified national resources; campus entries are marked placeholders |
| Roles | `/roles` | See the seven agent roles behind Milo and follow a question through them (`/crew` redirects here) |
| Profile & Privacy | `/privacy` | Consent switches, goals, export and delete (prototype only) |
| Research | `/project`, `/how-it-works` | Progress report and a step-by-step system walkthrough |

### The seven roles behind Milo

Students talk to **Milo** only. Behind Milo, seven roles each do one job. The screen uses
the same functional names as the code ([D-029](docs/DECISIONS.md)), and a test keeps them
in step with the backend contracts.

| Role | Backend value | Job | Today |
|---|---|---|---|
| Orchestrator | `orchestrator` | Routes each question to one specialist; enforces limits | Deterministic demo |
| Decision Support | `decision_support` | Compares options; asks the budget tool to calculate in cents | Deterministic demo |
| Safety | `safety_escalation` | Checks every answer with rules in code; points to human help | Deterministic demo |
| Learning Planner | `learning_planning` | Picks short lessons from the approved library | Contract only |
| Learner Profile | `learner_profile` | Proposes profile updates the student approves | Contract only |
| Behavioral Support | `behavioral_support` | Optional nudges, with "no nudge" always allowed | Contract only |
| Resource Guide | `resource_navigation` | Finds help from a verified directory | Contract only |

"Deterministic demo" means fixed rules in a LangGraph demo path, with no language model.
None of the roles can move money, apply for anything, or decide for a student.

![The Roles screen: the Orchestrator, a "follow a question" route control, and the specialist roles](docs/images/glass-roles.png)

## Tech stack

**In use**

| Layer | Technology |
|---|---|
| Frontend | Next.js 16.5 (App Router, Cache Components), React 19.3, TypeScript 5.9, Tailwind CSS 4.3; Inter and Caveat via `next/font`; glass and 3D effects in plain CSS (D-024); lucide-react icons (D-026) |
| Backend | Python 3.12, FastAPI 0.162, Pydantic 2.14, Uvicorn 0.54 |
| Orchestration | LangGraph 1.3 (deterministic demo graph; no model yet) |
| Database | PostgreSQL 18, SQLAlchemy 2.1, Alembic 1.20, psycopg 3.3 |
| Testing & quality | pytest 9.2, Ruff 0.17, ESLint 9, Node's built-in test runner (`node:test`); scenario runner (`make eval`) |
| Python packaging | uv 0.13: `services/api/uv.lock`, one lockfile for macOS, Linux, and Windows (D-027) |
| Local infrastructure | Docker Compose (optional), Make |

**Planned** (not yet installed — see [docs/ROADMAP.md](docs/ROADMAP.md))

| Technology | Purpose | When |
|---|---|---|
| Claude via the Anthropic API (Sonnet 5.5 at first, D-028) behind a small adapter | Reasoning, extraction, explanations | Month 1, Week 2 |
| pgvector + one documented embedding model | Retrieval over reviewed content | Week 3 |
| Supabase (candidate) | Managed PostgreSQL hosting | Month 2 |
| Langfuse; Ragas (selected metrics) | Trace inspection; RAG metrics | When the integrations exist |
| Docker + an AWS service (to be chosen) | Packaging and deployment | Month 2 |

## Repository layout

```
apps/web/          Next.js 16 frontend (App Router, TypeScript, Tailwind CSS 4, glass UI)
services/api/      FastAPI backend (Python 3.12, SQLAlchemy 2.1, Alembic, psycopg 3)
  app/tools/       Pure calculators (stdlib only)
  app/agents/      Role contracts, tool gateway, deterministic LangGraph demo
  app/evals/       Scenario runner
infra/             Local PostgreSQL (Docker Compose, or SQL for a native install)
workflows/n8n/     Unused; n8n was dropped in favor of LangGraph (D-017)
prompts/           Versioned agent prompts (Week 2+, empty)
evals/             Versioned fictional scenario datasets
tests/             Cross-service / end-to-end tests (later, empty)
docs/              Architecture, roadmap, decisions, research boundaries, learning notes
```

## Prerequisites

| Tool | Version used | Notes |
|---|---|---|
| Python | 3.12 | macOS system Python 3.9 is too old. `brew install python@3.12`, or let uv fetch it |
| uv | 0.13+ | Installs the locked Python packages. `brew install uv`, or the official installer: `curl -LsSf https://astral.sh/uv/install.sh \| sh` ([docs](https://docs.astral.sh/uv/getting-started/installation/)) |
| Node.js | 22+ (tested on 26) | npm included |
| PostgreSQL | 18 | Docker **or** a native install (see below) |

## Quick start

### 1. Install dependencies

```bash
make setup
```

This runs `uv sync --frozen`, which creates `services/api/.venv` and installs exactly the
versions in `uv.lock` (it fails rather than re-resolving if the lock is out of date). It also
installs the npm packages and copies
`.env.example` files to `services/api/.env` and `apps/web/.env.local` if they don't exist.

### 2. Start PostgreSQL — pick one

**Option A — Docker** (database on host port 5433, matches the default `.env`):

```bash
make db-up
```

**Option B — existing native PostgreSQL on port 5432**: create a dedicated role and
database (prompts for your Postgres superuser password), then point the API at it:

```bash
psql -h localhost -p 5432 -U postgres -f infra/postgres/create_dev_db.sql
# in services/api/.env:
# DATABASE_URL=postgresql+psycopg://moneymentor:moneymentor_dev@localhost:5432/moneymentor
```

### 3. Apply migrations

```bash
make migrate
```

(There are no tables yet; this creates Alembic's version-tracking table.)

### 4. Run the app — two terminals

```bash
make api   # FastAPI at http://localhost:8000  (interactive docs: /docs)
make web   # Next.js at http://localhost:3000
```

Open http://localhost:3000. The footer shows live API and database status.

| URL | Purpose |
|---|---|
| http://localhost:8000/health | Liveness: is the API process up? |
| http://localhost:8000/health/ready | Readiness: can it reach the database? (503 if not) |
| http://localhost:8000/docs | OpenAPI docs (development only) |

Try the calculator (fictional values):

```bash
curl -s -X POST localhost:8000/tools/budget -H 'Content-Type: application/json' \
  -d '{"income_cents": 90000, "expense_cents": [82000, 12000]}'
# {"income_cents":90000,"total_expenses_cents":94000,"remaining_cents":-4000,"shortfall_cents":4000,"status":"shortfall",...}
```

## Checks

```bash
make check       # everything below
make api-check   # ruff lint + format check + pytest (includes the scenario dataset)
make eval        # scenario runner report (deterministic demo, no model calls)
make web-check   # eslint + tsc + unit tests (node:test) + production build
```

> **Security:** Next.js is on 16.5.2, which fixes every published Next.js advisory that
> affected the earlier 16.4.3 (D-030). On 2026-12-16 `npm audit` in `apps/web` reported 0,
> and no Next.js repository advisory listed 16.5.2. `npm audit` can lag behind new
> advisories, so also check https://github.com/vercel/next.js/security/advisories after
> dependency changes. This is a local research preview: it has no login and is not ready
> for shared deployment.

The database integration test is skipped unless `TEST_DATABASE_URL` is set:

```bash
cd services/api
TEST_DATABASE_URL=postgresql+psycopg://moneymentor:moneymentor_dev@localhost:5433/moneymentor \
  .venv/bin/pytest -m integration
```

## Documentation

- [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md) — goals vs. our choices vs. open vs. verified
- [docs/PROPOSAL_SUMMARY.md](docs/PROPOSAL_SUMMARY.md) — paraphrased summary of the research proposal (proposed, not conducted)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — system design, agent contracts; implemented vs. proposed
- [docs/ROADMAP.md](docs/ROADMAP.md) — phases and status
- [docs/DECISIONS.md](docs/DECISIONS.md) — decision log, assumptions, open questions
- [docs/RESEARCH_BOUNDARIES.md](docs/RESEARCH_BOUNDARIES.md) — what this prototype may and may not do
- [docs/LEARNING_NOTES.md](docs/LEARNING_NOTES.md) — engineering concepts explained as they are introduced
- [CLAUDE.md](CLAUDE.md) — rules for AI coding assistants working in this repo
