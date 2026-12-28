import { COPY } from "../vinisport/copy";

function formatTeamLabel(players = []) {
  return players
    .map((player) => COPY.playerWithRating(player.name, player.playerId ?? player.rating))
    .join(" & ");
}

export default function EventTeamLeaderboard({ teamLeaderboard }) {
  const entries = teamLeaderboard?.entries || [];
  const winners = teamLeaderboard?.winners || [];
  if (!entries.length) return null;

  const eventCompleted = Boolean(teamLeaderboard?.eventCompleted);
  const winnerNote = eventCompleted && winners.length
    ? (winners.length === 1
      ? COPY.eventWinnerNote(formatTeamLabel(winners[0].players))
      : COPY.eventWinnersTieNote(winners.map((team) => formatTeamLabel(team.players)).join("; ")))
    : null;

  return (
    <section className="vs-individual-results mb-6">
      <h2 className="vs-individual-heading">{COPY.teamLeaderboardTitle}</h2>

      {winnerNote && (
        <p className="vs-team-leaderboard-note">{winnerNote}</p>
      )}

      <div className="vs-individual-table-wrap">
        <table className="vs-individual-table">
          <thead>
            <tr>
              <th scope="col" className="vs-individual-players-col text-left">{COPY.standingsRank}</th>
              <th scope="col" className="vs-individual-players-col text-left">{COPY.teamLeaderboardTeam}</th>
              <th scope="col" className="vs-team-leaderboard-stat">W</th>
              <th scope="col" className="vs-team-leaderboard-stat">L</th>
              <th scope="col" className="vs-team-leaderboard-stat">PF</th>
              <th scope="col" className="vs-team-leaderboard-stat">PA</th>
              <th scope="col" className="vs-team-leaderboard-stat">Diff</th>
              {eventCompleted && (
                <th scope="col" className="vs-team-leaderboard-result text-left">{COPY.eventWinnerColumn}</th>
              )}
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.teamKey}>
                <td className="vs-individual-team-cell">{entry.rank}</td>
                <td className="vs-individual-team-cell">{formatTeamLabel(entry.players)}</td>
                <td className="vs-team-leaderboard-stat">{entry.wins}</td>
                <td className="vs-team-leaderboard-stat">{entry.losses}</td>
                <td className="vs-team-leaderboard-stat">{entry.pointsFor}</td>
                <td className="vs-team-leaderboard-stat">{entry.pointsAgainst}</td>
                <td className="vs-team-leaderboard-stat">{entry.pointDiff}</td>
                {eventCompleted && (
                  <td className="vs-team-leaderboard-result">
                    {entry.isWinner ? COPY.eventWinnerLabel : ""}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
