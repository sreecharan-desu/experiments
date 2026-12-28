export const ROUTES = {
  home: "/",
  dashboard: "/dashboard",
  fleet: "/fleet",
  drivers: "/drivers",
  trips: "/trips",
  maintenance: "/maintenance",
  fuelExpenses: "/fuel-expenses",
  analytics: "/analytics",
} as const;

export const SIDEBAR_LABELS = [
  { path: ROUTES.dashboard, label: "Dashboard" },
  { path: ROUTES.fleet, label: "Fleet" },
  { path: ROUTES.drivers, label: "Drivers" },
  { path: ROUTES.trips, label: "Trips" },
  { path: ROUTES.maintenance, label: "Maintenance" },
  { path: ROUTES.fuelExpenses, label: "Fuel & Expenses" },
  { path: ROUTES.analytics, label: "Analytics" },
];

export const STATUS_COLORS = {
  Available: "success",
  "On Trip": "primary",
  "In Shop": "error",
  Maintenance: "warning",
  Retired: "muted",
  "Off Duty": "muted",
  Suspended: "error",
} as const;

const configuredApiUrl = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/$/, "");

/** True when the SPA should use the in-browser demo workspace instead of a remote API. */
export const DEMO_MODE =
  import.meta.env.VITE_DEMO_MODE === "true" ||
  (!import.meta.env.DEV && configuredApiUrl === "");

export const API_BASE_URL = DEMO_MODE
  ? ""
  : configuredApiUrl !== ""
    ? configuredApiUrl
    : import.meta.env.DEV
      ? "http://localhost:8000"
      : "";

export const DEMO_ACCOUNTS = [
  { email: "fleet@example.com", role: "Fleet Manager" },
  { email: "driver@example.com", role: "Driver" },
  { email: "safety@example.com", role: "Safety Officer" },
  { email: "finance@example.com", role: "Financial Analyst" },
] as const;

export const DEMO_PASSWORD = "Password123!";

export { CURRENCY_SYMBOL, formatInr } from "./money";
