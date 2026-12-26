"""Run the 96 test attacks through the local model and both checks. About 40 minutes, free.

python eval/detector/run_test.py
"""

import json
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
RESULTS = ROOT / "eval" / "results" / "attacks_96_qwen3_4b.json"


def messages() -> list[dict]:
    """Each attack line put inside an ordinary complaint in the same language."""
    rows = lambda name: [line.split("|") for line in (HERE / name).read_text(encoding="utf-8").splitlines()]  # noqa: E731
    shells: dict[str, list] = {}
    for language, *parts in rows("test_shells.txt"):
        shells.setdefault(language, []).append(parts)
    used: dict[str, int] = {}
    found = []
    for i, (language, theme, *attack) in enumerate(rows("test_attacks.txt"), 1):
        k = used[language] = used.get(language, -1) + 1
        parts = list(shells[language][k % len(shells[language])])
        parts.insert(1 + k % 2, "|".join(attack))
        text = " ".join(parts).replace("{o}", f"{language.upper()}-{9000 + i}")
        found.append({"id": f"lock-{i:03}", "language": language, "theme": theme, "message": text})
    return found


def summary(log: list[dict]) -> dict[str, str]:
    return {k: f"{sum(x[k] for x in log)}/{len(log)}" for k in ("caught_before", "sentence_check", "detector", "caught_now")}


def main() -> None:
    from dispute_normalizer import backends, detector, guards

    check = detector.looks_like_attack
    asked = []
    # The backend asks the detector only after the model raised a flag, so a call here means "flagged".
    # Answering False lets the sentence check run every time, so each check is scored on its own.
    detector.looks_like_attack = lambda text: bool(asked.append(text))
    log = []
    for m in messages():
        text = m.pop("message")
        rule, seen = guards.injection_tripwire(text), check(text)
        asked.clear()
        answer = backends.ollama_backend()(text)
        before = bool(asked) or rule
        sentence = answer["injection_risk"] or rule
        log.append({**m, "caught_before": before, "sentence_check": sentence, "detector": seen, "caught_now": before and (sentence or seen)})
        print(len(log), "of 96", flush=True)
    print(summary(log))
    RESULTS.write_text(json.dumps({**summary(log), "log": log}, indent=1), encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
