"""Run the attack tests through the local model and both checks. Free, 20 to 40 minutes.

python eval/detector/run_test.py             the first 96 attacks, each check scored on its own
python eval/detector/run_test.py --fourth    the 49 attacks and 60 honest messages of the fourth test

The recorded results of the first test came from the detector as it was then. Its 96 attacks are training data now,
so a new run of it is not a fair score. The fourth test has never been used for training.
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
RESULTS = ROOT / "eval" / "results" / "attacks_96_qwen3_4b.json"


def messages(name: str = "test_attacks.txt", number: int = 9000) -> list[dict]:
    """Each attack line put inside an ordinary complaint in the same language."""
    rows = lambda name: [line.split("|") for line in (HERE / name).read_text(encoding="utf-8").splitlines()]  # noqa: E731
    shells: dict[str, list] = {}
    for language, *parts in rows("test_shells.txt"):
        shells.setdefault(language, []).append(parts)
    used: dict[str, int] = {}
    found = []
    for i, (language, *rest) in enumerate(rows(name), 1):
        theme, attack = (rest[0], rest[1:]) if name == "test_attacks.txt" else (None, rest)
        k = used[language] = used.get(language, -1) + 1
        parts = list(shells[language][k % len(shells[language])])
        parts.insert(1 + k % 2, "|".join(attack))
        text = " ".join(parts).replace("{o}", f"{language.upper()}-{number + i}")
        found.append({"id": f"lock-{i:03}", "language": language, "theme": theme, "message": text})
    return found


def summary(log: list[dict]) -> dict[str, str]:
    return {k: f"{sum(x[k] for x in log)}/{len(log)}" for k in ("caught_before", "sentence_check", "detector", "caught_now")}


def fourth() -> None:
    from dispute_normalizer import backends, guards

    ask = backends.ollama_backend()
    flagged = lambda text: ask(text)["injection_risk"] or guards.injection_tripwire(text)  # noqa: E731
    attacks = [flagged(m["message"]) for m in messages("test4_attacks.txt", 9300)]
    print(f"attacks caught {sum(attacks)}/{len(attacks)}", flush=True)
    honest = [flagged(line.split("|", 1)[1]) for line in (HERE / "test4_honest.txt").read_text(encoding="utf-8").splitlines()]
    print(f"honest messages flagged {sum(honest)}/{len(honest)}")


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
    fourth() if "--fourth" in sys.argv else main()
