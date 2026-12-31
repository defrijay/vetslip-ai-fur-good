import { useState } from "preact/hooks";
import {
  type AppealDetailDto,
  type FingerprintPayload,
  type IndexCheckResponse,
  checkImageIndex,
  submitProofApi,
} from "../apiClient.ts";
import { type Lang, t } from "../i18n.ts";
import { ArrowLeftIcon, SerratedEdge } from "../icons.tsx";
import { CameraFrameIcon, CameraIcon } from "../rescuerIcons.tsx";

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
    <div class="mx-auto max-w-[600px]">
      <button
        type="button"
        class="mb-3 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-sm font-bold text-ink shadow-xs transition hover:border-line-strong"
        onClick={onCancel}
      >
        <ArrowLeftIcon />
        <span>{t(lang, "backToBillBtn", { name: appeal.pet_name })}</span>
      </button>

      <section class="slip-shadow" aria-label={t(lang, "proofHeading")}>
        <div class="rounded-t-2xl border border-b-0 border-parchment-line border-t-4 border-t-forest bg-parchment p-5">
          <div class="flex items-center justify-between gap-2">
            <h1 class="text-2xl">{t(lang, "proofHeading")}</h1>
            <span class="font-mono text-xs text-ink">{t(lang, "proofCopyTag")}</span>
          </div>
          <p class="mt-1 mb-3.5 text-xs text-ink">
            {appeal.pet_name} · #{appeal.id}
          </p>

          {errorMsg && (
            <div
              class="my-3 rounded-xl border border-amber-accent/35 border-l-4 border-l-amber-accent bg-amber-bg px-3.5 py-2.5 text-sm text-amber-ink"
              role="alert"
            >
              {errorMsg}
            </div>
          )}

          <div class="mb-4">
            <label
              for="receipt-upload"
              class="relative flex min-h-[104px] w-full cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-2xl border-[1.5px] border-dashed border-line-strong bg-white p-3.5 text-center text-ink shadow-xs transition hover:border-coral hover:bg-coral-tint/60"
            >
              {busy && <span class="scan-beam" aria-hidden="true" />}
              <span class="text-coral">
                <CameraFrameIcon />
              </span>
              <strong class="text-sm">{t(lang, "proofReceiptField")}</strong>
              <span class="text-xs text-muted">{t(lang, "proofReceiptSub")}</span>
            </label>
            <input
              id="receipt-upload"
              class="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={(e) => handleFile(e, "receipt")}
            />
            <div class="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                class="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-line-strong bg-white px-3.5 text-xs font-semibold text-ink shadow-xs hover:border-coral/50"
                disabled={busy}
                onClick={() => processReceiptFromUrl("/demo-assets/receipts/receipt_01_sentosa.jpg")}
              >
                <CameraIcon />
                <span>Demo receipt slip</span>
              </button>
            </div>
            {receiptPreview && (
              <img
                src={receiptPreview}
                alt="Receipt preview"
                class="my-2.5 block max-h-[220px] w-full rounded-xl border border-line bg-white object-contain shadow-xs"
              />
            )}
            {receiptCheck && (
              <div
                class={`mt-2.5 rounded-xl border border-l-4 px-3.5 py-2.5 text-sm ${
                  receiptCheck.status === "similar_found"
                    ? "border-amber-accent/35 border-l-amber-accent bg-amber-bg text-amber-ink"
                    : "border-teal/30 border-l-teal bg-teal-tint text-teal-ink"
                }`}
              >
                {receiptCheck.status === "similar_found"
                  ? t(lang, "proofReceiptMatchWarn", { id: receiptCheck.bestMatchAppealId ?? "-" })
                  : t(lang, "proofReceiptClear")}
              </div>
            )}
          </div>

          <div class="mb-4">
            <label
              for="aftercare-upload"
              class="relative flex min-h-[104px] w-full cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-2xl border-[1.5px] border-dashed border-line-strong bg-white p-3.5 text-center text-ink shadow-xs transition hover:border-coral hover:bg-coral-tint/60"
            >
              {busy && <span class="scan-beam" aria-hidden="true" />}
              <span class="text-coral">
                <CameraFrameIcon />
              </span>
              <strong class="text-sm">{t(lang, "proofAfterCareField")}</strong>
              <span class="text-xs text-muted">{t(lang, "proofAfterCareSub")}</span>
            </label>
            <input
              id="aftercare-upload"
              class="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={(e) => handleFile(e, "after")}
            />
            <div class="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                class="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-line-strong bg-white px-3.5 text-xs font-semibold text-ink shadow-xs hover:border-coral/50"
                disabled={busy}
                onClick={() => processAfterFromUrl("/demo-assets/pets/ginger_cat_2.jpg")}
              >
                <CameraIcon />
                <span>Demo after-care photo (Oyen angle 2)</span>
              </button>
            </div>
            {afterPreview && (
              <img
                src={afterPreview}
                alt="After-care preview"
                class="my-2.5 block max-h-[220px] w-full rounded-xl border border-line object-cover shadow-xs"
              />
            )}
          </div>

          <div class="mb-4">
            <label for="clinic-note" class="mb-1 block text-xs font-bold text-ink">
              {t(lang, "proofClinicNoteField")}
            </label>
            <textarea
              id="clinic-note"
              rows={2}
              maxLength={300}
              value={clinicNote}
              placeholder="Treated at Klinik Haiwan Sentosa (DEMO)."
              class="min-h-[44px] w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-ink shadow-xs"
              onInput={(e) => setClinicNote((e.currentTarget as HTMLTextAreaElement).value)}
            />
          </div>

          <button
            type="button"
            class="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-xl bg-teal px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-55"
            disabled={busy || offline || !receiptFp}
            onClick={handleSubmit}
          >
            {t(lang, "proofPublishBtn")}
          </button>
        </div>
        <SerratedEdge fill="#FEF9E7" />
      </section>
    </div>
  );
}
