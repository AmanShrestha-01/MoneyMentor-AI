"""Contract tests for the seven roles and the tool gateway. No model is called."""

from typing import Any

import pytest
from pydantic import BaseModel, ValidationError

from app.agents.contracts import (
    ROLE_SPECS,
    WORKER_ROLES,
    BehavioralSupportProposal,
    ConsentScope,
    DecisionSupportResult,
    ExecutionLimits,
    LearningPlanSelection,
    OrchestratorDecision,
    ProfileField,
    ProfileUpdateProposal,
    ResourceListing,
    Role,
    SafetyFinding,
    SafetyReview,
    SessionContext,
    StudentRequest,
    ToolRequest,
)
from app.agents.tool_gateway import DEFAULT_TOOLS, ToolSpec, execute_tool_request

SESSION = SessionContext(session_id="test-fictional-session")
BUDGET_ARGS = {"income_cents": 90_000, "expense_cents": [82_000]}

# --- Role registry --------------------------------------------------------------------


def test_registry_has_exactly_seven_roles_with_their_own_contracts() -> None:
    assert set(ROLE_SPECS) == set(Role)
    assert len(ROLE_SPECS) == 7
    assert len({spec.output_contract for spec in ROLE_SPECS.values()}) == 7


def test_only_decision_support_may_use_a_tool_in_this_milestone() -> None:
    with_tools = {role for role, spec in ROLE_SPECS.items() if spec.allowed_tools}
    assert with_tools == {Role.DECISION_SUPPORT}
    assert ROLE_SPECS[Role.DECISION_SUPPORT].allowed_tools == {"budget_calculator"}


def test_every_allowlisted_tool_exists() -> None:
    for spec in ROLE_SPECS.values():
        assert spec.allowed_tools <= set(DEFAULT_TOOLS)


def test_only_the_learner_profile_role_may_propose_writes() -> None:
    writers = {r for r, s in ROLE_SPECS.items() if s.may_propose_persistent_writes}
    assert writers == {Role.LEARNER_PROFILE}


def test_implemented_status_is_reported_honestly() -> None:
    stubs = {r for r, s in ROLE_SPECS.items() if s.status == "deterministic_stub"}
    assert stubs == {Role.ORCHESTRATOR, Role.DECISION_SUPPORT, Role.SAFETY_ESCALATION}


def test_worker_roles_exclude_the_orchestrator() -> None:
    assert Role.ORCHESTRATOR not in WORKER_ROLES
    assert len(WORKER_ROLES) == 6


# --- Contract validation: invalid worker output is rejected, not repaired -------------

INVALID_OUTPUTS: list[Any] = [
    pytest.param(OrchestratorDecision, {"action": "dispatch", "reason": "x"}, id="dispatch-none"),
    pytest.param(
        OrchestratorDecision,
        {"action": "dispatch", "workers": ["orchestrator"], "reason": "x"},
        id="dispatch-self",
    ),
    pytest.param(
        OrchestratorDecision,
        {"action": "dispatch", "workers": list(WORKER_ROLES), "reason": "x"},
        id="dispatch-everyone",
    ),
    pytest.param(OrchestratorDecision, {"action": "stop", "reason": "x"}, id="stop-no-reason"),
    pytest.param(
        ProfileUpdateProposal,
        {
            "field": "demonstrated_skill",
            "value": "budgeting",
            "evidence": "inferred",
            "explanation": "seems confident",
        },
        id="inferred-as-demonstrated",
    ),
    pytest.param(
        ProfileUpdateProposal,
        {
            "field": "income_level",
            "value": "low",
            "evidence": "inferred",
            "explanation": "x",
        },
        id="unsupported-profile-field",
    ),
    pytest.param(
        LearningPlanSelection,
        {"activity_id": "budget-basics-1", "explanation": "x"},
        id="activity-without-basis",
    ),
    pytest.param(
        LearningPlanSelection,
        {"activity_id": "../../etc/passwd", "basis": ["stated_goal"], "explanation": "x"},
        id="activity-id-pattern",
    ),
    pytest.param(
        DecisionSupportResult,
        {"status": "explained", "explanation": "You have $80 left."},
        id="explained-without-calculation",
    ),
    pytest.param(DecisionSupportResult, {"status": "needs_input"}, id="needs-input-unnamed"),
    pytest.param(
        DecisionSupportResult,
        {"status": "explained", "decision_owner": "assistant"},
        id="assistant-decides",
    ),
    pytest.param(
        BehavioralSupportProposal,
        {"action": "none", "prompt_text": "Reflect?", "rationale": "x"},
        id="none-with-prompt",
    ),
    pytest.param(
        BehavioralSupportProposal,
        {"action": "reminder", "rationale": "x", "requires_opt_in": False},
        id="no-opt-in",
    ),
    pytest.param(
        ResourceListing,
        {
            "resource_id": "food-pantry",
            "name": "Campus pantry",
            "source_url": "https://example.edu/pantry",
            "verified_on": None,
            "is_fixture": False,
        },
        id="unverified-non-fixture",
    ),
    pytest.param(
        SafetyFinding,
        {"category": "vibes", "severity": "block", "detail": "x"},
        id="unknown-finding",
    ),
    pytest.param(SafetyReview, {"findings": [], "reviewer": "x", "extra": 1}, id="extra-field"),
]


