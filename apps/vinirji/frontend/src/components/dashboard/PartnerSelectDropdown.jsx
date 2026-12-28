import { useEffect, useState } from "react";
import { COPY } from "../vinisport/copy";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

export default function PartnerSelectDropdown({
  eventId,
  eligiblePartners = [],
  onUpdated,
  onWithdraw,
  withdrawing = false,
  mode = "request",
  clearLabel,
  /** When set, admin assigns for this player (instant mutual pair). */
  forUserId = null,
  adminMode = false,
  /** Pre-select this partner in the dropdown (confirmed partner userId). */
  currentPartnerId = null,
  currentPartnerLabel = null,
  currentPartnerRating = null,
}) {
  const defaultSelection = () => {
    if (currentPartnerId) return String(currentPartnerId);
    return adminMode ? "random" : "";
  };

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedPartnerId, setSelectedPartnerId] = useState(defaultSelection);
  const [editing, setEditing] = useState(mode === "request" || adminMode);

  useEffect(() => {
    setSelectedPartnerId(defaultSelection());
  }, [currentPartnerId, adminMode]);

  const options = (() => {
    const list = [...eligiblePartners];
    if (
      currentPartnerId
      && !list.some((p) => String(p.userId) === String(currentPartnerId))
    ) {
      list.unshift({
        userId: currentPartnerId,
        name: currentPartnerLabel || "Partner",
        rating: currentPartnerRating,
      });
    }
    return list;
  })();

  const callPartnerApi = async (method, body) => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const url = adminMode && forUserId
      ? `${API_URL}/api/events/${eventId}/participants/${forUserId}/partner`
      : `${API_URL}/api/events/${eventId}/partner`;

    try {
      setLoading(true);
      setError("");
      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body != null ? JSON.stringify(body) : undefined,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Failed to update partner");
      if (method === "DELETE") {
        setSelectedPartnerId(adminMode ? "random" : "");
      } else if (body?.partnerUserId) {
        setSelectedPartnerId(String(body.partnerUserId));
      }
      setEditing(adminMode ? true : false);
      onUpdated?.();
    } catch (err) {
      setError(err.message || "Failed to update partner");
    } finally {
      setLoading(false);
    }
  };

  const savePartner = () => {
    if (!selectedPartnerId) return;
    // Already the confirmed partner — nothing to do
    if (
      currentPartnerId
      && selectedPartnerId !== "random"
      && String(selectedPartnerId) === String(currentPartnerId)
    ) {
      return;
    }
    if (selectedPartnerId === "random") {
      callPartnerApi("POST", { random: true });
      return;
    }
    callPartnerApi("POST", { partnerUserId: selectedPartnerId });
  };

  const clearSelection = () => callPartnerApi("DELETE");

  const busy = loading || withdrawing;
  const saveLabel = adminMode ? COPY.assignPartner : COPY.savePartner;
  const changeLabel = COPY.changePartner;
  const assignDisabled = busy
    || !selectedPartnerId
    || (
      currentPartnerId
      && selectedPartnerId !== "random"
      && String(selectedPartnerId) === String(currentPartnerId)
    );

  if (!editing && mode === "change") {
    return (
      <div className="space-y-2 min-w-0 w-full max-w-full">
        <div className="flex flex-wrap gap-2">
          {onWithdraw && (
            <button
              type="button"
              className="vs-btn-partner-withdraw"
              disabled={busy}
              onClick={onWithdraw}
            >
              {withdrawing ? "..." : COPY.withdraw}
            </button>
          )}
          <button
            type="button"
            className="vs-btn-partner-change"
            disabled={busy}
            onClick={() => setEditing(true)}
          >
            {changeLabel}
          </button>
          <button
            type="button"
            className="vs-btn-partner-clear"
            disabled={busy}
            onClick={clearSelection}
          >
            {loading ? "..." : (clearLabel || COPY.clearPartner)}
          </button>
        </div>
        {error && <div className="text-xs text-black font-medium">{error}</div>}
      </div>
    );
  }

  return (
    <div className="space-y-2 min-w-0 w-full max-w-full">
      <select
        className="vs-partner-select"
        aria-label={COPY.partnerSelectPlaceholder}
        disabled={busy}
        value={selectedPartnerId}
        onChange={(event) => setSelectedPartnerId(event.target.value)}
      >
        {!adminMode && <option value="">{COPY.partnerSelectPlaceholder}</option>}
        {adminMode && !currentPartnerId && (
          <option value="">{COPY.partnerSelectPlaceholder}</option>
        )}
        <option value="random">{COPY.partnerRandomOption}</option>
        {options.map((partner) => (
          <option key={partner.userId} value={String(partner.userId)}>
            {COPY.playerWithRating(partner.name, partner.rating)}
          </option>
        ))}
      </select>

      <div className="flex flex-wrap gap-2">
        {onWithdraw && (
          <button
            type="button"
            className="vs-btn-partner-withdraw"
            disabled={busy}
            onClick={onWithdraw}
          >
            {withdrawing ? "..." : COPY.withdraw}
          </button>
        )}
        {mode === "change" && !adminMode && (
          <button
            type="button"
            className="vs-btn-partner-clear"
            disabled={busy}
            onClick={() => setEditing(false)}
          >
            Cancel
          </button>
        )}
        {adminMode && Boolean(currentPartnerId) && (
          <button
            type="button"
            className="vs-btn-partner-clear"
            disabled={busy}
            onClick={clearSelection}
          >
            {loading ? "..." : COPY.clearPartner}
          </button>
        )}
        <button
          type="button"
          className="vs-btn-partner-save"
          disabled={assignDisabled}
          onClick={savePartner}
        >
          {loading ? "..." : saveLabel}
        </button>
      </div>

      {error && <div className="text-xs text-black font-medium">{error}</div>}
    </div>
  );
}
