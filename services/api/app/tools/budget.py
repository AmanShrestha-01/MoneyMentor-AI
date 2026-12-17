"""Budget calculator: income minus a list of expenses, in integer cents.

Reference scenario (from the Milestone 1 brief):
    90,000 income - 82,000 expenses           =  8,000 remaining (surplus)
    90,000 income - (82,000 + 12,000) expenses = -4,000 remaining (4,000-cent shortfall)

Contract:
- Every amount is a plain ``int`` number of cents. Not float (inexact), not bool
  (``True`` must never mean one cent), not Decimal or str (callers convert at their own
  boundary; this function never parses or rounds).
- Amounts are 0..MAX_AMOUNT_CENTS. Zero is valid. An empty expense list is valid.
- Errors name the field and never repeat the value, so they are safe to log.

Like every module in ``app.tools``, this imports only the standard library. The REST API
and the agent tool gateway are adapters around it (docs/ARCHITECTURE.md).
"""

from collections.abc import Sequence
from dataclasses import dataclass
from enum import StrEnum

TOOL_NAME = "budget_calculator"
TOOL_VERSION = "1"

# $1,000,000.00. A sanity ceiling for a student scenario that catches typos such as extra
# zeros; it matches cash_flow.MAX_AMOUNT. Raise it deliberately if a real case needs more.
MAX_AMOUNT_CENTS = 100_000_000
# Enough line items for a monthly student budget; bounds work done per request.
MAX_EXPENSE_ITEMS = 50


class BudgetStatus(StrEnum):
    SURPLUS = "surplus"
    EXACT = "exact"
    SHORTFALL = "shortfall"


class InvalidBudgetInputError(ValueError):
    """An input was rejected. ``field`` points at it, e.g. ``expense_cents[2]``."""

    def __init__(self, field: str, reason: str) -> None:
        super().__init__(f"{field} {reason}")
        self.field = field
        self.reason = reason


@dataclass(frozen=True, slots=True)
class BudgetResult:
    income_cents: int
    total_expenses_cents: int
    remaining_cents: int  # negative means a shortfall
    status: BudgetStatus

    @property
    def shortfall_cents(self) -> int:
        """How far expenses exceed income; 0 unless the status is SHORTFALL."""
        return max(0, -self.remaining_cents)


def calculate_budget(*, income_cents: int, expense_cents: Sequence[int]) -> BudgetResult:
    """Return income minus the sum of expenses, with a surplus/exact/shortfall status.

    Keyword-only so income and expenses can never be swapped by position.
    Raises InvalidBudgetInputError for any value outside the contract above.
    """
    income = _check_cents("income_cents", income_cents)
    if isinstance(expense_cents, str | bytes) or not isinstance(expense_cents, Sequence):
        raise InvalidBudgetInputError("expense_cents", "must be a list of integer cents")
    if len(expense_cents) > MAX_EXPENSE_ITEMS:
        raise InvalidBudgetInputError(
            "expense_cents", f"must not have more than {MAX_EXPENSE_ITEMS} items"
        )
    total = sum(
        _check_cents(f"expense_cents[{index}]", value) for index, value in enumerate(expense_cents)
    )
    remaining = income - total
    if remaining > 0:
        status = BudgetStatus.SURPLUS
    elif remaining == 0:
        status = BudgetStatus.EXACT
    else:
        status = BudgetStatus.SHORTFALL
    return BudgetResult(
        income_cents=income,
        total_expenses_cents=total,
        remaining_cents=remaining,
        status=status,
    )


def _check_cents(field: str, value: object) -> int:
    # type() rather than isinstance(): bool is a subclass of int and must be rejected.
    if type(value) is not int:
        raise InvalidBudgetInputError(field, "must be an integer number of cents")
    if value < 0:
        raise InvalidBudgetInputError(field, "must not be negative")
    if value > MAX_AMOUNT_CENTS:
        raise InvalidBudgetInputError(field, f"must not exceed {MAX_AMOUNT_CENTS} cents")
    return value
