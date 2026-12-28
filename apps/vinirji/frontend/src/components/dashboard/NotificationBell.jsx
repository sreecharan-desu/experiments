import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { COPY } from "../vinisport/copy";
import { buildLeaguesUrl } from "../../utils/leaguesRoutes";
import { SCORE_INBOX_EVENT } from "./MatchScoreGrid";
import { TeamScoreLine } from "./TeamPlayerNames";
import ScoreInboxCard from "./ScoreInboxCard";
import useModalA11y from "../../hooks/useModalA11y";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";
const READ_KEY = "vinirji-notification-read";
const PAGE_SIZE = 12;

function loadReadIds() {
  try {
    const raw = localStorage.getItem(READ_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveReadIds(ids) {
  try {
    localStorage.setItem(READ_KEY, JSON.stringify([...ids]));
  } catch {
    // ignore
  }
}

function formatDateTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  const datePart = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });
  const timePart = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${datePart}, ${timePart}`;
}

function hasScore(item) {
  return item.team1Score != null && item.team2Score != null;
}

function scoreItemKey(item) {
  return `${item.eventId}-${item.matchKey}`;
}

function NotificationScoreCard({ item }) {
  if (!hasScore(item)) return null;
  const team1Won = Number(item.team1Score) > Number(item.team2Score);
  const team2Won = Number(item.team2Score) > Number(item.team1Score);
  return (
    <div className="vs-notify-score-card" aria-label={COPY.notificationScoreLabel(item.team1Score, item.team2Score)}>
      <p className="vs-notify-score-match">{item.matchLabel}</p>
      <div className="vs-notify-score-grid">
        <TeamScoreLine
          side="#1"
          label={item.team1}
          score={item.team1Score}
          won={team1Won}
        />
        <TeamScoreLine
          side="#2"
          label={item.team2}
          score={item.team2Score}
          won={team2Won}
        />
      </div>
    </div>
  );
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const scrollRef = useRef(null);
  const loadingMoreRef = useRef(false);

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [scoreItems, setScoreItems] = useState([]);
  const [readIds, setReadIds] = useState(loadReadIds);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [errorKey, setErrorKey] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const [revisingKey, setRevisingKey] = useState("");
  const [reviseHome, setReviseHome] = useState("");
  const [reviseAway, setReviseAway] = useState("");

  const fetchPage = useCallback(async (pageNum, { append = false } = {}) => {
    const token = localStorage.getItem("token");
    if (!token) return;

    if (append) {
      setLoadingMore(true);
      loadingMoreRef.current = true;
    } else {
      setLoading(true);
    }

    try {
      const response = await fetch(
        `${API_URL}/api/events/inbox/notifications?page=${pageNum}&limit=${PAGE_SIZE}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const data = response.ok ? await response.json() : { items: [], hasMore: false };

      setItems((current) => (
        append ? [...current, ...(data.items || [])] : (data.items || [])
      ));
      setHasMore(Boolean(data.hasMore));
      setPage(pageNum);
    } catch {
      if (!append) setItems([]);
      setHasMore(false);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      loadingMoreRef.current = false;
    }
  }, []);

  const loadScoreInbox = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const response = await fetch(`${API_URL}/api/events/inbox/scores`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = response.ok ? await response.json() : { items: [] };
      setScoreItems(data.items || []);
    } catch {
      setScoreItems([]);
    }
  }, []);

  const refreshAll = useCallback(() => {
    fetchPage(1, { append: false });
    loadScoreInbox();
  }, [fetchPage, loadScoreInbox]);

  useEffect(() => {
    refreshAll();
    const timer = window.setInterval(refreshAll, 20000);
    const onRefresh = () => refreshAll();
    window.addEventListener(SCORE_INBOX_EVENT, onRefresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(SCORE_INBOX_EVENT, onRefresh);
    };
  }, [refreshAll]);

  const closeModal = useCallback(() => setOpen(false), []);
  const titleId = "notification-modal-title";
  const panelRef = useModalA11y({
    open,
    onClose: closeModal,
    initialFocusSelector: ".vs-notify-modal-close",
  });

  const unreadCount = items.filter((item) => !readIds.has(item.id)).length;
  const badgeCount = unreadCount + scoreItems.length;

  const timestampForScoreItem = useCallback((scoreItem) => {
    const iso = scoreItem.createdAt
      || items.find(
        (entry) => entry.eventId === scoreItem.eventId && entry.matchKey === scoreItem.matchKey,
      )?.createdAt
      || new Date().toISOString();
    return { iso, label: formatDateTime(iso) };
  }, [items]);

  const markAllRead = () => {
    setReadIds((current) => {
      const merged = new Set(current);
      items.forEach((item) => merged.add(item.id));
      saveReadIds(merged);
      return merged;
    });
  };

  const markRead = (id) => {
    setReadIds((current) => {
      if (current.has(id)) return current;
      const next = new Set(current);
      next.add(id);
      saveReadIds(next);
      return next;
    });
  };

  const toggleOpen = () => {
    setOpen((value) => {
      const next = !value;
      if (next) {
        refreshAll();
        markAllRead();
      }
      return next;
    });
  };

  const openItem = (item) => {
    markRead(item.id);
    setOpen(false);
    navigate(buildLeaguesUrl({ eventId: item.eventId, sub: "matches" }));
  };

  const openScoreMatch = (item) => {
    setOpen(false);
    navigate(buildLeaguesUrl({ eventId: item.eventId, sub: "matches" }));
  };

  const loadMore = () => {
    if (loadingMoreRef.current || !hasMore) return;
    fetchPage(page + 1, { append: true });
  };

  const onScroll = () => {
    const node = scrollRef.current;
    if (!node || loadingMoreRef.current || !hasMore) return;
    const remaining = node.scrollHeight - node.scrollTop - node.clientHeight;
    if (remaining < 80) loadMore();
  };

  const postScoreAction = async (item, action, body) => {
    const token = localStorage.getItem("token");
    const key = scoreItemKey(item);
    setError("");
    setErrorKey("");
    setBusyKey(key);
    if (action === "dismiss") {
      setScoreItems((current) => current.filter((row) => scoreItemKey(row) !== key));
    }
    try {
      const response = await fetch(
        `${API_URL}/api/events/${item.eventId}/matches/${item.matchKey}/score${action ? `/${action}` : ""}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: body ? JSON.stringify(body) : JSON.stringify({}),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Action failed");
      setRevisingKey("");
      setScoreItems((current) => current.filter((row) => scoreItemKey(row) !== key));
      window.dispatchEvent(new Event(SCORE_INBOX_EVENT));
      await refreshAll();
    } catch (err) {
      setError(err.message || COPY.scoreSubmitFailed);
      setErrorKey(key);
    } finally {
      setBusyKey("");
    }
  };

  const startRevise = (item) => {
    setError("");
    setErrorKey("");
    setRevisingKey(scoreItemKey(item));
    setReviseHome(item.team1Score != null ? String(item.team1Score) : "");
    setReviseAway(item.team2Score != null ? String(item.team2Score) : "");
  };

  const sendRevise = (item) => {
    const home = Number(String(reviseHome).trim());
    const away = Number(String(reviseAway).trim());
    if (!Number.isInteger(home) || !Number.isInteger(away) || home < 0 || away < 0) {
      setError(COPY.scoreSetInvalid);
      setErrorKey(scoreItemKey(item));
      return;
    }
    return postScoreAction(item, "", { homeSets: [home], awaySets: [away] });
  };

  const pendingMatchKeys = new Set(scoreItems.map(scoreItemKey));
  const feedItems = items.filter(
    (item) => !pendingMatchKeys.has(`${item.eventId}-${item.matchKey}`),
  );

  const modal = open ? createPortal(
    <div className="vs-notify-overlay" role="presentation" onClick={closeModal}>
      <div
        className="vs-notify-modal"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="vs-notify-modal-head">
          <div>
            <h2 id={titleId} className="vs-notify-modal-title">{COPY.notificationTitle}</h2>
            <p className="vs-notify-modal-sub">{COPY.notificationToday}</p>
          </div>
          <button
            type="button"
            className="vs-notify-modal-close"
            aria-label={COPY.notificationClose}
            onClick={closeModal}
          >
            ×
          </button>
        </header>

        <div
          ref={scrollRef}
          className="vs-notify-modal-body"
          onScroll={onScroll}
        >
          {loading && !items.length && !scoreItems.length && (
            <p className="vs-notify-empty">{COPY.notificationLoading}</p>
          )}

          {!loading && !items.length && !scoreItems.length && (
            <div className="vs-notify-empty-block">
              <p className="vs-notify-empty">{COPY.notificationEmpty}</p>
              <p className="vs-notify-empty-hint">{COPY.notificationEmptyHint}</p>
            </div>
          )}

          {scoreItems.length > 0 && (
            <section className="vs-notify-pending" aria-label={COPY.notificationActionNeeded}>
              <p className="vs-notify-section-label">{COPY.notificationActionNeeded}</p>
              <ul className="vs-notify-pending-list">
                {scoreItems.map((item) => {
                  const stamp = timestampForScoreItem(item);
                  return (
                  <ScoreInboxCard
                    key={scoreItemKey(item)}
                    item={item}
                    itemKey={scoreItemKey}
                    formattedAt={stamp.label}
                    isoAt={stamp.iso}
                    busyKey={busyKey}
                    revisingKey={revisingKey}
                    reviseHome={reviseHome}
                    reviseAway={reviseAway}
                    itemError={errorKey === scoreItemKey(item) ? error : ""}
                    onReviseHomeChange={setReviseHome}
                    onReviseAwayChange={setReviseAway}
                    onConfirm={(row) => postScoreAction(row, "confirm")}
                    onRevise={startRevise}
                    onSendRevise={sendRevise}
                    onDismiss={(row) => postScoreAction(row, "dismiss")}
                    onOpenMatch={openScoreMatch}
                    onCancelRevise={() => {
                      setRevisingKey("");
                      setError("");
                      setErrorKey("");
                    }}
                  />
                  );
                })}
              </ul>
            </section>
          )}

          {feedItems.length > 0 && (
            <ul className="vs-notify-feed">
              {feedItems.map((item) => {
                const unread = !readIds.has(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`vs-notify-feed-item${unread ? " is-unread" : ""}${item.actionable ? " is-action" : ""}`}
                      onClick={() => openItem(item)}
                    >
                      <div className="vs-notify-feed-top">
                        <span className="vs-notify-feed-title">{item.title}</span>
                        <time className="vs-notify-feed-time" dateTime={item.createdAt}>
                          {formatDateTime(item.createdAt)}
                        </time>
                      </div>
                      {item.body && (
                        <span className="vs-notify-feed-body">{item.body}</span>
                      )}
                      <NotificationScoreCard item={item} />
                      {item.eventName && (
                        <span className="vs-notify-feed-event">{item.eventName}</span>
                      )}
                      {item.actionable && (
                        <span className="vs-notify-feed-tag">{COPY.notificationActionNeeded}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {loadingMore && (
            <p className="vs-notify-load-more">{COPY.notificationLoading}</p>
          )}

          {!loadingMore && hasMore && feedItems.length > 0 && (
            <button type="button" className="vs-notify-load-btn" onClick={loadMore}>
              {COPY.notificationLoadMore}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  ) : null;

  return (
    <>
      <button
        type="button"
        className="vs-notify-btn"
        aria-label={COPY.notificationBellLabel(badgeCount)}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={toggleOpen}
      >
        <svg className="vs-notify-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3a5 5 0 0 0-5 5v2.1c0 .5-.2 1-.5 1.4L5.2 13.5A1 1 0 0 0 6 15h12a1 1 0 0 0 .8-1.5l-1.3-2c-.3-.4-.5-.9-.5-1.4V8a5 5 0 0 0-5-5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M10 17a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        {badgeCount > 0 && (
          <span className={`vs-notify-badge${badgeCount > 0 ? " is-pulse" : ""}`} aria-hidden="true">
            {badgeCount > 99 ? "99+" : badgeCount}
          </span>
        )}
      </button>
      {modal}
    </>
  );
}
