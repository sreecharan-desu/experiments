import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { LoadingState, DataUnavailable } from "../vinisport/DataState";
import { COPY } from "../vinisport/copy";
import useLadderMeta from "../../hooks/useLadderMeta";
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

const LADDER_OPTION_TOGGLES = [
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

export default function DashboardCreateLadder() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { meta, loading: metaLoading, error: metaError } = useLadderMeta();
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
    const response = await fetch(`${API_URL}/api/ladders/recent?format=${formatId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();
    const ladder = data?.ladder || data?.event;
    if (!ladder) return;

    const eventDate = ladder.eventDateTime ? new Date(ladder.eventDateTime) : null;

    setForm({
      leagueName: ladder.leagueName || "",
      organizerClub: ladder.organizerClub || "",
      location: ladder.location || "",
      region: ladder.region || regionChoices[0]?.value || "",
      courts: ladder.courts != null ? String(ladder.courts) : "",
      durationMinutes: ladder.durationMinutes != null ? String(ladder.durationMinutes) : "20",
      eventDate: toLocalDateInput(eventDate),
      eventTime: toLocalTimeInput(eventDate, "18:00"),
      registrationStartDate: toLocalDateInput(ladder.registrationStartDate),
      registrationStartTime: toLocalTimeInput(ladder.registrationStartDate, "09:00"),
      registrationEndDate: toLocalDateInput(ladder.registrationEndDate),
      registrationEndTime: toLocalTimeInput(ladder.registrationEndDate, "18:00"),
      entryFee: ladder.entryFee || "",
      maxParticipants: ladder.maxParticipants != null ? String(ladder.maxParticipants) : "",
      options: {
        publicSignup: ladder.options?.publicSignup !== false,
        organizerDirect: Boolean(ladder.options?.organizerDirect),
        autoOpenCheckIn: ladder.options?.autoOpenCheckIn !== false,
        waitingListAtCapacity: ladder.options?.waitingListAtCapacity !== false,
        unrated: Boolean(ladder.options?.unrated),
        fullyMixedMixer: Boolean(ladder.options?.fullyMixedMixer),
      },
    });
  };

  const handleFormatSelect = (formatId) => {
    setSelectedFormat(formatId);
    setStep(2);
    if (cloneFromRecent) {
      applyRecent(formatId);
    }
  };

  const handleToggle = (key, mode) => {
    setForm((prev) => {
      const next = { ...prev.options };
      if (mode === "signup") {
        if (key === "publicSignup") {
          next.publicSignup = true;
          next.organizerDirect = false;
        } else if (key === "organizerDirect") {
          next.publicSignup = false;
          next.organizerDirect = true;
        }
      } else {
        next[key] = !next[key];
      }
      return { ...prev, options: next };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.leagueName.trim()) {
      setError("Please enter a ladder session name.");
      return;
    }

    if (!selectedFormat) {
      setError("Please select a ladder format.");
      return;
    }

    const eventDateTime = combineLocalDateTime(form.eventDate, form.eventTime, "18:00");
    if (!eventDateTime) {
      setError("Please enter a valid session date.");
      return;
    }

    // Registration fields are not shown on this form; default a sensible window when empty.
    const registrationEndDate =
      combineLocalDateTime(
        form.registrationEndDate,
        form.registrationEndTime,
        "23:59",
      ) || eventDateTime;
    let registrationStartDate = combineLocalDateTime(
      form.registrationStartDate,
      form.registrationStartTime,
      "00:00",
    );
    if (!registrationStartDate) {
      const fallbackOpen = combineLocalDateTime(toLocalDateInput(new Date()), "09:00", "09:00");
      registrationStartDate =
        fallbackOpen && fallbackOpen <= registrationEndDate
          ? fallbackOpen
          : new Date(registrationEndDate.getTime() - 60 * 60 * 1000);
    }

    if (!registrationStartDate || !registrationEndDate) {
      setError("Please enter a valid registration window.");
      return;
    }

    if (registrationStartDate > registrationEndDate) {
      setError("Registration open date must be before registration close date.");
      return;
    }

    if (registrationEndDate > eventDateTime) {
      setError("Registration must close on or before the session start.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) return;

    const formats = meta.ladderFormats?.length ? meta.ladderFormats : meta.eventFormats;
    const formatMeta = formats.find((f) => f.id === selectedFormat);

    try {
      setSaving(true);
      const payload = buildLeagueCreatePayload({
        leagueName: form.leagueName.trim(),
        organizerClub: form.organizerClub.trim() || user?.fullName || "",
        sport: "badminton",
        type: formatMeta?.type || "doubles",
        location: form.location.trim(),
        region: form.region || regionChoices[0]?.value || "other",
        courts: Number(form.courts) || 4,
        durationMinutes: Number(form.durationMinutes) || 20,
        eventFormat: selectedFormat,
        ladderFormat: selectedFormat,
        eventDateTime,
        ladderDateTime: eventDateTime,
        tournamentStartDate: eventDateTime,
        tournamentEndDate: eventDateTime,
        registrationStartDate,
        registrationEndDate,
        entryFee: form.entryFee.trim() || "Free",
        maxParticipants: Number(form.maxParticipants) || 24,
        options: form.options,
      });

      const response = await fetch(`${API_URL}/api/auth/leagues`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok || !data?.league?.id) {
        throw new Error(data?.message || "Failed to create ladder session");
      }

      navigate(buildLeaguesUrl({ eventId: data.league.id }));
    } catch (err) {
      setError(err.message || "Failed to create ladder session");
    } finally {
      setSaving(false);
    }
  };

  if (metaLoading) return <LoadingState message="Loading formats..." />;
  if (metaError) return <DataUnavailable title="Unavailable" message={metaError} />;

  const formatList = meta.ladderFormats?.length ? meta.ladderFormats : meta.eventFormats;

  return (
    <div className="max-w-3xl mx-auto py-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{COPY.createLadderTitle}</h1>
          <p className="text-sm text-slate-500 mt-1">
            Schedule a standalone ladder mixer or round robin.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate(buildLeaguesUrl())}
          className="text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900"
        >
          Cancel
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-sm font-medium">
          {error}
        </div>
      )}

      {step === 1 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Select Ladder Format</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {formatList.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleFormatSelect(f.id)}
                className="p-5 rounded-xl border border-slate-200 hover:border-[#0284c7] hover:bg-sky-50/40 text-left transition-all group"
              >
                <div className="font-bold text-slate-900 group-hover:text-[#0284c7] text-base">
                  {f.label}
                </div>
                <div className="text-xs text-slate-500 capitalize mt-1">
                  Type: {f.type}
                </div>
              </button>
            ))}
          </div>

          <div className="pt-4 border-t flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={cloneFromRecent}
                onChange={(e) => setCloneFromRecent(e.target.checked)}
                className="rounded text-[#0284c7]"
              />
              {COPY.cloneFromRecent}
            </label>
          </div>
        </div>
      )}

      {step === 2 && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <span className="text-xs font-bold uppercase text-[#0284c7]">Format:</span>
              <span className="ml-2 font-bold text-slate-900">
                {formatList.find((f) => f.id === selectedFormat)?.label || selectedFormat}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-xs font-bold text-[#0284c7] hover:underline"
            >
              {COPY.changeFormat}
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                Ladder Name *
              </label>
              <input
                type="text"
                required
                value={form.leagueName}
                onChange={(e) => setForm({ ...form, leagueName: e.target.value })}
                placeholder="e.g. Vinirji Badminton Doubles Mixer"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Host Club
                </label>
                <input
                  type="text"
                  value={form.organizerClub}
                  onChange={(e) => setForm({ ...form, organizerClub: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Venue / Location
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Region
                </label>
                <select
                  value={form.region}
                  onChange={(e) => setForm({ ...form, region: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                >
                  {regionChoices.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Session Date *
                </label>
                <input
                  type="date"
                  required
                  value={form.eventDate}
                  onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Start Time
                </label>
                <input
                  type="time"
                  value={form.eventTime}
                  onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Courts
                </label>
                <input
                  type="number"
                  value={form.courts}
                  onChange={(e) => setForm({ ...form, courts: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Max Players
                </label>
                <input
                  type="number"
                  value={form.maxParticipants}
                  onChange={(e) => setForm({ ...form, maxParticipants: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Entry Fee
                </label>
                <input
                  type="text"
                  value={form.entryFee}
                  onChange={(e) => setForm({ ...form, entryFee: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="pt-4 border-t space-y-2">
              <span className="block text-xs font-bold uppercase text-slate-500 mb-2">Options</span>
              {LADDER_OPTION_TOGGLES.map((opt) => (
                <label key={opt.key} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type={opt.mode === "signup" ? "radio" : "checkbox"}
                    name={opt.mode === "signup" ? "signupMode" : undefined}
                    checked={Boolean(form.options[opt.key])}
                    onChange={() => handleToggle(opt.key, opt.mode)}
                    className="rounded text-[#0284c7]"
                  />
                  <span>{COPY[opt.labelKey]}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => navigate(buildLeaguesUrl())}
              className="px-5 py-2.5 border border-slate-300 rounded-xl font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="vs-btn-primary"
            >
              {saving ? COPY.creatingLadder : COPY.createLadder}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
