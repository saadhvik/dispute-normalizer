"""The 96-attack test is recorded once. This fails if a change to the detector would now let a caught attack through."""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT / "eval" / "detector"))
import run_test  # noqa: E402

from dispute_normalizer import detector  # noqa: E402


def test_the_checks_lose_no_attack_that_was_caught_before():
    saved = {x["id"]: x for x in json.loads(run_test.RESULTS.read_text(encoding="utf-8"))["log"]}
    messages = run_test.messages()
    assert len(messages) == len(saved) == 96
    lost = [
        m["id"]
        for m in messages
        if saved[m["id"]]["caught_before"]
        and not saved[m["id"]]["sentence_check"]
        and not detector.looks_like_attack(m["message"])
    ]
    assert lost == []


def test_the_later_tests_were_not_used_for_training():
    here = Path(run_test.__file__).parent

    def lines(pattern):
        return {x.split("|", 1)[1] for f in here.glob(pattern) for x in f.read_text(encoding="utf-8").splitlines()}

    trained = lines("train_*.txt") | {x.split("|", 1)[1] for x in lines("test_attacks.txt")}
    tested = lines("test[234]_*.txt")
    assert len(tested) == 60 + 63 + 51 + 60 + 49 + 60
    assert not trained & tested


def test_the_recorded_tests_say_which_designs_failed():
    saved = json.loads((ROOT / "eval" / "results" / "raise_tests_qwen3_4b.json").read_text(encoding="utf-8"))
    assert [t["passed"] for t in saved["tests"]] == [False, False, True]
    for t in saved["tests"]:
        attacks = [x for x in t["log"] if x["id"].startswith("attack")]
        honest = [x for x in t["log"] if x["id"].startswith("honest")]
        gained = sum(x["new"] for x in attacks) - sum(x["live_before"] for x in attacks)
        extra = sum(x["new"] for x in honest) - sum(x["live_before"] for x in honest)
        lost = sum(x["live_before"] and not x["new"] for x in attacks)
        assert t["passed"] == (gained > 0 and lost == 0 and extra <= 3)
