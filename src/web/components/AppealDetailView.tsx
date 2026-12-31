import { useState } from "preact/hooks";
import { canAcceptPledge } from "../../shared/lifecycle.ts";
import { type PaymentMethod, formatRM } from "../../shared/money.ts";
import {
  type AppealDetailDto,
  type BillLineDto,
  type CoverLineResponse,
  coverLineApi,
} from "../apiClient.ts";
import { type Lang, formatTimelineEntry, t } from "../i18n.ts";
import {
  ArrowLeftIcon,
  BillCategoryIcon,
  CloseIcon,
  DuitNowQrIcon,
  FpxBankIcon,
  ReceiptDocIcon,
  SerratedEdge,
  ShareIcon,
  ShieldCheckIcon,
} from "../icons.tsx";

interface Props {
  lang: Lang;
  offline: boolean;
  detail: AppealDetailDto;
  onBack: () => void;
  onUpdated: (next: AppealDetailDto) => void;
  onOpenProof: () => void;
}

export function statusLabelKey(status: string) {
  switch (status) {
    case "published":
      return "statusPublished";
    case "partly_covered":
      return "statusPartlyCovered";
    case "fully_covered":
      return "statusFullyCovered";
    case "proof_submitted":
      return "statusProofSubmitted";
    case "closed":
      return "statusClosed";
    case "flagged":
      return "statusFlagged";
    case "disputed":
      return "statusDisputed";
    default:
      return "statusExpired";
  }
}

