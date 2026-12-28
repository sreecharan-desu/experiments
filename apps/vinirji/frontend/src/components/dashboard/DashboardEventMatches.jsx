import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { LoadingState, DataUnavailable } from "../vinisport/DataState";
import { COPY } from "../vinisport/copy";
import EventDetailsCard from "./EventDetailsCard";
import EventRoundNav from "./EventRoundNav";
import CourtMatchCard from "./CourtMatchCard";
import RestingPlayersPanel from "./RestingPlayersPanel";
import GroupStandingsTable from "./GroupStandingsTable";
import IndividualResultsTable from "./IndividualResultsTable";
import EventTeamLeaderboard from "./EventTeamLeaderboard";
import { notifyScoreInbox } from "./MatchScoreGrid";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

export default function DashboardEventMatches({ eventId }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const round = Number(searchParams.get("round")) || null;

  const [event, setEvent] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [goLiveBusy, setGoLiveBusy] = useState(false);
  const [goLiveError, setGoLiveError] = useState("");
  const [confirmGoLive, setConfirmGoLive] = useState(false);

  const loadData = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/signin");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const headers = { Authorization: `Bearer ${token}` };
      const eventRes = await fetch(`${API_URL}/api/events/${eventId}`, { headers });
      const eventData = await eventRes.json();
      if (!eventRes.ok || !eventData?.event) {
        throw new Error(eventData?.message || "Failed to load event");
      }

      const activeRound = round || eventData.event.currentRound || 1;
      const scheduleRes = await fetch(
        `${API_URL}/api/events/${eventId}/schedule?round=${activeRound}`,
        { headers },
      );
      const scheduleData = await scheduleRes.json();
      if (!scheduleRes.ok) {
        throw new Error(scheduleData?.message || "Failed to load schedule");
      }

      setEvent(eventData.event);
      setSchedule(scheduleData.schedule);
    } catch (err) {
      setError(err.message || "Unable to load matches");
      setEvent(null);
      setSchedule(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [eventId, round, navigate]);

  // Refresh countdown while waiting to start
  useEffect(() => {
    if (!schedule || schedule.eventStarted || schedule.eventCompleted) return undefined;
    const timer = window.setInterval(() => {
      loadData();
    }, 30000);
    return () => window.clearInterval(timer);
  }, [schedule?.eventStarted, schedule?.eventCompleted, eventId, round]);

  const postScore = async (matchKey, path, body) => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_URL}/api/events/${eventId}/matches/${matchKey}/${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data?.message || "Failed to update score");
    setEvent(data.event);
    setSchedule(data.schedule);
    notifyScoreInbox();
  };

  const startEventNow = async () => {
    const token = localStorage.getItem("token");
    setGoLiveBusy(true);
    setGoLiveError("");
    try {
      const response = await fetch(`${API_URL}/api/events/${eventId}/go-live`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || COPY.goLiveFailed);
      setEvent(data.event);
      setSchedule(data.schedule);
      setConfirmGoLive(false);
      notifyScoreInbox();
    } catch (err) {
      setGoLiveError(err.message || COPY.goLiveFailed);
    } finally {
      setGoLiveBusy(false);
    }
  };

  if (loading) return <LoadingState message={COPY.loadingSchedule} />;

  if (!event || !schedule) {
    return (
      <DataUnavailable
        title="Schedule unavailable"
        message={error || COPY.matchesNotGenerated}
        onRetry={loadData}
      />
    );
  }

  const activeRound = schedule.round;
  const scoringLocked = Boolean(schedule.scoringNotOpenYet);

  return (
    <div className="vs-event-detail">
      <EventDetailsCard event={event} activeSub="matches" />

      <EventRoundNav
        eventId={eventId}
        currentRound={schedule.currentRound}
        totalRounds={schedule.totalRounds}
        activeRound={activeRound}
      />

      {schedule.statusLine && (
        <p className={`vs-schedule-status${scoringLocked ? " is-waiting" : ""}`}>
          {schedule.statusLine}
        </p>
      )}

      {scoringLocked && (
        <div className="vs-score-gate" role="status">
          <p className="vs-score-gate-title">{COPY.scoreNotOpenYet}</p>
          <p className="vs-score-gate-hint">{COPY.scoreNotOpenYetHint}</p>
          {Boolean(event?.canManage) && schedule.canGoLive && !confirmGoLive && (
            <button
              type="button"
              className="vs-score-gate-action"
              disabled={goLiveBusy}
              onClick={() => setConfirmGoLive(true)}
            >
              {COPY.goLiveButton}
            </button>
          )}
          {confirmGoLive && (
            <div className="vs-score-gate-confirm">
              <p className="vs-score-gate-title">{COPY.goLiveTitle}</p>
              <p className="vs-score-gate-hint">{COPY.goLiveBody}</p>
              {goLiveError && (
                <p className="vs-score-gate-error" role="alert">{goLiveError}</p>
              )}
              <div className="vs-score-gate-actions">
                <button
                  type="button"
                  className="vs-score-gate-action"
                  disabled={goLiveBusy}
                  onClick={startEventNow}
                >
                  {goLiveBusy ? COPY.goLiveBusy : COPY.goLiveConfirm}
                </button>
                <button
                  type="button"
                  className="vs-score-gate-cancel"
                  disabled={goLiveBusy}
                  onClick={() => {
                    setConfirmGoLive(false);
                    setGoLiveError("");
                  }}
                >
                  {COPY.goLiveCancel}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <IndividualResultsTable individualResults={schedule.individualResults} />

      <EventTeamLeaderboard teamLeaderboard={schedule.teamLeaderboard} />

      <div className="space-y-4 mb-6">
        {(() => {
          const groups = new Map();
          (schedule.courts || []).forEach((court) => {
            const key = court.match?.groupName
              ? `g-${court.match.groupName}`
              : `c-${court.courtNumber}`;
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(court);
          });
          return [...groups.values()].map((courts) => (
            <CourtMatchCard
              key={`${courts[0].match?.groupName || "court"}-${courts[0].courtNumber}`}
              courts={courts}
              canEnterScores={!scoringLocked && schedule.canEnterScores}
              canProposeScores={!scoringLocked && schedule.canProposeScores}
              isAdmin={Boolean(event?.canManage)}
              onSubmitScore={(matchKey, scores) => postScore(matchKey, "score", scores)}
              onConfirmScore={(matchKey) => postScore(matchKey, "score/confirm")}
              onRejectScore={(matchKey) => postScore(matchKey, "score/reject")}
              onDismissScore={(matchKey) => postScore(matchKey, "score/dismiss")}
            />
          ));
        })()}
      </div>

      <RestingPlayersPanel round={activeRound} players={schedule.restingPlayers} />
      <GroupStandingsTable
        standings={schedule.standings}
        standingsByGroup={schedule.standingsByGroup}
      />
    </div>
  );
}
