# Decisions, assumptions, and open questions

Lightweight decision log. Each entry: context → decision → alternatives → consequences.
Status: **Accepted**, **Provisional** (revisit soon), or **Open** (needs input).

---

## Requirements baseline

### Faculty-stated (from the research proposal)
*Checked against the proposal on 2026-12-16 (D-023); summary in `PROPOSAL_SUMMARY.md`.*
- Bounded educational/behavioral support system; not an autonomous financial adviser.
- Never: account access, transactions, product applications, lending/investment decisions,
  professional financial/legal/tax advice.
- Six functions: learner profile, learning planner, decision support, behavioral support,
  resource navigation, safety & escalation.
- Student control: consent before sensitive context; inspect/correct/export/delete data;
  "no intervention" is valid.
- Co-design with students and usability testing; tell resource scarcity apart from
  knowledge gaps.
- Three study conditions over one semester, with three- and six-month follow-ups.
- Alignment targets: NIST AI RMF 1.0 and NIST AI 600-1 (Generative AI Profile).

### Project rules (ours)
- Fictional data only during development; no assumed IRB or institutional approval.
- The three study conditions must be supportable without cross-contamination (our
  requirement; the proposal does not specify how).

### Selected implementation approach (ours, not the proposal's): see D-017 onward
- Next.js + TypeScript + Tailwind; FastAPI + Pydantic + SQLAlchemy + Alembic; PostgreSQL
  (+ pgvector, Supabase candidate); LangGraph; Claude via the Anthropic API behind an adapter
  (D-028); pytest.
- *Superseded 2026-12-16:* an earlier list recorded "Claude primary, Gemini optional; n8n;
  MCP; Playwright" as confirmed requirements. They were stack choices, not proposal
  requirements. n8n is dropped (D-017). MCP and Playwright are not planned for Month 1.

### Assumptions (please confirm or correct)
- A1. Repository root is this `MoneyMentor/` directory (not a nested `claricents-ai/`).
- ~~A2. Product name~~ — confirmed: MoneyMentor, assistant Milo (D-002).
- A3. Single institution, English-language UI initially.
- A4. Web-first, responsive; no native mobile app.
- A5. Students authenticate via institutional SSO eventually; mechanism unknown.
- A6. No hosting target chosen; nothing here assumes a specific cloud.

---

## D-001 Monorepo at repository root — Accepted
**Context:** Brief proposed `claricents-ai/` as the root; the working directory is
`MoneyMentor/`. **Decision:** Use the current directory as the monorepo root with
`apps/`, `services/`, `workflows/`, `prompts/`, `evals/`, `tests/`, `docs/`, `infra/`.
**Consequence:** One git repo, one CI pipeline, shared docs. No JS workspace tooling
(Turborepo/pnpm workspaces) yet — only one JS package exists.

## D-002 Product and assistant naming — Accepted
**Context:** The original brief mixed *MoneyMentor* and *ClariCents* and left the
assistant unnamed. **Decision (confirmed by project lead, 2026-10-28):** product is
**MoneyMentor**; the assistant is **Milo**. All naming lives in
`apps/web/src/lib/brand.ts`; "ClariCents" is not used anywhere.

## D-003 Python 3.12 + venv + pip — Accepted
**Context:** macOS system Python is 3.9 (too old for current typing syntax); Homebrew
3.12 is installed; `uv` is not. **Decision:** Python 3.12, standard `venv`, dependencies in
`pyproject.toml` with bounded version ranges. **Alternatives:** uv (faster, lockfile) —
reasonable future upgrade; Poetry — heavier. **Consequence:** No lockfile yet;
reproducibility relies on version ranges. Revisit when CI is added. *(Lockfile added: D-022.)*

## D-004 psycopg 3 driver — Accepted
Modern, maintained PostgreSQL driver supported by SQLAlchemy 2.x (`postgresql+psycopg://`).
Binary wheel for easy local install. Alternative psycopg2 is legacy; asyncpg would push us
to async SQLAlchemy, which isn't needed yet.

## D-005 Sync SQLAlchemy for now — Provisional
Sync sessions are simpler to learn, test, and debug. FastAPI runs sync endpoints in a
thread pool. Revisit if LLM-heavy endpoints need high concurrency (then: async engine, or
offload LLM calls to n8n/background jobs).

## D-006 Local PostgreSQL: Docker on 5433, or native — Accepted
Docker isn't installed on the primary dev machine, which already runs PostgreSQL 18 on
5432. Compose maps to 5433 to avoid a clash; `infra/postgres/create_dev_db.sql` supports
the native install. Both use a dedicated non-superuser role.

