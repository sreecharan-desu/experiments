import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { EmptyState } from "../vinisport/DataState";
import { formatOptional, formatRegion } from "../vinisport/constants";
import { COPY } from "../vinisport/copy";
import { supportsPartners } from "../../utils/eventFormats";
import PartnerCell from "./PartnerCell";
import DeletePlayerModal from "./DeletePlayerModal";
import WithdrawConfirmModal from "./WithdrawConfirmModal";
import { PlayerAvatar } from "./PlayerIdentity";
import { IconCheck } from "../icons/Icons";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

function ParticipantRows({
  rows,
  showPartnerColumn,
  eventId,
  currentUserId,
  eligiblePartners,
  onPartnerUpdated,
  onDeleteRequest,
  onPromoteRequest,
  promotingUserId,
  showModificationColumn,
  onWithdrawRequest,
  withdrawingUserId,
  registrationOpen,
  groupsGenerated,
  canWithdraw,
  canManagePartners,
  isWaitlistSection = false,
  isAdmin = false,
  onToggleCheckIn,
  togglingCheckInUserId,
  eventCompleted = false,
  eligiblePartnersFor,
}) {
  return rows.map((player) => {
    const isOwnRow = String(player.userId) === String(currentUserId);
    const canAdminToggleCheckIn = isAdmin && !eventCompleted;

    return (
      <tr key={player.userId}>
        <td>
          <div className="vs-player-identity">
            <PlayerAvatar
              firstName={player.firstName}
              lastName={player.lastName}
              name={player.name}
            />
            <span className="vs-link font-medium">{player.firstName}</span>
          </div>
        </td>
        <td>
          <span className="vs-link font-medium">{player.lastName}</span>
          {showPartnerColumn && player.rating != null && (
            <span className="vs-player-meta ml-1">({player.rating})</span>
          )}
        </td>
        {showPartnerColumn && (
          <td className={player.partner ? "vs-partner-matched" : "vs-partner-unmatched"}>
            <PartnerCell
              player={player}
              isOwnRow={isOwnRow}
              registrationOpen={registrationOpen}
              groupsGenerated={groupsGenerated}
              canManagePartners={canManagePartners}
              eventId={eventId}
              eligiblePartners={eligiblePartnersFor?.(player) || eligiblePartners}
              onPartnerUpdated={onPartnerUpdated}
              onWithdraw={isOwnRow && canWithdraw && onWithdrawRequest ? onWithdrawRequest : undefined}
              withdrawing={withdrawingUserId === String(player.userId)}
              isAdmin={isAdmin}
              eventCompleted={eventCompleted}
            />
          </td>
        )}
        {!showPartnerColumn && (
          <>
            <td className="font-medium text-gray-800">
              {player.rating != null ? player.rating : "—"}
            </td>
            <td>{formatOptional(formatRegion(player.region))}</td>
            <td>{formatOptional(player.gender)}</td>
            <td>{player.age != null ? player.age : "—"}</td>
            <td>{formatOptional(player.city)}</td>
          </>
        )}
        <td className={player.checkedIn ? "text-[#16a34a] font-semibold" : "text-gray-400"}>
          <div className="vs-arrival-cell">
            {canAdminToggleCheckIn ? (
              player.checkedIn ? (
                <>
                  <span className="vs-arrival-status">
                    <IconCheck className="vs-check-mark" size={14} />
                    {" "}
                    {COPY.arrivedYes}
                  </span>
                  <button
                    type="button"
                    className="vs-checkout-toggle"
                    disabled={togglingCheckInUserId === String(player.userId)}
                    title="Clear check-in"
                    onClick={() => onToggleCheckIn?.(player, false)}
                  >
                    {togglingCheckInUserId === String(player.userId) ? "..." : COPY.markCheckedOut}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="vs-checkin-toggle"
                  disabled={togglingCheckInUserId === String(player.userId)}
                  title="Check in"
                  onClick={() => onToggleCheckIn?.(player, true)}
                >
                  {togglingCheckInUserId === String(player.userId) ? "..." : COPY.markCheckedIn}
                </button>
              )
            ) : (
              <span className="vs-arrival-status" title={player.checkedIn ? "Checked in" : "Not checked in"}>
                {player.checkedIn ? (
                  <>
                    <IconCheck className="vs-check-mark" size={14} />
                    {" "}
                    {COPY.arrivedYes}
                  </>
                ) : (COPY.notArrived || "—")}
              </span>
            )}
            {isOwnRow && canWithdraw && !showPartnerColumn && (
              <button
                type="button"
                className="vs-btn-cancel vs-btn-cancel-inline"
                disabled={withdrawingUserId === String(player.userId)}
                onClick={onWithdrawRequest}
              >
                {withdrawingUserId === String(player.userId) ? "..." : COPY.withdraw}
              </button>
            )}
          </div>
        </td>
        {showModificationColumn && (
          <td>
            <div className="flex flex-col gap-1 items-start">
              {isWaitlistSection && (
                <button
                  type="button"
                  className="text-[#15803d] text-sm font-semibold hover:underline"
                  disabled={promotingUserId === String(player.userId)}
                  onClick={() => onPromoteRequest?.(player)}
                >
                  {promotingUserId === String(player.userId) ? "..." : COPY.promotePlayer}
                </button>
              )}
              <button
                type="button"
                className="text-black text-sm font-semibold hover:underline"
                onClick={() => onDeleteRequest(player)}
              >
                {COPY.deletePlayer}
              </button>
            </div>
          </td>
        )}
      </tr>
    );
  });
}

