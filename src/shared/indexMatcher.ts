/**
 * Shared Stage 1 + Stage 2 visual index matching logic (browser, Node, and Workers).
 * Uses non-accusatory language: passing means "no close match found in current index",
 * never "Verified" or "genuine".
 */

import { hammingHex } from "./imageHash.ts";

export interface ImageFingerprint {
  id: string;
  appealId: string;
  role: "pet_photo" | "receipt" | "after_care_photo";
  sha256Hex: string;
  dhashFullHex: string;
  dhashCenterHex: string;
  phashHex: string;
  embedding?: readonly number[] | null;
}

export interface IndexMatchReport {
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
}

export interface MatchThresholds {
  dhashMaxDist: number;
  centerDhashMaxDist: number;
  phashMaxDist: number;
  embeddingMinCosine: number;
}

// Thresholds calibrated against validation split in ml/kaggle_output/metrics.json (M3 128-d: 0.7101 @ 0.1% pair FPR).
// At large index sizes (N >= 10k), tighten threshold or rely on human review queue per index_scaling_empirical.
export const DEFAULT_THRESHOLDS: Record<"pet_photo" | "receipt" | "after_care_photo", MatchThresholds> = {
  pet_photo: {
    dhashMaxDist: 12,
    centerDhashMaxDist: 12,
    phashMaxDist: 10,
    embeddingMinCosine: 0.71,
  },
  after_care_photo: {
    dhashMaxDist: 8,
    centerDhashMaxDist: 8,
    phashMaxDist: 8,
    embeddingMinCosine: 0.93,
  },
  receipt: {
    dhashMaxDist: 4,
    centerDhashMaxDist: 4,
    phashMaxDist: 4,
    embeddingMinCosine: 0.97,
  },
};

const HONEST_DISCLAIMER =
  "This check compares against images already in the VetSlip index only. Passing does not prove an appeal is genuine.";

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number | null {
  if (a.length === 0 || a.length !== b.length) return null;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na * nb);
  return denom > 0 ? dot / denom : null;
}

