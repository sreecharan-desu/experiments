import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { IconX, IconAlert, IconCheck } from "../icons/Icons";
import TournamentRegulationsModal from "./TournamentRegulationsModal";
import {
  filterEligibleEvents,
  getEventDiscipline,
  isDoublesOrMixed,
  getParticipationLimits,
  countSelectedByDiscipline,
} from "../../utils/tournamentEvents";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

const T_SHIRT_SIZES = [
  "Adult - XS",
  "Adult - S",
  "Adult - M",
  "Adult - L",
  "Adult - XL",
  "Adult - XXL",
  "Youth - S",
  "Youth - M",
  "Youth - L",
];

function SectionHeading({ num, title, children }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2.5">
        <span className="w-7 h-7 rounded-full bg-[#15803d] text-white text-sm font-bold flex items-center justify-center shrink-0">
          {num}
        </span>
        <h3 className="text-base font-bold text-zinc-900">{title}</h3>
        {children}
      </div>
    </div>
  );
}

function PartnerModal({ eventName, initial, onCancel, onSubmit }) {
  const [partnerName, setPartnerName] = useState(initial?.partnerName && initial.partnerName !== "Partner Required" ? initial.partnerName : "");
  const [partnerMemberId, setPartnerMemberId] = useState(initial?.partnerMemberId || "");
  const [lookingForPartner, setLookingForPartner] = useState(Boolean(initial?.lookingForPartner));
  const [localError, setLocalError] = useState("");

  const handleSubmit = () => {
    if (!lookingForPartner && !partnerName.trim()) {
      setLocalError("Partner name is required.");
      return;
    }
    onSubmit({
      partnerName: lookingForPartner ? "Partner Required" : partnerName.trim(),
      partnerMemberId: lookingForPartner ? "" : partnerMemberId.trim(),
      lookingForPartner,
    });
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-md w-full shadow-2xl overflow-hidden border border-zinc-200" role="dialog" aria-modal="true">
        <div className="bg-[#15803d] text-white px-5 py-4 flex items-start justify-between gap-3">
          <div>
            <h4 className="font-bold text-base">Doubles partner: {eventName}</h4>
            <p className="text-xs text-white/90 mt-0.5">Please enter your partner&apos;s name / Member ID.</p>
          </div>
          <button type="button" onClick={onCancel} className="text-white/90 hover:text-white font-bold inline-flex items-center justify-center" aria-label="Close">
            <IconX size={16} />
          </button>
        </div>
        <div className="p-5 space-y-3">
          {localError && (
            <div className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded px-3 py-2">{localError}</div>
          )}
          <div className="border border-zinc-200 rounded overflow-hidden divide-y divide-zinc-200">
            <div className="relative">
              <input
                type="text"
                disabled={lookingForPartner}
                value={lookingForPartner ? "Partner Required" : partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                placeholder="Partner name"
                className="w-full px-3 py-3 text-sm outline-none disabled:bg-zinc-50"
              />
              {!lookingForPartner && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-rose-500 font-bold">*</span>}
            </div>
            <input
              type="text"
              disabled={lookingForPartner}
              value={lookingForPartner ? "" : partnerMemberId}
              onChange={(e) => setPartnerMemberId(e.target.value)}
              placeholder="Partner Member ID"
              className="w-full px-3 py-3 text-sm outline-none disabled:bg-zinc-50"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={lookingForPartner}
              onChange={(e) => {
                setLookingForPartner(e.target.checked);
                setLocalError("");
              }}
              className="rounded text-[#15803d] focus:ring-[#15803d]"
            />
            Partner wanted
          </label>
        </div>
        <div className="px-5 py-3.5 border-t border-zinc-200 flex items-center justify-between bg-zinc-50">
          <button type="button" onClick={onCancel} className="text-xs font-bold uppercase tracking-wider text-zinc-600 hover:text-zinc-900">
            CANCEL
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-5 py-2 rounded bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold uppercase tracking-wider"
          >
            SUBMIT
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TournamentEnterModal({ tournament, onClose, onSuccess }) {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submittedReceipt, setSubmittedReceipt] = useState(null);
  const [showRegs, setShowRegs] = useState(false);
  const [editingContact, setEditingContact] = useState(false);
  const [editingSport, setEditingSport] = useState(false);
  const [partnerModalSlot, setPartnerModalSlot] = useState(null); // index of slot needing partner
  const [showLimitTip, setShowLimitTip] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    country: "USA",
    memberId: "",
    club: "",
    gender: "",
    dateOfBirth: "",
    nationality: "",
    tShirtSize: "Adult - M",
    remarks: "",
    agreedToRegulations: false,
  });

  // slots: array of length maxTotal, each null or { eventId, eventName, discipline, partnerName, partnerMemberId, lookingForPartner }
  const limits = getParticipationLimits(tournament);
  const [slots, setSlots] = useState(() => Array.from({ length: limits.maxTotal }, () => null));

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Please log in to enter this tournament.");
      return;
    }
    const rawUser = localStorage.getItem("user");
    if (rawUser) {
      try {
        const u = JSON.parse(rawUser);
        setCurrentUser(u);
        setFormData((prev) => ({
          ...prev,
          name: u.fullName || `${u.firstName || ""} ${u.lastName || ""}`.trim() || prev.name,
          email: u.email || prev.email,
          phone: u.mobileNumber || u.phone || prev.phone,
          address: u.address || prev.address,
          city: u.city || prev.city,
          state: u.state || prev.state,
          zipCode: u.zipCode || u.zip || prev.zipCode,
          country: u.country || prev.country,
          memberId: u.playerId != null ? String(u.playerId) : prev.memberId,
          club: u.club || prev.club,
          gender: u.gender || prev.gender,
          dateOfBirth: u.dateOfBirth || u.dob || prev.dateOfBirth,
          nationality: u.nationality || u.country || prev.nationality,
        }));
      } catch (e) {
        console.error("Error parsing user data", e);
      }
    }
  }, []);

  useEffect(() => {
    if (!tournament?.myRegistration) return;
    const reg = tournament.myRegistration;
    const nextSlots = Array.from({ length: limits.maxTotal }, () => null);
    (reg.events || []).forEach((ev, idx) => {
      if (idx >= limits.maxTotal) return;
      const discipline = getEventDiscipline(ev.eventName);
      nextSlots[idx] = {
        eventId: String(ev.eventId),
        eventName: ev.eventName,
        discipline,
        partnerName: ev.partnerName || "",
        partnerMemberId: ev.partnerMemberId || "",
        lookingForPartner: ev.partnerName === "Partner Required",
      };
    });
    setSlots(nextSlots);
    setFormData((prev) => ({
      ...prev,
      name: reg.name || prev.name,
      email: reg.email || prev.email,
      phone: reg.phone || prev.phone,
      address: reg.address || prev.address,
      city: reg.city || prev.city,
      state: reg.state || prev.state,
      zipCode: reg.zipCode || prev.zipCode,
      country: reg.country || prev.country,
      memberId: reg.memberId != null ? String(reg.memberId) : prev.memberId,
      club: reg.club || prev.club,
      tShirtSize: reg.tShirtSize || prev.tShirtSize,
      remarks: reg.remarks || prev.remarks,
      agreedToRegulations: true,
    }));
  }, [tournament, limits.maxTotal]);

  // Resize slots if maxTotal changes
  useEffect(() => {
    setSlots((prev) => {
      const next = Array.from({ length: limits.maxTotal }, (_, i) => prev[i] || null);
      return next;
    });
  }, [limits.maxTotal]);

  const profileForFilter = {
    gender: formData.gender || currentUser?.gender,
    dateOfBirth: formData.dateOfBirth || currentUser?.dateOfBirth || currentUser?.dob,
  };

  const eligibleEvents = useMemo(
    () => filterEligibleEvents(tournament?.events || [], profileForFilter, tournament),
    [tournament, formData.gender, formData.dateOfBirth, currentUser]
  );

  const selectedList = slots.filter(Boolean);
  const selectedCount = selectedList.length;
  const selectedIds = new Set(selectedList.map((s) => s.eventId));
  const firstFee = tournament?.pricing?.firstEventFee ?? 70;
  const addFee = tournament?.pricing?.additionalEventFee ?? 15;
  const calculatedTotalFee = selectedCount === 0 ? 0 : firstFee + Math.max(0, selectedCount - 1) * addFee;

  const genderKnown = Boolean(profileForFilter.gender);
  const dobKnown = Boolean(profileForFilter.dateOfBirth);

  const formatDob = (d) => {
    if (!d) return "";
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return String(d);
    return dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  };

  const canSelectEvent = (ev, replacingSlotIndex) => {
    const discipline = getEventDiscipline(ev);
    const withoutCurrent = slots
      .map((s, i) => (i === replacingSlotIndex ? null : s))
      .filter(Boolean);
    const c = countSelectedByDiscipline(withoutCurrent);
    if (c.total >= limits.maxTotal) return false;
    if (discipline === "singles" && c.singles >= limits.maxSingles) return false;
    if (discipline === "doubles" && c.doubles >= limits.maxDoubles) return false;
    if (discipline === "mixed" && c.mixed >= limits.maxMixed) return false;
    return true;
  };

  const handleSlotChange = (slotIndex, eventId) => {
    setError("");
    if (!eventId) {
      setSlots((prev) => {
        const next = [...prev];
        next[slotIndex] = null;
        return next;
      });
      return;
    }
    const ev = eligibleEvents.find((e) => String(e.id) === String(eventId));
    if (!ev) return;
    if (selectedIds.has(String(ev.id)) && slots[slotIndex]?.eventId !== String(ev.id)) {
      setError("That event is already selected.");
      return;
    }
    if (!canSelectEvent(ev, slotIndex)) {
      setError(
        `Limit reached: max ${limits.maxTotal} total / ${limits.maxSingles} singles / ${limits.maxDoubles} doubles / ${limits.maxMixed} mixed.`
      );
      return;
    }
    const discipline = getEventDiscipline(ev);
    const entry = {
      eventId: String(ev.id),
      eventName: ev.leagueName || ev.name,
      discipline,
      partnerName: "",
      partnerMemberId: "",
      lookingForPartner: false,
    };
    setSlots((prev) => {
      const next = [...prev];
      next[slotIndex] = entry;
      return next;
    });
    if (isDoublesOrMixed(ev)) {
      setPartnerModalSlot(slotIndex);
    }
  };

  const handlePartnerSubmit = (partnerData) => {
    if (partnerModalSlot == null) return;
    setSlots((prev) => {
      const next = [...prev];
      if (next[partnerModalSlot]) {
        next[partnerModalSlot] = { ...next[partnerModalSlot], ...partnerData };
      }
      return next;
    });
    setPartnerModalSlot(null);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Please log in to submit your tournament entry.");
      return;
    }
    if (!formData.name.trim() || !formData.email.trim()) {
      setError("Please confirm your name and email in My details.");
      return;
    }
    if (selectedCount === 0) {
      setError("Please select at least one event.");
      return;
    }
    if (!formData.tShirtSize) {
      setError("T-shirt size is required.");
      return;
    }
    if (!formData.agreedToRegulations) {
      setError("You must agree to the tournament regulations to enter.");
      return;
    }

    // Require partner info for doubles/mixed
    for (const item of selectedList) {
      if (isDoublesOrMixed(item) && !item.partnerName?.trim()) {
        setError(`Please add a partner for ${item.eventName}.`);
        return;
      }
    }

    try {
      setLoading(true);
      setError("");

      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        address: formData.address.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        zipCode: formData.zipCode.trim(),
        country: formData.country.trim(),
        memberId: formData.memberId ? Number(formData.memberId) : undefined,
        club: formData.club.trim(),
        tShirtSize: formData.tShirtSize,
        remarks: formData.remarks.trim(),
        agreedToRegulations: true,
        selectedEvents: selectedList.map((item) => ({
          eventId: item.eventId,
          eventName: item.eventName,
          partnerName: item.lookingForPartner ? "Partner Required" : item.partnerName || null,
          partnerMemberId: item.partnerMemberId || null,
        })),
      };

      const response = await fetch(`${API_URL}/api/tournaments/${tournament.id}/enter`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data?.message || "Failed to submit tournament entry");
      }

      setSubmittedReceipt({
        ...data.registration,
        tournamentName: tournament.name,
        totalFee: calculatedTotalFee,
      });

      if (onSuccess) onSuccess(data.tournament);
    } catch (err) {
      setError(err.message || "An error occurred while entering the tournament.");
    } finally {
      setLoading(false);
    }
  };

  const notLoggedIn = !localStorage.getItem("token");

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div
        className="bg-white rounded-lg max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-zinc-200 overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        <div className="px-5 py-3.5 bg-[#15803d] text-white flex items-center justify-between shrink-0">
          <h2 className="text-lg font-bold tracking-tight">Enter online</h2>
          <div className="flex items-center gap-3">
            {currentUser && (
              <span className="w-8 h-8 rounded-full bg-white/20 text-xs font-bold flex items-center justify-center">
                {(formData.name || "P")
                  .split(/\s+/)
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded hover:bg-white/15 text-white font-bold inline-flex items-center justify-center"
            >
              <IconX size={16} />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-sm text-zinc-700">
          {error && (
            <div className="p-3 bg-zinc-50 border border-zinc-300 text-zinc-800 rounded text-xs font-semibold flex items-start gap-2">
              <IconAlert size={16} className="text-zinc-700 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notLoggedIn ? (
            <div className="text-center py-10 space-y-4">
              <p className="text-zinc-700">You must be logged in to enter this tournament.</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate("/signin");
                }}
                className="px-5 py-2 bg-[#15803d] hover:bg-[#166534] text-white rounded text-xs font-bold uppercase tracking-wider"
              >
                Go to Sign in
              </button>
            </div>
          ) : submittedReceipt ? (
            <div className="text-center py-6 space-y-4 animate-fadeIn">
              <div className="w-14 h-14 bg-[#ecfdf5] text-[#15803d] rounded-full flex items-center justify-center mx-auto">
                <IconCheck size={28} className="text-[#15803d]" />
              </div>
              <h3 className="text-2xl font-bold text-zinc-900">Entry Confirmed!</h3>
              <p className="text-zinc-600 text-sm max-w-md mx-auto">
                Thank you, <span className="font-bold text-zinc-900">{submittedReceipt.name}</span>. Your registration for{" "}
                <span className="font-bold text-zinc-900">{tournament.name}</span> has been received.
              </p>
              <div className="bg-zinc-50 border border-zinc-200 rounded p-5 text-left space-y-3 max-w-md mx-auto text-xs sm:text-sm">
                <div className="flex justify-between border-b border-zinc-200 pb-2">
                  <span className="text-zinc-500">Member #:</span>
                  <span className="font-bold text-zinc-900">
                    {submittedReceipt.memberId ? `#${submittedReceipt.memberId}` : "Assigned"}
                  </span>
                </div>
                <div className="space-y-1.5 border-b border-zinc-200 pb-2">
                  <span className="text-zinc-500 font-medium block">Entered Events:</span>
                  {(submittedReceipt.events || []).map((ev, idx) => (
                    <div key={idx} className="flex justify-between font-bold text-zinc-900">
                      <span>• {ev.eventName}</span>
                      <span>{ev.partnerName ? `(w/ ${ev.partnerName})` : ""}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between pt-1 text-base font-bold text-zinc-900">
                  <span>Fee (info only):</span>
                  <span className="text-[#15803d]">${submittedReceipt.totalFee} USD</span>
                </div>
                <p className="text-[11px] text-zinc-500">No payment collected here. Organizers will follow up if needed.</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 bg-[#15803d] hover:bg-[#166534] text-white rounded text-xs font-bold uppercase tracking-wider"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              {/* §1 My details */}
              <section className="space-y-3 border-b border-zinc-200 pb-6">
                <SectionHeading num={1} title="My details" />
                <p className="text-xs text-zinc-500">Check if your details are correct, and change them if necessary.</p>

                <div className="flex items-center gap-3 text-sm">
                  <span className="w-10 h-10 rounded-full bg-[#15803d] text-white font-bold flex items-center justify-center text-xs">
                    {(formData.name || "P")
                      .split(/\s+/)
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </span>
                  <div>
                    <div className="font-bold text-zinc-900">{formData.name || "Player"}</div>
                    <div className="text-xs text-zinc-500">
                      {[formData.gender, formatDob(formData.dateOfBirth)].filter(Boolean).join(", ") || "Gender / DOB not set"}
                      {formData.email ? ` · ${formData.email}` : ""}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="border border-zinc-200 rounded-lg p-4 relative">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-bold text-zinc-900 text-sm">Contact</h4>
                      <button
                        type="button"
                        onClick={() => setEditingContact((v) => !v)}
                        className="text-xs font-semibold text-[#15803d] hover:underline"
                      >
                        {editingContact ? "Done" : "Change"}
                      </button>
                    </div>
                    {editingContact ? (
                      <div className="space-y-2">
                        <input
                          className="w-full px-2 py-1.5 border border-zinc-300 rounded text-xs"
                          placeholder="Address"
                          value={formData.address}
                          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            className="w-full px-2 py-1.5 border border-zinc-300 rounded text-xs"
                            placeholder="City"
                            value={formData.city}
                            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          />
                          <input
                            className="w-full px-2 py-1.5 border border-zinc-300 rounded text-xs"
                            placeholder="State"
                            value={formData.state}
                            onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            className="w-full px-2 py-1.5 border border-zinc-300 rounded text-xs"
                            placeholder="ZIP"
                            value={formData.zipCode}
                            onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                          />
                          <input
                            className="w-full px-2 py-1.5 border border-zinc-300 rounded text-xs"
                            placeholder="Country"
                            value={formData.country}
                            onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                          />
                        </div>
                        <input
                          className="w-full px-2 py-1.5 border border-zinc-300 rounded text-xs"
                          placeholder="Phone"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        />
                        <input
                          className="w-full px-2 py-1.5 border border-zinc-300 rounded text-xs"
                          placeholder="Email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        />
                        <input
                          className="w-full px-2 py-1.5 border border-zinc-300 rounded text-xs"
                          placeholder="Full name"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                      </div>
                    ) : (
                      <div className="text-xs text-zinc-600 space-y-0.5">
                        {formData.address && <div>{formData.address}</div>}
                        <div>{[formData.city, formData.state, formData.zipCode].filter(Boolean).join(", ") || "—"}</div>
                        <div>{formData.country || "—"}</div>
                        <div>{formData.phone || "No phone"}</div>
                      </div>
                    )}
                  </div>

                  <div className="border border-zinc-200 rounded-lg p-4 relative">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-bold text-zinc-900 text-sm">Sport</h4>
                      <button
                        type="button"
                        onClick={() => setEditingSport((v) => !v)}
                        className="text-xs font-semibold text-[#15803d] hover:underline"
                      >
                        {editingSport ? "Done" : "Change"}
                      </button>
                    </div>
                    {editingSport ? (
                      <div className="space-y-2">
                        <input
                          className="w-full px-2 py-1.5 border border-zinc-300 rounded text-xs"
                          placeholder="Club"
                          value={formData.club}
                          onChange={(e) => setFormData({ ...formData, club: e.target.value })}
                        />
                        <input
                          className="w-full px-2 py-1.5 border border-zinc-300 rounded text-xs"
                          placeholder="Member ID"
                          value={formData.memberId}
                          onChange={(e) => setFormData({ ...formData, memberId: e.target.value })}
                        />
                        <select
                          className="w-full px-2 py-1.5 border border-zinc-300 rounded text-xs bg-white"
                          value={formData.gender}
                          onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                        >
                          <option value="">Gender (optional)</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                        </select>
                        <input
                          type="date"
                          className="w-full px-2 py-1.5 border border-zinc-300 rounded text-xs"
                          value={formData.dateOfBirth ? String(formData.dateOfBirth).slice(0, 10) : ""}
                          onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                        />
                      </div>
                    ) : (
                      <div className="text-xs text-zinc-600 space-y-0.5">
                        <div>Club: {formData.club || "—"}</div>
                        <div>Member ID: {formData.memberId || "—"}</div>
                        {formData.gender && <div>Gender: {formData.gender}</div>}
                        {formData.dateOfBirth && <div>DOB: {formatDob(formData.dateOfBirth)}</div>}
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* §2 Events */}
              <section className="space-y-3 border-b border-zinc-200 pb-6">
                <SectionHeading num={2} title="Events">
                  <button
                    type="button"
                    className="relative text-[#15803d]"
                    onMouseEnter={() => setShowLimitTip(true)}
                    onMouseLeave={() => setShowLimitTip(false)}
                    onFocus={() => setShowLimitTip(true)}
                    onBlur={() => setShowLimitTip(false)}
                    aria-label="Event limits"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                        clipRule="evenodd"
                      />
                    </svg>
                    {showLimitTip && (
                      <span className="absolute left-6 top-0 z-10 w-64 text-left text-[11px] leading-snug bg-zinc-800 text-white rounded px-3 py-2 shadow-lg font-normal normal-case">
                        You are allowed to enter {limits.maxTotal} events, with up to {limits.maxSingles} singles,{" "}
                        {limits.maxDoubles} doubles and/or {limits.maxMixed} Mixed doubles events.
                      </span>
                    )}
                  </button>
                </SectionHeading>

                <p className="text-xs text-zinc-600">
                  {genderKnown || dobKnown ? (
                    <>
                      Events are filtered by your{" "}
                      {genderKnown && (
                        <>
                          gender (<strong>{formData.gender || profileForFilter.gender}</strong>)
                        </>
                      )}
                      {genderKnown && dobKnown && " and "}
                      {dobKnown && (
                        <>
                          date of birth (<strong>{formatDob(profileForFilter.dateOfBirth)}</strong>)
                        </>
                      )}
                      .
                    </>
                  ) : (
                    <>Events are shown without gender/age filtering — add gender and date of birth in Sport to filter.</>
                  )}
                </p>
                <p className="text-xs text-zinc-600">
                  First event: <strong>${Number(firstFee).toFixed(2)}</strong>, additional events:{" "}
                  <strong>${Number(addFee).toFixed(2)}</strong> each.{" "}
                  <span className="text-zinc-500">(Informational only — no payment checkout.)</span>
                </p>

                <div className="space-y-2">
                  {slots.map((slot, idx) => {
                    const options = eligibleEvents.filter(
                      (ev) => !selectedIds.has(String(ev.id)) || String(ev.id) === slot?.eventId
                    );
                    return (
                      <div key={idx} className="flex items-center gap-3">
                        <span className="w-5 text-sm font-semibold text-zinc-500 tabular-nums">{idx + 1}</span>
                        <div className="flex-1 flex items-center gap-2">
                          <select
                            value={slot?.eventId || ""}
                            onChange={(e) => handleSlotChange(idx, e.target.value)}
                            className="flex-1 px-3 py-2 border border-zinc-300 rounded bg-white text-sm focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                          >
                            <option value="">Select event</option>
                            {options.map((ev) => (
                              <option key={ev.id} value={String(ev.id)}>
                                {ev.leagueName || ev.name}
                              </option>
                            ))}
                          </select>
                          {slot && isDoublesOrMixed(slot) && (
                            <button
                              type="button"
                              onClick={() => setPartnerModalSlot(idx)}
                              className="text-[11px] font-semibold text-[#15803d] hover:underline whitespace-nowrap"
                            >
                              {slot.partnerName ? `Partner: ${slot.partnerName}` : "Add partner"}
                            </button>
                          )}
                          {slot && idx === 0 && (
                            <span className="text-xs font-semibold text-zinc-500 whitespace-nowrap">
                              ${Number(firstFee).toFixed(2)}
                            </span>
                          )}
                          {slot && idx > 0 && (
                            <span className="text-xs font-semibold text-zinc-500 whitespace-nowrap">
                              ${Number(addFee).toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* §3 Extras */}
              <section className="space-y-3 border-b border-zinc-200 pb-6">
                <SectionHeading num={3} title="Extras" />
                <p className="text-xs text-zinc-500">This tournament offers extras or asks for additional information.</p>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  T-Shirt Size (Enter Adult- XS/S/M/L/XL or Youth-XS/S/M/L/XL) <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.tShirtSize}
                  onChange={(e) => setFormData({ ...formData, tShirtSize: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 rounded bg-white text-sm focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                  required
                >
                  {T_SHIRT_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </section>

              {/* §4 Remarks */}
              <section className="space-y-3 border-b border-zinc-200 pb-6">
                <SectionHeading num={4} title="Remarks" />
                <textarea
                  rows={3}
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  placeholder="Remarks"
                  className="w-full px-3 py-2 border border-zinc-300 rounded text-sm focus:ring-1 focus:ring-[#15803d] focus:border-[#15803d]"
                />
              </section>

              {/* Agree toggle */}
              <div className="flex items-center justify-between gap-4 py-1">
                <p className="text-sm text-zinc-800">
                  I agree to the{" "}
                  <button
                    type="button"
                    onClick={() => setShowRegs(true)}
                    className="text-[#15803d] font-semibold hover:underline"
                  >
                    tournament regulations
                  </button>
                  .
                </p>
                <button
                  type="button"
                  role="switch"
                  aria-checked={formData.agreedToRegulations}
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, agreedToRegulations: !prev.agreedToRegulations }))
                  }
                  className={`relative inline-flex h-7 w-16 items-center rounded-full transition-colors shrink-0 ${
                    formData.agreedToRegulations ? "bg-[#16a34a]" : "bg-zinc-300"
                  }`}
                >
                  <span
                    className={`absolute text-[10px] font-bold uppercase tracking-wider text-white ${
                      formData.agreedToRegulations ? "left-2" : "right-2"
                    }`}
                  >
                    {formData.agreedToRegulations ? "YES" : "NO"}
                  </span>
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                      formData.agreedToRegulations ? "translate-x-10" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </>
          )}
        </div>

        {!submittedReceipt && !notLoggedIn && (
          <div className="px-5 py-3.5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-zinc-300 rounded text-zinc-700 font-bold text-xs uppercase tracking-wider hover:bg-zinc-100"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={loading || !formData.agreedToRegulations}
              onClick={handleSubmit}
              className={`px-5 py-2 rounded text-white font-bold text-xs uppercase tracking-wider shadow-sm transition-all ${
                loading || !formData.agreedToRegulations
                  ? "bg-zinc-400 cursor-not-allowed"
                  : "bg-[#15803d] hover:bg-[#166534]"
              }`}
            >
              {loading
                ? "Submitting..."
                : tournament?.isRegistered
                ? "Update entry"
                : "Submit entry"}
            </button>
          </div>
        )}
      </div>

      {partnerModalSlot != null && slots[partnerModalSlot] && (
        <PartnerModal
          eventName={slots[partnerModalSlot].eventName}
          initial={slots[partnerModalSlot]}
          onCancel={() => {
            // If newly selected without partner, clear the slot on cancel
            const cur = slots[partnerModalSlot];
            if (cur && !cur.partnerName) {
              setSlots((prev) => {
                const next = [...prev];
                next[partnerModalSlot] = null;
                return next;
              });
            }
            setPartnerModalSlot(null);
          }}
          onSubmit={handlePartnerSubmit}
        />
      )}

      {showRegs && (
        <TournamentRegulationsModal tournament={tournament} onClose={() => setShowRegs(false)} />
      )}
    </div>
  );
}
