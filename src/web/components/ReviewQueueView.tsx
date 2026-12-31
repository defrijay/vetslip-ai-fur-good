import { useState } from "preact/hooks";
import { type ReviewFlagDto, resolveFlagApi } from "../apiClient.ts";
import { type Lang, formatStageLabel, t } from "../i18n.ts";
import { EmptyReviewIllustration, SerratedEdge } from "../icons.tsx";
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
    <section style="max-width:640px; margin:0 auto;">
      <div class="row-between" style="margin-bottom:4px; flex-wrap:wrap;">
        <h1 class="desk-heading">{t(lang, "reviewHeading")}</h1>
        <span class="status-tag amber">{flags.filter((f) => f.status === "open").length} open</span>
      </div>
      <p class="desk-lead">{t(lang, "reviewLead")}</p>

      {errMsg && <div class="notice-box amber" role="alert">{errMsg}</div>}

      {flags.length === 0 ? (
        <div class="empty-state-card">
          <EmptyReviewIllustration />
          <p style="margin:0; font-weight:600;">{t(lang, "reviewEmpty")}</p>
        </div>
      ) : (
        <div class="stack-sm" style="gap:16px;">
          {flags.map((f) => (
            <article class="slip-wrap" key={f.id}>
              <div class="vetslip-sheet" style="border-top-color:var(--amber-accent);">
                <div class="vetslip-sheet-inner">
                  <div class="row-between" style="margin-bottom:6px;">
                    <h2>{f.pet_name}</h2>
                    <span class={`status-tag ${f.status === "open" ? "amber" : f.status === "cleared" ? "proof" : ""}`}>
                      {f.status}
                    </span>
                  </div>
                  <p class="slip-id" style="margin:0 0 10px;">
                    {f.id} · {f.appeal_id} vs {f.matched_appeal_id ?? "-"}
                  </p>

                  <PhotoCompare
                    lang={lang}
                    leftUrl={f.appeal_thumbnail_url}
                    rightUrl={f.matched_thumbnail_url}
                    leftLabel={`New (${f.appeal_id})`}
                    rightLabel={`Earlier (${f.matched_appeal_id ?? "-"})`}
                  />

                  <details class="tech-details">
                    <summary>{t(lang, "techDetailsToggle")}</summary>
                    <p style="margin:4px 0 0; font-family:var(--font-mono); font-size:0.76rem;">
                      {formatStageLabel(lang, f.match_stage)}
                      {f.distance_metric !== null ? ` · metric=${f.distance_metric}` : ""}
                    </p>
                  </details>

                  {f.rescuer_note && (
                    <div class="notice-box" style="background:var(--carbon-parchment); border-color:var(--carbon-parchment-border);">
                      <strong>{t(lang, "rescuerNoteLabel")}</strong> {f.rescuer_note}
                    </div>
                  )}

                  {f.status === "open" && (
                    <div class="stack-sm" style="margin-top:10px;">
                      <button
                        type="button"
                        class="btn-teal btn-block"
                        disabled={busyId === f.id}
                        onClick={() => decide(f.id, "cleared")}
                      >
                        {t(lang, "clearFlagBtn")}
                      </button>

                      {confirmCloseId === f.id ? (
                        <div class="confirm-bar">
                          <p style="margin:0 0 8px; font-weight:700;">{t(lang, "confirmClosePrompt")}</p>
                          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                            <button
                              type="button"
                              class="btn-secondary"
                              disabled={busyId === f.id}
                              onClick={() => setConfirmCloseId(null)}
                            >
                              {t(lang, "cancelBtn")}
                            </button>
                            <button
                              type="button"
                              class="btn-amber"
                              disabled={busyId === f.id}
                              onClick={() => decide(f.id, "rejected")}
                            >
                              {t(lang, "confirmCloseYes")}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                          <button
                            type="button"
                            class="btn-secondary"
                            disabled={busyId === f.id}
                            onClick={() => decide(f.id, "held")}
                          >
                            {t(lang, "holdFlagBtn")}
                          </button>
                          <button
                            type="button"
                            class="btn-amber"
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
              </div>
              <SerratedEdge fill="#FFFFFF" />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
