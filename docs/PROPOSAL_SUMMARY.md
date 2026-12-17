# Proposal summary

A short, paraphrased summary of the research proposal that this prototype supports. It
exists so the engineering docs can point at what the proposal actually says. The full
proposal is not stored in this public repository; ask the research team for it.

- **Source reviewed:** *Adaptive Agentic AI Financial Capability and Well-Being
  Intervention for Underserved College Students*, an undated copy received 2026-12-16.
  The copy has no author line; project records name Dr. Md Rahman as the lead.
- **Status of everything below:** *proposed research*. None of the studies described
  here has been conducted, and nothing in this repository measures student outcomes.
- **Three kinds of statement are kept apart in this file:**
  - **Proposal:** what the document proposes. This is the default for anything unmarked.
  - **Engineering choice:** decisions made by the development team (`DECISIONS.md`).
  - **Built:** what exists in this repository today, with fictional data only.

## Purpose and central question

Financial education raises knowledge, but knowledge does not reliably turn into action
when decisions are urgent, stressful, or shaped by scarce resources. The proposal asks
whether a responsible, bounded agentic AI can help students turn knowledge into better
decision processes, more financial self-efficacy, less financial stress, and better
financial well-being. It plans to test that pathway, not assume it.

The intervention is explicitly **not** an autonomous financial adviser. It does not:
- access accounts or initiate transactions
- apply for financial products
- make investment or lending decisions
- replace financial-aid, legal, tax, mental-health, or financial-counseling professionals

## Co-design and usability (Aim 1)

The platform is to be co-designed through focus groups and interviews with students,
paying particular attention to historically underserved and economically vulnerable
students. These sessions are to settle:
- communication norms
- privacy choices
- stigma-reduction features
- acceptable intervention timing
- referral pathways
- how perceived usefulness and trust are measured

The prototype is then usability-tested.

**Built:** a clickable preview with fictional data, made for discussion. No co-design
sessions or usability tests have taken place.

## Six bounded support functions

The proposal describes six functions as agents. The repository implements each one as a
role contract (D-017). **Engineering choice:** a seventh role, the Orchestrator, routes
between the six; the proposal does not list it.

| Proposal function | What the proposal asks of it | Role in this repo | Built today |
|---|---|---|---|
| Learner profile | An editable competency profile across budgeting, cash flow, banking, credit, debt, student loans, saving, insurance, taxes, scams, goals, and trade-offs | Learner Profile | Contract only |
| Learning planning | Short lessons, practice scenarios, and retrieval practice chosen from gaps, confidence, goals, and past engagement | Learning Planner | Contract only |
| Decision support | Voluntary help analyzing a contemplated choice (obligations, alternatives, uncertainty, trade-offs); never decides | Decision Support | Deterministic demo path with the budget tool |
| Behavioral support | The least intrusive useful action, such as a reflective question, goal reminder, future-self prompt, scenario comparison, or cooling-off option, or no intervention | Behavioral Support | Contract only |
| Resource navigation | Spots likely resource scarcity and offers vetted campus or community referrals | Resource Guide | Contract only |
| Safety and escalation | Flags out-of-scope, high-risk, or low-confidence interactions, states limits, and routes to verified information or human support | Safety | Deterministic rules in the demo path |

The proposal's worked example: a student asks whether a $200 purchase is affordable with
$500 available. The system:
1. asks permission to consider upcoming obligations and goals
2. runs an approved cash-flow calculator
3. shows alternative scenarios and explains opportunity cost
4. offers an optional cooling-off reminder

It never authorizes, blocks, or executes the purchase.

## Adaptive support, including no intervention

The design extends the just-in-time adaptive intervention (JITAI) framework. The type,
timing, and intensity of support adapt to each student's changing state and context. The
system evaluates whether its support helped and adjusts what it offers next. The
proposal's figure calls this layer an adaptive decision engine.

"No intervention" is a legitimate outcome. The stated contribution is a transparent policy
for deciding:
- whether to intervene
- which low-risk support to offer, and when
- when to offer nothing
- when to refer the student to a person or resource

Micro-randomized trials are named as a way to estimate the short-term effect of each kind
of support.

**Built:** none of this adaptive layer exists yet. The demo graph uses fixed rules (D-020).

