export function InkStampFilterDefs() {
  return (
    <svg width="0" height="0" class="pointer-events-none absolute" aria-hidden="true">
      <defs>
        <filter id="ink-stamp-grain" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="noise" seed="7" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.2" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}

export function SerratedEdge({ fill = "#FFFFFF" }: { fill?: string }) {
  const pts: string[] = ["0,0"];
  const teeth = 28;
  for (let i = 1; i <= teeth; i++) {
    const x = (i / teeth) * 100;
    const y = i % 2 === 1 ? 10 : 0;
    pts.push(`${x.toFixed(2)},${y}`);
  }
  pts.push("100,0");
  return (
    <svg class="serrated-edge" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={pts.join(" ")} fill={fill} />
    </svg>
  );
}

export function BillsNavIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </svg>
  );
}

export function PlusBillNavIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}

export function ShieldQueueNavIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 3l7 3v5.5c0 4.5-3 8.2-7 9.5-4-1.3-7-5-7-9.5V6l7-3Z" />
      <path d="M12 8.5v4M12 15.5h.01" />
    </svg>
  );
}

export function ResetIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

export function MapPinIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 21s-6.5-5.3-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.7 12 21 12 21Z" />
      <circle cx="12" cy="10.5" r="2.2" />
    </svg>
  );
}

export function DownloadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4 20h16" />
    </svg>
  );
}

export function CheckCircleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 12.2l2.3 2.3 4.7-5" />
    </svg>
  );
}

export function ArrowRightIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function CameraIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 8h3l2-2.5h6L17 8h3a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18V9.5A1.5 1.5 0 0 1 4 8Z" />
      <circle cx="12" cy="13.5" r="3.25" />
    </svg>
  );
}

export function ArrowLeftIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

export function ShareIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="18" cy="5" r="2.75" />
      <circle cx="6" cy="12" r="2.75" />
      <circle cx="18" cy="19" r="2.75" />
      <path d="M8.5 10.7l7-4M8.5 13.3l7 4" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      class={`transition-transform duration-150 ${open ? "rotate-180" : ""}`}
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function ShieldCheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 3l7 3v5.5c0 4.5-3 8.2-7 9.5-4-1.3-7-5-7-9.5V6l7-3Z" />
      <path d="M9 12.2l2 2 4-4.2" />
    </svg>
  );
}

export function CompassIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <polygon points="15.5,8.5 13.4,13.4 8.5,15.5 10.6,10.6" />
    </svg>
  );
}

export function ReceiptDocIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </svg>
  );
}

export function DuitNowQrIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.2" />
      <rect x="14" y="3" width="7" height="7" rx="1.2" />
      <rect x="3" y="14" width="7" height="7" rx="1.2" />
      <path d="M14 14h3v3h-3zM18 18h3v3h-3zM18 14h3M14 21h2" />
    </svg>
  );
}

export function FpxBankIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 10l9-6 9 6H3Z" />
      <path d="M6 10v8M10 10v8M14 10v8M18 10v8M3 19h18" />
    </svg>
  );
}

export function CameraFrameIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
      <circle cx="12" cy="12" r="3.2" />
      <path d="M9.5 8.2h5" />
    </svg>
  );
}

export function BillCategoryIcon({ label, covered }: { label: string; covered?: boolean }) {
  const s = label.toLowerCase();
  let body;
  if (/deworm|cacing|tablet|pill|med/.test(s)) {
    body = (
      <>
        <rect x="4" y="8" width="16" height="8" rx="4" transform="rotate(-35 12 12)" />
        <path d="M9.5 9.5l5 5" />
      </>
    );
  } else if (/vaccin|vaksin|fvrcp|dhpp|rabies|shot/.test(s)) {
    body = (
      <>
        <path d="M18 3l3 3M15.5 5.5l3 3M6 18l-3 3M7 13l4 4 6.5-6.5-4-4L7 13Z" />
        <path d="M9.5 10.5l2 2" />
      </>
    );
  } else if (/neuter|spay|mandul|surgery|steril/.test(s)) {
    body = (
      <>
        <path d="M6 4v5a4 4 0 0 0 8 0V4" />
        <path d="M10 13v2a4 4 0 0 0 8 0v-2" />
        <circle cx="18" cy="11" r="2" />
      </>
    );
  } else if (/wound|luka|dress|bandag|stitch|clean/.test(s)) {
    body = (
      <>
        <rect x="3.5" y="8" width="17" height="8" rx="2.5" transform="rotate(-25 12 12)" />
        <path d="M10.5 11.5h.01M13.5 10.2h.01M11.2 13.8h.01M14.2 12.5h.01" />
      </>
    );
  } else if (/board|kennel|ward|stay|cage/.test(s)) {
    body = (
      <>
        <path d="M3 10.5L12 4l9 6.5" />
        <path d="M5.5 9.5V20h13V9.5M10 20v-5h4v5" />
      </>
    );
  } else {
    body = (
      <>
        <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
        <path d="M9.5 8.5h5M9.5 12h5" />
      </>
    );
  }
  return (
    <span
      class={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg shadow-xs ${
        covered
          ? "bg-teal-tint text-teal ring-1 ring-teal/20"
          : "bg-cobalt-tint text-cobalt ring-1 ring-cobalt/15"
      }`}
      aria-hidden="true"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        {body}
      </svg>
    </span>
  );
}

export function HeaderClinicBadge() {
  return (
    <svg class="hidden shrink-0 sm:block" width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
      <rect width="42" height="42" rx="12" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1" />
      <path d="M13 10h16v21l-2.7-1.8L23.7 31 21 29.2 18.3 31l-2.6-1.8L13 31V10Z" fill="#FFFFFF" stroke="#0F352E" stroke-width="1.6" stroke-linejoin="round" />
      <path d="M18 17.5h6M21 14.5v6M17 24h8" stroke="#0D7A6D" stroke-width="1.8" stroke-linecap="round" />
    </svg>
  );
}

export function EmptyReviewIllustration() {
  return (
    <svg width="60" height="60" viewBox="0 0 56 56" fill="none" aria-hidden="true">
      <rect x="11" y="9" width="34" height="40" rx="7" fill="#ECFDF5" stroke="#0F352E" stroke-width="1.75" />
      <rect x="20" y="6" width="16" height="7" rx="2.5" fill="#FFFFFF" stroke="#0F352E" stroke-width="1.75" />
      <path d="M19 23h18M19 30h12" stroke="#526660" stroke-width="1.75" stroke-linecap="round" />
      <circle cx="37" cy="39" r="9" fill="#0D7A6D" stroke="#FFFFFF" stroke-width="2" />
      <path d="M33.5 39.2l2.3 2.3 4.8-5" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}
