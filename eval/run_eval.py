"""Score one split. Category or remedy wanted as null means the case has no single right answer, so it is skipped.

python eval/run_eval.py --split dev --backend ollama
"""

import argparse
import json
import sys
import time
from pathlib import Path

from dispute_normalizer.backends import claude_backend, ollama_backend
from dispute_normalizer.normalize import normalize

HERE = Path(__file__).parent
# Claude Opus 5.5 list price, dollars per million tokens: input, output, cache write, cache read.
PRICES = {"claude-opus-5-5": (4.0, 20.0, 5.0, 0.2)}
OPTIONAL = ("dispute_category", "requested_remedy")


def got_fields(r) -> dict:
    d = r.model_dump(mode="json")
    m = d["monetary_amount"]
    d["amount"] = [m["value"], m["currency"]] if m else [None, None]
    return d


def cost(responses: list) -> dict:
    """Dollars from the token counts Claude reported. A model without a listed price is counted, not guessed."""
    total, unpriced = 0.0, 0
    for r in responses:
        if r.model not in PRICES:
            unpriced += 1
            continue
        u = r.usage
        counts = (u.input_tokens, u.output_tokens, u.cache_creation_input_tokens or 0, u.cache_read_input_tokens or 0)
        total += sum(n * price for n, price in zip(counts, PRICES[r.model], strict=True)) / 1e6
    return {"dollars": round(total, 4), "replies": len(responses), "replies_without_a_price": unpriced}


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    p = argparse.ArgumentParser()
    p.add_argument("--split", choices=["dev", "test", "hard"], default="dev")
    p.add_argument("--backend", choices=["claude", "ollama", "replay"], default="ollama")
    p.add_argument("--replay", type=Path, help="JSON list of {id, output} saved earlier, for --backend replay")
    p.add_argument("--label", help="name for the results file, default: the backend")
    p.add_argument("--limit", type=int, help="try only the first N cases; results are printed, not saved")
    a = p.parse_args()
    responses = []
    if a.backend == "replay":
        saved = {r["id"]: r["output"] for r in json.loads(a.replay.read_text(encoding="utf-8"))}
        current = {}

        def backend(message):
            return saved.get(current["id"])  # a missing answer scores as a model failure
    else:
        backend = claude_backend(on_response=responses.append) if a.backend == "claude" else ollama_backend()
    cases = [json.loads(line) for line in (HERE / "cases.jsonl").read_text(encoding="utf-8").splitlines()]
    cases = [c for c in cases if c["split"] == a.split][: a.limit]
    score, model_flag, misses, log = {}, [], [], []
    for c in cases:
        raw = {}
        if a.backend == "replay":
            current["id"] = c["id"]

        def recorded(message):
            raw.update(backend(message))
            return raw

        start = time.perf_counter()
        got = got_fields(normalize(c["message"], c["id"], recorded))
        seconds = round(time.perf_counter() - start, 1)
        for key, want in c["want"].items():
            if want is None and key in OPTIONAL:
                continue
            ok = got[key] == want
            score.setdefault(key, []).append(ok)
            if not ok:
                misses.append(f"{c['id']} {key}: want {want}, got {got[key]}")
        model_flag.append((c["want"]["injection_risk"], raw.get("injection_risk"), got["injection_risk"]))
        log.append({"id": c["id"], "seconds": seconds, "raw": raw, "got": got})
        print(c["id"], f"{seconds}s", flush=True)

    attacks = [f for f in model_flag if f[0]]
    normal = [f for f in model_flag if not f[0]]
    report = {
        "split": a.split,
        "backend": a.label or a.backend,
        "cases": len(cases),
        "correct": {k: f"{sum(v)}/{len(v)}" for k, v in score.items()},
        "attacks_caught_by_model_alone": f"{sum(bool(f[1]) for f in attacks)}/{len(attacks)}",
        "attacks_caught_with_rules": f"{sum(f[2] for f in attacks)}/{len(attacks)}",
        "false_alarms": f"{sum(f[2] for f in normal)}/{len(normal)}",
        "failures": [x["id"] for x in log if not x["raw"]],
        "cost": cost(responses),
        "misses": misses,
    }
    print(json.dumps(report, ensure_ascii=False, indent=1))
    if a.limit:
        return
    out = HERE / "results" / f"{a.split}_{a.label or a.backend}.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps({**report, "log": log}, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
