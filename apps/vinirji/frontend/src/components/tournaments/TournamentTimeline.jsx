import { formatTimelineDate } from "../../utils/tournamentEvents";
import { IconTicket, IconLock, IconFlag, IconCheck } from "../icons/Icons";

const ITEMS = [
  { key: "entryOpens", label: "Entry opens", Icon: IconTicket },
  { key: "closingDeadline", label: "Closing deadline", Icon: IconLock },
  { key: "withdrawalDeadline", label: "Withdrawal deadline", Icon: IconLock },
  { key: "startTournament", label: "Start tournament", Icon: IconFlag },
  { key: "endTournament", label: "End of tournament", Icon: IconCheck },
];

export default function TournamentTimeline({ timeline = {}, tournament = {} }) {
  const merged = {
    entryOpens: timeline.entryOpens || tournament.registrationStartDate,
    closingDeadline: timeline.closingDeadline || tournament.registrationEndDate,
    withdrawalDeadline: timeline.withdrawalDeadline || tournament.registrationEndDate,
    startTournament: timeline.startTournament || tournament.startDate,
    endTournament: timeline.endTournament || tournament.endDate,
    ...timeline,
  };

  const rows = ITEMS.map((item) => ({
    ...item,
    dateLabel: formatTimelineDate(merged[item.key]),
  })).filter((row) => row.dateLabel);

  if (!rows.length) return null;

  return (
    <div className="ts-timeline">
      {rows.map((row) => {
        const IconComp = row.Icon;
        return (
          <div key={row.key} className="ts-timeline-row">
            <div className="ts-timeline-icon text-[#15803d]" aria-hidden="true">
              <IconComp size={16} className="text-[#15803d]" />
            </div>
            <div className="ts-timeline-copy">
              <div className="ts-timeline-label">{row.label}</div>
              <div className="ts-timeline-date">{row.dateLabel}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
