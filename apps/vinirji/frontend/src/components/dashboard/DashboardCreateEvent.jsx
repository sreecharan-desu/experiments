import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { LoadingState, DataUnavailable } from "../vinisport/DataState";
import { COPY } from "../vinisport/copy";
import useEventMeta from "../../hooks/useEventMeta";
import { buildLeaguesUrl } from "../../utils/leaguesRoutes";
import { buildLeagueCreatePayload } from "../../utils/leagueCreatePayload";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

const emptyOptions = () => ({
  publicSignup: true,
  organizerDirect: false,
  autoOpenCheckIn: true,
  waitingListAtCapacity: true,
  unrated: false,
  fullyMixedMixer: false,
});

const emptyForm = () => ({
  leagueName: "",
  organizerClub: "",
  location: "",
  region: "",
  courts: "",
  durationMinutes: "20",
  eventDate: "",
  eventTime: "",
  registrationStartDate: "",
  registrationStartTime: "09:00",
  registrationEndDate: "",
  registrationEndTime: "18:00",
  entryFee: "",
  maxParticipants: "",
  options: emptyOptions(),
});

const EVENT_OPTION_TOGGLES = [
  { key: "publicSignup", labelKey: "optionPublicSignup", mode: "signup" },
  { key: "organizerDirect", labelKey: "optionOrganizerDirect", mode: "signup" },
  { key: "autoOpenCheckIn", labelKey: "optionAutoCheckIn" },
  { key: "waitingListAtCapacity", labelKey: "optionWaitlist" },
  { key: "unrated", labelKey: "optionUnrated" },
  { key: "fullyMixedMixer", labelKey: "optionFullyMixed" },
];


const toLocalDateInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const toLocalTimeInput = (value, fallback = "") => {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
};

