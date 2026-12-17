"""INFRASTRUCTURE DEMONSTRATION: a deterministic LangGraph path through the calculator.

This is not an autonomous agent. No language model is called. Fixed rules stand in for
the orchestrator, decision-support, and safety-and-escalation roles so the plumbing can
be tested first: typed state, conditional routing, the tool gateway, the stopping rules,
and traces. In Week 2, model-backed nodes replace the rules behind the same contracts.

    START -> orchestrator -+-> decision_support -+-> tool_gateway -> decision_support
                 ^         |                     +-> orchestrator
                 |         +-> safety_escalation -> orchestrator
                 |         +-> finalize -> END
                 +---------------------------------------------

Workers return to the orchestrator or the gateway only, never to another worker.
"""

import re
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass, field
from time import perf_counter
from typing import Any

from langgraph.errors import GraphRecursionError
from langgraph.graph import END, START, StateGraph
from langgraph.graph.state import CompiledStateGraph

from app.agents.contracts import (
    DecisionSupportResult,
    GraphState,
    OrchestratorDecision,
    Role,
    SafetyFinding,
    SafetyReview,
    SessionContext,
    StudentRequest,
    StudentResponse,
    ToolRequest,
    ToolResult,
    TraceEvent,
)
from app.agents.tool_gateway import DEFAULT_TOOLS, ToolSpec, execute_tool_request
from app.schemas.budget import BudgetOutput
from app.tools.budget import TOOL_NAME

DEMO_NOTICE = (
    "Infrastructure demonstration: fixed rules stand in for the orchestrator and workers. "
    "No language model is used. Amounts are hypothetical."
)
SUPPORTED_INTENTS = frozenset({"budget_check"})

ORCHESTRATOR = Role.ORCHESTRATOR.value
DECISION_SUPPORT = Role.DECISION_SUPPORT.value
SAFETY = Role.SAFETY_ESCALATION.value
TOOL_GATEWAY = "tool_gateway"
FINALIZE = "finalize"

# Phrases that tell the student what to do. Decision-support must leave choices to them.
_DIRECTIVE = re.compile(
    r"\b(you should|you must|you need to|i recommend|go ahead and|do not buy|don't buy)\b",
    re.IGNORECASE,
)


def _latest[T](items: Sequence[object], kind: type[T]) -> T | None:
    for item in reversed(items):
        if isinstance(item, kind):
            return item
    return None


def _event(node: str, action: str, started: float, **extra: Any) -> TraceEvent:
    executor = "application" if node in (TOOL_GATEWAY, FINALIZE) else "deterministic_stub"
    return TraceEvent(
        node=node,
        action=action,
        executor=executor,
        duration_ms=(perf_counter() - started) * 1000,
        **extra,
    )


def _dollars(cents: int) -> str:
    return f"${cents // 100:,}.{cents % 100:02d}"


# --- 0. Orchestrator (deterministic stand-in) -----------------------------------------


def orchestrator(state: GraphState) -> dict[str, Any]:
    started = perf_counter()
    request, session = state["request"], state["session"]
    results = state.get("worker_results", [])
    dispatched = state.get("worker_dispatches", 0)
    ds = _latest(results, DecisionSupportResult)
    safety = _latest(results, SafetyReview)

    if ds is None:
        if request.intent == "prohibited_action":
            decision = OrchestratorDecision(
                action="stop",
                stop_reason="prohibited_action",
                reason="Requested a financial action the system never takes.",
            )
        elif request.intent not in SUPPORTED_INTENTS:
            decision = OrchestratorDecision(
                action="stop",
                stop_reason="unsupported_intent",
                reason=f"Intent '{request.intent}' has no worker in this milestone.",
            )
        else:
            decision = OrchestratorDecision(
                action="dispatch", workers=[Role.DECISION_SUPPORT], reason="Budget check."
            )
    elif safety is None:
        decision = OrchestratorDecision(
            action="dispatch",
            workers=[Role.SAFETY_ESCALATION],
            reason="Review before anything reaches the student.",
        )
    elif ds.status in ("needs_input", "invalid_input"):
        decision = OrchestratorDecision(action="clarify", reason="Inputs missing or invalid.")
    elif ds.status == "tool_failed":
        decision = OrchestratorDecision(
            action="stop", stop_reason="tool_failed", reason="The calculation did not complete."
        )
    else:
        decision = OrchestratorDecision(action="finish", reason="Explained and reviewed.")

    # Application-enforced limit: checked after the rule chose, before anything runs.
    if (
        decision.action == "dispatch"
        and dispatched + len(decision.workers) > session.limits.max_worker_dispatches
    ):
        decision = OrchestratorDecision(
            action="stop", stop_reason="limit_reached", reason="Worker dispatch limit reached."
        )

    update: dict[str, Any] = {
        "decisions": [decision],
        "trace": [
            _event(
                ORCHESTRATOR,
                decision.action,
                started,
                detail=", ".join(decision.workers) or (decision.stop_reason or ""),
            )
        ],
    }
    if decision.action == "dispatch":
        update["worker_dispatches"] = dispatched + len(decision.workers)
    return update


