# Architecture, Money Flow, and Safety Plan — VetSlip

Date: 2026-12-31
Owners: Full-stack engineer, Trust and safety reviewer, Product lead

## Stack Choices (Free Tiers Only, Zero Paid APIs)

| Layer | Choice | One-Line Justification |
|---|---|---|
| Frontend | Vite + TypeScript + Preact | Keeps initial bundle well under 200 KB gzipped for slow 4G Android phones. |
| Static Hosting | Cloudflare Pages (free tier) | Unlimited bandwidth on static assets, global CDN close to Malaysia (SIN/KUL PoPs), zero cold starts. |
| Client-Side ML | Pure JS (SHA-256 + multi-crop `dHash`/`pHash`) + lazy-loaded ONNX Runtime Web WASM | Runs duplicate and continuity checks in the donor/rescuer browser at $0 server GPU cost; donor view loads 0 MB of ML. |
| Shared State API | Cloudflare Workers + D1 SQLite (free tier) | Atomic SQLite transactions prevent double-funding a bill line, with zero idle spin-down and generous free quota. |
| Local Dev & Tests | Node 22 + local SQLite adapter + Playwright/Vitest | Mirrors D1 schema locally so unit, parity, and E2E tests run offline without cloud secrets. |

## Data Model (SQLite / D1 DDL)

```sql
CREATE TABLE appeals (
  id TEXT PRIMARY KEY,
  pet_name TEXT NOT NULL,
  species TEXT NOT NULL CHECK (species IN ('cat', 'dog', 'other')),
  location_label TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN (
    'draft', 'published', 'partly_covered', 'fully_covered',
    'proof_submitted', 'closed', 'flagged', 'disputed', 'expired'
  )),
  payout_mode TEXT NOT NULL CHECK (payout_mode IN ('clinic_direct', 'shelter_registered')),
  currency TEXT NOT NULL DEFAULT 'MYR',
  total_sen INTEGER NOT NULL CHECK (total_sen > 0),
  proof_due_at TEXT,
  is_demo_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE bill_lines (
  id TEXT PRIMARY KEY,
  appeal_id TEXT NOT NULL REFERENCES appeals(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL,
  label TEXT NOT NULL,
  amount_sen INTEGER NOT NULL CHECK (amount_sen > 0),
  status TEXT NOT NULL CHECK (status IN ('open', 'covered', 'expired', 'refunded_sim')),
  covered_by_pledge_id TEXT,
  UNIQUE (appeal_id, sort_order)
);

CREATE TABLE pledges (
  id TEXT PRIMARY KEY,
  appeal_id TEXT NOT NULL REFERENCES appeals(id),
  bill_line_id TEXT NOT NULL UNIQUE REFERENCES bill_lines(id),
  donor_display_name TEXT NOT NULL DEFAULT 'Anonymous',
  payment_method TEXT NOT NULL CHECK (payment_method IN ('duitnow_qr_sim', 'fpx_sim')),
  amount_sen INTEGER NOT NULL CHECK (amount_sen > 0),
  est_gateway_fee_sen INTEGER NOT NULL DEFAULT 0,
  idempotency_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('simulated_paid', 'released_sim', 'refunded_sim')),
  created_at TEXT NOT NULL
);

CREATE TABLE image_fingerprints (
  id TEXT PRIMARY KEY,
  appeal_id TEXT NOT NULL REFERENCES appeals(id),
  role TEXT NOT NULL CHECK (role IN ('pet_photo', 'receipt', 'after_care_photo')),
  sha256_hex TEXT NOT NULL,
  dhash_full_hex TEXT NOT NULL,
  dhash_center_hex TEXT NOT NULL,
  phash_hex TEXT NOT NULL,
  embedding_int8_b64 TEXT,
  thumbnail_data_url TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE proofs (
  id TEXT PRIMARY KEY,
  appeal_id TEXT NOT NULL REFERENCES appeals(id),
  receipt_fingerprint_id TEXT REFERENCES image_fingerprints(id),
  after_care_fingerprint_id TEXT REFERENCES image_fingerprints(id),
  continuity_cosine REAL,
  clinic_note TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE review_flags (
  id TEXT PRIMARY KEY,
  appeal_id TEXT NOT NULL REFERENCES appeals(id),
  matched_fingerprint_id TEXT REFERENCES image_fingerprints(id),
  match_stage TEXT NOT NULL CHECK (match_stage IN ('exact_sha256', 'perceptual_hash', 'embedding_cosine', 'manual')),
  distance_metric REAL,
  rescuer_note TEXT,
  status TEXT NOT NULL CHECK (status IN ('open', 'cleared', 'held', 'rejected')),
  reviewed_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  appeal_id TEXT NOT NULL,
  actor TEXT NOT NULL CHECK (actor IN ('rescuer', 'donor', 'admin', 'system')),
  event_type TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
```

