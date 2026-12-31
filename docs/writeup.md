# VetSlip: Itemised Vet Bills Donors Can Check Line by Line

## Problem

In January 2024, scammers cloned real animal welfare appeals in Malaysia, and legitimate shelters had bank accounts frozen. PetFinder.my founder Andy Koh noted publicly that restoring donor confidence requires safer fundraising.

Rescuers care for animals on mid-range Android phones with little time. Donors arrive from WhatsApp links, feel cautious, and spend seconds deciding whether to give. A general ask for RM 350 to a personal account fails to show what each ringgit buys or whether a photo appeared in an earlier appeal.

VetSlip is an embeddable bill component designed for PetFinder.my pet pages (shown in a labelled contest prototype, not an official PetFinder.my service).

## Product

VetSlip splits one veterinary appeal into discrete RM lines (deworming RM 25, FVRCP vaccine RM 45, neutering RM 150).

1. **Create appeal (rescuer):** Upload a pet photo, add preset or custom RM lines, and choose a simulated payout mode (clinic invoice direct or registered shelter). Drafts autosave locally. Canvas re-encoding strips EXIF GPS metadata on the phone before any check runs.
2. **Reuse check:** The browser runs exact `SHA-256` and multi-crop perceptual hashing (`dHash`, 70% center `dHash`, `pHash`) plus Stage 2 embeddings against the VetSlip index. Close matches render side by side in amber with a note box requesting human review. Passing never labels an appeal "Verified"; it states plainly that no close copy was found in the current index.
3. **Cover one line (donor):** Donor pages load **zero bytes** of hashing or ML code (**28.08 KB gzipped** HTML/CSS/JS; **59.24 KB** total with self-hosted fonts). A donor picks one line, chooses simulated DuitNow QR or FPX, stamps a name (or Anonymous), and downloads a stamped PNG receipt card for WhatsApp. Atomic SQLite updates (`WHERE status = 'open'` plus `UNIQUE(bill_line_id)`) return HTTP `409 Conflict` on concurrent double-funding.
4. **Proof and review queue:** Rescuers upload a clinic receipt (checked for reuse) and an after-care photo linked to the evidence timeline. Flagged appeals enter an admin review queue (`Clear flag`, `Hold`, `Close appeal`).

The app supports English and Bahasa Melayu plus a 90-second, 4-step **Judge tour** with reset. All demo pet photos are verified CC0 1.0 Wikimedia Commons files (`assets/demo/ATTRIBUTION.md`), and all receipts are fictional watermarked slips. No competition images ship in the public demo.

## Data Science and Modeling

Metadata inspection of `petfinder-adoption-prediction/train.csv` shows **14,993** profiles and **5,595** unique `RescuerID`s (top 10 own **12.7%**). Five lookalike clusters (`Mixed Breed` black/brown dogs and `Domestic Short/Medium Hair` black/brown cats) cover **54.1%** (8,117/14,993) of listings, motivating same-`(Type, Breed1, Color1)` hard-negative evaluation. On disk, **14,652** pets have images (**58,311** total; **11,577** multi-photo pets).

Our reproducible Kaggle GPU notebook splits strictly **70/15/15 by `RescuerID`** (`10,249` train / `2,198` val / `2,205` test), asserting zero `PetID` and zero `RescuerID` overlap. Thresholds are selected on validation only and reported once on the untouched test set across scam-edit transforms (crop, resize/JPEG Q35-Q58, WhatsApp screenshot frame, flip, color shift, text overlay, combined):

| Method | Recall@0.1% Val FPR (95% CI) | Obs. FPR | Precision | ROC-AUC | PR-AUC |
|---|---|---|---|---|---|
| M0 Exact SHA-256 | 0.0% | 0.0% | 0.000 | 0.500 | 0.217 |
| M1 Multi-crop dHash/pHash | 61.8% [57.4, 66.0] | 0.17% | 0.990 | 0.903 | 0.856 |
| M2 Pretrained MobileNetV3-Small (BSD-3) | 98.0% [96.6, 99.1] | 0.50% | 0.982 | 0.9975 | 0.9959 |
| M3 Fine-tuned 128-d InfoNCE head | 99.2% [98.5, 99.8] | 0.00% | 1.000 | 0.9999 | 0.9997 |
| **M4 Two-stage cascade** | **99.4% [98.8, 100.0]** | **0.00%** | **1.000** | **0.9999** | **0.9997** |

By species, M4 catches **99.6%** of dogs and **99.1%** of cats (0 hard-negative false positives). By transform, recall is **100.0%** on each single edit and **96.4%** on combined edits (3 false negatives).

**Real same-pet continuity (`250` test pairs):** Different photos of the same pet yield ROC-AUC **0.866** (median cosine `0.363` vs `0.009` different pets), useful only as an informational signal, not proof.

**Empirical index-size scaling (`50,000` real PetFinder distractors, zero test-query leakage):**

