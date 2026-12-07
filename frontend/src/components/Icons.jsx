// Inline SVG icons and illustrations. No photos, no licensed images.
// Decorative graphics use aria-hidden so screen readers skip them.

const paths = {
  stethoscope: (
    <>
      <path d="M6 3v6a5 5 0 0 0 10 0V3" />
      <path d="M11 14v2a5 5 0 0 0 10 0v-3" />
      <circle cx="21" cy="11" r="2" />
    </>
  ),
  child: (
    <>
      <circle cx="12" cy="6" r="3" />
      <path d="M7 21v-5l-2-3 4-3h6l4 3-2 3v5" />
    </>
  ),
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  mother: (
    <>
      <circle cx="10" cy="5" r="2.5" />
      <path d="M10 9c-3 0-4 3-4 6h3v6h4v-4a3 3 0 0 0 0-6c-1-1.3-1.7-2-3-2z" />
    </>
  ),
  skin: (
    <>
      <path d="M4 12c2-4 6-6 8-6s6 2 8 6c-2 4-6 6-8 6s-6-2-8-6z" />
      <circle cx="9" cy="11" r="0.8" />
      <circle cx="14" cy="13" r="0.8" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  phone: (
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
};

export function Icon({ name, size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}

export function LogoMark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="10" fill="#0f5e58" />
      <path d="M16 9h8v7h7v8h-7v7h-8v-7H9v-8h7z" fill="#ffffff" />
      <path
        d="M9 21h6l2-4 3 8 2-5h9"
        fill="none"
        stroke="#e0874f"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HeroIllustration() {
  return (
    <svg viewBox="0 0 480 400" role="img" aria-labelledby="hero-art-title">
      <title id="hero-art-title">Illustration of a calm, modern clinic</title>
      <rect x="20" y="40" width="440" height="330" rx="28" fill="#edf6f4" />
      <circle cx="390" cy="96" r="34" fill="#fdf1e9" />
      {/* Clinic building */}
      <rect
        x="110"
        y="140"
        width="220"
        height="200"
        rx="12"
        fill="#ffffff"
        stroke="#d5ebe7"
        strokeWidth="3"
      />
      <rect x="110" y="140" width="220" height="40" rx="12" fill="#0f5e58" />
      <rect x="205" y="98" width="30" height="60" rx="6" fill="#0f5e58" />
      <path d="M214 112h12v10h10v12h-10v10h-12v-10h-10v-12h10z" fill="#ffffff" />
      <g fill="#d5ebe7">
        <rect x="134" y="200" width="44" height="34" rx="6" />
        <rect x="198" y="200" width="44" height="34" rx="6" />
        <rect x="262" y="200" width="44" height="34" rx="6" />
        <rect x="134" y="252" width="44" height="34" rx="6" />
        <rect x="262" y="252" width="44" height="34" rx="6" />
      </g>
      <rect x="198" y="252" width="44" height="88" rx="6" fill="#157069" />
      {/* Heartbeat line */}
      <path
        d="M40 330h96l14-26 18 48 16-34 12 12h264"
        fill="none"
        stroke="#e0874f"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Plants */}
      <g fill="#157069">
        <ellipse cx="80" cy="300" rx="16" ry="30" />
        <ellipse cx="368" cy="296" rx="18" ry="34" />
      </g>
      {/* Calendar card */}
      <g transform="translate(330 150)">
        <rect width="104" height="92" rx="12" fill="#ffffff" stroke="#d5ebe7" strokeWidth="3" />
        <rect width="104" height="24" rx="12" fill="#e0874f" />
        <rect y="12" width="104" height="12" fill="#e0874f" />
        <g fill="#d5ebe7">
          <rect x="14" y="36" width="16" height="14" rx="3" />
          <rect x="44" y="36" width="16" height="14" rx="3" />
          <rect x="74" y="36" width="16" height="14" rx="3" />
          <rect x="14" y="62" width="16" height="14" rx="3" />
          <rect x="74" y="62" width="16" height="14" rx="3" />
        </g>
        <rect x="44" y="62" width="16" height="14" rx="3" fill="#0f5e58" />
      </g>
    </svg>
  );
}

export function EmptyIllustration() {
  return (
    <svg width="96" height="72" viewBox="0 0 96 72" aria-hidden="true" focusable="false">
      <rect x="8" y="10" width="80" height="54" rx="10" fill="#edf6f4" />
      <circle cx="40" cy="36" r="13" fill="none" stroke="#157069" strokeWidth="4" />
      <path d="M50 46l12 12" stroke="#157069" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
