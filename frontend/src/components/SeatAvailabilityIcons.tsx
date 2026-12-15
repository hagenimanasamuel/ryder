interface SeatPersonIconProps {
  taken?: boolean;
  size?: number;
  openColor?: string;
  takenColor?: string;
}

/**
 * Material Symbols `accessibility_new` standing-person seat glyph (matching Coroute).
 */
export function SeatPersonIcon({
  taken = false,
  size = 22,
  openColor = '#D1D5DB',
  takenColor = '#0e0f12',
}: SeatPersonIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 -960 960 960"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill={taken ? takenColor : openColor}
        d="M480-720q-33 0-56.5-23.5T400-800q0-33 23.5-56.5T480-880q33 0 56.5 23.5T560-800q0 33-23.5 56.5T480-720ZM360-80v-520q-60-5-122-15t-118-25l20-80q78 21 166 30.5t174 9.5q86 0 174-9.5T820-720l20 80q-56 15-118 25t-122 15v520h-80v-240h-80v240h-80Z"
      />
    </svg>
  );
}

interface SeatAvailabilityIconsProps {
  available: number;
  total?: number;
  label: string;
  size?: number;
  openColor?: string;
  takenColor?: string;
}

export function SeatAvailabilityIcons({
  available,
  total,
  label,
  size = 22,
  openColor = '#D1D5DB',
  takenColor = '#0e0f12',
}: SeatAvailabilityIconsProps) {
  const open = Math.max(0, available);
  const capacity = total != null && total > 0 ? Math.max(total, open) : open;
  const taken = Math.max(0, capacity - open);

  if (open <= 0 && taken <= 0) return null;

  const icons: Array<'taken' | 'open'> = [
    ...Array.from({ length: taken }, () => 'taken' as const),
    ...Array.from({ length: open }, () => 'open' as const),
  ];

  return (
    <div className="inline-flex flex-wrap items-center gap-0.5" aria-label={label}>
      {icons.map((kind, idx) => (
        <SeatPersonIcon
          key={`${kind}-${idx}`}
          taken={kind === 'taken'}
          size={size}
          openColor={openColor}
          takenColor={takenColor}
        />
      ))}
    </div>
  );
}
