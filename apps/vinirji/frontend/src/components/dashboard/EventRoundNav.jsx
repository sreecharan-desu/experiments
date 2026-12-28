import { Link } from "react-router-dom";
import { COPY } from "../vinisport/copy";
import { buildLeaguesUrl } from "../../utils/leaguesRoutes";

export default function EventRoundNav({ eventId, currentRound, totalRounds, activeRound }) {
  if (!totalRounds) return null;

  const rounds = Array.from({ length: totalRounds }, (_, index) => index + 1);

  return (
    <div className="vs-round-nav mb-4">
      {rounds.map((round) => {
        const isCurrent = round === currentRound;
        const label = isCurrent ? COPY.currentRoundLabel(round) : COPY.roundLabel(round);

        return (
          <Link
            key={round}
            to={buildLeaguesUrl({ eventId, sub: "matches", round })}
            className={round === activeRound ? "vs-round-nav-active" : "vs-round-nav-link"}
          >
            {label}
          </Link>
        );
      })}
    </div>
  );
}