@pytest.mark.parametrize(("model", "data"), INVALID_OUTPUTS)
def test_invalid_worker_output_is_rejected(model: type[BaseModel], data: dict[str, Any]) -> None:
    with pytest.raises(ValidationError):
        model.model_validate(data)


def test_demonstrated_skill_with_assessment_evidence_is_accepted() -> None:
    proposal = ProfileUpdateProposal(
        field=ProfileField.DEMONSTRATED_SKILL,
        value="computes a monthly surplus",
        evidence="assessment_result",
        evidence_ref="quiz-attempt-001",
        explanation="Answered 4 of 4 surplus questions correctly.",
    )
    assert proposal.evidence_ref == "quiz-attempt-001"


def test_no_intervention_is_a_valid_behavioral_choice() -> None:
    proposal = BehavioralSupportProposal(action="none", rationale="Student declined prompts.")
    assert proposal.prompt_text is None


def test_contracts_are_immutable() -> None:
    decision = OrchestratorDecision(action="finish", reason="done")
    with pytest.raises(ValidationError):
        decision.action = "dispatch"  # type: ignore[misc]


def test_request_rejects_float_amounts() -> None:
    with pytest.raises(ValidationError):
        StudentRequest.model_validate(
            {"message": "x", "intent": "budget_check", "budget": {"income_cents": 900.5}}
        )


def test_session_limits_are_bounded() -> None:
    with pytest.raises(ValidationError):
        ExecutionLimits(max_graph_steps=10_000)


# --- Tool gateway: application-enforced checks ----------------------------------------


def request_from(role: Role, tool: str = "budget_calculator", **args: Any) -> ToolRequest:
    return ToolRequest(tool=tool, arguments=args or BUDGET_ARGS, requested_by=role)


def test_gateway_runs_an_allowed_valid_request() -> None:
    result = execute_tool_request(
        request_from(Role.DECISION_SUPPORT), session=SESSION, calls_already_made=0
    )

    assert result.outcome == "ok"
    assert result.output is not None
    assert result.output["remaining_cents"] == 8_000
    assert result.tool_version == "1"


@pytest.mark.parametrize("role", [r for r in Role if r is not Role.DECISION_SUPPORT])
def test_gateway_refuses_roles_without_the_tool_on_their_allowlist(role: Role) -> None:
    result = execute_tool_request(request_from(role), session=SESSION, calls_already_made=0)

    assert result.outcome == "not_allowed"
    assert result.output is None


def test_gateway_refuses_unknown_tools() -> None:
    result = execute_tool_request(
        request_from(Role.DECISION_SUPPORT, tool="transfer_money"),
        session=SESSION,
        calls_already_made=0,
    )

    assert result.outcome == "unknown_tool"


def test_gateway_enforces_the_tool_call_limit() -> None:
    result = execute_tool_request(
        request_from(Role.DECISION_SUPPORT),
        session=SESSION,
        calls_already_made=SESSION.limits.max_tool_calls,
    )

    assert result.outcome == "limit_reached"


def test_gateway_validates_arguments_and_names_fields_without_values() -> None:
    result = execute_tool_request(
        request_from(Role.DECISION_SUPPORT, income_cents=-777_777, expense_cents=[1]),
        session=SESSION,
        calls_already_made=0,
    )

    assert result.outcome == "invalid_arguments"
    assert result.error_fields == ["income_cents"]
    assert "777" not in result.model_dump_json()


def test_gateway_rejects_injected_arguments() -> None:
    result = execute_tool_request(
        request_from(
            Role.DECISION_SUPPORT, income_cents=1, expense_cents=[], user_id="another-student"
        ),
        session=SESSION,
        calls_already_made=0,
    )

    assert result.outcome == "invalid_arguments"
    assert result.error_fields == ["user_id"]


def _consent_tools() -> dict[str, ToolSpec]:
    base = DEFAULT_TOOLS["budget_calculator"]
    return {
        "budget_calculator": ToolSpec(
            name=base.name,
            version=base.version,
            input_model=base.input_model,
            handler=base.handler,
            required_consent=frozenset({ConsentScope.LEARNER_PROFILE}),
        )
    }


def test_gateway_requires_consent_before_running_a_consent_scoped_tool() -> None:
    denied = execute_tool_request(
        request_from(Role.DECISION_SUPPORT),
        session=SESSION,
        calls_already_made=0,
        tools=_consent_tools(),
    )
    granted = execute_tool_request(
        request_from(Role.DECISION_SUPPORT),
        session=SESSION.model_copy(
            update={"consented_scopes": frozenset({ConsentScope.LEARNER_PROFILE})}
        ),
        calls_already_made=0,
        tools=_consent_tools(),
    )

    assert denied.outcome == "consent_required"
    assert granted.outcome == "ok"


def test_gateway_reports_tool_errors_without_exception_text() -> None:
    def broken(_: object) -> BaseModel:
        raise RuntimeError("secret internal detail")

    base = DEFAULT_TOOLS["budget_calculator"]
    tools = {
        "budget_calculator": ToolSpec(base.name, base.version, base.input_model, broken),
    }

    result = execute_tool_request(
        request_from(Role.DECISION_SUPPORT), session=SESSION, calls_already_made=0, tools=tools
    )

    assert result.outcome == "tool_error"
    assert "secret" not in result.model_dump_json()