export function checkAgainstIndex(
  query: Omit<ImageFingerprint, "id" | "appealId">,
  index: readonly ImageFingerprint[],
  opts?: { excludeAppealId?: string; thresholds?: Partial<MatchThresholds> }
): IndexMatchReport {
  const candidates = index.filter(
    (item) => item.role === query.role && (!opts?.excludeAppealId || item.appealId !== opts.excludeAppealId)
  );
  const thr: MatchThresholds = { ...DEFAULT_THRESHOLDS[query.role], ...opts?.thresholds };

  if (candidates.length === 0) {
    return {
      status: "no_match",
      stage: "none",
      bestMatchAppealId: null,
      bestMatchFingerprintId: null,
      dhashDistance: null,
      centerDhashDistance: null,
      phashDistance: null,
      cosineSimilarity: null,
      indexedCount: 0,
      summary: "No earlier images of this type are in the index yet.",
      disclaimer: HONEST_DISCLAIMER,
    };
  }

  // Exact SHA-256 override
  for (const item of candidates) {
    if (item.sha256Hex === query.sha256Hex) {
      return {
        status: "similar_found",
        stage: "exact_sha256",
        bestMatchAppealId: item.appealId,
        bestMatchFingerprintId: item.id,
        dhashDistance: 0,
        centerDhashDistance: 0,
        phashDistance: 0,
        cosineSimilarity: 1,
        indexedCount: candidates.length,
        summary: `Exact file match found with appeal ${item.appealId}. You can replace the file or attach a note for review.`,
        disclaimer: HONEST_DISCLAIMER,
      };
    }
  }

  // Track best perceptual hash match and best embedding match
  let bestPhashItem: ImageFingerprint | null = null;
  let bestPhashDist = 65;
  let bestPhashDetails = { dh: 64, cdh: 64, ph: 64 };

  let bestEmbItem: ImageFingerprint | null = null;
  let bestEmbCos = -1;
  let bestEmbDetails = { dh: 64, cdh: 64, ph: 64 };

  for (const item of candidates) {
    const dh = hammingHex(query.dhashFullHex, item.dhashFullHex);
    const cdh = hammingHex(query.dhashCenterHex, item.dhashCenterHex);
    const ph = hammingHex(query.phashHex, item.phashHex);
    const minDist = Math.min(dh, cdh, ph);

    if (minDist < bestPhashDist) {
      bestPhashDist = minDist;
      bestPhashItem = item;
      bestPhashDetails = { dh, cdh, ph };
    }

    if (query.embedding && item.embedding) {
      const cos = cosineSimilarity(query.embedding, item.embedding);
      if (cos !== null && cos > bestEmbCos) {
        bestEmbCos = cos;
        bestEmbItem = item;
        bestEmbDetails = { dh, cdh, ph };
      }
    }
  }

  const phashHit =
    bestPhashItem !== null &&
    (bestPhashDetails.dh <= thr.dhashMaxDist ||
      bestPhashDetails.cdh <= thr.centerDhashMaxDist ||
      bestPhashDetails.ph <= thr.phashMaxDist);

  if (phashHit && bestPhashItem) {
    return {
      status: "similar_found",
      stage: "perceptual_hash",
      bestMatchAppealId: bestPhashItem.appealId,
      bestMatchFingerprintId: bestPhashItem.id,
      dhashDistance: bestPhashDetails.dh,
      centerDhashDistance: bestPhashDetails.cdh,
      phashDistance: bestPhashDetails.ph,
      cosineSimilarity: bestEmbItem?.id === bestPhashItem.id ? bestEmbCos : null,
      indexedCount: candidates.length,
      summary: `Similar image found in index (appeal ${bestPhashItem.appealId}, min hash distance ${bestPhashDist}/64). Add a note to request human review or choose another photo.`,
      disclaimer: HONEST_DISCLAIMER,
    };
  }

  if (bestEmbItem && bestEmbCos >= thr.embeddingMinCosine) {
    return {
      status: "similar_found",
      stage: "embedding_cosine",
      bestMatchAppealId: bestEmbItem.appealId,
      bestMatchFingerprintId: bestEmbItem.id,
      dhashDistance: bestEmbDetails.dh,
      centerDhashDistance: bestEmbDetails.cdh,
      phashDistance: bestEmbDetails.ph,
      cosineSimilarity: bestEmbCos,
      indexedCount: candidates.length,
      summary: `Visually similar image found in index (appeal ${bestEmbItem.appealId}, cosine ${bestEmbCos.toFixed(2)}). Add a note for review or choose another photo.`,
      disclaimer: HONEST_DISCLAIMER,
    };
  }

  return {
    status: "no_match",
    stage: "none",
    bestMatchAppealId: bestPhashItem?.appealId ?? null,
    bestMatchFingerprintId: bestPhashItem?.id ?? null,
    dhashDistance: bestPhashItem ? bestPhashDetails.dh : null,
    centerDhashDistance: bestPhashItem ? bestPhashDetails.cdh : null,
    phashDistance: bestPhashItem ? bestPhashDetails.ph : null,
    cosineSimilarity: bestEmbItem ? bestEmbCos : null,
    indexedCount: candidates.length,
    summary: `No close match found among ${candidates.length} indexed item${candidates.length === 1 ? "" : "s"}.`,
    disclaimer: HONEST_DISCLAIMER,
  };
}

export interface ContinuitySignal {
  cosineSimilarity: number | null;
  label: "unavailable" | "consistent_appearance" | "review_appearance";
  note: string;
}

export function computeContinuitySignal(
  appealEmbedding?: readonly number[] | null,
  afterCareEmbedding?: readonly number[] | null,
  threshold = 0.68
): ContinuitySignal {
  if (!appealEmbedding || !afterCareEmbedding) {
    return {
      cosineSimilarity: null,
      label: "unavailable",
      note: "Continuity score unavailable without on-device embedding.",
    };
  }
  const cos = cosineSimilarity(appealEmbedding, afterCareEmbedding);
  if (cos === null) {
    return {
      cosineSimilarity: null,
      label: "unavailable",
      note: "Embedding dimension mismatch.",
    };
  }
  if (cos >= threshold) {
    return {
      cosineSimilarity: cos,
      label: "consistent_appearance",
      note: `Appearance looks consistent with appeal photo (cosine ${cos.toFixed(2)}, informational only).`,
    };
  }
  return {
    cosineSimilarity: cos,
    label: "review_appearance",
    note: `After-care photo differs noticeably from appeal photo (cosine ${cos.toFixed(2)}, lighting/angle/fur changes can cause this).`,
  };
}
