/**
 * Renders a shareable 720x960 PNG pink carbon donor copy receipt card.
 * Strict 8-color clinic receipt book palette:
 *   Desk #17463F | Carbon Pink #F6C9CF | Ink #14201D | Cobalt #1D43B8 | Amber #F2B33D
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
  const h = 940;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  // Clinic desk green backdrop
  ctx.fillStyle = "#17463F";
  ctx.fillRect(0, 0, w, h);

  // Pink carbon donor copy slip with serrated bottom
  const sx = 44;
  const sy = 48;
  const sw = w - 88;
  const sh = h - 118;
  ctx.fillStyle = "#F6C9CF";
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

  // Perforated tear line at top
  ctx.strokeStyle = "rgba(20,32,29,0.55)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(sx + 16, sy + 18);
  ctx.lineTo(sx + sw - 16, sy + 18);
  ctx.stroke();
  ctx.setLineDash([]);

  // Title & receipt ID
  ctx.fillStyle = "#14201D";
  ctx.font = "700 36px system-ui, -apple-system, sans-serif";
  ctx.fillText("VetSlip Donor Copy", sx + 38, sy + 82);

  ctx.fillStyle = "rgba(20,32,29,0.72)";
  ctx.font = "600 20px ui-monospace, Menlo, monospace";
  ctx.fillText(`#${input.receiptId}`, sx + 38, sy + 116);

  // Larger high-contrast simulation warning bar (readable on WhatsApp compression)
  ctx.fillStyle = "#F2B33D";
  ctx.fillRect(sx + 38, sy + 140, sw - 76, 56);
  ctx.strokeStyle = "#14201D";
  ctx.lineWidth = 2;
  ctx.strokeRect(sx + 38, sy + 140, sw - 76, 56);
  ctx.fillStyle = "#14201D";
  ctx.font = "700 20px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SIMULATED PAYMENT · NOT A TAX RECEIPT", sx + sw / 2, sy + 175);
  ctx.textAlign = "left";

  // Dotted leader row helper
  const drawLeaderRow = (label: string, val: string, y: number, monoVal = false) => {
    ctx.fillStyle = "#14201D";
    ctx.font = "600 20px system-ui, -apple-system, sans-serif";
    ctx.fillText(label, sx + 38, y);
    const labelW = ctx.measureText(label).width;

    ctx.font = monoVal
      ? "600 22px ui-monospace, Menlo, monospace"
      : "700 21px system-ui, -apple-system, sans-serif";
    const valW = ctx.measureText(val).width;

    ctx.strokeStyle = "rgba(20,32,29,0.45)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    ctx.moveTo(sx + 38 + labelW + 10, y - 5);
    ctx.lineTo(sx + sw - 38 - valW - 10, y - 5);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = "right";
    ctx.fillText(val, sx + sw - 38, y);
    ctx.textAlign = "left";
  };

  drawLeaderRow("Pet", input.petName, sy + 256);
  drawLeaderRow("Slip ID", input.appealId, sy + 306, true);
  drawLeaderRow("Item", input.itemLabel.slice(0, 22), sy + 356);
  drawLeaderRow("Method", input.paymentMethod === "duitnow_qr_sim" ? "DuitNow QR (sim)" : "FPX bank (sim)", sy + 406);

  // Total rule
  ctx.strokeStyle = "#14201D";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx + 38, sy + 440);
  ctx.lineTo(sx + sw - 38, sy + 440);
  ctx.stroke();

  ctx.fillStyle = "#14201D";
  ctx.font = "700 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("AMOUNT COVERED", sx + 38, sy + 492);
  ctx.textAlign = "right";
  ctx.font = "600 32px ui-monospace, Menlo, monospace";
  ctx.fillText(formatRM(input.amountSen), sx + sw - 38, sy + 494);
  ctx.textAlign = "left";

  // Angled cobalt rubber stamp (-4 deg)
  ctx.save();
  ctx.translate(sx + sw / 2, sy + 622);
  ctx.rotate((-4 * Math.PI) / 180);
  ctx.strokeStyle = "#1D43B8";
  ctx.lineWidth = 4.5;
  ctx.strokeRect(-200, -58, 400, 116);
  ctx.strokeStyle = "rgba(29,67,184,0.5)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-190, -48, 380, 96);

  ctx.textAlign = "center";
  ctx.fillStyle = "#1D43B8";
  ctx.font = "700 28px ui-monospace, Menlo, monospace";
  ctx.fillText("COVERED (SIMULATED)", 0, -14);
  ctx.font = "700 21px system-ui, -apple-system, sans-serif";
  ctx.fillText(`By: ${input.donorName || "Anonymous"}`, 0, 18);
  const dt = new Date(input.timestampIso).toLocaleString("en-MY", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  ctx.font = "600 16px ui-monospace, Menlo, monospace";
  ctx.fillText(dt, 0, 42);
  ctx.restore();

  // Footer
  ctx.fillStyle = "rgba(20,32,29,0.78)";
  ctx.font = "600 17px system-ui, -apple-system, sans-serif";
  ctx.fillText("Clinic receipt and after-care photo appear on the same bill.", sx + 38, sy + 748);
  ctx.fillStyle = "#14201D";
  ctx.font = "600 15px ui-monospace, Menlo, monospace";
  ctx.fillText("PetFinder.my AI Fur Good · VetSlip Contest Entry", sx + 38, sy + 778);

  return canvas.toDataURL("image/png");
}
