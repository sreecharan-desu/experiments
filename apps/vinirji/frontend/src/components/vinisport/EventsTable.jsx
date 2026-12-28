import { useCallback } from "react";
import { Link } from "react-router-dom";
import { formatEventDateTime, displayValue } from "./constants";
import { COPY } from "./copy";
import { LoadingState, EmptyState } from "./DataState";
import { buildLeaguesUrl } from "../../utils/leaguesRoutes";
import CheckInCountdown from "./CheckInCountdown";
import useNow from "../../hooks/useNow";
import { resolveEventTiming, resolveRegistrationCopy } from "../../utils/eventTiming";

function resolveAdminEventStatus(event, timing) {
  if (timing.isFinished || event?.isCompleted || event?.status === "completed") {
    return { label: COPY.adminStatusEnded, tone: "ended" };
  }
  if (timing.isPast) {
    return { label: COPY.adminStatusLive, tone: "live" };
  }
  if (timing.canCheckIn || timing.signupLocked) {
    return { label: COPY.adminStatusCheckInOpen, tone: "checkin" };
  }
  return { label: COPY.adminStatusWillStart, tone: "upcoming" };
}

export default function EventsTable({
  events,
  loading,
  mode = "upcoming",
  actionId,
  onRegister,
  onCheckIn,
  onWithdraw,
  onTimingRefresh,
  isAdmin = false,
}) {
  const showActions = mode === "upcoming";
  const showStatusColumn = showActions || isAdmin;
  const now = useNow(1000);
  const handleWindowOpen = useCallback(() => {
    onTimingRefresh?.();
  }, [onTimingRefresh]);

  if (loading) {
    return <LoadingState message={COPY.loadingEvents} />;
  }

  if (!events.length) {
    return (
      <EmptyState
        title="No events found"
        message={COPY.noEventsFound}
      />
    );
  }

  return (
    <div className="vs-table-scroll">
    <table className="vs-table">
      <thead>
        <tr>
          <th scope="col">{COPY.tableDate}</th>
          <th scope="col">{COPY.tableEvent}</th>
          <th scope="col">{COPY.tableVenue}</th>
          <th scope="col">{COPY.tableHostClub}</th>
          <th scope="col">{COPY.tableCourts}</th>
          <th scope="col">{COPY.tableSignedUp}</th>
          {showStatusColumn && <th scope="col">{COPY.tableStatus}</th>}
        </tr>
      </thead>
      <tbody>
        {events.map((event) => {
          const timing = resolveEventTiming(event, now);
          const canCheckInLive = timing.canCheckIn;
          const signupLockedLive = timing.signupLocked;
          const canWithdrawLive = Boolean(event.canWithdraw) && !timing.isPast;
          const adminStatus = isAdmin ? resolveAdminEventStatus(event, timing) : null;

          return (
            <tr key={event.id}>
              <td className="whitespace-nowrap">
                {formatEventDateTime(event.eventDate) || displayValue(null)}
              </td>
              <td>
                <Link to={buildLeaguesUrl({ eventId: event.id })} className="vs-link font-medium">
                  {displayValue(event.name)}
                </Link>
              </td>
              <td>{displayValue(event.location)}</td>
              <td>{displayValue(event.organizerClub)}</td>
              <td>{event.courts != null ? String(event.courts) : displayValue(null)}</td>
              <td className={event.isOverCapacity ? "vs-over-capacity" : ""}>
                {event.maxParticipants != null
                  ? COPY.signedUpWithWaitlist(
                    event.joinedCount ?? 0,
                    event.maxParticipants,
                    event.waitlistCount ?? 0,
                  )
                  : displayValue(null)}
              </td>
              {showStatusColumn && (
                <td className="vs-status-td">
                  {isAdmin && (
                    <div className="vs-admin-status-cell">
                      <span className={`vs-admin-event-status vs-admin-event-status--${adminStatus.tone}`}>
                        {(adminStatus.tone === "live" || adminStatus.tone === "checkin") && (
                          <span className="vs-admin-event-status-dot" aria-hidden="true" />
                        )}
                        {adminStatus.label}
                      </span>
                      {(adminStatus.tone === "upcoming" || adminStatus.tone === "checkin")
                        && timing.startMs != null
                        && !timing.isPast && (
                        <CheckInCountdown
                          targetMs={timing.startMs}
                          label={COPY.eventStartsIn}
                          onOpen={handleWindowOpen}
                          compact
                        />
                      )}
                    </div>
                  )}
                  {showActions && event.hasJoined ? (
                    <div className="space-y-1">
                      {!event.isCheckedIn && !canCheckInLive && timing.opensAtMs != null && !timing.isPast && (
                        <CheckInCountdown
                          opensAtMs={timing.opensAtMs}
                          onOpen={handleWindowOpen}
                        />
                      )}
                      <div className="flex gap-2 flex-wrap">
                        <button
                          type="button"
                          className="vs-btn-arrival"
                          aria-label={`${event.isCheckedIn ? COPY.arrivalConfirmed : COPY.confirmArrival} for ${displayValue(event.name)}`}
                          disabled={
                            actionId === `${event.id}-check-in`
                            || event.isCheckedIn
                            || !canCheckInLive
                          }
                          title={!canCheckInLive && !event.isCheckedIn ? COPY.checkInNotOpen : undefined}
                          onClick={() => onCheckIn(event.id)}
                        >
                          {event.isCheckedIn ? COPY.arrivalConfirmed : COPY.confirmArrival}
                        </button>
                        {event.isCheckedIn && event.isWaitlisted && (
                          <div className="text-xs text-gray-600">{COPY.waitlistCheckInHint}</div>
                        )}
                        {canWithdrawLive && (
                          <button
                            type="button"
                            className="vs-btn-cancel"
                            aria-label={`${COPY.cancelRegistration} for ${displayValue(event.name)}`}
                            disabled={actionId === `${event.id}-withdraw`}
                            onClick={() => onWithdraw(event.id)}
                          >
                            {COPY.cancelRegistration}
                          </button>
                        )}
                      </div>
                      {signupLockedLive && canWithdrawLive && (
                        <div className="text-xs text-gray-600">{COPY.signupLockedHint}</div>
                      )}
                      {signupLockedLive && !timing.isPast && timing.startMs != null && (
                        <CheckInCountdown
                          targetMs={timing.startMs}
                          label={COPY.eventStartsIn}
                          onOpen={handleWindowOpen}
                        />
                      )}
                      {timing.isFinished && (
                        <div className="text-xs text-gray-600">{COPY.pastEventLocked}</div>
                      )}
                      {timing.isPast && !timing.isFinished && (
                        <div className="text-xs text-gray-600">{COPY.eventInProgress}</div>
                      )}
                    </div>
                  ) : null}
                  {showActions && !event.hasJoined && !isAdmin && (
                    <div className="space-y-1">
                      {event.canSignUp && !signupLockedLive && (
                        <>
                          <div className="text-xs text-gray-700">{COPY.available}</div>
                          {event.isOverCapacity && (
                            <div className="text-xs text-gray-600">{COPY.waitlistSignupHint}</div>
                          )}
                          <button
                            type="button"
                            className="vs-btn-join"
                            aria-label={`${COPY.joinEvent} ${displayValue(event.name)}`}
                            disabled={actionId === `${event.id}-register`}
                            onClick={() => onRegister(event.id)}
                          >
                            {COPY.joinEvent}
                          </button>
                        </>
                      )}
                      {event.options?.organizerDirect && (
                        <div className="text-xs text-gray-600">{COPY.organizerDirectHint}</div>
                      )}
                      {signupLockedLive && event.registrationStatus === "open" && (
                        <>
                          <div className="text-xs text-gray-600">{COPY.signupLockedHint}</div>
                          {!timing.isPast && timing.startMs != null && (
                            <CheckInCountdown
                              targetMs={timing.startMs}
                              label={COPY.eventStartsIn}
                              onOpen={handleWindowOpen}
                            />
                          )}
                        </>
                      )}
                      {!event.canSignUp && !signupLockedLive && (
                        <div className="text-xs text-gray-600">
                          {resolveRegistrationCopy(event, COPY, formatEventDateTime, timing)}
                        </div>
                      )}
                    </div>
                  )}
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
    </div>
  );
}
