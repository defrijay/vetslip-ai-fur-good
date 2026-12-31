/**
 * Cloudflare Worker + D1 API mirroring src/server/httpServer.ts.
 * Reuses shared money, lifecycle, and visual index matching modules with zero duplication.
 * No paid APIs, no secrets required.
 */

import parityData from "../../ml/demo_parity_vectors.json" with { type: "json" };
import seedEmbeddings from "../../ml/demo_seed_embeddings.json" with { type: "json" };
import { type ImageFingerprint, checkAgainstIndex } from "../shared/indexMatcher.ts";
import { type AppealStatus, assertTransition, canAcceptPledge } from "../shared/lifecycle.ts";
import { estimateGatewayFeeSen, sumBillLinesSen } from "../shared/money.ts";

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<T[]>;
}

interface AssetsFetcher {
  fetch(req: Request): Promise<Response>;
}

export interface Env {
  DB: D1Database;
  ASSETS: AssetsFetcher;
  DAILY_APPEAL_QUOTA?: string;
  DAILY_PLEDGE_QUOTA?: string;
}

const MAX_JSON_BYTES = 1_500_000;

function jsonResp(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}

function cleanText(raw: unknown, maxLen: number): string {
  return String(raw ?? "").trim().replace(/\s+/g, " ").slice(0, maxLen);
}

function shortId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

function decodeEmbedding(raw: unknown): number[] | null {
  if (typeof raw !== "string" || !raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((n) => typeof n === "number") ? (parsed as number[]) : null;
  } catch {
    return null;
  }
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  const buf = await req.arrayBuffer();
  if (buf.byteLength > MAX_JSON_BYTES) {
    throw Object.assign(new Error("Request body exceeds 1.5 MB limit."), { statusCode: 413 });
  }
  const text = new TextDecoder().decode(buf);
  if (!text) return {};
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw Object.assign(new Error("Malformed JSON request body."), { statusCode: 400 });
  }
}