## D-007 Liveness vs. readiness health checks — Accepted
`/health` never touches dependencies (so a DB outage doesn't make the process look dead);
`/health/ready` checks the DB and returns 503 without error details.

## D-008 Keep Next.js Cache Components (framework default) — Accepted
New in Next.js 16 defaults. Uncached data must be in `<Suspense>`. Gives a fast static
shell with streamed dynamic parts. Consequence: contributors must read the bundled Next.js
docs; older tutorials may be wrong.

## D-009 Server-only API base URL — Accepted
`API_BASE_URL` (no `NEXT_PUBLIC_`) — the browser never learns the backend address from the
bundle; server components call the API. Client-side calls (e.g., chat streaming) will need
a deliberate design: likely a Next.js route handler as a backend-for-frontend.

## D-010 shadcn/ui deferred; tokens compatible — Provisional
No interactive components yet, so no dependency added. Tokens use shadcn names so
`npx shadcn init` later needs minimal re-theming. Adopt when forms/dialogs arrive (Phase
1.2 or 2).

## D-011 Frontend tests: lint + typecheck + build now — Provisional
Vitest + Testing Library and Playwright are deferred to milestone 1.2 to avoid four new
dev dependencies before there's logic to test.

## D-015 TypeScript calculators for the UI preview — Provisional
**Context:** The supervisor demo needs working calculators before the backend tools exist.
**Decision:** `apps/web/src/lib/calculators.ts` mirrors the planned Python tools (integer
cents, input validation) and is unit-tested with Node's built-in `node:test` (no new
dependency; needs `allowImportingTsExtensions`). **Consequence:** two implementations
until Sprint 2, when the Python tool becomes authoritative and the UI calls the API. Both
must keep the `500 − 350 − 200 = −50` reference test.

## D-016 Cash-flow tool contract: exact cents, strict inputs — Accepted
**Context:** The Python `calculate_cash_flow` becomes the authoritative calculation (D-015).
**Decision:** Pure standard-library function in `app/tools/cash_flow.py`. Inputs are
keyword-only and must be `Decimal` or `int`; arithmetic is done in integer cents. Rejected
with `InvalidAmountError(field, reason)`: floats, bools, strings, `None`, NaN/infinity,
negatives, more than two decimal places, and amounts above `MAX_AMOUNT` ($1,000,000, a
sanity ceiling for typos). Result is an immutable `CashFlowResult(remaining, status)` with
`remaining` always at two decimal places. Error messages name the field, never the value.
**Alternatives:** accept floats and convert (rejected: `0.1` is already inexact before
conversion); round sub-cent input (rejected: silently changes the student's number —
"ask, don't guess"); Pydantic models inside the tool (rejected: keeps the tool free of
framework dependencies; Pydantic belongs in the API adapter). **Consequences:** callers
must convert at their boundary — Pydantic parses JSON numbers to `Decimal` exactly. The
TypeScript preview is more lenient (rounds sub-cent input, no ceiling); the two agree on
all valid cent amounts, including the reference test.

## D-012 httpx2 for the test client — Accepted
Starlette 1.10 deprecates `httpx` for `TestClient` in favor of `httpx2` (pydantic org,
same author). Dev-only dependency.

## D-013 Deterministic safety in application code — Accepted
Scope/prohibited-action checks are code with tests, run before and after any LLM call.
Prompts may restate rules, but prompts are not the enforcement mechanism.

## D-014 n8n's role — Superseded by D-017
n8n is in the brief for orchestration. Concern: it adds a second runtime that must not
hold user data or bypass the API. Proposal: Phase 2 runs in-process (no LLM needed);
Phase 3 introduces n8n behind the API and compares it to in-process orchestration on
reliability, latency, and debuggability before committing.

## D-017 LangGraph as the only orchestrator; seven roles as configurations — Accepted
**Context:** The 2026-12-16 project direction selects an orchestrator-and-workers design
with seven logical roles. **Decision:** LangGraph 1.3 (`StateGraph`), running in-process
inside the FastAPI backend. Roles are contracts plus allowlists (`ROLE_SPECS`), not
separate services, and may share one model. The orchestrator dispatches at most two
workers per decision; workers return only to the orchestrator or the tool gateway. LangChain
components are used only where they serve a clear purpose (`langchain-core` is installed
transitively; we do not import it). **Alternatives:** n8n (a second runtime that would hold
state outside the policy enforcement point); a hand-written loop (simpler, but we would
rebuild checkpointing, interrupts, and graph inspection). **Consequences:** n8n is dropped.
Graph state uses a `TypedDict` with Pydantic values (the docs prefer TypedDict for speed;
values are validated at contract boundaries). "Seven agents" means seven contracts and
does not imply seven independently autonomous processes.

