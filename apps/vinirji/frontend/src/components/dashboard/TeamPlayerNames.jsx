import { COPY } from "../vinisport/copy";

export function resolveWinnerSide(homeScore, awayScore) {
  const home = Number(homeScore);
  const away = Number(awayScore);
  if (!Number.isFinite(home) || !Number.isFinite(away) || home === away) return null;
  return home > away ? "home" : "away";
}

export function WonBadge({ className = "" }) {
  return (
    <span className={`vs-won-badge${className ? ` ${className}` : ""}`}>
      {COPY.teamWonBadge}
    </span>
  );
}

function PlayerLine({ player }) {
  const rating = player.playerId ?? player.rating;
  return (
    <span className="vs-team-player">
      <span className="vs-team-player-name">{player.name}</span>
      {rating != null && <span className="vs-team-player-rating">{rating}</span>}
    </span>
  );
}

export function TeamScoreLine({ side, label, score, won = false }) {
  return (
    <div className={`vs-score-line${won ? " is-winner" : ""}`}>
      <span className="vs-score-line-side">{side}</span>
      <span className="vs-score-line-team">
        <span className="vs-score-line-names">{label}</span>
        {won && <WonBadge />}
      </span>
      <span className="vs-score-line-val">{score ?? "—"}</span>
    </div>
  );
}

export default function TeamPlayerNames({
  players = [],
  sideLabel = null,
  won = false,
  layout = "inline",
}) {
  const isStacked = layout === "stacked";

  if (!players.length) {
    return (
      <div className={`vs-team-players layout-${layout}`}>
        {sideLabel && <span className="vs-team-side-label">{sideLabel}</span>}
        <div className="vs-team-players-body">
          <span className="vs-team-empty">TBD</span>
          {won && <WonBadge />}
        </div>
      </div>
    );
  }

  return (
    <div className={`vs-team-players layout-${layout}${won ? " is-winner" : ""}`}>
      {sideLabel && <span className="vs-team-side-label">{sideLabel}</span>}
      <div className="vs-team-players-body">
        <div className={`vs-team-players-list${isStacked ? " is-stacked" : ""}`}>
          {players.map((player, index) => (
            <span key={String(player.userId || player.name || index)} className="vs-team-player-entry">
              <PlayerLine player={player} />
            </span>
          ))}
        </div>
        {won && <WonBadge />}
      </div>
    </div>
  );
}