async function seedDemoD1(db: D1Database): Promise<void> {
  const now = new Date().toISOString();
  const items = parityData.items as Array<{
    id: string;
    expected_raw_sha256: string;
    expected_dhash_full: string;
    expected_dhash_center: string;
    expected_phash: string;
  }>;
  const ginger = items.find((i) => i.id === "pets/ginger_cat_1.jpg");
  const dog1 = items.find((i) => i.id === "pets/stray_dog_1.jpg");
  const embItems = seedEmbeddings.items as Record<
    string,
    { sha256Hex: string; dhashFullHex: string; dhashCenterHex: string; phashHex: string; embedding: number[] }
  >;
  const oyenSeed = embItems["pets/ginger_cat_1.jpg"];
  const kopiSeed = embItems["pets/stray_dog_1.jpg"];
  const mochiSeed = embItems["pets/puppy_1.jpg"];

  const stmts: D1PreparedStatement[] = [
    db.prepare(`DELETE FROM audit_events`),
    db.prepare(`DELETE FROM review_flags`),
    db.prepare(`DELETE FROM proofs`),
    db.prepare(`DELETE FROM image_fingerprints`),
    db.prepare(`DELETE FROM pledges`),
    db.prepare(`DELETE FROM bill_lines`),
    db.prepare(`DELETE FROM appeals`),

    // 1. Oyen (partly covered — Judge Tour fixture)
    db
      .prepare(
        `INSERT INTO appeals (id, pet_name, species, location_label, status, payout_mode, currency, total_sen, is_demo_sample, created_at, updated_at)
         VALUES ('VS-2026-0104', 'Oyen', 'cat', 'Petaling Jaya, Selangor', 'partly_covered', 'clinic_direct', 'MYR', 22000, 1, ?, ?)`
      )
      .bind(now, now),
    db.prepare(
      `INSERT INTO bill_lines (id, appeal_id, sort_order, label, amount_sen, status, covered_by_pledge_id) VALUES
       ('VS-2026-0104-L1', 'VS-2026-0104', 1, 'Deworming tablet', 2500, 'covered', 'PL-SEED-0104-L1')`
    ),
    db.prepare(
      `INSERT INTO bill_lines (id, appeal_id, sort_order, label, amount_sen, status) VALUES
       ('VS-2026-0104-L2', 'VS-2026-0104', 2, 'FVRCP vaccine (dose 1)', 4500, 'open')`
    ),
    db.prepare(
      `INSERT INTO bill_lines (id, appeal_id, sort_order, label, amount_sen, status) VALUES
       ('VS-2026-0104-L3', 'VS-2026-0104', 3, 'Neutering (clinic est.)', 15000, 'open')`
    ),
    db
      .prepare(
        `INSERT INTO pledges (id, appeal_id, bill_line_id, donor_display_name, payment_method, amount_sen, est_gateway_fee_sen, idempotency_key, status, created_at)
         VALUES ('PL-SEED-0104-L1', 'VS-2026-0104', 'VS-2026-0104-L1', 'Aina K. (demo)', 'duitnow_qr_sim', 2500, 0, 'seed-oyen-l1', 'simulated_paid', ?)`
      )
      .bind(now),
    db
      .prepare(
        `INSERT INTO image_fingerprints (id, appeal_id, role, sha256_hex, dhash_full_hex, dhash_center_hex, phash_hex, embedding_int8_b64, thumbnail_data_url, created_at)
         VALUES ('FP-SEED-OYEN', 'VS-2026-0104', 'pet_photo', ?, ?, ?, ?, ?, '/demo-assets/pets/ginger_cat_1.jpg', ?)`
      )
      .bind(
        ginger?.expected_raw_sha256 ?? oyenSeed?.sha256Hex ?? "1".repeat(64),
        ginger?.expected_dhash_full ?? oyenSeed?.dhashFullHex ?? "1111222233334444",
        ginger?.expected_dhash_center ?? oyenSeed?.dhashCenterHex ?? "1111222233334444",
        ginger?.expected_phash ?? oyenSeed?.phashHex ?? "1111222233334444",
        oyenSeed?.embedding ? JSON.stringify(oyenSeed.embedding) : null,
        now
      ),
    db
      .prepare(
        `INSERT INTO audit_events (appeal_id, actor, event_type, payload_json, created_at)
         VALUES ('VS-2026-0104', 'rescuer', 'appeal_published', '{"totalSen":22000}', ?)`
      )
      .bind(now),
    db
      .prepare(
        `INSERT INTO audit_events (appeal_id, actor, event_type, payload_json, created_at)
         VALUES ('VS-2026-0104', 'donor', 'line_covered_sim', '{"billLineId":"VS-2026-0104-L1","amountSen":2500}', ?)`
      )
      .bind(now),

    // 2. Kopi (open dog bill)
    db
      .prepare(
        `INSERT INTO appeals (id, pet_name, species, location_label, status, payout_mode, currency, total_sen, is_demo_sample, created_at, updated_at)
         VALUES ('VS-2026-0108', 'Kopi', 'dog', 'Bangsar, Kuala Lumpur', 'published', 'clinic_direct', 'MYR', 11600, 1, ?, ?)`
      )
      .bind(now, now),
    db.prepare(
      `INSERT INTO bill_lines (id, appeal_id, sort_order, label, amount_sen, status) VALUES
       ('VS-2026-0108-L1', 'VS-2026-0108', 1, 'Wound cleaning & dressing', 6000, 'open')`
    ),
    db.prepare(
      `INSERT INTO bill_lines (id, appeal_id, sort_order, label, amount_sen, status) VALUES
       ('VS-2026-0108-L2', 'VS-2026-0108', 2, 'Antibiotic course (7 days)', 3800, 'open')`
    ),
    db.prepare(
      `INSERT INTO bill_lines (id, appeal_id, sort_order, label, amount_sen, status) VALUES
       ('VS-2026-0108-L3', 'VS-2026-0108', 3, 'Medical collar (M)', 1800, 'open')`
    ),
    db
      .prepare(
        `INSERT INTO image_fingerprints (id, appeal_id, role, sha256_hex, dhash_full_hex, dhash_center_hex, phash_hex, embedding_int8_b64, thumbnail_data_url, created_at)
         VALUES ('FP-SEED-KOPI', 'VS-2026-0108', 'pet_photo', ?, ?, ?, ?, ?, '/demo-assets/pets/stray_dog_1.jpg', ?)`
      )
      .bind(
        dog1?.expected_raw_sha256 ?? kopiSeed?.sha256Hex ?? "2".repeat(64),
        dog1?.expected_dhash_full ?? kopiSeed?.dhashFullHex ?? "aaaabbbbccccdddd",
        dog1?.expected_dhash_center ?? kopiSeed?.dhashCenterHex ?? "aaaabbbbccccdddd",
        dog1?.expected_phash ?? kopiSeed?.phashHex ?? "aaaabbbbccccdddd",
        kopiSeed?.embedding ? JSON.stringify(kopiSeed.embedding) : null,
        now
      ),
    db
      .prepare(
        `INSERT INTO audit_events (appeal_id, actor, event_type, payload_json, created_at)
         VALUES ('VS-2026-0108', 'rescuer', 'appeal_published', '{"totalSen":11600}', ?)`
      )
      .bind(now),

    // 3. Mochi (puppy bill)
    db
      .prepare(
        `INSERT INTO appeals (id, pet_name, species, location_label, status, payout_mode, currency, total_sen, is_demo_sample, created_at, updated_at)
         VALUES ('VS-2026-0112', 'Mochi', 'dog', 'Bayan Lepas, Pulau Pinang', 'published', 'shelter_registered', 'MYR', 18000, 1, ?, ?)`
      )
      .bind(now, now),
    db.prepare(
      `INSERT INTO bill_lines (id, appeal_id, sort_order, label, amount_sen, status) VALUES
       ('VS-2026-0112-L1', 'VS-2026-0112', 1, 'Puppy DHPP vaccine', 5500, 'open')`
    ),
    db.prepare(
      `INSERT INTO bill_lines (id, appeal_id, sort_order, label, amount_sen, status) VALUES
       ('VS-2026-0112-L2', 'VS-2026-0112', 2, 'Tick & flea spot-on', 3500, 'open')`
    ),
    db.prepare(
      `INSERT INTO bill_lines (id, appeal_id, sort_order, label, amount_sen, status) VALUES
       ('VS-2026-0112-L3', 'VS-2026-0112', 3, 'Medical boarding (3 nights)', 9000, 'open')`
    ),
    db
      .prepare(
        `INSERT INTO image_fingerprints (id, appeal_id, role, sha256_hex, dhash_full_hex, dhash_center_hex, phash_hex, embedding_int8_b64, thumbnail_data_url, created_at)
         VALUES ('FP-SEED-MOCHI', 'VS-2026-0112', 'pet_photo', ?, ?, ?, ?, ?, '/demo-assets/pets/puppy_1.jpg', ?)`
      )
      .bind(
        mochiSeed?.sha256Hex ?? "3".repeat(64),
        mochiSeed?.dhashFullHex ?? "0f0f1e1e2d2d3c3c",
        mochiSeed?.dhashCenterHex ?? "0f0f1e1e2d2d3c3c",
        mochiSeed?.phashHex ?? "5a5a696978788787",
        mochiSeed?.embedding ? JSON.stringify(mochiSeed.embedding) : null,
        now
      ),
    db
      .prepare(
        `INSERT INTO audit_events (appeal_id, actor, event_type, payload_json, created_at)
         VALUES ('VS-2026-0112', 'rescuer', 'appeal_published', '{"totalSen":18000}', ?)`
      )
      .bind(now),
  ];

  await db.batch(stmts);
}

