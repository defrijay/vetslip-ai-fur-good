import { afterEach, describe, expect, it } from "vitest";
import { type VetSlipServerHandle, createVetSlipServer } from "../src/server/httpServer.ts";

let handle: VetSlipServerHandle | null = null;

afterEach(async () => {
  if (handle) {
    await handle.close();
    handle = null;
  }
});

describe("VetSlip HTTP API integration", () => {
  it("serves health, seeded demo appeals, and safe static demo assets", async () => {
    handle = await createVetSlipServer({ dbPath: ":memory:", seedOnStart: true });
    const health = await fetch(`${handle.url}/api/health`).then((r) => r.json());
    expect(health.ok).toBe(true);
    expect(health.indexedCount).toBeGreaterThanOrEqual(2);

    const list = await fetch(`${handle.url}/api/appeals`).then((r) => r.json());
    expect(list.appeals.length).toBe(3);
    expect(list.appeals[0].pet_thumbnail_url).toMatch(/^\/demo-assets\/pets\//);

    const oyenDetail = await fetch(`${handle.url}/api/appeals/VS-2026-0104`).then((r) => r.json());
    expect(oyenDetail.appeal.pet_thumbnail_url).toBe("/demo-assets/pets/ginger_cat_1.jpg");
    expect(oyenDetail.events.length).toBeGreaterThanOrEqual(2);
    expect(oyenDetail.proofs).toEqual([]);

    const imgRes = await fetch(`${handle.url}/demo-assets/pets/ginger_cat_1.jpg`);
    expect(imgRes.status).toBe(200);
    expect(imgRes.headers.get("content-type")).toBe("image/jpeg");

    // Block path traversal attempts
    const trav = await fetch(`${handle.url}/demo-assets/../../package.json`);
    expect([403, 404]).toContain(trav.status);

    // Reset endpoint restores clean 3-appeal seeded state
    const resetRes = await fetch(`${handle.url}/api/demo/reset`, { method: "POST" }).then((r) => r.json());
    expect(resetRes.ok).toBe(true);
    expect(resetRes.appeals.length).toBe(3);
  });

  it("checks visual index, handles double-funding 409 conflict, submits proof, and clears disputed flags", async () => {
    handle = await createVetSlipServer({ dbPath: ":memory:", seedOnStart: true });

    // Create fresh appeal
    const createRes = await fetch(`${handle.url}/api/appeals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        petName: "Bento",
        species: "cat",
        locationLabel: "Shah Alam",
        payoutMode: "clinic_direct",
        lines: [
          { label: "Deworming", amountSen: 2500 },
          { label: "Vaccine", amountSen: 4500 },
        ],
        fingerprint: {
          sha256Hex: "c".repeat(64),
          dhashFullHex: "0123456789abcdef",
          dhashCenterHex: "0123456789abcdef",
          phashHex: "fedcba9876543210",
        },
      }),
    });
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    expect(created.status).toBe("published");

    // Duplicate index check catches exact match
    const checkDup = await fetch(`${handle.url}/api/index/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: "pet_photo",
        sha256Hex: "c".repeat(64),
        dhashFullHex: "0123456789abcdef",
        dhashCenterHex: "0123456789abcdef",
        phashHex: "fedcba9876543210",
      }),
    }).then((r) => r.json());
    expect(checkDup.status).toBe("similar_found");
    expect(checkDup.stage).toBe("exact_sha256");

    // First donor covers line 1
    const c1 = await fetch(`${handle.url}/api/appeals/${created.appealId}/cover`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        billLineId: `${created.appealId}-L1`,
        donorDisplayName: "Farah",
        paymentMethod: "duitnow_qr_sim",
        idempotencyKey: "api-idem-1",
      }),
    });
    expect(c1.status).toBe(201);

    // Second donor racing on same line gets HTTP 409 Conflict with refreshed slip
    const c2 = await fetch(`${handle.url}/api/appeals/${created.appealId}/cover`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        billLineId: `${created.appealId}-L1`,
        donorDisplayName: "Lim",
        paymentMethod: "fpx_sim",
        idempotencyKey: "api-idem-2",
      }),
    });
    expect(c2.status).toBe(409);
    const c2Body = await c2.json();
    expect(c2Body.code).toBe("LINE_ALREADY_COVERED");
    expect(c2Body.detail.lines[0].donor_display_name).toBe("Farah");

    // Submit proof
    const proofRes = await fetch(`${handle.url}/api/appeals/${created.appealId}/proof`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        receiptFingerprint: {
          sha256Hex: "d".repeat(64),
          dhashFullHex: "1111111111111111",
          dhashCenterHex: "1111111111111111",
          phashHex: "2222222222222222",
        },
        clinicNote: "Treated at Klinik Demo",
      }),
    });
    expect(proofRes.status).toBe(201);
    const proofBody = await proofRes.json();
    expect(proofBody.appealStatus).toBe("proof_submitted");

    // Create a duplicate appeal with rescuer dispute note -> queued for admin review -> cleared
    const dupAppeal = await fetch(`${handle.url}/api/appeals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        petName: "Bento Duplicate Test",
        species: "cat",
        locationLabel: "Shah Alam",
        payoutMode: "clinic_direct",
        lines: [{ label: "Follow-up", amountSen: 3000 }],
        rescuerNote: "Re-uploading my own photo for check-up.",
        fingerprint: {
          sha256Hex: "c".repeat(64),
          dhashFullHex: "0123456789abcdef",
          dhashCenterHex: "0123456789abcdef",
          phashHex: "fedcba9876543210",
        },
      }),
    }).then((r) => r.json());
    expect(dupAppeal.status).toBe("disputed");

    const flags = await fetch(`${handle.url}/api/flags?status=open`).then((r) => r.json());
    expect(flags.flags.length).toBe(1);

    const resolveRes = await fetch(`${handle.url}/api/flags/${dupAppeal.flagId}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision: "cleared" }),
    });
    expect(resolveRes.status).toBe(200);
    expect((await resolveRes.json()).appealStatus).toBe("published");
  });

  it("rejects malformed amounts and invalid hash payloads with 400", async () => {
    handle = await createVetSlipServer({ dbPath: ":memory:", seedOnStart: false });
    const badAppeal = await fetch(`${handle.url}/api/appeals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        petName: "Bad",
        species: "cat",
        lines: [{ label: "Free", amountSen: -100 }],
      }),
    });
    expect(badAppeal.status).toBe(400);

    const badHash = await fetch(`${handle.url}/api/index/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sha256Hex: "short", dhashFullHex: "00", phashHex: "00" }),
    });
    expect(badHash.status).toBe(400);
  });
});
