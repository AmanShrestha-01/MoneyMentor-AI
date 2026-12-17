"""The application-owned tool gateway: the only path from a worker's request to a tool.

Checks run in a fixed order, and the first failure wins:
  1. the tool exists in the registry
  2. the requesting role's allowlist (``ROLE_SPECS``) includes it
  3. the session has granted every consent scope the tool needs
  4. the per-run tool-call budget is not exhausted (every attempt counts)
  5. the arguments validate against the tool's Pydantic input model
Only then does the tool run. Errors are reported as outcomes with field names, never
with values or exception text, so the result is safe to trace and to show a worker.

Tools here are pure, in-process functions, so there is no timeout or retry yet. Network
tools (retrieval, model calls) will add both here, with fixed bounds (Week 2).
"""

from collections.abc import Callable, Mapping
from dataclasses import dataclass
from time import perf_counter
from types import MappingProxyType
from typing import Any

from pydantic import BaseModel, ValidationError

from app.agents.contracts import (
    ROLE_SPECS,
    ConsentScope,
    SessionContext,
    ToolOutcome,
    ToolRequest,
    ToolResult,
)
from app.schemas.budget import BudgetInput, BudgetOutput
from app.tools import budget


@dataclass(frozen=True, slots=True)
class ToolSpec:
    name: str
    version: str
    input_model: type[BaseModel]
    handler: Callable[[Any], BaseModel]
    required_consent: frozenset[ConsentScope] = frozenset()


def _run_budget_calculator(args: BudgetInput) -> BudgetOutput:
    return BudgetOutput.from_result(
        budget.calculate_budget(income_cents=args.income_cents, expense_cents=args.expense_cents)
    )


DEFAULT_TOOLS: Mapping[str, ToolSpec] = MappingProxyType(
    {
        budget.TOOL_NAME: ToolSpec(
            name=budget.TOOL_NAME,
            version=budget.TOOL_VERSION,
            input_model=BudgetInput,
            handler=_run_budget_calculator,
            # Uses only the values in the current request, so no stored context is read.
            required_consent=frozenset(),
        )
    }
)


def execute_tool_request(
    request: ToolRequest,
    *,
    session: SessionContext,
    calls_already_made: int,
    tools: Mapping[str, ToolSpec] = DEFAULT_TOOLS,
) -> ToolResult:
    started = perf_counter()

    def done(
        outcome: ToolOutcome,
        *,
        output: dict[str, Any] | None = None,
        error_fields: list[str] | None = None,
        version: str | None = None,
    ) -> ToolResult:
        return ToolResult(
            tool=request.tool,
            outcome=outcome,
            output=output,
            error_fields=error_fields or [],
            tool_version=version,
            duration_ms=(perf_counter() - started) * 1000,
        )

    spec = tools.get(request.tool)
    if spec is None:
        return done("unknown_tool")
    if request.tool not in ROLE_SPECS[request.requested_by].allowed_tools:
        return done("not_allowed", version=spec.version)
    if not spec.required_consent <= session.consented_scopes:
        return done("consent_required", version=spec.version)
    if calls_already_made >= session.limits.max_tool_calls:
        return done("limit_reached", version=spec.version)
    try:
        arguments = spec.input_model.model_validate(request.arguments)
    except ValidationError as error:
        fields = sorted({".".join(str(p) for p in e["loc"]) or "arguments" for e in error.errors()})
        return done("invalid_arguments", error_fields=fields, version=spec.version)
    try:
        output = spec.handler(arguments)
    except Exception:  # noqa: BLE001 - any tool failure becomes a reported outcome
        return done("tool_error", version=spec.version)
    return done("ok", output=output.model_dump(mode="json"), version=spec.version)
