import { useState } from "preact/hooks";
import { type Lang, t } from "../i18n.ts";

interface Props {
  lang: Lang;
  leftUrl: string | null;
  rightUrl: string | null;
  leftLabel: string;
  rightLabel: string;
}

export function PhotoCompare({ lang, leftUrl, rightUrl, leftLabel, rightLabel }: Props) {
  const [mode, setMode] = useState<"side" | "slider">("side");
  const [splitPct, setSplitPct] = useState(50);

  return (
    <div class="photo-compare">
      <div class="compare-toggle" role="group" aria-label="Comparison view">
        <button
          type="button"
          class="compare-tab"
          aria-pressed={mode === "side"}
          onClick={() => setMode("side")}
        >
          {t(lang, "compareSideBtn")}
        </button>
        <button
          type="button"
          class="compare-tab"
          aria-pressed={mode === "slider"}
          onClick={() => setMode("slider")}
        >
          {t(lang, "compareSliderBtn")}
        </button>
      </div>

      {mode === "side" ? (
        <div class="compare-grid">
          <div class="compare-print">
            {leftUrl && <img src={leftUrl} alt={leftLabel} />}
            <div class="compare-caption">{leftLabel}</div>
          </div>
          <div class="compare-print">
            {rightUrl && <img src={rightUrl} alt={rightLabel} />}
            <div class="compare-caption">{rightLabel}</div>
          </div>
        </div>
      ) : (
        <div class="slider-compare-wrap">
          <div class="slider-stage">
            {rightUrl && <img src={rightUrl} alt={rightLabel} class="slider-img-base" />}
            {leftUrl && (
              <img
                src={leftUrl}
                alt={leftLabel}
                class="slider-img-top"
                style={`clip-path: inset(0 ${100 - splitPct}% 0 0);`}
              />
            )}
            <div class="slider-divider" style={`left: ${splitPct}%`} aria-hidden="true">
              <span class="slider-handle">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" />
                </svg>
              </span>
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={splitPct}
            aria-label={`${leftLabel} vs ${rightLabel}`}
            class="slider-range"
            onInput={(e) => setSplitPct(Number((e.currentTarget as HTMLInputElement).value))}
          />
          <div class="row-between" style="font-size:0.78rem; font-weight:600;">
            <span>{leftLabel}</span>
            <span>{rightLabel}</span>
          </div>
        </div>
      )}
    </div>
  );
}
