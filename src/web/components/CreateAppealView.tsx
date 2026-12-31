import { useEffect, useState } from "preact/hooks";
import { formatRM, parseRmToSen } from "../../shared/money.ts";
import {
  type FingerprintPayload,
  type IndexCheckResponse,
  checkImageIndex,
  createAppealApi,
} from "../apiClient.ts";
import { type Lang, formatStageLabel, t } from "../i18n.ts";
import { CloseIcon, SerratedEdge, ShieldCheckIcon } from "../icons.tsx";
import { CameraFrameIcon, CameraIcon } from "../rescuerIcons.tsx";
import { PhotoCompare } from "./PhotoCompare.tsx";

const DRAFT_KEY = "vetslip_draft_v1";

interface DraftLine {
  label: string;
  rm: string;
}

interface DraftState {
  petName: string;
  species: "cat" | "dog" | "other";
  locationLabel: string;
  payoutMode: "clinic_direct" | "shelter_registered";
  lines: DraftLine[];
}

const DEFAULT_DRAFT: DraftState = {
  petName: "",
  species: "cat",
  locationLabel: "Petaling Jaya, Selangor",
  payoutMode: "clinic_direct",
  lines: [{ label: "Deworming tablet", rm: "25.00" }],
};

export interface TourSampleRequest {
  id: number;
  kind: "fresh_dog" | "altered_oyen";
}

interface Props {
  lang: Lang;
  offline: boolean;
  tourSample: TourSampleRequest | null;
  onCreated: (appealId: string, status: string) => void;
}

