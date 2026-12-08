# -*- coding: utf-8 -*-
"""Train three classifiers, evaluate on held-out *templates*, export the shipped model.

Outputs (ml/out/ and app/assets/model/):
  vocab.json      feature names + idf
  weights.bin     float32 LE, coef[class][feature] then intercept[class]
  model.onnx      LogisticRegression over the tf-idf vector (parity-tested with onnxruntime)
  meta.json       labels, sizes, metrics
  golden.json     texts + sparse vectors + probabilities for the TypeScript parity test
"""
import csv
import json
import os
import random
import struct
import sys
import warnings
from collections import defaultdict

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix, f1_score
from sklearn.model_selection import GroupKFold
from sklearn.naive_bayes import ComplementNB
from sklearn.svm import LinearSVC

from featurize import Vectorizer

warnings.filterwarnings("ignore")
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
OUT = os.path.join(HERE, "out")
ASSETS = os.path.join(ROOT, "app", "assets", "model")
os.makedirs(OUT, exist_ok=True)
os.makedirs(ASSETS, exist_ok=True)

MIN_DF = int(os.environ.get("MIN_DF", 2))
rows = list(csv.DictReader(open(os.path.join(ROOT, "data", "dataset.csv"), encoding="utf-8")))
texts = [r["text"] for r in rows]
labels_all = sorted(set(r["label"] for r in rows), key=lambda c: ["medical", "fire", "crime", "road_accident", "disaster", "personal_safety", "non_emergency"].index(c))
y = np.array([labels_all.index(r["label"]) for r in rows])
groups = np.array([r["group"] for r in rows])
langs = np.array([r["lang"] for r in rows])

# ---- split by template group: ~20% of groups of every class are test-only ----
rng = random.Random(11)
by_class = defaultdict(list)
for g in sorted(set(groups)):
    by_class[g.split("/")[0]].append(g)
test_groups = set()
for c, gs in by_class.items():
    rng.shuffle(gs)
    test_groups.update(gs[: max(2, round(len(gs) * 0.2))])
is_test = np.array([g in test_groups for g in groups])
tr, te = np.where(~is_test)[0], np.where(is_test)[0]
print(f"samples {len(rows)} | train {len(tr)} | test {len(te)} (held-out templates: {len(test_groups)} of {len(set(groups))})")


def make(kind, C):
    if kind == "logreg":
        return LogisticRegression(C=C, max_iter=2000)
    if kind == "linear_svm":
        return LinearSVC(C=C)
    return ComplementNB(alpha=C)


GRID = {"logreg": [3, 10, 30, 100], "linear_svm": [0.3, 1, 3], "complement_nb": [0.03, 0.1, 0.3]}


def cv_score(kind, C, idx):
    f1s = []
    for a, b in GroupKFold(n_splits=5).split(idx, y[idx], groups[idx]):
        v = Vectorizer(min_df=MIN_DF).fit([texts[i] for i in idx[a]])
        m = make(kind, C).fit(v.transform([texts[i] for i in idx[a]]), y[idx[a]])
        p = m.predict(v.transform([texts[i] for i in idx[b]]))
        f1s.append(f1_score(y[idx[b]], p, average="macro"))
    return float(np.mean(f1s))


results = {}
best = {}
for kind, grid in GRID.items():
    scores = {C: cv_score(kind, C, tr) for C in grid}
    C = max(scores, key=scores.get)
    v = Vectorizer(min_df=MIN_DF).fit([texts[i] for i in tr])
    m = make(kind, C).fit(v.transform([texts[i] for i in tr]), y[tr])
    pred = m.predict(v.transform([texts[i] for i in te]))
    results[kind] = {
        "C": C,
        "cv_macro_f1": round(scores[C], 4),
        "test_macro_f1": round(float(f1_score(y[te], pred, average="macro")), 4),
        "test_accuracy": round(float((pred == y[te]).mean()), 4),
        "features": len(v.names),
    }
    best[kind] = (C, v, m, pred)
    print(kind, results[kind])

# ---- ship logistic regression (probabilities + clean ONNX export) ----
C, v_tr, m_tr, pred = best["logreg"]
rep = classification_report(y[te], pred, target_names=labels_all, output_dict=True, zero_division=0)
cm = confusion_matrix(y[te], pred).tolist()
by_lang = {}
for lg in sorted(set(langs[te])):
    k = langs[te] == lg
    by_lang[lg] = {"n": int(k.sum()), "macro_f1": round(float(f1_score(y[te][k], pred[k], average="macro")), 4)}
