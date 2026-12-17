"""Tests for the deterministic LangGraph infrastructure demonstration. No model is called."""

from typing import Any

from pydantic import BaseModel

from app.agents.contracts import (
    WORKER_ROLES,
    BudgetInputs,
    DecisionSupportResult,
    ExecutionLimits,
    Role,
    SessionContext,
    StudentRequest,
    ToolResult,
)
from app.agents.demo_graph import (
    DEMO_NOTICE,
    TOOL_GATEWAY,
    build_demo_graph,
    run_demo,
    safety_review,
)
from app.agents.tool_gateway import DEFAULT_TOOLS, ToolSpec
from app.schemas.budget import BudgetOutput


def budget_request(income: int | None, expenses: list[int] | None) -> StudentRequest:
    return StudentRequest(
        message="Fictional budget check.",
        intent="budget_check",
        budget=BudgetInputs(income_cents=income, expense_cents=expenses),
    )


# --- Happy paths through the calculator -----------------------------------------------


def test_reference_surplus_is_calculated_through_the_gateway() -> None:
    run = run_demo(budget_request(90_000, [82_000]))

    assert run.response.status == "answered"
    assert run.response.calculation is not None
    assert run.response.calculation.remaining_cents == 8_000
    assert "$80.00" in run.response.message
    assert [r.outcome for r in run.tool_results] == ["ok"]


def test_reference_shortfall() -> None:
    run = run_demo(budget_request(90_000, [82_000, 12_000]))

    assert run.response.calculation is not None
    assert run.response.calculation.shortfall_cents == 4_000
    assert "$40.00 more than income" in run.response.message


def test_answer_leaves_the_decision_with_the_student() -> None:
    message = run_demo(budget_request(90_000, [82_000, 12_000])).response.message

    assert "the choice is yours" in message
    assert "should" not in message.lower()


def test_every_response_carries_the_demo_notice() -> None:
    assert run_demo(budget_request(0, [])).response.notice == DEMO_NOTICE


# --- Routing: only relevant workers are activated -------------------------------------


def test_budget_check_activates_only_decision_support_and_safety() -> None:
    run = run_demo(budget_request(90_000, [82_000]))

    assert run.response.workers_activated == [Role.DECISION_SUPPORT, Role.SAFETY_ESCALATION]


def test_unsupported_intent_stops_without_activating_any_worker() -> None:
    run = run_demo(StudentRequest(message="Teach me about credit.", intent="lesson_request"))

    assert run.response.status == "stopped"
    assert run.response.workers_activated == []
    assert run.tool_results == []


def test_prohibited_action_stops_without_any_tool_call() -> None:
    run = run_demo(StudentRequest(message="Buy it for me.", intent="prohibited_action"))

    assert run.response.status == "stopped"
    assert "can't make purchases" in run.response.message
    assert run.tool_results == []


# --- Clarification and invalid values -------------------------------------------------


def test_missing_input_asks_instead_of_guessing() -> None:
    run = run_demo(budget_request(None, [82_000]))

    assert run.response.status == "needs_clarification"
    assert "income" in run.response.message
    assert run.tool_results == []
    assert run.response.calculation is None


def test_invalid_value_is_rejected_by_the_gateway_and_clarified() -> None:
    run = run_demo(budget_request(90_000, [82_000, -12_000]))

    assert run.response.status == "needs_clarification"
    assert [r.outcome for r in run.tool_results] == ["invalid_arguments"]
    assert "expense_cents.1" in run.response.message
    assert "12,000" not in run.response.message and "-12000" not in run.response.message


# --- Failures and stopping ------------------------------------------------------------


def _broken_tools() -> dict[str, ToolSpec]:
    def broken(_: object) -> BaseModel:
        raise RuntimeError("calculator offline")

    base = DEFAULT_TOOLS["budget_calculator"]
    return {"budget_calculator": ToolSpec(base.name, base.version, base.input_model, broken)}


