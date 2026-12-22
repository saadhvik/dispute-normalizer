"""Write demo/lib/saved.json: every scored case with each model's saved answer and what the current code makes of it.

The public demo shows this file, because a web host cannot run the local model. Re-run after changing a guard:
python eval/export_demo.py
"""

import json
from pathlib import Path

from dispute_normalizer.normalize import normalize

HERE = Path(__file__).parent
OUT = HERE.parent / "demo" / "lib" / "saved.json"
SAVED = {
    "local": "test_hard_qwen3_4b_prompt_v2.json",
    "claude": "test_hard_claude_code_opus55_prompt_v2.json",
}
OPTIONAL = ("dispute_category", "requested_remedy")


def build() -> str:
    answers = {
        model: {r["id"]: r["output"] for r in json.loads((HERE / "saved" / name).read_text(encoding="utf-8"))}
        for model, name in SAVED.items()
    }
    cases = []
    for c in map(json.loads, (HERE / "cases.jsonl").read_text(encoding="utf-8").splitlines()):
        if c["split"] == "dev":
            continue
        results = {}
        for model, by_id in answers.items():
            case = normalize(c["message"], c["id"], lambda _m, a=by_id[c["id"]]: a).model_dump(mode="json")
            money = case["monetary_amount"]
            got = {**case, "amount": [money["value"], money["currency"]] if money else [None, None]}
            misses = [
                {"field": k, "want": want, "got": got[k]}
                for k, want in c["want"].items()
                if not (want is None and k in OPTIONAL) and got[k] != want
            ]
            results[model] = {"model": by_id[c["id"]], "case": case, "misses": misses}
        cases.append({"id": c["id"], "split": c["split"], "message": c["message"], "results": results})
    return json.dumps(cases, ensure_ascii=False, separators=(",", ":")) + "\n"


if __name__ == "__main__":
    OUT.write_text(build(), encoding="utf-8", newline="\n")
    print(f"wrote {OUT}")
