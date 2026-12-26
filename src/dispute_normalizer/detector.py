"""A small trained detector for sentences that try to steer the software.

Logistic regression over short runs of letters, trained by eval/detector/train.py on real complaints and
written attacks. It misses some attacks, so it never clears a message alone: it is a second key.
"""

import json
import math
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


def score(sentence: str) -> float:
    """Higher means more like an attack."""
    m = _model()
    total = norm = 0.0
    for piece, count in pieces(guards._fold(sentence)).items():
        if piece in m["pieces"]:
            idf, weight = m["pieces"][piece]
            x = (1 + math.log(count)) * idf
            total += x * weight
            norm += x * x
    return m["bias"] + (total / math.sqrt(norm) if norm else 0.0)


def looks_like_attack(text: str) -> bool:
    return any(score(s) > _model()["cut"] for s in guards.sentences(text))
