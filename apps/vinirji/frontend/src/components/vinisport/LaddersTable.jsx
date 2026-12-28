import { useCallback } from "react";
import { Link } from "react-router-dom";
import { formatEventDateTime, displayValue } from "./constants";
import { COPY } from "./copy";
import { LoadingState, EmptyState } from "./DataState";
import { buildLeaguesUrl } from "../../utils/leaguesRoutes";
import CheckInCountdown from "./CheckInCountdown";
import useNow from "../../hooks/useNow";
import { resolveLadderTiming, resolveRegistrationCopy } from "../../utils/ladderTiming";

function resolveAdminLadderStatus(ladder, timing) {
  if (timing.isFinished || ladder?.isCompleted || ladder?.status === "completed") {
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

export default function LaddersTable({
  ladders = [],
  events = [],
  loading,
  mode = "upcoming",
  actionId,
  onRegister,
  onCheckIn,
  onWithdraw,
  onTimingRefresh,
  isAdmin = false,
}) {
  const items = ladders.length > 0 ? ladders : events;
  const showActions = mode === "upcoming";
  const showStatusColumn = showActions || isAdmin;
  const now = useNow(1000);
  const handleWindowOpen = useCallback(() => {
    onTimingRefresh?.();
  }, [onTimingRefresh]);

  if (loading) {
    return <LoadingState message={COPY.loadingLadders} />;
  }

  if (!items.length) {
    return (
      <EmptyState
        title="No ladders found"
        message={COPY.noLaddersFound}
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
          {items.map((ladder) => {
            const timing = resolveLadderTiming(ladder, now);
            const canCheckInLive = timing.canCheckIn;
            const signupLockedLive = timing.signupLocked;
            const canWithdrawLive = Boolean(ladder.canWithdraw) && !timing.isPast;
            const adminStatus = isAdmin ? resolveAdminLadderStatus(ladder, timing) : null;

            return (
              <tr key={ladder.id}>
                <td className="whitespace-nowrap">
                  {formatEventDateTime(ladder.ladderDate || ladder.eventDate || ladder.ladderDateTime || ladder.eventDateTime) || displayValue(null)}
                </td>
                <td>
                  <Link to={buildLeaguesUrl({ eventId: ladder.id })} className="vs-link font-medium">
                    {displayValue(ladder.leagueName || ladder.name)}
                  </Link>
                </td>
                <td>{displayValue(ladder.location)}</td>
                <td>{displayValue(ladder.organizerClub)}</td>
                <td>{ladder.courts != null ? String(ladder.courts) : displayValue(null)}</td>
                <td className={ladder.isOverCapacity ? "vs-over-capacity" : ""}>
                  {ladder.maxParticipants != null
                    ? COPY.signedUpWithWaitlist(
                      ladder.joinedCount ?? 0,
                      ladder.maxParticipants,
                      ladder.waitlistCount ?? 0,
                    )
                    : displayValue(null)}
                </td>
                {showStatusColumn && (
                  <td className="vs-status-td">
                    <div className="vs-status-cell">
                      {isAdmin && adminStatus && (
                        <span className={`vs-admin-badge vs-admin-badge--${adminStatus.tone}`}>
                          {adminStatus.label}
                        </span>
                      )}

                      {showActions && (
                        <>
                          {ladder.canSignUp && !signupLockedLive && (
                            <button
                              type="button"
                              className="vs-btn-table vs-btn-table--signup"
                              disabled={Boolean(actionId)}
                              onClick={() => onRegister(ladder.id)}
                            >
                              {actionId === `${ladder.id}-register` ? "..." : COPY.joinLadder}
                            </button>
                          )}

                          {canCheckInLive && (
                            <button
                              type="button"
                              className="vs-btn-table vs-btn-table--checkin"
                              disabled={Boolean(actionId)}
                              onClick={() => onCheckIn(ladder.id)}
                            >
                              {actionId === `${ladder.id}-check-in` ? "..." : COPY.confirmArrival}
                            </button>
                          )}

                          {ladder.isCheckedIn && (
                            <span className="vs-tag vs-tag--checked-in">
                              {COPY.arrivalConfirmed}
                            </span>
                          )}

                          {ladder.hasJoined && !ladder.isCheckedIn && (
                            <span className="vs-tag vs-tag--joined">
                              {ladder.isWaitlisted ? "WAITLIST" : "SIGNED UP"}
                            </span>
                          )}

                          {canWithdrawLive && (
                            <button
                              type="button"
                              className="vs-btn-table vs-btn-table--withdraw"
                              disabled={Boolean(actionId)}
                              onClick={() => onWithdraw(ladder.id)}
                            >
                              {actionId === `${ladder.id}-withdraw` ? "..." : COPY.cancelRegistration}
                            </button>
                          )}

                          <CheckInCountdown
                            opensInSeconds={timing.remainingToOpenSeconds}
                            onOpen={handleWindowOpen}
                          />

                          {!ladder.canSignUp && !ladder.hasJoined && !canCheckInLive && (
                            <span className="text-xs text-gray-500">
                              {resolveRegistrationCopy(ladder, COPY, formatEventDateTime, timing)}
                            </span>
                          )}
                        </>
                      )}
                    </div>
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
