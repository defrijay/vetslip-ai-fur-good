/**
 * Deterministic demo seed using verified CC0 photos from assets/demo/pets/.
 * No PetFinder.my competition images are loaded or shipped in the public demo.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { sha256Bytes } from "../shared/imageHash.ts";
import { VetSlipLedger } from "./ledger.ts";

interface ParityItem {
  id: string;
  expected_dhash_full: string;
  expected_dhash_center: string;
  expected_phash: string;
  expected_raw_sha256: string;
}

function loadParityMap(rootDir: string): Map<string, ParityItem> {
  const map = new Map<string, ParityItem>();
  try {
    const raw = JSON.parse(readFileSync(resolve(rootDir, "ml/demo_parity_vectors.json"), "utf-8")) as {
      items: ParityItem[];
    };
    for (const item of raw.items) {
      map.set(item.id, item);
    }
  } catch {
    // Fallback below uses deterministic zero hashes if fixture missing
  }
  return map;
}

async function fileSha(rootDir: string, rel: string, fallback: string): Promise<string> {
  try {
    const buf = readFileSync(resolve(rootDir, "assets/demo", rel));
    return await sha256Bytes(new Uint8Array(buf));
  } catch {
    return fallback;
  }
}

interface SeedEmbeddingItem {
  sha256Hex: string;
  dhashFullHex: string;
  dhashCenterHex: string;
  phashHex: string;
  embedding: number[];
}

function loadSeedEmbeddings(rootDir: string): Record<string, SeedEmbeddingItem> {
  try {
    const raw = JSON.parse(readFileSync(resolve(rootDir, "ml/demo_seed_embeddings.json"), "utf-8")) as {
      items: Record<string, SeedEmbeddingItem>;
    };
    return raw.items ?? {};
  } catch {
    return {};
  }
}

export async function seedDemoLedger(ledger: VetSlipLedger, rootDir = process.cwd()): Promise<void> {
  const pmap = loadParityMap(rootDir);
  const emap = loadSeedEmbeddings(rootDir);
  const ginger = pmap.get("pets/ginger_cat_1.jpg");
  const dog1 = pmap.get("pets/stray_dog_1.jpg");
  const oyenEmb = emap["pets/ginger_cat_1.jpg"];
  const kopiEmb = emap["pets/stray_dog_1.jpg"];
  const mochiEmb = emap["pets/puppy_1.jpg"];

  // 1. Oyen (ginger stray cat, partly covered — matches Judge Tour & altered-copy catch demo)
  const oyen = ledger.createAppeal({
    id: "VS-2026-0104",
    petName: "Oyen",
    species: "cat",
    locationLabel: "Petaling Jaya, Selangor",
    payoutMode: "clinic_direct",
    isDemoSample: true,
    lines: [
      { label: "Deworming tablet", amountSen: 2500 },
      { label: "FVRCP vaccine (dose 1)", amountSen: 4500 },
      { label: "Neutering (clinic est.)", amountSen: 15000 },
    ],
    fingerprint: {
      sha256Hex: ginger?.expected_raw_sha256 ?? (await fileSha(rootDir, "pets/ginger_cat_1.jpg", "1".repeat(64))),
      dhashFullHex: ginger?.expected_dhash_full ?? oyenEmb?.dhashFullHex ?? "1111222233334444",
      dhashCenterHex: ginger?.expected_dhash_center ?? oyenEmb?.dhashCenterHex ?? "1111222233334444",
      phashHex: ginger?.expected_phash ?? oyenEmb?.phashHex ?? "1111222233334444",
      embeddingInt8B64: oyenEmb?.embedding ? JSON.stringify(oyenEmb.embedding) : null,
      thumbnailDataUrl: "/demo-assets/pets/ginger_cat_1.jpg",
    },
  });

  ledger.coverBillLine({
    appealId: oyen.appealId,
    billLineId: `${oyen.appealId}-L1`,
    donorDisplayName: "Aina K. (demo)",
    paymentMethod: "duitnow_qr_sim",
    idempotencyKey: "seed-oyen-l1",
  });

  // 2. Kopi (brown stray dog, published open bill)
  ledger.createAppeal({
    id: "VS-2026-0108",
    petName: "Kopi",
    species: "dog",
    locationLabel: "Bangsar, Kuala Lumpur",
    payoutMode: "clinic_direct",
    isDemoSample: true,
    lines: [
      { label: "Wound cleaning & dressing", amountSen: 6000 },
      { label: "Antibiotic course (7 days)", amountSen: 3800 },
      { label: "Medical collar (M)", amountSen: 1800 },
    ],
    fingerprint: {
      sha256Hex: dog1?.expected_raw_sha256 ?? (await fileSha(rootDir, "pets/stray_dog_1.jpg", "2".repeat(64))),
      dhashFullHex: dog1?.expected_dhash_full ?? kopiEmb?.dhashFullHex ?? "aaaabbbbccccdddd",
      dhashCenterHex: dog1?.expected_dhash_center ?? kopiEmb?.dhashCenterHex ?? "aaaabbbbccccdddd",
      phashHex: dog1?.expected_phash ?? kopiEmb?.phashHex ?? "aaaabbbbccccdddd",
      embeddingInt8B64: kopiEmb?.embedding ? JSON.stringify(kopiEmb.embedding) : null,
      thumbnailDataUrl: "/demo-assets/pets/stray_dog_1.jpg",
    },
  });

  // 3. Mochi (puppy, distinct image)
  ledger.createAppeal({
    id: "VS-2026-0112",
    petName: "Mochi",
    species: "dog",
    locationLabel: "Bayan Lepas, Pulau Pinang",
    payoutMode: "shelter_registered",
    isDemoSample: true,
    lines: [
      { label: "Puppy DHPP vaccine", amountSen: 5500 },
      { label: "Tick & flea spot-on", amountSen: 3500 },
      { label: "Medical boarding (3 nights)", amountSen: 9000 },
    ],
    fingerprint: {
      sha256Hex: mochiEmb?.sha256Hex ?? (await fileSha(rootDir, "pets/puppy_1.jpg", "3".repeat(64))),
      dhashFullHex: mochiEmb?.dhashFullHex ?? "0f0f1e1e2d2d3c3c",
      dhashCenterHex: mochiEmb?.dhashCenterHex ?? "0f0f1e1e2d2d3c3c",
      phashHex: mochiEmb?.phashHex ?? "5a5a696978788787",
      embeddingInt8B64: mochiEmb?.embedding ? JSON.stringify(mochiEmb.embedding) : null,
      thumbnailDataUrl: "/demo-assets/pets/puppy_1.jpg",
    },
  });
}
