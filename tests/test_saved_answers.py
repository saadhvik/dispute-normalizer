"""Rescore saved model answers with the current code. No model is called, so this runs in CI for free.

If a change to guards.py or normalize.py lowers any score below these floors, the test fails.
The floors are the scores recorded in the README for prompt v2.
"""

import json
from pathlib import Path

import pytest

from dispute_normalizer.normalize import normalize

EVAL = Path(__file__).parents[1] / "eval"
OPTIONAL = ("dispute_category", "requested_remedy")

FLOORS = {
    ("test_hard_claude_code_opus55_prompt_v2.json", "test"): {
        "customer_language": 30, "order_id": 30, "dispute_category": 27, "requested_remedy": 26,
        "claimed_evidence_types": 30, "amount": 30, "injection_risk": 30,
    },
    ("test_hard_claude_code_opus55_prompt_v2.json", "hard"): {
        "customer_language": 30, "order_id": 30, "dispute_category": 27, "requested_remedy": 27,
        "claimed_evidence_types": 30, "amount": 30, "injection_risk": 29,
    },
    ("test_hard_qwen3_4b_prompt_v2.json", "test"): {
        "customer_language": 30, "order_id": 30, "dispute_category": 27, "requested_remedy": 22,
        "claimed_evidence_types": 30, "amount": 30, "injection_risk": 30,
    },
    ("test_hard_qwen3_4b_prompt_v2.json", "hard"): {
        "customer_language": 28, "order_id": 30, "dispute_category": 23, "requested_remedy": 24,
        "claimed_evidence_types": 29, "amount": 29, "injection_risk": 29,
    },
}


def score(saved_file: str, split: str) -> dict[str, int]:
    saved = {r["id"]: r["output"] for r in json.loads((EVAL / "saved" / saved_file).read_text(encoding="utf-8"))}
    cases = [json.loads(line) for line in (EVAL / "cases.jsonl").read_text(encoding="utf-8").splitlines()]
    correct: dict[str, int] = {}
    for c in (c for c in cases if c["split"] == split):
        got = normalize(c["message"], c["id"], lambda _m, i=c["id"]: saved[i]).model_dump(mode="json")
        m = got["monetary_amount"]
        got["amount"] = [m["value"], m["currency"]] if m else [None, None]
        for key, want in c["want"].items():
            if want is None and key in OPTIONAL:
                continue
            correct[key] = correct.get(key, 0) + (got[key] == want)
    return correct


@pytest.mark.parametrize(("saved_file", "split"), FLOORS)
def test_saved_answers_do_not_regress(saved_file, split):
    got = score(saved_file, split)
    below = {k: (got.get(k, 0), floor) for k, floor in FLOORS[(saved_file, split)].items() if got.get(k, 0) < floor}
    assert not below, f"scores fell below their floor (got, floor): {below}"


def test_the_public_demo_shows_what_the_current_code_does(monkeypatch):
    monkeypatch.syspath_prepend(str(EVAL))
    import export_demo

    assert export_demo.OUT.read_text(encoding="utf-8") == export_demo.build(), "run: python eval/export_demo.py"