Money is always stored as integer **sen** (`RM 25.00` = `2500`) to avoid floating-point rounding bugs.

## Appeal Lifecycle and Race-Condition Guard

```text
draft -> published -> partly_covered -> fully_covered -> proof_submitted -> closed
                 \         |                 |
                  -> flagged / disputed   expired
```

| Transition | Triggered By | Guard Condition |
|---|---|---|
| `draft -> published` | Rescuer | At least 1 valid bill line; Stage 1+2 check completed with no unresolved match. |
| `draft -> flagged` | System | Exact hash, perceptual hash, or embedding crosses threshold. |
| `flagged -> disputed` | Rescuer | Rescuer attaches explanation note requesting human review. |
| `flagged/disputed -> published` | Admin | Reviewer clears flag after side-by-side inspection. |
| `published -> partly_covered` | Donor | Atomic transaction marks one `bill_line` from `open` to `covered` and inserts unique `pledges` row. |
| `partly_covered -> fully_covered` | Donor | Zero `open` bill lines remain. |
| `partly_covered / fully_covered -> proof_submitted` | Rescuer | Uploads receipt image + optional after-care photo; receipt passes reuse check (or enters review queue). |
| `proof_submitted -> closed` | Admin / System | Proof recorded; simulated payout release logged. |
| `published / partly_covered -> expired` | System | Campaign window closes with open lines remaining; covered lines proceed to clinic/shelter or simulated refund per policy. |

**Preventing double funding:** `bill_lines` update executes inside a single SQLite statement/batch guarded by `WHERE id = ? AND status = 'open'` combined with `UNIQUE(bill_line_id)` on `pledges` and `UNIQUE(idempotency_key)`. A concurrent second donor receives HTTP `409 Conflict` and the refreshed stamped slip.

## Malaysian Payment, Payout, and Regulatory Model

All payments in the demo are **simulated and explicitly labelled**. No real bank account numbers, card numbers, or live gateway keys are requested or stored.

### Reference Payment Gateway Fees (Malaysia, verified Dec 2026)
- **ToyyibPay (Santai non-profit tier):** RM 0.00 consumer FPX fee (settlement up to 10 business days); standard tier RM 1.00 per FPX transaction (1-4 business days). Source: Billplz comparison & ToyyibPay pricing notes.
- **Billplz:** Basic plan (RM 0/month) charges RM 1.25 per consumer FPX transaction; Standard plan (RM 999/year) lowers FPX to RM 0.75; e-wallet/DuitNow QR collections typically ~1.5%. Source: `billplz.com`.
- **DuitNow QR (direct NGO/bank):** Registered NGOs and places of worship can apply for MDR fee exemptions (e.g., via bank/TNG Digital merchant support).
- **Stripe Malaysia (comparison baseline):** ~3% + RM 1.00 FPX and no DuitNow QR support; unsuitable for small RM 25 rescue bills.

### Payout Rules (Production Blueprint)
1. **Direct-to-clinic invoice (preferred):** Funds for covered treatment lines settle directly to a verified vet clinic account against the itemised invoice, preventing frozen personal/shelter bank accounts from freezing donations.
2. **Registered shelter:** Released only to verified ROS/SSM entity accounts with proof upload expected within 14 days of treatment.
3. **Partial goal (missed target):** Because each bill line is discrete (e.g., Deworming RM 25, Vaccine RM 45, Neutering RM 150), covered standalone lines can still be fulfilled while uncovered lines expire cleanly without charging anyone.
4. **Missing proof:** If proof is not submitted by `proof_due_at`, the appeal shows `"Proof overdue"`, pauses new payouts to that rescuer pending admin review, and in a real escrow integration would trigger follow-up or refund policy.

