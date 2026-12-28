import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { COPY } from "../vinisport/copy";
import { buildTournamentsUrl } from "../../utils/tournamentsRoutes";
import { IconAlert } from "../icons/Icons";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

const defaultEvent = (index = 1) => ({
  id: `temp-${Date.now()}-${index}`,
  name: index === 1 ? "Open MS" : index === 2 ? "Open MD" : `Event ${index}`,
  type: index === 1 ? "single" : "doubles",
  eventFormat: index === 1 ? "standard_singles_mixer" : "fixed_partner_doubles",
  maxParticipants: 64,
  courts: 8,
  durationMinutes: 60,
  entryFee: "$70 1st, $15 addl",
});

export default function DashboardCreateTournament() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    sport: "badminton",
    organizerClub: "",
    location: "",
    country: "USA",
    region: "seattle",
    startDate: "",
    endDate: "",
    registrationStartDate: "",
    registrationEndDate: "",
    entryFee: "$70 1st, $15 addl",
    description: "",
    venueDetails: "",
    rules: "",
    badgeText: "",
  });

  const [events, setEvents] = useState([defaultEvent(1), defaultEvent(2)]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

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
          navigate(buildTournamentsUrl());
          return;
        }
        if (data?.user?.fullName) {
          setForm((prev) => ({
            ...prev,
            organizerClub: prev.organizerClub || data.user.fullName,
          }));
        }
      })
      .catch(() => navigate("/signin"));
  }, [navigate]);

  const handleAddEvent = () => {
    setEvents((prev) => [...prev, defaultEvent(prev.length + 1)]);
  };

  const handleRemoveEvent = (id) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
  };

  const handleEventChange = (id, field, value) => {
    setEvents((prev) => prev.map((e) => {
      if (e.id !== id) return e;
      const updated = { ...e, [field]: value };
      if (field === "type") {
        updated.eventFormat = value === "single" ? "standard_singles_mixer" : "fixed_partner_doubles";
      }
      return updated;
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Please enter a tournament name.");
      return;
    }
    if (!form.startDate || !form.endDate) {
      setError("Please select both start and end dates.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setSaving(true);
      setError("");

      const payload = {
        ...form,
        events: events.map((ev) => ({
          name: ev.name,
          type: ev.type,
          eventFormat: ev.eventFormat,
          maxParticipants: Number(ev.maxParticipants) || 32,
          courts: Number(ev.courts) || 4,
          durationMinutes: Number(ev.durationMinutes) || 60,
          entryFee: ev.entryFee || form.entryFee,
        })),
      };

      const response = await fetch(`${API_URL}/api/tournaments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok || !data.tournament) {
        throw new Error(data?.message || "Failed to create tournament");
      }

      navigate(buildTournamentsUrl({ tournamentId: data.tournament.id }));
    } catch (err) {
      setError(err.message || "Failed to create tournament");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 font-serif">{COPY.createTournamentTitle}</h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Configure your tournament hub and set up all sub-events, formats, and categories.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate(buildTournamentsUrl())}
          className="text-xs font-bold uppercase tracking-wider text-zinc-600 hover:text-zinc-900 border border-zinc-300 rounded px-3 py-1.5"
        >
          Cancel
        </button>
      </div>

      {error && (
        <div className="p-4 rounded border border-zinc-300 bg-zinc-50 text-zinc-800 text-xs font-semibold flex items-start gap-2">
          <IconAlert size={16} className="text-zinc-700 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Tournament Info */}
        <div className="bg-white rounded-lg border border-zinc-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-zinc-900 font-serif border-b border-zinc-100 pb-2">
            1. Tournament Overview
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                Tournament Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Northwest Open 2026"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded border border-zinc-300 text-sm focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                Badge / Acronym
              </label>
              <input
                type="text"
                placeholder="e.g. NWBA (auto-generated if empty)"
                value={form.badgeText}
                onChange={(e) => setForm({ ...form, badgeText: e.target.value.toUpperCase() })}
                maxLength={6}
                className="w-full px-3 py-2 rounded border border-zinc-300 text-sm uppercase focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                Host Club
              </label>
              <input
                type="text"
                placeholder="e.g. Northwest Badminton Academy"
                value={form.organizerClub}
                onChange={(e) => setForm({ ...form, organizerClub: e.target.value })}
                className="w-full px-3 py-2 rounded border border-zinc-300 text-sm focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                Location / City
              </label>
              <input
                type="text"
                placeholder="e.g. Snoqualmie, U.S.A."
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 rounded border border-zinc-300 text-sm focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                Region
              </label>
              <select
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                className="w-full px-3 py-2 rounded border border-zinc-300 text-sm bg-white focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
              >
                <option value="seattle">Seattle / PNW</option>
                <option value="boston">Boston / NE</option>
                <option value="other">Other Region</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                Tournament Start Date *
              </label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3 py-2 rounded border border-zinc-300 text-sm focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                Tournament End Date *
              </label>
              <input
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3 py-2 rounded border border-zinc-300 text-sm focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                Registration Opens Date
              </label>
              <input
                type="date"
                value={form.registrationStartDate}
                onChange={(e) => setForm({ ...form, registrationStartDate: e.target.value })}
                className="w-full px-3 py-2 rounded border border-zinc-300 text-sm focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                Entry & Withdrawal Deadline
              </label>
              <input
                type="date"
                value={form.registrationEndDate}
                onChange={(e) => setForm({ ...form, registrationEndDate: e.target.value })}
                className="w-full px-3 py-2 rounded border border-zinc-300 text-sm focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
              Entry Fee Description
            </label>
            <input
              type="text"
              placeholder="e.g. $70 1st event, $15 additional"
              value={form.entryFee}
              onChange={(e) => setForm({ ...form, entryFee: e.target.value })}
              className="w-full px-3 py-2 rounded border border-zinc-300 text-sm focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
              About the Tournament / Description
            </label>
            <textarea
              rows={3}
              placeholder="Welcome message, amenities, feather shuttlecock details..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded border border-zinc-300 text-sm focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
            />
          </div>
        </div>

        {/* Section 2: Sub-Events Configuration */}
        <div className="bg-white rounded-lg border border-zinc-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
            <div>
              <h2 className="text-base font-bold text-zinc-900 font-serif">
                2. Sub-Events & Brackets ({events.length})
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Add singles, doubles, or mixer categories for this tournament championship.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddEvent}
              className="px-3 py-1.5 bg-[#15803d] hover:bg-[#166534] text-white rounded text-xs font-bold uppercase tracking-wider transition-colors shadow-sm"
            >
              + Add Event
            </button>
          </div>

          <div className="space-y-4">
            {events.map((ev, index) => (
              <div
                key={ev.id}
                className="p-4 rounded border border-zinc-200 bg-zinc-50/50 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-zinc-600">
                    Event #{index + 1}
                  </span>
                  {events.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveEvent(ev.id)}
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                      Event Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Open MS, Open MD"
                      value={ev.name}
                      onChange={(e) => handleEventChange(ev.id, "name", e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-zinc-300 text-xs bg-white focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                      Type
                    </label>
                    <select
                      value={ev.type}
                      onChange={(e) => handleEventChange(ev.id, "type", e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-zinc-300 text-xs bg-white focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                    >
                      <option value="single">Singles</option>
                      <option value="doubles">Doubles</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                      Format
                    </label>
                    <select
                      value={ev.eventFormat}
                      onChange={(e) => handleEventChange(ev.id, "eventFormat", e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-zinc-300 text-xs bg-white focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                    >
                      <option value="fixed_partner_doubles">Fixed Partner Doubles</option>
                      <option value="standard_doubles_mixer">Doubles Round Robin</option>
                      <option value="rotary_doubles_mixer">Rotating Partners</option>
                      <option value="standard_singles_mixer">Singles Round Robin</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                      Max Entries
                    </label>
                    <input
                      type="number"
                      value={ev.maxParticipants}
                      onChange={(e) => handleEventChange(ev.id, "maxParticipants", e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-zinc-300 text-xs bg-white focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                      Courts
                    </label>
                    <input
                      type="number"
                      value={ev.courts}
                      onChange={(e) => handleEventChange(ev.id, "courts", e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-zinc-300 text-xs bg-white focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                      Entry Fee
                    </label>
                    <input
                      type="text"
                      value={ev.entryFee}
                      onChange={(e) => handleEventChange(ev.id, "entryFee", e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-zinc-300 text-xs bg-white focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(buildTournamentsUrl())}
            className="px-4 py-2 rounded border border-zinc-300 font-bold uppercase tracking-wider text-xs text-zinc-700 hover:bg-zinc-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2 rounded bg-[#15803d] hover:bg-[#166534] active:bg-[#14532d] text-white font-bold text-xs uppercase tracking-wider shadow-sm transition-colors"
          >
            {saving ? "Publishing..." : "Publish Tournament"}
          </button>
        </div>
      </form>
    </div>
  );
}
