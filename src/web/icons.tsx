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

export function VetSlipLogoMark() {
  return (
    <span
      class="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-white/40"
      aria-hidden="true"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <path
          d="M5.5 9.5L4.5 5l4.2 2.2A7.5 7.5 0 0 1 12 6.5c1.2 0 2.3.25 3.3.7L19.5 5l-1 4.5a6.5 6.5 0 0 1 .5 2.5c0 4-3.1 7-7 7s-7-3-7-7c0-.9.18-1.74.5-2.5Z"
          fill="#FFF2EC"
          stroke="#134E4A"
          stroke-width="1.75"
          stroke-linejoin="round"
        />
        <path
          d="M12 15.6s-3-1.9-3-3.7a1.7 1.7 0 0 1 3-1.05A1.7 1.7 0 0 1 15 11.9c0 1.8-3 3.7-3 3.7Z"
          fill="#C8461B"
        />
      </svg>
    </span>
  );
}

export function PetCareHeroArt() {
  return (
    <svg
      class="gentle-bob shrink-0"
      width="74"
      height="50"
      viewBox="0 0 88 58"
      fill="none"
      aria-hidden="true"
    >
      <rect x="2" y="4" width="84" height="50" rx="14" fill="#FFF2EC" stroke="#FBCFC0" stroke-width="1.2" />
      {/* Friendly minimalist cat (left) */}
      <path
        d="M21 26l-2-8 6 3.5a9 9 0 0 1 6 0L37 18l-2 8a9 9 0 0 1 1.5 5c0 5-4 8.5-8.5 8.5S19.5 36 19.5 31c0-1.9.5-3.6 1.5-5Z"
        fill="#FFFFFF"
        stroke="#134E4A"
        stroke-width="1.75"
        stroke-linejoin="round"
      />
      <circle cx="25" cy="30" r="1.3" fill="#134E4A" />
      <circle cx="31" cy="30" r="1.3" fill="#134E4A" />
      <path d="M26.8 33.2c.7.7 1.7.7 2.4 0" stroke="#C8461B" stroke-width="1.6" stroke-linecap="round" />
      {/* Friendly minimalist puppy (right) */}
      <path
        d="M49 25c-2.5 0-4.2 2.2-4.2 5.2v2.3c0 1.4 1.1 2.2 2.4 1.8l1.8-.6V35c0 3 2.7 5.5 6.5 5.5S62 38 62 35v-1.3l1.8.6c1.3.4 2.4-.4 2.4-1.8v-2.3c0-3-1.7-5.2-4.2-5.2-1.2-2.8-3.6-4.5-6.5-4.5s-5.3 1.7-6.5 4.5Z"
        fill="#FEF9E7"
        stroke="#134E4A"
        stroke-width="1.75"
        stroke-linejoin="round"
      />
      <circle cx="53" cy="29.5" r="1.3" fill="#134E4A" />
      <circle cx="58.5" cy="29.5" r="1.3" fill="#134E4A" />
      <ellipse cx="55.7" cy="33" rx="2" ry="1.3" fill="#C8461B" />
      {/* Small clinic care heart */}
      <path
        d="M74 20.5s-4-2.5-4-5a2.3 2.3 0 0 1 4-1.4 2.3 2.3 0 0 1 4 1.4c0 2.5-4 5-4 5Z"
        fill="#C8461B"
      />
    </svg>
  );
}

export function ThankYouPetBadge() {
  return (
    <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <circle cx="18" cy="18" r="17" fill="#FFFFFF" stroke="#FBCFC0" stroke-width="1.5" />
      <path
        d="M11.5 16l-1.5-5 4.4 2.3a6.5 6.5 0 0 1 7.2 0L26 11l-1.5 5a7 7 0 0 1 1 3.5c0 4.1-3.3 7-7.5 7s-7.5-2.9-7.5-7c0-1.3.35-2.5 1-3.5Z"
        fill="#FFF2EC"
        stroke="#134E4A"
        stroke-width="1.6"
        stroke-linejoin="round"
      />
      <path d="M14.5 18.5c.6-.7 1.4-.7 2 0M19.5 18.5c.6-.7 1.4-.7 2 0" stroke="#134E4A" stroke-width="1.6" stroke-linecap="round" />
      <path d="M16.5 22c.8.8 2.2.8 3 0" stroke="#C8461B" stroke-width="1.6" stroke-linecap="round" />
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

export function ArrowRightIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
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
          : "bg-coral-tint text-coral ring-1 ring-coral/20"
      }`}
      aria-hidden="true"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        {body}
      </svg>
    </span>
  );
}


