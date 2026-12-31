/**
 * Integer-sen currency utilities for VetSlip (MYR).
 * All money values are stored as non-negative integer sen (RM 25.00 = 2500).
 */

export type PaymentMethod = "duitnow_qr_sim" | "fpx_sim";
export type GatewayTier = "duitnow_ngo_exempt" | "toyyibpay_santai_ngo" | "toyyibpay_standard" | "billplz_basic";

export interface BillLineInput {
  label: string;
  amountSen: number;
}

export const MIN_LINE_SEN = 100; // RM 1.00
export const MAX_LINE_SEN = 500_000; // RM 5,000.00
export const MAX_BILL_LINES = 20;

export function parseRmToSen(input: string | number): number {
  if (typeof input === "number") {
    if (!Number.isFinite(input) || input < 0) {
      throw new RangeError("Amount must be a finite non-negative number.");
    }
    return Math.round(input * 100);
  }
  const cleaned = input.trim().replace(/^RM\s*/i, "").replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new RangeError(`Invalid RM amount: "${input}".`);
  }
  const [ringgitPart, senPart = ""] = cleaned.split(".");
  const senPadded = (senPart + "00").slice(0, 2);
  return Number.parseInt(ringgitPart, 10) * 100 + Number.parseInt(senPadded, 10);
}

export function formatRM(sen: number, opts?: { showZeroDecimals?: boolean }): string {
  if (!Number.isInteger(sen) || sen < 0) {
    throw new RangeError("Amount in sen must be a non-negative integer.");
  }
  const ringgit = Math.floor(sen / 100);
  const cents = sen % 100;
  const formattedRinggit = ringgit.toLocaleString("en-MY");
  if (opts?.showZeroDecimals === false && cents === 0) {
    return `RM ${formattedRinggit}`;
  }
  return `RM ${formattedRinggit}.${String(cents).padStart(2, "0")}`;
}

export function validateBillLine(line: BillLineInput): void {
  const label = line.label.trim();
  if (label.length < 2 || label.length > 80) {
    throw new RangeError("Bill line label must be between 2 and 80 characters.");
  }
  if (!Number.isInteger(line.amountSen)) {
    throw new RangeError("Bill line amount must be an integer in sen.");
  }
  if (line.amountSen < MIN_LINE_SEN || line.amountSen > MAX_LINE_SEN) {
    throw new RangeError(`Bill line amount must be between ${formatRM(MIN_LINE_SEN)} and ${formatRM(MAX_LINE_SEN)}.`);
  }
}

export function sumBillLinesSen(lines: readonly BillLineInput[]): number {
  if (lines.length === 0) {
    throw new RangeError("Appeal must have at least one bill line.");
  }
  if (lines.length > MAX_BILL_LINES) {
    throw new RangeError(`Appeal cannot exceed ${MAX_BILL_LINES} bill lines.`);
  }
  let total = 0;
  for (const line of lines) {
    validateBillLine(line);
    total += line.amountSen;
  }
  if (!Number.isSafeInteger(total)) {
    throw new RangeError("Total bill amount exceeds safe integer range.");
  }
  return total;
}

/**
 * Reference Malaysian gateway fees (sources cited in docs/architecture_and_safety.md).
 */
export function estimateGatewayFeeSen(amountSen: number, method: PaymentMethod, tier?: GatewayTier): number {
  if (!Number.isInteger(amountSen) || amountSen <= 0) {
    throw new RangeError("Payment amount must be a positive integer in sen.");
  }
  const effectiveTier: GatewayTier = tier ?? (method === "duitnow_qr_sim" ? "duitnow_ngo_exempt" : "toyyibpay_standard");
  switch (effectiveTier) {
    case "duitnow_ngo_exempt":
    case "toyyibpay_santai_ngo":
      return 0;
    case "toyyibpay_standard":
      return 100; // RM 1.00 flat FPX
    case "billplz_basic":
      return 125; // RM 1.25 flat FPX
  }
}
