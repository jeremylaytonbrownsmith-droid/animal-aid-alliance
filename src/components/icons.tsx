// Small hand-rolled icon set (stroke-only, 24x24 viewBox) used by the
// sidebar nav and dashboard tiles. Kept in one place instead of pulling in
// an icon library dependency for a dozen simple shapes.

export type IconName =
  | "grid"
  | "plus"
  | "users"
  | "calendar"
  | "clipboard"
  | "pulse"
  | "box"
  | "card"
  | "chart"
  | "alert"
  | "file";

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const common = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (name) {
    case "grid":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "plus":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      );
    case "users":
      return (
        <svg {...common}>
          <circle cx="9" cy="8.2" r="3.2" />
          <path d="M3.3 19c0-3 2.6-5.2 5.7-5.2s5.7 2.2 5.7 5.2" />
          <circle cx="17.2" cy="9" r="2.4" />
          <path d="M15.3 13.3c2.2.5 3.8 2.3 3.8 4.9" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...common}>
          <rect x="3.5" y="5" width="17" height="15" rx="2" />
          <line x1="3.5" y1="9.5" x2="20.5" y2="9.5" />
          <line x1="7.5" y1="3" x2="7.5" y2="6.5" />
          <line x1="16.5" y1="3" x2="16.5" y2="6.5" />
        </svg>
      );
    case "clipboard":
      return (
        <svg {...common}>
          <rect x="5.5" y="4" width="13" height="17" rx="2" />
          <rect x="9" y="2.3" width="6" height="3" rx="1" />
          <path d="M9 13.2l2.1 2.1L15.3 11" />
        </svg>
      );
    case "pulse":
      return (
        <svg {...common}>
          <polyline points="3,12 7,12 9,6 13,18 15,12 21,12" />
        </svg>
      );
    case "box":
      return (
        <svg {...common}>
          <path d="M3.5 7.5L12 3.5l8.5 4v9L12 20.5 3.5 16.5z" />
          <path d="M3.5 7.5L12 11.5l8.5-4" />
          <line x1="12" y1="11.5" x2="12" y2="20.5" />
        </svg>
      );
    case "card":
      return (
        <svg {...common}>
          <rect x="2.5" y="5.5" width="19" height="13" rx="2" />
          <line x1="2.5" y1="9.5" x2="21.5" y2="9.5" />
          <line x1="6" y1="14.5" x2="10" y2="14.5" />
        </svg>
      );
    case "chart":
      return (
        <svg {...common}>
          <line x1="4" y1="20" x2="20" y2="20" />
          <rect x="6" y="12" width="3" height="8" />
          <rect x="11" y="7" width="3" height="13" />
          <rect x="16" y="10" width="3" height="10" />
        </svg>
      );
    case "alert":
      return (
        <svg {...common}>
          <path d="M12 3.5 21 19.5H3Z" />
          <line x1="12" y1="9.5" x2="12" y2="14" />
          <circle cx="12" cy="17" r="1" />
        </svg>
      );
    case "file":
      return (
        <svg {...common}>
          <path d="M6 3h8l4 4v14H6z" />
          <path d="M14 3v4h4" />
        </svg>
      );
  }
}
