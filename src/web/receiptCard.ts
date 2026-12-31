/**
 * Renders a shareable 720x960 PNG VetSlip Receipt Card using HTML Canvas.
 * Keeps zero external dependencies and matches the ledger + cobalt stamp visual system.
 */

import { formatRM } from "../shared/money.ts";

export interface ReceiptCardInput {
  receiptId: string;
  appealId: string;
  petName: string;
  itemLabel: string;
  amountSen: number;
  donorName: string;
  timestampIso: string;
  paymentMethod: "duitnow_qr_sim" | "fpx_sim";
}

export function renderReceiptCardPng(input: ReceiptCardInput): string {
  const w = 720;
  const h = 920;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  // Outer neutral surface
  ctx.fillStyle = "#E8EAE3";
  ctx.fillRect(0, 0, w, h);

  // Paper slip with serrated bottom
  const sx = 48;
  const sy = 56;
  const sw = w - 96;
  const sh = h - 130;
  ctx.fillStyle = "#F7F8F5";
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx + sw, sy);
  ctx.lineTo(sx + sw, sy + sh);
  const teeth = 26;
  const tw = sw / teeth;
  for (let i = teeth; i >= 0; i--) {
    const tx = sx + i * tw;
    const ty = sy + sh + (i % 2 === 0 ? 0 : 12);
    ctx.lineTo(tx, ty);
  }
  ctx.closePath();
  ctx.fill();

  // Top cobalt band
  ctx.fillStyle = "#1B4D89";
  ctx.fillRect(sx, sy, sw, 10);

  // Header
  ctx.fillStyle = "#182226";
  ctx.font = "700 34px system-ui, -apple-system, sans-serif";
  ctx.fillText("VetSlip Receipt", sx + 40, sy + 72);

  ctx.fillStyle = "#4E5D64";
  ctx.font = "600 18px ui-monospace, Menlo, monospace";
  ctx.fillText(`#${input.receiptId}`, sx + 40, sy + 106);

  // Disclaimer pill
  ctx.fillStyle = "#FEF3C7";
  ctx.fillRect(sx + 40, sy + 132, sw - 80, 42);
  ctx.strokeStyle = "#B45309";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(sx + 40, sy + 132, sw - 80, 42);
  ctx.fillStyle = "#78350F";
  ctx.font = "600 15px system-ui, -apple-system, sans-serif";
  ctx.fillText("PROTOTYPE — SIMULATED PAYMENT (NOT AN OFFICIAL TAX RECEIPT)", sx + 56, sy + 158);

  // Hairline divider
  const drawRule = (y: number, thick = 1) => {
    ctx.strokeStyle = thick > 1 ? "#182226" : "#CBD2CC";
    ctx.lineWidth = thick;
    ctx.beginPath();
    ctx.moveTo(sx + 40, y);
    ctx.lineTo(sx + sw - 40, y);
    ctx.stroke();
  };

  drawRule(sy + 206);

  const row = (label: string, val: string, y: number, mono = false) => {
    ctx.fillStyle = "#4E5D64";
    ctx.font = "600 18px system-ui, -apple-system, sans-serif";
    ctx.fillText(label, sx + 40, y);
    ctx.fillStyle = "#182226";
    ctx.font = mono
      ? "700 22px ui-monospace, Menlo, monospace"
      : "600 22px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(val, sx + sw - 40, y);
    ctx.textAlign = "left";
  };

  row("Pet", input.petName, sy + 258);
  row("Appeal ID", input.appealId, sy + 306, true);
  row("Procedure", input.itemLabel.slice(0, 24), sy + 354);
  row("Method", input.paymentMethod === "duitnow_qr_sim" ? "DuitNow QR (sim)" : "FPX bank (sim)", sy + 402);

  drawRule(sy + 440, 2);
  row("AMOUNT COVERED", formatRM(input.amountSen), sy + 496, true);
  drawRule(sy + 528);

  // Cobalt ink stamp rotated -4 deg
  ctx.save();
  ctx.translate(sx + sw / 2, sy + 632);
  ctx.rotate((-4 * Math.PI) / 180);
  ctx.strokeStyle = "#1B4D89";
  ctx.lineWidth = 4;
  ctx.strokeRect(-190, -56, 380, 112);
  ctx.strokeStyle = "rgba(27,77,137,0.45)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-182, -48, 364, 96);

  ctx.textAlign = "center";
  ctx.fillStyle = "#1B4D89";
  ctx.font = "700 26px ui-monospace, Menlo, monospace";
  ctx.fillText("COVERED (SIMULATED)", 0, -14);
  ctx.font = "600 19px system-ui, -apple-system, sans-serif";
  ctx.fillText(`By: ${input.donorName || "Anonymous"}`, 0, 18);
  const dt = new Date(input.timestampIso).toLocaleString("en-MY", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  ctx.font = "500 15px ui-monospace, Menlo, monospace";
  ctx.fillText(dt, 0, 42);
  ctx.restore();

  // Footer
  ctx.fillStyle = "#4E5D64";
  ctx.font = "400 16px system-ui, -apple-system, sans-serif";
  ctx.fillText("Next update: clinic receipt and after-care photo when posted.", sx + 40, sy + 742);
  ctx.fillStyle = "#182226";
  ctx.font = "600 14px ui-monospace, Menlo, monospace";
  ctx.fillText("PetFinder.my AI Fur Good · VetSlip Contest Entry", sx + 40, sy + 772);

  return canvas.toDataURL("image/png");
}
