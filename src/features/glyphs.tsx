// Small line-art specimens echoing the 3D track geometry (crystal, rings, wave, cube, galaxy).
export function TrackGlyph({ kind }: { kind: string }) {
  const common = {
    viewBox: "0 0 48 48",
    fill: "none",
    "aria-hidden": true,
    className: `track-glyph glyph-${kind}`,
  } as const;
  switch (kind) {
    case "crystal":
      return (
        <svg {...common}>
          <path d="M24 4 34 16 24 44 14 16Z" />
          <path d="M14 16h20M24 4v40M19 16l5 28 5-28" />
          <path d="M36 22 42 28 37 40 32 28Z" opacity=".6" />
        </svg>
      );
    case "rings":
      return (
        <svg {...common}>
          <ellipse cx="24" cy="24" rx="18" ry="7" />
          <ellipse
            cx="24"
            cy="24"
            rx="18"
            ry="7"
            transform="rotate(60 24 24)"
          />
          <ellipse
            cx="24"
            cy="24"
            rx="18"
            ry="7"
            transform="rotate(120 24 24)"
          />
          <circle cx="24" cy="24" r="2.5" />
        </svg>
      );
    case "wave":
      return (
        <svg {...common}>
          <path d="M4 30c6-14 10-14 14 0s8 14 13 0 9-14 13 0" />
          <path d="M4 22c6-14 10-14 14 0s8 14 13 0 9-14 13 0" opacity=".5" />
          <path d="M4 38c6-14 10-14 14 0" opacity=".3" />
        </svg>
      );
    case "cube":
      return (
        <svg {...common}>
          <path d="M24 6 40 15v18L24 42 8 33V15Z" />
          <path d="M8 15l16 9 16-9M24 24v18" />
          <path d="M16 10.5 32 19.5" opacity=".4" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M24 24c0-8 8-10 12-6s2 14-8 16-18-6-16-16 14-16 22-10" />
          <path d="M24 24c0 6-6 8-9 5" opacity=".6" />
          <circle cx="24" cy="24" r="2" />
          <circle cx="40" cy="10" r="1" />
          <circle cx="9" cy="38" r="1" />
        </svg>
      );
  }
}

export const Icon = {
  mail: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  ),
  phone: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6.5 3h3l1.5 5-2 1.5a11 11 0 0 0 5.5 5.5L16 13l5 1.5v3A3.5 3.5 0 0 1 17.5 21C9.5 21 3 14.5 3 6.5A3.5 3.5 0 0 1 6.5 3Z" />
    </svg>
  ),
  pin: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  ),
  copy: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="8" y="8" width="12" height="12" rx="2.5" />
      <path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  ),
  arrow: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 17 17 7M9 7h8v8" />
    </svg>
  ),
};