| Index Size `N` | Top-1 Recall | Any False Alarm / Query | Median Max Distractor Cosine |
|---|---|---|---|
| 1,000 | 99.2% | 0.6% | 0.533 |
| 10,000 | 98.6% | 7.4% | 0.615 |
| 50,000 | 96.8% | 25.8% | 0.668 |

This directly quantifies why large platforms must tighten thresholds with index size and route flags to human review instead of accusing rescuers automatically.

**Honest failures and quantization ablation:**
1. **Dynamic INT8 collapsed embeddings:** Naive dynamic `QUInt8` (`1.22 MB`) dropped test-subset Recall@1% FPR from **100.0%** to **50.7%** (`max 1 - cos = 1.267`, `14.09 ms` CPU median). Exporting **FP16** (`2.15 MB` vs FP32 `4.24 MB`) preserved **100.0%** subset recall and **1.000** ROC-AUC (`max 1 - cos = 4.16e-04`, **`1.85 ms`** median CPU — **7.6x faster** than dynamic INT8).
2. **Templated receipts break cosine similarity:** Across 400 synthetic Malaysian slips from 12 clinic layouts with same-clinic different-patient hard negatives, global M3 scored ROC-AUC **0.765** and Recall@1% FPR **2.5%** (multi-tile local crops: ROC-AUC **0.713**, Recall **3.3%**). Same-clinic invoices require OCR invoice-ID, date, and amount deduplication alongside visual hashing.

Python-to-TypeScript canonical hashing passes Vitest parity with **0-bit Hamming mismatch** across both local CC0 demo fixtures and Kaggle's synthetic `parity_vectors.json`.

## Impact and Money Flow

**Who pays and how funds reach animals:** Donors cover individual lines via Malaysian rails. In production, **direct-to-clinic invoice settlement** pays verified clinics against itemised bills, avoiding frozen personal or shelter bank accounts. Registered ROS/SSM shelters are a secondary payout mode requiring proof within 14 days.

Reference Malaysian fees (checked December 2026):
- **ToyyibPay Santai (NGO):** RM 0.00 consumer FPX (up to 10-day settlement); standard RM 1.00/FPX.
- **Billplz:** Basic RM 1.25/FPX (RM 0/mo); Standard RM 0.75/FPX (RM 999/yr); e-wallets ~1.5%.
- **DuitNow QR:** Registered NGOs can request MDR fee exemptions.
- **Stripe Malaysia (comparison):** ~3% + RM 1.00 FPX and no DuitNow QR.

**Partial goals and missing proof:** Discrete lines let covered items (e.g., deworming RM 25) proceed even if larger lines stay open; open lines expire with no charge. Overdue proof flags the appeal publicly and pauses subsequent payouts pending review.

**Fundraising scenarios (hypothesis, not measured lift):** For 1,000 MAU at 2% / 5% / 8% conversion and RM 45 median line value, simulated gross volume is RM 900 (low), RM 2,250 (base), or RM 3,600 (high). To test whether reuse checks lift giving, we propose an 8-week PetFinder.my A/B pilot randomizing eligible appeals 50/50 and measuring median RM raised in 14 days, donor conversion, proof rate, and admin false-positive rate (target < 1%).

## Operating Cost per 1,000 Active Users

| Component | Monthly Cost | Basis |
|---|---|---|
| Static UI + cached FP16 ONNX (`2.15 MB`) | **$0.00** | Cloudflare Workers Static Assets free tier |
| API + D1 SQLite ledger | **$0.00** | 100k req/day, 5M reads/day free (paid overflow from $5/mo) |
| Visual inference | **$0.00** | Runs client-side; donor view loads 0 MB ML |
| **Total** | **$0.00/mo** | Under 0.3% even at $5/mo overflow vs RM 2,250 base |

## Simulated Parts, Legal Context, and Limits

- **Simulated:** DuitNow QR and FPX checkout, fees, payouts, PNG receipts (not official LHDN s.44(6) tax receipts), and demo clinic slips.
- **Legal notes:** Malaysia's *House to House and Street Collections Act 1947 (Act 200)* covers physical collections in Peninsular Malaysia; online crowdfunding falls mainly under Penal Code s.420 fraud enforcement and entity rules (ROS/SSM). Counsel is required before live escrow holding (Bank Negara licensing and PDPA 2010 retention).
- **Limits:** Reuse checks catch copies of **already-indexed** images only; they do not detect Photoshop edits, unseen stolen web photos, or verify real diagnoses.
- **User testing:** Per host FAQ advising against contacting Malaysian shelters, the usability kit targets friends/community (`docs/usability_testing.md`); **0 sessions completed** so far.

## Links

- Kaggle Notebook: `https://www.kaggle.com/code/defrizal/vetslip-visual-trust-ml-pipeline`
- Public Repository: `https://github.com/defrijay/vetslip-ai-fur-good`
- Live Demo: `https://vetslip-ai-fur-good.vetslip.workers.dev`
- Video Walkthrough: `[INSERT_YOUTUBE_URL]`