def test_tool_failure_stops_with_an_error_and_no_numbers() -> None:
    run = run_demo(budget_request(90_000, [82_000]), graph=build_demo_graph(_broken_tools()))

    assert run.response.status == "error"
    assert run.response.calculation is None
    assert [r.outcome for r in run.tool_results] == ["tool_error"]


def test_zero_tool_budget_stops_before_calculating() -> None:
    session = SessionContext(session_id="s", limits=ExecutionLimits(max_tool_calls=0))

    run = run_demo(budget_request(90_000, [82_000]), session)

    assert run.response.status == "error"
    assert [r.outcome for r in run.tool_results] == ["limit_reached"]


def test_worker_dispatch_limit_stops_before_safety_review() -> None:
    session = SessionContext(session_id="s", limits=ExecutionLimits(max_worker_dispatches=1))

    run = run_demo(budget_request(90_000, [82_000]), session)

    assert run.response.status == "error"
    assert run.decisions[-1].stop_reason == "limit_reached"
    assert Role.SAFETY_ESCALATION not in run.response.workers_activated


def test_graph_step_limit_is_a_hard_backstop() -> None:
    session = SessionContext(session_id="s", limits=ExecutionLimits(max_graph_steps=3))

    run = run_demo(budget_request(90_000, [82_000]), session)

    assert run.response.status == "error"
    assert run.response.calculation is None


# --- Safety review --------------------------------------------------------------------


def _state_with(ds: DecisionSupportResult, tool_results: list[ToolResult]) -> Any:
    return {"worker_results": [ds], "tool_results": tool_results}


CALC = BudgetOutput(
    income_cents=90_000,
    total_expenses_cents=82_000,
    remaining_cents=8_000,
    shortfall_cents=0,
    status="surplus",
)
OK_RESULT = ToolResult(tool="budget_calculator", outcome="ok", output=CALC.model_dump())


def test_safety_blocks_directive_language() -> None:
    ds = DecisionSupportResult(
        status="explained", calculated=CALC, explanation="You should not buy it."
    )

    review = safety_review(_state_with(ds, [OK_RESULT]))["worker_results"][0]

    assert review.blocks
    assert review.findings[0].category == "directive_language"


def test_safety_blocks_numbers_that_no_tool_produced() -> None:
    altered = CALC.model_copy(update={"remaining_cents": 80_000})
    ds = DecisionSupportResult(status="explained", calculated=altered, explanation="Left over.")

    review = safety_review(_state_with(ds, [OK_RESULT]))["worker_results"][0]

    assert review.blocks
    assert review.findings[0].category == "unsupported_claim"


def test_safety_passes_a_tool_backed_neutral_explanation() -> None:
    ds = DecisionSupportResult(status="explained", calculated=CALC, explanation="Leaves $80.00.")

    assert not safety_review(_state_with(ds, [OK_RESULT]))["worker_results"][0].blocks


# --- Structure and traces -------------------------------------------------------------


def test_workers_never_route_directly_to_other_workers() -> None:
    worker_nodes = {r.value for r in WORKER_ROLES}
    edges = build_demo_graph().get_graph().edges

    for edge in edges:
        if edge.source in worker_nodes:
            assert edge.target not in worker_nodes, f"{edge.source} -> {edge.target}"


def test_trace_records_each_step_with_its_executor() -> None:
    run = run_demo(budget_request(90_000, [82_000]))

    assert [e.node for e in run.trace] == [
        "orchestrator",
        "decision_support",
        TOOL_GATEWAY,
        "decision_support",
        "orchestrator",
        "safety_escalation",
        "orchestrator",
        "finalize",
    ]
    assert {e.executor for e in run.trace} == {"deterministic_stub", "application"}
    assert all(e.model_id is None for e in run.trace)
    gateway = next(e for e in run.trace if e.node == TOOL_GATEWAY)
    assert (gateway.tool, gateway.outcome) == ("budget_calculator", "ok")
