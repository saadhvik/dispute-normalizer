"""Score real complaints from the CFPB archive (CC0). Prints and saves scores only, never the complaint text.

python eval/run_real.py CCDB_Export_17_April_2026.zip            the 56 complaints used to find the problems
python eval/run_real.py CCDB_Export_17_April_2026.zip --fresh    the 61 labelled before the fixes were written

Download the archive from the CFPB's "Consumer Complaint Database Narratives Archive" page.
In the case files a field wanted as null has no single right answer and is skipped, except order_id:
the CFPB blanks out every order number, so the right order_id is always null.
"""

import argparse
import csv
import io
import json
import zipfile
from pathlib import Path

from dispute_normalizer.backends import ollama_backend
from dispute_normalizer.normalize import normalize

HERE = Path(__file__).parent


def read_cases(name: str) -> list[dict]:
    return [json.loads(line) for line in (HERE / f"{name}.jsonl").read_text(encoding="utf-8").splitlines()]


def read_messages(archive: Path, ids: set[str]) -> dict[str, str]:
    csv.field_size_limit(10**8)
    with zipfile.ZipFile(archive) as z, z.open(z.namelist()[0]) as f:
        rows = csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig", errors="replace"))
        return {r["Complaint ID"]: r["Consumer complaint narrative"].strip() for r in rows if r["Complaint ID"] in ids}


def fields(case) -> dict:
    d = case.model_dump(mode="json")
    money = d["monetary_amount"]
    return {**d, "amount": [money["value"], money["currency"]] if money else [None, None]}


def score(want: dict, got: dict) -> dict[str, bool]:
    """Field -> right or wrong, for the scored fields only."""
    return {k: got[k] == w for k, w in want.items() if w is not None or k == "order_id"}


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("archive", type=Path)
    p.add_argument("--fresh", action="store_true")
    a = p.parse_args()
    name = "real_cases_fresh" if a.fresh else "real_cases"
    cases = read_cases(name)
    messages = read_messages(a.archive, {c["complaint_id"] for c in cases})
    backend, log = ollama_backend(), []
    for c in cases:
        raw = {}

        def recorded(message, raw=raw):
            raw.update(backend(message))
            return raw

        got = fields(normalize(messages[c["complaint_id"]], c["complaint_id"], recorded))
        log.append(
            {"complaint_id": c["complaint_id"], "right": score(c["want"], got), "got": {k: got[k] for k in c["want"]},
             "gate": got["gate"], "warnings": got["warnings"], "order_quotes_from_model": len(raw.get("order_id_quotes", []))}
        )
        print(len(log), "of", len(cases), flush=True)
    names = list(cases[0]["want"])
    report = {
        "source": a.archive.name,
        "model": "qwen3:4b-instruct",
        "cases": len(cases),
        "correct": {n: f"{sum(x['right'].get(n, False) for x in log)}/{sum(n in x['right'] for x in log)}" for n in names},
    }
    print(json.dumps(report, indent=1))
    out = HERE / "results" / ("real_fresh_qwen3_4b.json" if a.fresh else "real_qwen3_4b.json")
    out.write_text(json.dumps({**report, "log": log}, indent=1), encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
