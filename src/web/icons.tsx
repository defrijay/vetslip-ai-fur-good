export function InkStampFilterDefs() {
  return (
    <svg width="0" height="0" style="position:absolute; pointer-events:none;" aria-hidden="true">
      <defs>
        <filter id="ink-stamp-grain" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="noise" seed="7" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}

export function SerratedEdge({ fill = "#FBFCF8" }: { fill?: string }) {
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

export function StaplePin() {
  return (
    <svg class="staple-pin" width="44" height="14" viewBox="0 0 44 14" aria-hidden="true">
      <rect x="4" y="4" width="36" height="5" rx="2.5" fill="#FBFCF8" stroke="#14201D" stroke-width="1.6" />
      <circle cx="8" cy="6.5" r="2" fill="#14201D" />
      <circle cx="36" cy="6.5" r="2" fill="#14201D" />
    </svg>
  );
}

export function CameraIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
      <path d="M4 7h4l2-2h4l2 2h4v12H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}

export function UploadIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
      <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
    </svg>
  );
}

export function ArrowLeftIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

export function ShareIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.6 10.6l6.8-4.2M8.6 13.4l6.8 4.2" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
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
      stroke-width="2"
      style={`transform: rotate(${open ? 180 : 0}deg); transition: transform 150ms ease;`}
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}
