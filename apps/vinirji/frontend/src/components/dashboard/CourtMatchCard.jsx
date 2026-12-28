import { COPY } from "../vinisport/copy";
import MatchScoreGrid from "./MatchScoreGrid";

/**
 * UBR-style section: one header per group/court, flat list of game score rows.
 */
export default function CourtMatchCard({
  courts = [],
  canEnterScores,
  canProposeScores,
  isAdmin,
  onSubmitScore,
  onConfirmScore,
  onRejectScore,
  onDismissScore,
}) {
  if (!courts.length) return null;

  const first = courts[0];
  const groupName = first.match?.groupName;
  const title = groupName
    ? COPY.groupMatchupsTitle(groupName, first.courtNumber)
    : COPY.courtMatchupsTitle(first.courtNumber);

  return (
    <div className="vs-court-card mb-4">
      <div className="vs-court-card-header vs-matchups-header">
        {title}
      </div>
      <div className="vs-matchups-list">
        {courts.map((court) => {
          const match = court.match;
          const gameNumber = (match.slotOrder != null ? match.slotOrder : 0) + 1;
          const matchKey = match.matchKey;
          return (
            <MatchScoreGrid
              key={`${court.courtNumber}-${matchKey}`}
              match={match}
              canEnterScores={canEnterScores}
              canProposeScores={canProposeScores}
              isAdmin={isAdmin}
              gameLabel={COPY.gameLabel(gameNumber)}
              onSubmit={(scores) => onSubmitScore(matchKey, scores)}
              onConfirm={() => onConfirmScore(matchKey)}
              onReject={() => onRejectScore(matchKey)}
              onDismiss={() => onDismissScore(matchKey)}
            />
          );
        })}
      </div>
    </div>
  );
}