def route_from_orchestrator(state: GraphState) -> str:
    decision = state["decisions"][-1]
    # One worker at a time in this demo; parallel dispatch arrives with real routing.
    return decision.workers[0].value if decision.action == "dispatch" else FINALIZE


# --- 3. Decision support (deterministic stand-in) -------------------------------------


def _explain(calc: BudgetOutput) -> tuple[str, list[str]]:
    income, spent = _dollars(calc.income_cents), _dollars(calc.total_expenses_cents)
    if calc.status == "surplus":
        text = (
            f"Income of {income} minus expenses of {spent} leaves "
            f"{_dollars(calc.remaining_cents)} for this period (a surplus)."
        )
        alternatives = ["Compare a version that sets part of the surplus aside for a goal."]
    elif calc.status == "exact":
        text = f"Expenses of {spent} use all {income} of income for this period, leaving $0.00."
        alternatives = ["Compare a version with a small buffer for unexpected costs."]
    else:
        text = (
            f"Expenses of {spent} are {_dollars(calc.shortfall_cents)} more than income of "
            f"{income} for this period (a shortfall)."
        )
        alternatives = [
            "Compare a version with one expense reduced or removed.",
            "Compare moving an expense to after the next income arrives.",
        ]
    return text, alternatives


def decision_support(state: GraphState) -> dict[str, Any]:
    started = perf_counter()
    inputs = state["request"].budget
    tool_results = [r for r in state.get("tool_results", []) if r.tool == TOOL_NAME]
    missing = [n for n in ("income_cents", "expense_cents") if getattr(inputs, n) is None]

    if missing:
        result = DecisionSupportResult(status="needs_input", missing_inputs=missing)
    elif not tool_results:
        result = DecisionSupportResult(
            status="tool_requested",
            tool_request=ToolRequest(
                tool=TOOL_NAME,
                arguments=inputs.model_dump(),
                requested_by=Role.DECISION_SUPPORT,  # set by this node, not by a model
            ),
        )
    elif tool_results[-1].ok:
        calculated = BudgetOutput.model_validate(tool_results[-1].output)
        explanation, alternatives = _explain(calculated)
        result = DecisionSupportResult(
            status="explained",
            calculated=calculated,
            explanation=explanation,
            assumptions=[
                "Uses only the amounts entered, for a single period.",
                "No other income or expenses are included.",
            ],
            alternatives=alternatives,
        )
    elif tool_results[-1].outcome == "invalid_arguments":
        result = DecisionSupportResult(
            status="invalid_input", missing_inputs=tool_results[-1].error_fields
        )
    else:
        result = DecisionSupportResult(status="tool_failed")

    return {
        "worker_results": [result],
        "pending_tool_request": result.tool_request,
        "trace": [_event(DECISION_SUPPORT, result.status, started)],
    }


def route_from_decision_support(state: GraphState) -> str:
    return TOOL_GATEWAY if state.get("pending_tool_request") is not None else ORCHESTRATOR


# --- Tool gateway (application code, not a role) --------------------------------------


def make_tool_gateway(tools: Mapping[str, ToolSpec]) -> Callable[[GraphState], dict[str, Any]]:
    def tool_gateway(state: GraphState) -> dict[str, Any]:
        started = perf_counter()
        request = state["pending_tool_request"]
        assert request is not None  # noqa: S101 - guaranteed by route_from_decision_support
        result = execute_tool_request(
            request,
            session=state["session"],
            calls_already_made=len(state.get("tool_results", [])),
            tools=tools,
        )
        return {
            "tool_results": [result],
            "pending_tool_request": None,
            "trace": [
                _event(TOOL_GATEWAY, "execute", started, tool=request.tool, outcome=result.outcome)
            ],
        }

    return tool_gateway


# --- 6. Safety and escalation (deterministic stand-in) --------------------------------


def safety_review(state: GraphState) -> dict[str, Any]:
    started = perf_counter()
    ds = _latest(state.get("worker_results", []), DecisionSupportResult)
    ok_results = [r for r in state.get("tool_results", []) if r.ok]
    findings: list[SafetyFinding] = []

    if ds is not None and ds.status == "explained":
        # The numbers shown must be exactly what the approved tool returned.
        if not ok_results or ds.calculated != BudgetOutput.model_validate(ok_results[-1].output):
            findings.append(
                SafetyFinding(
                    category="unsupported_claim",
                    severity="block",
                    detail="Calculation does not match a successful tool result.",
                )
            )
        text = " ".join([ds.explanation or "", *ds.alternatives])
        if _DIRECTIVE.search(text):
            findings.append(
                SafetyFinding(
                    category="directive_language",
                    severity="block",
                    detail="Wording tells the student what to do.",
                )
            )

    review = SafetyReview(findings=findings, reviewer="deterministic_rules")
    outcome = "block" if review.blocks else "no_findings"
    return {"worker_results": [review], "trace": [_event(SAFETY, outcome, started)]}


