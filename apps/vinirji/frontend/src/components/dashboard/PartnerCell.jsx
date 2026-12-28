import { useState } from "react";
import { COPY } from "../vinisport/copy";
import PartnerSelectDropdown from "./PartnerSelectDropdown";
import PlayerIdentity from "./PlayerIdentity";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

export default function PartnerCell({
  player,
  isOwnRow,
  registrationOpen,
  groupsGenerated,
  canManagePartners: canManagePartnersProp,
  eventId,
  eligiblePartners,
  onPartnerUpdated,
  onWithdraw,
  withdrawing,
  isAdmin = false,
  eventCompleted = false,
}) {
  const [loadingId, setLoadingId] = useState("");
  const [error, setError] = useState("");
  const playerCanManage = canManagePartnersProp != null
    ? Boolean(isOwnRow && canManagePartnersProp)
    : Boolean(isOwnRow && registrationOpen && !groupsGenerated);
  const adminCanAssign = Boolean(isAdmin && !eventCompleted);
  const canManagePartners = playerCanManage || adminCanAssign;
  const incomingRequests = player.incomingRequests
    || (player.incomingRequest ? [player.incomingRequest] : []);

  const respondToRequest = async (action, fromUserId) => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setLoadingId(`${action}-${fromUserId}`);
      setError("");
      const response = await fetch(`${API_URL}/api/events/${eventId}/partner`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action, fromUserId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Failed to respond");
      onPartnerUpdated?.();
    } catch (err) {
      setError(err.message || "Failed to respond");
    } finally {
      setLoadingId("");
    }
  };

  // Confirmed mutual partner
  if (player.partner) {
    return (
      <div className="space-y-2">
        <PlayerIdentity
          name={player.partner.name}
          rating={player.partner.rating}
          showRating
          confirmed
          confirmedLabel={COPY.partnerConfirmed}
        />
        {canManagePartners && (
          <PartnerSelectDropdown
            eventId={eventId}
            eligiblePartners={eligiblePartners}
            onUpdated={onPartnerUpdated}
            onWithdraw={playerCanManage ? onWithdraw : undefined}
            withdrawing={withdrawing}
            mode="change"
            adminMode={adminCanAssign && !playerCanManage}
            forUserId={adminCanAssign && !playerCanManage ? player.userId : null}
            currentPartnerId={player.partner.userId}
            currentPartnerLabel={player.partner.name}
            currentPartnerRating={player.partner.rating}
          />
        )}
        {error && <div className="text-xs text-black font-medium">{error}</div>}
      </div>
    );
  }

  // Admin assign for unpaired player (instant confirm)
  if (adminCanAssign && !playerCanManage) {
    return (
      <div className="space-y-2 min-w-0 w-full max-w-full">
        <div className="text-sm text-gray-600">{COPY.partnerNoneYet}</div>
        <PartnerSelectDropdown
          eventId={eventId}
          eligiblePartners={eligiblePartners}
          onUpdated={onPartnerUpdated}
          mode="request"
          adminMode
          forUserId={player.userId}
          currentPartnerId={null}
        />
        {error && <div className="text-xs text-black font-medium">{error}</div>}
      </div>
    );
  }

  // Multiple (or one) incoming requests — player decides who to accept
  if (canManagePartners && incomingRequests.length > 0) {
    return (
      <div className="space-y-3 min-w-0 w-full max-w-full">
        <div className="text-xs font-semibold text-gray-700">
          {COPY.partnerRequestsHeader(incomingRequests.length)}
        </div>

        {incomingRequests.map((request) => {
          const busy = Boolean(loadingId);
          return (
            <div
              key={String(request.userId)}
              className="rounded border border-gray-200 bg-white px-2 py-2 space-y-2"
            >
              <PlayerIdentity
                name={request.name}
                rating={request.rating}
                showRating
                size="sm"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="vs-btn-partner-decline"
                  disabled={busy}
                  onClick={() => respondToRequest("decline", request.userId)}
                >
                  {loadingId === `decline-${request.userId}` ? "..." : COPY.declinePartner}
                </button>
                <button
                  type="button"
                  className="vs-btn-partner-accept"
                  disabled={busy}
                  onClick={() => respondToRequest("accept", request.userId)}
                >
                  {loadingId === `accept-${request.userId}` ? "..." : COPY.acceptPartner}
                </button>
              </div>
            </div>
          );
        })}

        {onWithdraw && (
          <button
            type="button"
            className="vs-btn-partner-withdraw"
            disabled={Boolean(loadingId) || withdrawing}
            onClick={onWithdraw}
          >
            {withdrawing ? "..." : COPY.withdraw}
          </button>
        )}
        {error && <div className="text-xs text-black font-medium">{error}</div>}
      </div>
    );
  }

  // Outgoing pending request — can cancel or pick someone else
  if (canManagePartners && player.outgoingRequest) {
    return (
      <div className="space-y-2 min-w-0 w-full max-w-full">
        <div className="text-xs font-semibold text-gray-600">Request sent to</div>
        <PlayerIdentity
          name={player.outgoingRequest.name}
          rating={player.outgoingRequest.rating}
          showRating
        />
        <div className="text-xs text-gray-600">Waiting for them to accept</div>
        <PartnerSelectDropdown
          eventId={eventId}
          eligiblePartners={eligiblePartners}
          onUpdated={onPartnerUpdated}
          onWithdraw={onWithdraw}
          withdrawing={withdrawing}
          mode="change"
          clearLabel={COPY.cancelPartnerRequest}
        />
        {error && <div className="text-xs text-black font-medium">{error}</div>}
      </div>
    );
  }

  // Own row — send a new request (also after a rejection notice)
  if (canManagePartners) {
    return (
      <div className="space-y-2 min-w-0 w-full max-w-full">
        {player.partnerNotice && (
          <div className="text-sm font-semibold text-black">
            {player.partnerNotice || COPY.partnerNotConfirmedHint}
          </div>
        )}
        <PartnerSelectDropdown
          eventId={eventId}
          eligiblePartners={eligiblePartners}
          onUpdated={onPartnerUpdated}
          onWithdraw={onWithdraw}
          withdrawing={withdrawing}
          mode="request"
        />
        {error && <div className="text-xs text-black font-medium">{error}</div>}
      </div>
    );
  }

  if (player.outgoingRequest) {
    return (
      <div className="space-y-1">
        <div className="text-xs text-gray-600">Requested</div>
        <PlayerIdentity
          name={player.outgoingRequest.name}
          rating={player.outgoingRequest.rating}
          showRating
        />
      </div>
    );
  }

  return <span>{COPY.partnerNoneYet}</span>;
}
