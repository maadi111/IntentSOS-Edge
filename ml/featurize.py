# -*- coding: utf-8 -*-
"""Text featurizer shared (line for line) by training and the app.

The TypeScript twin lives in app/src/ml/featurize.ts. A golden-file test
(ml/out/golden.json -> app/scripts/parity.ts) checks both produce identical vectors,
so whatever is learned here behaves the same on the phone.

Pipeline: normalise -> tokens -> word unigrams + bigrams + char 2-4 grams per token
-> sublinear tf * smoothed idf -> L2 norm. Features unseen in training are dropped.
"""
import math
import re
import unicodedata
from collections import Counter

_URDU_MAP = {
    "ي": "ی", "ى": "ی", "ئ": "ئ", "ك": "ک", "ة": "ہ", "ۃ": "ہ", "ە": "ہ", "ھ": "ہ",
    "ۂ": "ہ", "ۓ": "ے",
}
_DIGITS = {ord(c): str(i) for i, c in enumerate("٠١٢٣٤٥٦٧٨٩")}
_DIGITS.update({ord(c): str(i) for i, c in enumerate("۰۱۲۳۴۵۶۷۸۹")})
_STRIP = re.compile("[ً-ٰٟۖ-ۭـ‌‍‎‏]")


def normalize(text: str) -> str:
    t = unicodedata.normalize("NFKC", text).lower()
    t = _STRIP.sub("", t)
    t = "".join(_URDU_MAP.get(c, c) for c in t)
    t = t.translate(_DIGITS)
    out = []
    for c in t:
        cat = unicodedata.category(c)
        out.append(c if cat[0] in ("L", "N") else " ")
    return " ".join("".join(out).split())


def features(text: str):
    toks = normalize(text).split(" ") if normalize(text) else []
    feats = []
    for t in toks:
        feats.append("w:" + t)
    for a, b in zip(toks, toks[1:]):
        feats.append("b:" + a + " " + b)
    for t in toks:
        padded = " " + t + " "
        chars = list(padded)
        for n in (2, 3, 4):
            for i in range(len(chars) - n + 1):
                feats.append("c:" + "".join(chars[i:i + n]))
    return feats


class Vectorizer:
    def __init__(self, min_df=2, max_features=None):
        self.min_df = min_df
        self.max_features = max_features
        self.index = {}
        self.names = []
        self.idf = []

    def fit(self, texts):
        df = Counter()
        for t in texts:
            df.update(set(features(t)))
        items = [(f, c) for f, c in df.items() if c >= self.min_df]
        items.sort(key=lambda x: (-x[1], x[0]))
        if self.max_features:
            items = items[: self.max_features]
        items.sort(key=lambda x: x[0])
        n = len(texts)
        self.names = [f for f, _ in items]
        self.index = {f: i for i, f in enumerate(self.names)}
        self.idf = [math.log((1 + n) / (1 + c)) + 1.0 for _, c in items]
        return self

    def transform_one(self, text):
        counts = Counter(f for f in features(text) if f in self.index)
        vec = {}
        for f, c in counts.items():
            i = self.index[f]
            vec[i] = (1.0 + math.log(c)) * self.idf[i]
        norm = math.sqrt(sum(v * v for v in vec.values()))
        if norm > 0:
            vec = {i: v / norm for i, v in vec.items()}
        return vec

    def transform(self, texts):
        import numpy as np
        from scipy.sparse import csr_matrix
        rows, cols, vals = [], [], []
        for r, t in enumerate(texts):
            for i, v in self.transform_one(t).items():
                rows.append(r); cols.append(i); vals.append(v)
        return csr_matrix((np.array(vals, dtype=np.float64), (rows, cols)), shape=(len(texts), len(self.names)))