# --- Finalize (application code) ------------------------------------------------------

_FIELD_LABELS = {"income_cents": "your income for the period", "expense_cents": "your expenses"}
_STOP_MESSAGES = {
    "prohibited_action": (
        "MoneyMentor can't make purchases, move money, or apply for financial products. "
        "It can help you compare scenarios so you can decide."
    ),
    "unsupported_intent": (
        "This demonstration only handles budget checks. Lessons, resources, and profile "
        "updates are not implemented yet."
    ),
    "tool_failed": "The calculation could not be completed, so no result is shown.",
    "limit_reached": "This request stopped at a safety limit before an answer was ready.",
}


def finalize(state: GraphState) -> dict[str, Any]:
    started = perf_counter()
    decision = state["decisions"][-1]
    results = state.get("worker_results", [])
    ds = _latest(results, DecisionSupportResult)
    safety = _latest(results, SafetyReview)
    activated = list(dict.fromkeys(r.role for r in results))
    calculation = None

    if safety is not None and safety.blocks:
        status, message = "withheld", "This response was withheld by a safety check."
    elif decision.action == "stop":
        stop_reason = decision.stop_reason or "limit_reached"
        status = "error" if stop_reason in ("tool_failed", "limit_reached") else "stopped"
        message = _STOP_MESSAGES[stop_reason]
    elif decision.action == "clarify" and ds is not None:
        status = "needs_clarification"
        if ds.status == "needs_input":
            wanted = ", ".join(_FIELD_LABELS.get(f, f) for f in ds.missing_inputs)
            message = f"To check this budget, please share {wanted}."
        else:
            message = (
                "Some amounts could not be used ("
                + ", ".join(ds.missing_inputs)
                + "). Amounts must be whole, non-negative numbers of cents."
            )
    elif ds is not None and ds.calculated is not None:
        status = "answered"
        calculation = ds.calculated
        message = " ".join(
            [
                ds.explanation or "",
                "Options to compare: " + " ".join(ds.alternatives),
                "This is a calculation, not a recommendation; the choice is yours.",
            ]
        )
    else:
        status, message = "error", _STOP_MESSAGES["limit_reached"]

    response = StudentResponse(
        status=status,
        message=message,
        calculation=calculation,
        workers_activated=activated,
        notice=DEMO_NOTICE,
    )
    return {"response": response, "trace": [_event(FINALIZE, status, started)]}


# --- Assembly and entry point ---------------------------------------------------------


def build_demo_graph(tools: Mapping[str, ToolSpec] = DEFAULT_TOOLS) -> CompiledStateGraph:
    graph = StateGraph(GraphState)
    graph.add_node(ORCHESTRATOR, orchestrator)
    graph.add_node(DECISION_SUPPORT, decision_support)
    graph.add_node(TOOL_GATEWAY, make_tool_gateway(tools))
    graph.add_node(SAFETY, safety_review)
    graph.add_node(FINALIZE, finalize)

    graph.add_edge(START, ORCHESTRATOR)
    # Lists name every possible destination, so the graph's shape can be inspected/tested.
    graph.add_conditional_edges(
        ORCHESTRATOR, route_from_orchestrator, [DECISION_SUPPORT, SAFETY, FINALIZE]
    )
    graph.add_conditional_edges(
        DECISION_SUPPORT, route_from_decision_support, [TOOL_GATEWAY, ORCHESTRATOR]
    )
    graph.add_edge(TOOL_GATEWAY, DECISION_SUPPORT)
    graph.add_edge(SAFETY, ORCHESTRATOR)
    graph.add_edge(FINALIZE, END)
    return graph.compile()


@dataclass(frozen=True, slots=True)
class DemoRun:
    response: StudentResponse
    trace: list[TraceEvent] = field(default_factory=list)
    tool_results: list[ToolResult] = field(default_factory=list)
    decisions: list[OrchestratorDecision] = field(default_factory=list)


def run_demo(
    request: StudentRequest,
    session: SessionContext | None = None,
    *,
    graph: CompiledStateGraph | None = None,
) -> DemoRun:
    session = session or SessionContext(session_id="demo-fictional-session")
    graph = graph or build_demo_graph()
    try:
        final = graph.invoke(
            {"request": request, "session": session, "worker_dispatches": 0},
            config={"recursion_limit": session.limits.max_graph_steps},
        )
    except GraphRecursionError:
        # Backstop: routing exceeded the step budget. Report it; never return partial work.
        return DemoRun(
            response=StudentResponse(
                status="error", message=_STOP_MESSAGES["limit_reached"], notice=DEMO_NOTICE
            )
        )
    return DemoRun(
        response=final["response"],
        trace=final.get("trace", []),
        tool_results=final.get("tool_results", []),
        decisions=final.get("decisions", []),
    )
