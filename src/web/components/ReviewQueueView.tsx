import { useState } from "preact/hooks";
import { type ReviewFlagDto, resolveFlagApi } from "../apiClient.ts";
import { type Lang, formatStageLabel, t } from "../i18n.ts";
import { SerratedEdge } from "../icons.tsx";
import { CheckCircleIcon, EmptyReviewIllustration } from "../rescuerIcons.tsx";
import { PhotoCompare } from "./PhotoCompare.tsx";

interface Props {
  lang: Lang;
  flags: ReviewFlagDto[];
  onRefresh: () => Promise<void>;
}

export function ReviewQueueView({ lang, flags, onRefresh }: Props) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmCloseId, setConfirmCloseId] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  async function decide(flagId: string, decision: "cleared" | "held" | "rejected") {
    setBusyId(flagId);
    setErrMsg(null);
    try {
      await resolveFlagApi(flagId, decision);
      setConfirmCloseId(null);
      await onRefresh();
    } catch (err) {
      setErrMsg((err as Error).message || "Could not update flag.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section class="mx-auto max-w-[640px]">
      <div class="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h1 class="text-2xl">{t(lang, "reviewHeading")}</h1>
        <span class="inline-flex items-center rounded-full border border-amber-accent/35 bg-amber-bg px-3 py-0.5 text-xs font-bold text-amber-ink">
          {flags.filter((f) => f.status === "open").length} open
        </span>
      </div>
      <p class="mb-4 text-sm text-muted">{t(lang, "reviewLead")}</p>

      {errMsg && (
        <div
          class="mb-3 rounded-xl border border-amber-accent/35 border-l-4 border-l-amber-accent bg-amber-bg px-3.5 py-2.5 text-sm text-amber-ink"
          role="alert"
        >
          {errMsg}
        </div>
      )}

      {flags.length === 0 ? (
        <div class="flex flex-col items-center gap-3 rounded-2xl border border-line bg-white px-5 py-10 text-center text-muted shadow-sm">
          <EmptyReviewIllustration />
          <p class="m-0 text-sm font-semibold text-ink">{t(lang, "reviewEmpty")}</p>
        </div>
      ) : (
        <div class="flex flex-col gap-5">
          {flags.map((f) => (
            <article class="slip-shadow" key={f.id}>
              <div class="rounded-t-2xl border border-b-0 border-line border-t-4 border-t-amber-accent bg-white p-5">
                <div class="mb-1 flex items-center justify-between gap-2">
                  <h2 class="text-xl">{f.pet_name}</h2>
                  <span
                    class={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                      f.status === "open"
                        ? "border-amber-accent/35 bg-amber-bg text-amber-ink"
                        : f.status === "cleared"
                          ? "border-teal/30 bg-teal-tint text-teal-ink"
                          : "border-line bg-canvas text-muted"
                    }`}
                  >
                    {f.status}
                  </span>
                </div>
                <p class="mb-3 font-mono text-xs text-muted">
                  {f.id} · {f.appeal_id} vs {f.matched_appeal_id ?? "-"}
                </p>

                <PhotoCompare
                  lang={lang}
                  leftUrl={f.appeal_thumbnail_url}
                  rightUrl={f.matched_thumbnail_url}
                  leftLabel={`New (${f.appeal_id})`}
                  rightLabel={`Earlier (${f.matched_appeal_id ?? "-"})`}
                />

                <details class="mt-3 rounded-xl border border-line bg-[#FAFBF9] px-3 py-1.5 text-xs text-ink">
                  <summary class="flex min-h-[36px] cursor-pointer items-center font-bold">
                    {t(lang, "techDetailsToggle")}
                  </summary>
                  <p class="mt-1 mb-1.5 font-mono text-[11px] text-ink">
                    {formatStageLabel(lang, f.match_stage)}
                    {f.distance_metric !== null ? ` · metric=${f.distance_metric}` : ""}
                  </p>
                </details>

                {f.rescuer_note && (
                  <div class="mt-3 rounded-xl border border-parchment-line bg-parchment px-3.5 py-2.5 text-sm text-ink">
                    <strong>{t(lang, "rescuerNoteLabel")}</strong> {f.rescuer_note}
                  </div>
                )}

                {f.status === "open" && (
                  <div class="mt-4 flex flex-col gap-2">
                    <button
                      type="button"
                      class="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-95 disabled:opacity-55"
                      disabled={busyId === f.id}
                      onClick={() => decide(f.id, "cleared")}
                    >
                      <CheckCircleIcon />
                      <span>{t(lang, "clearFlagBtn")}</span>
                    </button>

                    {confirmCloseId === f.id ? (
                      <div class="mt-1 rounded-xl border border-amber-accent/35 border-l-4 border-l-amber-accent bg-amber-bg p-3 text-amber-ink">
                        <p class="mb-2 text-sm font-bold">{t(lang, "confirmClosePrompt")}</p>
                        <div class="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            class="min-h-[44px] cursor-pointer rounded-xl border border-line-strong bg-white px-3 text-sm font-bold text-ink shadow-xs"
                            disabled={busyId === f.id}
                            onClick={() => setConfirmCloseId(null)}
                          >
                            {t(lang, "cancelBtn")}
                          </button>
                          <button
                            type="button"
                            class="min-h-[44px] cursor-pointer rounded-xl bg-amber-accent px-3 text-sm font-bold text-white shadow-xs"
                            disabled={busyId === f.id}
                            onClick={() => decide(f.id, "rejected")}
                          >
                            {t(lang, "confirmCloseYes")}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div class="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          class="min-h-[44px] cursor-pointer rounded-xl border border-line-strong bg-white px-3 text-sm font-bold text-ink shadow-xs hover:bg-canvas"
                          disabled={busyId === f.id}
                          onClick={() => decide(f.id, "held")}
                        >
                          {t(lang, "holdFlagBtn")}
                        </button>
                        <button
                          type="button"
                          class="min-h-[44px] cursor-pointer rounded-xl bg-amber-accent px-3 text-sm font-bold text-white shadow-xs hover:brightness-95"
                          disabled={busyId === f.id}
                          onClick={() => setConfirmCloseId(f.id)}
                        >
                          {t(lang, "closeAppealBtn")}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <SerratedEdge fill="#FFFFFF" />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
