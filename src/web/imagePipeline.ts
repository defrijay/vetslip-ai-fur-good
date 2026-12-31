/**
 * Lazy-loaded client-side image safety & 2-stage visual-trust pipeline.
 * NEVER imported by the Donor Public Appeal landing view so donor page loads 0 KB of ML code.
 *
 * Guarantees:
 * - Validates MIME type and caps file size (warns > 5 MB, hard rejects > 15 MB).
 * - Re-encodes via Canvas (max side 960 px) to strip all EXIF GPS/camera tags before upload.
 * - Stage 1: Canonical bit-identical SHA-256, dHash, center dHash, and pHash matching Python.
 * - Stage 2: Lazy ONNX Runtime Web (WASM) inference on vetslip_embedder_fp16.onnx (2.15 MB, BSD-3)
 *            yielding a 128-d L2-normalized embedding; degrades gracefully to Stage 1 if WASM unavailable.
 */

import {
  dhash64FromRgb,
  dhashCenter64FromRgb,
  phash64FromRgb,
  sha256Bytes,
} from "../shared/imageHash.ts";
import { l2Normalize, rgbToImageNetNchw } from "../shared/imagenetPreprocess.ts";
import type { FingerprintPayload } from "./apiClient.ts";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const SOFT_MAX_BYTES = 5 * 1024 * 1024;
const HARD_MAX_BYTES = 15 * 1024 * 1024;
const MODEL_URL = "/models/vetslip_embedder_fp16.onnx";
const ORT_WASM_PREFIX = "/ort/";

export interface ProcessedImageResult {
  fingerprint: FingerprintPayload;
  previewDataUrl: string;
  wasResized: boolean;
  originalBytes: number;
  width: number;
  height: number;
  stage2Used: boolean;
}

type OrtModule = typeof import("onnxruntime-web/wasm");
let ortPromise: Promise<{ ort: OrtModule; session: import("onnxruntime-web/wasm").InferenceSession }> | null = null;

async function getStage2Session(): Promise<{
  ort: OrtModule;
  session: import("onnxruntime-web/wasm").InferenceSession;
}> {
  if (!ortPromise) {
    ortPromise = (async () => {
      const ort = await import("onnxruntime-web/wasm");
      ort.env.wasm.wasmPaths = ORT_WASM_PREFIX;
      // Single-threaded WASM works everywhere without Cross-Origin-Isolated headers
      ort.env.wasm.numThreads = 1;
      const session = await ort.InferenceSession.create(MODEL_URL, {
        executionProviders: ["wasm"],
      });
      return { ort, session };
    })().catch((err) => {
      ortPromise = null;
      throw err;
    });
  }
  return ortPromise;
}

function rgbaToRgb(rgba: Uint8ClampedArray, pixels: number): Uint8Array {
  const rgb = new Uint8Array(pixels * 3);
  for (let i = 0; i < pixels; i++) {
    rgb[i * 3] = rgba[i * 4];
    rgb[i * 3 + 1] = rgba[i * 4 + 1];
    rgb[i * 3 + 2] = rgba[i * 4 + 2];
  }
  return rgb;
}

async function computeStage2Embedding(canvas: HTMLCanvasElement): Promise<number[] | undefined> {
  try {
    const { ort, session } = await getStage2Session();
    const mCanvas = document.createElement("canvas");
    mCanvas.width = 224;
    mCanvas.height = 224;
    const mCtx = mCanvas.getContext("2d");
    if (!mCtx) return undefined;
    mCtx.drawImage(canvas, 0, 0, 224, 224);
    const imgData = mCtx.getImageData(0, 0, 224, 224);
    const rgb = rgbaToRgb(imgData.data, 224 * 224);
    const nchw = rgbToImageNetNchw(rgb, 224);
    const tensor = new ort.Tensor("float32", nchw, [1, 3, 224, 224]);
    const outputs = await session.run({ input: tensor });
    const raw = outputs.embedding?.data as Float32Array | undefined;
    if (!raw || raw.length === 0) return undefined;
    return l2Normalize(raw);
  } catch {
    // Graceful fallback to Stage 1 perceptual hashes if WASM or model fetch fails
    return undefined;
  }
}

