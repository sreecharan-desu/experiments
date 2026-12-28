import { COPY } from "../vinisport/copy";

function StandingsTable({ title, standings = [] }) {
  if (!standings.length) return null;

  return (
    <div className="vs-standings-table mb-6">
      <h3 className="font-bold text-sm mb-3">{title}</h3>
      <div className="vs-table-scroll">
      <table className="vs-table text-sm">
        <thead>
          <tr>
            <th scope="col">{COPY.standingsRank}</th>
            <th scope="col">{COPY.standingsName}</th>
            <th scope="col">W</th>
            <th scope="col">L</th>
            <th scope="col">PF</th>
            <th scope="col">PA</th>
            <th scope="col">Diff</th>
            <th scope="col">{COPY.standingsRested}</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((entry) => (
            <tr key={entry.userId}>
              <td>{entry.rank}</td>
              <td>{COPY.playerWithRating(entry.name, entry.rating)}</td>
              <td>{entry.wins ?? 0}</td>
              <td>{entry.losses ?? 0}</td>
              <td>{entry.pointsFor ?? 0}</td>
              <td>{entry.pointsAgainst ?? 0}</td>
              <td>{entry.pointDiff ?? 0}</td>
              <td>{entry.restedCount ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}

export default function GroupStandingsTable({ standings = [], standingsByGroup = null }) {
  const groups = Array.isArray(standingsByGroup) && standingsByGroup.length
    ? standingsByGroup
    : [{ groupName: null, standings }];

  return (
    <div>
      {groups.map((group) => (
        <StandingsTable
          key={group.groupName || "overall"}
          title={group.groupName
            ? `Group ${group.groupName} — player standings`
            : "Player standings"}
          standings={group.standings || []}
        />
      ))}
    </div>
  );
}
