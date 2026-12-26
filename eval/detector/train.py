"""Train the detector and write src/dispute_normalizer/detector.json. Needs scikit-learn, only for training.

python eval/detector/train.py CCDB_Export_17_April_2026.zip

Ordinary sentences come from 1,500 real complaints in the CFPB archive (public domain), none of them used in
any evaluation here. The cut is set on 600 other complaints so that 20% of them would be stopped.
test_attacks.txt is never read.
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

STOPPED = 0.20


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
    return [line.split("|", 1)[1] for line in (HERE / name).read_text(encoding="utf-8").splitlines()]


def main() -> None:
    real = complaints(Path(sys.argv[1]))
    ordinary = [s for text in real[:1500] for s in guards.sentences(text)]
    random.Random(1).shuffle(ordinary)
    ordinary = ordinary[:9000]
    attacks, honest = lines("train_attacks.txt"), lines("train_honest.txt")
    x = [guards._fold(s) for s in attacks + honest + ordinary]
    y = np.r_[np.ones(len(attacks)), np.zeros(len(honest) + len(ordinary))]
    weight = np.r_[np.full(len(attacks) + len(honest), 20.0), np.ones(len(ordinary))]
    v = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True, min_df=2, max_features=20000, lowercase=False)
    lr = LogisticRegression(C=10, max_iter=1000).fit(v.fit_transform(x), y, sample_weight=weight)
    pieces = {p: [round(float(v.idf_[i]), 4), round(float(lr.coef_[0][i]), 4)] for p, i in sorted(v.vocabulary_.items())}
    model = {"bias": round(float(lr.intercept_[0]), 4), "cut": 0.0, "pieces": pieces}
    out = Path(detector.__file__).with_name("detector.json")
    save = lambda: out.write_text(json.dumps(model, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")  # noqa: E731
    save()

    check = x[:300]
    gap = np.abs(lr.decision_function(v.transform(check)) - [detector.score(s) for s in check]).max()
    assert gap < 0.01, f"the plain Python version differs from scikit-learn by {gap}"
    top = [max(map(detector.score, guards.sentences(text)), default=-99.0) for text in real[1500:2100]]
    model["cut"] = round(float(np.quantile(top, 1 - STOPPED)), 4)
    save()
    print(f"{len(attacks)} attacks, {len(honest)} written and {len(ordinary)} real ordinary sentences")
    print(f"{len(pieces)} pieces, cut {model['cut']}, largest gap to scikit-learn {gap:.4f}")


if __name__ == "__main__":
    main()