## Resource scarcity versus knowledge gaps

Financial strain is not treated as a decision-making failure. For a student whose income
goes entirely to housing, food, transportation, tuition, and family, a referral or
emergency aid may fit better than another budgeting lesson. The system must tell these
situations apart, and Aim 4 evaluates whether it does.

## Consent, privacy, restricted tools, and escalation

The proposal lists these responsible-AI commitments:
- **Data and consent:** data minimization; granular consent; permission before sensitive
  context is used.
- **Student control:** students can inspect, correct, export, and delete their profile data.
- **Limits:** limits stated explicitly.
- **Sources and tools:** vetted, versioned educational sources; restricted tools such as
  calculators and vetted resource directories.
- **Logs:** secure logs.
- **Testing:** accuracy and red-team testing, plus subgroup fairness audits.
- **Escalation:** limits on how often the system intervenes; escalation to qualified people.

It aligns with the NIST AI Risk Management Framework (AI RMF 1.0) and the NIST Generative
AI Profile (NIST AI 600-1). It also notes that consumer financial-protection obligations
still apply when AI is used.

**Built:** the boundaries in `RESEARCH_BOUNDARIES.md`, plus a tool gateway that enforces:
- role allowlists
- consent scopes
- call budgets
- argument validation (D-019)

The safety rules are deterministic code. Authentication, data retention, and red-team
testing do not exist yet.

## Proposed study conditions (Aim 3)

Students would be randomized for one academic semester to one of:
1. conventional digital financial education
2. AI-personalized education without proactive decision support
3. agentic AI education plus opt-in just-in-time decision support and resource navigation

Within condition 3, a micro-randomized design *may* compare reflective questions, goal
prompts, scenario comparisons, cooling-off prompts, and no prompt at eligible decision
moments.

Aim 2 builds and tests the opt-in micro-interventions themselves, on real or simulated
choices about spending, borrowing, credit, student loans, saving, and emergency expenses.

**Engineering choice:** the three conditions must not leak features into one another; the
proposal does not specify how.

## Proposed outcomes and follow-up

**Measures:**
- knowledge
- applied decision quality
- financial self-efficacy
- budgeting and saving behaviors
- credit and debt knowledge
- financial stress
- financial well-being, using validated instruments such as the CFPB Financial
  Well-Being Scale

**Timing:** baseline, end of intervention, then three- and six-month follow-ups.

**Aim 4** then tests:
- mechanisms: whether decision quality and self-efficacy mediate effects on stress and
  well-being
- heterogeneity by baseline financial circumstances and appropriate equity variables
- safety and equity: errors, refusals, prompt burden, referral patterns, intervention
  quality, and outcomes across groups

**Built:** nothing here is measured by this repository. Engineering evals measure system
behavior only (CLAUDE.md rule 5).

## Open implementation questions

The proposal leaves these open, or the repository has not settled them yet.

1. **Pathway figure.** The text refers to a pathway figure that is missing from the copy
   reviewed. The exact pathway to be tested should be confirmed.
2. **Adaptive decision engine.** What counts as an eligible decision moment? Which signals
   adapt timing and intensity, and what are the frequency limits? Is micro-randomization
   in scope for the first study?
3. **Scarcity signals.** Which consented signals indicate likely resource scarcity? How is
   that distinction validated without stigmatizing students?
4. **Separating the conditions.** How does one codebase deliver three conditions without
   cross-contamination?
5. **Real versus simulated choices (Aim 2).** What context may a "real" choice use, given
   that the system never accesses accounts?
6. **Tools.** The proposal's figure lists a cash-flow calculator, a budget planner, and a
   goal tracker. Only budget and cash-flow calculators exist here (D-018).
7. **Instruments.** Which instruments will measure knowledge, decision quality,
   self-efficacy, and stress? Only the CFPB scale is named.
8. **Data governance.** Retention, de-identification, IRB procedures, and model-provider
   terms are still open (`DECISIONS.md` open questions; D-028).
9. **Consumer-protection review.** Which consumer financial-protection obligations apply
   needs review by qualified people.
10. **Interoperability.** The proposal suggests the system could run alongside an
    institution's existing financial-wellness platform. This is out of scope for now.
