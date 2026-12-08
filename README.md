# IntentSOS Edge

Offline, multilingual emergency-intent app. You describe what is happening in English, Urdu or
Roman Urdu; a small classifier running on the phone picks one of seven situations and the app puts
the right helpline one tap away, with a button to text your GPS location to trusted contacts.

Classes: `medical`, `fire`, `crime`, `road_accident`, `disaster`, `personal_safety`, `non_emergency`.

This is a rebuild from scratch of the original project, whose source was lost. It follows the same
design (tf-idf + linear classifier, exported to ONNX, fully on-device) but the dataset and model
are new, so the numbers below are new too.

## Layout

```
data/dataset.csv        2,438 labelled sentences (hand-authored templates and event phrases, 3 languages)
ml/                     dataset builder, featurizer, training, export, golden file
  templates.py          sentence templates per class and language
  events.py             event phrases wrapped in generic frames (the wider pool)
  build_dataset.py      expands both into data/dataset.csv
  featurize.py          normalise -> word 1-2 grams + char 2-4 grams -> sublinear tf-idf -> L2
  train.py              grouped split, model comparison, export, ONNX parity check, golden file
  export_app.py         embeds weights.bin into app/src/ml/weights.ts
app/                    Expo (React Native, TypeScript) app
  src/ml/featurize.ts   line-for-line TypeScript twin of featurize.py
  src/ml/engine.ts      softmax(W x + b) in plain TypeScript
  scripts/parity.ts     checks the TS pipeline against ml/out/golden.json
  assets/model/         model.onnx, vocab.json, weights.bin, meta.json
```

## Run

```bash
# model (optional: the trained files are already in app/assets/model and app/src/ml)
pip install numpy scipy scikit-learn skl2onnx onnx onnxruntime
python3 ml/build_dataset.py && python3 ml/train.py && python3 ml/export_app.py

# app
cd app
npm install
npm run typecheck
npm run parity          # TS vs Python, 318 golden cases
npx expo start          # scan with Expo Go, or press w for web
```

## Results (honest version)

Evaluation uses a **grouped split**: every template or event phrase is its own group, and whole
groups are held out. So the test set is sentence patterns the model never saw, not near-duplicates
of training rows. Shipped model: multinomial logistic regression, 14,673 features.

| | |
|---|---|
| held-out macro F1 | 0.854 (accuracy 0.854, 471 test rows, 145 held-out groups) |
| 5-fold grouped CV macro F1 | 0.805 |
| by language (macro F1) | English 0.94, Urdu 0.80, Roman Urdu 0.79, short Latin phrases 0.72 |
| weakest classes (F1) | crime 0.73, personal_safety 0.74, medical 0.81 |
| real emergencies predicted `non_emergency` | 0.95% of held-out emergencies |
| model size | ONNX 0.51 MB; the app ships vocab.json (0.30 MB) + weights.bin (0.41 MB) |
| ONNX vs scikit-learn | max probability diff 1.5e-7, 100% label agreement |
| TypeScript vs Python | max probability diff 6e-7 over 318 cases (incl. Urdu digits, Arabic letter variants, emoji, empty input) |

What these numbers do and do not mean:

- The dataset is written by hand from templates, not collected from real callers. Real messages are
  messier, so expect lower accuracy in the field than on this test set. A spot check of ten fresh
  sentences I wrote afterwards got all ten right, which is encouraging but not a benchmark.
- The earlier project reported 99.6% F1 on 1,325 samples and a 0.78 MB model. Those figures are
  not comparable to anything here and are not reproduced. This model is 0.51 MB because the
  vocabulary is different.
- To improve it properly: replace `data/dataset.csv` with real, consented, labelled messages
  (columns `id,text,label,lang,group`), keep `group` meaningful so the split stays honest, then
  run `ml/train.py` and `ml/export_app.py`.

## Safety design

- A **Call 1122** button is on every screen regardless of what the classifier says.
- If the model is unsure (top probability under 55%, or none of the words are known), the app
  says so and offers "Call anyway". A prediction of "not an emergency" also keeps a call button.
- Nothing is sent over the network. Location is requested only when you tap "Share my location",
  and the app only opens a pre-filled text message; you press send.
- The helpline list (`app/src/data/helplines.ts`) is bundled for Pakistan: Rescue 1122, Police 15,
  Fire 16, Edhi 115, Motorway Police 130, MoHR 1099, Punjab Women's Helpline 1043, Punjab Child
  Protection Bureau 1121. Verify them locally before relying on them; coverage varies by district.

## Not done / not verified

- **Home-screen widgets** (iOS WidgetKit, Android App Widgets) are not built. They need native code
  and cannot be produced or tested in Expo Go.
- **On-device ONNX**: `model.onnx` is exported and verified in Python, but the app runs the
  equivalent pure-TypeScript linear model so it works in Expo Go and on web. An
  `onnxruntime-react-native` adapter was not written or tested.
- The app was type-checked, exported for web and exercised in a browser at phone size. It has not
  been run on a physical iPhone or Android device, so calls, SMS composer and GPS are untested
  there.
- UI strings in Urdu and Roman Urdu were written by me and should be reviewed by a native speaker.
