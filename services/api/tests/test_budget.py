"""Unit tests for the integer-cents budget calculator. All amounts are fictional."""

import ast
import dataclasses
import inspect
from decimal import Decimal

import pytest

from app.tools import budget
from app.tools.budget import (
    MAX_AMOUNT_CENTS,
    MAX_EXPENSE_ITEMS,
    BudgetResult,
    BudgetStatus,
    InvalidBudgetInputError,
    calculate_budget,
)

# --- Reference scenario from the Milestone 1 brief ------------------------------------


def test_reference_surplus() -> None:
    result = calculate_budget(income_cents=90_000, expense_cents=[82_000])

    assert result == BudgetResult(
        income_cents=90_000,
        total_expenses_cents=82_000,
        remaining_cents=8_000,
        status=BudgetStatus.SURPLUS,
    )
    assert result.shortfall_cents == 0


def test_reference_shortfall_after_adding_an_expense() -> None:
    result = calculate_budget(income_cents=90_000, expense_cents=[82_000, 12_000])

    assert result.total_expenses_cents == 94_000
    assert result.remaining_cents == -4_000
    assert result.status is BudgetStatus.SHORTFALL
    assert result.shortfall_cents == 4_000


# --- Surplus, exact balance, shortfall, and the one-cent boundaries --------------------


@pytest.mark.parametrize(
    ("income", "expenses", "remaining", "status"),
    [
        (90_000, [90_000], 0, BudgetStatus.EXACT),
        (90_000, [45_000, 45_000], 0, BudgetStatus.EXACT),
        (2, [1], 1, BudgetStatus.SURPLUS),
        (1, [1], 0, BudgetStatus.EXACT),
        (0, [1], -1, BudgetStatus.SHORTFALL),
    ],
)
def test_status_follows_the_sign_of_remaining(
    income: int, expenses: list[int], remaining: int, status: BudgetStatus
) -> None:
    result = calculate_budget(income_cents=income, expense_cents=expenses)

    assert result.remaining_cents == remaining
    assert result.status is status


# --- Zero values ----------------------------------------------------------------------


def test_zero_income_and_no_expenses_is_exact() -> None:
    result = calculate_budget(income_cents=0, expense_cents=[])

    assert result == BudgetResult(0, 0, 0, BudgetStatus.EXACT)


def test_zero_valued_expenses_are_allowed() -> None:
    result = calculate_budget(income_cents=0, expense_cents=[0, 0, 0])

    assert result.status is BudgetStatus.EXACT


def test_zero_income_with_expenses_is_a_shortfall() -> None:
    result = calculate_budget(income_cents=0, expense_cents=[82_000])

    assert result.status is BudgetStatus.SHORTFALL
    assert result.shortfall_cents == 82_000


def test_income_with_no_expenses_is_all_surplus() -> None:
    assert calculate_budget(income_cents=90_000, expense_cents=[]).remaining_cents == 90_000


# --- Limits ---------------------------------------------------------------------------


def test_maximum_values_are_accepted() -> None:
    result = calculate_budget(income_cents=0, expense_cents=[MAX_AMOUNT_CENTS] * MAX_EXPENSE_ITEMS)

    assert result.remaining_cents == -MAX_AMOUNT_CENTS * MAX_EXPENSE_ITEMS


def test_tuple_of_expenses_is_accepted() -> None:
    assert calculate_budget(income_cents=10, expense_cents=(3, 4)).remaining_cents == 3


# --- Invalid values -------------------------------------------------------------------

INVALID = [
    pytest.param(-1, "must not be negative", id="negative"),
    pytest.param(MAX_AMOUNT_CENTS + 1, "must not exceed", id="over-max"),
    pytest.param(900.0, "integer number of cents", id="float-whole"),
    pytest.param(0.1, "integer number of cents", id="float-fraction"),
    pytest.param(True, "integer number of cents", id="bool"),
    pytest.param(Decimal("900"), "integer number of cents", id="decimal"),
    pytest.param("900", "integer number of cents", id="string"),
    pytest.param(None, "integer number of cents", id="none"),
]


@pytest.mark.parametrize(("bad", "reason"), INVALID)
def test_invalid_income_is_rejected(bad: object, reason: str) -> None:
    with pytest.raises(InvalidBudgetInputError) as caught:
        calculate_budget(income_cents=bad, expense_cents=[100])  # type: ignore[arg-type]

    assert caught.value.field == "income_cents"
    assert reason in caught.value.reason


@pytest.mark.parametrize(("bad", "reason"), INVALID)
def test_invalid_expense_is_rejected_with_its_index(bad: object, reason: str) -> None:
    with pytest.raises(InvalidBudgetInputError) as caught:
        calculate_budget(income_cents=100, expense_cents=[100, bad])  # type: ignore[list-item]

    assert caught.value.field == "expense_cents[1]"
    assert reason in caught.value.reason


@pytest.mark.parametrize("bad", ["82000", b"82000", 82_000, None, {82_000}])
def test_expenses_must_be_a_sequence(bad: object) -> None:
    with pytest.raises(InvalidBudgetInputError) as caught:
        calculate_budget(income_cents=100, expense_cents=bad)  # type: ignore[arg-type]

    assert caught.value.field == "expense_cents"


def test_too_many_expense_items_is_rejected() -> None:
    with pytest.raises(InvalidBudgetInputError, match="more than"):
        calculate_budget(income_cents=100, expense_cents=[1] * (MAX_EXPENSE_ITEMS + 1))


def test_error_message_does_not_repeat_the_value() -> None:
    with pytest.raises(ValueError, match=r"^expense_cents\[0\] must not be negative$"):
        calculate_budget(income_cents=100, expense_cents=[-12_345])


# --- Contract and independence --------------------------------------------------------


def test_arguments_are_keyword_only() -> None:
    with pytest.raises(TypeError):
        calculate_budget(90_000, [82_000])  # type: ignore[misc]


def test_result_is_immutable() -> None:
    result = calculate_budget(income_cents=1, expense_cents=[])

    with pytest.raises(dataclasses.FrozenInstanceError):
        result.remaining_cents = 10**9  # type: ignore[misc]


def test_status_values_are_stable_strings() -> None:
    assert [s.value for s in BudgetStatus] == ["surplus", "exact", "shortfall"]


def test_module_uses_only_the_standard_library() -> None:
    tree = ast.parse(inspect.getsource(budget))
    imported = {
        name.split(".")[0]
        for node in ast.walk(tree)
        if isinstance(node, ast.Import | ast.ImportFrom)
        for name in (
            [alias.name for alias in node.names]
            if isinstance(node, ast.Import)
            else [node.module or ""]
        )
    }

    assert imported <= {"collections", "dataclasses", "enum"}
