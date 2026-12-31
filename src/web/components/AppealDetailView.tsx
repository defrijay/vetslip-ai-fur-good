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
  DownloadIcon,
  DuitNowQrIcon,
  FpxBankIcon,
  MapPinIcon,
  ReceiptDocIcon,
  SerratedEdge,
  ShareIcon,
  ShieldCheckIcon,
  ThankYouPetBadge,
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

function statusPillClasses(status: string): string {
  if (status === "proof_submitted") {
    return "border border-teal/30 bg-teal-tint text-teal-ink";
  }
  if (status === "flagged" || status === "disputed") {
    return "border border-amber-accent/35 bg-amber-bg text-amber-ink";
  }
  return "border border-coral/25 bg-coral-tint text-coral";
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
      <section
        class="slip-shadow mx-auto max-w-[480px]"
        aria-label={t(lang, "receiptTitle")}
      >
        <div class="print-slip rounded-t-2xl border border-b-0 border-peach-line border-t-[3px] border-t-dashed border-t-[#F5B8A3] bg-peach-paper p-5">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <ThankYouPetBadge />
              <h1 class="text-2xl">{t(lang, "receiptTitle")}</h1>
            </div>
            <span class="font-mono text-xs text-muted">#{r.id}</span>
          </div>
          <p class="mt-1.5 mb-3 text-xs font-bold text-ink">{t(lang, "receiptSubTag")}</p>
          <img
            src={receipt.pngUrl}
            alt={`${t(lang, "receiptTitle")} ${r.id}`}
            class="my-3 block w-full rounded-xl border border-peach-line shadow-sm"
          />
          <p class="mb-3.5 text-sm text-ink">{t(lang, "receiptNextStep")}</p>
          <div class="flex flex-col gap-2">
            <button
              type="button"
              class="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-coral px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-coral/20 transition hover:bg-coral-dark"
              onClick={() => shareReceiptNative(receipt.pngUrl, fileName, waText)}
            >
              <ShareIcon />
              <span>{t(lang, "shareReceiptBtn")}</span>
            </button>
            <a
              href={receipt.pngUrl}
              download={fileName}
              class="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-4 py-2.5 text-sm font-bold text-ink no-underline shadow-xs transition hover:bg-canvas"
            >
              <DownloadIcon />
              <span>{t(lang, "downloadPngBtn")}</span>
            </a>
            <button
              type="button"
              class="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-4 py-2.5 text-sm font-bold text-ink shadow-xs transition hover:bg-canvas"
              onClick={() => setReceipt(null)}
            >
              <ArrowLeftIcon />
              <span>{t(lang, "backToBillBtn", { name: appeal.pet_name })}</span>
            </button>
          </div>
          {shareMsg && (
            <div
              class="mt-3 rounded-xl border border-teal/30 border-l-4 border-l-teal bg-teal-tint px-3.5 py-2.5 text-sm font-medium text-teal-ink"
              role="status"
            >
              {shareMsg}
            </div>
          )}
        </div>
        <SerratedEdge fill="#FFF3EE" />
      </section>
    );
  }

  return (
    <div>
      <div class="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          class="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-sm font-bold text-ink shadow-xs transition hover:border-line-strong hover:bg-[#FAFBF9]"
          onClick={onBack}
        >
          <ArrowLeftIcon />
          <span>{t(lang, "backToListings")}</span>
        </button>
        <span class="font-mono text-xs font-semibold text-muted">#{appeal.id}</span>
      </div>

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-[410px_1fr] lg:items-start lg:gap-6">
        <div class="lg:sticky lg:top-[124px]">
          {appeal.pet_thumbnail_url && (
            <div class="rounded-2xl border border-line bg-white p-3 shadow-md shadow-forest/5">
              <img
                src={appeal.pet_thumbnail_url}
                alt={`${appeal.pet_name} rescue photo`}
                class="block aspect-[4/3] w-full rounded-xl object-cover"
              />
              <div class="mt-2.5 text-xs text-muted">
                <p class="m-0 font-medium text-ink">
                  {appeal.payout_mode === "clinic_direct" ? t(lang, "payoutClinic") : t(lang, "payoutShelter")}
                </p>
                <div class="mt-2 flex items-start gap-2 rounded-xl border border-teal/20 bg-teal-tint px-3 py-2 text-xs leading-snug text-teal-ink">
                  <span class="mt-0.5 shrink-0 text-teal">
                    <ShieldCheckIcon />
                  </span>
                  <span>{t(lang, "indexNoteNoMatch")}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <article class="slip-shadow">
          <div class="rounded-t-2xl border border-b-0 border-line border-t-4 border-t-coral bg-white p-5">
            <div class="flex items-start justify-between gap-2">
              <div>
                <span class="font-mono text-xs text-muted">#{appeal.id}</span>
                <h1 class="mt-0.5 text-4xl leading-none">{appeal.pet_name}</h1>
                <p class="mt-1.5 flex items-center gap-1 text-xs text-muted">
                  <MapPinIcon />
                  <span>
                    {appeal.location_label} · {appeal.species}
                  </span>
                </p>
              </div>
              <span
                class={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap ${statusPillClasses(appeal.status)}`}
              >
                {t(lang, statusLabelKey(appeal.status))}
              </span>
            </div>

            <div class="mt-4 mb-3 flex items-baseline justify-between gap-2 rounded-xl border border-line bg-[#F8FAF8] px-3.5 py-3 shadow-xs">
              <span class="text-sm font-semibold text-muted">{t(lang, "remainingLabel")}</span>
              <span class="font-mono text-2xl font-semibold whitespace-nowrap text-ink tabular-nums">
                {formatRM(remainingSen, { showZeroDecimals: false })}
              </span>
            </div>

            <div class="my-2.5 flex w-full gap-1.5" role="group" aria-label={t(lang, "billHeading")}>
              {lines.map((line) => (
                <button
                  key={line.id}
                  type="button"
                  class={`h-3 min-w-[24px] rounded-full border transition ${
                    line.status === "covered"
                      ? "cursor-default border-coral bg-coral opacity-100"
                      : "cursor-pointer border-coral/35 bg-coral-tint hover:border-coral hover:bg-[#FFE3D6] disabled:cursor-not-allowed disabled:opacity-55"
                  } ${freshStampId === line.id ? "seg-fill-anim" : ""}`}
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
            <p class="mb-3 text-xs text-muted">
              {t(lang, "coveredShort")}{" "}
              <span class="font-mono font-semibold text-ink tabular-nums">
                {formatRM(appeal.covered_sen, { showZeroDecimals: false })}
              </span>{" "}
              /{" "}
              <span class="font-mono font-semibold text-ink tabular-nums">
                {formatRM(appeal.total_sen, { showZeroDecimals: false })}
              </span>
              {acceptPledge ? ` · ${t(lang, "segBarHint")}` : ""}
            </p>

            {errorMsg && (
              <div
                class="my-3 rounded-xl border border-amber-accent/35 border-l-4 border-l-amber-accent bg-amber-bg px-3.5 py-2.5 text-sm text-amber-ink"
                role="alert"
              >
                {errorMsg}
              </div>
            )}

            <div class="mt-2 border-t border-line" aria-label={t(lang, "billHeading")}>
              {lines.map((line) => (
                <div class="border-b border-dashed border-line-strong py-3 last:border-b-0" key={line.id}>
                  <div class="flex items-center gap-2 text-sm">
                    <BillCategoryIcon label={line.label} covered={line.status === "covered"} />
                    <span class="font-semibold text-ink">{line.label}</span>
                    <span class="leader-dots" aria-hidden="true" />
                    <span class="font-mono font-semibold whitespace-nowrap text-ink tabular-nums">
                      {formatRM(line.amount_sen)}
                    </span>
                  </div>

                  {line.status === "covered" ? (
                    <div class={`stamp-impression ${freshStampId === line.id ? "animate" : ""}`}>
                      <strong>{t(lang, "coveredStampLabel")}</strong>
                      <span>{t(lang, "coveredBy", { name: line.donor_display_name || "Anonymous" })}</span>
                    </div>
                  ) : acceptPledge ? (
                    <div class="mt-2.5">
                      <button
                        type="button"
                        class="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-coral px-4 py-2 text-sm font-bold text-white shadow-sm shadow-coral/20 transition hover:bg-coral-dark active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55"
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
                    <span class="mt-1 inline-block font-mono text-xs text-muted">
                      {t(lang, statusLabelKey(appeal.status))}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {appeal.status === "fully_covered" && (
              <div class="my-3 rounded-xl border border-teal/30 border-l-4 border-l-teal bg-teal-tint px-3.5 py-2.5 text-sm font-medium text-teal-ink">
                {t(lang, "allCoveredNote")}
              </div>
            )}

            <div class="mt-3">
              <button
                type="button"
                class="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-4 py-2.5 text-sm font-bold text-ink shadow-xs transition hover:bg-canvas"
                onClick={() =>
                  copyShareText(`Help cover ${appeal.pet_name}'s clinic bill (simulated demo): ${appealUrl}`)
                }
              >
                <ShareIcon />
                <span>{t(lang, "shareAppealBtn")}</span>
              </button>
            </div>

            {shareMsg && (
              <div
                class="mt-3 rounded-xl border border-teal/30 border-l-4 border-l-teal bg-teal-tint px-3.5 py-2.5 text-sm font-medium text-teal-ink"
                role="status"
              >
                {shareMsg}
              </div>
            )}

            {proofs.length > 0 && (
              <div class="mt-5 border-t border-line pt-4">
                <h2 class="text-xl">{t(lang, "proofSectionHeading")}</h2>
                {coveredLabels.length > 0 && (
                  <p class="mt-1 mb-2 text-xs text-ink">
                    <strong>{t(lang, "proofCoversLabel")}</strong> {coveredLabels.join(", ")}
                  </p>
                )}
                {proofs.map((pr) => (
                  <div key={pr.id} class="mt-2">
                    {pr.clinic_note && <p class="mb-2 text-sm text-ink">{pr.clinic_note}</p>}
                    <div class="grid grid-cols-2 gap-2.5">
                      {pr.receipt_thumbnail_url && (
                        <div>
                          <img
                            src={pr.receipt_thumbnail_url}
                            alt={t(lang, "receiptPhotoLabel")}
                            class="aspect-[3/4] w-full rounded-xl border border-line object-cover shadow-xs"
                          />
                          <div class="mt-1 text-xs font-semibold text-ink">{t(lang, "receiptPhotoLabel")}</div>
                        </div>
                      )}
                      {pr.after_care_thumbnail_url && (
                        <div>
                          <img
                            src={pr.after_care_thumbnail_url}
                            alt={t(lang, "afterCarePhotoLabel")}
                            class="aspect-[3/4] w-full rounded-xl border border-line object-cover shadow-xs"
                          />
                          <div class="mt-1 text-xs font-semibold text-ink">{t(lang, "afterCarePhotoLabel")}</div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div class="mt-5 border-t border-dashed border-line-strong pt-4">
              <h2 class="text-xl">{t(lang, "evidenceHeading")}</h2>
              <ul class="timeline-rail">
                {events.map((ev) => (
                  <li key={ev.id}>
                    <span class="block font-mono text-[11px] text-muted">
                      {new Date(ev.created_at).toLocaleString("en-MY", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    <span class="text-ink">{formatTimelineEntry(lang, ev, lines)}</span>
                  </li>
                ))}
              </ul>
              <p class="mt-2.5 text-xs text-muted">{t(lang, "indexNoteDisclaimer")}</p>
            </div>

            {(appeal.status === "partly_covered" || appeal.status === "fully_covered") && (
              <div class="mt-5 rounded-2xl border border-parchment-line bg-parchment p-4 shadow-xs">
                <div class="flex items-center gap-2 text-sm font-bold text-ink">
                  <span class="text-forest">
                    <ReceiptDocIcon />
                  </span>
                  <span>{t(lang, "rescuerSectionTitle")}</span>
                </div>
                <p class="mt-1 mb-3 text-xs text-ink">{t(lang, "rescuerSectionHint")}</p>
                <button
                  type="button"
                  class="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl bg-teal px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-95"
                  onClick={onOpenProof}
                >
                  {t(lang, "postProofBtn")}
                </button>
              </div>
            )}
          </div>
          <SerratedEdge fill="#FFFFFF" />
        </article>
      </div>

      {selectedLine && (
        <div
          class="fixed inset-0 z-40 flex items-end justify-center bg-ink/55 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t(lang, "coverSheetTitle")}
        >
          <div class="max-h-[92vh] w-full max-w-[480px] overflow-y-auto rounded-t-2xl border-t-4 border-t-coral bg-white p-5 shadow-2xl sm:rounded-2xl">
            <div class="mb-3 flex items-center justify-between gap-2">
              <h2 class="text-xl">{t(lang, "coverSheetTitle")}</h2>
              <button
                type="button"
                class="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-line-strong bg-white text-ink hover:bg-canvas"
                aria-label={t(lang, "cancelBtn")}
                onClick={() => setSelectedLine(null)}
              >
                <CloseIcon />
              </button>
            </div>

            <div class="mb-3.5 flex items-center gap-2 border-b border-line pb-3 text-sm">
              <BillCategoryIcon label={selectedLine.label} />
              <span class="font-semibold text-ink">
                {appeal.pet_name}: {selectedLine.label}
              </span>
              <span class="leader-dots" aria-hidden="true" />
              <span class="font-mono font-semibold whitespace-nowrap text-ink tabular-nums">
                {formatRM(selectedLine.amount_sen)}
              </span>
            </div>

            <div class="mb-3">
              <label for="donor-name" class="mb-1.5 block text-xs font-bold text-ink">
                {t(lang, "donorNameLabel")}
              </label>
              <input
                id="donor-name"
                type="text"
                maxLength={40}
                placeholder={t(lang, "donorNamePlaceholder")}
                value={donorName}
                class="min-h-[44px] w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-ink shadow-xs"
                onInput={(e) => setDonorName((e.currentTarget as HTMLInputElement).value)}
              />
            </div>

            <div class="mb-4">
              <span class="mb-1.5 block text-xs font-bold text-ink">{t(lang, "paymentMethodLabel")}</span>
              <label
                class={`mb-2 flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-sm font-medium transition ${
                  payMethod === "duitnow_qr_sim"
                    ? "border-coral bg-coral-tint/70 text-ink shadow-xs"
                    : "border-line bg-white text-ink hover:border-line-strong"
                }`}
              >
                <input
                  type="radio"
                  name="method"
                  checked={payMethod === "duitnow_qr_sim"}
                  onChange={() => setPayMethod("duitnow_qr_sim")}
                />
                <span class="shrink-0 text-coral">
                  <DuitNowQrIcon />
                </span>
                <span>{t(lang, "duitnowOption")}</span>
              </label>

              <label
                class={`mb-2 flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-sm font-medium transition ${
                  payMethod === "fpx_sim"
                    ? "border-coral bg-coral-tint/70 text-ink shadow-xs"
                    : "border-line bg-white text-ink hover:border-line-strong"
                }`}
              >
                <input
                  type="radio"
                  name="method"
                  checked={payMethod === "fpx_sim"}
                  onChange={() => setPayMethod("fpx_sim")}
                />
                <span class="shrink-0 text-coral">
                  <FpxBankIcon />
                </span>
                <span>{t(lang, "fpxOption")}</span>
              </label>

              <p class="mt-1 text-xs text-muted">{t(lang, "feeFootnote")}</p>
            </div>

            <button
              type="button"
              class="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-xl bg-coral px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-coral/25 transition hover:bg-coral-dark disabled:cursor-not-allowed disabled:opacity-55"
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
