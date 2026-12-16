type Props = { kind: string; label: string };

/** Decorative photo stand-in. Rounded by the parent card; not a square crop. */
export function GearPhoto({ kind, label }: Props) {
  return (
    <svg viewBox="0 0 640 480" role="img" aria-label={label} preserveAspectRatio="xMidYMid slice">
      <rect width="640" height="480" fill="var(--bg-main)" />
      <path d="M0 340 L140 210 L250 300 L390 150 L640 330 L640 480 L0 480 Z" fill="var(--text-gray)" opacity="0.35" />
      <path d="M0 390 L180 280 L320 360 L470 240 L640 380 L640 480 L0 480 Z" fill="var(--text-dark)" opacity="0.55" />
      <circle cx="500" cy="110" r="36" fill="var(--text-muted)" />
      {kind === "tents" ? (
        <path d="M250 360 L320 220 L390 360 Z" fill="var(--bg-card)" />
      ) : null}
      {kind === "backpacks" ? (
        <rect x="292" y="200" width="70" height="140" rx="28" fill="var(--bg-card)" />
      ) : null}
      {kind === "sleeping" ? (
        <ellipse cx="320" cy="330" rx="120" ry="36" fill="var(--bg-card)" />
      ) : null}
      {kind === "footwear" ? (
        <path d="M250 330 h90 l40 28 h-150 z" fill="var(--bg-card)" />
      ) : null}
      {kind === "jackets" ? (
        <path d="M270 210 h100 l24 150 h-148 z" fill="var(--bg-card)" />
      ) : null}
      {kind === "poles" ? (
        <path d="M300 180 l8 180 M340 180 l-8 180" stroke="var(--bg-card)" strokeWidth="8" />
      ) : null}
    </svg>
  );
}
