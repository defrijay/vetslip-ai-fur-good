import { useEffect, useState } from "preact/hooks";
import { formatRM, parseRmToSen } from "../../shared/money.ts";
import {
  type FingerprintPayload,
  type IndexCheckResponse,
  checkImageIndex,
  createAppealApi,
} from "../apiClient.ts";
import { type Lang, formatStageLabel, t } from "../i18n.ts";
import { CameraFrameIcon, CameraIcon, CloseIcon, SerratedEdge, ShieldCheckIcon } from "../icons.tsx";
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
    <section class="slip-wrap" style="max-width:640px; margin:0 auto;" aria-label={t(lang, "createHeading")}>
      <div class="vetslip-sheet yellow-copy">
        <div class="vetslip-sheet-inner">
          <div class="row-between" style="flex-wrap:wrap;">
            <h1>{t(lang, "createHeading")}</h1>
            <span class="slip-id" style="color:var(--ink);">{t(lang, "createCopyTag")}</span>
          </div>
          <p class="field-hint" style="color:var(--ink); margin:4px 0 12px;">{t(lang, "modelStageStatus")}</p>

          <div class="field">
            <label for="pet-photo-input" class="upload-zone">
              <CameraFrameIcon />
              <strong>{previewUrl ? t(lang, "uploadReplaceBtn") : t(lang, "uploadZoneTitle")}</strong>
              <span>{t(lang, "uploadZoneSub")}</span>
            </label>
            <input
              id="pet-photo-input"
              class="sr-only-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileSelect}
              disabled={busy}
            />
          </div>

          <div class="preset-row">
            <button
              type="button"
              class="preset-chip"
              disabled={busy}
              onClick={() => runCheckFromDemo("/demo-assets/pets/camaguey_dog.jpg", { species: "dog" })}
            >
              <CameraIcon /> Demo fresh dog
            </button>
            <button
              type="button"
              class="preset-chip"
              disabled={busy}
              onClick={() => runCheckFromDemo("/demo-assets/pets/ginger_cat_1_whatsapp_crop.jpg", { species: "cat" })}
            >
              <CameraIcon /> Demo reused photo
            </button>
          </div>

          {statusMsg && <div class="notice-box">{statusMsg}</div>}
          {errorMsg && <div class="notice-box amber" role="alert">{errorMsg}</div>}

          {checkResult && checkResult.status === "no_match" && (
            <div class="notice-box teal" role="status">
              <div style="display:flex; align-items:center; gap:7px;">
                <ShieldCheckIcon />
                <strong>{t(lang, "checkClearTitle")}</strong>
              </div>
              <p style="margin:4px 0 6px;">{t(lang, "checkClearBody", { n: checkResult.indexedCount })}</p>
              <p style="margin:0; font-size:0.8rem;">{checkResult.disclaimer}</p>
            </div>
          )}

          {checkResult && checkResult.status === "similar_found" && (
            <div class="notice-box amber" role="alert">
              <strong>{t(lang, "checkMatchTitle")}</strong>
              <p style="margin:4px 0 10px;">
                {t(lang, "checkMatchPlain", { id: checkResult.bestMatchAppealId ?? "-" })}
              </p>

              <PhotoCompare
                lang={lang}
                leftUrl={previewUrl}
                rightUrl={checkResult.matchedThumbnailUrl}
                leftLabel={t(lang, "checkMatchYourUpload")}
                rightLabel={t(lang, "checkMatchIndexed", { id: checkResult.bestMatchAppealId ?? "-" })}
              />

              <details class="tech-details">
                <summary>{t(lang, "techDetailsToggle")}</summary>
                <p style="margin:4px 0 0; font-family:var(--font-mono); font-size:0.76rem;">
                  {formatStageLabel(lang, checkResult.stage)}
                  <br />
                  dHash={checkResult.dhashDistance ?? "-"} · center={checkResult.centerDhashDistance ?? "-"} · pHash={checkResult.phashDistance ?? "-"}
                  {checkResult.cosineSimilarity !== null ? ` · cosine=${checkResult.cosineSimilarity.toFixed(2)}` : ""}
                </p>
              </details>

              <div class="field" style="margin:10px 0 8px;">
                <label for="rescuer-note">{t(lang, "checkMatchNoteLabel")}</label>
                <textarea
                  id="rescuer-note"
                  rows={2}
                  maxLength={400}
                  placeholder={t(lang, "checkMatchNotePlaceholder")}
                  value={rescuerNote}
                  onInput={(e) => setRescuerNote((e.currentTarget as HTMLTextAreaElement).value)}
                />
              </div>
              <button
                type="button"
                class="btn-secondary"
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
            <img src={previewUrl} alt="Pet preview" class="receipt-preview-img" style="max-height:200px; object-fit:cover;" />
          )}

          <div class="field">
            <label for="pet-name">{t(lang, "petNameLabel")}</label>
            <input
              id="pet-name"
              type="text"
              maxLength={60}
              value={draft.petName}
              onInput={(e) => setDraft({ ...draft, petName: (e.currentTarget as HTMLInputElement).value })}
              placeholder="Oyen"
            />
          </div>

          <div class="two-col-mobile-stack">
            <div class="field">
              <label for="pet-species">{t(lang, "speciesLabel")}</label>
              <select
                id="pet-species"
                value={draft.species}
                onChange={(e) =>
                  setDraft({ ...draft, species: (e.currentTarget as HTMLSelectElement).value as DraftState["species"] })
                }
              >
                <option value="cat">{t(lang, "speciesCat")}</option>
                <option value="dog">{t(lang, "speciesDog")}</option>
                <option value="other">{t(lang, "speciesOther")}</option>
              </select>
            </div>
            <div class="field">
              <label for="pet-location">{t(lang, "locationLabel")}</label>
              <input
                id="pet-location"
                type="text"
                maxLength={60}
                value={draft.locationLabel}
                onInput={(e) => setDraft({ ...draft, locationLabel: (e.currentTarget as HTMLInputElement).value })}
              />
            </div>
          </div>

          <div class="field">
            <label>{t(lang, "billLinesLabel")}</label>
            <div class="preset-row">
              <button type="button" class="preset-chip" onClick={() => addPreset("Deworming tablet", "25.00")}>
                {t(lang, "presetDeworm")}
              </button>
              <button type="button" class="preset-chip" onClick={() => addPreset("FVRCP vaccine", "45.00")}>
                {t(lang, "presetVaccine")}
              </button>
              <button type="button" class="preset-chip" onClick={() => addPreset("Neutering (clinic est.)", "150.00")}>
                {t(lang, "presetNeuter")}
              </button>
              <button type="button" class="preset-chip" onClick={() => addPreset("Wound dressing", "60.00")}>
                {t(lang, "presetWound")}
              </button>
            </div>

            {draft.lines.map((line, idx) => (
              <div class="bill-editor-row" key={idx}>
                <input
                  type="text"
                  aria-label={`Bill item ${idx + 1}`}
                  value={line.label}
                  maxLength={80}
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
                  class="money-mono"
                  onInput={(e) => {
                    const next = [...draft.lines];
                    next[idx] = { ...next[idx], rm: (e.currentTarget as HTMLInputElement).value };
                    setDraft({ ...draft, lines: next });
                  }}
                />
                <button
                  type="button"
                  class="btn-secondary"
                  aria-label="Remove line"
                  style="padding:0;"
                  disabled={draft.lines.length === 1}
                  onClick={() => setDraft({ ...draft, lines: draft.lines.filter((_, i) => i !== idx) })}
                >
                  <CloseIcon />
                </button>
              </div>
            ))}
            <button type="button" class="btn-secondary" style="margin-top:4px;" onClick={() => addPreset("", "")}>
              {t(lang, "addCustomLine")}
            </button>
          </div>

          <div class="live-preview-box" aria-label={t(lang, "livePreviewTitle")}>
            <div class="row-between" style="margin-bottom:4px;">
              <strong style="font-size:0.86rem;">{t(lang, "livePreviewTitle")}</strong>
              <span class="slip-id">{draft.petName.trim() || "New pet"}</span>
            </div>
            {parsedLines.length === 0 ? (
              <p class="field-hint">{t(lang, "livePreviewEmpty")}</p>
            ) : (
              parsedLines.map((pl, idx) => (
                <div class="leader-row" key={idx} style="font-size:0.88rem; padding:3px 0;">
                  <span class="leader-label">{pl.label || "..."}</span>
                  <span class="leader-dots" aria-hidden="true" />
                  <span class="money-mono">{formatRM(pl.amountSen)}</span>
                </div>
              ))
            )}
            <div class="row-between" style="border-top:2px solid var(--ink); margin-top:6px; padding-top:6px;">
              <strong>{t(lang, "totalRequested")}</strong>
              <span class="money-mono" style="font-size:1.1rem;">{validLines ? formatRM(totalSen) : "RM 0.00"}</span>
            </div>
          </div>

          <div class="field">
            <label>{t(lang, "payoutTargetLabel")}</label>
            <label class="radio-row">
              <input
                type="radio"
                name="payout"
                checked={draft.payoutMode === "clinic_direct"}
                onChange={() => setDraft({ ...draft, payoutMode: "clinic_direct" })}
              />
              <span>{t(lang, "payoutClinic")}</span>
            </label>
            <label class="radio-row">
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
            <button type="button" class="btn-amber btn-block" disabled={busy || offline} onClick={handlePublish}>
              {t(lang, "submitForReviewBtn")}
            </button>
          ) : (
            <button
              type="button"
              class="btn-primary btn-block"
              disabled={busy || offline || !fingerprint || !validLines || !draft.petName.trim()}
              onClick={handlePublish}
            >
              {validLines && totalSen > 0 && fingerprint
                ? t(lang, "publishAppealBtn", { amount: formatRM(totalSen, { showZeroDecimals: false }) })
                : t(lang, "checkPhotoBtn")}
            </button>
          )}
        </div>
      </div>
      <SerratedEdge fill="#FCF8E8" />
    </section>
  );
}
