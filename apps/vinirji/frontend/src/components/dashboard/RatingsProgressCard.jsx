import { useMemo, useState } from "react";
import useModalA11y from "../../hooks/useModalA11y";

function formatShortDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-CA"); // YYYY-MM-DD
}

function filterPoints(points, { mode, range, customFrom, customTo, byDate }) {
  let list = Array.isArray(points) ? [...points] : [];

  if (mode === "doubles") list = list.filter((p) => p.type !== "singles");
  if (mode === "singles") list = list.filter((p) => p.type === "singles");

  const now = Date.now();
  let fromMs = null;
  if (range === "year") fromMs = now - 365 * 86400000;
  if (range === "6m") fromMs = now - 182 * 86400000;
  if (range === "month") fromMs = now - 31 * 86400000;
  if (range === "custom") {
    if (customFrom) fromMs = new Date(customFrom).getTime();
    if (customTo) {
      const to = new Date(customTo);
      to.setHours(23, 59, 59, 999);
      list = list.filter((p) => new Date(p.date).getTime() <= to.getTime());
    }
  }
  if (fromMs != null && !Number.isNaN(fromMs)) {
    list = list.filter((p) => new Date(p.date).getTime() >= fromMs);
  }

  if (byDate) {
    const byDay = new Map();
    list.forEach((p) => {
      const key = formatShortDate(p.date);
      byDay.set(key, p);
    });
    list = [...byDay.values()].sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  return list;
}

function RatingChart({ points, height = 160, showLabels = false }) {
  const width = 520;
  const pad = { top: showLabels ? 28 : 12, right: 12, bottom: showLabels ? 48 : 18, left: 44 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  if (!points.length) {
    return (
      <div className="vs-rating-empty">
        No rating history yet. Play scored matches to build your progress.
      </div>
    );
  }

  const ratings = points.map((p) => p.rating);
  const minR = Math.min(...ratings);
  const maxR = Math.max(...ratings);
  const span = Math.max(20, maxR - minR);
  const yMin = minR - span * 0.08;
  const yMax = maxR + span * 0.08;

  const xAt = (i) => pad.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const yAt = (r) => pad.top + ((yMax - r) / (yMax - yMin)) * innerH;

  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xAt(i).toFixed(1)} ${yAt(p.rating).toFixed(1)}`)
    .join(" ");

  const highIdx = ratings.indexOf(Math.max(...ratings));
  const lowIdx = ratings.indexOf(Math.min(...ratings));
  const samePoint = highIdx === lowIdx || Math.abs(maxR - minR) < 0.01;
  const ticks = 4;
  const yTicks = Array.from({ length: ticks + 1 }, (_, i) => yMin + ((yMax - yMin) * i) / ticks);

  const labelY = (idx, offset = 10) => yAt(points[idx].rating) - offset;
  const clampX = (x) => Math.min(width - pad.right - 4, Math.max(pad.left + 4, x));

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="vs-rating-svg" role="img" aria-label="Ratings progress">
      {yTicks.map((tick) => {
        const y = yAt(tick);
        return (
          <g key={tick}>
            <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} className="vs-rating-grid" />
            {showLabels && (
              <text x={pad.left - 6} y={y + 3} textAnchor="end" className="vs-rating-axis">
                {Math.round(tick)}
              </text>
            )}
          </g>
        );
      })}
      <path d={path} className="vs-rating-line" fill="none" />
      {points.map((p, i) => (
        <circle key={`${p.date}-${i}`} cx={xAt(i)} cy={yAt(p.rating)} r={showLabels ? 4 : 2.5} className="vs-rating-dot">
          <title>{`${formatShortDate(p.date)} · ${p.rating}`}</title>
        </circle>
      ))}
      {showLabels && samePoint && (
        <text
          x={clampX(xAt(highIdx))}
          y={labelY(highIdx)}
          textAnchor="middle"
          className="vs-rating-current-label"
        >
          Current: {points[highIdx].rating}
        </text>
      )}
      {showLabels && !samePoint && (() => {
        const hx = xAt(highIdx);
        const lx = xAt(lowIdx);
        const closeX = Math.abs(hx - lx) < 72;
        const highAnchor = highIdx === 0 ? "start" : highIdx === points.length - 1 ? "end" : "middle";
        const lowAnchor = lowIdx === 0 ? "start" : lowIdx === points.length - 1 ? "end" : "middle";
        return (
          <>
            <text
              x={clampX(hx + (highIdx === 0 ? 14 : highIdx === points.length - 1 ? -14 : closeX ? -28 : 0))}
              y={labelY(highIdx)}
              textAnchor={closeX && highIdx !== 0 && highIdx !== points.length - 1 ? "end" : highAnchor}
              className="vs-rating-high-label"
            >
              High: {points[highIdx].rating}
            </text>
            <text
              x={clampX(lx + (lowIdx === 0 ? 14 : lowIdx === points.length - 1 ? -14 : closeX ? 28 : 0))}
              y={labelY(lowIdx, closeX ? 22 : 10)}
              textAnchor={closeX && lowIdx !== 0 && lowIdx !== points.length - 1 ? "start" : lowAnchor}
              className="vs-rating-low-label"
            >
              Low: {points[lowIdx].rating}
            </text>
          </>
        );
      })()}
      {showLabels && (
        <>
          {points.map((p, i) => (
            (i === 0 || i === points.length - 1 || i % Math.ceil(points.length / 6) === 0) ? (
              <text
                key={`x-${i}`}
                x={xAt(i)}
                y={height - 8}
                textAnchor="middle"
                className="vs-rating-axis"
                transform={`rotate(-55 ${xAt(i)} ${height - 8})`}
              >
                {formatShortDate(p.date)}
              </text>
            ) : null
          ))}
        </>
      )}
    </svg>
  );
}

export default function RatingsProgressCard({ ratingProgress }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("doubles"); // doubles | singles
  const [groupBy, setGroupBy] = useState("game"); // game | date
  const [range, setRange] = useState("all"); // all | year | 6m | month | custom
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const basePoints = ratingProgress?.points || [];
  const filtered = useMemo(
    () => filterPoints(basePoints, {
      mode,
      range,
      customFrom,
      customTo,
      byDate: groupBy === "date",
    }),
    [basePoints, mode, range, customFrom, customTo, groupBy],
  );

  const high = filtered.length ? Math.max(...filtered.map((p) => p.rating)) : ratingProgress?.high;
  const low = filtered.length ? Math.min(...filtered.map((p) => p.rating)) : ratingProgress?.low;
  const current = ratingProgress?.current;
  const titleId = "ratings-progress-modal-title";
  const panelRef = useModalA11y({
    open,
    onClose: () => setOpen(false),
    initialFocusSelector: ".vs-btn-secondary",
  });

  return (
    <>
      <button
        type="button"
        className="vs-rating-spark"
        onClick={() => setOpen(true)}
        title="Open ratings progress"
      >
        <div className="vs-rating-spark-head">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Ratings progress
          </span>
          <span className="text-[11px] text-[#15803d] font-semibold">Open</span>
        </div>
        <RatingChart points={filtered.length ? filtered : basePoints} height={88} />
        <div className="vs-rating-spark-meta">
          {high != null && low != null && high === low ? (
            <span>Current {current ?? high}</span>
          ) : (
            <>
              <span>High {high ?? "—"}</span>
              <span>Now {current ?? "—"}</span>
              <span>Low {low ?? "—"}</span>
            </>
          )}
        </div>
      </button>

      {open && (
        <div className="vs-modal-overlay" role="dialog" aria-modal="true" aria-labelledby={titleId}>
          <div className="vs-rating-modal" ref={panelRef}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 id={titleId} className="text-xl font-bold text-slate-900">Ratings progress</h2>
                <p className="text-sm text-slate-500 mt-1">From your scored matches (approximate trend).</p>
              </div>
              <button type="button" className="vs-btn-secondary" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>

            <div className="vs-rating-pills">
              <button
                type="button"
                className={mode === "doubles" && groupBy === "game" ? "is-active" : ""}
                onClick={() => { setMode("doubles"); setGroupBy("game"); }}
              >
                Doubles by game
              </button>
              <button
                type="button"
                className={mode === "doubles" && groupBy === "date" ? "is-active" : ""}
                onClick={() => { setMode("doubles"); setGroupBy("date"); }}
              >
                Doubles by date
              </button>
              <button
                type="button"
                className={mode === "singles" && groupBy === "game" ? "is-active" : ""}
                onClick={() => { setMode("singles"); setGroupBy("game"); }}
              >
                Singles by game
              </button>
              <button
                type="button"
                className={mode === "singles" && groupBy === "date" ? "is-active" : ""}
                onClick={() => { setMode("singles"); setGroupBy("date"); }}
              >
                Singles by date
              </button>
            </div>

            <div className="vs-rating-stats">
              <span className="vs-rating-stat high">↑ High: {high ?? "—"}</span>
              <span className="vs-rating-stat current">● Current: {current ?? "—"}</span>
              <span className="vs-rating-stat low">↓ Low: {low ?? "—"}</span>
            </div>

            <div className="vs-rating-ranges">
              {[
                ["all", "All time"],
                ["year", "Last year"],
                ["6m", "Last 6 months"],
                ["month", "Last month"],
                ["custom", "Custom"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={range === value ? "is-active" : ""}
                  onClick={() => setRange(value)}
                >
                  {label}
                </button>
              ))}
            </div>

            {range === "custom" && (
              <div className="vs-rating-custom">
                <label>
                  From
                  <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
                </label>
                <label>
                  To
                  <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
                </label>
              </div>
            )}

            <div className="mt-4">
              <RatingChart points={filtered} height={280} showLabels />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