async function loadFingerprints(db: D1Database, role?: ImageFingerprint["role"]) {
  const sql = `
    SELECT f.id, f.appeal_id, f.role, f.sha256_hex, f.dhash_full_hex, f.dhash_center_hex,
           f.phash_hex, f.embedding_int8_b64, f.thumbnail_data_url, a.pet_name
    FROM image_fingerprints f
    JOIN appeals a ON a.id = f.appeal_id
    ${role ? "WHERE f.role = ?" : ""}
    ORDER BY f.created_at DESC
  `;
  const stmt = role ? db.prepare(sql).bind(role) : db.prepare(sql);
  const { results } = await stmt.all<Record<string, unknown>>();
  return results.map((r) => ({
    id: String(r.id),
    appealId: String(r.appeal_id),
    role: r.role as ImageFingerprint["role"],
    sha256Hex: String(r.sha256_hex),
    dhashFullHex: String(r.dhash_full_hex),
    dhashCenterHex: String(r.dhash_center_hex),
    phashHex: String(r.phash_hex),
    embedding: decodeEmbedding(r.embedding_int8_b64),
    thumbnailUrl: (r.thumbnail_data_url as string | null) ?? null,
    petName: String(r.pet_name),
  }));
}

async function fetchAppealDetail(db: D1Database, appealId: string) {
  const appeal = await db
    .prepare(
      `SELECT a.*,
         COALESCE((SELECT SUM(amount_sen) FROM bill_lines b WHERE b.appeal_id = a.id AND b.status = 'covered'), 0) AS covered_sen,
         (SELECT COUNT(*) FROM bill_lines b WHERE b.appeal_id = a.id AND b.status = 'open') AS open_line_count,
         (SELECT f.thumbnail_data_url FROM image_fingerprints f WHERE f.appeal_id = a.id AND f.role = 'pet_photo' ORDER BY f.created_at ASC LIMIT 1) AS pet_thumbnail_url,
         (SELECT COUNT(*) FROM proofs p WHERE p.appeal_id = a.id) AS has_proof
       FROM appeals a WHERE a.id = ?`
    )
    .bind(appealId)
    .first();
  if (!appeal) return null;

  const [linesRes, proofsRes, eventsRes] = await Promise.all([
    db
      .prepare(
        `SELECT b.*, p.donor_display_name, p.created_at AS pledged_at
         FROM bill_lines b
         LEFT JOIN pledges p ON p.id = b.covered_by_pledge_id
         WHERE b.appeal_id = ?
         ORDER BY b.sort_order ASC`
      )
      .bind(appealId)
      .all(),
    db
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
      .bind(appealId)
      .all(),
    db
      .prepare(
        `SELECT id, appeal_id, actor, event_type, payload_json, created_at FROM audit_events WHERE appeal_id = ? ORDER BY id ASC`
      )
      .bind(appealId)
      .all(),
  ]);

  return { appeal, lines: linesRes.results, proofs: proofsRes.results, events: eventsRes.results };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const pathname = decodeURIComponent(url.pathname);
    const method = request.method;

    if (!pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    try {
      const dailyAppealQuota = Number.parseInt(env.DAILY_APPEAL_QUOTA ?? "200", 10);
      const dailyPledgeQuota = Number.parseInt(env.DAILY_PLEDGE_QUOTA ?? "1000", 10);
      const now = new Date().toISOString();
      const dayPrefix = now.slice(0, 10) + "%";

      if (method === "GET" && pathname === "/api/health") {
        const cnt = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM image_fingerprints`).first<{ cnt: number }>();
        return jsonResp({
          ok: true,
          service: "vetslip-cloudflare-worker",
          mode: "prototype-simulated-payments",
          indexedCount: cnt?.cnt ?? 0,
        });
      }

      if (method === "POST" && pathname === "/api/demo/reset") {
        await seedDemoD1(env.DB);
        const { results } = await env.DB.prepare(
          `SELECT a.*,
             COALESCE((SELECT SUM(amount_sen) FROM bill_lines b WHERE b.appeal_id = a.id AND b.status = 'covered'), 0) AS covered_sen,
             (SELECT COUNT(*) FROM bill_lines b WHERE b.appeal_id = a.id AND b.status = 'open') AS open_line_count,
             (SELECT f.thumbnail_data_url FROM image_fingerprints f WHERE f.appeal_id = a.id AND f.role = 'pet_photo' ORDER BY f.created_at ASC LIMIT 1) AS pet_thumbnail_url,
             (SELECT COUNT(*) FROM proofs p WHERE p.appeal_id = a.id) AS has_proof
           FROM appeals a ORDER BY a.created_at DESC`
        ).all();
        return jsonResp({ ok: true, appeals: results });
      }

      if (method === "GET" && pathname === "/api/appeals") {
        const existingCount = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM appeals`).first<{ cnt: number }>();
        if ((existingCount?.cnt ?? 0) === 0) {
          await seedDemoD1(env.DB);
        }
        const { results } = await env.DB.prepare(
          `SELECT a.*,
             COALESCE((SELECT SUM(amount_sen) FROM bill_lines b WHERE b.appeal_id = a.id AND b.status = 'covered'), 0) AS covered_sen,
             (SELECT COUNT(*) FROM bill_lines b WHERE b.appeal_id = a.id AND b.status = 'open') AS open_line_count,
             (SELECT f.thumbnail_data_url FROM image_fingerprints f WHERE f.appeal_id = a.id AND f.role = 'pet_photo' ORDER BY f.created_at ASC LIMIT 1) AS pet_thumbnail_url,
             (SELECT COUNT(*) FROM proofs p WHERE p.appeal_id = a.id) AS has_proof
           FROM appeals a
           ORDER BY a.created_at DESC`
        ).all();
        return jsonResp({ appeals: results });
      }

      if (method === "POST" && pathname === "/api/index/check") {
        const body = await readJson(request);
        const role = (body.role as ImageFingerprint["role"]) ?? "pet_photo";
        const sha256Hex = String(body.sha256Hex ?? "");
        const dhashFullHex = String(body.dhashFullHex ?? "");
        const dhashCenterHex = String(body.dhashCenterHex ?? dhashFullHex);
        const phashHex = String(body.phashHex ?? dhashFullHex);
        const embedding = Array.isArray(body.embedding) ? (body.embedding as number[]) : null;
        if (sha256Hex.length !== 64 || dhashFullHex.length !== 16 || phashHex.length !== 16) {
          return jsonResp({ error: "Invalid hash format." }, 400);
        }
        const candidates = await loadFingerprints(env.DB, role);
        const report = checkAgainstIndex(
          { role, sha256Hex, dhashFullHex, dhashCenterHex, phashHex, embedding },
          candidates,
          { excludeAppealId: typeof body.excludeAppealId === "string" ? body.excludeAppealId : undefined }
        );
        const matched = report.bestMatchFingerprintId
          ? candidates.find((c) => c.id === report.bestMatchFingerprintId)
          : undefined;
        return jsonResp({
          ...report,
          matchedThumbnailUrl: matched?.thumbnailUrl ?? null,
          matchedPetName: matched?.petName ?? null,
        });
      }

      if (method === "POST" && pathname === "/api/appeals") {
        const cnt = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM appeals WHERE created_at LIKE ?`)
          .bind(dayPrefix)
          .first<{ cnt: number }>();
        if ((cnt?.cnt ?? 0) >= dailyAppealQuota) {
          return jsonResp({ error: `Daily appeal quota reached (${dailyAppealQuota}).` }, 429);
        }
        const body = await readJson(request);
        const petName = cleanText(body.petName, 60);
        if (!petName) return jsonResp({ error: "Pet name is required." }, 400);
        const species = body.species === "dog" || body.species === "other" ? body.species : "cat";
        const locationLabel = cleanText(body.locationLabel, 60) || "Kuala Lumpur";
        const payoutMode = body.payoutMode === "shelter_registered" ? "shelter_registered" : "clinic_direct";
        const lines = Array.isArray(body.lines) ? (body.lines as Array<{ label: string; amountSen: number }>) : [];
        const totalSen = sumBillLinesSen(lines);
        const fp = body.fingerprint as Record<string, unknown> | undefined;
        const rescuerNote = cleanText(body.rescuerNote, 400);

        let flagStage: string | null = null;
        let matchedFpId: string | null = null;
        let metric: number | null = null;
        if (fp && typeof fp.sha256Hex === "string") {
          const check = checkAgainstIndex(
            {
              role: "pet_photo",
              sha256Hex: String(fp.sha256Hex),
              dhashFullHex: String(fp.dhashFullHex),
              dhashCenterHex: String(fp.dhashCenterHex ?? fp.dhashFullHex),
              phashHex: String(fp.phashHex),
              embedding: Array.isArray(fp.embedding) ? (fp.embedding as number[]) : null,
            },
            await loadFingerprints(env.DB, "pet_photo")
          );
          if (check.status === "similar_found" && check.stage !== "none") {
            flagStage = check.stage;
            matchedFpId = check.bestMatchFingerprintId;
            metric =
              check.stage === "embedding_cosine"
                ? check.cosineSimilarity
                : Math.min(check.dhashDistance ?? 64, check.centerDhashDistance ?? 64, check.phashDistance ?? 64);
          }
        }

        const appealId = shortId("VS");
        const initialStatus: AppealStatus = flagStage ? (rescuerNote ? "disputed" : "flagged") : "published";
        const stmts: D1PreparedStatement[] = [
          env.DB.prepare(
            `INSERT INTO appeals (id, pet_name, species, location_label, status, payout_mode, currency, total_sen, is_demo_sample, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, 'MYR', ?, ?, ?, ?)`
          ).bind(appealId, petName, species, locationLabel, initialStatus, payoutMode, totalSen, body.isDemoSample ? 1 : 0, now, now),
        ];
        lines.forEach((line, idx) => {
          stmts.push(
            env.DB.prepare(
              `INSERT INTO bill_lines (id, appeal_id, sort_order, label, amount_sen, status) VALUES (?, ?, ?, ?, ?, 'open')`
            ).bind(`${appealId}-L${idx + 1}`, appealId, idx + 1, cleanText(line.label, 80), line.amountSen)
          );
        });
        if (fp && typeof fp.sha256Hex === "string") {
          stmts.push(
            env.DB.prepare(
              `INSERT INTO image_fingerprints (id, appeal_id, role, sha256_hex, dhash_full_hex, dhash_center_hex, phash_hex, embedding_int8_b64, thumbnail_data_url, created_at)
               VALUES (?, ?, 'pet_photo', ?, ?, ?, ?, ?, ?, ?)`
            ).bind(
              shortId("FP"),
              appealId,
              String(fp.sha256Hex),
              String(fp.dhashFullHex),
              String(fp.dhashCenterHex ?? fp.dhashFullHex),
              String(fp.phashHex),
              Array.isArray(fp.embedding) ? JSON.stringify(fp.embedding) : null,
              typeof fp.thumbnailDataUrl === "string" ? fp.thumbnailDataUrl : null,
              now
            )
          );
        }
        let flagId: string | null = null;
        if (flagStage) {
          flagId = shortId("RF");
          stmts.push(
            env.DB.prepare(
              `INSERT INTO review_flags (id, appeal_id, matched_fingerprint_id, match_stage, distance_metric, rescuer_note, status, created_at)
               VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`
            ).bind(flagId, appealId, matchedFpId, flagStage, metric, rescuerNote || null, now)
          );
        }
        stmts.push(
          env.DB.prepare(
            `INSERT INTO audit_events (appeal_id, actor, event_type, payload_json, created_at) VALUES (?, 'rescuer', ?, ?, ?)`
          ).bind(appealId, flagStage ? "appeal_flagged" : "appeal_published", JSON.stringify({ totalSen, flagId }), now)
        );
        await env.DB.batch(stmts);
        return jsonResp({ appealId, status: initialStatus, totalSen, flagId }, 201);
      }

      const appealMatch = pathname.match(/^\/api\/appeals\/([^/]+)$/);
      if (method === "GET" && appealMatch) {
        const detail = await fetchAppealDetail(env.DB, decodeURIComponent(appealMatch[1]));
        return detail ? jsonResp(detail) : jsonResp({ error: "Appeal not found." }, 404);
      }

      const coverMatch = pathname.match(/^\/api\/appeals\/([^/]+)\/cover$/);
      if (method === "POST" && coverMatch) {
        const appealId = decodeURIComponent(coverMatch[1]);
        const body = await readJson(request);
        const billLineId = String(body.billLineId ?? "");
        const idempotencyKey = String(body.idempotencyKey ?? "");
        if (!idempotencyKey) return jsonResp({ error: "idempotencyKey is required." }, 400);

        const existing = await env.DB.prepare(`SELECT * FROM pledges WHERE idempotency_key = ?`)
          .bind(idempotencyKey)
          .first();
        if (existing) {
          const detail = await fetchAppealDetail(env.DB, appealId);
          return jsonResp({ pledge: existing, detail, idempotentReplay: true }, 201);
        }
        const cnt = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM pledges WHERE created_at LIKE ?`)
          .bind(dayPrefix)
          .first<{ cnt: number }>();
        if ((cnt?.cnt ?? 0) >= dailyPledgeQuota) {
          return jsonResp({ error: `Daily pledge quota reached (${dailyPledgeQuota}).` }, 429);
        }

        const appeal = await env.DB.prepare(`SELECT id, status FROM appeals WHERE id = ?`)
          .bind(appealId)
          .first<{ id: string; status: AppealStatus }>();
        if (!appeal) return jsonResp({ error: "Appeal not found." }, 404);
        if (!canAcceptPledge(appeal.status)) {
          return jsonResp({ error: `Appeal status "${appeal.status}" cannot accept pledges.` }, 409);
        }
        const line = await env.DB.prepare(`SELECT id, amount_sen, status FROM bill_lines WHERE id = ? AND appeal_id = ?`)
          .bind(billLineId, appealId)
          .first<{ id: string; amount_sen: number; status: string }>();
        if (!line) return jsonResp({ error: "Bill line not found." }, 404);

        const pledgeId = shortId("PL");
        const upd = await env.DB.prepare(
          `UPDATE bill_lines SET status = 'covered', covered_by_pledge_id = ? WHERE id = ? AND appeal_id = ? AND status = 'open'`
        )
          .bind(pledgeId, billLineId, appealId)
          .run();
        if (upd.meta.changes !== 1) {
          const detail = await fetchAppealDetail(env.DB, appealId);
          return jsonResp({ error: "Bill line already covered.", code: "LINE_ALREADY_COVERED", detail }, 409);
        }

        const donorName = cleanText(body.donorDisplayName, 40) || "Anonymous";
        const paymentMethod = body.paymentMethod === "fpx_sim" ? "fpx_sim" : "duitnow_qr_sim";
        const feeSen = estimateGatewayFeeSen(line.amount_sen, paymentMethod);
        const rem = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM bill_lines WHERE appeal_id = ? AND status = 'open'`)
          .bind(appealId)
          .first<{ cnt: number }>();
        const nextStatus: AppealStatus = (rem?.cnt ?? 0) === 0 ? "fully_covered" : "partly_covered";
        assertTransition(appeal.status, nextStatus, "donor");

        await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO pledges (id, appeal_id, bill_line_id, donor_display_name, payment_method, amount_sen, est_gateway_fee_sen, idempotency_key, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'simulated_paid', ?)`
          ).bind(pledgeId, appealId, billLineId, donorName, paymentMethod, line.amount_sen, feeSen, idempotencyKey, now),
          env.DB.prepare(`UPDATE appeals SET status = ?, updated_at = ? WHERE id = ?`).bind(nextStatus, now, appealId),
          env.DB.prepare(
            `INSERT INTO audit_events (appeal_id, actor, event_type, payload_json, created_at) VALUES (?, 'donor', 'line_covered_sim', ?, ?)`
          ).bind(appealId, JSON.stringify({ billLineId, pledgeId, amountSen: line.amount_sen, donorName }), now),
        ]);

        const pledge = await env.DB.prepare(`SELECT * FROM pledges WHERE id = ?`).bind(pledgeId).first();
        const detail = await fetchAppealDetail(env.DB, appealId);
        return jsonResp({ pledge, appealStatus: nextStatus, detail, idempotentReplay: false }, 201);
      }

      const proofMatch = pathname.match(/^\/api\/appeals\/([^/]+)\/proof$/);
      if (method === "POST" && proofMatch) {
        const appealId = decodeURIComponent(proofMatch[1]);
        const body = await readJson(request);
        const recFp = body.receiptFingerprint as Record<string, unknown> | undefined;
        if (!recFp || typeof recFp.sha256Hex !== "string") {
          return jsonResp({ error: "Receipt fingerprint is required." }, 400);
        }
        const appeal = await env.DB.prepare(`SELECT id, status FROM appeals WHERE id = ?`)
          .bind(appealId)
          .first<{ id: string; status: AppealStatus }>();
        if (!appeal) return jsonResp({ error: "Appeal not found." }, 404);
        assertTransition(appeal.status, "proof_submitted", "rescuer");

        const receiptCheck = checkAgainstIndex(
          {
            role: "receipt",
            sha256Hex: String(recFp.sha256Hex),
            dhashFullHex: String(recFp.dhashFullHex),
            dhashCenterHex: String(recFp.dhashCenterHex ?? recFp.dhashFullHex),
            phashHex: String(recFp.phashHex),
            embedding: Array.isArray(recFp.embedding) ? (recFp.embedding as number[]) : null,
          },
          await loadFingerprints(env.DB, "receipt"),
          { excludeAppealId: appealId }
        );

        const recFpId = shortId("FP");
        const proofId = shortId("PR");
        const stmts: D1PreparedStatement[] = [
          env.DB.prepare(
            `INSERT INTO image_fingerprints (id, appeal_id, role, sha256_hex, dhash_full_hex, dhash_center_hex, phash_hex, embedding_int8_b64, thumbnail_data_url, created_at)
             VALUES (?, ?, 'receipt', ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            recFpId,
            appealId,
            String(recFp.sha256Hex),
            String(recFp.dhashFullHex),
            String(recFp.dhashCenterHex ?? recFp.dhashFullHex),
            String(recFp.phashHex),
            Array.isArray(recFp.embedding) ? JSON.stringify(recFp.embedding) : null,
            typeof recFp.thumbnailDataUrl === "string" ? recFp.thumbnailDataUrl : null,
            now
          ),
        ];

        const afterFp = body.afterCareFingerprint as Record<string, unknown> | undefined;
        let afterFpId: string | null = null;
        if (afterFp && typeof afterFp.sha256Hex === "string") {
          afterFpId = shortId("FP");
          stmts.push(
            env.DB.prepare(
              `INSERT INTO image_fingerprints (id, appeal_id, role, sha256_hex, dhash_full_hex, dhash_center_hex, phash_hex, embedding_int8_b64, thumbnail_data_url, created_at)
               VALUES (?, ?, 'after_care_photo', ?, ?, ?, ?, ?, ?, ?)`
            ).bind(
              afterFpId,
              appealId,
              String(afterFp.sha256Hex),
              String(afterFp.dhashFullHex),
              String(afterFp.dhashCenterHex ?? afterFp.dhashFullHex),
              String(afterFp.phashHex),
              Array.isArray(afterFp.embedding) ? JSON.stringify(afterFp.embedding) : null,
              typeof afterFp.thumbnailDataUrl === "string" ? afterFp.thumbnailDataUrl : null,
              now
            )
          );
        }

        stmts.push(
          env.DB.prepare(
            `INSERT INTO proofs (id, appeal_id, receipt_fingerprint_id, after_care_fingerprint_id, continuity_cosine, clinic_note, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            proofId,
            appealId,
            recFpId,
            afterFpId,
            typeof body.continuityCosine === "number" ? body.continuityCosine : null,
            cleanText(body.clinicNote, 300) || null,
            now
          ),
          env.DB.prepare(`UPDATE appeals SET status = 'proof_submitted', updated_at = ? WHERE id = ?`).bind(now, appealId),
          env.DB.prepare(
            `INSERT INTO audit_events (appeal_id, actor, event_type, payload_json, created_at) VALUES (?, 'rescuer', 'proof_submitted', ?, ?)`
          ).bind(appealId, JSON.stringify({ proofId, recFpId, afterFpId }), now)
        );
        await env.DB.batch(stmts);
        const detail = await fetchAppealDetail(env.DB, appealId);
        return jsonResp({ proofId, appealStatus: "proof_submitted", receiptCheck, detail }, 201);
      }

      if (method === "GET" && pathname === "/api/flags") {
        const statusParam = url.searchParams.get("status");
        const sql = `
          SELECT rf.*, a.pet_name AS pet_name, a.status AS appeal_status,
            (SELECT f1.thumbnail_data_url FROM image_fingerprints f1 WHERE f1.appeal_id = rf.appeal_id AND f1.role = 'pet_photo' ORDER BY f1.created_at ASC LIMIT 1) AS appeal_thumbnail_url,
            fm.appeal_id AS matched_appeal_id, fm.thumbnail_data_url AS matched_thumbnail_url, am.pet_name AS matched_pet_name
          FROM review_flags rf
          JOIN appeals a ON a.id = rf.appeal_id
          LEFT JOIN image_fingerprints fm ON fm.id = rf.matched_fingerprint_id
          LEFT JOIN appeals am ON am.id = fm.appeal_id
          ${statusParam ? "WHERE rf.status = ?" : ""}
          ORDER BY rf.created_at DESC
        `;
        const { results } = await (statusParam ? env.DB.prepare(sql).bind(statusParam) : env.DB.prepare(sql)).all();
        return jsonResp({ flags: results });
      }

      const flagResolveMatch = pathname.match(/^\/api\/flags\/([^/]+)\/resolve$/);
      if (method === "POST" && flagResolveMatch) {
        const flagId = decodeURIComponent(flagResolveMatch[1]);
        const body = await readJson(request);
        const decision = body.decision;
        if (decision !== "cleared" && decision !== "held" && decision !== "rejected") {
          return jsonResp({ error: 'Decision must be "cleared", "held", or "rejected".' }, 400);
        }
        const flag = await env.DB.prepare(`SELECT id, appeal_id FROM review_flags WHERE id = ?`)
          .bind(flagId)
          .first<{ id: string; appeal_id: string }>();
        if (!flag) return jsonResp({ error: "Review flag not found." }, 404);
        const appeal = await env.DB.prepare(`SELECT id, status FROM appeals WHERE id = ?`)
          .bind(flag.appeal_id)
          .first<{ id: string; status: AppealStatus }>();
        if (!appeal) return jsonResp({ error: "Appeal not found." }, 404);

        let nextStatus: AppealStatus = appeal.status;
        if (decision === "cleared") {
          assertTransition(appeal.status, "published", "admin");
          nextStatus = "published";
        } else if (decision === "rejected") {
          assertTransition(appeal.status, "closed", "admin");
          nextStatus = "closed";
        }
        await env.DB.batch([
          env.DB.prepare(`UPDATE review_flags SET status = ?, reviewed_at = ? WHERE id = ?`).bind(decision, now, flagId),
          env.DB.prepare(`UPDATE appeals SET status = ?, updated_at = ? WHERE id = ?`).bind(nextStatus, now, flag.appeal_id),
          env.DB.prepare(
            `INSERT INTO audit_events (appeal_id, actor, event_type, payload_json, created_at) VALUES (?, 'admin', ?, ?, ?)`
          ).bind(flag.appeal_id, `flag_${decision}`, JSON.stringify({ flagId }), now),
        ]);
        return jsonResp({ appealStatus: nextStatus });
      }

      return jsonResp({ error: `Route not found: ${method} ${pathname}` }, 404);
    } catch (err) {
      const e = err as Error & { statusCode?: number };
      if (err instanceof RangeError || e.statusCode === 400) return jsonResp({ error: e.message }, 400);
      if (e.statusCode === 413) return jsonResp({ error: e.message }, 413);
      return jsonResp({ error: e.message || "Internal error" }, 500);
    }
  },
};