export function CreateAppealView({ lang, offline, tourSample, onCreated }: Props) {
  const [draft, setDraft] = useState<DraftState>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) return JSON.parse(saved) as DraftState;
    } catch {
      // ignore storage errors
    }
    return DEFAULT_DRAFT;
  });

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fingerprint, setFingerprint] = useState<FingerprintPayload | null>(null);
  const [checkResult, setCheckResult] = useState<IndexCheckResponse | null>(null);
  const [rescuerNote, setRescuerNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSample, setIsSample] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore quota errors
    }
  }, [draft]);

  async function runCheckFromDemo(url: string, meta?: Partial<DraftState>) {
    setErrorMsg(null);
    setCheckResult(null);
    setBusy(true);
    setStatusMsg(t(lang, "checkingLocal"));
    if (meta) {
      setDraft((prev) => ({ ...prev, ...meta }));
    }
    try {
      const pipeline = await import("../imagePipeline.ts");
      const processed = await pipeline.processDemoAssetUrl(url);
      setPreviewUrl(processed.previewDataUrl);
      setFingerprint(processed.fingerprint);
      setIsSample(true);
      if (!offline) {
        const res = await checkImageIndex("pet_photo", processed.fingerprint);
        setCheckResult(res);
      }
      setStatusMsg(null);
    } catch (err) {
      setErrorMsg((err as Error).message || "Could not process sample photo.");
      setStatusMsg(null);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!tourSample) return;
    if (tourSample.kind === "fresh_dog") {
      void runCheckFromDemo("/demo-assets/pets/camaguey_dog.jpg", {
        petName: "Toby (demo)",
        species: "dog",
        locationLabel: "Subang Jaya, Selangor",
        payoutMode: "clinic_direct",
        lines: [
          { label: "Wound cleaning & dressing", rm: "60.00" },
          { label: "Deworming tablet", rm: "25.00" },
        ],
      });
    } else {
      void runCheckFromDemo("/demo-assets/pets/ginger_cat_1_whatsapp_crop.jpg", {
        petName: "Oyen copy test",
        species: "cat",
        locationLabel: "Petaling Jaya, Selangor",
        lines: [{ label: "Emergency care", rm: "120.00" }],
      });
    }
  }, [tourSample?.id]);

  async function handleFileSelect(ev: Event) {
    const input = ev.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setCheckResult(null);
    setBusy(true);
    setStatusMsg(t(lang, "checkingLocal"));
    try {
      const pipeline = await import("../imagePipeline.ts");
      const processed = await pipeline.processImageFile(file);
      setPreviewUrl(processed.previewDataUrl);
      setFingerprint(processed.fingerprint);
      setIsSample(false);
      setStatusMsg(processed.wasResized ? t(lang, "fileResizedNote") : null);
      if (!offline) {
        const res = await checkImageIndex("pet_photo", processed.fingerprint);
        setCheckResult(res);
      }
    } catch (err) {
      const code = (err as Error).message;
      setErrorMsg(
        code === "NON_IMAGE_FILE"
          ? t(lang, "fileNonImageErr")
          : code === "FILE_TOO_LARGE"
            ? t(lang, "fileTooLargeErr")
            : code || "Image processing failed."
      );
      setStatusMsg(null);
    } finally {
      setBusy(false);
    }
  }

  function addPreset(label: string, rm: string) {
    if (draft.lines.length >= 20) return;
    setDraft({ ...draft, lines: [...draft.lines, { label, rm }] });
  }

  let totalSen = 0;
  let validLines = true;
  const parsedLines: Array<{ label: string; amountSen: number }> = [];
  for (const line of draft.lines) {
    try {
      const sen = parseRmToSen(line.rm);
      if (line.label.trim().length < 2 || sen < 100) validLines = false;
      parsedLines.push({ label: line.label.trim(), amountSen: sen });
      totalSen += sen;
    } catch {
      validLines = false;
    }
  }

  async function handlePublish() {
    setErrorMsg(null);
    if (!draft.petName.trim() || !fingerprint || !validLines || parsedLines.length === 0) {
      setErrorMsg(t(lang, "invalidDraftErr"));
      return;
    }
    setBusy(true);
    try {
      const created = await createAppealApi({
        petName: draft.petName.trim(),
        species: draft.species,
        locationLabel: draft.locationLabel.trim() || "Kuala Lumpur",
        payoutMode: draft.payoutMode,
        lines: parsedLines,
        fingerprint,
        rescuerNote: checkResult?.status === "similar_found" ? rescuerNote.trim() : undefined,
        isDemoSample: isSample,
      });
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
      onCreated(created.appealId, created.status);
    } catch (err) {
      setErrorMsg((err as Error).message || "Could not publish appeal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section class="slip-shadow mx-auto max-w-[640px]" aria-label={t(lang, "createHeading")}>
      <div class="rounded-t-2xl border border-b-0 border-parchment-line border-t-4 border-t-forest bg-parchment p-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h1 class="text-2xl">{t(lang, "createHeading")}</h1>
          <span class="font-mono text-xs text-ink">{t(lang, "createCopyTag")}</span>
        </div>
        <p class="mt-1 mb-3.5 text-xs text-ink">{t(lang, "modelStageStatus")}</p>

        <div class="mb-3">
          <label
            for="pet-photo-input"
            class="relative flex min-h-[124px] w-full cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-2xl border-[1.5px] border-dashed border-line-strong bg-white p-4 text-center text-ink shadow-xs transition hover:border-coral hover:bg-coral-tint/60"
          >
            {busy && <span class="scan-beam" aria-hidden="true" />}
            <span class="text-coral">
              <CameraFrameIcon />
            </span>
            <strong class="text-sm">{previewUrl ? t(lang, "uploadReplaceBtn") : t(lang, "uploadZoneTitle")}</strong>
            <span class="text-xs text-muted">{t(lang, "uploadZoneSub")}</span>
          </label>
          <input
            id="pet-photo-input"
            class="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileSelect}
            disabled={busy}
          />
        </div>

        <div class="mb-3 flex flex-wrap gap-2">
          <button
            type="button"
            class="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-line-strong bg-white px-3.5 text-xs font-semibold text-ink shadow-xs transition hover:border-coral/50 hover:bg-coral-tint/40 disabled:opacity-55"
            disabled={busy}
            onClick={() => runCheckFromDemo("/demo-assets/pets/camaguey_dog.jpg", { species: "dog" })}
          >
            <CameraIcon />
            <span>Demo fresh dog</span>
          </button>
          <button
            type="button"
            class="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-line-strong bg-white px-3.5 text-xs font-semibold text-ink shadow-xs transition hover:border-coral/50 hover:bg-coral-tint/40 disabled:opacity-55"
            disabled={busy}
            onClick={() => runCheckFromDemo("/demo-assets/pets/ginger_cat_1_whatsapp_crop.jpg", { species: "cat" })}
          >
            <CameraIcon />
            <span>Demo reused photo</span>
          </button>
        </div>

        {statusMsg && (
          <div class="my-3 rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink shadow-xs">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div
            class="my-3 rounded-xl border border-amber-accent/35 border-l-4 border-l-amber-accent bg-amber-bg px-3.5 py-2.5 text-sm text-amber-ink"
            role="alert"
          >
            {errorMsg}
          </div>
        )}

        {checkResult && checkResult.status === "no_match" && (
          <div
            class="my-3 rounded-xl border border-teal/30 border-l-4 border-l-teal bg-teal-tint px-3.5 py-3 text-sm text-teal-ink shadow-xs"
            role="status"
          >
            <div class="flex items-center gap-2 font-bold">
              <ShieldCheckIcon />
              <span>{t(lang, "checkClearTitle")}</span>
            </div>
            <p class="mt-1 mb-1.5 text-sm">{t(lang, "checkClearBody", { n: checkResult.indexedCount })}</p>
            <p class="m-0 text-xs">{checkResult.disclaimer}</p>
          </div>
        )}

        {checkResult && checkResult.status === "similar_found" && (
          <div
            class="my-3 rounded-2xl border border-amber-accent/35 border-l-4 border-l-amber-accent bg-amber-bg p-3.5 text-sm text-amber-ink shadow-sm"
            role="alert"
          >
            <strong class="block text-sm">{t(lang, "checkMatchTitle")}</strong>
            <p class="mt-1 mb-2.5 text-sm">
              {t(lang, "checkMatchPlain", { id: checkResult.bestMatchAppealId ?? "-" })}
            </p>

            <PhotoCompare
              lang={lang}
              leftUrl={previewUrl}
              rightUrl={checkResult.matchedThumbnailUrl}
              leftLabel={t(lang, "checkMatchYourUpload")}
              rightLabel={t(lang, "checkMatchIndexed", { id: checkResult.bestMatchAppealId ?? "-" })}
            />

            <details class="mt-2.5 rounded-xl border border-line bg-white px-3 py-1.5 text-xs text-ink shadow-xs">
              <summary class="flex min-h-[36px] cursor-pointer items-center font-bold">
                {t(lang, "techDetailsToggle")}
              </summary>
              <p class="mt-1 mb-1.5 font-mono text-[11px] leading-relaxed text-ink">
                {formatStageLabel(lang, checkResult.stage)}
                <br />
                dHash={checkResult.dhashDistance ?? "-"} · center={checkResult.centerDhashDistance ?? "-"} · pHash=
                {checkResult.phashDistance ?? "-"}
                {checkResult.cosineSimilarity !== null ? ` · cosine=${checkResult.cosineSimilarity.toFixed(2)}` : ""}
              </p>
            </details>

            <div class="mt-3 mb-2.5">
              <label for="rescuer-note" class="mb-1 block text-xs font-bold text-ink">
                {t(lang, "checkMatchNoteLabel")}
              </label>
              <textarea
                id="rescuer-note"
                rows={2}
                maxLength={400}
                placeholder={t(lang, "checkMatchNotePlaceholder")}
                value={rescuerNote}
                class="min-h-[44px] w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-ink shadow-xs"
                onInput={(e) => setRescuerNote((e.currentTarget as HTMLTextAreaElement).value)}
              />
            </div>

            <button
              type="button"
              class="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-line-strong bg-white px-4 py-2 text-sm font-bold text-ink shadow-xs hover:bg-canvas"
              onClick={() => {
                setPreviewUrl(null);
                setFingerprint(null);
                setCheckResult(null);
              }}
            >
              {t(lang, "replacePhotoBtn")}
            </button>
          </div>
        )}

        {previewUrl && !checkResult && (
          <img
            src={previewUrl}
            alt="Pet preview"
            class="my-2.5 block max-h-[200px] w-full rounded-xl border border-line object-cover shadow-xs"
          />
        )}

        <div class="mb-3">
          <label for="pet-name" class="mb-1 block text-xs font-bold text-ink">
            {t(lang, "petNameLabel")}
          </label>
          <input
            id="pet-name"
            type="text"
            maxLength={60}
            value={draft.petName}
            class="min-h-[44px] w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-ink shadow-xs"
            onInput={(e) => setDraft({ ...draft, petName: (e.currentTarget as HTMLInputElement).value })}
            placeholder="Oyen"
          />
        </div>

        <div class="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label for="pet-species" class="mb-1 block text-xs font-bold text-ink">
              {t(lang, "speciesLabel")}
            </label>
            <select
              id="pet-species"
              value={draft.species}
              class="min-h-[44px] w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-ink shadow-xs"
              onChange={(e) =>
                setDraft({ ...draft, species: (e.currentTarget as HTMLSelectElement).value as DraftState["species"] })
              }
            >
              <option value="cat">{t(lang, "speciesCat")}</option>
              <option value="dog">{t(lang, "speciesDog")}</option>
              <option value="other">{t(lang, "speciesOther")}</option>
            </select>
          </div>
          <div>
            <label for="pet-location" class="mb-1 block text-xs font-bold text-ink">
              {t(lang, "locationLabel")}
            </label>
            <input
              id="pet-location"
              type="text"
              maxLength={60}
              value={draft.locationLabel}
              class="min-h-[44px] w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-ink shadow-xs"
              onInput={(e) => setDraft({ ...draft, locationLabel: (e.currentTarget as HTMLInputElement).value })}
            />
          </div>
        </div>

        <div class="mb-3">
          <span class="mb-1.5 block text-xs font-bold text-ink">{t(lang, "billLinesLabel")}</span>
          <div class="mb-2.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              class="min-h-[44px] cursor-pointer rounded-full border border-line-strong bg-white px-3 text-xs font-semibold text-ink shadow-xs hover:border-coral/50"
              onClick={() => addPreset("Deworming tablet", "25.00")}
            >
              {t(lang, "presetDeworm")}
            </button>
            <button
              type="button"
              class="min-h-[44px] cursor-pointer rounded-full border border-line-strong bg-white px-3 text-xs font-semibold text-ink shadow-xs hover:border-coral/50"
              onClick={() => addPreset("FVRCP vaccine", "45.00")}
            >
              {t(lang, "presetVaccine")}
            </button>
            <button
              type="button"
              class="min-h-[44px] cursor-pointer rounded-full border border-line-strong bg-white px-3 text-xs font-semibold text-ink shadow-xs hover:border-coral/50"
              onClick={() => addPreset("Neutering (clinic est.)", "150.00")}
            >
              {t(lang, "presetNeuter")}
            </button>
            <button
              type="button"
              class="min-h-[44px] cursor-pointer rounded-full border border-line-strong bg-white px-3 text-xs font-semibold text-ink shadow-xs hover:border-coral/50"
              onClick={() => addPreset("Wound dressing", "60.00")}
            >
              {t(lang, "presetWound")}
            </button>
          </div>

          {draft.lines.map((line, idx) => (
            <div class="mb-2 grid grid-cols-[1fr_44px] items-center gap-1.5 sm:grid-cols-[1fr_112px_44px]" key={idx}>
              <input
                type="text"
                aria-label={`Bill item ${idx + 1}`}
                value={line.label}
                maxLength={80}
                class="col-span-full min-h-[44px] w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-ink shadow-xs sm:col-span-1"
                onInput={(e) => {
                  const next = [...draft.lines];
                  next[idx] = { ...next[idx], label: (e.currentTarget as HTMLInputElement).value };
                  setDraft({ ...draft, lines: next });
                }}
              />
              <input
                type="text"
                aria-label={`Amount RM ${idx + 1}`}
                value={line.rm}
                inputMode="decimal"
                class="min-h-[44px] w-full rounded-xl border border-line-strong bg-white px-3 py-2 font-mono text-sm font-semibold text-ink shadow-xs tabular-nums"
                onInput={(e) => {
                  const next = [...draft.lines];
                  next[idx] = { ...next[idx], rm: (e.currentTarget as HTMLInputElement).value };
                  setDraft({ ...draft, lines: next });
                }}
              />
              <button
                type="button"
                class="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-line-strong bg-white text-ink shadow-xs hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-45"
                aria-label="Remove line"
                disabled={draft.lines.length === 1}
                onClick={() => setDraft({ ...draft, lines: draft.lines.filter((_, i) => i !== idx) })}
              >
                <CloseIcon />
              </button>
            </div>
          ))}

          <button
            type="button"
            class="mt-1 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-line-strong bg-white px-3.5 py-2 text-sm font-bold text-ink shadow-xs hover:bg-canvas"
            onClick={() => addPreset("", "")}
          >
            {t(lang, "addCustomLine")}
          </button>
        </div>

        <div
          class="my-4 rounded-2xl border border-line border-t-[3px] border-t-coral bg-white p-3.5 shadow-sm"
          aria-label={t(lang, "livePreviewTitle")}
        >
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <strong class="text-xs font-bold text-ink">{t(lang, "livePreviewTitle")}</strong>
            <span class="font-mono text-xs text-muted">{draft.petName.trim() || "New pet"}</span>
          </div>
          {parsedLines.length === 0 ? (
            <p class="text-xs text-muted">{t(lang, "livePreviewEmpty")}</p>
          ) : (
            parsedLines.map((pl, idx) => (
              <div class="flex items-center gap-2 py-1 text-sm" key={idx}>
                <span class="font-semibold text-ink">{pl.label || "..."}</span>
                <span class="leader-dots" aria-hidden="true" />
                <span class="font-mono font-semibold whitespace-nowrap text-ink tabular-nums">
                  {formatRM(pl.amountSen)}
                </span>
              </div>
            ))
          )}
          <div class="mt-2 flex items-center justify-between border-t border-line pt-2">
            <strong class="text-sm text-ink">{t(lang, "totalRequested")}</strong>
            <span class="font-mono text-lg font-semibold text-ink tabular-nums">
              {validLines ? formatRM(totalSen) : "RM 0.00"}
            </span>
          </div>
        </div>

        <div class="mb-4">
          <span class="mb-1.5 block text-xs font-bold text-ink">{t(lang, "payoutTargetLabel")}</span>
          <label
            class={`mb-2 flex min-h-[46px] cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-sm font-medium ${
              draft.payoutMode === "clinic_direct"
                ? "border-coral bg-white shadow-xs"
                : "border-line bg-white/80"
            }`}
          >
            <input
              type="radio"
              name="payout"
              checked={draft.payoutMode === "clinic_direct"}
              onChange={() => setDraft({ ...draft, payoutMode: "clinic_direct" })}
            />
            <span>{t(lang, "payoutClinic")}</span>
          </label>
          <label
            class={`flex min-h-[46px] cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-sm font-medium ${
              draft.payoutMode === "shelter_registered"
                ? "border-coral bg-white shadow-xs"
                : "border-line bg-white/80"
            }`}
          >
            <input
              type="radio"
              name="payout"
              checked={draft.payoutMode === "shelter_registered"}
              onChange={() => setDraft({ ...draft, payoutMode: "shelter_registered" })}
            />
            <span>{t(lang, "payoutShelter")}</span>
          </label>
        </div>

        {checkResult?.status === "similar_found" ? (
          <button
            type="button"
            class="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-xl bg-amber-accent px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-55"
            disabled={busy || offline}
            onClick={handlePublish}
          >
            {t(lang, "submitForReviewBtn")}
          </button>
        ) : (
          <button
            type="button"
            class="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-xl bg-coral px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-coral/20 transition hover:bg-coral-dark disabled:cursor-not-allowed disabled:opacity-55"
            disabled={busy || offline || !fingerprint || !validLines || !draft.petName.trim()}
            onClick={handlePublish}
          >
            {validLines && totalSen > 0 && fingerprint
              ? t(lang, "publishAppealBtn", { amount: formatRM(totalSen, { showZeroDecimals: false }) })
              : t(lang, "checkPhotoBtn")}
          </button>
        )}
      </div>
      <SerratedEdge fill="#FEF9E7" />
    </section>
  );
}
