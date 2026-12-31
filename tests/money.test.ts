import { describe, expect, it } from "vitest";
import {
  estimateGatewayFeeSen,
  formatRM,
  parseRmToSen,
  sumBillLinesSen,
  validateBillLine,
} from "../src/shared/money.ts";

describe("money utilities (integer sen MYR)", () => {
  it("parses valid RM strings and numbers cleanly into integer sen", () => {
    expect(parseRmToSen("25")).toBe(2500);
    expect(parseRmToSen("RM 45.5")).toBe(4550);
    expect(parseRmToSen("RM 1,250.75")).toBe(125075);
    expect(parseRmToSen(0.1 + 0.2)).toBe(30); // avoids float drift
  });

  it("rejects negative or malformed RM strings", () => {
    expect(() => parseRmToSen("-10")).toThrow(RangeError);
    expect(() => parseRmToSen("RM 12.345")).toThrow(RangeError);
    expect(() => parseRmToSen("free")).toThrow(RangeError);
    expect(() => parseRmToSen(-5)).toThrow(RangeError);
  });

  it("formats sen to Malaysian Ringgit display strings", () => {
    expect(formatRM(2500)).toBe("RM 25.00");
    expect(formatRM(2500, { showZeroDecimals: false })).toBe("RM 25");
    expect(formatRM(15050)).toBe("RM 150.50");
    expect(formatRM(0)).toBe("RM 0.00");
  });

  it("validates bill lines and sums totals safely", () => {
    expect(
      sumBillLinesSen([
        { label: "Deworming", amountSen: 2500 },
        { label: "FVRCP vaccine", amountSen: 4500 },
        { label: "Neutering", amountSen: 15000 },
      ])
    ).toBe(22000);

    expect(() => sumBillLinesSen([])).toThrow(RangeError);
    expect(() => validateBillLine({ label: "x", amountSen: 2500 })).toThrow(RangeError);
    expect(() => validateBillLine({ label: "Deworming", amountSen: 50 })).toThrow(RangeError);
    expect(() => validateBillLine({ label: "Deworming", amountSen: 25.5 })).toThrow(RangeError);
  });

  it("estimates Malaysian reference gateway fees", () => {
    expect(estimateGatewayFeeSen(2500, "duitnow_qr_sim")).toBe(0);
    expect(estimateGatewayFeeSen(2500, "fpx_sim", "toyyibpay_santai_ngo")).toBe(0);
    expect(estimateGatewayFeeSen(2500, "fpx_sim", "toyyibpay_standard")).toBe(100);
    expect(estimateGatewayFeeSen(2500, "fpx_sim", "billplz_basic")).toBe(125);
  });
});
