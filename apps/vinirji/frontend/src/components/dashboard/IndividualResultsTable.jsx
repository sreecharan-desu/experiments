import { COPY } from "../vinisport/copy";
import TeamPlayerNames from "./TeamPlayerNames";

function CheckIcon() {
  return (
    <svg className="vs-individual-check" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill="#16a34a" />
      <path d="M5 8l2 2 4-4" stroke="#fff" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function IndividualResultsTable({ individualResults }) {
  const teams = individualResults?.teams || [];
  const matches = individualResults?.matches || [];
  if (!teams.length) return null;

  const columns = matches.length
    ? matches
    : Array.from({ length: individualResults.matchCount || 0 }, (_, index) => ({
      matchNumber: index + 1,
      label: COPY.matchColumn(index + 1),
    }));

  return (
    <section className="vs-individual-results is-full-width mb-6">
      <h2 className="vs-individual-heading">{COPY.individualResultsTitle}</h2>
      <div className="vs-individual-table-wrap">
        <table className="vs-individual-table">
          <thead>
            <tr>
              <th scope="col" className="vs-individual-players-col">
                <span className="vs-individual-players-label-full">{COPY.playersAndScores}</span>
                <span className="vs-individual-players-label-short">Players</span>
              </th>
              {columns.map((match) => (
                <th key={match.matchNumber} scope="col" className="vs-individual-match-col">
                  <span className="vs-individual-match-label-full">
                    {match.label || COPY.matchColumn(match.matchNumber)}
                  </span>
                  <span className="vs-individual-match-label-short">{match.matchNumber}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {teams.map((team) => (
              <tr key={team.teamKey}>
                <td className="vs-individual-team-cell">
                  <div className="vs-individual-team-label">
                    <span className="vs-individual-rank">#{team.rowNumber}</span>
                    {team.hasCompleted && <CheckIcon />}
                    <TeamPlayerNames players={team.players} layout="stacked" />
                  </div>
                </td>
                {columns.map((match) => {
                  const cell = team.cells?.[match.matchNumber];
                  if (!cell) {
                    return <td key={match.matchNumber} className="vs-individual-score-cell is-empty" />;
                  }
                  return (
                    <td key={match.matchNumber} className="vs-individual-score-cell">
                      <span className={`vs-individual-score ${cell.completed ? "is-done" : ""} ${cell.pending ? "is-pending" : ""}`}>
                        {cell.text}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