export function AppealDetailView({ lang, offline, detail, onBack, onUpdated, onOpenProof }: Props) {
  const { appeal, lines, proofs, events } = detail;
  const [selectedLine, setSelectedLine] = useState<BillLineDto | null>(null);
  const [donorName, setDonorName] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("duitnow_qr_sim");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    res: CoverLineResponse;
    itemLabel: string;
    pngUrl: string;
  } | null>(null);
  const [freshStampId, setFreshStampId] = useState<string | null>(null);

  const acceptPledge = canAcceptPledge(appeal.status);
  const remainingSen = Math.max(0, appeal.total_sen - appeal.covered_sen);
  const coveredLabels = lines.filter((l) => l.status === "covered").map((l) => l.label);

  async function confirmCover() {
    if (!selectedLine) return;
    setSubmitting(true);
    setErrorMsg(null);
    const idempotencyKey = `pledge-${selectedLine.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    try {
      const res = await coverLineApi({
        appealId: appeal.id,
        billLineId: selectedLine.id,
        donorDisplayName: donorName.trim() || "Anonymous",
        paymentMethod: payMethod,
        idempotencyKey,
      });
      const { renderReceiptCardPng } = await import("../receiptCard.ts");
      const pngUrl = renderReceiptCardPng({
        receiptId: res.pledge.id,
        appealId: appeal.id,
        petName: appeal.pet_name,
        itemLabel: selectedLine.label,
        amountSen: res.pledge.amount_sen,
        donorName: res.pledge.donor_display_name,
        timestampIso: res.pledge.created_at,
        paymentMethod: res.pledge.payment_method,
      });
      setFreshStampId(selectedLine.id);
      setReceipt({ res, itemLabel: selectedLine.label, pngUrl });
      setSelectedLine(null);
      setDonorName("");
      onUpdated(res.detail);
    } catch (err) {
      const e = err as Error & { status?: number; body?: { detail?: AppealDetailDto } };
      if (e.status === 409 && e.body?.detail) {
        onUpdated(e.body.detail);
        setSelectedLine(null);
        setErrorMsg(t(lang, "lineAlreadyCoveredErr"));
      } else {
        setErrorMsg(e.message || "Could not record simulated pledge.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function copyShareText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setShareMsg(t(lang, "linkCopied"));
      setTimeout(() => setShareMsg(null), 2500);
    } catch {
      setShareMsg(text);
    }
  }

  async function shareReceiptNative(pngDataUrl: string, fileName: string, text: string) {
    try {
      const blob = await (await fetch(pngDataUrl)).blob();
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: `VetSlip ${appeal.pet_name}`, text, files: [file] });
        return;
      }
    } catch {
      // Fallback below
    }
    await copyShareText(text);
  }

  const appealUrl = `${window.location.origin}/#appeal=${encodeURIComponent(appeal.id)}`;

  if (receipt) {
    const r = receipt.res.pledge;
    const waText = `Covered ${receipt.itemLabel} (${formatRM(r.amount_sen)}) for ${appeal.pet_name} on VetSlip (simulated demo): ${appealUrl}`;
    const fileName = `vetslip-${r.id}.png`;
    return (
      <section class="slip-wrap" style="max-width:480px; margin:0 auto;" aria-label={t(lang, "receiptTitle")}>
        <div class="vetslip-sheet pink-copy">
          <div class="vetslip-sheet-inner">
            <div class="row-between">
              <h1>{t(lang, "receiptTitle")}</h1>
              <span class="slip-id">#{r.id}</span>
            </div>
            <p class="field-hint" style="margin:2px 0 8px; font-weight:700; color:var(--ink);">
              {t(lang, "receiptSubTag")}
            </p>
            <img src={receipt.pngUrl} alt={`${t(lang, "receiptTitle")} ${r.id}`} class="receipt-preview-img" />
            <p style="font-size:0.9rem; margin:0 0 12px;">{t(lang, "receiptNextStep")}</p>
            <div class="stack-sm">
              <button
                type="button"
                class="btn-primary btn-block"
                onClick={() => shareReceiptNative(receipt.pngUrl, fileName, waText)}
              >
                <ShareIcon /> {t(lang, "shareReceiptBtn")}
              </button>
              <a href={receipt.pngUrl} download={fileName} class="btn-secondary btn-block" style="text-decoration:none;">
                {t(lang, "downloadPngBtn")}
              </a>
              <button type="button" class="btn-secondary btn-block" onClick={() => setReceipt(null)}>
                {t(lang, "backToBillBtn", { name: appeal.pet_name })}
              </button>
            </div>
            {shareMsg && <div class="notice-box teal" role="status">{shareMsg}</div>}
          </div>
        </div>
        <SerratedEdge fill="#FDF1F3" />
      </section>
    );
  }

  return (
    <div>
      <div class="row-between" style="margin-bottom:12px;">
        <button type="button" class="btn-canvas-back" onClick={onBack}>
          <ArrowLeftIcon /> {t(lang, "backToListings")}
        </button>
        <span class="slip-id">#{appeal.id}</span>
      </div>

      <div class="detail-desktop-grid">
        <div class="detail-photo-col">
          {appeal.pet_thumbnail_url && (
            <div class="clinic-photo-card">
              <img src={appeal.pet_thumbnail_url} alt={`${appeal.pet_name} rescue photo`} />
              <div class="photo-caption-strip">
                <p style="margin:0;">
                  {appeal.payout_mode === "clinic_direct" ? t(lang, "payoutClinic") : t(lang, "payoutShelter")}
                </p>
                <div class="index-strip">
                  <ShieldCheckIcon />
                  <span>{t(lang, "indexNoteNoMatch")}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <article class="slip-wrap">
          <div class="vetslip-sheet">
            <div class="vetslip-sheet-inner">
              <div class="row-between" style="align-items:flex-start;">
                <div>
                  <span class="slip-id">#{appeal.id}</span>
                  <h1 class="pet-name-hero">{appeal.pet_name}</h1>
                  <p class="field-hint" style="margin:0;">
                    {appeal.location_label} · {appeal.species}
                  </p>
                </div>
                <span
                  class={`status-tag ${
                    appeal.status === "proof_submitted"
                      ? "proof"
                      : appeal.status === "flagged" || appeal.status === "disputed"
                        ? "amber"
                        : "open"
                  }`}
                >
                  {t(lang, statusLabelKey(appeal.status))}
                </span>
              </div>

              <div class="remaining-block">
                <span class="remaining-label">{t(lang, "remainingLabel")}</span>
                <span class="remaining-value">{formatRM(remainingSen, { showZeroDecimals: false })}</span>
              </div>

              <div class="seg-bar" role="group" aria-label={t(lang, "billHeading")}>
                {lines.map((line) => (
                  <button
                    key={line.id}
                    type="button"
                    class={`seg-btn ${line.status === "covered" ? "covered" : "open"} ${
                      freshStampId === line.id ? "animate-fill" : ""
                    }`}
                    style={`flex: ${Math.max(1, line.amount_sen)};`}
                    title={`${line.label}: ${formatRM(line.amount_sen, { showZeroDecimals: false })}`}
                    aria-label={`${line.label}, ${formatRM(line.amount_sen, { showZeroDecimals: false })}, ${line.status}`}
                    disabled={line.status === "covered" || !acceptPledge || offline}
                    onClick={() => {
                      setErrorMsg(null);
                      setSelectedLine(line);
                    }}
                  />
                ))}
              </div>
              <p class="seg-legend">
                {t(lang, "coveredShort")} <span class="money-mono">{formatRM(appeal.covered_sen, { showZeroDecimals: false })}</span> /{" "}
                <span class="money-mono">{formatRM(appeal.total_sen, { showZeroDecimals: false })}</span>
                {acceptPledge ? ` · ${t(lang, "segBarHint")}` : ""}
              </p>

              {errorMsg && <div class="notice-box amber" role="alert">{errorMsg}</div>}

              <div class="ledger-table" aria-label={t(lang, "billHeading")}>
                {lines.map((line) => (
                  <div class="ledger-line" key={line.id}>
                    <div class="leader-row">
                      <BillCategoryIcon label={line.label} covered={line.status === "covered"} />
                      <span class="leader-label">{line.label}</span>
                      <span class="leader-dots" aria-hidden="true" />
                      <span class="money-mono">{formatRM(line.amount_sen)}</span>
                    </div>
                    {line.status === "covered" ? (
                      <div class={`stamp-impression ${freshStampId === line.id ? "animate" : ""}`}>
                        <strong>{t(lang, "coveredStampLabel")}</strong>
                        <span>{t(lang, "coveredBy", { name: line.donor_display_name || "Anonymous" })}</span>
                      </div>
                    ) : acceptPledge ? (
                      <div style="margin-top:6px;">
                        <button
                          type="button"
                          class="btn-primary"
                          disabled={offline}
                          aria-label={t(lang, "coverItemAria", {
                            item: line.label,
                            amount: formatRM(line.amount_sen, { showZeroDecimals: false }),
                          })}
                          onClick={() => {
                            setErrorMsg(null);
                            setSelectedLine(line);
                          }}
                        >
                          {t(lang, "coverShortBtn", {
                            amount: formatRM(line.amount_sen, { showZeroDecimals: false }),
                          })}
                        </button>
                      </div>
                    ) : (
                      <span class="slip-id">{t(lang, statusLabelKey(appeal.status))}</span>
                    )}
                  </div>
                ))}
              </div>

              {appeal.status === "fully_covered" && (
                <div class="notice-box teal">{t(lang, "allCoveredNote")}</div>
              )}

              <div style="margin-top:12px;">
                <button
                  type="button"
                  class="btn-secondary btn-block"
                  onClick={() =>
                    copyShareText(`Help cover ${appeal.pet_name}'s clinic bill (simulated demo): ${appealUrl}`)
                  }
                >
                  <ShareIcon /> {t(lang, "shareAppealBtn")}
                </button>
              </div>
              {shareMsg && <div class="notice-box teal" role="status">{shareMsg}</div>}

              {proofs.length > 0 && (
                <div style="margin-top:18px; border-top:1px solid var(--border-subtle); padding-top:14px;">
                  <h2>{t(lang, "proofSectionHeading")}</h2>
                  {coveredLabels.length > 0 && (
                    <p class="field-hint" style="margin:4px 0 6px; color:var(--ink);">
                      <strong>{t(lang, "proofCoversLabel")}</strong> {coveredLabels.join(", ")}
                    </p>
                  )}
                  {proofs.map((pr) => (
                    <div key={pr.id} style="margin-top:8px;">
                      {pr.clinic_note && <p style="margin:0 0 6px; font-size:0.9rem;">{pr.clinic_note}</p>}
                      <div class="proof-grid">
                        {pr.receipt_thumbnail_url && (
                          <div>
                            <img src={pr.receipt_thumbnail_url} alt={t(lang, "receiptPhotoLabel")} />
                            <div class="compare-caption">{t(lang, "receiptPhotoLabel")}</div>
                          </div>
                        )}
                        {pr.after_care_thumbnail_url && (
                          <div>
                            <img src={pr.after_care_thumbnail_url} alt={t(lang, "afterCarePhotoLabel")} />
                            <div class="compare-caption">{t(lang, "afterCarePhotoLabel")}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div style="margin-top:18px; border-top:1px dashed var(--border-strong); padding-top:14px;">
                <h2>{t(lang, "evidenceHeading")}</h2>
                <ul class="timeline">
                  {events.map((ev) => (
                    <li key={ev.id}>
                      <span class="timeline-date">
                        {new Date(ev.created_at).toLocaleString("en-MY", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                      {formatTimelineEntry(lang, ev, lines)}
                    </li>
                  ))}
                </ul>
                <p class="field-hint" style="margin-top:10px;">{t(lang, "indexNoteDisclaimer")}</p>
              </div>

              {(appeal.status === "partly_covered" || appeal.status === "fully_covered") && (
                <div class="rescuer-divider-box">
                  <div class="rescuer-head">
                    <ReceiptDocIcon />
                    <strong>{t(lang, "rescuerSectionTitle")}</strong>
                  </div>
                  <p class="field-hint" style="color:var(--ink-primary); margin:4px 0 10px;">
                    {t(lang, "rescuerSectionHint")}
                  </p>
                  <button type="button" class="btn-teal btn-block" onClick={onOpenProof}>
                    {t(lang, "postProofBtn")}
                  </button>
                </div>
              )}
            </div>
          </div>
          <SerratedEdge fill="#FFFFFF" />
        </article>
      </div>

      {selectedLine && (
        <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label={t(lang, "coverSheetTitle")}>
          <div class="modal-sheet">
            <div class="row-between" style="margin-bottom:8px;">
              <h2>{t(lang, "coverSheetTitle")}</h2>
              <button
                type="button"
                class="btn-secondary"
                aria-label={t(lang, "cancelBtn")}
                style="padding:0; min-width:44px;"
                onClick={() => setSelectedLine(null)}
              >
                <CloseIcon />
              </button>
            </div>
            <div class="leader-row" style="border-bottom:1px solid var(--border-subtle); padding-bottom:12px; margin-bottom:12px;">
              <BillCategoryIcon label={selectedLine.label} />
              <span class="leader-label">{appeal.pet_name}: {selectedLine.label}</span>
              <span class="leader-dots" aria-hidden="true" />
              <span class="money-mono">{formatRM(selectedLine.amount_sen)}</span>
            </div>
            <div class="field">
              <label for="donor-name">{t(lang, "donorNameLabel")}</label>
              <input
                id="donor-name"
                type="text"
                maxLength={40}
                placeholder={t(lang, "donorNamePlaceholder")}
                value={donorName}
                onInput={(e) => setDonorName((e.currentTarget as HTMLInputElement).value)}
              />
            </div>
            <div class="field">
              <label>{t(lang, "paymentMethodLabel")}</label>
              <label class="radio-row">
                <input
                  type="radio"
                  name="method"
                  checked={payMethod === "duitnow_qr_sim"}
                  onChange={() => setPayMethod("duitnow_qr_sim")}
                />
                <DuitNowQrIcon />
                <span>{t(lang, "duitnowOption")}</span>
              </label>
              <label class="radio-row">
                <input
                  type="radio"
                  name="method"
                  checked={payMethod === "fpx_sim"}
                  onChange={() => setPayMethod("fpx_sim")}
                />
                <FpxBankIcon />
                <span>{t(lang, "fpxOption")}</span>
              </label>
              <p class="field-hint">{t(lang, "feeFootnote")}</p>
            </div>
            <button
              type="button"
              class="btn-primary btn-block"
              disabled={submitting || offline}
              onClick={confirmCover}
            >
              {t(lang, "coverShortBtn", {
                amount: formatRM(selectedLine.amount_sen, { showZeroDecimals: false }),
              })}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
