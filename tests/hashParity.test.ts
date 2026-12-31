import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  dhash64FromRgb,
  dhashCenter64FromRgb,
  hammingHex,
  phash64FromRgb,
  sha256Bytes,
} from "../src/shared/imageHash.ts";

interface ParityVectorItem {
  id: string;
  width: number;
  height: number;
  rgb_flat: number[];
  expected_dhash_full: string;
  expected_dhash_center: string;
  expected_phash: string;
  expected_raw_sha256: string;
}

interface ParityFile {
  hash_spec: string;
  items: ParityVectorItem[];
}

const parityPath = resolve(process.cwd(), "ml/demo_parity_vectors.json");
const demoDir = resolve(process.cwd(), "assets/demo");
const parity = JSON.parse(readFileSync(parityPath, "utf-8")) as ParityFile;

describe("Python <-> TypeScript Stage 1 hash parity", () => {
  it("matches exact 0-bit Hamming distance for every demo fixture", async () => {
    expect(parity.hash_spec).toBe("canonical-box-rgb-luma-dct2-v1");
    expect(parity.items.length).toBeGreaterThanOrEqual(4);

    for (const item of parity.items) {
      const rgb = {
        width: item.width,
        height: item.height,
        data: Uint8Array.from(item.rgb_flat),
      };

      const gotDhash = dhash64FromRgb(rgb);
      const gotCenter = dhashCenter64FromRgb(rgb);
      const gotPhash = phash64FromRgb(rgb);

      expect(hammingHex(gotDhash, item.expected_dhash_full), `dHash mismatch on ${item.id}`).toBe(0);
      expect(hammingHex(gotCenter, item.expected_dhash_center), `center dHash mismatch on ${item.id}`).toBe(0);
      expect(hammingHex(gotPhash, item.expected_phash), `pHash mismatch on ${item.id}`).toBe(0);

      const rawBytes = new Uint8Array(readFileSync(resolve(demoDir, item.id)));
      const gotSha = await sha256Bytes(rawBytes);
      expect(gotSha, `SHA-256 mismatch on ${item.id}`).toBe(item.expected_raw_sha256);
    }
  });

  it("matches exact 0-bit Hamming distance on synthetic Kaggle GPU parity_vectors.json", () => {
    const kaggleParityPath = resolve(process.cwd(), "ml/kaggle_output/parity_vectors.json");
    const kp = JSON.parse(readFileSync(kaggleParityPath, "utf-8")) as ParityFile;
    expect(kp.hash_spec).toBe("canonical-box-rgb-luma-dct2-v1");
    expect(kp.items.length).toBeGreaterThanOrEqual(4);

    for (const item of kp.items) {
      const rgb = {
        width: item.width,
        height: item.height,
        data: Uint8Array.from(item.rgb_flat),
      };
      expect(hammingHex(dhash64FromRgb(rgb), item.expected_dhash_full), `Kaggle dHash mismatch on ${item.id}`).toBe(0);
      expect(
        hammingHex(dhashCenter64FromRgb(rgb), item.expected_dhash_center),
        `Kaggle center dHash mismatch on ${item.id}`
      ).toBe(0);
      expect(hammingHex(phash64FromRgb(rgb), item.expected_phash), `Kaggle pHash mismatch on ${item.id}`).toBe(0);
    }
  });
});
