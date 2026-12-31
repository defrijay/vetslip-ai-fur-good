import type { ComponentType } from "preact";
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
import type { TourSampleRequest } from "./components/CreateAppealView.tsx";
import { type Lang, t } from "./i18n.ts";
import {
  ChevronIcon,
  CompassIcon,
  HeaderClinicBadge,
  InkStampFilterDefs,
  SerratedEdge,
} from "./icons.tsx";

type RouteView = "list" | "detail" | "create" | "proof" | "review";

type CreateComp = ComponentType<{
  lang: Lang;
  offline: boolean;
  tourSample: TourSampleRequest | null;
  onCreated: (appealId: string, status: string) => void;
}>;
type ProofComp = ComponentType<{
  lang: Lang;
  offline: boolean;
  detail: AppealDetailDto;
  onCancel: () => void;
  onSubmitted: (updated: AppealDetailDto) => void;
}>;
type ReviewComp = ComponentType<{
  lang: Lang;
  flags: ReviewFlagDto[];
  onRefresh: () => Promise<void>;
}>;

let cachedCreate: CreateComp | null = null;
let cachedProof: ProofComp | null = null;
let cachedReview: ReviewComp | null = null;

export function App() {
  const [lang, setLang] = useState<Lang>("en");
  const [view, setView] = useState<RouteView>("list");
  const [appeals, setAppeals] = useState<AppealSummaryDto[]>([]);
  const [activeDetail, setActiveDetail] = useState<AppealDetailDto | null>(null);
  const [flags, setFlags] = useState<ReviewFlagDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState<1 | 2 | 3 | 4>(1);
  const [tourSample, setTourSample] = useState<TourSampleRequest | null>(null);
  const [CreateView, setCreateView] = useState<CreateComp | null>(() => cachedCreate);
  const [ProofView, setProofView] = useState<ProofComp | null>(() => cachedProof);
  const [ReviewView, setReviewView] = useState<ReviewComp | null>(() => cachedReview);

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

  useEffect(() => {
    if (view === "create" && !cachedCreate) {
      void import("./components/CreateAppealView.tsx").then((m) => {
        cachedCreate = m.CreateAppealView;
        setCreateView(() => m.CreateAppealView);
      });
    } else if (view === "proof" && !cachedProof) {
      void import("./components/ProofUpdateView.tsx").then((m) => {
        cachedProof = m.ProofUpdateView;
        setProofView(() => m.ProofUpdateView);
      });
    } else if (view === "review" && !cachedReview) {
      void import("./components/ReviewQueueView.tsx").then((m) => {
        cachedReview = m.ReviewQueueView;
        setReviewView(() => m.ReviewQueueView);
      });
    }
  }, [view]);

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
      <InkStampFilterDefs />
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

          <div class="lang-switch" role="group" aria-label="Language">
            <button type="button" class="lang-btn" aria-pressed={lang === "en"} onClick={() => setLang("en")}>
              EN
            </button>
            <button type="button" class="lang-btn" aria-pressed={lang === "ms"} onClick={() => setLang("ms")}>
              BM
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
        <aside class="tour-bar" aria-label={t(lang, "tourBarLabel", { n: tourStep })}>
          <div class="tour-bar-head">
            <button
              type="button"
              class="tour-bar-toggle"
              aria-expanded={tourOpen}
              onClick={() => setTourOpen((v) => !v)}
            >
              <CompassIcon />
              <span>{t(lang, "tourBarLabel", { n: tourStep })}</span>
              <ChevronIcon open={tourOpen} />
            </button>
            <button type="button" class="tour-reset-inline" onClick={handleResetDemo}>
              {t(lang, "tourReset")}
            </button>
          </div>
          {tourOpen && (
            <div class="tour-drawer">
              <div class="tour-steps">
                {([1, 2, 3, 4] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    class={`tour-step-pill ${tourStep === s ? "active" : ""}`}
                    onClick={() => runTourAction(s)}
                  >
                    {t(lang, `tourStep${s}Title`)}
                  </button>
                ))}
              </div>
              <p class="tour-body">{t(lang, `tourStep${tourStep}Desc`)}</p>
              <button type="button" class="btn-primary btn-block" onClick={() => runTourAction(tourStep)}>
                {t(lang, `tourStep${tourStep}Btn`)}
              </button>
              <p class="tour-note">{t(lang, "tourFreshNote")}</p>
            </div>
          )}
        </aside>

        {errorMsg && <div class="notice-box amber" role="alert">{errorMsg}</div>}

        {view === "list" && (
          <section>
            <div class="desk-head-row">
              <div>
                <h1 class="desk-heading">{t(lang, "appealsHeading")}</h1>
                <p class="desk-lead">{t(lang, "appealsLead")}</p>
              </div>
              <HeaderClinicBadge />
            </div>

            {loading ? (
              <div class="notice-box">Loading bills...</div>
            ) : appeals.length === 0 ? (
              <div class="notice-box">{t(lang, "emptyAppeals")}</div>
            ) : (
              <div class="appeal-grid">
                {appeals.map((a) => {
                  const remaining = Math.max(0, a.total_sen - a.covered_sen);
                  const pctCovered = a.total_sen > 0 ? Math.min(100, Math.round((a.covered_sen / a.total_sen) * 100)) : 0;
                  return (
                    <article class="slip-wrap" key={a.id}>
                      <div class="vetslip-sheet">
                        {a.pet_thumbnail_url && (
                          <div class="home-slip-photo-wrap">
                            <img
                              src={a.pet_thumbnail_url}
                              alt={`${a.pet_name} rescue photo`}
                              class="home-slip-photo"
                              loading="lazy"
                            />
                          </div>
                        )}
                        <div class="vetslip-sheet-inner">
                          <div class="row-between">
                            <span class="slip-id">#{a.id}</span>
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
                          <div class="row-between" style="align-items:baseline; margin-top:6px;">
                            <h2 style="font-size:1.6rem;">{a.pet_name}</h2>
                            <span class="money-mono" style="font-size:1rem;">
                              {t(lang, "remainingShort", {
                                amount: formatRM(remaining, { showZeroDecimals: false }),
                              })}
                            </span>
                          </div>
                          <p class="field-hint" style="margin:2px 0 8px;">
                            {a.location_label} · {t(lang, "openLinesCount", { n: a.open_line_count })}
                          </p>
                          <div class="seg-bar" aria-hidden="true">
                            {pctCovered > 0 && (
                              <div class="seg-btn covered" style={`flex:${Math.max(1, pctCovered)};`} />
                            )}
                            {100 - pctCovered > 0 && (
                              <div class="seg-btn open" style={`flex:${Math.max(1, 100 - pctCovered)}; cursor:default;`} />
                            )}
                          </div>
                          <div class="leader-row" style="margin-bottom:10px; font-size:0.86rem;">
                            <span class="leader-label">{t(lang, "coveredShort")}</span>
                            <span class="leader-dots" aria-hidden="true" />
                            <span class="money-mono">
                              {formatRM(a.covered_sen, { showZeroDecimals: false })} /{" "}
                              {formatRM(a.total_sen, { showZeroDecimals: false })}
                            </span>
                          </div>
                          <button type="button" class="btn-primary btn-block" onClick={() => openAppeal(a.id)}>
                            {t(lang, "viewBillBtn", { name: a.pet_name })}
                          </button>
                        </div>
                      </div>
                      <SerratedEdge fill="#FFFFFF" />
                    </article>
                  );
                })}
              </div>
            )}
            <p class="desk-footer-note">{t(lang, "indexNoteDisclaimer")}</p>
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

        {view === "create" &&
          (CreateView ? (
            <CreateView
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
          ) : (
            <div class="notice-box">Loading form...</div>
          ))}

        {view === "proof" &&
          activeDetail &&
          (ProofView ? (
            <ProofView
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
          ) : (
            <div class="notice-box">Loading proof form...</div>
          ))}

        {view === "review" &&
          (ReviewView ? (
            <ReviewView lang={lang} flags={flags} onRefresh={refreshAll} />
          ) : (
            <div class="notice-box">Loading review queue...</div>
          ))}
      </main>
    </div>
  );
}
