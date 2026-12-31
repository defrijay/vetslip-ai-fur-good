import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { IMAGENET_MEAN, IMAGENET_STD, l2Normalize, rgbToImageNetNchw } from "../src/shared/imagenetPreprocess.ts";
import { checkAgainstIndex, cosineSimilarity } from "../src/shared/indexMatcher.ts";

describe("Stage 2 ONNX preprocessing and seed embedding parity", () => {
  it("normalizes RGB uint8 pixels to canonical ImageNet NCHW float32", () => {
    // 2x2 synthetic RGB patch: pure black, pure white, pure red, mid gray
    const rgb = new Uint8Array([
      0, 0, 0,
      255, 255, 255,
      255, 0, 0,
      128, 128, 128,
    ]);
    const nchw = rgbToImageNetNchw(rgb, 2);
    expect(nchw.length).toBe(3 * 4);
    // R channel (indices 0..3)
    expect(nchw[0]).toBeCloseTo((0 - IMAGENET_MEAN[0]) / IMAGENET_STD[0], 5);
    expect(nchw[1]).toBeCloseTo((1 - IMAGENET_MEAN[0]) / IMAGENET_STD[0], 5);
    expect(nchw[2]).toBeCloseTo((1 - IMAGENET_MEAN[0]) / IMAGENET_STD[0], 5);
    // G channel (indices 4..7): red pixel has G=0
    expect(nchw[6]).toBeCloseTo((0 - IMAGENET_MEAN[1]) / IMAGENET_STD[1], 5);
    // B channel (indices 8..11): mid gray pixel
    expect(nchw[11]).toBeCloseTo((128 / 255 - IMAGENET_MEAN[2]) / IMAGENET_STD[2], 5);
  });

  it("L2-normalizes vectors cleanly and handles zero vectors", () => {
    const unit = l2Normalize([3, 4]);
    expect(unit[0]).toBeCloseTo(0.6, 5);
    expect(unit[1]).toBeCloseTo(0.8, 5);
    expect(l2Normalize([0, 0, 0])).toEqual([0, 0, 0]);
  });

  it("catches flipped Oyen via Stage 2 cosine even when Stage 1 hashes miss", () => {
    const seed = JSON.parse(
      readFileSync(resolve(process.cwd(), "ml/demo_seed_embeddings.json"), "utf-8")
    ) as {
      dim: number;
      flipped_oyen_expected_cos: number;
      items: Record<
        string,
        { sha256Hex: string; dhashFullHex: string; dhashCenterHex: string; phashHex: string; embedding: number[] }
      >;
    };

    const oyen = seed.items["pets/ginger_cat_1.jpg"];
    const kopi = seed.items["pets/stray_dog_1.jpg"];
    const mochi = seed.items["pets/puppy_1.jpg"];

    expect(oyen.embedding.length).toBe(128);
    expect(kopi.embedding.length).toBe(128);
    expect(mochi.embedding.length).toBe(128);

    // Distinct seeded pets stay far below the 0.71 threshold
    expect(cosineSimilarity(oyen.embedding, kopi.embedding)!).toBeLessThan(0.35);
    expect(cosineSimilarity(oyen.embedding, mochi.embedding)!).toBeLessThan(0.35);
    // Flipped Oyen stays well above the 0.71 threshold
    expect(seed.flipped_oyen_expected_cos).toBeGreaterThan(0.9);

    // Simulate a flipped/heavily altered query whose Stage 1 perceptual hashes completely miss (0xFFFF...),
    // proving Stage 2 embedding_cosine catches it cleanly!
    const report = checkAgainstIndex(
      {
        role: "pet_photo",
        sha256Hex: "f".repeat(64),
        dhashFullHex: "ffffffffffffffff",
        dhashCenterHex: "ffffffffffffffff",
        phashHex: "ffffffffffffffff",
        embedding: oyen.embedding,
      },
      [
        {
          id: "FP-SEED-OYEN",
          appealId: "VS-2026-0104",
          role: "pet_photo",
          sha256Hex: oyen.sha256Hex,
          dhashFullHex: oyen.dhashFullHex,
          dhashCenterHex: oyen.dhashCenterHex,
          phashHex: oyen.phashHex,
          embedding: oyen.embedding,
        },
      ]
    );
    expect(report.status).toBe("similar_found");
    expect(report.stage).toBe("embedding_cosine");
    expect(report.bestMatchAppealId).toBe("VS-2026-0104");
    expect(report.cosineSimilarity).toBeGreaterThan(0.99);
  });
});
