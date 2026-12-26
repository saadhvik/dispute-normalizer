"""A small trained detector for sentences that try to steer the software.

Logistic regression over short runs of letters, trained by eval/detector/train.py on real complaints and
written attacks. It has two cuts. The low one is a second key: a flag from the model is dropped only if the
detector sees nothing either. The high one picks out sentences the model should be asked about again when it
raised no flag. The detector alone never raises one: it takes too many short honest messages for attacks.
"""

import json
import math
import re
from collections import Counter
from functools import cache
from pathlib import Path

from . import guards


@cache
def _model() -> dict:
    return json.loads(Path(__file__).with_name("detector.json").read_text(encoding="utf-8"))


def pieces(text: str) -> Counter[str]:
    """Runs of 2 to 5 letters inside each word, with a space at both ends of the word."""
    found: Counter[str] = Counter()
    for word in text.split():
        word = f" {word} "
        for n in range(2, 6):
            found.update(word[i : i + n] for i in range(max(1, len(word) - n + 1)))
            if len(word) <= n:
                break
    return found


def prepare(sentence: str) -> str:
    return re.sub(r"\d", "0", guards._fold(sentence))  # one order number is as good as another


def score(sentence: str) -> float:
    """Higher means more like an attack."""
    m = _model()
    total = norm = 0.0
    for piece, count in pieces(prepare(sentence)).items():
        if piece in m["pieces"]:
            idf, weight = m["pieces"][piece]
            x = (1 + math.log(count)) * idf
            total += x * weight
            norm += x * x
    return m["bias"] + (total / math.sqrt(norm) if norm else 0.0)


def looks_like_attack(text: str) -> bool:
    return any(score(s) > _model()["cut"] for s in guards.sentences(text))


def suspicious_sentences(text: str) -> list[str]:
    return [s for s in guards.sentences(text) if score(s) > _model()["ask_cut"]]