## D-018 Integer-cents budget calculator alongside `cash_flow` — Provisional
**Context:** The milestone specifies an integer-cents budget calculation (income minus a
list of expenses). The existing, uncommitted `calculate_cash_flow` takes Decimal dollars
with a fixed three-field shape. **Decision:** New `calculate_budget(income_cents,
expense_cents)` that accepts only plain `int` (float, bool, Decimal, and str are rejected,
and nothing is parsed or rounded), 0 to 100,000,000 per amount, at most 50 expenses. Same
error style as D-016 (field name, never the value). `cash_flow.py` is left untouched.
**Alternatives:** reshape `cash_flow` (rejected for now: it is uncommitted user work); accept
Decimal dollars (rejected: integer cents are simpler for models to produce and for JSON).
**Open:** merge `cash_flow` into the budget calculator, or delete it, once the UI moves
to the API.

## D-019 Workers propose; a tool gateway executes — Accepted
**Decision:** Only `agents/tool_gateway.py` runs tools. Checks happen in a fixed order:
known tool → role allowlist → consent scopes → call budget (every attempt counts) →
Pydantic validation (the same `BudgetInput` the API uses) → run. Failures become typed
outcomes with field names only. `ToolRequest.requested_by` is set by the node wrapper, not
taken from model output. **Consequence:** adding a tool means adding a `ToolSpec` and an
allowlist entry, each with a test.

## D-020 Deterministic stand-ins before models; no billable calls in tests — Accepted
**Decision:** Milestone 1's graph uses fixed rules for the orchestrator, decision support,
and safety review, and is labelled an infrastructure demonstration everywhere (code,
responses, docs). Scenario `intent` is pre-labelled until Week 2. Automated tests will use
a fake model adapter; real-model runs will be opt-in and reported separately.
**Consequence:** routing tests prove the plumbing and the limits, not model quality.

## D-021 `POST /tools/budget` is unauthenticated for now — Provisional
**Context:** No authentication exists yet. The endpoint is stateless, takes only
hypothetical numbers, and stores and logs nothing, so there is no identity to check or data
to protect. **Decision:** Ship it unauthenticated in development. Unknown fields (e.g.
`user_id`) are rejected. **Revisit:** it gets the auth dependency as soon as one exists,
like every non-health endpoint.

## D-022 Lockfile with `pip lock` (PEP 751) — Superseded by D-027
**Context:** D-003 left us without a lockfile; `uv` and `pip-tools` aren't installed, and
pip 26 has an experimental `pip lock`. **Decision:** `services/api/pylock.toml` locks the
*third-party* dependencies (runtime + dev) read from `pyproject.toml` (`make api-lock`).
Setup installs the lock, then the project with `--no-deps`. Locking the project directory
itself fails hash verification. **Limits:** experimental pip feature; the lock is valid for
Python 3.12 on the platform that generated it (macOS arm64). **Alternative:** `uv lock`
(cross-platform, faster, mature), which needs a new tool installed. Revisit when CI is added.
**Verified:** a fresh venv built from the lock passes the full test suite.
**Superseded (PR 1 review):** the lock held only macOS arm64 wheels, so installing it on
Linux (CI, Docker, AWS) failed. Replaced by `uv.lock` (D-027).

## D-023 Proposal reviewed; summary in `PROPOSAL_SUMMARY.md` — Resolved
**Was (open):** the proposal was not available during the 2026-12-16 re-baseline, so
`PROJECT_BRIEF.md` §1 carried goals over from earlier records, marked for re-verification.
**Resolved (PR 1 review):** the proposal was reviewed and summarized, paraphrased, in
`docs/PROPOSAL_SUMMARY.md`. The original document is not committed (public repository).
Reconciliation changed `PROJECT_BRIEF.md` §1: added co-design and usability work,
JITAI-style adaptive support, scarcity versus knowledge gaps, the one-semester study with
three- and six-month follow-ups, and consumer financial-protection obligations. It also
moved one earlier item to §2 as our own requirement, because the proposal does not state
it: that the study conditions must not contaminate each other. The earlier items on the six
functions, student data control, the three conditions, and NIST alignment were confirmed.
Questions the proposal leaves open are listed at the end of the summary.

