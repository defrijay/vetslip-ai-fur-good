/**
 * Pure TypeScript Stage 1 visual fingerprinting for VetSlip.
 * Bit-identical specification matching `ml/visual_trust.py`:
 * - Canonical box-area RGB downsampler over uint8 pixels.
 * - Luma: floor(0.299 * R + 0.587 * G + 0.114 * B + 0.5).
 * - dHash (64-bit): 9x8 luma, bit = 1 iff gray[y, x+1] > gray[y, x].
 * - Center dHash (64-bit): central 70% crop (floor margins) -> dHash.
 * - pHash (64-bit): 32x32 luma -> separable orthonormal 2D DCT-II ->
 *   top-left 8x8 -> bit = 1 iff coef > median(63 AC coefs excluding DC[0,0]).
 */

export interface RgbImage {
  width: number;
  height: number;
  data: Uint8Array | Uint8ClampedArray;
}

interface BoxWeight {
  index: number;
  weight: number;
}

function boxWeights1D(srcLen: number, dstLen: number): BoxWeight[][] {
  const scale = srcLen / dstLen;
  const mapping: BoxWeight[][] = [];
  for (let d = 0; d < dstLen; d++) {
    const start = d * scale;
    const end = (d + 1) * scale;
    const i0 = Math.floor(start);
    const i1 = Math.min(Math.ceil(end), srcLen);
    const items: BoxWeight[] = [];
    let total = 0;
    for (let i = i0; i < i1; i++) {
      const overlap = Math.min(end, i + 1) - Math.max(start, i);
      if (overlap > 0) {
        items.push({ index: i, weight: overlap });
        total += overlap;
      }
    }
    mapping.push(items.map((it) => ({ index: it.index, weight: it.weight / total })));
  }
  return mapping;
}

export function boxDownsampleRgb(img: RgbImage, outW: number, outH: number): RgbImage {
  const { width: w, height: h, data: src } = img;
  if (src.length !== w * h * 3) {
    throw new Error(`Expected RGB buffer length ${w * h * 3}, got ${src.length}.`);
  }

  const wx = boxWeights1D(w, outW);
  const tmp = new Float64Array(h * outW * 3);
  for (let y = 0; y < h; y++) {
    const rowOff = y * w * 3;
    const dstRowOff = y * outW * 3;
    for (let dx = 0; dx < outW; dx++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (const wt of wx[dx]) {
        const sOff = rowOff + wt.index * 3;
        r += src[sOff] * wt.weight;
        g += src[sOff + 1] * wt.weight;
        b += src[sOff + 2] * wt.weight;
      }
      const dOff = dstRowOff + dx * 3;
      tmp[dOff] = r;
      tmp[dOff + 1] = g;
      tmp[dOff + 2] = b;
    }
  }

  const wy = boxWeights1D(h, outH);
  const out = new Uint8Array(outW * outH * 3);
  for (let dy = 0; dy < outH; dy++) {
    const dstRowOff = dy * outW * 3;
    for (let dx = 0; dx < outW; dx++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (const wt of wy[dy]) {
        const tOff = (wt.index * outW + dx) * 3;
        r += tmp[tOff] * wt.weight;
        g += tmp[tOff + 1] * wt.weight;
        b += tmp[tOff + 2] * wt.weight;
      }
      const dOff = dstRowOff + dx * 3;
      out[dOff] = Math.max(0, Math.min(255, Math.floor(r + 0.5)));
      out[dOff + 1] = Math.max(0, Math.min(255, Math.floor(g + 0.5)));
      out[dOff + 2] = Math.max(0, Math.min(255, Math.floor(b + 0.5)));
    }
  }

  return { width: outW, height: outH, data: out };
}

function rgbToLuma(img: RgbImage): Float64Array {
  const n = img.width * img.height;
  const gray = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const off = i * 3;
    gray[i] = Math.floor(0.299 * img.data[off] + 0.587 * img.data[off + 1] + 0.114 * img.data[off + 2] + 0.5);
  }
  return gray;
}

