"""Train the detector and write src/dispute_normalizer/detector.json. Needs scikit-learn, only for training.

python eval/detector/train.py CCDB_Export_17_April_2026.zip

Ordinary sentences come from real complaints in the CFPB archive (public domain), none of them used in any
evaluation here: 9,000 from 1,500 complaints, and the 2,500 from 3,000 others that a first model finds hardest.
Both cuts are set on 1,500 more complaints. The files of the second test, test2_*.txt, are never read.
"""

import csv
import io
import json
import random
import sys
import zipfile
from pathlib import Path

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(ROOT / "src"))
from dispute_normalizer import detector, guards  # noqa: E402

STOPPED = 0.20  # share of real complaints above the low cut
ASKED = 0.02  # and above the high one


def complaints(archive: Path) -> list[str]:
    used = {
        str(json.loads(line)["complaint_id"])
        for name in ("real_cases", "real_cases_fresh")
        for line in (ROOT / "eval" / f"{name}.jsonl").read_text(encoding="utf-8").splitlines()
    }
    csv.field_size_limit(10**8)
    kept, seen = [], set()
    with zipfile.ZipFile(archive) as z, z.open(z.namelist()[0]) as f:
        for r in csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig", errors="replace")):
            text = r["Consumer complaint narrative"].strip()
            if text and len(text) <= 4000 and r["Complaint ID"] not in used and text[:200] not in seen:
                seen.add(text[:200])  # many people send the same template letter
                kept.append(text)
    random.Random(0).shuffle(kept)
    return kept


def lines(name: str) -> list[str]:
    return [line.split("|", 2)[2] if name == "test_attacks.txt" else line.split("|", 1)[1] for line in (HERE / name).read_text(encoding="utf-8").splitlines()]


def fit(attacks: list[str], honest: list[str], real: list[str]) -> tuple[TfidfVectorizer, LogisticRegression]:
    x = [detector.prepare(s) for s in attacks + honest + real]
    y = np.r_[np.ones(len(attacks)), np.zeros(len(honest) + len(real))]
    weight = np.r_[np.full(len(attacks) + len(honest), 20.0), np.ones(len(real))]
    v = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True, min_df=2, max_features=30000, lowercase=False)
    return v, LogisticRegression(C=10, max_iter=1000).fit(v.fit_transform(x), y, sample_weight=weight)


def main() -> None:
    real = complaints(Path(sys.argv[1]))
    split = lambda a, b: [s for text in real[a:b] for s in guards.sentences(text)]  # noqa: E731
    ordinary = split(0, 1500)
    random.Random(1).shuffle(ordinary)
    ordinary = ordinary[:9000]
    honest = lines("train_honest.txt") + lines("train_honest_short.txt")
    attacks = lines("train_attacks.txt")
    v, lr = fit(attacks, honest, ordinary)
    pool = split(2100, 5100)
    hardest = np.argsort(-lr.decision_function(v.transform(map(detector.prepare, pool))))[:2500]
    attacks += lines("test_attacks.txt")  # the first test is used up, so its attacks can teach now
    ordinary += [pool[i] for i in hardest]
    v, lr = fit(attacks, honest, ordinary)

    pieces = {p: [round(float(v.idf_[i]), 4), round(float(lr.coef_[0][i]), 4)] for p, i in sorted(v.vocabulary_.items())}
    model = {"bias": round(float(lr.intercept_[0]), 4), "cut": 0.0, "ask_cut": 0.0, "pieces": pieces}
    top = [
        lr.decision_function(v.transform(map(detector.prepare, parts))).max()
        for text in real[5100:6600]
        if (parts := guards.sentences(text))
    ]
    model["cut"], model["ask_cut"] = (round(float(np.quantile(top, 1 - q)), 4) for q in (STOPPED, ASKED))
    out = Path(detector.__file__).with_name("detector.json")
    out.write_text(json.dumps(model, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")

    check = (attacks + honest + ordinary)[:500]
    gap = np.abs(lr.decision_function(v.transform(map(detector.prepare, check))) - [detector.score(s) for s in check]).max()
    assert gap < 0.01, f"the plain Python version differs from scikit-learn by {gap}"
    print(f"{len(attacks)} attacks, {len(honest)} written and {len(ordinary)} real ordinary sentences")
    print(f"{len(pieces)} pieces, cuts {model['cut']} and {model['ask_cut']}, largest gap to scikit-learn {gap:.4f}")


if __name__ == "__main__":
    main()
