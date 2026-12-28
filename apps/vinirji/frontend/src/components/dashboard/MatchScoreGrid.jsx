import { useMemo, useState } from "react";
import { COPY } from "../vinisport/copy";
import TeamPlayerNames, { resolveWinnerSide } from "./TeamPlayerNames";

export const SCORE_INBOX_EVENT = "vinirji-score-inbox";

export function notifyScoreInbox() {
  window.dispatchEvent(new Event(SCORE_INBOX_EVENT));
}

function teamAvgRating(players = []) {
  const rated = players.filter((p) => p.rating != null && !Number.isNaN(Number(p.rating)));
  if (!rated.length) return null;
  return rated.reduce((sum, p) => sum + Number(p.rating), 0) / rated.length;
}

function ratingBiasLabel(homePlayers, awayPlayers) {
  const home = teamAvgRating(homePlayers);
  const away = teamAvgRating(awayPlayers);
  if (home == null || away == null) return COPY.ratingEven;
  const diff = Math.abs(home - away);
  if (diff < 8) return COPY.ratingEven;
  return home > away
    ? `${home.toFixed(1)} - ${away.toFixed(1)}`
    : `${away.toFixed(1)} - ${home.toFixed(1)}`;
}

export default function MatchScoreGrid({
  match,
  canEnterScores,
  canProposeScores,
  gameLabel,
  onSubmit,
  onConfirm,
  onDismiss,
}) {
  const proposal = match.scoreProposal || {};
  const pending = proposal.status === "pending" || proposal.status === "rejected";
  const displayHome = pending
    ? (proposal.proposedHomeSets?.[0] ?? "")
    : match.homeSets?.[0];
  const displayAway = pending
    ? (proposal.proposedAwaySets?.[0] ?? "")
    : match.awaySets?.[0];
  const [homeScore, setHomeScore] = useState(displayHome != null && displayHome !== "" ? String(displayHome) : "");
  const [awayScore, setAwayScore] = useState(displayAway != null && displayAway !== "" ? String(displayAway) : "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [revising, setRevising] = useState(false);
  const [ignoredLocal, setIgnoredLocal] = useState(false);
  const [flash, setFlash] = useState("");
  const completed = match.status === "completed";
  const ignored = Boolean(proposal.ignoredByViewer) || ignoredLocal;
  const canEdit = !completed && (Boolean(canEnterScores) || Boolean(canProposeScores));
  const isReadOnly = !canEdit;
  const bias = useMemo(
    () => ratingBiasLabel(match.homePlayers, match.awayPlayers),
    [match.homePlayers, match.awayPlayers],
  );
  const winnerSide = useMemo(() => {
    if (!completed) return null;
    return resolveWinnerSide(displayHome, displayAway);
  }, [completed, displayHome, displayAway]);

  const parseScores = () => {
    const h = String(homeScore ?? "").trim();
    const a = String(awayScore ?? "").trim();
    if (h === "" || a === "") {
      return { error: COPY.scoreSetRequired };
    }
    const home = Number(h);
    const away = Number(a);
    if (!Number.isInteger(home) || !Number.isInteger(away) || home < 0 || away < 0) {
      return { error: COPY.scoreSetInvalid };
    }
    return { home, away };
  };

  const run = async (fn) => {
    setSaving(true);
    setError("");
    try {
      await fn();
      notifyScoreInbox();
    } catch (err) {
      setError(err.message || COPY.scoreSubmitFailed);
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const sendScores = async () => {
    const parsed = parseScores();
    if (parsed.error) {
      setError(parsed.error);
      return;
    }
    try {
      await run(() => onSubmit({
        homeSets: [parsed.home],
        awaySets: [parsed.away],
      }));
      setRevising(false);
      setFlash("sent");
    } catch {
      // error already set
    }
  };

  const handleIgnore = async () => {
    setIgnoredLocal(true);
    setRevising(false);
    setFlash("ignored");
    setError("");
    try {
      await onDismiss();
      notifyScoreInbox();
    } catch (err) {
      setIgnoredLocal(false);
      setFlash("");
      setError(err.message || COPY.scoreSubmitFailed);
    }
  };

  const handleConfirm = async () => {
    setFlash("confirmed");
    try {
      await run(onConfirm);
    } catch {
      setFlash("");
    }
  };

  const statusLabel = completed
    ? COPY.scoreSubmitted
    : ignored
      ? COPY.scoreYouIgnored
      : flash === "sent"
        ? COPY.scoreRevisionRequested
        : proposal.waitingOnOtherTeam
          ? COPY.scoreWaitingOtherTeam
          : proposal.status === "pending"
            ? COPY.scoreAwaitingConfirm
            : proposal.status === "rejected"
              ? COPY.scoreRevisionRequested
              : "";

  const showPendingActions = pending && !ignored && !revising
    && (proposal.canConfirm || proposal.canReject || proposal.canDismiss);
  const showSend = canEdit && !completed && !ignored && !pending && !revising;

  return (
    <div className={`vs-matchup-row ${completed ? "is-done" : ""} ${pending && !ignored ? "is-pending" : ""}`}>
      <div className="vs-matchup-meta">
        <div className="font-bold text-slate-900">{gameLabel}</div>
        <div className="vs-matchup-bias">{bias}</div>
        {statusLabel && (
          <div className={`text-[11px] font-semibold ${completed || flash === "confirmed" ? "text-[#15803d]" : "text-black"}`}>
            {statusLabel}
          </div>
        )}
      </div>

      <div className="vs-matchup-teams">
        <div className="vs-matchup-team">
          <TeamPlayerNames
            players={match.homePlayers}
            sideLabel="#1."
            layout="stacked"
            won={winnerSide === "home"}
          />
          <input
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            className="vs-matchup-score"
            value={homeScore}
            disabled={(isReadOnly || ignored) && !revising}
            aria-label={COPY.teamOneScore}
            onChange={(event) => setHomeScore(event.target.value)}
          />
        </div>

        <div className="vs-matchup-team">
          <TeamPlayerNames
            players={match.awayPlayers}
            sideLabel="#2."
            layout="stacked"
            won={winnerSide === "away"}
          />
          <input
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            className="vs-matchup-score"
            value={awayScore}
            disabled={(isReadOnly || ignored) && !revising}
            aria-label={COPY.teamTwoScore}
            onChange={(event) => setAwayScore(event.target.value)}
          />
        </div>
      </div>

      {ignored && (
        <div className="vs-matchup-flash is-ignored">{COPY.scoreYouIgnored}</div>
      )}

      {flash === "confirmed" && !ignored && (
        <div className="vs-matchup-flash is-ok">{COPY.scoreConfirmHint}</div>
      )}

      {proposal.waitingOnOtherTeam && !ignored && !completed && (
        <div className="vs-matchup-flash is-pending-hint">
          <p>{COPY.scoreContactAdmin}</p>
        </div>
      )}

      {showSend && (
        <div className="vs-matchup-actions">
          <button type="button" className="vs-score-action vs-score-action-yes" disabled={saving} onClick={sendScores}>
            {saving ? COPY.submittingScore : COPY.scoreSend}
          </button>
        </div>
      )}

      {revising && !ignored && (
        <div className="vs-matchup-flash is-revise">
          <p className="mb-2">{COPY.scoreReviseHint}</p>
          <div className="vs-matchup-actions">
            <button type="button" className="vs-score-action vs-score-action-yes" disabled={saving} onClick={sendScores}>
              {saving ? COPY.submittingScore : COPY.scoreSend}
            </button>
            <button type="button" className="vs-score-action" disabled={saving} onClick={() => setRevising(false)}>
              {COPY.scoreConfirmNo}
            </button>
          </div>
        </div>
      )}

      {showPendingActions && (
        <div className="vs-matchup-actions">
          {proposal.canConfirm && (
            <button
              type="button"
              className="vs-score-action vs-score-action-yes"
              disabled={saving}
              onClick={handleConfirm}
            >
              {COPY.scoreConfirmYes}
            </button>
          )}
          {proposal.canReject && (
            <button
              type="button"
              className="vs-score-action vs-score-action-no"
              disabled={saving}
              onClick={() => {
                setError("");
                setRevising(true);
              }}
            >
              {COPY.scoreReject}
            </button>
          )}
          {proposal.canDismiss && (
            <button
              type="button"
              className="vs-score-action"
              disabled={saving}
              onClick={handleIgnore}
            >
              {COPY.scoreIgnore}
            </button>
          )}
        </div>
      )}

      {error && (
        <p className="vs-matchup-flash text-black bg-white border-black" role="alert">{error}</p>
      )}
    </div>
  );
}
