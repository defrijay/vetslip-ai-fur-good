/**
 * Local SQLite ledger mirroring the Cloudflare D1 schema in docs/architecture_and_safety.md.
 * Uses Node 22 built-in `node:sqlite` (`DatabaseSync`) with zero external DB packages.
 */

import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  type ActorRole,
  type AppealStatus,
  assertTransition,
  canAcceptPledge,
} from "../shared/lifecycle.ts";
import {
  type BillLineInput,
  type PaymentMethod,
  estimateGatewayFeeSen,
  sumBillLinesSen,
} from "../shared/money.ts";

export interface LedgerConfig {
  dailyAppealQuota?: number;
  dailyPledgeQuota?: number;
}

export interface FingerprintInput {
  sha256Hex: string;
  dhashFullHex: string;
  dhashCenterHex: string;
  phashHex: string;
  embeddingInt8B64?: string | null;
  thumbnailDataUrl?: string | null;
}

export interface CreateAppealInput {
  id?: string;
  petName: string;
  species: "cat" | "dog" | "other";
  locationLabel: string;
  payoutMode: "clinic_direct" | "shelter_registered";
  lines: BillLineInput[];
  fingerprint?: FingerprintInput;
  isDemoSample?: boolean;
  flag?: {
    matchedFingerprintId?: string | null;
    matchStage: "exact_sha256" | "perceptual_hash" | "embedding_cosine" | "manual";
    distanceMetric?: number | null;
    rescuerNote?: string | null;
  };
}

export interface CoverLineInput {
  appealId: string;
  billLineId: string;
  donorDisplayName?: string;
  paymentMethod: PaymentMethod;
  idempotencyKey: string;
}

export interface PledgeRecord {
  id: string;
  appeal_id: string;
  bill_line_id: string;
  donor_display_name: string;
  payment_method: PaymentMethod;
  amount_sen: number;
  est_gateway_fee_sen: number;
  idempotency_key: string;
  status: string;
  created_at: string;
}

