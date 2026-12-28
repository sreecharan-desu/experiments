import { COPY } from "../vinisport/copy";

export default function RestingPlayersPanel({ round, players = [] }) {
  if (!players.length) return null;

  return (
    <div className="vs-resting-panel mb-6">
      <h3 className="font-bold text-sm mb-3">{COPY.restingInRound(round)}</h3>
      <div className="flex flex-wrap gap-2">
        {players.map((player) => (
          <span key={player.userId} className="text-sm bg-gray-100 border border-gray-200 rounded px-2 py-1">
            {COPY.playerWithRating(player.name, player.rating)}
          </span>
        ))}
      </div>
    </div>
  );
}
