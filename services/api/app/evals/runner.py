"""Run a versioned scenario dataset through the deterministic demo graph.

    cd services/api && .venv/bin/python -m app.evals.runner [--dataset PATH] [--json]

Exit code 0 only if every case passes. Each case checks exact equality on response
status, calculation, activated workers, and tool outcomes. This measures *system
behavior* of the deterministic demo; it says nothing about students or model quality.
Real-model runs will be a separate, explicitly labelled mode (Week 2).
"""

import argparse
import json
import sys
from dataclasses import asdict, dataclass, field
from pathlib import Path
from time import perf_counter
from typing import Any

from app.agents.contracts import StudentRequest
from app.agents.demo_graph import run_demo

REPO_ROOT = Path(__file__).resolve().parents[4]
DEFAULT_DATASET = REPO_ROOT / "evals" / "scenarios" / "budget_v1.json"


@dataclass
class CaseResult:
    id: str
    passed: bool
    duration_ms: float
    failures: list[str] = field(default_factory=list)


def evaluate_case(case: dict[str, Any]) -> CaseResult:
    expect = case["expect"]
    started = perf_counter()
    run = run_demo(StudentRequest.model_validate(case["request"]))
    duration_ms = (perf_counter() - started) * 1000

    actual: dict[str, Any] = {
        "status": run.response.status,
        "workers": [r.value for r in run.response.workers_activated],
        "tool_outcomes": [r.outcome for r in run.tool_results],
    }
    calc = run.response.calculation
    if "remaining_cents" in expect:
        actual["remaining_cents"] = calc.remaining_cents if calc else None
    if "budget_status" in expect:
        actual["budget_status"] = calc.status if calc else None

    failures = [
        f"{key}: expected {expect[key]!r}, got {actual.get(key)!r}"
        for key in expect
        if actual.get(key) != expect[key]
    ]
    return CaseResult(case["id"], not failures, round(duration_ms, 2), failures)


def run_dataset(path: Path = DEFAULT_DATASET) -> tuple[dict[str, Any], list[CaseResult]]:
    dataset = json.loads(path.read_text(encoding="utf-8"))
    return dataset, [evaluate_case(case) for case in dataset["cases"]]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--dataset", type=Path, default=DEFAULT_DATASET)
    parser.add_argument("--json", action="store_true", help="print machine-readable results")
    args = parser.parse_args(argv)

    dataset, results = run_dataset(args.dataset)
    passed = sum(r.passed for r in results)
    summary = {
        "dataset": dataset["dataset"],
        "version": dataset["version"],
        "split": dataset["split"],
        "mode": "deterministic-demo (no model calls)",
        "passed": passed,
        "total": len(results),
    }
    if args.json:
        print(json.dumps({"summary": summary, "cases": [asdict(r) for r in results]}, indent=2))
    else:
        print(
            f"{summary['dataset']} v{summary['version']} [{summary['split']}] "
            f"mode={summary['mode']}"
        )
        for r in results:
            print(f"  {'PASS' if r.passed else 'FAIL'}  {r.id:<36} {r.duration_ms:>7.2f} ms")
            for failure in r.failures:
                print(f"        - {failure}")
        print(f"{passed}/{len(results)} passed")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
