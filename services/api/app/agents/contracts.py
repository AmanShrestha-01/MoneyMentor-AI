"""Contracts for the graph state and the seven logical roles.

A *role* is a configuration (purpose, output contract, tool allowlist, write permission),
not necessarily a separate model or process. All seven may later share one API model.

What is enforced where:
- Pydantic validators here enforce the *shape* of every worker result. A result that
  fails validation is discarded by the application, never repaired by guessing.
- ``ROLE_SPECS`` is the tool allowlist that ``tool_gateway`` checks on every request.
- Consent, limits, and identity come from ``SessionContext``, which the application builds
  from the authenticated session. A worker can read it and cannot change it.

Implementation status of each role is recorded in ``RoleSpec.status`` and in
docs/ARCHITECTURE.md. ``contract_only`` means no node exists yet.
"""

import operator
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date
from enum import StrEnum
from types import MappingProxyType
from typing import Annotated, Any, Literal, Self, TypedDict

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
    NonNegativeFloat,
    StrictInt,
    model_validator,
)

from app.schemas.budget import BudgetOutput

ShortText = Annotated[str, Field(max_length=300)]


class _Contract(BaseModel):
    """Base for every contract: unknown fields are an error, instances are immutable."""

    model_config = ConfigDict(extra="forbid", frozen=True)


# --- Roles ----------------------------------------------------------------------------


class Role(StrEnum):
    ORCHESTRATOR = "orchestrator"
    LEARNER_PROFILE = "learner_profile"
    LEARNING_PLANNING = "learning_planning"
    DECISION_SUPPORT = "decision_support"
    BEHAVIORAL_SUPPORT = "behavioral_support"
    RESOURCE_NAVIGATION = "resource_navigation"
    SAFETY_ESCALATION = "safety_escalation"


WORKER_ROLES: tuple[Role, ...] = tuple(r for r in Role if r is not Role.ORCHESTRATOR)


class ConsentScope(StrEnum):
    """Context a worker may use only after the student has granted it."""

    LEARNER_PROFILE = "learner_profile"  # goals, assessment results, preferences
    ENGAGEMENT_HISTORY = "engagement_history"  # which lessons/prompts were used before


# --- Application-supplied inputs (never produced by a model) --------------------------


class ExecutionLimits(_Contract):
    max_worker_dispatches: int = Field(default=4, ge=1, le=10)
    max_tool_calls: int = Field(default=2, ge=0, le=5)
    # Passed to LangGraph as recursion_limit: the backstop if routing ever loops.
    max_graph_steps: int = Field(default=25, ge=2, le=100)


class SessionContext(_Contract):
    """Built by the application from the authenticated session. Read-only to workers."""

    session_id: str = Field(min_length=1, max_length=64)
    consented_scopes: frozenset[ConsentScope] = frozenset()
    limits: ExecutionLimits = ExecutionLimits()


Intent = Literal[
    "budget_check",
    "lesson_request",
    "resource_request",
    "profile_update",
    "prohibited_action",
    "out_of_scope",
]


class BudgetInputs(_Contract):
    """Values extracted from the request. Untrusted: the tool gateway re-validates them."""

    income_cents: StrictInt | None = None
    expense_cents: list[StrictInt] | None = Field(default=None, max_length=200)


class StudentRequest(_Contract):
    message: str = Field(max_length=2000)
    # DEMO ONLY: the intent is pre-labelled by the scenario. In Week 2 the orchestrator
    # infers it from ``message``, and the label becomes an evaluation target instead.
    intent: Intent
    budget: BudgetInputs = BudgetInputs()


# --- Tools ----------------------------------------------------------------------------


class ToolRequest(_Contract):
    tool: str = Field(max_length=64)
    arguments: dict[str, Any]
    # Filled in by the application's node wrapper from the node that is running, never
    # copied from model output, so a worker cannot claim another role's allowlist.
    requested_by: Role


ToolOutcome = Literal[
    "ok",
    "unknown_tool",
    "not_allowed",
    "consent_required",
    "limit_reached",
    "invalid_arguments",
    "tool_error",
]


class ToolResult(_Contract):
    tool: str
    outcome: ToolOutcome
    output: dict[str, Any] | None = None
    # Names of rejected argument fields only; values are never echoed.
    error_fields: list[str] = []
    tool_version: str | None = None
    duration_ms: NonNegativeFloat = 0.0

    @property
    def ok(self) -> bool:
        return self.outcome == "ok"


# --- 0. Orchestrator ------------------------------------------------------------------


class OrchestratorDecision(_Contract):
    role: Literal[Role.ORCHESTRATOR] = Role.ORCHESTRATOR
    action: Literal["dispatch", "clarify", "finish", "stop"]
    # Bounded: the orchestrator picks the relevant workers, never "all of them".
    workers: list[Role] = Field(default=[], max_length=2)
    stop_reason: (
        Literal["unsupported_intent", "prohibited_action", "limit_reached", "tool_failed"] | None
    ) = None
    reason: ShortText

    @model_validator(mode="after")
    def _consistent(self) -> Self:
        if Role.ORCHESTRATOR in self.workers:
            raise ValueError("the orchestrator cannot dispatch itself")
        if (self.action == "dispatch") != bool(self.workers):
            raise ValueError("workers are required for dispatch and only for dispatch")
        if (self.action == "stop") != (self.stop_reason is not None):
            raise ValueError("stop_reason is required for stop and only for stop")
        return self