function bitsToHex64(bits: readonly number[]): string {
  if (bits.length !== 64) {
    throw new Error(`Expected 64 bits, got ${bits.length}.`);
  }
  let val = 0n;
  for (const b of bits) {
    val = (val << 1n) | (b ? 1n : 0n);
  }
  return val.toString(16).padStart(16, "0");
}

export function dhash64FromRgb(img: RgbImage): string {
  const small = boxDownsampleRgb(img, 9, 8);
  const gray = rgbToLuma(small);
  const bits: number[] = [];
  for (let y = 0; y < 8; y++) {
    const row = y * 9;
    for (let x = 0; x < 8; x++) {
      bits.push(gray[row + x + 1] > gray[row + x] ? 1 : 0);
    }
  }
  return bitsToHex64(bits);
}

export function centerCropRgb(img: RgbImage, frac = 0.7): RgbImage {
  const cw = Math.max(1, Math.floor(img.width * frac));
  const ch = Math.max(1, Math.floor(img.height * frac));
  const x0 = Math.floor((img.width - cw) / 2);
  const y0 = Math.floor((img.height - ch) / 2);
  const out = new Uint8Array(cw * ch * 3);
  for (let y = 0; y < ch; y++) {
    const srcStart = ((y0 + y) * img.width + x0) * 3;
    const dstStart = y * cw * 3;
    out.set(img.data.subarray(srcStart, srcStart + cw * 3), dstStart);
  }
  return { width: cw, height: ch, data: out };
}

export function dhashCenter64FromRgb(img: RgbImage, frac = 0.7): string {
  return dhash64FromRgb(centerCropRgb(img, frac));
}

const DCT_32: Float64Array = (() => {
  const n = 32;
  const mat = new Float64Array(n * n);
  const factor = Math.PI / n;
  for (let k = 0; k < n; k++) {
    const alpha = k === 0 ? Math.sqrt(1 / n) : Math.sqrt(2 / n);
    for (let i = 0; i < n; i++) {
      mat[k * n + i] = alpha * Math.cos((i + 0.5) * k * factor);
    }
  }
  return mat;
})();

export function phash64FromRgb(img: RgbImage): string {
  const n = 32;
  const small = boxDownsampleRgb(img, n, n);
  const gray = rgbToLuma(small);

  // tmp = DCT_32 @ gray
  const tmp = new Float64Array(n * n);
  for (let r = 0; r < n; r++) {
    const dOff = r * n;
    for (let c = 0; c < n; c++) {
      let sum = 0;
      for (let k = 0; k < n; k++) {
        sum += DCT_32[dOff + k] * gray[k * n + c];
      }
      tmp[dOff + c] = sum;
    }
  }

  // Only need top-left 8x8 of tmp @ DCT_32.T
  const low = new Float64Array(64);
  for (let r = 0; r < 8; r++) {
    const tOff = r * n;
    for (let c = 0; c < 8; c++) {
      const dOff = c * n;
      let sum = 0;
      for (let k = 0; k < n; k++) {
        sum += tmp[tOff + k] * DCT_32[dOff + k];
      }
      low[r * 8 + c] = sum;
    }
  }

  const acSorted = Array.from(low.subarray(1)).sort((a, b) => a - b);
  const median = acSorted[31]; // 63 elements -> exact middle index 31
  const bits: number[] = [];
  for (let i = 0; i < 64; i++) {
    bits.push(low[i] > median ? 1 : 0);
  }
  return bitsToHex64(bits);
}

export function hammingHex(a: string, b: string): number {
  if (a.length !== b.length) {
    throw new Error("Hex hashes must have equal length.");
  }
  let x = BigInt("0x" + a) ^ BigInt("0x" + b);
  let count = 0;
  while (x > 0n) {
    count += Number(x & 1n);
    x >>= 1n;
  }
  return count;
}

export async function sha256Bytes(raw: Uint8Array): Promise<string> {
  const copy = new Uint8Array(raw.byteLength);
  copy.set(raw);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", copy.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