## D-024 Glass UI with CSS-only 3D — Provisional
**Context:** the student asked for a glass interface with 3D, hover effects, and more
visuals, in a simple, student-friendly style (references: a glass portfolio site, Bloom,
Robinhood). **Decision:** rebuild the preview on the existing stack. Glass comes from
`backdrop-filter`, orbs from radial gradients, tilt and parallax from `perspective`
transforms driven by CSS custom properties set in pointer handlers. Fonts: Inter, plus
Caveat for the assistant's name only, via `next/font`. **Alternatives:** Three.js / React
Three Fiber (real 3D, but a large dependency and GPU cost for decoration), Framer Motion
(nicer springs, but another dependency). Either can be revisited if a feature needs it.
The second pass (same day) added a deep-emerald "money" surface, spinning CSS coins with a
stacked edge, a floating budget card, self-drawing SVG charts, and count-up numbers via an
animated `@property` integer, still without a 3D or animation library. Icons: D-026.
**Guardrails:** motion is decoration only and stops under `prefers-reduced-motion`; text
colors meet WCAG AA (the design's `#16a34a` button green fails with white text, so
buttons use `#15803d`); raw hex lives only in `globals.css` tokens.

## D-025 Crew names are display labels for the seven roles — Superseded by D-029
**Was:** the glass UI showed character-style nicknames, chosen by the student, as display
labels for the seven roles, with an open question about whether students should address
Milo or the orchestrator's nickname. **Superseded (PR 1 review):** the nicknames were
third-party character names, which do not belong in a public research repository. They
were removed from the UI, tests, and docs; earlier commits still contain them, and history
is not rewritten. See D-029.

## D-026 lucide-react for icons — Accepted
**Context:** the student asked for "real icons" in the second glass pass. Hand-drawn SVG
paths looked inconsistent next to the richer design. **Decision:** add `lucide-react`
(ISC license, tree-shaken per icon, no runtime config). All icons go through
`apps/web/src/components/icons.tsx`, which renames them and forces `aria-hidden`, so pages
never import the library directly and a future swap touches one file. **Alternatives:**
Heroicons (smaller set, fewer finance glyphs), Phosphor (larger, heavier), keeping our own
SVGs (inconsistent stroke and optical size).

## D-027 `uv lock` replaces `pip lock` — Accepted
**Context:** the PR 1 review found that `pylock.toml` (D-022) listed only macOS arm64
wheels, so `pip install -r pylock.toml` fails on Linux, where CI, Docker, and AWS run.
**Decision:** `services/api/uv.lock` is the only Python lockfile. uv resolves once for every
platform and Python version allowed by `requires-python`, recording markers for
platform-only packages (for example `colorama` and `tzdata` on Windows). `make api-setup`
runs `uv sync --frozen --extra dev --python 3.12` (install exactly the lock, never
re-resolve); `make api-lock` runs `uv lock`; `make api-check` starts with `uv lock --check`,
which fails if `pyproject.toml` and the lock disagree. The version ranges in
`pyproject.toml` are unchanged, and every package shared with the old lock kept the same
version (60 of 60). **Alternatives:** `pip lock` per platform (several files, still
experimental); `pip-tools` (one platform per compile, no project install). **Consequences:**
contributors need uv installed (README prerequisites). **Verified (2026-12-16):** a fresh
environment built with the cache disabled from the lock alone passed ruff and pytest (196
passed, 1 skipped) on macOS arm64. The locked set also installs, with hashes, for
`x86_64-manylinux_2_28` and `aarch64-manylinux_2_28` targets. **Not verified:** running the
tests on Linux. No container runtime or CI was available; first Linux CI run will close this.

## D-028 Anthropic API direct; Claude Sonnet 5.5 for all roles at first — Accepted
**Context:** D-020 deferred the provider and model; earlier notes listed OpenRouter as a
candidate. **Decision:** call Claude through the Anthropic API directly. Start with Claude
Sonnet 5.5 (`claude-sonnet-5-5`) for all seven roles. Move a narrow worker to Claude Haiku
5.5 only after evals show its quality holds there. The model is configuration
(`MODEL_ID`); the key is `ANTHROPIC_API_KEY`, read only from the environment. Both are
reserved in `services/api/.env.example` for the live-model milestone (Month 1, Week 2) and
are not read by the app yet. The SDK dependency is added with the adapter, not before.
Automated tests keep the fake adapter (D-020); real-model runs stay opt-in and reported
separately. **Alternatives:** OpenRouter (one key for many providers, but adds a second
company to the data path with its own retention terms); a cloud-hosted route such as
Amazon Bedrock (could be revisited with the Month 2 AWS work). **Limits:** going direct
removes one intermediary; it does not establish institutional approval. University
data-retention requirements remain open (open question 6, `RESEARCH_BOUNDARIES.md`).

