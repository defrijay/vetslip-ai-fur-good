# Video Walkthrough Script — VetSlip (Target: 2:40)

Record real screen captures (no stock footage, no animated intro) at `390 x 844` mobile browser size (or clean phone recording), speaking in a natural, steady voice. Read short sentences directly.

## 0:00 – 0:15 | The Trust Problem
**Visual:** Hold on a phone screen showing a generic urgent rescue appeal vs. VetSlip's itemised bill for Oyen.
**Spoken:**
"Imagine you open a rescue link on WhatsApp asking for RM 350. After the 2024 scams that froze shelter bank accounts in Malaysia, most donors hesitate. You cannot tell what your money buys, or if the photo was copied from an old post."

## 0:15 – 1:15 | Rescuer Creates a Bill, Donor Covers One Line
**Visual:** Click **Judge tour → Step 1** (`Toby (demo)` fresh dog photo, publish RM 85 bill). Then click **Step 3** (`Oyen`, tap `Cover FVRCP vaccine (dose 1), RM 45`, enter `Rina`, pick simulated DuitNow QR, show the stamped PNG receipt card and back on Oyen's bill).
**Spoken:**
"VetSlip turns a vet bill into individual RM lines. A rescuer adds a photo and preset items like deworming or vaccination. GPS metadata is stripped on the phone before any check runs. On the donor side, the bill opens immediately with zero ML model download — just 23 kilobytes gzipped. I tap one line, vaccine for RM 45, confirm the simulated DuitNow QR payment, and the line gets stamped with my name and a shareable receipt card for WhatsApp. An atomic database lock stops two donors from ever paying for the same line."

## 1:15 – 1:45 | Catching an Altered Copy + Proof Update
**Visual:** Click **Tour Step 2** (altered cropped/brightened/captioned copy of Oyen → amber side-by-side comparison → submit note → Admin Review Queue). Briefly show **Tour Step 4** (`Demo receipt slip` + after-care angle photo of Oyen).
**Spoken:**
"Now I upload a cropped, brightened, WhatsApp-captioned copy of Oyen's indexed photo. VetSlip catches it and shows both images side by side. It never accuses anyone of fraud — the rescuer can add a note for human review. And passing only means no copy is in our index, never that an appeal is officially verified. After treatment, the rescuer posts the clinic receipt and an after-care photo."

## 1:45 – 2:15 | Model Evidence and One Honest Failure
**Visual:** Show the Kaggle Notebook metrics table (`metrics.json`) and ONNX FP32 vs FP16 vs dynamic INT8 comparison chart/table.
**Spoken:**
"We split 14,652 PetFinder.my pets strictly by RescuerID so no rescuer leaks across train and test. Over half of all listings fall into five lookalike clusters, so we test against hard negatives. On the untouched test set, our two-stage cascade hits 99.4 percent recall at zero observed false positives, versus 61.8 percent for perceptual hashes alone. Scaling to 50,000 real distractors pushes false alarms to 25.8 percent, which is why human review matters. Two honest failures: dynamic INT8 collapsed recall to 50.7 percent, so we picked FP16 at 2.15 megabytes and 1.85 milliseconds on CPU. And global similarity fails on same-clinic receipt templates, scoring just 2.5 percent recall at 1 percent false positive rate."

## 2:15 – 2:35 | Cost Compared With Funds Raised
**Visual:** Show the simple cost table (`$0/month` free tier on Cloudflare Workers + D1 + client-side inference vs low/base/high RM scenarios).
**Spoken:**
"All checks run on the user's device, and donor pages load no model at all. On Cloudflare's free tier, hosting and inference cost zero dollars per 1,000 active users — even paid overflow starts at five dollars a month. Our fundraising lift is still a hypothesis, and the Writeup lays out an eight-week A/B pilot to measure it."

## 2:35 – 2:45 | Close and Link
**Visual:** Clean shot of VetSlip live demo URL, GitHub repo, and Kaggle Notebook link.
**Spoken:**
"Payments here are simulated and clearly labelled. All code is MIT-licensed and ready to try on your phone using the link below. Thanks for watching."