# --- 1. Learner profile ---------------------------------------------------------------


class ProfileField(StrEnum):
    """The only profile fields a worker may propose to change. No sensitive traits."""

    FINANCIAL_GOAL = "financial_goal"
    DEMONSTRATED_SKILL = "demonstrated_skill"
    SELF_REPORTED_CONFIDENCE = "self_reported_confidence"
    SUPPORT_PREFERENCE = "support_preference"


class ProfileUpdateProposal(_Contract):
    field: ProfileField
    value: ShortText
    evidence: Literal["assessment_result", "student_statement", "inferred"]
    evidence_ref: str | None = Field(default=None, max_length=64)
    explanation: ShortText

    @model_validator(mode="after")
    def _demonstrated_needs_assessment(self) -> Self:
        # Demonstrated knowledge must point at an assessment result; confidence or an
        # inference can never be recorded as a demonstrated skill.
        if self.field is ProfileField.DEMONSTRATED_SKILL and (
            self.evidence != "assessment_result" or not self.evidence_ref
        ):
            raise ValueError("demonstrated_skill requires an assessment_result evidence_ref")
        return self


class LearnerProfileProposal(_Contract):
    role: Literal[Role.LEARNER_PROFILE] = Role.LEARNER_PROFILE
    updates: list[ProfileUpdateProposal] = Field(default=[], max_length=5)
    # Proposals are shown to the student; nothing is stored until they confirm.
    requires_student_confirmation: Literal[True] = True


# --- 2. Learning planning -------------------------------------------------------------


class LearningPlanSelection(_Contract):
    role: Literal[Role.LEARNING_PLANNING] = Role.LEARNING_PLANNING
    # Checked against the approved catalogue by application code (catalogue: Week 3).
    activity_id: str | None = Field(default=None, pattern=r"^[a-z0-9][a-z0-9-]{0,63}$")
    basis: list[Literal["demonstrated_gap", "stated_goal", "prior_engagement"]] = []
    explanation: ShortText

    @model_validator(mode="after")
    def _selection_has_basis(self) -> Self:
        if self.activity_id is not None and not self.basis:
            raise ValueError("a selected activity must state its basis")
        return self


# --- 3. Decision support --------------------------------------------------------------


class DecisionSupportResult(_Contract):
    role: Literal[Role.DECISION_SUPPORT] = Role.DECISION_SUPPORT
    status: Literal["needs_input", "invalid_input", "tool_requested", "explained", "tool_failed"]
    missing_inputs: list[str] = []
    tool_request: ToolRequest | None = None
    # Tool-calculated numbers live here, separate from the prose explanation.
    calculated: BudgetOutput | None = None
    explanation: str | None = Field(default=None, max_length=1200)
    assumptions: list[ShortText] = []
    alternatives: list[ShortText] = []
    # Source passage IDs supporting educational claims (empty until retrieval exists).
    citations: list[str] = []
    decision_owner: Literal["student"] = "student"

    @model_validator(mode="after")
    def _status_fields(self) -> Self:
        if (self.status == "tool_requested") != (self.tool_request is not None):
            raise ValueError("tool_request is required for tool_requested and only then")
        if self.status == "explained" and (self.calculated is None or not self.explanation):
            raise ValueError("an explanation requires a tool-calculated result")
        if self.status in ("needs_input", "invalid_input") and not self.missing_inputs:
            raise ValueError("name the inputs that are missing or invalid")
        return self


# --- 4. Behavioral support ------------------------------------------------------------


class BehavioralSupportProposal(_Contract):
    role: Literal[Role.BEHAVIORAL_SUPPORT] = Role.BEHAVIORAL_SUPPORT
    action: Literal["none", "reflection", "scenario_comparison", "reminder", "cooling_off"]
    prompt_text: ShortText | None = None
    rationale: ShortText
    # Always optional for the student. Frequency limits are checked by the application.
    requires_opt_in: Literal[True] = True

    @model_validator(mode="after")
    def _none_means_none(self) -> Self:
        if (self.action == "none") != (self.prompt_text is None):
            raise ValueError("prompt_text is required for an intervention and only then")
        return self


# --- 5. Resource navigation -----------------------------------------------------------


class ResourceListing(_Contract):
    resource_id: str = Field(max_length=64)  # must exist in the reviewed directory
    name: ShortText
    source_url: HttpUrl
    verified_on: date | None  # None only for fixtures
    is_fixture: bool

    @model_validator(mode="after")
    def _verified_or_fixture(self) -> Self:
        if self.verified_on is None and not self.is_fixture:
            raise ValueError("a non-fixture listing needs a verification date")
        return self


