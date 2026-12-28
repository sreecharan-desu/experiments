import { useEffect } from "react";
import { IconX } from "../icons/Icons";

function DocSection({ title, children, underline = "dash" }) {
  return (
    <section className="ts-doc-section">
      <h3 className="ts-doc-heading">{title}</h3>
      <div className={underline === "eq" ? "ts-doc-underline-eq" : "ts-doc-underline"} aria-hidden="true" />
      <div className="ts-doc-body whitespace-pre-line">{children}</div>
    </section>
  );
}

export default function TournamentRegulationsModal({ tournament, onClose }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!tournament) return null;

  const reg = tournament.regulations || {};
  const timeline = tournament.timeline || {};
  const venue = tournament.venue || {};
  const lim = tournament.participationLimit || {};

  const formatDate = (d) => {
    if (!d) return null;
    const date = new Date(d);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const datesText = reg.datesText || tournament.dateRangeLabel || "Saturday & Sunday";
  const locationText =
    reg.locationText ||
    [venue.name, venue.address, `${venue.city || ""}, ${venue.state || ""} ${venue.zipCode || ""}`]
      .filter(Boolean)
      .join("\n");
  const entryDeadlineText = reg.entryDeadlineText || formatDate(timeline.closingDeadline) || "TBD";
  const withdrawalDeadlineText = reg.withdrawalDeadlineText || formatDate(timeline.withdrawalDeadline) || "TBD";
  const drawPostingText = reg.drawPostingText || formatDate(timeline.drawPostingDate) || "TBD";
  const schedulePostingText = reg.schedulePostingText || formatDate(timeline.schedulePostingDate) || "TBD";
  const entryFeesText = reg.entryFeesText || tournament.entryFee || "1st event - $70\nAdditional events - $15/event";
  const participationText =
    reg.participationLimitText ||
    `Max Total events/Player: ${lim.maxTotal ?? 3}\nMax Singles/Player: ${lim.maxSingles ?? 3}\nMax Doubles/Player: ${lim.maxDoubles ?? 3}\nMax Mixed/Player: ${lim.maxMixed ?? 3}`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div
        className="bg-white rounded-lg max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-zinc-200 overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="regulations-modal-title"
      >
        <div className="px-5 py-3.5 bg-[#15803d] text-white flex items-center justify-between shrink-0">
          <h2 id="regulations-modal-title" className="text-lg font-bold tracking-tight">
            Regulations
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close regulations"
            className="w-8 h-8 rounded text-white/90 hover:bg-white/15 flex items-center justify-center transition-colors"
          >
            <IconX size={16} />
          </button>
        </div>

        <div className="px-6 py-5 overflow-y-auto ts-doc">
          <div className="text-center mb-5">
            <div className="text-base font-bold uppercase tracking-wide text-zinc-900">
              {(tournament.name || "Tournament").toUpperCase()}
            </div>
            <div className="ts-doc-stars" aria-hidden="true">
              *******************
            </div>
          </div>

          <DocSection title="TOURNAMENT DATES">{datesText}</DocSection>
          <DocSection title="LOCATION">{locationText}</DocSection>
          <DocSection title="PRIZE">{reg.prizeText || "TBD"}</DocSection>
          <DocSection title="SCHEDULE">{reg.scheduleText || "TBD"}</DocSection>
          <DocSection title="ENTRY DEADLINE">{entryDeadlineText}</DocSection>
          <DocSection title="WITHDRAWAL">{withdrawalDeadlineText}</DocSection>
          <DocSection title="DRAW POSTING DATE">{drawPostingText}</DocSection>
          <DocSection title="SCHEDULE POSTING DATE">{schedulePostingText}</DocSection>
          <DocSection title="PARTICIPATION LIMIT">{participationText}</DocSection>
          <DocSection title="FORMAT">
            {reg.formatText ||
              "Main Draw + Consolation Draw — Main draw best of 3 games to 21; Consolation 1 game to 21."}
          </DocSection>
          <DocSection title="RULES">
            {reg.rulesText ||
              "- Consolation matches will be limited to one game to 21 points.\n- Players registering in an OPEN event are not allowed to register for the same event in the Semi-Competitive category.\n- Both partners must enter by the entry deadline."}
          </DocSection>
          <DocSection title="ENTRY FEES">{entryFeesText}</DocSection>
          <DocSection title="AGE ELIGIBILITY">
            {reg.ageEligibilityText ||
              "Players must qualify by age as of the Tournament Date. Events with a “U” require players to be UNDER that age. “35+” events require players to be at least that age."}
          </DocSection>
          <DocSection title="FEES COVER">
            {reg.entryFeesCoverText ||
              "- Tournament T-shirt\n- Trophies/ Prizes\n- Snacks\n- Raffle Ticket\n- Birdies (Yonex AS30)"}
          </DocSection>
          <DocSection title="SPONSORS">{reg.sponsorsText || "TBD"}</DocSection>
          <DocSection title="PARKING">
            {reg.parkingText ||
              "Free to park in any parking lots in front of the building; additional space behind the building. Street parking also available."}
          </DocSection>
          <DocSection title="WAIVER" underline="eq">
            {reg.waiverText ||
              "I certify that I am physically fit to participate in this tournament. I agree to waive and release all claims for damages against tournament organizers and sponsors. I consent to photographs or digital recordings for promotional purposes."}
          </DocSection>
        </div>

        <div className="px-6 py-3.5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 font-bold uppercase tracking-wider text-zinc-700 hover:text-zinc-900 text-xs"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}
