import { buildCategoryMatrix, EVENT_CODE_LABELS, eventCodeLabel } from "../../utils/tournamentEvents";

/**
 * TournamentSoftware-style category × event-code matrix.
 * Green category pills on the left; white bordered code chips (MS/WS/…) on the right.
 * No entry counts inside cells (CEO reference). Counts stay in the title tooltip only.
 */
export default function TournamentCategoryGrid({
  events = [],
  selectedIds = null,
  onSelectEvent,
  onToggleEvent,
  selectable = false,
  showCounts = false,
  showHeaderCodes = false,
  showLegend = true,
}) {
  const matrix = buildCategoryMatrix(events);
  if (!matrix.rows.length) {
    return <p className="text-sm text-zinc-500">No events published yet.</p>;
  }

  const selected = selectedIds instanceof Set ? selectedIds : new Set(selectedIds || []);
  const colTemplate = `minmax(4.5rem, max-content) repeat(${matrix.codes.length}, 2.75rem)`;
  const usedCodes = matrix.codes;

  return (
    <div className="ts-matrix-wrap space-y-3">
      <div className="ts-matrix">
        {showHeaderCodes && (
          <div className="ts-matrix-head" style={{ gridTemplateColumns: colTemplate }}>
            <div className="ts-matrix-corner" />
            {matrix.codes.map((code) => (
              <div
                key={code}
                className="ts-matrix-code"
                title={`${code} — ${eventCodeLabel(code)}`}
              >
                {code}
              </div>
            ))}
          </div>
        )}

        {matrix.rows.map((row) => (
          <div
            key={row.category}
            className="ts-matrix-row"
            style={{ gridTemplateColumns: colTemplate }}
          >
            <div className="ts-pill-wrap">
              <span className="ts-pill" title={row.category}>
                {row.categoryMain || row.category}
              </span>
              {row.categorySub ? (
                <span className="ts-pill-sub">{row.categorySub}</span>
              ) : null}
            </div>
            {row.cells.map((cell, idx) => {
              const code = matrix.codes[idx];
              if (!cell) {
                return <div key={`${row.category}-${code}`} className="ts-cell ts-cell-empty" aria-hidden="true" />;
              }
              const id = String(cell.id);
              const isSelected = selected.has(id);
              const count = cell.joinedCount ?? cell.joinedUsers?.length ?? 0;
              const Comp = selectable || onSelectEvent || onToggleEvent ? "button" : "div";
              const codeLabel = eventCodeLabel(cell.code || code);
              return (
                <Comp
                  key={id}
                  type={Comp === "button" ? "button" : undefined}
                  className={`ts-cell ${isSelected ? "ts-cell-selected" : ""}`}
                  onClick={() => {
                    if (selectable && onToggleEvent) onToggleEvent(cell);
                    else if (onSelectEvent) onSelectEvent(cell);
                  }}
                  title={`${cell.displayName || cell.leagueName || cell.name} (${codeLabel})${showCounts || count != null ? ` · ${count} entries` : ""}`}
                >
                  <span className="ts-cell-code">{cell.code || code}</span>
                  {showCounts ? <span className="ts-cell-count">{count}</span> : null}
                </Comp>
              );
            })}
          </div>
        ))}
      </div>

      {showLegend && usedCodes.length > 0 && (
        <div className="ts-code-legend" aria-label="Event code meanings">
          {usedCodes.map((code) => (
            <span key={code} className="ts-code-legend-item">
              <strong>{code}</strong> {EVENT_CODE_LABELS[code] || code}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
