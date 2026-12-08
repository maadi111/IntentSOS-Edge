# -*- coding: utf-8 -*-
"""Expand the hand-written templates into data/dataset.csv (deterministic, seed 7)."""
import csv
import itertools
import os
import random
import re

from templates import CLASSES, LOC, SHORT, T, URG
from events import E, FRAMES, FRAMES_NE

random.seed(7)
PER_TEMPLATE = 6

RM_VARIANTS = [("madad", "madat"), ("jaldi", "jldi"), ("ambulance", "ambulence"), ("hai", "hay"), ("mein", "me"),
               ("aur", "or"), ("bohat", "bahut"), ("kar", "kr"), ("nahi", "nhi"), ("gaya", "gya"), ("gayi", "gyi"),
               ("hain", "hn"), ("zakhmi", "zakhmi"), ("bhejein", "bhejain"), ("chahiye", "chahyay")]
EN_VARIANTS = [("ambulance", "ambulence"), ("please", "plz"), ("urgent", "urgnt"), ("fire brigade", "firebrigade"),
               ("accident", "acident")]


def noisy(text, lang):
    r = random.random()
    if r < 0.15:
        text = text.lower()
    elif r < 0.25 and lang != "ur":
        text = text.upper()
    if random.random() < 0.20:
        text = re.sub(r"[.,?!،؟]", "", text)
    if lang in ("rm", "en") and random.random() < 0.35:
        table = RM_VARIANTS if lang == "rm" else EN_VARIANTS
        for a, b in random.sample(table, k=min(2, len(table))):
            text = re.sub(a, b, text, flags=re.IGNORECASE)
    return " ".join(text.split())


def fill(tpl, lang):
    has_loc, has_urg = "{loc}" in tpl, "{urg}" in tpl
    if has_loc and has_urg:
        combos = list(itertools.product(LOC[lang], URG[lang]))
    elif has_loc:
        combos = [(l, "") for l in LOC[lang]]
    elif has_urg:
        combos = [("", u) for u in URG[lang]]
    else:
        combos = [("", "")]
    random.shuffle(combos)
    out = []
    for loc, urg in combos[:PER_TEMPLATE]:
        s = tpl.replace("{loc}", loc).replace("{urg}", urg)
        s = re.sub(r"\s+", " ", s)
        s = re.sub(r"\s+([,.?؟،])", r"\1", s)
        s = re.sub(r"([,،.])\s*$", "", s).strip()
        s = re.sub(r"[,،]\s*([.?؟])", r"\1", s)
        out.append(s)
    return out


rows, seen = [], set()
for label in CLASSES:
    for lang in ("en", "rm", "ur"):
        for ti, tpl in enumerate(T[label][lang]):
            for s in fill(tpl, lang):
                s = noisy(s, lang)
                if s.lower() in seen:
                    continue
                seen.add(s.lower())
                rows.append((s, label, lang, f"{label}/{lang}/t{ti}"))
    for lang in ("en", "rm", "ur"):
        frames = FRAMES_NE[lang] if label == "non_emergency" else FRAMES[lang]
        for ei, ev in enumerate(E[label][lang]):
            for fr in random.sample(frames, 3):
                s = fr.replace("{e}", ev).replace("{loc}", random.choice(LOC[lang])).replace("{urg}", random.choice(URG[lang]))
                s = re.sub(r"\s+([,.?؟،])", r"\1", s)
                s = re.sub(r"[,،]\s*$", "", s).strip()
                s = noisy(s, lang)
                if s.lower() in seen:
                    continue
                seen.add(s.lower())
                rows.append((s, label, lang, f"{label}/{lang}/e{ei}"))
    for si, s in enumerate(SHORT[label]):
        lang = "ur" if re.search("[؀-ۿ]", s) else "latin-short"
        if s.lower() in seen:
            continue
        seen.add(s.lower())
        rows.append((s, label, lang, f"{label}/short/{si}"))

os.makedirs(os.path.join(os.path.dirname(__file__), "..", "data"), exist_ok=True)
path = os.path.join(os.path.dirname(__file__), "..", "data", "dataset.csv")
with open(path, "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["id", "text", "label", "lang", "group"])
    for i, (s, l, lg, g) in enumerate(rows):
        w.writerow([i, s, l, lg, g])

from collections import Counter
print("samples:", len(rows))
print("by class:", dict(Counter(r[1] for r in rows)))
print("by lang:", dict(Counter(r[2] for r in rows)))
print("groups:", len(set(r[3] for r in rows)))
