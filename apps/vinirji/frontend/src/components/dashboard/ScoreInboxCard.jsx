import { COPY } from "../vinisport/copy";
import { TeamScoreLine } from "./TeamPlayerNames";

function inboxHeadline(item) {
  if (item.notice === "ignored" || item.status === "ignored") return COPY.scoreInboxIgnored;
  if (item.notice === "revision" || item.status === "rejected") return COPY.scoreInboxRevise;
  if (item.notice === "revised") return COPY.scoreInboxRevised;
  if (item.notice === "waiting") return COPY.scoreInboxWaiting;
  return COPY.scoreInboxConfirm;
}

export default function ScoreInboxCard({
  item,
  itemKey,
  formattedAt,
  isoAt,
  busyKey,
  revisingKey,
  reviseHome,
  reviseAway,
  itemError,
  onReviseHomeChange,
  onReviseAwayChange,
  onConfirm,
  onRevise,
  onSendRevise,
  onDismiss,
  onOpenMatch,
  onCancelRevise,
}) {
  const key = itemKey(item);
  const busy = busyKey === key;
  const revising = revisingKey === key;

  return (
    <li className="vs-notify-pending-item">
      <div className="vs-msg-card">
        <div className="vs-msg-card-meta">
          <span className="vs-msg-card-from">
            <span className="vs-msg-card-dot" aria-hidden="true" />
            {inboxHeadline(item)}
          </span>
          {formattedAt && (
            <time className="vs-msg-card-date" dateTime={isoAt || undefined}>
              {formattedAt}
            </time>
          )}
        </div>

        <button
          type="button"
          className="vs-msg-event-link"
          onClick={() => onOpenMatch(item)}
        >
          {item.eventName}
        </button>

        <div className="vs-msg-card-match">
          <TeamScoreLine
            side="#1"
            label={item.team1}
            score={item.team1Score}
            won={Number(item.team1Score) > Number(item.team2Score)}
          />
          <TeamScoreLine
            side="#2"
            label={item.team2}
            score={item.team2Score}
            won={Number(item.team2Score) > Number(item.team1Score)}
          />
        </div>

        {item.notice === "waiting" && (
          <p className="vs-msg-card-hint">{COPY.scoreContactAdmin}</p>
        )}

        {itemError && (
          <p className="vs-msg-card-error" role="alert">{itemError}</p>
        )}

        {revising ? (
          <div className="vs-msg-revise">
            <p>{COPY.scoreReviseHint}</p>
            <div className="vs-msg-revise-fields">
              <input
                type="number"
                min="0"
                className="vs-matchup-score"
                value={reviseHome}
                aria-label={COPY.teamOneScore}
                onChange={(event) => onReviseHomeChange(event.target.value)}
              />
              <input
                type="number"
                min="0"
                className="vs-matchup-score"
                value={reviseAway}
                aria-label={COPY.teamTwoScore}
                onChange={(event) => onReviseAwayChange(event.target.value)}
              />
            </div>
            <div className="vs-msg-card-actions">
              <button type="button" disabled={busy} onClick={() => onSendRevise(item)}>
                {COPY.scoreSend}
              </button>
              <button type="button" onClick={onCancelRevise}>
                {COPY.scoreConfirmNo}
              </button>
            </div>
          </div>
        ) : (
          <div className="vs-msg-card-actions">
            {item.canConfirm && (
              <button
                type="button"
                className="vs-msg-action-yes"
                disabled={busy}
                onClick={() => onConfirm(item)}
              >
                {COPY.scoreConfirmYes}
              </button>
            )}
            {(item.canReject || item.notice === "confirm" || item.notice === "revised" || item.status === "pending") && (
              <button
                type="button"
                className="vs-msg-action-revise"
                disabled={busy}
                onClick={() => onRevise(item)}
              >
                {COPY.scoreReject}
              </button>
            )}
            {item.canDismiss !== false && (
              <button
                type="button"
                className="vs-msg-action-muted"
                disabled={busy}
                onClick={() => onDismiss(item)}
              >
                {COPY.scoreIgnore}
              </button>
            )}
            <button
              type="button"
              className="vs-msg-action-link"
              onClick={() => onOpenMatch(item)}
            >
              {COPY.scoreOpenMatch}
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