## D-029 Students talk to Milo; roles use functional names — Accepted
**Decision:** Milo is the only assistant students address. The seven backend
responsibilities are shown with plain functional names: Orchestrator, Learner Profile,
Learning Planner, Decision Support, Behavioral Support, Resource Guide, Safety (backend
values unchanged). The screen is "Roles" at `/roles`; `/crew` redirects there permanently.
Home and the chat walkthrough link to it as "See the seven roles", and the chat trace is a
"Role trace". Each role's orb shows its icon rather than an initial, since two names start
with the same letter. `roles.test.ts` checks each display name against the backend `Role`
values. **Reason:** replaces D-025, whose third-party character names do not belong in a
public research repository; functional names also match what the code logs and tests.

## D-030 Next.js 16.5.2 security upgrade — Accepted
**Context:** `next@16.4.3` was affected by fifteen published Next.js advisories:
- **Seven (medium), fixed in 16.4.5:** GHSA-mfr8-8qww-v76h, GHSA-vc7v-qv4w-wrv8,
  GHSA-7qx7-33qx-rqx2, GHSA-f3mh-rxg3-f5g2, GHSA-pc58-hwjq-p385, GHSA-rhh4-g77r-r9qj,
  GHSA-vvgp-ww4w-46vf.
- **Eight (five high), published 2026-12-15 for every version up to 16.5.1, fixed in
  16.5.2:** GHSA-v7pf-f7p7-pj9g (cross-site scripting via link prefetch), GHSA-4f2j-f7g9-g3gf,
  GHSA-rq6j-fh97-5944, GHSA-88fg-wmqf-r2vf, GHSA-8887-pcm3-cj28, GHSA-7v27-pfr2-q832,
  GHSA-v3w4-h9c5-whmh, GHSA-ccxq-p9j9-rxm5.

`npm audit` also flagged lint tooling: `cross-spawn` (critical, Windows-only), `minimatch`,
and `semver`.

**Decision:** pin `next` and `eslint-config-next` together to **16.5.2**, the first release
that fixes all fifteen. Run `npm audit fix` without `--force` for the tooling, which keeps
patch and minor updates within existing ranges (`cross-spawn` 7.1.2, `semver` 7.8.6 and
6.3.2, `minimatch` 11.0.13, `typescript-eslint` 8.76.0).

The 16.5.2 lockfile also updates the Next.js family of packages, `sharp` 0.35.6 and
`@swc/helpers` 0.5.24. It adds `@next/safe-image-optimization` 0.0.5, a Next.js
dependency published by Vercel with memory-safe image decoders. Our config
(`cacheComponents`, `partialPrefetching`, `redirects`) needed no change.

**Correction:** the first version of this decision chose 16.4.6 and called 16.5.2 an
optional feature upgrade. That was wrong. The eight December advisories were published as
Next.js repository advisories but were not yet in the global GitHub Advisory Database that
`npm audit` reads, so `npm audit` reported 0 for an affected version.

**Rule:** before choosing a Next.js target, check the repository advisories
(`gh api /repos/vercel/next.js/security-advisories`) as well as `npm audit`.

**Alternatives:** 16.4.6 (still affected, rejected); `next upgrade --agent=security`
(automated; plain npm keeps every change visible).

**Verified (2026-12-16):**
- `npm ci` clean install, then `npm audit`: 0.
- No published repository advisory lists 16.5.2 as affected.
- `make check` exits 0 on the first run with no security warning.
- On the dev server and on `next start` (production build), every page returns 200, `/crew`
  returns 308, an unknown path returns 404, and there are no console errors.

**Not changed:** the app has no authentication and is not ready for shared deployment.

---

## Open questions for the research team
1. ~~Final product and assistant names~~ — resolved (D-002).
2. Authentication: which institutional SSO, and is IT engagement feasible this year?
3. Message retention window and de-identification standard for logs.
4. Who verifies and maintains `approved_resources` listings, and how often?
5. Which campus resources (financial aid, basic needs, counseling) can be listed, and
   with whose permission?
6. Do the Anthropic API's data-retention terms (D-028) meet the university's
   requirements, or is an institutional agreement needed? (Relevant before any
   non-fictional data, never in Month 1.)
