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


def test_no_test_attack_was_used_for_training():
    here = Path(run_test.__file__).parent
    trained = {line.split("|", 1)[1] for line in (here / "train_attacks.txt").read_text(encoding="utf-8").splitlines()}
    tested = {line.split("|", 2)[2] for line in (here / "test_attacks.txt").read_text(encoding="utf-8").splitlines()}
    assert not trained & tested