const combineLocalDateTime = (date, time, fallbackTime = "12:00") => {
  if (!date) return null;
  const [year, month, day] = String(date).split("-").map(Number);
  const [hours, minutes] = String(time || fallbackTime).split(":").map(Number);
  if (![year, month, day].every((n) => Number.isFinite(n))) return null;
  // Construct in the browser's local timezone (unambiguous across engines)
  const parsed = new Date(
    year,
    month - 1,
    day,
    Number.isFinite(hours) ? hours : 0,
    Number.isFinite(minutes) ? minutes : 0,
    0,
    0,
  );
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export default function DashboardCreateEvent() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { meta, loading: metaLoading, error: metaError } = useEventMeta();
  const [user, setUser] = useState(null);
  const [step, setStep] = useState(searchParams.get("format") ? 2 : 1);
  const [selectedFormat, setSelectedFormat] = useState(searchParams.get("format") || "");
  const [cloneFromRecent, setCloneFromRecent] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const regionChoices = meta.regions.filter((option) => option.value !== "all");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/signin");
      return;
    }

    fetch(`${API_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (!data?.user?.isAdmin) {
          navigate(buildLeaguesUrl());
          return;
        }
        setUser(data.user);
      })
      .catch(() => navigate("/signin"));
  }, [navigate]);

  useEffect(() => {
    if (!form.region && regionChoices.length > 0) {
      setForm((prev) => ({ ...prev, region: regionChoices[0].value }));
    }
  }, [regionChoices, form.region]);

  const applyRecent = async (formatId) => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_URL}/api/events/recent?format=${formatId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();
    if (!data?.event) return;

    const event = data.event;
    const eventDate = event.eventDateTime ? new Date(event.eventDateTime) : null;

    setForm({
      leagueName: event.leagueName || "",
      organizerClub: event.organizerClub || "",
      location: event.location || "",
      region: event.region || regionChoices[0]?.value || "",
      courts: event.courts != null ? String(event.courts) : "",
      durationMinutes: event.durationMinutes != null ? String(event.durationMinutes) : "60",
      eventDate: toLocalDateInput(eventDate),
      eventTime: toLocalTimeInput(eventDate, "20:00"),
      registrationStartDate: toLocalDateInput(event.registrationStartDate),
      registrationStartTime: toLocalTimeInput(event.registrationStartDate, "09:00"),
      registrationEndDate: toLocalDateInput(event.registrationEndDate),
      registrationEndTime: toLocalTimeInput(event.registrationEndDate, "18:00"),
      entryFee: event.entryFee || "",
      maxParticipants: event.maxParticipants != null ? String(event.maxParticipants) : "",
      options: {
        ...emptyOptions(),
        ...(event.options || {}),
        publicSignup: event.options?.organizerDirect ? false : event.options?.publicSignup !== false,
        organizerDirect: Boolean(event.options?.organizerDirect),
      },
    });
  };

  const handleSelectFormat = (formatId) => {
    setSelectedFormat(formatId);
    setStep(2);
    setForm((prev) => ({
      ...prev,
      organizerClub: prev.organizerClub || "Sri Potti Sriramulu Badminton Club",
      courts: prev.courts || "4",
      maxParticipants: prev.maxParticipants || "24",
    }));
  };

  const handleCloneToggle = async (checked) => {
    setCloneFromRecent(checked);
    if (checked && selectedFormat) {
      await applyRecent(selectedFormat);
    } else {
      setForm(emptyForm());
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) return;

    const formatMeta = meta.eventFormats.find((f) => f.id === selectedFormat);
    const eventDateTime = combineLocalDateTime(form.eventDate, form.eventTime, "20:00");
    const registrationStartDate = combineLocalDateTime(
      form.registrationStartDate,
      form.registrationStartTime,
      "09:00",
    );
    const registrationEndDate = combineLocalDateTime(
      form.registrationEndDate,
      form.registrationEndTime,
      "18:00",
    );

    if (!eventDateTime || !registrationStartDate || !registrationEndDate) {
      setError("Event and registration date/time are required");
      return;
    }

    if (registrationStartDate >= registrationEndDate) {
      setError("Registration open must be before registration close");
      return;
    }

    if (registrationEndDate > eventDateTime) {
      setError("Registration must close on or before the event start");
      return;
    }

    const payload = buildLeagueCreatePayload({
      leagueName: form.leagueName,
      organizerClub: form.organizerClub,
      sport: "badminton",
      type: formatMeta?.type || "doubles",
      eventFormat: selectedFormat,
      region: form.region,
      location: form.location,
      courts: Number(form.courts) || undefined,
      durationMinutes: Number(form.durationMinutes) || 60,
      maxParticipants: Number(form.maxParticipants) || undefined,
      registrationStartDate,
      registrationEndDate,
      tournamentStartDate: eventDateTime,
      tournamentEndDate: eventDateTime,
      eventDateTime,
      entryFee: form.entryFee,
      options: form.options,
    });

    try {
      setSaving(true);
      setError("");
      const response = await fetch(`${API_URL}/api/auth/leagues`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Failed to create event");
      navigate(buildLeaguesUrl());
    } catch (err) {
      setError(err.message || "Unable to create event");
    } finally {
      setSaving(false);
    }
  };

  if (!user || metaLoading) return <LoadingState message="Loading..." />;
  if (metaError) {
    return <DataUnavailable title="Cannot create event" message={COPY.metaUnavailable} />;
  }

  return (
    <div>
      <h1 className="vs-title">{COPY.createEventTitle}</h1>

      {step === 1 ? (
        meta.eventFormats.length === 0 ? (
          <DataUnavailable title="No formats available" message={COPY.metaUnavailable} />
        ) : (
          <div className="vs-format-grid">
            {meta.eventFormats.map((format) => (
              <button
                key={format.id}
                type="button"
                onClick={() => handleSelectFormat(format.id)}
                className="vs-format-card"
              >
                <div className="font-semibold text-slate-900 mb-1">{format.label}</div>
                <div className="text-xs text-slate-500 capitalize">{format.type}</div>
              </button>
            ))}
          </div>
        )
      ) : (
        <form onSubmit={handleSubmit} className="vs-form-card">
          <p className="text-sm text-slate-600">
            Format: <strong>{meta.eventFormats.find((f) => f.id === selectedFormat)?.label}</strong>
            <button type="button" className="vs-link ml-2" onClick={() => setStep(1)}>
              {COPY.changeFormat}
            </button>
          </p>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={cloneFromRecent}
              onChange={(e) => handleCloneToggle(e.target.checked)}
            />
            {COPY.cloneFromRecent}
          </label>

          <fieldset className="space-y-2 rounded-lg border border-gray-200 bg-[#fafafa] px-4 py-3">
            <legend className="px-1 text-sm font-semibold text-slate-800">{COPY.eventOptions}</legend>
            {EVENT_OPTION_TOGGLES.map((option) => (
              <label key={option.key} className="flex items-start gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name={option.mode === "signup" ? "signupMode" : option.key}
                  checked={Boolean(form.options[option.key])}
                  className="mt-0.5"
                  onChange={() => {
                    setForm((prev) => {
                      if (option.mode === "signup") {
                        return {
                          ...prev,
                          options: {
                            ...prev.options,
                            publicSignup: option.key === "publicSignup",
                            organizerDirect: option.key === "organizerDirect",
                          },
                        };
                      }
                      return {
                        ...prev,
                        options: {
                          ...prev.options,
                          [option.key]: true,
                        },
                      };
                    });
                  }}
                  onClick={() => {
                    // Independent options: allow turning off a selected radio.
                    if (option.mode === "signup") return;
                    if (!form.options[option.key]) return;
                    setForm((prev) => ({
                      ...prev,
                      options: {
                        ...prev.options,
                        [option.key]: false,
                      },
                    }));
                  }}
                />
                <span>{COPY[option.labelKey]}</span>
              </label>
            ))}
          </fieldset>

          {[
            ["leagueName", "Event name", "text"],
            ["organizerClub", "Host club (e.g. Sri Potti Sriramulu Badminton Club)", "text"],
            ["location", "Venue", "text"],
            ["courts", "Courts available", "number"],
            ["durationMinutes", "Time limit per match (minutes)", "number"],
            ["maxParticipants", "Max players", "number"],
            ["eventDate", "Event date", "date"],
            ["eventTime", "Start time", "time"],
            ["registrationStartDate", "Registration opens (date)", "date"],
            ["registrationStartTime", "Registration opens (time)", "time"],
            ["registrationEndDate", "Registration closes (date)", "date"],
            ["registrationEndTime", "Registration closes (time)", "time"],
            ["entryFee", "Entry fee", "text"],
          ].map(([key, label, type]) => (
            <div key={key} className="vs-field">
              <label htmlFor={key}>{label}</label>
              <input
                id={key}
                type={type}
                required
                value={form[key]}
                onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                placeholder={`Enter ${label.toLowerCase()}`}
              />
            </div>
          ))}

          <div className="vs-field">
            <label htmlFor="region">Region</label>
            <select
              id="region"
              required
              value={form.region}
              onChange={(e) => setForm((prev) => ({ ...prev, region: e.target.value }))}
            >
              {regionChoices.length === 0 ? (
                <option value="">No regions available</option>
              ) : (
                regionChoices.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))
              )}
            </select>
          </div>

          {error && (
            <div className="rounded-lg border border-black bg-[#f5f5f5] text-black px-4 py-3 text-sm">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(buildLeaguesUrl())}
              className="vs-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="vs-btn-primary">
              {saving ? COPY.creatingEvent : COPY.createEvent}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
