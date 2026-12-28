import { Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { COPY } from "./copy";
import { buildLeaguesUrl } from "../../utils/leaguesRoutes";
import { IconBell } from "../icons/Icons";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

const NAV_ITEMS = [
  { label: COPY.navHome, to: "/dashboard", stub: false },
  { label: COPY.navLadders, to: buildLeaguesUrl(), stub: false, events: true },
  { label: COPY.navTournaments, to: "/dashboard?view=tournaments", stub: false },
  { label: COPY.navLogMatch, stub: true },
  { label: COPY.navHelp, stub: true },
];

export default function AppShell({
  children,
  activeSubNav = "events",
  showSuccessBanner = false,
}) {
  const location = useLocation();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    fetch(`${API_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) setUser(data.user);
      })
      .catch(() => {});
  }, [location.pathname]);

  const isEventsActive = location.pathname === "/dashboard"
    && new URLSearchParams(location.search).get("view") === "leagues";

  return (
    <div className="vs-page">
      <header className="vs-nav">
        <div className="vs-nav-inner">
          <div className="flex items-center gap-6 min-w-0">
            <Link to="/dashboard" className="text-xl font-bold tracking-wider text-white shrink-0">
              {COPY.brand}
            </Link>
            <nav className="hidden md:flex items-center gap-5">
              {NAV_ITEMS.map((item) => {
                if (item.stub) {
                  return (
                    <span
                      key={item.label}
                      className="vs-nav-link-disabled"
                      title={COPY.navComingSoon}
                    >
                      {item.label}
                    </span>
                  );
                }
                const active = item.events ? isEventsActive : location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    className={active ? "vs-nav-link vs-nav-link-active" : "vs-nav-link"}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-300 shrink-0">
            <span className="hidden sm:inline">
              {COPY.welcomeUser(user?.firstName || user?.fullName || "Player")}
              {user?.playerId ? ` (${COPY.playerId(user.playerId)})` : ""}
            </span>
            <span className="vs-nav-bell" title={COPY.navComingSoon} aria-hidden="true">
              <IconBell size={18} />
            </span>
          </div>
        </div>
      </header>

      {showSuccessBanner && (
        <div className="vs-success-banner">{COPY.welcomeBanner}</div>
      )}

      <div className="vs-subnav">
        <div className="vs-subnav-inner">
          {user?.isAdmin && (
            <Link to={buildLeaguesUrl({ sub: "create" })} className="vs-subnav-link font-semibold">
              {COPY.scheduleEvent} ▾
            </Link>
          )}
          <Link
            to={buildLeaguesUrl()}
            className={activeSubNav === "events" ? "vs-subnav-link-active" : "vs-subnav-link"}
          >
            {COPY.upcomingEvents}
          </Link>
          <Link
            to={buildLeaguesUrl({ period: "past" })}
            className={activeSubNav === "past" ? "vs-subnav-link-active" : "vs-subnav-link"}
          >
            {COPY.pastEvents}
          </Link>
        </div>
      </div>

      <main className="vs-main">
        {children}
      </main>
    </div>
  );
}
