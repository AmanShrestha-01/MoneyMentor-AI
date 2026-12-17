"""Unit tests for the cash-flow tool. All amounts are fictional, hypothetical values."""

import ast
import dataclasses
import inspect
from decimal import Decimal

import pytest

from app.tools import cash_flow
from app.tools.cash_flow import (
    MAX_AMOUNT,
    CashFlowResult,
    CashFlowStatus,
    InvalidAmountError,
    calculate_cash_flow,
)

D = Decimal


# --- Reference scenario (D-015: the TypeScript preview must agree) -------------------


def test_reference_scenario_is_a_fifty_dollar_shortfall() -> None:
    result = calculate_cash_flow(available=D("500"), obligations=D("350"), purchase=D("200"))

    assert result == CashFlowResult(remaining=D("-50.00"), status=CashFlowStatus.SHORTFALL)


def test_int_inputs_match_decimal_inputs() -> None:
    assert calculate_cash_flow(available=500, obligations=350, purchase=200) == (
        calculate_cash_flow(available=D("500"), obligations=D("350"), purchase=D("200"))
    )


# --- Each status, and the one-cent boundaries between them ----------------------------


@pytest.mark.parametrize(
    ("available", "obligations", "purchase", "remaining", "status"),
    [
        ("500", "350", "100", "50.00", CashFlowStatus.SURPLUS),
        ("550", "350", "200", "0.00", CashFlowStatus.EXACT),
        ("0.02", "0", "0.01", "0.01", CashFlowStatus.SURPLUS),
        ("0.01", "0", "0.01", "0.00", CashFlowStatus.EXACT),
        ("0.00", "0", "0.01", "-0.01", CashFlowStatus.SHORTFALL),
    ],
)
def test_status_follows_the_sign_of_remaining(
    available: str, obligations: str, purchase: str, remaining: str, status: CashFlowStatus
) -> None:
    result = calculate_cash_flow(
        available=D(available), obligations=D(obligations), purchase=D(purchase)
    )

    assert result.remaining == D(remaining)
    assert result.status is status


# --- Zero amounts and overspending ----------------------------------------------------


def test_all_zero_is_exact_and_prints_as_plain_zero() -> None:
    result = calculate_cash_flow(available=0, obligations=0, purchase=0)

    assert result.status is CashFlowStatus.EXACT
    assert str(result.remaining) == "0.00"


def test_negative_zero_input_is_treated_as_zero() -> None:
    result = calculate_cash_flow(available=D("-0"), obligations=0, purchase=0)

    assert str(result.remaining) == "0.00"


def test_no_purchase_leaves_what_obligations_do_not_use() -> None:
    result = calculate_cash_flow(available=D("500"), obligations=D("350"), purchase=0)

    assert result == CashFlowResult(remaining=D("150.00"), status=CashFlowStatus.SURPLUS)


def test_obligations_alone_can_exceed_available() -> None:
    result = calculate_cash_flow(available=D("100"), obligations=D("350"), purchase=0)

    assert result == CashFlowResult(remaining=D("-250.00"), status=CashFlowStatus.SHORTFALL)


def test_largest_possible_shortfall() -> None:
    result = calculate_cash_flow(available=0, obligations=MAX_AMOUNT, purchase=MAX_AMOUNT)

    assert result.remaining == D("-2000000.00")


# --- Decimal precision ----------------------------------------------------------------


def test_exact_where_floats_would_drift() -> None:
    # With floats, 0.3 - 0.1 - 0.2 is about -2.8e-17: a false "shortfall".
    assert 0.3 - 0.1 - 0.2 != 0

    result = calculate_cash_flow(available=D("0.30"), obligations=D("0.10"), purchase=D("0.20"))

    assert result == CashFlowResult(remaining=D("0.00"), status=CashFlowStatus.EXACT)


def test_cents_are_kept_exactly() -> None:
    result = calculate_cash_flow(
        available=D("1234.56"), obligations=D("234.56"), purchase=D("0.01")
    )

    assert result.remaining == D("999.99")


def test_remaining_always_has_two_decimal_places() -> None:
    result = calculate_cash_flow(available=D("1E+3"), obligations=D("0.5"), purchase=0)

    assert str(result.remaining) == "999.50"


def test_trailing_zeros_beyond_cents_are_accepted() -> None:
    result = calculate_cash_flow(available=D("10.500"), obligations=0, purchase=0)

    assert result.remaining == D("10.50")


def test_max_amount_is_accepted() -> None:
    result = calculate_cash_flow(available=MAX_AMOUNT, obligations=0, purchase=0)

    assert result.remaining == MAX_AMOUNT


# --- Invalid inputs -------------------------------------------------------------------

INVALID = [
    pytest.param(D("-0.01"), "must not be negative", id="negative-cent"),
    pytest.param(-1, "must not be negative", id="negative-int"),
    pytest.param(MAX_AMOUNT + D("0.01"), "must not exceed", id="over-max"),
    pytest.param(D("0.001"), "more than 2 decimal places", id="fraction-of-cent"),
    pytest.param(D("10.005"), "more than 2 decimal places", id="half-cent"),
    pytest.param(D("NaN"), "finite", id="nan"),
    pytest.param(D("sNaN"), "finite", id="signaling-nan"),
    pytest.param(D("Infinity"), "finite", id="infinity"),
    pytest.param(D("-Infinity"), "finite", id="negative-infinity"),
    pytest.param(0.1, "Decimal or int", id="float"),
    pytest.param(True, "Decimal or int", id="bool"),
    pytest.param("500", "Decimal or int", id="string"),
    pytest.param(None, "Decimal or int", id="none"),
]


@pytest.mark.parametrize("field", ["available", "obligations", "purchase"])
@pytest.mark.parametrize(("bad", "reason"), INVALID)
def test_invalid_amounts_are_rejected_with_the_field_name(
    field: str, bad: object, reason: str
) -> None:
    amounts: dict[str, object] = {"available": 500, "obligations": 350, "purchase": 200}
    amounts[field] = bad

    with pytest.raises(InvalidAmountError) as caught:
        calculate_cash_flow(**amounts)  # type: ignore[arg-type]

    assert caught.value.field == field
    assert reason in caught.value.reason


def test_error_is_a_value_error_and_does_not_repeat_the_value() -> None:
    with pytest.raises(ValueError, match="^purchase must not be negative$"):
        calculate_cash_flow(available=500, obligations=350, purchase=D("-123.45"))


# --- Contract and independence ---------------------------------------------------------


def test_arguments_are_keyword_only() -> None:
    with pytest.raises(TypeError):
        calculate_cash_flow(500, 350, 200)  # type: ignore[misc]


def test_result_is_immutable() -> None:
    result = calculate_cash_flow(available=500, obligations=350, purchase=200)

    with pytest.raises(dataclasses.FrozenInstanceError):
        result.remaining = D("1000000")  # type: ignore[misc]


def test_status_serializes_as_plain_text() -> None:
    assert [s.value for s in CashFlowStatus] == ["surplus", "exact", "shortfall"]


def test_module_uses_only_the_standard_library() -> None:
    """The business logic must not depend on the web framework, database, or LLM."""
    tree = ast.parse(inspect.getsource(cash_flow))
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

    assert imported <= {"dataclasses", "decimal", "enum"}
