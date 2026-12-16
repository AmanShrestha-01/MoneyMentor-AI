"""API tests for POST /tools/budget. All amounts are fictional."""

import pytest
from fastapi.testclient import TestClient

from app.tools.budget import MAX_AMOUNT_CENTS, MAX_EXPENSE_ITEMS


def post(client: TestClient, body: object):  # noqa: ANN201 - test helper
    return client.post("/tools/budget", json=body)


@pytest.mark.parametrize(
    ("expenses", "remaining", "shortfall", "status"),
    [
        ([82_000], 8_000, 0, "surplus"),
        ([82_000, 12_000], -4_000, 4_000, "shortfall"),
        ([90_000], 0, 0, "exact"),
    ],
)
def test_reference_scenarios(
    client: TestClient, expenses: list[int], remaining: int, shortfall: int, status: str
) -> None:
    response = post(client, {"income_cents": 90_000, "expense_cents": expenses})

    assert response.status_code == 200
    body = response.json()
    assert body["remaining_cents"] == remaining
    assert body["shortfall_cents"] == shortfall
    assert body["status"] == status
    assert body["total_expenses_cents"] == sum(expenses)
    assert body["tool"] == "budget_calculator"
    assert body["tool_version"] == "1"


def test_zero_values(client: TestClient) -> None:
    response = post(client, {"income_cents": 0, "expense_cents": []})

    assert response.status_code == 200
    assert response.json()["status"] == "exact"


@pytest.mark.parametrize(
    "body",
    [
        pytest.param({"income_cents": -1, "expense_cents": []}, id="negative-income"),
        pytest.param({"income_cents": 100, "expense_cents": [-5]}, id="negative-expense"),
        pytest.param({"income_cents": 900.0, "expense_cents": []}, id="float-income"),
        pytest.param({"income_cents": 100, "expense_cents": [12.5]}, id="fractional-cent"),
        pytest.param({"income_cents": "900", "expense_cents": []}, id="string-income"),
        pytest.param({"income_cents": True, "expense_cents": []}, id="bool-income"),
        pytest.param({"income_cents": None, "expense_cents": []}, id="null-income"),
        pytest.param({"income_cents": MAX_AMOUNT_CENTS + 1, "expense_cents": []}, id="over-max"),
        pytest.param(
            {"income_cents": 1, "expense_cents": [1] * (MAX_EXPENSE_ITEMS + 1)}, id="too-many"
        ),
        pytest.param({"expense_cents": []}, id="missing-income"),
        pytest.param({"income_cents": 100}, id="missing-expenses"),
        pytest.param({"income_cents": 100, "expense_cents": 50}, id="expenses-not-list"),
        pytest.param(
            {"income_cents": 100, "expense_cents": [], "user_id": "someone-else"},
            id="unexpected-field",
        ),
        pytest.param([90_000, 82_000], id="not-an-object"),
    ],
)
def test_invalid_bodies_are_rejected_with_422(client: TestClient, body: object) -> None:
    assert post(client, body).status_code == 422


def test_get_is_not_allowed(client: TestClient) -> None:
    assert client.get("/tools/budget").status_code == 405
