import { afterEach, describe, expect, it } from "vitest";
import {
  LineAlreadyCoveredError,
  QuotaExceededError,
  VetSlipLedger,
} from "../src/server/ledger.ts";

let ledger: VetSlipLedger | null = null;

afterEach(() => {
  ledger?.close();
  ledger = null;
});

function sampleAppeal(led: VetSlipLedger, overrides?: Parameters<VetSlipLedger["createAppeal"]>[0]) {
  return led.createAppeal({
    petName: "Oyen",
    species: "cat",
    locationLabel: "Petaling Jaya",
    payoutMode: "clinic_direct",
    lines: [
      { label: "Deworming", amountSen: 2500 },
      { label: "FVRCP vaccine", amountSen: 4500 },
    ],
    isDemoSample: true,
    ...overrides,
  });
}

describe("VetSlipLedger (SQLite atomic state)", () => {
  it("runs full happy path: publish -> partial -> full -> proof", () => {
    ledger = new VetSlipLedger(":memory:");
    const created = sampleAppeal(ledger);
    expect(created.status).toBe("published");
    expect(created.totalSen).toBe(7000);

    const p1 = ledger.coverBillLine({
      appealId: created.appealId,
      billLineId: `${created.appealId}-L1`,
      donorDisplayName: "Aina",
      paymentMethod: "duitnow_qr_sim",
      idempotencyKey: "idem-1",
    });
    expect(p1.appealStatus).toBe("partly_covered");
    expect(p1.idempotentReplay).toBe(false);
    expect(p1.pledge.amount_sen).toBe(2500);
    expect(p1.pledge.est_gateway_fee_sen).toBe(0);

    const p2 = ledger.coverBillLine({
      appealId: created.appealId,
      billLineId: `${created.appealId}-L2`,
      donorDisplayName: "",
      paymentMethod: "fpx_sim",
      idempotencyKey: "idem-2",
    });
    expect(p2.appealStatus).toBe("fully_covered");
    expect(p2.pledge.donor_display_name).toBe("Anonymous");
    expect(p2.pledge.est_gateway_fee_sen).toBe(100);

    const proof = ledger.submitProof({
      appealId: created.appealId,
      receiptFingerprint: {
        sha256Hex: "a".repeat(64),
        dhashFullHex: "0".repeat(16),
        dhashCenterHex: "0".repeat(16),
        phashHex: "0".repeat(16),
      },
      afterCareFingerprint: {
        sha256Hex: "b".repeat(64),
        dhashFullHex: "1".repeat(16),
        dhashCenterHex: "1".repeat(16),
        phashHex: "1".repeat(16),
      },
      continuityCosine: 0.81,
      clinicNote: "Treated at Klinik Demo",
    });
    expect(proof.appealStatus).toBe("proof_submitted");

    const loaded = ledger.getAppeal(created.appealId);
    expect(loaded.appeal.covered_sen).toBe(7000);
    expect(loaded.lines[0].donor_display_name).toBe("Aina");
  });

  it("prevents two donors from covering the same bill line (race guard)", () => {
    ledger = new VetSlipLedger(":memory:");
    const created = sampleAppeal(ledger);
    const lineId = `${created.appealId}-L1`;

    ledger.coverBillLine({
      appealId: created.appealId,
      billLineId: lineId,
      donorDisplayName: "First Donor",
      paymentMethod: "duitnow_qr_sim",
      idempotencyKey: "idem-first",
    });

    expect(() =>
      ledger!.coverBillLine({
        appealId: created.appealId,
        billLineId: lineId,
        donorDisplayName: "Second Donor",
        paymentMethod: "duitnow_qr_sim",
        idempotencyKey: "idem-second",
      })
    ).toThrow(LineAlreadyCoveredError);
  });

  it("replays idempotent pledge cleanly without duplicate charge", () => {
    ledger = new VetSlipLedger(":memory:");
    const created = sampleAppeal(ledger);
    const first = ledger.coverBillLine({
      appealId: created.appealId,
      billLineId: `${created.appealId}-L1`,
      donorDisplayName: "Aina",
      paymentMethod: "duitnow_qr_sim",
      idempotencyKey: "idem-same",
    });
    const replay = ledger.coverBillLine({
      appealId: created.appealId,
      billLineId: `${created.appealId}-L1`,
      donorDisplayName: "Aina",
      paymentMethod: "duitnow_qr_sim",
      idempotencyKey: "idem-same",
    });
    expect(replay.idempotentReplay).toBe(true);
    expect(replay.pledge.id).toBe(first.pledge.id);
  });

  it("handles flagged -> disputed appeal and admin clear", () => {
    ledger = new VetSlipLedger(":memory:");
    const created = ledger.createAppeal({
      petName: "Oyen",
      species: "cat",
      locationLabel: "KL",
      payoutMode: "clinic_direct",
      lines: [{ label: "Deworming", amountSen: 2500 }],
      flag: {
        matchStage: "perceptual_hash",
        distanceMetric: 4,
        rescuerNote: "Brightened copy of my own photo.",
      },
    });
    expect(created.status).toBe("disputed");
    expect(created.flagId).not.toBeNull();
    expect(ledger.listReviewFlags("open")).toHaveLength(1);

    // Pledges blocked while disputed
    expect(() =>
      ledger!.coverBillLine({
        appealId: created.appealId,
        billLineId: `${created.appealId}-L1`,
        paymentMethod: "duitnow_qr_sim",
        idempotencyKey: "idem-blocked",
      })
    ).toThrow();

    const resolved = ledger.resolveReviewFlag(created.flagId!, "cleared");
    expect(resolved.appealStatus).toBe("published");
    expect(ledger.listReviewFlags("open")).toHaveLength(0);
  });

  it("enforces hard daily quotas", () => {
    ledger = new VetSlipLedger(":memory:", { dailyAppealQuota: 1, dailyPledgeQuota: 1 });
    const first = sampleAppeal(ledger);
    expect(() => sampleAppeal(ledger!)).toThrow(QuotaExceededError);

    ledger.coverBillLine({
      appealId: first.appealId,
      billLineId: `${first.appealId}-L1`,
      paymentMethod: "duitnow_qr_sim",
      idempotencyKey: "q1",
    });
    expect(() =>
      ledger!.coverBillLine({
        appealId: first.appealId,
        billLineId: `${first.appealId}-L2`,
        paymentMethod: "duitnow_qr_sim",
        idempotencyKey: "q2",
      })
    ).toThrow(QuotaExceededError);
  });
});