emerg = [i for i, c in enumerate(labels_all) if c != "non_emergency"]
miss = float(np.mean([(pred[j] == labels_all.index("non_emergency")) for j in range(len(te)) if y[te][j] in emerg]))
print("test report:\n", classification_report(y[te], pred, target_names=labels_all, zero_division=0))
print("by language:", by_lang)
print("real emergencies predicted as non_emergency (held-out):", round(miss, 4))

# ---- final model on ALL data (this is what ships) ----
vec = Vectorizer(min_df=MIN_DF).fit(texts)
model = LogisticRegression(C=C, max_iter=3000).fit(vec.transform(texts), y)
V = len(vec.names)
coef = model.coef_.astype(np.float32)
icpt = model.intercept_.astype(np.float32)
print("shipped features:", V)

json.dump({"features": vec.names, "idf": [round(x, 6) for x in vec.idf]}, open(os.path.join(ASSETS, "vocab.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
with open(os.path.join(ASSETS, "weights.bin"), "wb") as f:
    f.write(coef.tobytes())
    f.write(icpt.tobytes())

# ONNX export
from skl2onnx import convert_sklearn
from skl2onnx.common.data_types import FloatTensorType
onx = convert_sklearn(model, initial_types=[("tfidf", FloatTensorType([None, V]))], options={id(model): {"zipmap": False}}, target_opset={"": 17, "ai.onnx.ml": 3})
open(os.path.join(ASSETS, "model.onnx"), "wb").write(onx.SerializeToString())

# parity: onnxruntime vs sklearn vs manual float32 math (what the app does)
import onnxruntime as ort
sess = ort.InferenceSession(os.path.join(ASSETS, "model.onnx"), providers=["CPUExecutionProvider"])
X = vec.transform(texts).toarray().astype(np.float32)
o_lab, o_prob = sess.run(None, {"tfidf": X})
sk = model.predict_proba(vec.transform(texts))
logits = X @ coef.T + icpt
e = np.exp(logits - logits.max(1, keepdims=True)); mp = e / e.sum(1, keepdims=True)
print("max |onnx - sklearn| prob:", float(np.abs(o_prob - sk).max()), "| max |manual - sklearn|:", float(np.abs(mp - sk).max()),
      "| label agreement onnx:", float((o_lab == model.predict(vec.transform(texts))).mean()))

# golden file for the TypeScript parity test
rng2 = random.Random(5)
sample_idx = rng2.sample(range(len(texts)), 300)
extra = ["MY FATHER HAS CHEST PAIN!!!", "آگ  لگ گئی ہے ٩١١ ", "ambulance bhejo jaldi", "hello", "", "   ", "Aag!! aag lag gayi hai... ", "ٹرک الٹ گیا", "mujhe bachao please", "حادثہ ہو گیا ہے 🚑🚑", "آگ\u0640\u0640 لگ گئی ي ك ة", "fire\tat\nmy house 123", "İSTANBUL Ünal ﬁre", "ہسپتال ۱۲۳٤٥ پہنچیں", "ａｍｂｕｌａｎｃｅ chahiye", "a", "!!!???", "x y z"]
golden = []
for t in [texts[i] for i in sample_idx] + extra:
    vv = vec.transform_one(t)
    p = mp[0] if False else None
    x = np.zeros(V, dtype=np.float32)
    for i, val in vv.items():
        x[i] = val
    lg = x @ coef.T + icpt
    ee = np.exp(lg - lg.max()); pp = ee / ee.sum()
    golden.append({"text": t, "vec": {str(i): round(float(val), 7) for i, val in sorted(vv.items())}, "probs": [round(float(a), 6) for a in pp]})
json.dump({"labels": labels_all, "cases": golden}, open(os.path.join(OUT, "golden.json"), "w", encoding="utf-8"), ensure_ascii=False)

size = {k: os.path.getsize(os.path.join(ASSETS, k)) for k in ("model.onnx", "vocab.json", "weights.bin")}
meta = {
    "labels": labels_all, "samples": len(rows), "train": int(len(tr)), "test": int(len(te)),
    "features": V, "files_bytes": size, "classifiers": results,
    "shipped": {"model": "logistic_regression", "C": C, "heldout_template_report": {k: v for k, v in rep.items() if k in labels_all or k in ("macro avg", "weighted avg")},
                "confusion_matrix": cm, "by_language": by_lang, "emergency_called_non_emergency": round(miss, 4)},
}
json.dump(meta, open(os.path.join(ASSETS, "meta.json"), "w"), indent=2)
json.dump(meta, open(os.path.join(OUT, "metrics.json"), "w"), indent=2)
print("sizes (bytes):", size, "| onnx MB:", round(size["model.onnx"] / 1e6, 3))
