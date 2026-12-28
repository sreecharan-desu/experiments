import { COPY } from "../vinisport/copy";
import useModalA11y from "../../hooks/useModalA11y";

export default function DeletePlayerModal({ open, playerName, onConfirm, onCancel, loading = false }) {
  const titleId = "delete-player-modal-title";
  const panelRef = useModalA11y({
    open,
    onClose: onCancel,
    initialFocusSelector: ".vs-modal-close",
  });

  if (!open) return null;

  return (
    <div className="vs-modal-overlay" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="vs-modal-oops" ref={panelRef}>
        <div className="vs-modal-oops-header">
          <span className="vs-modal-oops-icon">?</span>
          <span id={titleId}>{COPY.deletePlayerTitle}</span>
          <button type="button" className="vs-modal-close" onClick={onCancel} aria-label="Close">
            ×
          </button>
        </div>
        <div className="vs-modal-oops-body">
          <p>{COPY.deletePlayerBody(playerName)}</p>
          <div className="flex justify-end gap-2 mt-4">
            <button type="button" className="vs-btn-modal-no" disabled={loading} onClick={onCancel}>
              {COPY.deletePlayerNo}
            </button>
            <button type="button" className="vs-btn-modal-yes" disabled={loading} onClick={onConfirm}>
              {loading ? COPY.deletingPlayer : COPY.deletePlayerYes}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
