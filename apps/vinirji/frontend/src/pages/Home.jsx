import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import heroBadmintonImg from "../assets/hero-badminton.jpg";
import { IconChart, IconClock, IconRacket, IconUsers } from "../components/icons/Icons";

/** Unsplash — free to use under the Unsplash License */
const HERO_PHOTO = {
  src: heroBadmintonImg,
  photographer: "Allison Saeng",
  photographerUrl: "https://unsplash.com/@allisonsaeng",
  photoUrl: "https://unsplash.com/photos/a-badminton-racket-and-two-shuttles-on-a-green-surface-VRqmHMYMq1c",
  alt: "Badminton racket and shuttlecocks on a green court surface",
};

const Logo = ({ light = false }) => (
  <div className={`vs-landing-logo${light ? " vs-landing-logo--light" : ""}`}>
    <svg className="vs-landing-logo-mark" width="28" height="28" viewBox="0 0 26 26" fill="none" aria-hidden="true">
      <circle cx="13" cy="13" r="12" stroke="currentColor" strokeWidth="2" />
      <circle cx="13" cy="13" r="6" fill="currentColor" />
      <path d="M13 8v10M8 13h10" stroke={light ? "#0a0a0a" : "#ffffff"} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
    <span className="vs-landing-logo-text">Vinirji</span>
  </div>
);

const FEATURES = [
  {
    icon: IconUsers,
    title: "Private events",
    body: "Invite your club or friends and keep every session in one place.",
  },
  {
    icon: IconRacket,
    title: "Structured play",
    body: "Check-in, waitlists, and automatic groups when the clock hits start.",
  },
  {
    icon: IconChart,
    title: "Live standings",
    body: "Score matches and watch skill-based results update in real time.",
  },
];

export default function Home() {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 60);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="vs-landing-page">
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Instrument+Sans:wght@500;600;700&display=swap" rel="stylesheet" />

      <nav className="vs-landing-nav">
        <Logo />
        <div className="vs-landing-nav-actions">
          <button type="button" className="vs-landing-btn-ghost" onClick={() => navigate("/signin")}>
            Sign in
          </button>
          <button type="button" className="vs-landing-btn-primary" onClick={() => navigate("/signup")}>
            Register
          </button>
        </div>
      </nav>

      <section className={`vs-landing-hero${visible ? " is-visible" : ""}`} aria-label="Vinirji">
        <div
          className="vs-landing-hero-media"
          style={{ backgroundImage: `url(${HERO_PHOTO.src})` }}
          role="img"
          aria-label={HERO_PHOTO.alt}
        />
        <div className="vs-landing-hero-scrim" aria-hidden="true" />
        <div className={`vs-landing-hero-content${visible ? " is-visible" : ""}`}>
          <p className="vs-landing-brand-mark">Vinirji</p>
          <h1 className="vs-landing-headline">
            Run your event.<br />
            Play the session.
          </h1>
          <p className="vs-landing-lead">
            Private sports events with check-in, automatic groups, and live standings — built for clubs that take the court seriously.
          </p>
          <div className="vs-landing-cta-row">
            <button type="button" className="vs-landing-cta-primary" onClick={() => navigate("/signup")}>
              Create your event
            </button>
            <button type="button" className="vs-landing-cta-secondary" onClick={() => navigate("/signin")}>
              Sign in
            </button>
          </div>
        </div>
        <p className="vs-landing-photo-credit">
          Photo by{" "}
          <a href={HERO_PHOTO.photographerUrl} target="_blank" rel="noopener noreferrer">
            {HERO_PHOTO.photographer}
          </a>
          {" "}on{" "}
          <a href={HERO_PHOTO.photoUrl} target="_blank" rel="noopener noreferrer">
            Unsplash
          </a>
        </p>
      </section>

      <section className="vs-landing-features" aria-labelledby="landing-features-title">
        <div className="vs-landing-features-inner">
          <h2 id="landing-features-title" className="vs-landing-section-title">
            Built for the session
          </h2>
          <p className="vs-landing-section-lead">
            From signup to final score — without the spreadsheet chaos.
          </p>
          <ul className="vs-landing-feature-list">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.title} className="vs-landing-feature">
                  <span className="vs-landing-feature-icon" aria-hidden="true">
                    <Icon size={22} />
                  </span>
                  <div>
                    <h3 className="vs-landing-feature-title">{feature.title}</h3>
                    <p className="vs-landing-feature-body">{feature.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="vs-landing-sports" aria-label="Supported sports">
        <div className="vs-landing-sports-inner">
          <IconClock size={18} className="vs-landing-sports-icon" />
          <p>
            Badminton · Tennis · Pickleball · Ping pong · Chess
          </p>
        </div>
      </section>

      <footer className="vs-landing-footer">
        <div className="vs-landing-footer-inner">
          <div className="vs-landing-footer-brand">
            <Logo light />
            <p className="vs-landing-footer-tagline">
              Structured play for private sports events.
            </p>
          </div>
          <div className="vs-landing-footer-cols">
            <div>
              <h3 className="vs-landing-footer-heading">Product</h3>
              <ul className="vs-landing-footer-links">
                <li><button type="button" onClick={() => navigate("/signup")}>Create event</button></li>
                <li><button type="button" onClick={() => navigate("/signin")}>Sign in</button></li>
              </ul>
            </div>
            <div>
              <h3 className="vs-landing-footer-heading">Sports</h3>
              <ul className="vs-landing-footer-links">
                <li>Badminton</li>
                <li>Tennis</li>
                <li>Pickleball</li>
              </ul>
            </div>
          </div>
        </div>
        <div className="vs-landing-footer-bar">
          <span>© {new Date().getFullYear()} Vinirji</span>
          <span className="vs-landing-footer-meta">Sports events, simplified</span>
        </div>
      </footer>
    </div>
  );
}
