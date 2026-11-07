const PATHS: Record<string, string> = {
  back: "M15 6l-6 6 6 6",
  check: "M5 12l5 5L20 7",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  close: "M6 6l12 12M18 6L6 18",
  right: "M5 12h14M13 6l6 6-6 6",
  down: "M6 9l6 6 6-6",
  share: "M8.6 13.5l6.8 4M15.4 6.5l-6.8 4",
  fit: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  hand: "M9 11V5a2 2 0 0 1 4 0v6M13 10a2 2 0 0 1 4 0v3M17 12a2 2 0 0 1 4 0v3a7 7 0 0 1-7 7h-1a7 7 0 0 1-6-3.5L4 14a2 2 0 0 1 3.4-2L9 14",
  trophy: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3",
  download: "M12 3v12M7 10l5 5 5-5M4 21h16",
  info: "M12 8v.5M12 11v5",
  alert: "M12 7v6M12 16.5v.5",
  moon: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z",
  sun: "M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6L4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  undo: "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
};

interface IconProps {
  name: keyof typeof PATHS | string;
  size?: number;
  stroke?: number;
  className?: string;
}

export function Icon({ name, size = 18, stroke = 2.4, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={PATHS[name] ?? ""} />
      {name === "share" ? (
        <>
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
        </>
      ) : null}
      {name === "info" || name === "alert" ? <circle cx="12" cy="12" r="9" /> : null}
      {name === "sun" ? <circle cx="12" cy="12" r="4" /> : null}
    </svg>
  );
}

export function Grip() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="9" cy="6" r="1.6" />
      <circle cx="15" cy="6" r="1.6" />
      <circle cx="9" cy="12" r="1.6" />
      <circle cx="15" cy="12" r="1.6" />
      <circle cx="9" cy="18" r="1.6" />
      <circle cx="15" cy="18" r="1.6" />
    </svg>
  );
}

export type FormatKey = "single" | "double" | "roundrobin" | "groups" | "swiss";

/** Small format thumbnails used by the picker. */
export function FormatGlyph({ format }: { format: FormatKey }) {
  const common = {
    width: 60,
    height: 44,
    viewBox: "0 0 60 44",
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (format === "single")
    return (
      <svg {...common} strokeWidth="2.4">
        <path d="M3 5h14v9H3M17 9.5h12M3 30h14v9H3M17 34.5h12M29 9.5v25M29 22h14" />
        <circle cx="50" cy="22" r="5" />
      </svg>
    );
  if (format === "double")
    return (
      <svg {...common} strokeWidth="2.4">
        <path d="M3 3h12v8H3M15 7h10v9M3 21h12v-5H25M25 12h10v12h12" />
        <path d="M3 31h12v8H3M15 35h20V24" strokeDasharray="3 3" />
        <circle cx="52" cy="24" r="4" />
      </svg>
    );
  if (format === "roundrobin")
    return (
      <svg {...common} strokeWidth="1.8">
        <path d="M30 4L48 17 41 39H19L12 17Z M30 4L41 39M30 4L19 39M12 17H48M12 17L41 39M48 17L19 39" />
        {[
          [30, 4],
          [48, 17],
          [41, 39],
          [19, 39],
          [12, 17],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="3" fill="currentColor" />
        ))}
      </svg>
    );
  if (format === "groups")
    return (
      <svg {...common} strokeWidth="2.2">
        <rect x="3" y="3" width="20" height="16" rx="2" />
        <path d="M3 8.5h20M3 13.5h20" />
        <rect x="3" y="25" width="20" height="16" rx="2" />
        <path d="M3 30.5h20M3 35.5h20" />
        <path d="M27 11h10v22H27M37 22h10" />
        <circle cx="53" cy="22" r="4" />
      </svg>
    );
  return (
    <svg {...common} strokeWidth="2.2">
      {[
        [3, 4],
        [3, 15],
        [3, 26],
        [23, 6],
        [23, 18],
        [23, 30],
        [43, 10],
        [43, 22],
      ].map(([x, y]) => (
        <rect key={`${x}${y}`} x={x} y={y} width="14" height="7" rx="3.5" />
      ))}
      <rect x="3" y="37" width="14" height="3" rx="1.5" />
    </svg>
  );
}
