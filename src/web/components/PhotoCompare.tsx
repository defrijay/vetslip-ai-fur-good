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
    <div>
      <div
        class="mb-2.5 inline-grid grid-cols-2 overflow-hidden rounded-xl border border-line-strong bg-white shadow-xs"
        role="group"
        aria-label="Comparison view"
      >
        <button
          type="button"
          class={`min-h-[44px] cursor-pointer px-3.5 text-xs font-bold transition ${
            mode === "side" ? "bg-forest text-white" : "bg-transparent text-ink hover:bg-canvas"
          }`}
          aria-pressed={mode === "side"}
          onClick={() => setMode("side")}
        >
          {t(lang, "compareSideBtn")}
        </button>
        <button
          type="button"
          class={`min-h-[44px] cursor-pointer px-3.5 text-xs font-bold transition ${
            mode === "slider" ? "bg-forest text-white" : "bg-transparent text-ink hover:bg-canvas"
          }`}
          aria-pressed={mode === "slider"}
          onClick={() => setMode("slider")}
        >
          {t(lang, "compareSliderBtn")}
        </button>
      </div>

      {mode === "side" ? (
        <div class="grid grid-cols-2 gap-2.5">
          <div class="rounded-xl border border-line bg-white p-1.5 shadow-xs">
            {leftUrl && <img src={leftUrl} alt={leftLabel} class="block aspect-square w-full rounded-lg object-cover" />}
            <div class="mt-1.5 text-xs font-semibold text-ink">{leftLabel}</div>
          </div>
          <div class="rounded-xl border border-line bg-white p-1.5 shadow-xs">
            {rightUrl && (
              <img src={rightUrl} alt={rightLabel} class="block aspect-square w-full rounded-lg object-cover" />
            )}
            <div class="mt-1.5 text-xs font-semibold text-ink">{rightLabel}</div>
          </div>
        </div>
      ) : (
        <div>
          <div class="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-line bg-white shadow-sm">
            {rightUrl && (
              <img src={rightUrl} alt={rightLabel} class="absolute inset-0 block h-full w-full object-cover" />
            )}
            {leftUrl && (
              <img
                src={leftUrl}
                alt={leftLabel}
                class="absolute inset-0 block h-full w-full object-cover"
                style={`clip-path: inset(0 ${100 - splitPct}% 0 0);`}
              />
            )}
            <div
              class="pointer-events-none absolute top-0 bottom-0 w-0.5 -translate-x-px bg-white shadow-sm"
              style={`left: ${splitPct}%`}
              aria-hidden="true"
            >
              <span class="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-cobalt bg-white text-cobalt shadow-md">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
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
            class="mt-1 min-h-[44px] w-full accent-cobalt"
            onInput={(e) => setSplitPct(Number((e.currentTarget as HTMLInputElement).value))}
          />
          <div class="flex items-center justify-between text-xs font-semibold">
            <span>{leftLabel}</span>
            <span>{rightLabel}</span>
          </div>
        </div>
      )}
    </div>
  );
}
