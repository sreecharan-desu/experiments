/**
 * Lightweight inline SVG icons — stroke style, currentColor.
 * Keep the set small; add icons here instead of emoji.
 */
function IconBase({
  children,
  size = 18,
  className = "",
  title,
  strokeWidth = 1.75,
}) {
  return (
    <svg
      className={`vs-icon ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

export function IconMapPin(props) {
  return (
    <IconBase {...props}>
      <path d="M12 22s7-5.2 7-12a7 7 0 1 0-14 0c0 6.8 7 12 7 12z" />
      <circle cx="12" cy="10" r="2.5" />
    </IconBase>
  );
}

export function IconCalendar(props) {
  return (
    <IconBase {...props}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </IconBase>
  );
}

export function IconClock(props) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </IconBase>
  );
}

/** Simple racket / match mark (circle + crossed strokes). */
export function IconRacket(props) {
  return (
    <IconBase {...props}>
      <circle cx="10" cy="9" r="5.5" />
      <path d="M10 3.5v11M4.5 9h11" />
      <path d="M14.5 14.5 20 21" />
    </IconBase>
  );
}

export function IconCheck(props) {
  return (
    <IconBase {...props} strokeWidth={2.25}>
      <path d="M5 12.5 10 17.5 19 7" />
    </IconBase>
  );
}

export function IconBell(props) {
  return (
    <IconBase {...props}>
      <path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5H4.5S6 13 6 9" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </IconBase>
  );
}

export function IconUsers(props) {
  return (
    <IconBase {...props}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M20.5 19c0-2.2-1.5-3.8-3.5-4.3" />
    </IconBase>
  );
}

export function IconChart(props) {
  return (
    <IconBase {...props}>
      <path d="M4 19V5M4 19h16" />
      <path d="M8 15v-4M12 15V8M16 15v-6" />
    </IconBase>
  );
}

export function IconMail(props) {
  return (
    <IconBase {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </IconBase>
  );
}


export function IconGlobe(props) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </IconBase>
  );
}

export function IconPhone(props) {
  return (
    <IconBase {...props}>
      <path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 5 5l1.5-2 4 1.5v3A2 2 0 0 1 17.5 18.5 14.5 14.5 0 0 1 3.5 4.5a2 2 0 0 1 3-1z" />
    </IconBase>
  );
}

export function IconFile(props) {
  return (
    <IconBase {...props}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9z" />
      <path d="M14 3v6h6M9 13h6M9 17h6" />
    </IconBase>
  );
}

export function IconTrophy(props) {
  return (
    <IconBase {...props}>
      <path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4z" />
      <path d="M7 6H5a2 2 0 0 0 2 4M17 6h2a2 2 0 0 1-2 4" />
    </IconBase>
  );
}

export function IconAlert(props) {
  return (
    <IconBase {...props}>
      <path d="M12 9v4M12 17h.01" />
      <path d="M10.3 4.3 2.8 17.2A2 2 0 0 0 4.5 20h15a2 2 0 0 0 1.7-2.8L13.7 4.3a2 2 0 0 0-3.4 0z" />
    </IconBase>
  );
}

export function IconX(props) {
  return (
    <IconBase {...props} strokeWidth={2.25}>
      <path d="M6 6l12 12M18 6 6 18" />
    </IconBase>
  );
}

export function IconFlag(props) {
  return (
    <IconBase {...props}>
      <path d="M5 21V4m0 0h9l-1.5 3L14 10H5" />
    </IconBase>
  );
}

export function IconLock(props) {
  return (
    <IconBase {...props}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </IconBase>
  );
}

export function IconTicket(props) {
  return (
    <IconBase {...props}>
      <path d="M4 8a2 2 0 0 1 0-4h16a2 2 0 0 1 0 4v2a2 2 0 1 0 0 4v2a2 2 0 0 1 0 4H4a2 2 0 0 1 0-4v-2a2 2 0 1 0 0-4V8z" />
      <path d="M12 6v2M12 12v2M12 18v2" />
    </IconBase>
  );
}

export default {
  IconMapPin,
  IconCalendar,
  IconClock,
  IconRacket,
  IconCheck,
  IconBell,
  IconUsers,
  IconChart,
  IconMail,
  IconGlobe,
  IconPhone,
  IconFile,
  IconTrophy,
  IconAlert,
  IconX,
  IconFlag,
  IconLock,
  IconTicket,
};
