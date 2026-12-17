# Project brief

*Revised 2026-12-16 for the seven-role LangGraph direction. Keep this page short; detail
lives in `ARCHITECTURE.md`, `ROADMAP.md`, and `DECISIONS.md`.*

MoneyMentor is a research prototype that helps college students understand financial
concepts and apply them to everyday situations. **Milo** is the student-facing assistant.
It is not a financial adviser: it never accesses bank accounts, initiates transactions,
applies for financial products, or decides for students (`RESEARCH_BOUNDARIES.md`).

## 1. Faculty-stated goals

Source: the research proposal *Adaptive Agentic AI Financial Capability and Well-Being
Intervention for Underserved College Students* (lead: Dr. Md Rahman, Morgan State
University, per project records). Checked against the proposal on 2026-12-16; a
paraphrased summary with open questions is in [`PROPOSAL_SUMMARY.md`](PROPOSAL_SUMMARY.md).
Everything in this section is *proposed research*, not completed work.

- A bounded educational and behavioral-support intervention for students' financial
  capability and well-being, not an autonomous adviser: no account access, transactions,
  product applications, or investment or lending decisions.
- Co-design with students (focus groups and interviews, with attention to underserved and
  economically vulnerable students), then usability testing of the prototype.
- Six bounded support functions: learner profile, learning planning, decision support,
  behavioral support, resource navigation, safety and escalation.
- Adaptive support in the just-in-time adaptive intervention (JITAI) tradition, where "no
  intervention" is a valid outcome, and telling resource scarcity apart from knowledge
  gaps (referral may fit better than a lesson).
- Student control: permission before sensitive context is used; students can inspect,
  correct, export, and delete their profile data; restricted tools, vetted sources,
  intervention-frequency limits, and human escalation.
- Three study conditions over one semester (conventional digital education;
  AI-personalized education without proactive decision support; agentic education with
  opt-in decision support and resource navigation), with outcomes at baseline,
  post-intervention, and three- and six-month follow-ups.
- Alignment with NIST AI RMF 1.0 and NIST AI 600-1, with attention to consumer
  financial-protection obligations.

## 2. Our selected implementation approach

These are engineering choices made by the development team. **They are not requirements
of the proposal or of Dr. Rahman.**

- Seven logical roles: an orchestrator plus six workers mirroring the six functions. They
  are role configurations with typed contracts and may share one API-hosted model. The
  orchestrator is our addition; the proposal describes six functions.
- One codebase must serve the three study conditions without features leaking between
  them (our requirement; the proposal does not say how).
- LangGraph for orchestration (orchestrator-and-workers, explicit state, bounded loops).
  No second orchestrator (n8n dropped, D-017).
- FastAPI as the single policy enforcement point; workers propose, application code
  validates and executes.
- PostgreSQL (Supabase as the hosting candidate), SQLAlchemy/Alembic, and pgvector for
  retrieval, keeping application records, learner progress, and documents distinct.
- Claude through the Anthropic API directly (no OpenRouter), behind a small adapter.
  Claude Sonnet 5.5 serves all seven roles at first; narrow workers may move to Claude Haiku
  5.5 only after evals show quality holds (D-028). The model ID is configuration
  (`MODEL_ID`). This choice does not settle the university's data-retention requirements,
  which stay open.
- Evaluation from Milestone 1: versioned scenarios, structured traces, and a single-agent
  baseline for comparison.

## 3. Open decisions

Tracked in `DECISIONS.md`: university data-retention terms for model use; embedding model;
Supabase vs. local-only Postgres for Month 1; authentication mechanism; whether the Decimal `cash_flow` tool merges
into the integer-cents budget calculator; AWS service for Month 2; the frontend preview's
outdated n8n references.

## 4. Implemented and verified (as of 2026-12-16)

Milestone 1 (local, fictional data only):
- Integer-cents budget calculator with tests (`services/api/app/tools/budget.py`).
- `POST /tools/budget` endpoint with strict validation.
- Contracts for the graph state and all seven roles, and a tool gateway that enforces
  allowlists, consent scopes, call limits, and argument validation.
- **Infrastructure demonstration:** a deterministic LangGraph path (orchestrator →
  decision support → tool gateway → safety review → finalize). It uses no language model
  and is not an autonomous agent.
- A versioned development scenario dataset (12 cases) and a runner.

Nothing here measures student learning, behavior, or well-being.
