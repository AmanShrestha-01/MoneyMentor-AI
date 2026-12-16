"""Deterministic calculation endpoints.

``POST /tools/budget`` is stateless: it takes hypothetical amounts, returns the
calculation, and stores and logs nothing. It needs no identity because it touches no
user data. Once authentication exists it will require a session like every other
non-health endpoint (D-021).
"""

from fastapi import APIRouter, HTTPException, status

from app.schemas.budget import BudgetInput, BudgetOutput
from app.tools.budget import InvalidBudgetInputError, calculate_budget

router = APIRouter(prefix="/tools", tags=["tools"])


@router.post("/budget", response_model=BudgetOutput)
def budget(payload: BudgetInput) -> BudgetOutput:
    try:
        result = calculate_budget(
            income_cents=payload.income_cents, expense_cents=payload.expense_cents
        )
    except InvalidBudgetInputError as error:
        # Unreachable while BudgetInput mirrors the tool's rules; kept so a future drift
        # between the two fails as a 422 with the field name, never as a 500.
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=[{"loc": ["body", error.field], "msg": error.reason}],
        ) from error
    return BudgetOutput.from_result(result)
