"""Runs the versioned development scenario dataset as part of pytest (deterministic)."""

import pytest

from app.evals.runner import DEFAULT_DATASET, evaluate_case, run_dataset

DATASET, _ = run_dataset(DEFAULT_DATASET)


def test_dataset_is_labelled_fictional_development_data() -> None:
    assert DATASET["split"] == "development"
    assert "FICTIONAL" in DATASET["notice"]
    ids = [case["id"] for case in DATASET["cases"]]
    assert len(ids) == len(set(ids))


@pytest.mark.parametrize("case", DATASET["cases"], ids=lambda case: case["id"])
def test_scenario(case: dict) -> None:
    result = evaluate_case(case)

    assert result.passed, result.failures
