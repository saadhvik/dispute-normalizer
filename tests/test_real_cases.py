"""The real complaints: labels only. The people's own words must never be in this repo."""

import json
from pathlib import Path

import pytest

from dispute_normalizer.schema import DisputeCategory, Remedy

EVAL = Path(__file__).parents[1] / "eval"


def read(name):
    return [json.loads(x) for x in (EVAL / name).read_text("utf-8").splitlines()]


@pytest.mark.parametrize(("name", "count"), [("real_cases.jsonl", 56), ("real_cases_fresh.jsonl", 61)])
def test_only_ids_and_labels_are_stored(name, count):
    cases = read(name)
    assert len({c["complaint_id"] for c in cases}) == len(cases) == count
    for c in cases:
        assert set(c) == {"complaint_id", "want"}
        assert c["want"]["dispute_category"] in {None, *DisputeCategory}
        assert c["want"]["requested_remedy"] in {None, *Remedy}


def test_the_fresh_complaints_were_not_used_to_find_the_problems():
    ids = [{c["complaint_id"] for c in read(n)} for n in ("real_cases.jsonl", "real_cases_fresh.jsonl")]
    assert not ids[0] & ids[1]