### Malaysian Legal Context & Unresolved Compliance Items
- **House to House and Street Collections Act 1947 (Act 200):** Covers physical door-to-door and street collections in Peninsular Malaysia only; does not explicitly regulate online donation crowdfunding.
- **Entity registration (ROS / SSM CLBG / Trustees Act):** Establishes legal persona and reporting duties, not a blanket public fundraising permit.
- **Tax deductions (LHDN Subsection 44(6)):** Only approved organizations may issue tax-deductible receipts; VetSlip simulated receipts are **not** official tax receipts.
- **Fraud statutes (Penal Code Section 420):** Misappropriating donations or cloning appeals falls under criminal cheating enforcement.
- **Unresolved (requires Malaysian legal counsel before live money):** Whether holding donor funds in interim escrow triggers Bank Negara Malaysia e-money/payment-service licensing; exact dispute/refund SLA for clinic-direct transfers; PDPA 2010 data-retention notice for rescuer contact details and clinic receipts containing names/phone numbers.

## Threat Model and Privacy Controls

| Threat | Mitigation in Prototype & Production Design |
|---|---|
| Stolen/reused pet photos | 2-stage check: SHA-256 + multi-crop `dHash`/`pHash` + quantized vision embedding cosine check against index. Clear disclaimer that passing only means "not found in index". |
| Reused or cropped receipts | Same 2-stage visual index runs on uploaded receipts (`role = 'receipt'`), evaluated on a separate receipt benchmark. Does not claim Photoshop forgery detection. |
| Fake rescuer accounts | Demo requires no login; production blueprint ties appeals to PetFinder.my shelter/rescuer history, clinic invoice verification, and light manual review queue. |
| Bot pledges / spam appeals | Rate limit + hard daily write quota on Workers backend (e.g., max 200 new appeals/day, max 1,000 pledges/day in public demo) + idempotency keys. |
| Race condition on one bill line | Conditional SQL `UPDATE ... WHERE status='open'` + `UNIQUE(bill_line_id)` constraint. |
| XSS / script injection | Strict framework escaping (no raw HTML injection), server-side length/type validation, CSP header (`default-src 'self'`). |
| Oversized or non-image uploads | MIME + magic-byte check, 5 MB recommended / 15 MB hard reject, client-side resize to max 960 px before fingerprinting/upload. |
| EXIF GPS leakage | Re-encoding via HTML Canvas client-side strips all EXIF tags (GPS, camera serial, timestamp) before any bytes leave the device. |
| Secrets exposure | No API keys, DB tokens, or competition images in repo, client bundle, or Notebook. |

## Cost Estimate and Fundraising Hypothesis

*(Final published numbers will pull directly from `metrics.json` and live Cloudflare pricing once ML model size and bundle measurements are finalized in Phase 2/3.)*

- **Hosting & inference cost per 1,000 MAU (target architecture):**
  - Cloudflare Pages (static frontend + cached ONNX model): $0/mo (free tier, unlimited bandwidth).
  - Cloudflare Workers + D1 SQLite: $0/mo within free limits (100k requests/day, 5M D1 rows read/day, 100k writes/day); paid Workers plan overflow starts at $5/mo if scale exceeds free tier.
  - Visual ML inference: **$0.00/1,000 users** (runs on client CPU via WASM; donor views never download the model).
- **Fundraising hypothesis:** Splitting a RM 220 vet bill into discrete RM 25-150 lines with a transparent index check and shareable proof receipt may lift conversion and reduce rescuer WhatsApp follow-up time. **This lift is currently an unmeasured hypothesis.**
- **Planned PetFinder.my A/B pilot design (if adopted):** Randomize eligible medical appeals 50/50 at listing level between standard donation CTA (control) and embedded VetSlip itemised bill + reuse check (treatment) for 8 weeks. Primary metrics: median funds raised per appeal within 14 days, donor conversion rate from link open, and share of appeals receiving post-treatment proof. Secondary guardrail: false-positive flag rate reviewed by admins (target < 1%).
