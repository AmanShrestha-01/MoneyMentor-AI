"""Validated input/output contract for the budget calculator.

Both the REST endpoint and the agent tool gateway validate with ``BudgetInput``, so a
value a model proposes is held to exactly the same rules as a value a person types.
Strict ints: JSON ``900.0``, ``"900"`` and ``true`` are rejected rather than coerced.
"""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StrictInt

from app.tools.budget import (
    MAX_AMOUNT_CENTS,
    MAX_EXPENSE_ITEMS,
    TOOL_NAME,
    TOOL_VERSION,
    BudgetResult,
)

Cents = Annotated[StrictInt, Field(ge=0, le=MAX_AMOUNT_CENTS)]


class BudgetInput(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    income_cents: Cents = Field(description="Income for the period, in cents.")
    expense_cents: list[Cents] = Field(
        max_length=MAX_EXPENSE_ITEMS, description="Expense amounts for the period, in cents."
    )


class BudgetOutput(BaseModel):
    model_config = ConfigDict(frozen=True)

    income_cents: int
    total_expenses_cents: int
    remaining_cents: int = Field(description="Income minus expenses; negative is a shortfall.")
    shortfall_cents: int
    status: Literal["surplus", "exact", "shortfall"]
    tool: Literal["budget_calculator"] = TOOL_NAME
    tool_version: str = TOOL_VERSION

    @classmethod
    def from_result(cls, result: BudgetResult) -> "BudgetOutput":
        return cls(
            income_cents=result.income_cents,
            total_expenses_cents=result.total_expenses_cents,
            remaining_cents=result.remaining_cents,
            shortfall_cents=result.shortfall_cents,
            status=result.status.value,
        )