async function decodeToCanvas(blob: Blob, maxSide = 960): Promise<{
  canvas: HTMLCanvasElement;
  hashRgb: Uint8Array;
  hashW: number;
  hashH: number;
  previewDataUrl: string;
  thumbnailDataUrl: string;
}> {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");
  ctx.drawImage(bitmap, 0, 0, w, h);

  // Re-encode via Canvas strips all EXIF tags (GPS, camera serial, timestamp)
  const previewDataUrl = canvas.toDataURL("image/jpeg", 0.82);

  // Compact thumbnail for SQLite index comparison (max side 360 px)
  const tScale = Math.min(1, 360 / Math.max(w, h));
  const tw = Math.max(1, Math.round(w * tScale));
  const th = Math.max(1, Math.round(h * tScale));
  const tCanvas = document.createElement("canvas");
  tCanvas.width = tw;
  tCanvas.height = th;
  const tCtx = tCanvas.getContext("2d");
  if (!tCtx) throw new Error("Thumbnail Canvas 2D context unavailable.");
  tCtx.drawImage(canvas, 0, 0, tw, th);
  const thumbnailDataUrl = tCanvas.toDataURL("image/jpeg", 0.72);

  // Hash buffer at <= 256 px (matches notebook canonical hashing speed & stability)
  const hScale = Math.min(1, 256 / Math.max(w, h));
  const hw = Math.max(1, Math.round(w * hScale));
  const hh = Math.max(1, Math.round(h * hScale));
  const hCanvas = document.createElement("canvas");
  hCanvas.width = hw;
  hCanvas.height = hh;
  const hCtx = hCanvas.getContext("2d");
  if (!hCtx) throw new Error("Hash Canvas 2D context unavailable.");
  hCtx.drawImage(canvas, 0, 0, hw, hh);
  const imgData = hCtx.getImageData(0, 0, hw, hh);
  const hashRgb = rgbaToRgb(imgData.data, hw * hh);

  bitmap.close();
  return { canvas, hashRgb, hashW: hw, hashH: hh, previewDataUrl, thumbnailDataUrl };
}

export async function processImageBlob(
  blob: Blob,
  opts?: { preserveThumbnailUrl?: string }
): Promise<ProcessedImageResult> {
  if (blob.size > HARD_MAX_BYTES) {
    throw new Error("FILE_TOO_LARGE");
  }
  const rawBytes = new Uint8Array(await blob.arrayBuffer());
  const sha256Hex = await sha256Bytes(rawBytes);

  const decoded = await decodeToCanvas(blob, 960);
  const rgbImg = { width: decoded.hashW, height: decoded.hashH, data: decoded.hashRgb };

  const dhashFullHex = dhash64FromRgb(rgbImg);
  const dhashCenterHex = dhashCenter64FromRgb(rgbImg);
  const phashHex = phash64FromRgb(rgbImg);

  // Stage 2: On-device FP16 MobileNetV3-Small 128-d embedding (catches flips & heavy crops)
  const embedding = await computeStage2Embedding(decoded.canvas);

  return {
    fingerprint: {
      sha256Hex,
      dhashFullHex,
      dhashCenterHex,
      phashHex,
      embedding,
      thumbnailDataUrl: opts?.preserveThumbnailUrl ?? decoded.thumbnailDataUrl,
    },
    previewDataUrl: decoded.previewDataUrl,
    wasResized: blob.size > SOFT_MAX_BYTES,
    originalBytes: blob.size,
    width: decoded.canvas.width,
    height: decoded.canvas.height,
    stage2Used: Array.isArray(embedding) && embedding.length === 128,
  };
}

export async function processImageFile(file: File): Promise<ProcessedImageResult> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("NON_IMAGE_FILE");
  }
  return processImageBlob(file);
}

export async function processDemoAssetUrl(url: string): Promise<ProcessedImageResult> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Could not load demo photo (${res.status}).`);
  }
  const blob = await res.blob();
  return processImageBlob(blob, { preserveThumbnailUrl: url });
}
