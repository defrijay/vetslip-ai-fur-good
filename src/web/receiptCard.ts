/**
 * Renders a shareable 720x940 PNG warm-peach donor copy receipt card.
 * Warm Modern Pet-Care Clinic palette:
 *   Canvas #F7F8F4 | Botanical Pine #134E4A | Warm Peach #FFF3EE | Sunset Coral #C8461B | Amber #FFF7E0/#D97706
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

  // Warm sage-mist backdrop
  ctx.fillStyle = "#F7F8F4";
  ctx.fillRect(0, 0, w, h);

  // Warm peach donor copy slip with rounded top & serrated bottom
  const sx = 44;
  const sy = 44;
  const sw = w - 88;
  const sh = h - 108;
  const r = 20;

  ctx.save();
  ctx.shadowColor = "rgba(19, 78, 74, 0.12)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#FFF3EE";
  ctx.beginPath();
  ctx.moveTo(sx + r, sy);
  ctx.lineTo(sx + sw - r, sy);
  ctx.quadraticCurveTo(sx + sw, sy, sx + sw, sy + r);
  ctx.lineTo(sx + sw, sy + sh);
  const teeth = 26;
  const tw = sw / teeth;
  for (let i = teeth; i >= 0; i--) {
    const tx = sx + i * tw;
    const ty = sy + sh + (i % 2 === 0 ? 0 : 12);
    ctx.lineTo(tx, ty);
  }
  ctx.lineTo(sx, sy + r);
  ctx.quadraticCurveTo(sx, sy, sx + r, sy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Subtle hairline border
  ctx.strokeStyle = "#FBCFC0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx + r, sy);
  ctx.lineTo(sx + sw - r, sy);
  ctx.quadraticCurveTo(sx + sw, sy, sx + sw, sy + r);
  ctx.lineTo(sx + sw, sy + sh);
  ctx.moveTo(sx, sy + sh);
  ctx.lineTo(sx, sy + r);
  ctx.quadraticCurveTo(sx, sy, sx + r, sy);
  ctx.stroke();

  // Botanical pine top clinic band
  ctx.fillStyle = "#134E4A";
  ctx.beginPath();
  ctx.moveTo(sx + r, sy);
  ctx.lineTo(sx + sw - r, sy);
  ctx.quadraticCurveTo(sx + sw, sy, sx + sw, sy + r);
  ctx.lineTo(sx + sw, sy + 104);
  ctx.lineTo(sx, sy + 104);
  ctx.lineTo(sx, sy + r);
  ctx.quadraticCurveTo(sx, sy, sx + r, sy);
  ctx.closePath();
  ctx.fill();

  // Header brand badge + title
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(sx + 34, sy + 28, 44, 44);
  ctx.fillStyle = "#C8461B";
  ctx.font = "700 18px ui-monospace, Menlo, monospace";
  ctx.fillText("VS", sx + 44, sy + 56);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 30px system-ui, -apple-system, sans-serif";
  ctx.fillText("VetSlip Donor Copy", sx + 94, sy + 53);

  ctx.fillStyle = "#D5EAE7";
  ctx.font = "600 18px ui-monospace, Menlo, monospace";
  ctx.fillText(`#${input.receiptId}`, sx + 94, sy + 82);

  // High-contrast amber simulation warning bar
  ctx.fillStyle = "#FFF7E0";
  ctx.fillRect(sx + 36, sy + 132, sw - 72, 54);
  ctx.strokeStyle = "#D97706";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(sx + 36, sy + 132, sw - 72, 54);
  ctx.fillStyle = "#78350F";
  ctx.font = "700 19px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SIMULATED PAYMENT · NOT A TAX RECEIPT", sx + sw / 2, sy + 166);
  ctx.textAlign = "left";

  // Dotted leader row helper
  const drawLeaderRow = (label: string, val: string, y: number, monoVal = false) => {
    ctx.fillStyle = "#52635C";
    ctx.font = "600 20px system-ui, -apple-system, sans-serif";
    ctx.fillText(label, sx + 38, y);
    const labelW = ctx.measureText(label).width;

    ctx.fillStyle = "#1B2420";
    ctx.font = monoVal
      ? "600 22px ui-monospace, Menlo, monospace"
      : "700 21px system-ui, -apple-system, sans-serif";
    const valW = ctx.measureText(val).width;

    ctx.strokeStyle = "#E5B4A3";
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

  drawLeaderRow("Pet", input.petName, sy + 246);
  drawLeaderRow("Slip ID", input.appealId, sy + 298, true);
  drawLeaderRow("Item", input.itemLabel.slice(0, 24), sy + 350);
  drawLeaderRow("Method", input.paymentMethod === "duitnow_qr_sim" ? "DuitNow QR (sim)" : "FPX bank (sim)", sy + 402);

  // Total divider
  ctx.strokeStyle = "#F5B8A3";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx + 38, sy + 436);
  ctx.lineTo(sx + sw - 38, sy + 436);
  ctx.stroke();

  ctx.fillStyle = "#1B2420";
  ctx.font = "700 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("AMOUNT COVERED", sx + 38, sy + 488);
  ctx.textAlign = "right";
  ctx.font = "600 34px ui-monospace, Menlo, monospace";
  ctx.fillText(formatRM(input.amountSen), sx + sw - 38, sy + 490);
  ctx.textAlign = "left";

  // Angled sunset-coral rubber stamp (-3 deg)
  ctx.save();
  ctx.translate(sx + sw / 2, sy + 620);
  ctx.rotate((-3 * Math.PI) / 180);
  ctx.fillStyle = "rgba(200, 70, 27, 0.07)";
  ctx.fillRect(-200, -58, 400, 116);
  ctx.strokeStyle = "#C8461B";
  ctx.lineWidth = 4;
  ctx.strokeRect(-200, -58, 400, 116);
  ctx.strokeStyle = "rgba(200,70,27,0.45)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-190, -48, 380, 96);

  ctx.textAlign = "center";
  ctx.fillStyle = "#C8461B";
  ctx.font = "700 27px ui-monospace, Menlo, monospace";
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
  ctx.fillStyle = "#52635C";
  ctx.font = "600 17px system-ui, -apple-system, sans-serif";
  ctx.fillText("Clinic receipt and after-care photo appear on the same bill.", sx + 38, sy + 754);
  ctx.fillStyle = "#1B2420";
  ctx.font = "600 15px ui-monospace, Menlo, monospace";
  ctx.fillText("PetFinder.my AI Fur Good · VetSlip Contest Entry", sx + 38, sy + 784);

  return canvas.toDataURL("image/png");
}
