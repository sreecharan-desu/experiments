import { Link } from "react-router-dom";
import { COPY } from "../vinisport/copy";
import { formatEventDateTime } from "../vinisport/constants";
import { buildLeaguesUrl } from "../../utils/leaguesRoutes";
import { IconCalendar, IconClock, IconMapPin, IconRacket } from "../icons/Icons";

/** Format a minute total as "2 hrs 30 min", "1 hr", or "45 min". */
function formatDurationTotal(totalMinutes) {
  const total = Math.max(0, Math.round(Number(totalMinutes) || 0));
  if (total <= 0) return null;
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours > 0 && minutes > 0) {
    return `${hours} hr${hours === 1 ? "" : "s"} ${minutes} min`;
  }
  if (hours > 0) {
    return `${hours} hr${hours === 1 ? "" : "s"}`;
  }
  return `${minutes} min`;
}

function MetaRow({ icon: Icon, children }) {
  return (
    <div className="vs-event-meta-row">
      <span className="vs-event-meta-icon" aria-hidden="true">
        <Icon size={16} />
      </span>
      <span>{children}</span>
    </div>
  );
}

export default function EventDetailsCard({ event, activeSub = "participants" }) {
  const eventDate = formatEventDateTime(event.eventDateTime || event.tournamentStartDate);
  const perMatch = event.durationMinutes != null ? Number(event.durationMinutes) : null;
  const totalLabel = (
    perMatch != null && event.matchCount > 0
      ? formatDurationTotal(event.matchCount * perMatch)
      : null
  );

  return (
    <div className="vs-event-details-card mb-6">
      <div className="vs-event-details-body space-y-2.5 text-sm">
        <h2 className="vs-event-details-name">{event.leagueName}</h2>
        {event.location && (
          <MetaRow icon={IconMapPin}>{event.location}</MetaRow>
        )}
        <MetaRow icon={IconRacket}>
          {event.eventFormatLabel || event.leagueName}
        </MetaRow>
        {eventDate && (
          <MetaRow icon={IconCalendar}>{eventDate}</MetaRow>
        )}
        {(event.courts != null || perMatch != null || event.options?.unrated) && (
          <MetaRow icon={IconClock}>
            {[
              event.courts != null ? `${event.courts} court${event.courts === 1 ? "" : "s"}` : null,
              perMatch != null
                ? (
                  totalLabel
                    ? `${perMatch} min / match · ${totalLabel} total`
                    : `${perMatch} min / match`
                )
                : null,
              event.options?.unrated ? "Unrated" : null,
              event.options?.fullyMixedMixer ? "Fully mixed" : null,
            ].filter(Boolean).join(" · ")}
          </MetaRow>
        )}
      </div>

      <div className="vs-event-details-tabs">
        <Link
          to={buildLeaguesUrl({ eventId: event.id })}
          className={activeSub === "participants" ? "vs-subnav-link-active" : "vs-subnav-link"}
        >
          {COPY.eventParticipants}
        </Link>
        {event.hasSchedule && (
          <Link
            to={buildLeaguesUrl({
              eventId: event.id,
              sub: "matches",
              round: event.currentRound || 1,
            })}
            className={activeSub === "matches" ? "vs-subnav-link-active" : "vs-subnav-link"}
          >
            {COPY.eventMatches}
          </Link>
        )}
      </div>
    </div>
  );
}
