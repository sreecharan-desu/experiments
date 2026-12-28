export function LoadingState({ message = "Loading..." }) {
  return (
    <div className="vs-state-card" role="status" aria-live="polite">
      <div className="vs-spinner" aria-hidden="true" />
      <p className="vs-state-message">{message}</p>
    </div>
  );
}

export function DataUnavailable({ title = "Data unavailable", message, onRetry }) {
  return (
    <div className="vs-state-card vs-state-empty" role="alert">
      <h2 className="vs-state-title">{title}</h2>
      {message && <p className="vs-state-message">{message}</p>}
      {onRetry && (
        <button type="button" className="vs-btn-secondary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title = "Nothing here yet", message }) {
  return (
    <div className="vs-state-card vs-state-empty">
      <h2 className="vs-state-title">{title}</h2>
      {message && <p className="vs-state-message">{message}</p>}
    </div>
  );
}
