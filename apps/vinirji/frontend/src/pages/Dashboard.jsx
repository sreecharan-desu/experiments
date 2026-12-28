import { useLocation, useNavigate, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Country, State } from "country-state-city";
import DashboardLaddersSection from "../components/dashboard/DashboardLaddersSection";
import DashboardTournamentsSection from "../components/tournaments/DashboardTournamentsSection";
import NotificationBell from "../components/dashboard/NotificationBell";
import DashboardHomeSection, {
  ProfileStatisticsSection,
} from "../components/dashboard/DashboardHomeSection";
import { buildLeaguesUrl } from "../utils/leaguesRoutes";
import { buildTournamentsUrl } from "../utils/tournamentsRoutes";
import { COPY } from "../components/vinisport/copy";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

const userDisplayName = (user) => {
  const full = String(user?.fullName || "").trim();
  if (full) return full;
  const parts = [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim();
  return parts || user?.firstName || "Player";
};

const userInitials = (user) => {
  const name = userDisplayName(user);
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};


const SIDEBAR_KEY = "vinirji-sidebar-state";

function loadSidebarCollapsed() {
  try {
    const raw = localStorage.getItem(SIDEBAR_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Boolean(parsed?.collapsed);
  } catch {
    return false;
  }
}

const Logo = () => (
  <Link to="/dashboard" className="vs-dash-logo">
    <svg width="22" height="22" viewBox="0 0 26 26" fill="none" aria-hidden="true">
      <circle cx="13" cy="13" r="12" stroke="currentColor" strokeWidth="2" />
      <circle cx="13" cy="13" r="6" fill="currentColor" />
      <path d="M13 8v10M8 13h10" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
    <span>{COPY.brand}</span>
  </Link>
);

const SideIcon = ({ name }) => {
  if (name === "home") {
    return (
      <svg className="vs-dash-side-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M3.5 8.5 10 3.5l6.5 5V16a1 1 0 0 1-1 1h-4v-4.5H8.5V17H4a1 1 0 0 1-1-1V8.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "events" || name === "ladders") {
    return (
      <svg className="vs-dash-side-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M4 4.5h12v11H4v-11Zm0 0V3M16 4.5V3M4 8h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "tournaments") {
    return (
      <svg className="vs-dash-side-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M6 3.5h8v4a4 4 0 0 1-8 0v-4ZM4 5.5H2.5A1.5 1.5 0 0 0 1 7v1a3 3 0 0 0 3 3h2M14 11h2a3 3 0 0 0 3-3V7a1.5 1.5 0 0 0-1.5-1.5H16M10 11.5v4M7 16.5h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg className="vs-dash-side-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
};

const SideNavItem = ({ icon, label, active, collapsed, onClick, href }) => {
  const className = `vs-dash-side-link${active ? " is-active" : ""}`;
  const currentProps = active ? { "aria-current": "page" } : {};
  const content = (
    <>
      <SideIcon name={icon} />
      {!collapsed && <span className="vs-dash-side-text">{label}</span>}
    </>
  );
  if (href) {
    return (
      <Link
        to={href}
        className={className}
        aria-label={label}
        title={collapsed ? label : undefined}
        onClick={onClick}
        {...currentProps}
      >
        {content}
      </Link>
    );
  }
  return (
    <button type="button" className={className} aria-label={label} title={collapsed ? label : undefined} onClick={onClick} {...currentProps}>
      {content}
    </button>
  );
};

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => loadSidebarCollapsed());
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("dashboard");
  const [leagueDetails, setLeagueDetails] = useState({
    leagueName: "",
    organizerClub: "",
    sport: "badminton",
    type: "doubles",
    region: "",
    location: "",
    courts: "",
    registrationStartDate: "",
    registrationEndDate: "",
    tournamentStartDate: "",
    tournamentEndDate: "",
    eventDateTime: "",
    entryFee: "",
  });
  const [leagues, setLeagues] = useState([]);
  const [leagueError, setLeagueError] = useState("");
  const [joiningLeagueId, setJoiningLeagueId] = useState("");
  const [showUpdateForm, setShowUpdateForm] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [updateSuccess, setUpdateSuccess] = useState("");
  const [profileDetails, setProfileDetails] = useState({
    fullName: "",
    gender: "",
    dob: "",
    age: "",
    mobileNumber: "",
    city: "",
    state: "",
    country: "",
    interestedSport: "",
    experience: "",
    socialMediaLinks: "",
    profilePhoto: null,
    profilePhotoPreview: "",
  });
  const countryOptions = Country.getAllCountries();
  const stateOptions = profileDetails.country
    ? State.getStatesOfCountry(profileDetails.country)
    : [];

  const toTitleCase = (value) => String(value || "")
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

  const mapUserToProfileDetails = (incomingUser) => {
    const matchedCountry = countryOptions.find((country) => country.name === incomingUser?.country);

    return {
      fullName: incomingUser?.fullName || `${incomingUser?.firstName || ""} ${incomingUser?.lastName || ""}`.trim(),
      gender: incomingUser?.gender || "",
      dob: incomingUser?.dob ? new Date(incomingUser.dob).toISOString().slice(0, 10) : "",
      age: incomingUser?.age ? String(incomingUser.age) : "",
      mobileNumber: incomingUser?.mobileNumber || "",
      city: incomingUser?.city || "",
      state: incomingUser?.state || "",
      country: incomingUser?.countryCode || matchedCountry?.isoCode || "",
      interestedSport: incomingUser?.interestedSport || "",
      experience: incomingUser?.experience || "",
      socialMediaLinks: incomingUser?.socialMediaLinks || "",
      profilePhoto: null,
      profilePhotoPreview: incomingUser?.profilePhoto || "",
    };
  };

  useEffect(() => {
    const view = new URLSearchParams(location.search).get("view");
    if (view === "profile" || view === "leagues" || view === "ladders" || view === "tournaments") {
      setActiveSection(view === "ladders" ? "leagues" : view);
      return;
    }

    if (view === "matches") {
      navigate("/dashboard", { replace: true });
      setActiveSection("dashboard");
      return;
    }

    if (view === "statistics") {
      navigate("/dashboard?view=profile", { replace: true });
      setActiveSection("profile");
      return;
    }

    if (view === "members" || view === "leaderboard") {
      navigate("/dashboard", { replace: true });
      setActiveSection("dashboard");
      return;
    }

    setActiveSection("dashboard");
  }, [location.search, navigate]);

  const closeMobileNav = () => setMobileNavOpen(false);

  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeMobileNav();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [mobileNavOpen]);

  useEffect(() => {
    if (!showProfileMenu) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setShowProfileMenu(false);
    };
    const onClick = (event) => {
      if (!event.target.closest(".vs-dash-profile")) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onClick);
    };
  }, [showProfileMenu]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_KEY, JSON.stringify({ collapsed: sidebarCollapsed }));
    } catch {
      // ignore
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    const fetchCurrentUser = async (token) => {
      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data?.success || !data?.user) {
          throw new Error(data?.message || "Failed to fetch user details");
        }

        setUser(data.user);
        setProfileDetails((prev) => ({
          ...prev,
          ...mapUserToProfileDetails(data.user),
        }));
      } catch (error) {
        localStorage.removeItem("token");
        navigate("/signin");
      } finally {
        setLoading(false);
      }
    };

    const token = localStorage.getItem("token");
    if (!token) {
      setTimeout(() => {
        const retryToken = localStorage.getItem("token");
        if (!retryToken) {
          setLoading(false);
          navigate("/signin");
          return;
        }
        fetchCurrentUser(retryToken);
      }, 100);
      return;
    }

    fetchCurrentUser(token);
  }, [navigate]);

  useEffect(() => {
    const fetchLeagues = async () => {
      if (activeSection !== "leagues") return;

      try {
        const token = localStorage.getItem("token");
        if (!token) {
          setLeagueError("Session expired. Please sign in again.");
          return;
        }

        const response = await fetch(`${API_URL}/api/auth/leagues`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data?.success || !Array.isArray(data?.leagues)) {
          throw new Error(data?.message || "Failed to fetch events");
        }

        setLeagues(data.leagues);
        setLeagueError("");
      } catch (error) {
        setLeagueError(error.message || "Unable to load events.");
      }
    };

    fetchLeagues();
  }, [activeSection]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const handleProfileClick = () => {
    setShowProfileMenu((prev) => !prev);
  };

  const handleOpenProfile = () => {
    navigate("/dashboard?view=profile");
    setShowProfileMenu(false);
  };

  const handleSectionNavigation = (section) => {
    if (section === "dashboard") {
      navigate("/dashboard");
    } else {
      navigate(`/dashboard?view=${section}`);
    }

    setActiveSection(section);
    setShowProfileMenu(false);
    closeMobileNav();
  };

  const handleSaveLeague = async () => {
    const trimmedName = leagueDetails.leagueName.trim();
    if (!trimmedName) {
      setLeagueError("Please enter an event name.");
      return;
    }
    if (!leagueDetails.registrationStartDate) {
      setLeagueError("Please enter registration start date.");
      return;
    }
    if (!leagueDetails.registrationEndDate) {
      setLeagueError("Please enter registration end date.");
      return;
    }
    if (!leagueDetails.tournamentStartDate) {
      setLeagueError("Please enter event start date.");
      return;
    }
    if (!leagueDetails.tournamentEndDate) {
      setLeagueError("Please enter event end date.");
      return;
    }
    if (!leagueDetails.entryFee) {
      setLeagueError("Please enter entry fee.");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setLeagueError("Session expired. Please sign in again.");
        return;
      }

      const response = await fetch(`${API_URL}/api/auth/leagues`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          leagueName: trimmedName,
          organizerClub: leagueDetails.organizerClub,
          sport: leagueDetails.sport,
          type: leagueDetails.type,
          region: leagueDetails.region,
          location: leagueDetails.location,
          courts: Number(leagueDetails.courts) || 4,
          registrationStartDate: leagueDetails.registrationStartDate,
          registrationEndDate: leagueDetails.registrationEndDate,
          tournamentStartDate: leagueDetails.tournamentStartDate,
          tournamentEndDate: leagueDetails.tournamentEndDate,
          eventDateTime: leagueDetails.eventDateTime || leagueDetails.tournamentStartDate,
          entryFee: leagueDetails.entryFee,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data?.success || !data?.league) {
        throw new Error(data?.message || "Failed to create event");
      }

      setLeagues((prev) => [data.league, ...prev]);
      setLeagueDetails({
        leagueName: "",
        organizerClub: "",
        sport: "badminton",
        type: "doubles",
        region: "",
        location: "",
        courts: "",
        registrationStartDate: "",
        registrationEndDate: "",
        tournamentStartDate: "",
        tournamentEndDate: "",
        eventDateTime: "",
        entryFee: "",
      });
      setLeagueError("");
      handleSectionNavigation("leagues");
    } catch (error) {
      setLeagueError(error.message || "Unable to create event.");
    }
  };

  const handleJoinLeague = async (leagueId) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setLeagueError("Session expired. Please sign in again.");
        return;
      }

      setJoiningLeagueId(String(leagueId));
      const response = await fetch(`${API_URL}/api/auth/leagues/${leagueId}/join`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (!response.ok || !data?.success || !data?.league) {
        throw new Error(data?.message || "Failed to join event");
      }

      setLeagues((prev) => prev.map((league) => (
        String(league.id) === String(leagueId)
          ? { ...league, ...data.league }
          : league
      )));
      setLeagueError("");
    } catch (error) {
      setLeagueError(error.message || "Unable to join event.");
    } finally {
      setJoiningLeagueId("");
    }
  };

  const calculateAge = (dob) => {
    if (!dob) return "";
    const today = new Date();
    const birthDate = new Date(dob);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age -= 1;
    }

    return age >= 0 ? String(age) : "";
  };

  const handleProfileDetailsChange = (field, value) => {
    setProfileDetails((prev) => {
      if (field === "dob") {
        return {
          ...prev,
          dob: value,
          age: calculateAge(value),
        };
      }

      if (field === "country") {
        return {
          ...prev,
          country: value,
          state: "",
        };
      }

      return {
        ...prev,
        [field]: value,
      };
    });
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const imageData = String(reader.result || "");
      setProfileDetails((prev) => ({
        ...prev,
        profilePhoto: file,
        profilePhotoPreview: imageData,
      }));
    };

    reader.readAsDataURL(file);
  };

  const handleUpdateSubmit = async (event) => {
    event.preventDefault();

    const requiredFields = [
      profileDetails.fullName,
      profileDetails.gender,
      profileDetails.dob,
      profileDetails.age,
      profileDetails.city,
      profileDetails.state,
      profileDetails.country,
      profileDetails.interestedSport,
      profileDetails.experience,
    ];

    if (requiredFields.some((value) => !String(value).trim())) {
      setUpdateSuccess("");
      setUpdateError("Please fill all mandatory fields.");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setUpdateSuccess("");
        setUpdateError("Session expired. Please sign in again.");
        navigate("/signin");
        return;
      }

      const selectedCountry = countryOptions.find((country) => country.isoCode === profileDetails.country);

      const response = await fetch(`${API_URL}/api/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: user?.email,
          fullName: profileDetails.fullName,
          gender: profileDetails.gender,
          dob: profileDetails.dob,
          age: Number(profileDetails.age),
          mobileNumber: profileDetails.mobileNumber,
          city: profileDetails.city,
          state: profileDetails.state,
          country: selectedCountry?.name || "",
          countryCode: profileDetails.country,
          interestedSport: profileDetails.interestedSport,
          experience: profileDetails.experience,
          socialMediaLinks: profileDetails.socialMediaLinks,
          profilePhoto: profileDetails.profilePhotoPreview,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data?.success || !data?.user) {
        throw new Error(data?.message || "Failed to update profile details");
      }

      setUser(data.user);
      setProfileDetails((prev) => ({
        ...prev,
        ...mapUserToProfileDetails(data.user),
      }));

      setUpdateError("");
      setUpdateSuccess("Profile details updated successfully.");

      setTimeout(() => {
        setShowUpdateForm(false);
      }, 1000);

      setTimeout(() => {
        setUpdateSuccess("");
      }, 2500);
    } catch (error) {
      setUpdateSuccess("");
      setUpdateError(error.message || "Unable to update profile details.");
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f9fafb",
        fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
      }}>
        <div>Loading...</div>
      </div>
    );
  }

  return (
    <div className="vs-dash-page">
      <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />

      <a href="#main-content" className="vs-skip-link">Skip to main content</a>

      <header className="vs-dash-nav">
        <div className="vs-dash-nav-inner">
          <button
            type="button"
            className="vs-dash-menu-btn"
            aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((value) => !value)}
          >
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              {mobileNavOpen ? (
                <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              ) : (
                <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              )}
            </svg>
          </button>
          <Logo />

          <div className="vs-dash-nav-end">
            <NotificationBell />
            <div className="vs-dash-profile">
              <button
                type="button"
                className="vs-dash-avatar-btn"
                onClick={handleProfileClick}
                aria-expanded={showProfileMenu}
                aria-label={`${userDisplayName(user)} menu`}
              >
                <span className="vs-dash-avatar-circle" aria-hidden="true">
                  {userInitials(user)}
                </span>
                <span className="vs-dash-avatar-name">{userDisplayName(user)}</span>
              </button>
              {showProfileMenu && (
                <div className="vs-dash-profile-menu" role="menu">
                  <button type="button" role="menuitem" onClick={handleOpenProfile}>
                    My Profile
                  </button>
                  <button type="button" role="menuitem" className="is-danger" onClick={handleLogout}>
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="vs-dash-body">
        {mobileNavOpen && (
          <button
            type="button"
            className="vs-dash-sidebar-backdrop"
            aria-label="Close menu"
            onClick={closeMobileNav}
          />
        )}
        <aside
          className={`vs-dash-sidebar${sidebarCollapsed ? " is-collapsed" : ""}${mobileNavOpen ? " is-mobile-open" : ""}`}
          aria-label={COPY.sidebarMenu}
        >
          <div className="vs-dash-sidebar-head">
            {!sidebarCollapsed && (
              <span className="vs-dash-sidebar-label">{COPY.sidebarMenu}</span>
            )}
            <button
              type="button"
              className="vs-dash-sidebar-collapse"
              aria-label={sidebarCollapsed ? COPY.sidebarExpand : COPY.sidebarCollapse}
              onClick={() => setSidebarCollapsed((value) => !value)}
            >
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                {sidebarCollapsed ? (
                  <path d="M8 5l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                ) : (
                  <path d="M12 5 7 10l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                )}
              </svg>
            </button>
          </div>

          <nav className="vs-dash-sidebar-nav">
            <SideNavItem
              icon="home"
              label={COPY.navHome}
              collapsed={sidebarCollapsed}
              active={activeSection === "dashboard"}
              onClick={() => handleSectionNavigation("dashboard")}
            />

            <SideNavItem
              icon="ladders"
              label={COPY.navLadders}
              collapsed={sidebarCollapsed}
              active={
                activeSection === "leagues"
                && new URLSearchParams(location.search).get("sub") !== "create"
              }
              onClick={() => handleSectionNavigation("leagues")}
            />

            <SideNavItem
              icon="tournaments"
              label={COPY.navTournaments}
              collapsed={sidebarCollapsed}
              active={
                activeSection === "tournaments"
                && new URLSearchParams(location.search).get("sub") !== "create"
              }
              onClick={() => handleSectionNavigation("tournaments")}
            />

            {user?.isAdmin && (
              <>
                <SideNavItem
                  icon="create"
                  label={COPY.scheduleLadder}
                  collapsed={sidebarCollapsed}
                  active={
                    activeSection === "leagues"
                    && new URLSearchParams(location.search).get("sub") === "create"
                  }
                  href={buildLeaguesUrl({ sub: "create" })}
                  onClick={() => {
                    setActiveSection("leagues");
                    closeMobileNav();
                  }}
                />
                <SideNavItem
                  icon="create"
                  label={COPY.scheduleTournament}
                  collapsed={sidebarCollapsed}
                  active={
                    activeSection === "tournaments"
                    && new URLSearchParams(location.search).get("sub") === "create"
                  }
                  href={buildTournamentsUrl({ sub: "create" })}
                  onClick={() => {
                    setActiveSection("tournaments");
                    closeMobileNav();
                  }}
                />
              </>
            )}
          </nav>
        </aside>

        <main id="main-content" className="vs-dash-main">
        {activeSection === "profile" ? (
          <>
          <div className="vs-profile-card">
            <h1 className="vs-profile-title">
              My Profile
            </h1>
            <p className="vs-profile-subtitle">
              Manage your personal information and account details
            </p>

            <div className="vs-profile-info-grid">
              <div className="vs-profile-info-box">
                <div className="vs-profile-info-label">
                  First Name
                </div>
                <div className="vs-profile-info-value">
                  {user?.firstName}
                </div>
              </div>

              <div className="vs-profile-info-box">
                <div className="vs-profile-info-label">
                  Last Name
                </div>
                <div className="vs-profile-info-value">
                  {user?.lastName}
                </div>
              </div>

              <div className="vs-profile-info-box">
                <div className="vs-profile-info-label">
                  Player ID
                </div>
                <div className="vs-profile-info-value">
                  {user?.playerId ? `Player #${user.playerId}` : "—"}
                </div>
              </div>

              <div style={{
                border: "1px solid #e5e7eb",
                borderRadius: "12px",
                padding: "20px",
                background: "#f8fafc",
              }}>
                <div style={{ fontSize: "13px", color: "#6b7280", marginBottom: "6px" }}>
                  Email Address
                </div>
                <div style={{ fontSize: "16px", fontWeight: 600, color: "#111827" }}>
                  {user?.email}
                </div>
              </div>
            </div>

            <div style={{ marginTop: "24px" }}>
              {updateSuccess && (
                <p style={{ marginBottom: "10px", color: "#15803d", fontSize: "13px", fontWeight: 500 }}>
                  {updateSuccess}
                </p>
              )}

              <button
                onClick={() => {
                  setShowUpdateForm((prev) => !prev);
                  setUpdateError("");
                  if (!showUpdateForm) {
                    setProfileDetails((prev) => ({
                      ...prev,
                      fullName: prev.fullName || `${user?.firstName || ""} ${user?.lastName || ""}`.trim(),
                    }));
                  }
                }}
                style={{
                  padding: "10px 18px",
                  border: "none",
                  borderRadius: "8px",
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "white",
                  background: "#16a34a",
                  cursor: "pointer",
                  transition: "background 0.15s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#15803d")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "#16a34a")}
              >
                {showUpdateForm ? "Hide Update Form" : "Update"}
              </button>
            </div>

            {showUpdateForm && (
              <form
                onSubmit={handleUpdateSubmit}
                style={{
                marginTop: "20px",
                border: "1px solid #e5e7eb",
                borderRadius: "12px",
                background: "#f8fafc",
                padding: "22px",
              }}>
                <h3 style={{
                  fontSize: "18px",
                  fontWeight: 700,
                  color: "#111827",
                  marginBottom: "16px",
                }}>
                  Update Profile Details
                </h3>

                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "14px",
                }}>
                  <div>
                    <label style={{ display: "block", fontSize: "13px", color: "#374151", marginBottom: "6px" }}>
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={profileDetails.fullName}
                      onChange={(e) => handleProfileDetailsChange("fullName", e.target.value)}
                      placeholder="Enter full name"
                      required
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        fontSize: "14px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "13px", color: "#374151", marginBottom: "6px" }}>
                      Gender
                    </label>
                    <select
                      value={profileDetails.gender}
                      onChange={(e) => handleProfileDetailsChange("gender", e.target.value)}
                      required
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        fontSize: "14px",
                        background: "white",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    >
                      <option value="">Select gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "13px", color: "#374151", marginBottom: "6px" }}>
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={profileDetails.dob}
                      onChange={(e) => handleProfileDetailsChange("dob", e.target.value)}
                      required
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        fontSize: "14px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "13px", color: "#374151", marginBottom: "6px" }}>
                      Age (Auto-calculated)
                    </label>
                    <input
                      type="text"
                      value={profileDetails.age}
                      readOnly
                      placeholder="Calculated from DOB"
                      required
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        fontSize: "14px",
                        background: "#f3f4f6",
                        color: "#4b5563",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "13px", color: "#374151", marginBottom: "6px" }}>
                      Mobile Number (Optional)
                    </label>
                    <input
                      type="tel"
                      value={profileDetails.mobileNumber}
                      onChange={(e) => handleProfileDetailsChange("mobileNumber", e.target.value)}
                      placeholder="Enter mobile number"
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        fontSize: "14px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "13px", color: "#374151", marginBottom: "6px" }}>
                      Country
                    </label>
                    <select
                      value={profileDetails.country}
                      onChange={(e) => handleProfileDetailsChange("country", e.target.value)}
                      required
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        fontSize: "14px",
                        background: "white",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    >
                      <option value="">Select country</option>
                      {countryOptions.map((country) => (
                        <option key={country.isoCode} value={country.isoCode}>
                          {country.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "13px", color: "#374151", marginBottom: "6px" }}>
                      State
                    </label>
                    <select
                      value={profileDetails.state}
                      onChange={(e) => handleProfileDetailsChange("state", e.target.value)}
                      disabled={!profileDetails.country}
                      required
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        fontSize: "14px",
                        background: profileDetails.country ? "white" : "#f3f4f6",
                        color: profileDetails.country ? "#111827" : "#6b7280",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    >
                      <option value="">{profileDetails.country ? "Select state" : "Select country first"}</option>
                      {stateOptions.map((state) => (
                        <option key={state.isoCode} value={state.name}>
                          {state.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "13px", color: "#374151", marginBottom: "6px" }}>
                      City
                    </label>
                    <input
                      type="text"
                      value={profileDetails.city}
                      onChange={(e) => handleProfileDetailsChange("city", e.target.value)}
                      placeholder="Enter city"
                      required
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        fontSize: "14px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "13px", color: "#374151", marginBottom: "6px" }}>
                      Interested Sport
                    </label>
                    <select
                      value={profileDetails.interestedSport}
                      onChange={(e) => handleProfileDetailsChange("interestedSport", e.target.value)}
                      required
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        fontSize: "14px",
                        background: "white",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    >
                      <option value="">Select sport</option>
                      <option value="Cricket">Cricket</option>
                      <option value="Batminton">Batminton</option>
                      <option value="Football">Football</option>
                      <option value="Volley Ball">Volley Ball</option>
                      <option value="Basket Ball">Basket Ball</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "13px", color: "#374151", marginBottom: "6px" }}>
                      Experience
                    </label>
                    <input
                      type="text"
                      value={profileDetails.experience}
                      onChange={(e) => handleProfileDetailsChange("experience", e.target.value)}
                      placeholder="Enter your experience"
                      required
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        fontSize: "14px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div style={{ gridColumn: "1 / -1" }}>
                    <label style={{ display: "block", fontSize: "13px", color: "#374151", marginBottom: "6px" }}>
                      Social Media Links (Optional)
                    </label>
                    <input
                      type="text"
                      value={profileDetails.socialMediaLinks}
                      onChange={(e) => handleProfileDetailsChange("socialMediaLinks", e.target.value)}
                      placeholder="Paste profile link(s)"
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        fontSize: "14px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div style={{ gridColumn: "1 / -1" }}>
                    <label style={{ display: "block", fontSize: "13px", color: "#374151", marginBottom: "6px" }}>
                      Profile Photo
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      style={{
                        width: "100%",
                        fontSize: "14px",
                        color: "#374151",
                      }}
                    />

                    {profileDetails.profilePhotoPreview && (
                      <div style={{ marginTop: "10px", display: "flex", alignItems: "center", gap: "10px" }}>
                        <img
                          src={profileDetails.profilePhotoPreview}
                          alt="Profile preview"
                          style={{
                            width: "64px",
                            height: "64px",
                            objectFit: "cover",
                            borderRadius: "10px",
                            border: "1px solid #e5e7eb",
                          }}
                        />
                        <span style={{ fontSize: "13px", color: "#4b5563" }}>
                          {profileDetails.profilePhoto?.name}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {updateError && (
                  <p style={{ marginTop: "14px", color: "#111111", fontSize: "13px", fontWeight: 500 }}>
                    {updateError}
                  </p>
                )}

                <div style={{ marginTop: "16px" }}>
                  <button
                    type="submit"
                    style={{
                      padding: "10px 18px",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "14px",
                      fontWeight: 600,
                      color: "white",
                      background: "#16a34a",
                      cursor: "pointer",
                    }}
                  >
                    Save Details
                  </button>
                </div>
              </form>
            )}
          </div>

          <ProfileStatisticsSection />
          </>
        ) : activeSection === "createLeague" ? (
          !user?.isAdmin ? (
            <div className="vs-league-card">
              <h1 className="vs-profile-title text-3xl mb-2">Admin only</h1>
              <p className="vs-profile-subtitle mb-0">
                Only the Vinirji sports admin can create events.
              </p>
            </div>
          ) : (
          <div className="vs-league-card">
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "16px",
              flexWrap: "wrap",
              marginBottom: "24px",
            }}>
              <div>
                <h1 style={{
                  fontSize: "32px",
                  fontWeight: 700,
                  color: "#111827",
                  marginBottom: "8px",
                  fontFamily: "'Bebas Neue', 'Arial Black', sans-serif",
                }}>
                  Create event
                </h1>
                <p style={{
                  fontSize: "16px",
                  color: "#6b7280",
                  marginBottom: 0,
                }}>
                  Set the sport and match format for your new event.
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleSectionNavigation("dashboard")}
                style={{
                  padding: "10px 16px",
                  background: "#f3f4f6",
                  color: "#111827",
                  border: "1px solid #e5e7eb",
                  borderRadius: "999px",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Back to Dashboard
              </button>
            </div>

            <form style={{ display: "grid", gap: "18px", maxWidth: "560px" }}>
              <div style={{ display: "grid", gap: "8px" }}>
                <label htmlFor="organizerClub" style={{ fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                  Organizer Club
                </label>
                <input
                  id="organizerClub"
                  type="text"
                  value={leagueDetails.organizerClub}
                  onChange={(e) => setLeagueDetails((prev) => ({ ...prev, organizerClub: e.target.value }))}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                <label htmlFor="leagueName" style={{ fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                  Event name
                </label>
                <input
                  id="leagueName"
                  type="text"
                  value={leagueDetails.leagueName}
                  onChange={(e) => setLeagueDetails((prev) => ({ ...prev, leagueName: e.target.value }))}
                  placeholder="Enter event name"
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                <label htmlFor="region" style={{ fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                  Region
                </label>
                <select
                  id="region"
                  value={leagueDetails.region}
                  onChange={(e) => setLeagueDetails((prev) => ({ ...prev, region: e.target.value }))}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    fontSize: "14px",
                    outline: "none",
                    background: "white",
                  }}
                >
                  <option value="seattle">Seattle</option>
                  <option value="boston">Boston</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                <label htmlFor="location" style={{ fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                  Location
                </label>
                <input
                  id="location"
                  type="text"
                  value={leagueDetails.location}
                  onChange={(e) => setLeagueDetails((prev) => ({ ...prev, location: e.target.value }))}
                  placeholder="Venue / city"
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                <label htmlFor="courts" style={{ fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                  Courts
                </label>
                <input
                  id="courts"
                  type="number"
                  min="1"
                  value={leagueDetails.courts}
                  onChange={(e) => setLeagueDetails((prev) => ({ ...prev, courts: e.target.value }))}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                <label htmlFor="eventDateTime" style={{ fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                  Event Date
                </label>
                <input
                  id="eventDateTime"
                  type="date"
                  value={leagueDetails.eventDateTime}
                  onChange={(e) => setLeagueDetails((prev) => ({ ...prev, eventDateTime: e.target.value }))}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                <label htmlFor="sport" style={{ fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                  Select Sport
                </label>
                <select
                  id="sport"
                  value={leagueDetails.sport}
                  onChange={(e) => setLeagueDetails((prev) => ({ ...prev, sport: e.target.value }))}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    fontSize: "14px",
                    outline: "none",
                    background: "white",
                  }}
                >
                  <option value="badminton">Badminton</option>
                  <option value="tennis">Tennis</option>
                  <option value="pickleball">Pickleball</option>
                  <option value="table-tennis">Table Tennis</option>
                </select>
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                <label htmlFor="type" style={{ fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                  Type
                </label>
                <select
                  id="type"
                  value={leagueDetails.type}
                  onChange={(e) => setLeagueDetails((prev) => ({ ...prev, type: e.target.value }))}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    fontSize: "14px",
                    outline: "none",
                    background: "white",
                  }}
                >
                  <option value="single">Single</option>
                  <option value="doubles">Doubles</option>
                </select>
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                <label htmlFor="registrationStartDate" style={{ fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                  Registration Start Date
                </label>
                <input
                  id="registrationStartDate"
                  type="date"
                  value={leagueDetails.registrationStartDate}
                  onChange={(e) => setLeagueDetails((prev) => ({ ...prev, registrationStartDate: e.target.value }))}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                <label htmlFor="registrationEndDate" style={{ fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                  Registration End Date
                </label>
                <input
                  id="registrationEndDate"
                  type="date"
                  value={leagueDetails.registrationEndDate}
                  onChange={(e) => setLeagueDetails((prev) => ({ ...prev, registrationEndDate: e.target.value }))}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                <label htmlFor="tournamentStartDate" style={{ fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                  Event start date
                </label>
                <input
                  id="tournamentStartDate"
                  type="date"
                  value={leagueDetails.tournamentStartDate}
                  onChange={(e) => setLeagueDetails((prev) => ({ ...prev, tournamentStartDate: e.target.value }))}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                <label htmlFor="tournamentEndDate" style={{ fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                  Event end date
                </label>
                <input
                  id="tournamentEndDate"
                  type="date"
                  value={leagueDetails.tournamentEndDate}
                  onChange={(e) => setLeagueDetails((prev) => ({ ...prev, tournamentEndDate: e.target.value }))}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "grid", gap: "8px" }}>
                <label htmlFor="entryFee" style={{ fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                  Entry Fee (Type "free" or enter amount)
                </label>
                <input
                  id="entryFee"
                  type="text"
                  value={leagueDetails.entryFee}
                  onChange={(e) => setLeagueDetails((prev) => ({ ...prev, entryFee: e.target.value }))}
                  placeholder="e.g., free or 500"
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => handleSectionNavigation("dashboard")}
                  style={{
                    padding: "12px 18px",
                    background: "#e5e7eb",
                    color: "#111827",
                    border: "none",
                    borderRadius: "10px",
                    fontSize: "14px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  style={{
                    padding: "12px 18px",
                    background: "#16a34a",
                    color: "white",
                    border: "none",
                    borderRadius: "10px",
                    fontSize: "14px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = "#15803d")}
                  onMouseLeave={e => (e.currentTarget.style.background = "#16a34a")}
                  onClick={handleSaveLeague}
                >
                  Save event
                </button>
              </div>
              {leagueError && (
                <div style={{ fontSize: "13px", color: "#111111", fontWeight: 600 }}>
                  {leagueError}
                </div>
              )}
            </form>
          </div>
          )
        ) : activeSection === "tournaments" ? (
          <DashboardTournamentsSection isAdmin={user?.isAdmin} />
        ) : activeSection === "leagues" ? (
          <DashboardLaddersSection isAdmin={user?.isAdmin} />
        ) : (
          <DashboardHomeSection showSuccessBanner={location.state?.signedIn} isAdmin={user?.isAdmin} />
        )}
        </main>
      </div>
    </div>
  );
}