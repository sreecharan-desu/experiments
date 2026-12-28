export function DashboardPanel({ title, subtitle, children, action }) {
  return (
    <section className="vs-detail-card vs-dash-panel mb-6 w-full max-w-none">
      <div className="vs-dash-header">
        <div>
          <h1 className="vs-dash-heading">{title}</h1>
          {subtitle && <p className="vs-dash-subtitle">{subtitle}</p>}
        </div>
        {action && <div className="vs-dash-header-actions">{action}</div>}
      </div>
      {children}
    </section>
  );
}

export function DashboardSection({ title, children, className = "" }) {
  return (
    <section className={`vs-dash-section ${className}`.trim()}>
      {title && <h2 className="vs-dash-section-title">{title}</h2>}
      {children}
    </section>
  );
}

export function StatCard({ label, value, tone = "default" }) {
  const toneClass = {
    default: "text-slate-900",
    blue: "text-[#16a34a]",
    green: "text-[#16a34a]",
    red: "text-black",
    amber: "text-[#15803d]",
  }[tone] || "text-slate-900";

  return (
    <div className="vs-info-item">
      <dt className="vs-info-label">{label}</dt>
      <dd className={`vs-info-value text-2xl ${toneClass}`}>{value}</dd>
    </div>
  );
}

export function ActivityList({ items, emptyTitle, emptyMessage, compact = false, widget = false }) {
  if (!items?.length) {
    if (widget) {
      return (
        <div className="vs-dash-widget-empty">
          <h3 className="vs-state-title">{emptyTitle}</h3>
          {emptyMessage && <p className="vs-state-message">{emptyMessage}</p>}
        </div>
      );
    }

    return (
      <div className={`vs-state-card vs-state-empty ${compact ? "py-6 my-0" : "py-8"}`}>
        <h2 className="vs-state-title">{emptyTitle}</h2>
        {emptyMessage && <p className="vs-state-message">{emptyMessage}</p>}
      </div>
    );
  }

  return (
    <div className={`vs-activity-list${widget ? " vs-activity-list--widget" : ""}`}>
      {items.map((item) => (
        <div key={item.id} className="vs-activity-item">
          <div className="vs-activity-item-title">{item.title}</div>
          {item.subtitle && <div className="vs-activity-item-sub">{item.subtitle}</div>}
          {item.meta && <div className="vs-activity-item-meta">{item.meta}</div>}
        </div>
      ))}
    </div>
  );
}
