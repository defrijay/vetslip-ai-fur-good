import { useState } from "preact/hooks";
import { canAcceptPledge } from "../../shared/lifecycle.ts";
import { type PaymentMethod, formatRM } from "../../shared/money.ts";
import {
  type AppealDetailDto,
  type BillLineDto,
  type CoverLineResponse,
  coverLineApi,
} from "../apiClient.ts";
import { type Lang, t } from "../i18n.ts";
import { ArrowLeftIcon, CloseIcon, SerratedEdge, ShareIcon } from "../icons.tsx";
import { renderReceiptCardPng } from "../receiptCard.ts";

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

  const pct = appeal.total_sen > 0 ? Math.min(100, Math.round((appeal.covered_sen / appeal.total_sen) * 100)) : 0;
  const acceptPledge = canAcceptPledge(appeal.status);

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

  const appealUrl = `${window.location.origin}/#appeal=${encodeURIComponent(appeal.id)}`;

  if (receipt) {
    const r = receipt.res.pledge;
    const waText = `Covered ${receipt.itemLabel} (${formatRM(r.amount_sen)}) for ${appeal.pet_name} on VetSlip (simulated demo): ${appealUrl}`;
    return (
      <section class="vetslip-sheet" aria-label={t(lang, "receiptTitle")}>
        <div class="vetslip-sheet-inner">
          <div class="row-between">
            <h1>{t(lang, "receiptTitle")}</h1>
            <span class="appeal-id">#{r.id}</span>
          </div>
          <img
            src={receipt.pngUrl}
            alt={`${t(lang, "receiptTitle")} ${r.id}`}
            class="receipt-preview-img"
          />
          <p class="lead" style="margin-bottom:12px;">{t(lang, "receiptNextStep")}</p>
          <div class="stack-sm">
            <button type="button" class="btn-primary btn-block" onClick={() => copyShareText(waText)}>
              <ShareIcon /> {t(lang, "copyWhatsappBtn")}
            </button>
            <a
              href={receipt.pngUrl}
              download={`vetslip-${r.id}.png`}
              class="btn-secondary btn-block"
              style="text-decoration:none;"
            >
              {t(lang, "downloadPngBtn")}
            </a>
            <button
              type="button"
              class="btn-secondary btn-block"
              onClick={() => setReceipt(null)}
            >
              {t(lang, "backToBillBtn", { name: appeal.pet_name })}
            </button>
          </div>
          {shareMsg && <div class="notice-box teal" role="status">{shareMsg}</div>}
        </div>
        <SerratedEdge />
      </section>
    );
  }

  return (
    <div>
      <div class="row-between" style="margin-bottom:10px;">
        <button type="button" class="btn-secondary" onClick={onBack}>
          <ArrowLeftIcon /> {t(lang, "backToListings")}
        </button>
        <span class="appeal-id">#{appeal.id}</span>
      </div>

      <article class="vetslip-sheet">
        {appeal.pet_thumbnail_url && (
          <img
            src={appeal.pet_thumbnail_url}
            alt={`${appeal.pet_name} rescue photo`}
            class="hero-photo"
          />
        )}
        <div class="vetslip-sheet-inner">
          <div class="row-between" style="align-items:flex-start;">
            <div>
              <h1>{appeal.pet_name}</h1>
              <p class="field-hint" style="margin-top:2px;">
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

          <p class="field-hint" style="margin-top:8px;">
            {appeal.payout_mode === "clinic_direct" ? t(lang, "payoutClinic") : t(lang, "payoutShelter")}
          </p>
          <p class="field-hint">{t(lang, "indexNoteNoMatch")}</p>

          <div class="progress-track" aria-hidden="true">
            <div class="progress-fill" style={`width:${pct}%`} />
          </div>
          <div class="row-between" style="font-size:0.9rem;">
            <span>{t(lang, "coveredOf")}</span>
            <span class="money-mono">
              {formatRM(appeal.covered_sen)} / {formatRM(appeal.total_sen)}
            </span>
          </div>

          {errorMsg && <div class="notice-box amber" role="alert">{errorMsg}</div>}

          <div class="ledger-table" aria-label={t(lang, "billHeading")}>
            {lines.map((line) => (
              <div class="ledger-line" key={line.id}>
                <div class="ledger-line-top">
                  <span class="ledger-line-label">{line.label}</span>
                  <span class="money-mono">{formatRM(line.amount_sen)}</span>
                </div>
                {line.status === "covered" ? (
                  <div class={`stamp-impression ${freshStampId === line.id ? "animate" : ""}`}>
                    <strong>{t(lang, "coveredStampLabel")}</strong>
                    <span>{t(lang, "coveredBy", { name: line.donor_display_name || "Anonymous" })}</span>
                  </div>
                ) : acceptPledge ? (
                  <button
                    type="button"
                    class="btn-primary btn-block"
                    disabled={offline}
                    onClick={() => {
                      setErrorMsg(null);
                      setSelectedLine(line);
                    }}
                  >
                    {t(lang, "coverLineBtn", {
                      item: line.label.toLowerCase(),
                      amount: formatRM(line.amount_sen, { showZeroDecimals: false }),
                    })}
                  </button>
                ) : (
                  <span class="appeal-id">{t(lang, statusLabelKey(appeal.status))}</span>
                )}
              </div>
            ))}
          </div>

          {appeal.status === "fully_covered" && (
            <div class="notice-box teal">{t(lang, "allCoveredNote")}</div>
          )}

          <div class="stack-sm" style="margin-top:12px;">
            <button
              type="button"
              class="btn-secondary btn-block"
              onClick={() =>
                copyShareText(`Help cover ${appeal.pet_name}'s itemised vet bill (simulated demo): ${appealUrl}`)
              }
            >
              <ShareIcon /> {t(lang, "shareAppealBtn")}
            </button>
            {(appeal.status === "partly_covered" || appeal.status === "fully_covered") && (
              <button type="button" class="btn-teal btn-block" onClick={onOpenProof}>
                {t(lang, "postProofBtn")}
              </button>
            )}
          </div>
          {shareMsg && <div class="notice-box teal" role="status">{shareMsg}</div>}

          {proofs.length > 0 && (
            <div style="margin-top:18px; border-top:1px solid var(--border-hairline); padding-top:12px;">
              <h2>{t(lang, "proofSectionHeading")}</h2>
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

          <div style="margin-top:18px; border-top:1px solid var(--border-hairline); padding-top:12px;">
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
                  <strong>{ev.event_type.replaceAll("_", " ")}</strong> ({ev.actor})
                </li>
              ))}
            </ul>
            <p class="footer-note">{t(lang, "indexNoteDisclaimer")}</p>
          </div>
        </div>
        <SerratedEdge />
      </article>

      {selectedLine && (
        <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label={t(lang, "coverSheetTitle")}>
          <div class="modal-sheet">
            <div class="row-between" style="margin-bottom:10px;">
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
            <p style="margin:0 0 6px;">
              <strong>{appeal.pet_name}</strong> — {selectedLine.label}
            </p>
            <div class="ledger-total-row" style="margin-bottom:12px;">
              <span>{t(lang, "amountDue")}</span>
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
                <span>{t(lang, "duitnowOption")}</span>
              </label>
              <label class="radio-row">
                <input
                  type="radio"
                  name="method"
                  checked={payMethod === "fpx_sim"}
                  onChange={() => setPayMethod("fpx_sim")}
                />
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
              {t(lang, "coverLineBtn", {
                item: selectedLine.label.toLowerCase(),
                amount: formatRM(selectedLine.amount_sen, { showZeroDecimals: false }),
              })}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
