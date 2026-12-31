-- VetSlip Cloudflare D1 SQLite schema (matches src/server/ledger.ts)
-- Money is stored as integer sen (MYR: RM 25.00 = 2500).

CREATE TABLE IF NOT EXISTS appeals (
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

CREATE TABLE IF NOT EXISTS bill_lines (
  id TEXT PRIMARY KEY,
  appeal_id TEXT NOT NULL REFERENCES appeals(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL,
  label TEXT NOT NULL,
  amount_sen INTEGER NOT NULL CHECK (amount_sen > 0),
  status TEXT NOT NULL CHECK (status IN ('open', 'covered', 'expired', 'refunded_sim')),
  covered_by_pledge_id TEXT,
  UNIQUE (appeal_id, sort_order)
);

CREATE TABLE IF NOT EXISTS pledges (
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

CREATE TABLE IF NOT EXISTS image_fingerprints (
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

CREATE TABLE IF NOT EXISTS proofs (
  id TEXT PRIMARY KEY,
  appeal_id TEXT NOT NULL REFERENCES appeals(id),
  receipt_fingerprint_id TEXT REFERENCES image_fingerprints(id),
  after_care_fingerprint_id TEXT REFERENCES image_fingerprints(id),
  continuity_cosine REAL,
  clinic_note TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS review_flags (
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

CREATE TABLE IF NOT EXISTS audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  appeal_id TEXT NOT NULL,
  actor TEXT NOT NULL CHECK (actor IN ('rescuer', 'donor', 'admin', 'system')),
  event_type TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_bill_lines_appeal ON bill_lines (appeal_id);
CREATE INDEX IF NOT EXISTS idx_fingerprints_role ON image_fingerprints (role);
CREATE INDEX IF NOT EXISTS idx_flags_status ON review_flags (status);
CREATE INDEX IF NOT EXISTS idx_appeals_created ON appeals (created_at);
