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
  ArrowRightIcon,
  BillsNavIcon,
  ChevronIcon,
  CompassIcon,
  HeaderClinicBadge,
  InkStampFilterDefs,
  MapPinIcon,
  PlusBillNavIcon,
  ResetIcon,
  SerratedEdge,
  ShieldQueueNavIcon,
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

function statusPillClasses(status: string): string {
  if (status === "proof_submitted") {
    return "border border-teal/30 bg-teal-tint text-teal-ink";
  }
  if (status === "flagged" || status === "disputed") {
    return "border border-amber-accent/35 bg-amber-bg text-amber-ink";
  }
  return "border border-cobalt/20 bg-cobalt-tint text-cobalt";
}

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
  const isAppealsTab = view === "list" || view === "detail" || view === "proof";

  return (
    <div class="flex min-h-screen flex-col bg-canvas text-ink">
      <InkStampFilterDefs />

      <div
        class="truncate bg-forest-dark px-3 py-1.5 text-center text-xs font-medium text-[#DFECE8]"
        role="note"
      >
        {t(lang, "disclaimerStrip")}
      </div>

      {offline && (
        <div
          class="border-b border-amber-accent/40 bg-amber-bg px-3 py-2 text-center text-sm font-bold text-amber-ink"
          role="status"
        >
          {t(lang, "offlineStrip")}
        </div>
      )}

      <header class="sticky top-0 z-30 bg-forest shadow-md shadow-forest/20">
        <div class="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3.5 py-2">
          <button
            type="button"
            class="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 bg-transparent p-0 font-display text-xl font-bold text-white"
            onClick={() => {
              setView("list");
              window.location.hash = "";
              void refreshAll();
            }}
          >
            <span
              class="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white font-mono text-xs font-semibold text-cobalt shadow-sm ring-1 ring-white/40"
              aria-hidden="true"
            >
              VS
            </span>
            <span>VetSlip</span>
          </button>

          <div
            class="inline-flex rounded-xl border border-white/25 bg-white/10 p-0.5 shadow-inner"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              class={`min-h-[38px] min-w-[44px] cursor-pointer rounded-[9px] text-xs font-bold transition ${
                lang === "en" ? "bg-white text-forest shadow-sm" : "text-white/85 hover:text-white"
              }`}
              aria-pressed={lang === "en"}
              onClick={() => setLang("en")}
            >
              EN
            </button>
            <button
              type="button"
              class={`min-h-[38px] min-w-[44px] cursor-pointer rounded-[9px] text-xs font-bold transition ${
                lang === "ms" ? "bg-white text-forest shadow-sm" : "text-white/85 hover:text-white"
              }`}
              aria-pressed={lang === "ms"}
              onClick={() => setLang("ms")}
            >
              BM
            </button>
          </div>
        </div>

        <nav
          class="mx-auto grid max-w-5xl grid-cols-3 gap-1.5 px-3.5 pb-2.5"
          aria-label="Main navigation"
        >
          <button
            type="button"
            class={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border px-1.5 text-xs font-semibold transition sm:gap-1.5 sm:px-3 sm:text-sm ${
              isAppealsTab
                ? "border-white bg-white text-forest shadow-sm"
                : "border-white/20 bg-white/8 text-white hover:bg-white/15"
            }`}
            aria-current={isAppealsTab ? "page" : undefined}
            onClick={() => {
              setView("list");
              window.location.hash = "";
              void refreshAll();
            }}
          >
            <BillsNavIcon />
            <span class="truncate">{t(lang, "navAppeals")}</span>
          </button>

          <button
            type="button"
            class={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border px-1.5 text-xs font-semibold transition sm:gap-1.5 sm:px-3 sm:text-sm ${
              view === "create"
                ? "border-white bg-white text-forest shadow-sm"
                : "border-white/20 bg-white/8 text-white hover:bg-white/15"
            }`}
            aria-current={view === "create" ? "page" : undefined}
            onClick={() => {
              setTourSample(null);
              setView("create");
            }}
          >
            <PlusBillNavIcon />
            <span class="truncate">{t(lang, "navNewAppeal")}</span>
          </button>

          <button
            type="button"
            class={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border px-1.5 text-xs font-semibold transition sm:gap-1.5 sm:px-3 sm:text-sm ${
              view === "review"
                ? "border-white bg-white text-forest shadow-sm"
                : "border-white/20 bg-white/8 text-white hover:bg-white/15"
            }`}
            aria-current={view === "review" ? "page" : undefined}
            onClick={() => {
              setView("review");
              void refreshAll();
            }}
          >
            <ShieldQueueNavIcon />
            <span class="truncate">
              {t(lang, "navReview")}
              {openFlagCount > 0 ? ` (${openFlagCount})` : ""}
            </span>
          </button>
        </nav>
      </header>

      <main class="mx-auto w-full max-w-5xl flex-1 px-3.5 pt-3.5 pb-12">
        <aside
          class="mb-4 overflow-hidden rounded-2xl border border-line bg-white shadow-sm"
          aria-label={t(lang, "tourBarLabel", { n: tourStep })}
        >
          <div class="flex min-h-[48px] items-center justify-between gap-2 px-3 py-1">
            <button
              type="button"
              class="inline-flex min-h-[44px] flex-1 cursor-pointer items-center gap-2.5 bg-transparent text-left text-sm font-semibold text-ink"
              aria-expanded={tourOpen}
              onClick={() => setTourOpen((v) => !v)}
            >
              <span class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-cobalt-tint text-cobalt">
                <CompassIcon />
              </span>
              <span class="truncate">{t(lang, "tourBarLabel", { n: tourStep })}</span>
              <ChevronIcon open={tourOpen} />
            </button>

            <button
              type="button"
              class="inline-flex min-h-[36px] min-w-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 text-xs font-semibold text-muted transition hover:border-line-strong hover:text-ink"
              onClick={handleResetDemo}
            >
              <ResetIcon />
              <span>{t(lang, "tourReset")}</span>
            </button>
          </div>

          {tourOpen && (
            <div class="border-t border-line bg-[#FAFBF9] p-3">
              <div class="mb-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {([1, 2, 3, 4] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    class={`min-h-[44px] cursor-pointer rounded-xl border px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                      tourStep === s
                        ? "border-cobalt bg-cobalt text-white shadow-sm"
                        : "border-line bg-white text-ink hover:border-cobalt/40"
                    }`}
                    onClick={() => runTourAction(s)}
                  >
                    {t(lang, `tourStep${s}Title`)}
                  </button>
                ))}
              </div>
              <p class="mb-2.5 text-sm text-ink">{t(lang, `tourStep${tourStep}Desc`)}</p>
              <button
                type="button"
                class="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-cobalt px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-cobalt/20 transition hover:bg-cobalt-dark active:scale-[0.99]"
                onClick={() => runTourAction(tourStep)}
              >
                <span>{t(lang, `tourStep${tourStep}Btn`)}</span>
                <ArrowRightIcon />
              </button>
              <p class="mt-2 text-xs text-muted">{t(lang, "tourFreshNote")}</p>
            </div>
          )}
        </aside>

        {errorMsg && (
          <div
            class="mb-3 rounded-xl border border-amber-accent/35 border-l-4 border-l-amber-accent bg-amber-bg px-3.5 py-3 text-sm text-amber-ink shadow-xs"
            role="alert"
          >
            {errorMsg}
          </div>
        )}

        {view === "list" && (
          <section>
            <div class="mb-3.5 flex items-center justify-between gap-3">
              <div>
                <h1 class="text-2xl leading-tight">{t(lang, "appealsHeading")}</h1>
                <p class="mt-0.5 text-sm text-muted">{t(lang, "appealsLead")}</p>
              </div>
              <HeaderClinicBadge />
            </div>

            {loading ? (
              <div class="rounded-2xl border border-line bg-white p-4 text-sm text-muted shadow-xs">
                Loading bills...
              </div>
            ) : appeals.length === 0 ? (
              <div class="rounded-2xl border border-line bg-white p-4 text-sm text-muted shadow-xs">
                {t(lang, "emptyAppeals")}
              </div>
            ) : (
              <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
                {appeals.map((a) => {
                  const remaining = Math.max(0, a.total_sen - a.covered_sen);
                  const pctCovered =
                    a.total_sen > 0 ? Math.min(100, Math.round((a.covered_sen / a.total_sen) * 100)) : 0;
                  return (
                    <article
                      class="slip-shadow transition-transform duration-150 md:hover:-translate-y-0.5"
                      key={a.id}
                    >
                      <div class="rounded-t-2xl border border-b-0 border-line border-t-4 border-t-cobalt bg-white">
                        {a.pet_thumbnail_url && (
                          <div class="px-3 pt-3">
                            <img
                              src={a.pet_thumbnail_url}
                              alt={`${a.pet_name} rescue photo`}
                              class="block h-44 w-full rounded-xl border border-line object-cover"
                              loading="lazy"
                            />
                          </div>
                        )}
                        <div class="p-4">
                          <div class="flex items-center justify-between gap-2">
                            <span class="font-mono text-xs text-muted">#{a.id}</span>
                            <span
                              class={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${statusPillClasses(a.status)}`}
                            >
                              {t(lang, statusLabelKey(a.status))}
                            </span>
                          </div>

                          <div class="mt-1.5 flex items-baseline justify-between gap-2">
                            <h2 class="text-2xl leading-snug">{a.pet_name}</h2>
                            <span class="font-mono text-base font-semibold whitespace-nowrap text-ink tabular-nums">
                              {t(lang, "remainingShort", {
                                amount: formatRM(remaining, { showZeroDecimals: false }),
                              })}
                            </span>
                          </div>

                          <p class="mt-1 mb-2.5 flex items-center gap-1 text-xs text-muted">
                            <MapPinIcon />
                            <span>
                              {a.location_label} · {t(lang, "openLinesCount", { n: a.open_line_count })}
                            </span>
                          </p>

                          <div class="my-2.5 flex w-full gap-1" aria-hidden="true">
                            {pctCovered > 0 && (
                              <div
                                class="h-3 min-w-[24px] rounded-full border border-cobalt bg-cobalt"
                                style={`flex:${Math.max(1, pctCovered)};`}
                              />
                            )}
                            {100 - pctCovered > 0 && (
                              <div
                                class="h-3 min-w-[24px] rounded-full border border-cobalt/30 bg-cobalt-tint"
                                style={`flex:${Math.max(1, 100 - pctCovered)};`}
                              />
                            )}
                          </div>

                          <div class="mb-3 flex items-center gap-2 text-xs">
                            <span class="font-semibold text-ink">{t(lang, "coveredShort")}</span>
                            <span class="leader-dots" aria-hidden="true" />
                            <span class="font-mono font-semibold whitespace-nowrap text-ink tabular-nums">
                              {formatRM(a.covered_sen, { showZeroDecimals: false })} /{" "}
                              {formatRM(a.total_sen, { showZeroDecimals: false })}
                            </span>
                          </div>

                          <button
                            type="button"
                            class="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-cobalt px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-cobalt/20 transition hover:bg-cobalt-dark active:scale-[0.99]"
                            onClick={() => openAppeal(a.id)}
                          >
                            <span>{t(lang, "viewBillBtn", { name: a.pet_name })}</span>
                            <ArrowRightIcon />
                          </button>
                        </div>
                      </div>
                      <SerratedEdge fill="#FFFFFF" />
                    </article>
                  );
                })}
              </div>
            )}

            <p class="mt-5 text-xs text-muted">{t(lang, "indexNoteDisclaimer")}</p>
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
            <div class="rounded-2xl border border-line bg-white p-4 text-sm text-muted shadow-xs">
              Loading form...
            </div>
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
            <div class="rounded-2xl border border-line bg-white p-4 text-sm text-muted shadow-xs">
              Loading proof form...
            </div>
          ))}

        {view === "review" &&
          (ReviewView ? (
            <ReviewView lang={lang} flags={flags} onRefresh={refreshAll} />
          ) : (
            <div class="rounded-2xl border border-line bg-white p-4 text-sm text-muted shadow-xs">
              Loading review queue...
            </div>
          ))}
      </main>
    </div>
  );
}
