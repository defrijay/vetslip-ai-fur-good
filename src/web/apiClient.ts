import type { AppealStatus } from "../shared/lifecycle.ts";
import type { PaymentMethod } from "../shared/money.ts";

export interface AppealSummaryDto {
  id: string;
  pet_name: string;
  species: "cat" | "dog" | "other";
  location_label: string;
  status: AppealStatus;
  payout_mode: "clinic_direct" | "shelter_registered";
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

export interface BillLineDto {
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

export interface ProofDto {
  id: string;
  appeal_id: string;
  continuity_cosine: number | null;
  clinic_note: string | null;
  receipt_thumbnail_url: string | null;
  after_care_thumbnail_url: string | null;
  created_at: string;
}

export interface AuditEventDto {
  id: number;
  appeal_id: string;
  actor: string;
  event_type: string;
  payload_json: string;
  created_at: string;
}

export interface AppealDetailDto {
  appeal: AppealSummaryDto;
  lines: BillLineDto[];
  proofs: ProofDto[];
  events: AuditEventDto[];
}

export interface IndexCheckResponse {
  status: "no_match" | "similar_found";
  stage: "none" | "exact_sha256" | "perceptual_hash" | "embedding_cosine";
  bestMatchAppealId: string | null;
  bestMatchFingerprintId: string | null;
  dhashDistance: number | null;
  centerDhashDistance: number | null;
  phashDistance: number | null;
  cosineSimilarity: number | null;
  indexedCount: number;
  summary: string;
  disclaimer: string;
  matchedThumbnailUrl: string | null;
  matchedPetName: string | null;
}

export interface FingerprintPayload {
  sha256Hex: string;
  dhashFullHex: string;
  dhashCenterHex: string;
  phashHex: string;
  embedding?: number[];
  thumbnailDataUrl?: string;
}

export interface ReviewFlagDto {
  id: string;
  appeal_id: string;
  pet_name: string;
  appeal_status: AppealStatus;
  appeal_thumbnail_url: string | null;
  matched_appeal_id: string | null;
  matched_pet_name: string | null;
  matched_thumbnail_url: string | null;
  match_stage: string;
  distance_metric: number | null;
  rescuer_note: string | null;
  status: "open" | "cleared" | "held" | "rejected";
  created_at: string;
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      body?: unknown;
    };
    err.status = res.status;
    err.body = data;
    throw err;
  }
  return data;
}

export async function fetchAppeals(): Promise<AppealSummaryDto[]> {
  const data = await parseJson<{ appeals: AppealSummaryDto[] }>(await fetch("/api/appeals"));
  return data.appeals;
}

export async function fetchAppealDetail(appealId: string): Promise<AppealDetailDto> {
  return parseJson<AppealDetailDto>(await fetch(`/api/appeals/${encodeURIComponent(appealId)}`));
}

export async function checkImageIndex(
  role: "pet_photo" | "receipt" | "after_care_photo",
  fp: FingerprintPayload,
  excludeAppealId?: string
): Promise<IndexCheckResponse> {
  return parseJson<IndexCheckResponse>(
    await fetch("/api/index/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role,
        sha256Hex: fp.sha256Hex,
        dhashFullHex: fp.dhashFullHex,
        dhashCenterHex: fp.dhashCenterHex,
        phashHex: fp.phashHex,
        embedding: fp.embedding,
        excludeAppealId,
      }),
    })
  );
}

export async function createAppealApi(payload: {
  petName: string;
  species: "cat" | "dog" | "other";
  locationLabel: string;
  payoutMode: "clinic_direct" | "shelter_registered";
  lines: Array<{ label: string; amountSen: number }>;
  fingerprint: FingerprintPayload;
  rescuerNote?: string;
  isDemoSample?: boolean;
}): Promise<{ appealId: string; status: AppealStatus; flagId: string | null }> {
  return parseJson(
    await fetch("/api/appeals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  );
}

export interface CoverLineResponse {
  pledge: {
    id: string;
    appeal_id: string;
    bill_line_id: string;
    donor_display_name: string;
    payment_method: PaymentMethod;
    amount_sen: number;
    est_gateway_fee_sen: number;
    created_at: string;
  };
  appealStatus: AppealStatus;
  detail: AppealDetailDto;
}

export async function coverLineApi(payload: {
  appealId: string;
  billLineId: string;
  donorDisplayName: string;
  paymentMethod: PaymentMethod;
  idempotencyKey: string;
}): Promise<CoverLineResponse> {
  return parseJson<CoverLineResponse>(
    await fetch(`/api/appeals/${encodeURIComponent(payload.appealId)}/cover`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  );
}

export async function submitProofApi(payload: {
  appealId: string;
  receiptFingerprint: FingerprintPayload;
  afterCareFingerprint?: FingerprintPayload;
  clinicNote?: string;
}): Promise<{ proofId: string; appealStatus: AppealStatus; receiptCheck: IndexCheckResponse; detail: AppealDetailDto }> {
  return parseJson(
    await fetch(`/api/appeals/${encodeURIComponent(payload.appealId)}/proof`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  );
}

export async function fetchFlags(): Promise<ReviewFlagDto[]> {
  const data = await parseJson<{ flags: ReviewFlagDto[] }>(await fetch("/api/flags"));
  return data.flags;
}

export async function resolveFlagApi(flagId: string, decision: "cleared" | "held" | "rejected"): Promise<void> {
  await parseJson(
    await fetch(`/api/flags/${encodeURIComponent(flagId)}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    })
  );
}

export async function resetDemoApi(): Promise<void> {
  await parseJson(await fetch("/api/demo/reset", { method: "POST" }));
}
