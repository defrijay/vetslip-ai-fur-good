import { useState } from "preact/hooks";
import { type ReviewFlagDto, resolveFlagApi } from "../apiClient.ts";
import { type Lang, t } from "../i18n.ts";

interface Props {
  lang: Lang;
  flags: ReviewFlagDto[];
  onRefresh: () => Promise<void>;
}

export function ReviewQueueView({ lang, flags, onRefresh }: Props) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  async function decide(flagId: string, decision: "cleared" | "held" | "rejected") {
    setBusyId(flagId);
    setErrMsg(null);
    try {
      await resolveFlagApi(flagId, decision);
      await onRefresh();
    } catch (err) {
      setErrMsg((err as Error).message || "Could not update flag.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section>
      <div class="row-between" style="margin-bottom:6px;">
        <h1>{t(lang, "reviewHeading")}</h1>
        <span class="appeal-id">{flags.filter((f) => f.status === "open").length} open</span>
      </div>
      <p class="lead">Compare flagged uploads side by side before clearing or closing.</p>

      {errMsg && <div class="notice-box amber" role="alert">{errMsg}</div>}

      {flags.length === 0 ? (
        <div class="notice-box">{t(lang, "reviewEmpty")}</div>
      ) : (
        <div class="appeal-list">
          {flags.map((f) => (
            <article class="vetslip-sheet" key={f.id}>
              <div class="vetslip-sheet-inner">
                <div class="row-between" style="margin-bottom:6px;">
                  <strong>{f.pet_name}</strong>
                  <span class={`status-tag ${f.status === "open" ? "amber" : f.status === "cleared" ? "proof" : ""}`}>
                    {f.status}
                  </span>
                </div>
                <p class="appeal-id" style="margin:0 0 8px;">
                  {f.id} · appeal {f.appeal_id} vs {f.matched_appeal_id ?? "-"} · stage={f.match_stage}
                  {f.distance_metric !== null ? ` · metric=${f.distance_metric}` : ""}
                </p>

                <div class="compare-grid">
                  <div class="compare-cell">
                    {f.appeal_thumbnail_url && <img src={f.appeal_thumbnail_url} alt={`Uploaded ${f.pet_name}`} />}
                    <div class="compare-caption">New: {f.appeal_id}</div>
                  </div>
                  <div class="compare-cell">
                    {f.matched_thumbnail_url && (
                      <img src={f.matched_thumbnail_url} alt={`Indexed ${f.matched_pet_name ?? ""}`} />
                    )}
                    <div class="compare-caption">Indexed: {f.matched_appeal_id ?? "-"}</div>
                  </div>
                </div>

                {f.rescuer_note && (
                  <div class="notice-box">
                    <strong>{t(lang, "rescuerNoteLabel")}</strong> {f.rescuer_note}
                  </div>
                )}

                {f.status === "open" && (
                  <div class="stack-sm">
                    <button
                      type="button"
                      class="btn-teal btn-block"
                      disabled={busyId === f.id}
                      onClick={() => decide(f.id, "cleared")}
                    >
                      {t(lang, "clearFlagBtn")}
                    </button>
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
                        class="btn-danger-outline"
                        disabled={busyId === f.id}
                        onClick={() => decide(f.id, "rejected")}
                      >
                        {t(lang, "rejectFlagBtn")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
