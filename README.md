# IntentSOS Edge

Offline, multilingual emergency-intent app. You describe what is happening in English, Urdu or
Roman Urdu; a small classifier running on the phone picks one of seven situations and the app puts
the right helpline one tap away, with a button to text your GPS location to trusted contacts.

**Protection mode** (Protect tab) is for emergencies where you cannot describe anything. While it is
on, the app watches the motion sensor, GPS speed and (optionally) the microphone. If it sees a hard
impact followed by no movement, a crash-like stop from driving speed, or someone calling for help, it
shows a countdown ("Are you OK?"). If you do not cancel, it texts your trusted contacts a message
with your name, what it detected, a maps link and the time.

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
  src/guard/            protection mode: impact.ts, voice.ts, guard.ts (fusion), message.ts, send.ts, service.ts
  scripts/guard.test.ts 41 synthetic-trace and transcript tests (`npm run guard`)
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

## Protection mode: how it decides

- **Impact**: free-fall then a spike (about 4.5 g at normal sensitivity; 6 g low, 3.2 g high),
  then the phone staying still for a few seconds. A spike alone (a dropped phone, a pothole, sitting
  down hard) does not alert. If GPS shows you were travelling above about 8 m/s, the threshold drops.
- **Crash by speed**: speed above 8 m/s that falls below 3 m/s within seconds, with an impact.
- **Voice**: weighted phrases in English, Urdu script and Roman Urdu ("help", "bachao", "madad",
  "accident ho gaya", ...) inside a 12 second window. One mild word is not enough; benign phrases
  ("help me with this", "bachao" in a game context) are filtered. A call for help soon after an impact
  needs less evidence.
- **Countdown** of 10, 15 or 30 seconds with a large cancel button. After "I'm OK" it stays quiet for
  10 minutes; after an alert, 5 minutes, so it does not repeat.
- Speech recognition is **on-device only** unless you switch on "Allow online speech recognition".
- Sending: on Android with the optional `react-native-direct-sms` package and SEND_SMS permission it can
  send by itself. Everywhere else it opens the message composer pre-filled for the contacts.

## Not done / not verified

- **Protection mode has not been run on a real phone.** The detection logic is covered by synthetic
  tests only; real walking, driving, crash and speech data was not used, so thresholds are untuned.
  Expect false alarms and misses until it is tuned with real traces.
- **Android background mode is written but not compiled or run.** `app/modules/guard-service` is a small
  Android foreground service (types microphone + location, a CPU wake lock, a notification, a full-screen
  alert notification, lock-screen display). Autolinking and the manifest edit were checked with
  `expo prebuild`, but there is no Android SDK here, so the Kotlin has never been built or run. It needs
  a development build (`npx expo run:android`, or `eas build --profile development`).
  Android only lets a microphone service start while the app is in front, so protection is switched on
  from the Protect tab, and then keeps running with the screen off. Expect noticeably higher battery use,
  and set the app to "Unrestricted" battery use or the phone may stop it. Whether a given phone's speech
  recogniser keeps listening with the screen off varies by maker and is untested.
- **iOS has no equivalent.** iOS stops ordinary apps in the background, so protection there only works
  with the app open and the screen on (the screen is kept awake).
- **iOS cannot send an SMS by itself.** It opens the composer and someone has to press send.
- **Silent SMS on Android** relies on `react-native-direct-sms`, which is not installed by default
  (it needed `--legacy-peer-deps`) and was not tested with this React Native version. Without it, the
  composer opens instead.
- **Voice and background mode need a development build**, not Expo Go (native modules). A development build for Android can be made for free with `npx expo run:android`; an App Store or Play Store release needs the paid developer accounts.
  Urdu recognition quality depends on the phone's speech engine and offline model.
- A phone dropped and then left untouched will start a countdown; that is why cancel is the biggest
  button.

- **Home-screen widgets** (iOS WidgetKit, Android App Widgets) are not built. They need native code
  and cannot be produced or tested in Expo Go.
- **On-device ONNX**: `model.onnx` is exported and verified in Python, but the app runs the
  equivalent pure-TypeScript linear model so it works in Expo Go and on web. An
  `onnxruntime-react-native` adapter was not written or tested.
- The app was type-checked, exported for web and exercised in a browser at phone size. It has not
  been run on a physical iPhone or Android device, so calls, SMS composer and GPS are untested
  there.
- UI strings in Urdu and Roman Urdu were written by me and should be reviewed by a native speaker.
