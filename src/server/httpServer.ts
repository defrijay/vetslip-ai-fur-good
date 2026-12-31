/**
 * Zero-framework Node HTTP API mirroring Cloudflare Workers + D1 endpoints.
 * Serves /api/*, safe static /demo-assets/*, and built dist/* when present.
 */

import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { extname, normalize, resolve } from "node:path";
import { type ImageFingerprint, checkAgainstIndex } from "../shared/indexMatcher.ts";
import { LineAlreadyCoveredError, NotFoundError, QuotaExceededError, VetSlipLedger } from "./ledger.ts";
import { seedDemoLedger } from "./seedDemo.ts";

const MAX_JSON_BYTES = 1_500_000;

const MIME_MAP: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".onnx": "application/octet-stream",
  ".wasm": "application/wasm",
};

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(payload);
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > MAX_JSON_BYTES) {
      const err = new Error("Request body exceeds maximum allowed size (1.5 MB).");
      (err as Error & { statusCode?: number }).statusCode = 413;
      throw err;
    }
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks).toString("utf-8");
  if (!text) return {};
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    const err = new Error("Malformed JSON request body.");
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }
}

function decodeFloatList(raw: string | null): number[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((n) => typeof n === "number") ? (parsed as number[]) : null;
  } catch {
    return null;
  }
}

export interface ApiServerOptions {
  dbPath?: string;
  rootDir?: string;
  port?: number;
  dailyAppealQuota?: number;
  dailyPledgeQuota?: number;
  seedOnStart?: boolean;
  serveDist?: boolean;
}

export interface VetSlipServerHandle {
  server: Server;
  url: string;
  close: () => Promise<void>;
  getLedger: () => VetSlipLedger;
}