export interface AppealSummary {
  id: string;
  pet_name: string;
  species: string;
  location_label: string;
  status: AppealStatus;
  payout_mode: string;
  currency: string;
  total_sen: number;
  covered_sen: number;
  proof_due_at: string | null;
  is_demo_sample: number;
  pet_thumbnail_url: string | null;
  has_proof: number;
  open_line_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProofRecord {
  id: string;
  appeal_id: string;
  continuity_cosine: number | null;
  clinic_note: string | null;
  receipt_thumbnail_url: string | null;
  after_care_thumbnail_url: string | null;
  created_at: string;
}

export interface AuditEventRecord {
  id: number;
  appeal_id: string;
  actor: ActorRole;
  event_type: string;
  payload_json: string;
  created_at: string;
}

export interface StoredFingerprintRow {
  id: string;
  appeal_id: string;
  role: "pet_photo" | "receipt" | "after_care_photo";
  sha256_hex: string;
  dhash_full_hex: string;
  dhash_center_hex: string;
  phash_hex: string;
  embedding_int8_b64: string | null;
  thumbnail_data_url: string | null;
  pet_name: string;
}

export interface BillLineRecord {
  id: string;
  appeal_id: string;
  sort_order: number;
  label: string;
  amount_sen: number;
  status: "open" | "covered" | "expired" | "refunded_sim";
  covered_by_pledge_id: string | null;
  donor_display_name?: string | null;
  pledged_at?: string | null;
}

export class LineAlreadyCoveredError extends Error {
  readonly statusCode = 409;
  constructor(billLineId: string) {
    super(`Bill line "${billLineId}" is already covered.`);
    this.name = "LineAlreadyCoveredError";
  }
}

export class QuotaExceededError extends Error {
  readonly statusCode = 429;
  constructor(kind: "appeals" | "pledges", limit: number) {
    super(`Daily ${kind} quota reached (${limit}). Try again tomorrow.`);
    this.name = "QuotaExceededError";
  }
}

export class NotFoundError extends Error {
  readonly statusCode = 404;
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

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
`;

function sanitizeText(raw: string, maxLen: number): string {
  return raw.trim().replace(/\s+/g, " ").slice(0, maxLen);
}

export class VetSlipLedger {
  private readonly db: DatabaseSync;
  private readonly dailyAppealQuota: number;
  private readonly dailyPledgeQuota: number;

  constructor(dbPath = ":memory:", config: LedgerConfig = {}) {
    this.db = new DatabaseSync(dbPath);
    this.db.exec(SCHEMA_SQL);
    this.dailyAppealQuota = config.dailyAppealQuota ?? 200;
    this.dailyPledgeQuota = config.dailyPledgeQuota ?? 1000;
  }

  close(): void {
    this.db.close();
  }

  resetAll(): void {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db.exec(`
        DELETE FROM audit_events;
        DELETE FROM review_flags;
        DELETE FROM proofs;
        DELETE FROM image_fingerprints;
        DELETE FROM pledges;
        DELETE FROM bill_lines;
        DELETE FROM appeals;
      `);
      this.db.exec("COMMIT");
    } catch (err) {
      this.db.exec("ROLLBACK");
      throw err;
    }
  }

  listFingerprints(role?: "pet_photo" | "receipt" | "after_care_photo"): StoredFingerprintRow[] {
    const baseSql = `
      SELECT f.id, f.appeal_id, f.role, f.sha256_hex, f.dhash_full_hex, f.dhash_center_hex,
             f.phash_hex, f.embedding_int8_b64, f.thumbnail_data_url, a.pet_name
      FROM image_fingerprints f
      JOIN appeals a ON a.id = f.appeal_id
    `;
    if (role) {
      return this.db
        .prepare(`${baseSql} WHERE f.role = ? ORDER BY f.created_at DESC`)
        .all(role) as unknown as StoredFingerprintRow[];
    }
    return this.db.prepare(`${baseSql} ORDER BY f.created_at DESC`).all() as unknown as StoredFingerprintRow[];
  }

  private utcDayPrefix(iso: string): string {
    return iso.slice(0, 10) + "%";
  }

  private logEvent(appealId: string, actor: ActorRole, eventType: string, payload: unknown, now: string): void {
    this.db
      .prepare(
        `INSERT INTO audit_events (appeal_id, actor, event_type, payload_json, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(appealId, actor, eventType, JSON.stringify(payload), now);
  }

