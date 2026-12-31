import { useState } from "preact/hooks";
import {
  type AppealDetailDto,
  type FingerprintPayload,
  type IndexCheckResponse,
  checkImageIndex,
  submitProofApi,
} from "../apiClient.ts";
import { type Lang, t } from "../i18n.ts";
import { ArrowLeftIcon, CameraFrameIcon, CameraIcon, SerratedEdge } from "../icons.tsx";

interface Props {
  lang: Lang;
  offline: boolean;
  detail: AppealDetailDto;
  onCancel: () => void;
  onSubmitted: (updated: AppealDetailDto) => void;
}

export function ProofUpdateView({ lang, offline, detail, onCancel, onSubmitted }: Props) {
  const { appeal } = detail;
  const [receiptFp, setReceiptFp] = useState<FingerprintPayload | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [receiptCheck, setReceiptCheck] = useState<IndexCheckResponse | null>(null);
  const [afterFp, setAfterFp] = useState<FingerprintPayload | null>(null);
  const [afterPreview, setAfterPreview] = useState<string | null>(null);
  const [clinicNote, setClinicNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function processReceiptFromUrl(url: string) {
    setBusy(true);
    setErrorMsg(null);
    try {
      const pipeline = await import("../imagePipeline.ts");
      const processed = await pipeline.processDemoAssetUrl(url);
      setReceiptFp(processed.fingerprint);
      setReceiptPreview(processed.previewDataUrl);
      if (!offline) {
        setReceiptCheck(await checkImageIndex("receipt", processed.fingerprint, appeal.id));
      }
    } catch (err) {
      setErrorMsg((err as Error).message || "Could not process receipt image.");
    } finally {
      setBusy(false);
    }
  }

  async function processAfterFromUrl(url: string) {
    setBusy(true);
    setErrorMsg(null);
    try {
      const pipeline = await import("../imagePipeline.ts");
      const processed = await pipeline.processDemoAssetUrl(url);
      setAfterFp(processed.fingerprint);
      setAfterPreview(processed.previewDataUrl);
    } catch (err) {
      setErrorMsg((err as Error).message || "Could not process after-care photo.");
    } finally {
      setBusy(false);
    }
  }

  async function handleFile(ev: Event, kind: "receipt" | "after") {
    const file = (ev.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const pipeline = await import("../imagePipeline.ts");
      const processed = await pipeline.processImageFile(file);
      if (kind === "receipt") {
        setReceiptFp(processed.fingerprint);
        setReceiptPreview(processed.previewDataUrl);
        if (!offline) {
          setReceiptCheck(await checkImageIndex("receipt", processed.fingerprint, appeal.id));
        }
      } else {
        setAfterFp(processed.fingerprint);
        setAfterPreview(processed.previewDataUrl);
      }
    } catch (err) {
      const code = (err as Error).message;
      setErrorMsg(
        code === "NON_IMAGE_FILE"
          ? t(lang, "fileNonImageErr")
          : code === "FILE_TOO_LARGE"
            ? t(lang, "fileTooLargeErr")
            : code
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit() {
    if (!receiptFp) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await submitProofApi({
        appealId: appeal.id,
        receiptFingerprint: receiptFp,
        afterCareFingerprint: afterFp ?? undefined,
        clinicNote: clinicNote.trim() || undefined,
      });
      onSubmitted(res.detail);
    } catch (err) {
      setErrorMsg((err as Error).message || "Could not save proof update.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style="max-width:600px; margin:0 auto;">
      <button type="button" class="btn-canvas-back" style="margin-bottom:12px;" onClick={onCancel}>
        <ArrowLeftIcon /> {t(lang, "backToBillBtn", { name: appeal.pet_name })}
      </button>

      <section class="slip-wrap" aria-label={t(lang, "proofHeading")}>
        <div class="vetslip-sheet yellow-copy">
          <div class="vetslip-sheet-inner">
            <div class="row-between">
              <h1>{t(lang, "proofHeading")}</h1>
              <span class="slip-id" style="color:var(--ink);">{t(lang, "proofCopyTag")}</span>
            </div>
            <p class="field-hint" style="color:var(--ink); margin:4px 0 12px;">
              {appeal.pet_name} · #{appeal.id}
            </p>

            {errorMsg && <div class="notice-box amber" role="alert">{errorMsg}</div>}

            <div class="field">
              <label for="receipt-upload" class="upload-zone" style="min-height:96px;">
                <CameraFrameIcon />
                <strong>{t(lang, "proofReceiptField")}</strong>
                <span>{t(lang, "proofReceiptSub")}</span>
              </label>
              <input
                id="receipt-upload"
                class="sr-only-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={(e) => handleFile(e, "receipt")}
              />
              <div class="preset-row" style="margin-top:8px;">
                <button
                  type="button"
                  class="preset-chip"
                  disabled={busy}
                  onClick={() => processReceiptFromUrl("/demo-assets/receipts/receipt_01_sentosa.jpg")}
                >
                  <CameraIcon /> Demo receipt slip
                </button>
              </div>
              {receiptPreview && (
                <img
                  src={receiptPreview}
                  alt="Receipt preview"
                  class="receipt-preview-img"
                  style="max-height:220px; object-fit:contain; background:var(--paper-white);"
                />
              )}
              {receiptCheck && (
                <div class={`notice-box ${receiptCheck.status === "similar_found" ? "amber" : "teal"}`}>
                  {receiptCheck.status === "similar_found"
                    ? t(lang, "proofReceiptMatchWarn", { id: receiptCheck.bestMatchAppealId ?? "-" })
                    : t(lang, "proofReceiptClear")}
                </div>
              )}
            </div>

            <div class="field">
              <label for="aftercare-upload" class="upload-zone" style="min-height:96px;">
                <CameraFrameIcon />
                <strong>{t(lang, "proofAfterCareField")}</strong>
                <span>{t(lang, "proofAfterCareSub")}</span>
              </label>
              <input
                id="aftercare-upload"
                class="sr-only-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={(e) => handleFile(e, "after")}
              />
              <div class="preset-row" style="margin-top:8px;">
                <button
                  type="button"
                  class="preset-chip"
                  disabled={busy}
                  onClick={() => processAfterFromUrl("/demo-assets/pets/ginger_cat_2.jpg")}
                >
                  <CameraIcon /> Demo after-care photo (Oyen angle 2)
                </button>
              </div>
              {afterPreview && (
                <img src={afterPreview} alt="After-care preview" class="receipt-preview-img" style="max-height:220px; object-fit:cover;" />
              )}
            </div>

            <div class="field">
              <label for="clinic-note">{t(lang, "proofClinicNoteField")}</label>
              <textarea
                id="clinic-note"
                rows={2}
                maxLength={300}
                value={clinicNote}
                placeholder="Treated at Klinik Haiwan Sentosa (DEMO)."
                onInput={(e) => setClinicNote((e.currentTarget as HTMLTextAreaElement).value)}
              />
            </div>

            <button
              type="button"
              class="btn-teal btn-block"
              disabled={busy || offline || !receiptFp}
              onClick={handleSubmit}
            >
              {t(lang, "proofPublishBtn")}
            </button>
          </div>
        </div>
        <SerratedEdge fill="#FCF8E8" />
      </section>
    </div>
  );
}