export async function createVetSlipServer(opts: ApiServerOptions = {}): Promise<VetSlipServerHandle> {
  const rootDir = resolve(opts.rootDir ?? process.cwd());
  const demoDir = resolve(rootDir, "assets", "demo");
  const distDir = resolve(rootDir, "dist");
  const dbPath = opts.dbPath ?? ":memory:";

  const ledger = new VetSlipLedger(dbPath, {
    dailyAppealQuota: opts.dailyAppealQuota ?? 200,
    dailyPledgeQuota: opts.dailyPledgeQuota ?? 1000,
  });

  async function resetAndSeed(): Promise<void> {
    ledger.resetAll();
    await seedDemoLedger(ledger, rootDir);
  }

  if (opts.seedOnStart !== false) {
    if (ledger.listAppeals().length === 0) {
      await seedDemoLedger(ledger, rootDir);
    }
  }

  function loadIndex(role?: "pet_photo" | "receipt" | "after_care_photo"): Array<
    ImageFingerprint & { thumbnailUrl: string | null; petName: string }
  > {
    return ledger.listFingerprints(role).map((r) => ({
      id: r.id,
      appealId: r.appeal_id,
      role: r.role,
      sha256Hex: r.sha256_hex,
      dhashFullHex: r.dhash_full_hex,
      dhashCenterHex: r.dhash_center_hex,
      phashHex: r.phash_hex,
      embedding: decodeFloatList(r.embedding_int8_b64),
      thumbnailUrl: r.thumbnail_data_url,
      petName: r.pet_name,
    }));
  }

  function serveSafeFile(res: ServerResponse, baseDir: string, relPath: string, cacheControl: string): boolean {
    const safePath = normalize(resolve(baseDir, relPath));
    if (!safePath.startsWith(baseDir + "\\") && !safePath.startsWith(baseDir + "/") && safePath !== baseDir) {
      sendJson(res, 403, { error: "Forbidden path." });
      return true;
    }
    if (!existsSync(safePath) || !statSync(safePath).isFile()) {
      return false;
    }
    const ext = extname(safePath).toLowerCase();
    const mime = MIME_MAP[ext] ?? "application/octet-stream";
    res.writeHead(200, {
      "Content-Type": mime,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": cacheControl,
    });
    res.end(readFileSync(safePath));
    return true;
  }

  const server = createServer(async (req, res) => {
    try {
      const method = req.method ?? "GET";
      const parsedUrl = new URL(req.url ?? "/", "http://127.0.0.1");
      const pathname = decodeURIComponent(parsedUrl.pathname);

      if (method === "OPTIONS") {
        sendJson(res, 204, {});
        return;
      }

      if (method === "GET" && pathname.startsWith("/demo-assets/")) {
        const rel = pathname.slice("/demo-assets/".length);
        if (!serveSafeFile(res, demoDir, rel, "public, max-age=86400")) {
          sendJson(res, 404, { error: "Demo asset not found." });
        }
        return;
      }

      if (method === "GET" && pathname === "/api/health") {
        sendJson(res, 200, {
          ok: true,
          service: "vetslip-local-api",
          mode: "prototype-simulated-payments",
          indexedCount: loadIndex().length,
        });
        return;
      }

      if (method === "POST" && pathname === "/api/demo/reset") {
        await resetAndSeed();
        sendJson(res, 200, { ok: true, appeals: ledger.listAppeals() });
        return;
      }

      if (method === "GET" && pathname === "/api/appeals") {
        sendJson(res, 200, { appeals: ledger.listAppeals() });
        return;
      }

      if (method === "POST" && pathname === "/api/index/check") {
        const body = await readJsonBody(req);
        const role = (body.role as ImageFingerprint["role"]) ?? "pet_photo";
        const sha256Hex = String(body.sha256Hex ?? "");
        const dhashFullHex = String(body.dhashFullHex ?? "");
        const dhashCenterHex = String(body.dhashCenterHex ?? dhashFullHex);
        const phashHex = String(body.phashHex ?? dhashFullHex);
        const embedding = Array.isArray(body.embedding) ? (body.embedding as number[]) : null;
        if (sha256Hex.length !== 64 || dhashFullHex.length !== 16 || phashHex.length !== 16) {
          sendJson(res, 400, { error: "Invalid hash format (expected 64-hex SHA-256 and 16-hex perceptual hashes)." });
          return;
        }
        const candidates = loadIndex(role);
        const report = checkAgainstIndex(
          { role, sha256Hex, dhashFullHex, dhashCenterHex, phashHex, embedding },
          candidates,
          { excludeAppealId: typeof body.excludeAppealId === "string" ? body.excludeAppealId : undefined }
        );
        const matched = report.bestMatchFingerprintId
          ? candidates.find((c) => c.id === report.bestMatchFingerprintId)
          : undefined;
        sendJson(res, 200, {
          ...report,
          matchedThumbnailUrl: matched?.thumbnailUrl ?? null,
          matchedPetName: matched?.petName ?? null,
        });
        return;
      }

      if (method === "POST" && pathname === "/api/appeals") {
        const body = await readJsonBody(req);
        const petName = String(body.petName ?? "");
        const species = (body.species as "cat" | "dog" | "other") ?? "cat";
        const locationLabel = String(body.locationLabel ?? "Kuala Lumpur");
        const payoutMode = (body.payoutMode as "clinic_direct" | "shelter_registered") ?? "clinic_direct";
        const lines = Array.isArray(body.lines) ? (body.lines as Array<{ label: string; amountSen: number }>) : [];
        const fp = body.fingerprint as
          | {
              sha256Hex: string;
              dhashFullHex: string;
              dhashCenterHex: string;
              phashHex: string;
              embedding?: number[];
              thumbnailDataUrl?: string;
            }
          | undefined;
        const rescuerNote = typeof body.rescuerNote === "string" ? body.rescuerNote.trim() : "";

        let flag: Parameters<VetSlipLedger["createAppeal"]>[0]["flag"] | undefined;
        if (fp) {
          const check = checkAgainstIndex(
            {
              role: "pet_photo",
              sha256Hex: fp.sha256Hex,
              dhashFullHex: fp.dhashFullHex,
              dhashCenterHex: fp.dhashCenterHex,
              phashHex: fp.phashHex,
              embedding: fp.embedding ?? null,
            },
            loadIndex("pet_photo")
          );
          if (check.status === "similar_found" && check.stage !== "none") {
            flag = {
              matchedFingerprintId: check.bestMatchFingerprintId,
              matchStage: check.stage,
              distanceMetric:
                check.stage === "embedding_cosine"
                  ? check.cosineSimilarity
                  : Math.min(check.dhashDistance ?? 64, check.centerDhashDistance ?? 64, check.phashDistance ?? 64),
              rescuerNote: rescuerNote || null,
            };
          }
        }

        const created = ledger.createAppeal({
          petName,
          species,
          locationLabel,
          payoutMode,
          lines,
          isDemoSample: Boolean(body.isDemoSample),
          fingerprint: fp
            ? {
                sha256Hex: fp.sha256Hex,
                dhashFullHex: fp.dhashFullHex,
                dhashCenterHex: fp.dhashCenterHex,
                phashHex: fp.phashHex,
                embeddingInt8B64: fp.embedding ? JSON.stringify(fp.embedding) : null,
                thumbnailDataUrl: fp.thumbnailDataUrl ?? null,
              }
            : undefined,
          flag,
        });
        sendJson(res, 201, created);
        return;
      }

      const appealMatch = pathname.match(/^\/api\/appeals\/([^/]+)$/);
      if (method === "GET" && appealMatch) {
        const detail = ledger.getAppeal(appealMatch[1]);
        sendJson(res, 200, detail);
        return;
      }

      const coverMatch = pathname.match(/^\/api\/appeals\/([^/]+)\/cover$/);
      if (method === "POST" && coverMatch) {
        const appealId = coverMatch[1];
        const body = await readJsonBody(req);
        try {
          const result = ledger.coverBillLine({
            appealId,
            billLineId: String(body.billLineId ?? ""),
            donorDisplayName: typeof body.donorDisplayName === "string" ? body.donorDisplayName : "Anonymous",
            paymentMethod: body.paymentMethod === "fpx_sim" ? "fpx_sim" : "duitnow_qr_sim",
            idempotencyKey: String(body.idempotencyKey ?? ""),
          });
          sendJson(res, 201, { ...result, detail: ledger.getAppeal(appealId) });
          return;
        } catch (err) {
          if (err instanceof LineAlreadyCoveredError) {
            sendJson(res, 409, { error: err.message, code: "LINE_ALREADY_COVERED", detail: ledger.getAppeal(appealId) });
            return;
          }
          throw err;
        }
      }

      const proofMatch = pathname.match(/^\/api\/appeals\/([^/]+)\/proof$/);
      if (method === "POST" && proofMatch) {
        const appealId = proofMatch[1];
        const body = await readJsonBody(req);
        const recFp = body.receiptFingerprint as {
          sha256Hex: string;
          dhashFullHex: string;
          dhashCenterHex: string;
          phashHex: string;
          embedding?: number[];
          thumbnailDataUrl?: string;
        };
        if (!recFp || typeof recFp.sha256Hex !== "string") {
          sendJson(res, 400, { error: "Receipt fingerprint is required." });
          return;
        }
        const candidates = loadIndex("receipt");
        const receiptCheck = checkAgainstIndex(
          {
            role: "receipt",
            sha256Hex: recFp.sha256Hex,
            dhashFullHex: recFp.dhashFullHex,
            dhashCenterHex: recFp.dhashCenterHex,
            phashHex: recFp.phashHex,
            embedding: recFp.embedding ?? null,
          },
          candidates,
          { excludeAppealId: appealId }
        );
        const afterFp = body.afterCareFingerprint as typeof recFp | undefined;
        const result = ledger.submitProof({
          appealId,
          receiptFingerprint: {
            sha256Hex: recFp.sha256Hex,
            dhashFullHex: recFp.dhashFullHex,
            dhashCenterHex: recFp.dhashCenterHex,
            phashHex: recFp.phashHex,
            embeddingInt8B64: recFp.embedding ? JSON.stringify(recFp.embedding) : null,
            thumbnailDataUrl: recFp.thumbnailDataUrl ?? null,
          },
          afterCareFingerprint: afterFp
            ? {
                sha256Hex: afterFp.sha256Hex,
                dhashFullHex: afterFp.dhashFullHex,
                dhashCenterHex: afterFp.dhashCenterHex,
                phashHex: afterFp.phashHex,
                embeddingInt8B64: afterFp.embedding ? JSON.stringify(afterFp.embedding) : null,
                thumbnailDataUrl: afterFp.thumbnailDataUrl ?? null,
              }
            : undefined,
          continuityCosine: typeof body.continuityCosine === "number" ? body.continuityCosine : null,
          clinicNote: typeof body.clinicNote === "string" ? body.clinicNote : undefined,
        });
        sendJson(res, 201, { ...result, receiptCheck, detail: ledger.getAppeal(appealId) });
        return;
      }

      if (method === "GET" && pathname === "/api/flags") {
        const statusParam = parsedUrl.searchParams.get("status") as "open" | "cleared" | "held" | "rejected" | null;
        sendJson(res, 200, { flags: ledger.listReviewFlags(statusParam ?? undefined) });
        return;
      }

      const flagResolveMatch = pathname.match(/^\/api\/flags\/([^/]+)\/resolve$/);
      if (method === "POST" && flagResolveMatch) {
        const body = await readJsonBody(req);
        const decision = body.decision;
        if (decision !== "cleared" && decision !== "held" && decision !== "rejected") {
          sendJson(res, 400, { error: 'Decision must be "cleared", "held", or "rejected".' });
          return;
        }
        const result = ledger.resolveReviewFlag(flagResolveMatch[1], decision);
        sendJson(res, 200, result);
        return;
      }

      if (opts.serveDist && method === "GET" && !pathname.startsWith("/api/")) {
        const rel = pathname === "/" ? "index.html" : pathname.slice(1);
        if (serveSafeFile(res, distDir, rel, rel.startsWith("assets/") ? "public, max-age=31536000, immutable" : "no-cache")) {
          return;
        }
        if (serveSafeFile(res, distDir, "index.html", "no-cache")) {
          return;
        }
      }

      sendJson(res, 404, { error: `Route not found: ${method} ${pathname}` });
    } catch (err) {
      const e = err as Error & { statusCode?: number };
      if (err instanceof NotFoundError) {
        sendJson(res, 404, { error: err.message });
      } else if (err instanceof QuotaExceededError) {
        sendJson(res, 429, { error: err.message });
      } else if (err instanceof RangeError || e.statusCode === 400) {
        sendJson(res, 400, { error: e.message });
      } else if (e.statusCode === 413) {
        sendJson(res, 413, { error: e.message });
      } else {
        sendJson(res, 500, { error: e.message || "Internal server error" });
      }
    }
  });

  const listenPort = opts.port ?? 0;
  await new Promise<void>((resolveListen) => server.listen(listenPort, "127.0.0.1", resolveListen));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : listenPort;

  return {
    server,
    url: `http://127.0.0.1:${port}`,
    getLedger: () => ledger,
    close: async () => {
      await new Promise<void>((resClose, rejClose) => server.close((e) => (e ? rejClose(e) : resClose())));
      ledger.close();
    },
  };
}
