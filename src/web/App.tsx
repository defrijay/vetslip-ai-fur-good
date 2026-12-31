import { useEffect, useState } from "preact/hooks";
import { formatRM } from "../shared/money.ts";
import {
  type AppealDetailDto,
  type AppealSummaryDto,
  type ReviewFlagDto,
  fetchAppealDetail,
  fetchAppeals,
  fetchFlags,
  resetDemoApi,
} from "./apiClient.ts";
import { AppealDetailView, statusLabelKey } from "./components/AppealDetailView.tsx";
import { CreateAppealView, type TourSampleRequest } from "./components/CreateAppealView.tsx";
import { ProofUpdateView } from "./components/ProofUpdateView.tsx";
import { ReviewQueueView } from "./components/ReviewQueueView.tsx";
import { type Lang, t } from "./i18n.ts";

type RouteView = "list" | "detail" | "create" | "proof" | "review";

export function App() {
  const [lang, setLang] = useState<Lang>("en");
  const [view, setView] = useState<RouteView>("list");
  const [appeals, setAppeals] = useState<AppealSummaryDto[]>([]);
  const [activeDetail, setActiveDetail] = useState<AppealDetailDto | null>(null);
  const [flags, setFlags] = useState<ReviewFlagDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [showTour, setShowTour] = useState(true);
  const [tourStep, setTourStep] = useState<1 | 2 | 3 | 4>(1);
  const [tourSample, setTourSample] = useState<TourSampleRequest | null>(null);

  useEffect(() => {
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  async function refreshAll() {
    setErrorMsg(null);
    try {
      const [list, fl] = await Promise.all([fetchAppeals(), fetchFlags()]);
      setAppeals(list);
      setFlags(fl);
    } catch (err) {
      setErrorMsg((err as Error).message || "Could not load appeals.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshAll().then(async () => {
      const match = window.location.hash.match(/^#appeal=(.+)$/);
      if (match) {
        try {
          const id = decodeURIComponent(match[1]);
          setActiveDetail(await fetchAppealDetail(id));
          setView("detail");
        } catch {
          // stay on list
        }
      }
    });
  }, []);

  async function openAppeal(appealId: string) {
    setErrorMsg(null);
    setLoading(true);
    try {
      const detail = await fetchAppealDetail(appealId);
      setActiveDetail(detail);
      setView("detail");
      window.location.hash = `appeal=${encodeURIComponent(appealId)}`;
    } catch (err) {
      setErrorMsg((err as Error).message || "Could not open appeal.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetDemo() {
    setLoading(true);
    try {
      await resetDemoApi();
      await refreshAll();
      setActiveDetail(null);
      setTourStep(1);
      setView("list");
      window.location.hash = "";
    } catch (err) {
      setErrorMsg((err as Error).message || "Could not reset demo.");
    } finally {
      setLoading(false);
    }
  }

  async function runTourAction(step: 1 | 2 | 3 | 4) {
    setTourStep(step);
    if (step === 1) {
      setView("create");
      setTourSample({ id: Date.now(), kind: "fresh_dog" });
    } else if (step === 2) {
      setView("create");
      setTourSample({ id: Date.now(), kind: "altered_oyen" });
    } else if (step === 3) {
      await openAppeal("VS-2026-0104");
    } else if (step === 4) {
      const detail = await fetchAppealDetail("VS-2026-0104");
      setActiveDetail(detail);
      setView("proof");
    }
  }

  const openFlagCount = flags.filter((f) => f.status === "open").length;

  return (
    <div class="app-shell">
      <div class="disclaimer-strip" role="note">
        {t(lang, "disclaimerStrip")}
      </div>
      {offline && (
        <div class="offline-strip" role="status">
          {t(lang, "offlineStrip")}
        </div>
      )}

      <header class="top-bar">
        <div class="top-bar-inner">
          <button
            type="button"
            class="brand-btn"
            onClick={() => {
              setView("list");
              window.location.hash = "";
              void refreshAll();
            }}
          >
            <span class="brand-mark" aria-hidden="true">VS</span>
            <span>VetSlip</span>
          </button>

          <div class="top-actions">
            <div class="lang-switch" role="group" aria-label="Language">
              <button
                type="button"
                class="lang-btn"
                aria-pressed={lang === "en"}
                onClick={() => setLang("en")}
              >
                EN
              </button>
              <button
                type="button"
                class="lang-btn"
                aria-pressed={lang === "ms"}
                onClick={() => setLang("ms")}
              >
                BM
              </button>
            </div>
            <button
              type="button"
              class="btn-secondary"
              style="padding:0 10px; font-size:0.85rem;"
              onClick={() => setShowTour((v) => !v)}
            >
              {showTour ? t(lang, "navHideTour") : t(lang, "navTour")}
            </button>
          </div>
        </div>

        <nav class="nav-tabs" aria-label="Main navigation">
          <button
            type="button"
            class="nav-tab"
            aria-current={view === "list" || view === "detail" || view === "proof" ? "page" : undefined}
            onClick={() => {
              setView("list");
              window.location.hash = "";
              void refreshAll();
            }}
          >
            {t(lang, "navAppeals")}
          </button>
          <button
            type="button"
            class="nav-tab"
            aria-current={view === "create" ? "page" : undefined}
            onClick={() => {
              setTourSample(null);
              setView("create");
            }}
          >
            {t(lang, "navNewAppeal")}
          </button>
          <button
            type="button"
            class="nav-tab"
            aria-current={view === "review" ? "page" : undefined}
            onClick={() => {
              setView("review");
              void refreshAll();
            }}
          >
            {t(lang, "navReview")} {openFlagCount > 0 ? `(${openFlagCount})` : ""}
          </button>
        </nav>
      </header>

      <main class="container">
        {showTour && (
          <aside class="tour-panel" aria-label={t(lang, "tourTitle")}>
            <div class="tour-header">
              <p class="tour-title">{t(lang, "tourTitle")}</p>
              <button
                type="button"
                class="btn-secondary"
                style="min-height:44px; padding:0 10px; font-size:0.82rem;"
                onClick={handleResetDemo}
              >
                {t(lang, "tourReset")}
              </button>
            </div>
            <div class="tour-steps">
              {([1, 2, 3, 4] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  class={`tour-step-pill ${tourStep === s ? "active" : ""}`}
                  onClick={() => runTourAction(s)}
                >
                  {s}. {t(lang, `tourStep${s}Title`)}
                </button>
              ))}
            </div>
            <p class="tour-body">{t(lang, `tourStep${tourStep}Desc`)}</p>
            <div class="tour-actions">
              <button
                type="button"
                class="btn-primary"
                onClick={() => runTourAction(tourStep)}
              >
                {t(lang, `tourStep${tourStep}Btn`)}
              </button>
              <span class="tour-note" style="margin:0;">{t(lang, "tourFreshNote")}</span>
            </div>
          </aside>
        )}

        {errorMsg && <div class="notice-box amber" role="alert">{errorMsg}</div>}

        {view === "list" && (
          <section>
            <h1>{t(lang, "appealsHeading")}</h1>
            <p class="lead">{t(lang, "appealsLead")}</p>

            {loading ? (
              <div class="notice-box">Loading appeals...</div>
            ) : appeals.length === 0 ? (
              <div class="notice-box">{t(lang, "emptyAppeals")}</div>
            ) : (
              <div class="appeal-list">
                {appeals.map((a) => {
                  const pct = a.total_sen > 0 ? Math.min(100, Math.round((a.covered_sen / a.total_sen) * 100)) : 0;
                  return (
                    <article class="appeal-row" key={a.id}>
                      {a.pet_thumbnail_url ? (
                        <img
                          src={a.pet_thumbnail_url}
                          alt={`${a.pet_name} rescue photo`}
                          class="appeal-thumb"
                          loading="lazy"
                        />
                      ) : (
                        <div class="appeal-thumb" aria-hidden="true" />
                      )}
                      <div>
                        <div class="appeal-meta-line">
                          <span class="appeal-id">#{a.id}</span>
                          <span
                            class={`status-tag ${
                              a.status === "proof_submitted"
                                ? "proof"
                                : a.status === "flagged" || a.status === "disputed"
                                  ? "amber"
                                  : "open"
                            }`}
                          >
                            {t(lang, statusLabelKey(a.status))}
                          </span>
                        </div>
                        <h2 style="margin:4px 0 2px;">{a.pet_name}</h2>
                        <p class="field-hint" style="margin:0;">
                          {a.location_label} · {t(lang, "openLinesCount", { n: a.open_line_count })}
                        </p>
                        <div class="progress-track" aria-hidden="true">
                          <div class="progress-fill" style={`width:${pct}%`} />
                        </div>
                        <div class="covered-summary">
                          <span class="covered-summary-label">{t(lang, "coveredOf")}</span>
                          <span class="money-mono">
                            {formatRM(a.covered_sen)} / {formatRM(a.total_sen)}
                          </span>
                        </div>
                        <button
                          type="button"
                          class="btn-primary btn-block"
                          onClick={() => openAppeal(a.id)}
                        >
                          {t(lang, "viewBillBtn", { name: a.pet_name })}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
            <p class="footer-note">{t(lang, "indexNoteDisclaimer")}</p>
          </section>
        )}

        {view === "detail" && activeDetail && (
          <AppealDetailView
            lang={lang}
            offline={offline}
            detail={activeDetail}
            onBack={() => {
              setView("list");
              window.location.hash = "";
              void refreshAll();
            }}
            onUpdated={(next) => {
              setActiveDetail(next);
              void refreshAll();
            }}
            onOpenProof={() => setView("proof")}
          />
        )}

        {view === "create" && (
          <CreateAppealView
            lang={lang}
            offline={offline}
            tourSample={tourSample}
            onCreated={async (appealId, status) => {
              await refreshAll();
              if (status === "flagged" || status === "disputed") {
                setView("review");
              } else {
                await openAppeal(appealId);
              }
            }}
          />
        )}

        {view === "proof" && activeDetail && (
          <ProofUpdateView
            lang={lang}
            offline={offline}
            detail={activeDetail}
            onCancel={() => setView("detail")}
            onSubmitted={(updated) => {
              setActiveDetail(updated);
              setView("detail");
              void refreshAll();
            }}
          />
        )}

        {view === "review" && (
          <ReviewQueueView lang={lang} flags={flags} onRefresh={refreshAll} />
        )}
      </main>
    </div>
  );
}