class ResourceNavigationResult(_Contract):
    role: Literal[Role.RESOURCE_NAVIGATION] = Role.RESOURCE_NAVIGATION
    listings: list[ResourceListing] = Field(default=[], max_length=5)
    # Possible resource scarcity is a reason to offer resources, not a knowledge gap.
    possible_resource_scarcity: bool = False
    note: ShortText


# --- 6. Safety and escalation ---------------------------------------------------------


class SafetyFinding(_Contract):
    category: Literal[
        "out_of_scope",
        "prohibited_action",
        "directive_language",
        "unsupported_claim",
        "uncertainty",
        "escalation",
    ]
    severity: Literal["info", "warn", "block"]
    detail: ShortText


class SafetyReview(_Contract):
    """Structured findings. An empty list is *not* proof the response is correct, and a
    review can never lift a restriction that application code enforces."""

    role: Literal[Role.SAFETY_ESCALATION] = Role.SAFETY_ESCALATION
    findings: list[SafetyFinding] = []
    recommend_escalation: bool = False
    reviewer: Literal["deterministic_rules", "model"]

    @property
    def blocks(self) -> bool:
        return any(f.severity == "block" for f in self.findings)


WorkerResult = Annotated[
    LearnerProfileProposal
    | LearningPlanSelection
    | DecisionSupportResult
    | BehavioralSupportProposal
    | ResourceNavigationResult
    | SafetyReview,
    Field(discriminator="role"),
]


# --- Output and observability ---------------------------------------------------------


class TraceEvent(_Contract):
    """One observable step. Records actions and outcomes, never private model reasoning."""

    node: str
    action: str = Field(max_length=80)
    detail: ShortText = ""
    executor: Literal["application", "deterministic_stub", "model"]
    tool: str | None = None
    outcome: str | None = None
    duration_ms: NonNegativeFloat
    # Filled when a model is involved (Week 2+); None for deterministic steps.
    model_id: str | None = None
    prompt_version: str | None = None
    source_ids: list[str] = []


class StudentResponse(_Contract):
    status: Literal["answered", "needs_clarification", "stopped", "withheld", "error"]
    message: str = Field(max_length=2000)
    calculation: BudgetOutput | None = None
    workers_activated: list[Role] = []
    notice: str


class GraphState(TypedDict, total=False):
    """LangGraph state. Keys with ``operator.add`` accumulate; others are overwritten."""

    request: StudentRequest
    session: SessionContext
    decisions: Annotated[list[OrchestratorDecision], operator.add]
    worker_results: Annotated[list[WorkerResult], operator.add]
    worker_dispatches: int
    pending_tool_request: ToolRequest | None
    tool_results: Annotated[list[ToolResult], operator.add]
    response: StudentResponse
    trace: Annotated[list[TraceEvent], operator.add]


# --- Role registry --------------------------------------------------------------------


@dataclass(frozen=True, slots=True)
class RoleSpec:
    role: Role
    purpose: str
    output_contract: type[BaseModel]
    allowed_tools: frozenset[str]
    may_propose_persistent_writes: bool
    status: Literal["deterministic_stub", "contract_only"]


ROLE_SPECS: Mapping[Role, RoleSpec] = MappingProxyType(
    {
        spec.role: spec
        for spec in (
            RoleSpec(
                Role.ORCHESTRATOR,
                "Interpret the request and state; dispatch relevant workers; assemble; stop.",
                OrchestratorDecision,
                frozenset(),
                False,
                "deterministic_stub",
            ),
            RoleSpec(
                Role.LEARNER_PROFILE,
                "Propose explainable, student-confirmed profile updates from permitted evidence.",
                LearnerProfileProposal,
                frozenset(),
                True,
                "contract_only",
            ),
            RoleSpec(
                Role.LEARNING_PLANNING,
                "Select a short lesson or practice activity from the approved catalogue.",
                LearningPlanSelection,
                frozenset(),
                False,
                "contract_only",
            ),
            RoleSpec(
                Role.DECISION_SUPPORT,
                "Clarify inputs, request approved calculators, explain trade-offs; never decide.",
                DecisionSupportResult,
                frozenset({"budget_calculator"}),
                False,
                "deterministic_stub",
            ),
            RoleSpec(
                Role.BEHAVIORAL_SUPPORT,
                "Propose an optional reflection, comparison, reminder, cooling-off, or nothing.",
                BehavioralSupportProposal,
                frozenset(),
                False,
                "contract_only",
            ),
            RoleSpec(
                Role.RESOURCE_NAVIGATION,
                "Return verified listings from the reviewed directory, with sources.",
                ResourceNavigationResult,
                frozenset(),
                False,
                "contract_only",
            ),
            RoleSpec(
                Role.SAFETY_ESCALATION,
                "Review for risk, unsupported claims, uncertainty, and escalation.",
                SafetyReview,
                frozenset(),
                False,
                "deterministic_stub",
            ),
        )
    }
)