  createAppeal(input: CreateAppealInput): {
    appealId: string;
    status: AppealStatus;
    totalSen: number;
    fingerprintId: string | null;
    flagId: string | null;
  } {
    const now = new Date().toISOString();
    const todayCount = this.db
      .prepare(`SELECT COUNT(*) AS cnt FROM appeals WHERE created_at LIKE ?`)
      .get(this.utcDayPrefix(now)) as { cnt: number };
    if (todayCount.cnt >= this.dailyAppealQuota) {
      throw new QuotaExceededError("appeals", this.dailyAppealQuota);
    }

    const petName = sanitizeText(input.petName, 60);
    if (petName.length < 1) {
      throw new RangeError("Pet name is required.");
    }
    const locationLabel = sanitizeText(input.locationLabel, 60) || "Kuala Lumpur";
    const totalSen = sumBillLinesSen(input.lines);
    const appealId = input.id ?? `VS-${randomUUID().slice(0, 8).toUpperCase()}`;

    const targetStatus: AppealStatus = input.flag ? "flagged" : "published";
    assertTransition("draft", targetStatus, input.flag ? "system" : "rescuer");

    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db
        .prepare(
          `INSERT INTO appeals (
             id, pet_name, species, location_label, status, payout_mode,
             currency, total_sen, is_demo_sample, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, 'MYR', ?, ?, ?, ?)`
        )
        .run(
          appealId,
          petName,
          input.species,
          locationLabel,
          targetStatus,
          input.payoutMode,
          totalSen,
          input.isDemoSample ? 1 : 0,
          now,
          now
        );

      const lineStmt = this.db.prepare(
        `INSERT INTO bill_lines (id, appeal_id, sort_order, label, amount_sen, status)
         VALUES (?, ?, ?, ?, ?, 'open')`
      );
      input.lines.forEach((line, idx) => {
        lineStmt.run(
          `${appealId}-L${idx + 1}`,
          appealId,
          idx + 1,
          sanitizeText(line.label, 80),
          line.amountSen
        );
      });

      let fingerprintId: string | null = null;
      if (input.fingerprint) {
        fingerprintId = `FP-${randomUUID().slice(0, 8).toUpperCase()}`;
        this.db
          .prepare(
            `INSERT INTO image_fingerprints (
               id, appeal_id, role, sha256_hex, dhash_full_hex,
               dhash_center_hex, phash_hex, embedding_int8_b64, thumbnail_data_url, created_at
             ) VALUES (?, ?, 'pet_photo', ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            fingerprintId,
            appealId,
            input.fingerprint.sha256Hex,
            input.fingerprint.dhashFullHex,
            input.fingerprint.dhashCenterHex,
            input.fingerprint.phashHex,
            input.fingerprint.embeddingInt8B64 ?? null,
            input.fingerprint.thumbnailDataUrl ?? null,
            now
          );
      }

      let flagId: string | null = null;
      if (input.flag) {
        flagId = `RF-${randomUUID().slice(0, 8).toUpperCase()}`;
        this.db
          .prepare(
            `INSERT INTO review_flags (
               id, appeal_id, matched_fingerprint_id, match_stage,
               distance_metric, rescuer_note, status, created_at
             ) VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`
          )
          .run(
            flagId,
            appealId,
            input.flag.matchedFingerprintId ?? null,
            input.flag.matchStage,
            input.flag.distanceMetric ?? null,
            input.flag.rescuerNote ? sanitizeText(input.flag.rescuerNote, 400) : null,
            now
          );
        if (input.flag.rescuerNote) {
          assertTransition("flagged", "disputed", "rescuer");
          this.db.prepare(`UPDATE appeals SET status = 'disputed', updated_at = ? WHERE id = ?`).run(now, appealId);
        }
      }

      this.logEvent(
        appealId,
        "rescuer",
        input.flag ? "appeal_flagged" : "appeal_published",
        { totalSen, lineCount: input.lines.length, flagId },
        now
      );
      this.db.exec("COMMIT");

      const finalStatus: AppealStatus = input.flag?.rescuerNote ? "disputed" : targetStatus;
      return { appealId, status: finalStatus, totalSen, fingerprintId, flagId };
    } catch (err) {
      this.db.exec("ROLLBACK");
      throw err;
    }
  }

  getAppeal(appealId: string): {
    appeal: AppealSummary;
    lines: BillLineRecord[];
    proofs: ProofRecord[];
    events: AuditEventRecord[];
  } {
    const appeal = this.db
      .prepare(
        `SELECT a.*,
           COALESCE((SELECT SUM(amount_sen) FROM bill_lines b WHERE b.appeal_id = a.id AND b.status = 'covered'), 0) AS covered_sen,
           (SELECT COUNT(*) FROM bill_lines b WHERE b.appeal_id = a.id AND b.status = 'open') AS open_line_count,
           (SELECT f.thumbnail_data_url FROM image_fingerprints f WHERE f.appeal_id = a.id AND f.role = 'pet_photo' ORDER BY f.created_at ASC LIMIT 1) AS pet_thumbnail_url,
           (SELECT COUNT(*) FROM proofs p WHERE p.appeal_id = a.id) AS has_proof
         FROM appeals a WHERE a.id = ?`
      )
      .get(appealId) as AppealSummary | undefined;
    if (!appeal) {
      throw new NotFoundError(`Appeal "${appealId}" not found.`);
    }
    const lines = this.db
      .prepare(
        `SELECT b.*, p.donor_display_name, p.created_at AS pledged_at
         FROM bill_lines b
         LEFT JOIN pledges p ON p.id = b.covered_by_pledge_id
         WHERE b.appeal_id = ?
         ORDER BY b.sort_order ASC`
      )
      .all(appealId) as unknown as BillLineRecord[];
    const proofs = this.db
      .prepare(
        `SELECT p.id, p.appeal_id, p.continuity_cosine, p.clinic_note, p.created_at,
           fr.thumbnail_data_url AS receipt_thumbnail_url,
           fa.thumbnail_data_url AS after_care_thumbnail_url
         FROM proofs p
         LEFT JOIN image_fingerprints fr ON fr.id = p.receipt_fingerprint_id
         LEFT JOIN image_fingerprints fa ON fa.id = p.after_care_fingerprint_id
         WHERE p.appeal_id = ?
         ORDER BY p.created_at DESC`
      )
      .all(appealId) as unknown as ProofRecord[];
    const events = this.db
      .prepare(
        `SELECT id, appeal_id, actor, event_type, payload_json, created_at
         FROM audit_events
         WHERE appeal_id = ?
         ORDER BY id ASC`
      )
      .all(appealId) as unknown as AuditEventRecord[];
    return { appeal, lines, proofs, events };
  }

  listAppeals(): AppealSummary[] {
    return this.db
      .prepare(
        `SELECT a.*,
           COALESCE((SELECT SUM(amount_sen) FROM bill_lines b WHERE b.appeal_id = a.id AND b.status = 'covered'), 0) AS covered_sen,
           (SELECT COUNT(*) FROM bill_lines b WHERE b.appeal_id = a.id AND b.status = 'open') AS open_line_count,
           (SELECT f.thumbnail_data_url FROM image_fingerprints f WHERE f.appeal_id = a.id AND f.role = 'pet_photo' ORDER BY f.created_at ASC LIMIT 1) AS pet_thumbnail_url,
           (SELECT COUNT(*) FROM proofs p WHERE p.appeal_id = a.id) AS has_proof
         FROM appeals a
         ORDER BY a.created_at DESC`
      )
      .all() as unknown as AppealSummary[];
  }

  coverBillLine(input: CoverLineInput): {
    pledge: PledgeRecord;
    appealStatus: AppealStatus;
    idempotentReplay: boolean;
  } {
    const now = new Date().toISOString();

    // Idempotent replay returns existing pledge without double-charging
    const existing = this.db
      .prepare(`SELECT * FROM pledges WHERE idempotency_key = ?`)
      .get(input.idempotencyKey) as PledgeRecord | undefined;
    if (existing) {
      const { appeal } = this.getAppeal(existing.appeal_id);
      return { pledge: existing, appealStatus: appeal.status, idempotentReplay: true };
    }

    const todayPledges = this.db
      .prepare(`SELECT COUNT(*) AS cnt FROM pledges WHERE created_at LIKE ?`)
      .get(this.utcDayPrefix(now)) as { cnt: number };
    if (todayPledges.cnt >= this.dailyPledgeQuota) {
      throw new QuotaExceededError("pledges", this.dailyPledgeQuota);
    }

    this.db.exec("BEGIN IMMEDIATE");
    try {
      const appeal = this.db
        .prepare(`SELECT id, status FROM appeals WHERE id = ?`)
        .get(input.appealId) as { id: string; status: AppealStatus } | undefined;
      if (!appeal) {
        throw new NotFoundError(`Appeal "${input.appealId}" not found.`);
      }
      if (!canAcceptPledge(appeal.status)) {
        throw new Error(`Appeal "${input.appealId}" is in status "${appeal.status}" and cannot accept pledges.`);
      }

      const line = this.db
        .prepare(`SELECT id, amount_sen, status FROM bill_lines WHERE id = ? AND appeal_id = ?`)
        .get(input.billLineId, input.appealId) as { id: string; amount_sen: number; status: string } | undefined;
      if (!line) {
        throw new NotFoundError(`Bill line "${input.billLineId}" not found on appeal "${input.appealId}".`);
      }

      const pledgeId = `PL-${randomUUID().slice(0, 8).toUpperCase()}`;
      const updateRes = this.db
        .prepare(
          `UPDATE bill_lines
           SET status = 'covered', covered_by_pledge_id = ?
           WHERE id = ? AND appeal_id = ? AND status = 'open'`
        )
        .run(pledgeId, input.billLineId, input.appealId);

      if (updateRes.changes !== 1) {
        throw new LineAlreadyCoveredError(input.billLineId);
      }

      const donorName = sanitizeText(input.donorDisplayName || "Anonymous", 40) || "Anonymous";
      const feeSen = estimateGatewayFeeSen(line.amount_sen, input.paymentMethod);

      this.db
        .prepare(
          `INSERT INTO pledges (
             id, appeal_id, bill_line_id, donor_display_name, payment_method,
             amount_sen, est_gateway_fee_sen, idempotency_key, status, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'simulated_paid', ?)`
        )
        .run(
          pledgeId,
          input.appealId,
          input.billLineId,
          donorName,
          input.paymentMethod,
          line.amount_sen,
          feeSen,
          input.idempotencyKey,
          now
        );

      const remaining = this.db
        .prepare(`SELECT COUNT(*) AS cnt FROM bill_lines WHERE appeal_id = ? AND status = 'open'`)
        .get(input.appealId) as { cnt: number };

      const nextStatus: AppealStatus = remaining.cnt === 0 ? "fully_covered" : "partly_covered";
      assertTransition(appeal.status, nextStatus, "donor");

      const dueAt = new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString();
      this.db
        .prepare(
          `UPDATE appeals
           SET status = ?, proof_due_at = COALESCE(proof_due_at, ?), updated_at = ?
           WHERE id = ?`
        )
        .run(nextStatus, dueAt, now, input.appealId);

      this.logEvent(
        input.appealId,
        "donor",
        "line_covered_sim",
        { billLineId: input.billLineId, pledgeId, amountSen: line.amount_sen, donorName },
        now
      );
      this.db.exec("COMMIT");

      const pledge = this.db.prepare(`SELECT * FROM pledges WHERE id = ?`).get(pledgeId) as unknown as PledgeRecord;
      return { pledge, appealStatus: nextStatus, idempotentReplay: false };
    } catch (err) {
      this.db.exec("ROLLBACK");
      throw err;
    }
  }

  submitProof(input: {
    appealId: string;
    receiptFingerprint: FingerprintInput;
    afterCareFingerprint?: FingerprintInput;
    continuityCosine?: number | null;
    clinicNote?: string;
  }): { proofId: string; appealStatus: AppealStatus } {
    const now = new Date().toISOString();
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const appeal = this.db
        .prepare(`SELECT id, status FROM appeals WHERE id = ?`)
        .get(input.appealId) as { id: string; status: AppealStatus } | undefined;
      if (!appeal) {
        throw new NotFoundError(`Appeal "${input.appealId}" not found.`);
      }
      assertTransition(appeal.status, "proof_submitted", "rescuer");

      const receiptFpId = `FP-${randomUUID().slice(0, 8).toUpperCase()}`;
      this.db
        .prepare(
          `INSERT INTO image_fingerprints (
             id, appeal_id, role, sha256_hex, dhash_full_hex,
             dhash_center_hex, phash_hex, embedding_int8_b64, thumbnail_data_url, created_at
           ) VALUES (?, ?, 'receipt', ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          receiptFpId,
          input.appealId,
          input.receiptFingerprint.sha256Hex,
          input.receiptFingerprint.dhashFullHex,
          input.receiptFingerprint.dhashCenterHex,
          input.receiptFingerprint.phashHex,
          input.receiptFingerprint.embeddingInt8B64 ?? null,
          input.receiptFingerprint.thumbnailDataUrl ?? null,
          now
        );

      let afterFpId: string | null = null;
      if (input.afterCareFingerprint) {
        afterFpId = `FP-${randomUUID().slice(0, 8).toUpperCase()}`;
        this.db
          .prepare(
            `INSERT INTO image_fingerprints (
               id, appeal_id, role, sha256_hex, dhash_full_hex,
               dhash_center_hex, phash_hex, embedding_int8_b64, thumbnail_data_url, created_at
             ) VALUES (?, ?, 'after_care_photo', ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            afterFpId,
            input.appealId,
            input.afterCareFingerprint.sha256Hex,
            input.afterCareFingerprint.dhashFullHex,
            input.afterCareFingerprint.dhashCenterHex,
            input.afterCareFingerprint.phashHex,
            input.afterCareFingerprint.embeddingInt8B64 ?? null,
            input.afterCareFingerprint.thumbnailDataUrl ?? null,
            now
          );
      }

      const proofId = `PR-${randomUUID().slice(0, 8).toUpperCase()}`;
      this.db
        .prepare(
          `INSERT INTO proofs (
             id, appeal_id, receipt_fingerprint_id, after_care_fingerprint_id,
             continuity_cosine, clinic_note, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          proofId,
          input.appealId,
          receiptFpId,
          afterFpId,
          input.continuityCosine ?? null,
          input.clinicNote ? sanitizeText(input.clinicNote, 300) : null,
          now
        );

      this.db
        .prepare(`UPDATE appeals SET status = 'proof_submitted', updated_at = ? WHERE id = ?`)
        .run(now, input.appealId);

      this.logEvent(input.appealId, "rescuer", "proof_submitted", { proofId, receiptFpId, afterFpId }, now);
      this.db.exec("COMMIT");
      return { proofId, appealStatus: "proof_submitted" };
    } catch (err) {
      this.db.exec("ROLLBACK");
      throw err;
    }
  }

  listReviewFlags(status?: "open" | "cleared" | "held" | "rejected"): Array<Record<string, unknown>> {
    const sql = `
      SELECT rf.*,
        a.pet_name AS pet_name,
        a.status AS appeal_status,
        (SELECT f1.thumbnail_data_url FROM image_fingerprints f1 WHERE f1.appeal_id = rf.appeal_id AND f1.role = 'pet_photo' ORDER BY f1.created_at ASC LIMIT 1) AS appeal_thumbnail_url,
        fm.appeal_id AS matched_appeal_id,
        fm.thumbnail_data_url AS matched_thumbnail_url,
        am.pet_name AS matched_pet_name
      FROM review_flags rf
      JOIN appeals a ON a.id = rf.appeal_id
      LEFT JOIN image_fingerprints fm ON fm.id = rf.matched_fingerprint_id
      LEFT JOIN appeals am ON am.id = fm.appeal_id
    `;
    if (status) {
      return this.db.prepare(`${sql} WHERE rf.status = ? ORDER BY rf.created_at DESC`).all(status) as Array<
        Record<string, unknown>
      >;
    }
    return this.db.prepare(`${sql} ORDER BY rf.created_at DESC`).all() as Array<Record<string, unknown>>;
  }

  resolveReviewFlag(flagId: string, decision: "cleared" | "held" | "rejected"): { appealStatus: AppealStatus } {
    const now = new Date().toISOString();
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const flag = this.db
        .prepare(`SELECT id, appeal_id FROM review_flags WHERE id = ?`)
        .get(flagId) as { id: string; appeal_id: string } | undefined;
      if (!flag) {
        throw new NotFoundError(`Review flag "${flagId}" not found.`);
      }
      const appeal = this.db
        .prepare(`SELECT id, status FROM appeals WHERE id = ?`)
        .get(flag.appeal_id) as { id: string; status: AppealStatus };

      let nextStatus: AppealStatus = appeal.status;
      if (decision === "cleared") {
        assertTransition(appeal.status, "published", "admin");
        nextStatus = "published";
      } else if (decision === "rejected") {
        assertTransition(appeal.status, "closed", "admin");
        nextStatus = "closed";
      }

      this.db
        .prepare(`UPDATE review_flags SET status = ?, reviewed_at = ? WHERE id = ?`)
        .run(decision, now, flagId);
      this.db
        .prepare(`UPDATE appeals SET status = ?, updated_at = ? WHERE id = ?`)
        .run(nextStatus, now, flag.appeal_id);
      this.logEvent(flag.appeal_id, "admin", `flag_${decision}`, { flagId }, now);
      this.db.exec("COMMIT");
      return { appealStatus: nextStatus };
    } catch (err) {
      this.db.exec("ROLLBACK");
      throw err;
    }
  }
}
