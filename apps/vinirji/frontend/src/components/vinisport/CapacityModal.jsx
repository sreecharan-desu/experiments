import { COPY } from "./copy";
import useModalA11y from "../../hooks/useModalA11y";

export default function CapacityModal({ open, onConfirm, onCancel }) {
  const titleId = "capacity-modal-title";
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
          <span className="vs-modal-oops-icon">!</span>
          <span id={titleId}>{COPY.capacityModalTitle}</span>
          <button type="button" className="vs-modal-close" onClick={onCancel} aria-label="Close">
            ×
          </button>
        </div>
        <div className="vs-modal-oops-body">
          <p>{COPY.capacityModalBody}</p>
          <div className="flex justify-end gap-2 mt-4">
            <button type="button" className="vs-btn-modal-no" onClick={onCancel}>
              {COPY.capacityModalNo}
            </button>
            <button type="button" className="vs-btn-modal-yes" onClick={onConfirm}>
              {COPY.capacityModalYes}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