export default function EventParticipantsTable({
  event,
  participantsData,
  currentUserId,
  isAdmin = false,
  onPartnerUpdated,
  onPlayerRemoved,
}) {
  const navigate = useNavigate();
  const main = participantsData?.main || participantsData?.participants || [];
  const waitlist = participantsData?.waitlist || [];
  const joinedCount = participantsData?.joinedCount ?? main.length;
  const waitlistCount = participantsData?.waitlistCount ?? waitlist.length;
  const maxParticipants = participantsData?.maxParticipants ?? event?.maxParticipants ?? 0;
  const teamsCheckedIn = participantsData?.teamsCheckedIn ?? event?.teamsCheckedIn ?? 0;
  const eligiblePartners = participantsData?.eligiblePartners || [];
  const showPartnerColumn = supportsPartners(event?.eventFormat);
  const registrationOpen = event?.registrationStatus === "open";
  const groupsGenerated = Boolean(event?.groupsGenerated || event?.hasSchedule);
  const canWithdraw = Boolean(event?.canWithdraw);
  const canManagePartners = Boolean(event?.canManagePartners);
  const showModificationColumn = isAdmin && !event?.isCompleted;
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [promotingUserId, setPromotingUserId] = useState(null);
  const [withdrawingUserId, setWithdrawingUserId] = useState(null);
  const [withdrawError, setWithdrawError] = useState("");
  const [showWithdrawConfirm, setShowWithdrawConfirm] = useState(false);
  const [togglingCheckInUserId, setTogglingCheckInUserId] = useState(null);

  const eligiblePartnersFor = (forPlayer) => {
    const pool = forPlayer?.isWaitlisted ? waitlist : main;
    return pool
      .filter((entry) => {
        if (String(entry.userId) === String(forPlayer.userId)) return false;
        if (entry.partner && String(entry.partner.userId) !== String(forPlayer.userId)) {
          return false;
        }
        return true;
      })
      .map((entry) => ({
        userId: entry.userId,
        name: `${entry.firstName || ""} ${entry.lastName || ""}`.trim() || entry.name,
        rating: entry.rating ?? null,
      }));
  };

  const toggleCheckIn = async (player, checkedIn) => {
    if (!player?.userId || !event?.id) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    const userId = String(player.userId);
    try {
      setTogglingCheckInUserId(userId);
      setDeleteError("");
      // Instant row update — no full-page loading flash
      onPartnerUpdated?.({ silent: true, localCheckIn: { userId, checkedIn } });

      const response = await fetch(
        `${API_URL}/api/events/${event.id}/participants/${player.userId}/check-in`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ checkedIn }),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Failed to update check-in");
    } catch (err) {
      setDeleteError(err.message || "Failed to update check-in");
      // Re-sync from server if the toggle failed
      onPartnerUpdated?.({ silent: true });
    } finally {
      setTogglingCheckInUserId(null);
    }
  };

  const baseColumns = showPartnerColumn ? 4 : 8;
  const columnSpan = baseColumns + (showModificationColumn ? 1 : 0);

  const confirmWithdraw = async () => {
    if (!event?.id) return;

    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setWithdrawingUserId(currentUserId);
      setWithdrawError("");
      const response = await fetch(`${API_URL}/api/events/${event.id}/withdraw`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Failed to withdraw");
      setShowWithdrawConfirm(false);
      navigate("/dashboard");
    } catch (err) {
      setWithdrawError(err.message || "Failed to withdraw");
      setShowWithdrawConfirm(false);
    } finally {
      setWithdrawingUserId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || !event?.id) return;

    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setDeleting(true);
      setDeleteError("");
      const response = await fetch(
        `${API_URL}/api/events/${event.id}/participants/${deleteTarget.userId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Failed to remove player");
      setDeleteTarget(null);
      onPlayerRemoved?.();
    } catch (err) {
      setDeleteError(err.message || "Failed to remove player");
    } finally {
      setDeleting(false);
    }
  };

  const promotePlayer = async (player) => {
    if (!player?.userId || !event?.id) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setPromotingUserId(String(player.userId));
      setDeleteError("");
      const response = await fetch(
        `${API_URL}/api/events/${event.id}/participants/${player.userId}/promote`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Failed to promote player");
      onPlayerRemoved?.();
    } catch (err) {
      setDeleteError(err.message || "Failed to promote player");
    } finally {
      setPromotingUserId(null);
    }
  };

  if (!main.length && !waitlist.length) {
    return (
      <EmptyState title="No registrations" message={COPY.participantsEmpty} />
    );
  }

  return (
    <>
      <div className="vs-participants-card p-0 overflow-hidden">
        <div className="vs-participants-title">
          <div className="vs-participants-title-main">
            {COPY.participantsCardTitle}
            {" "}
            <span className="text-[#15803d]">
              (
              {COPY.signedUpWithWaitlist(joinedCount, maxParticipants, waitlistCount)}
              )
            </span>
          </div>
          <div className="vs-participants-title-sub">{COPY.teamsCheckedIn(teamsCheckedIn)}</div>
        </div>

        {deleteError && (
          <div className="mx-4 mt-3 rounded-lg border border-black bg-white text-black px-3 py-2 text-sm">
            {deleteError}
          </div>
        )}

        {withdrawError && (
          <div className="mx-4 mt-3 rounded-lg border border-black bg-white text-black px-3 py-2 text-sm">
            {withdrawError}
          </div>
        )}

        <div className="vs-table-scroll">
          <table className="vs-table text-sm border-t border-gray-200">
            <thead>
              <tr>
                <th scope="col">{COPY.tableFirstName}</th>
                <th scope="col">{COPY.tableLastName}</th>
                {showPartnerColumn ? (
                  <th scope="col">{COPY.tablePartner}</th>
                ) : (
                  <>
                    <th scope="col">{COPY.tableRating}</th>
                    <th scope="col">{COPY.tableRegion}</th>
                    <th scope="col">{COPY.tableGender}</th>
                    <th scope="col">{COPY.tableAge}</th>
                    <th scope="col">{COPY.tableCity}</th>
                  </>
                )}
                <th scope="col">{COPY.arrivedColumn}</th>
                {showModificationColumn && <th scope="col">{COPY.tableModification}</th>}
              </tr>
            </thead>
            <tbody>
              <ParticipantRows
                rows={main}
                showPartnerColumn={showPartnerColumn}
                eventId={event?.id}
                currentUserId={currentUserId}
                eligiblePartners={eligiblePartners}
                onPartnerUpdated={onPartnerUpdated}
                onDeleteRequest={setDeleteTarget}
                onPromoteRequest={promotePlayer}
                promotingUserId={promotingUserId}
                showModificationColumn={showModificationColumn}
                onWithdrawRequest={() => setShowWithdrawConfirm(true)}
                withdrawingUserId={withdrawingUserId}
                registrationOpen={registrationOpen}
                groupsGenerated={groupsGenerated}
                canWithdraw={canWithdraw}
                canManagePartners={canManagePartners}
                isWaitlistSection={false}
                isAdmin={isAdmin}
                onToggleCheckIn={toggleCheckIn}
                togglingCheckInUserId={togglingCheckInUserId}
                eventCompleted={Boolean(event?.isCompleted)}
                eligiblePartnersFor={eligiblePartnersFor}
              />
              {waitlist.length > 0 && (
                <tr className="vs-waiting-list-tr">
                  <td colSpan={columnSpan} className="vs-waiting-list-row">
                    {COPY.waitingListHeader}
                    <span className="block text-xs font-normal text-gray-600 mt-1">
                      {COPY.waitlistReadyHint}
                    </span>
                  </td>
                </tr>
              )}
              <ParticipantRows
                rows={waitlist}
                showPartnerColumn={showPartnerColumn}
                eventId={event?.id}
                currentUserId={currentUserId}
                eligiblePartners={eligiblePartners}
                onPartnerUpdated={onPartnerUpdated}
                onDeleteRequest={setDeleteTarget}
                onPromoteRequest={promotePlayer}
                promotingUserId={promotingUserId}
                showModificationColumn={showModificationColumn}
                onWithdrawRequest={() => setShowWithdrawConfirm(true)}
                withdrawingUserId={withdrawingUserId}
                registrationOpen={registrationOpen}
                groupsGenerated={groupsGenerated}
                canWithdraw={canWithdraw}
                canManagePartners={canManagePartners}
                isWaitlistSection
                isAdmin={isAdmin}
                onToggleCheckIn={toggleCheckIn}
                togglingCheckInUserId={togglingCheckInUserId}
                eventCompleted={Boolean(event?.isCompleted)}
                eligiblePartnersFor={eligiblePartnersFor}
              />
            </tbody>
          </table>
        </div>
      </div>

      <WithdrawConfirmModal
        open={showWithdrawConfirm}
        loading={Boolean(withdrawingUserId)}
        onConfirm={confirmWithdraw}
        onCancel={() => {
          if (!withdrawingUserId) setShowWithdrawConfirm(false);
        }}
      />

      <DeletePlayerModal
        open={Boolean(deleteTarget)}
        playerName={deleteTarget ? `${deleteTarget.firstName} ${deleteTarget.lastName}`.trim() : ""}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!deleting) {
            setDeleteTarget(null);
            setDeleteError("");
          }
        }}
      />
    </>
  );
}
