export function getPlayerDisplayName({ name, firstName, lastName } = {}) {
  const full = String(name || "").trim();
  if (full) return full;
  return [firstName, lastName].filter(Boolean).join(" ").trim() || "Player";
}

export function getPlayerInitials(displayName) {
  const parts = String(displayName || "").split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return String(displayName || "P").slice(0, 2).toUpperCase();
}

export function PlayerAvatar({
  name,
  firstName,
  lastName,
  size = "md",
  className = "",
}) {
  const displayName = getPlayerDisplayName({ name, firstName, lastName });
  const initials = getPlayerInitials(displayName);
  const avatarClass = size === "sm" ? "vs-player-avatar is-sm" : "vs-player-avatar";

  return (
    <span className={`${avatarClass} ${className}`.trim()} aria-hidden="true">
      {initials}
    </span>
  );
}

export default function PlayerIdentity({
  name,
  firstName,
  lastName,
  rating = null,
  showRating = false,
  confirmed = false,
  confirmedLabel = "",
  size = "md",
  className = "",
}) {
  const displayName = getPlayerDisplayName({ name, firstName, lastName });
  const initials = getPlayerInitials(displayName);
  const avatarClass = size === "sm" ? "vs-player-avatar is-sm" : "vs-player-avatar";

  return (
    <div className={`vs-player-identity ${className}`.trim()}>
      <PlayerAvatar
        name={name}
        firstName={firstName}
        lastName={lastName}
        size={size}
      />
      <span className="vs-player-identity-text">
        <span className="vs-player-name vs-link">{displayName}</span>
        {showRating && rating != null && (
          <span className="vs-player-meta">({rating})</span>
        )}
        {confirmed && confirmedLabel && (
          <span className="vs-player-confirmed">{confirmedLabel}</span>
        )}
      </span>
    </div>
  );
}
