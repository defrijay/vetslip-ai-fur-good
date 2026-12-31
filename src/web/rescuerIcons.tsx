/**
 * Icons and illustrations used exclusively by lazy-loaded Rescuer & Moderator views
 * (never downloaded on the Donor initial load).
 */

export function CameraIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 8h3l2-2.5h6L17 8h3a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18V9.5A1.5 1.5 0 0 1 4 8Z" />
      <circle cx="12" cy="13.5" r="3.25" />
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

export function CheckCircleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 12.2l2.3 2.3 4.7-5" />
    </svg>
  );
}

export function EmptyReviewIllustration() {
  return (
    <svg width="68" height="62" viewBox="0 0 68 62" fill="none" aria-hidden="true">
      <rect x="14" y="10" width="38" height="44" rx="8" fill="#ECFDF5" stroke="#134E4A" stroke-width="1.75" />
      <rect x="24" y="6" width="18" height="8" rx="3" fill="#FFFFFF" stroke="#134E4A" stroke-width="1.75" />
      <path
        d="M23 34c0-5 4.2-8.5 10-8.5 4.5 0 8.5 2.4 9.5 6.5.4 1.6-.6 3.5-2.5 3.5H25.5c-1.5 0-2.5-.6-2.5-1.5Z"
        fill="#FFF2EC"
        stroke="#134E4A"
        stroke-width="1.6"
        stroke-linejoin="round"
      />
      <path d="M26 27l-1.5-4 3.8 2M32 25.5l2.5-3.2 1.2 3.8" stroke="#134E4A" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M27.5 31.2c.6.6 1.4.6 2 0M32.5 31.2c.6.6 1.4.6 2 0" stroke="#C8461B" stroke-width="1.5" stroke-linecap="round" />
      <circle cx="48" cy="44" r="9.5" fill="#0D7A6D" stroke="#FFFFFF" stroke-width="2" />
      <path d="M44.5 44.2l2.3 2.3 4.8-5" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}
