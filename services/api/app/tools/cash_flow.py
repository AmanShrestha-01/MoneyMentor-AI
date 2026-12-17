"""Cash-flow check: what is left after commitments and a planned purchase.

This is the authoritative version of the calculation. The TypeScript copy in
apps/web/src/lib/calculators.ts is a UI preview (D-015). Both must agree on the
reference scenario: 500 - 350 - 200 = -50.

Amounts arrive as Decimal or int, never float: a float such as 0.1 is already inexact
before any arithmetic happens. Callers convert raw input (JSON, form fields, model
output) at their own boundary; this module never rounds or guesses.
"""

from dataclasses import dataclass
from decimal import Decimal
from enum import StrEnum

# Sanity ceiling for a student cash-flow scenario. Catches typos like extra zeros and
# keeps values plausible; raise it deliberately if a real use case needs more.
MAX_AMOUNT = Decimal("1000000.00")


class CashFlowStatus(StrEnum):
    SURPLUS = "surplus"
    EXACT = "exact"
    SHORTFALL = "shortfall"


class InvalidAmountError(ValueError):
    """An input amount was rejected.

    Carries the field name so an API layer can point at the offending input. The
    message never repeats the value itself, so it is safe to log.
    """

    def __init__(self, field: str, reason: str) -> None:
        super().__init__(f"{field} {reason}")
        self.field = field
        self.reason = reason


@dataclass(frozen=True, slots=True)
class CashFlowResult:
    remaining: Decimal  # always two decimal places; negative means a shortfall
    status: CashFlowStatus


def calculate_cash_flow(
    *,
    available: Decimal | int,
    obligations: Decimal | int,
    purchase: Decimal | int,
) -> CashFlowResult:
    """Return available - obligations - purchase, with its status.

    Arguments are keyword-only so two amounts can never be swapped by position.
    Raises InvalidAmountError for any amount that is not an exact, finite,
    non-negative value of at most MAX_AMOUNT with no more than two decimal places.
    """
    remaining_cents = (
        _to_cents("available", available)
        - _to_cents("obligations", obligations)
        - _to_cents("purchase", purchase)
    )
    if remaining_cents > 0:
        status = CashFlowStatus.SURPLUS
    elif remaining_cents == 0:
        status = CashFlowStatus.EXACT
    else:
        status = CashFlowStatus.SHORTFALL
    return CashFlowResult(remaining=Decimal(remaining_cents).scaleb(-2), status=status)


def _to_cents(field: str, value: object) -> int:
    # bool is a subclass of int, so reject it first: True must never mean $1.
    if isinstance(value, bool) or not isinstance(value, Decimal | int):
        raise InvalidAmountError(field, "must be a Decimal or int (floats are not exact)")
    amount = Decimal(value)
    # Check finiteness before comparing: comparing a signaling NaN raises an exception.
    if not amount.is_finite():
        raise InvalidAmountError(field, "must be a finite number")
    if amount < 0:
        raise InvalidAmountError(field, "must not be negative")
    if amount > MAX_AMOUNT:
        raise InvalidAmountError(field, f"must not exceed {MAX_AMOUNT}")
    scaled = amount.scaleb(2)
    if scaled != scaled.to_integral_value():
        raise InvalidAmountError(field, "must not have more than 2 decimal places")
    # Integer cents from here on: exact, and no negative zero in the result.
    return int(scaled)
