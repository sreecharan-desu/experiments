import { displayValue } from "./constants";
import { COPY } from "./copy";

export default function EventInfoGrid({ event, regionLabel }) {
  const items = [
    { label: "Date & time", value: event?.formattedDate || displayValue(null) },
    { label: "Venue", value: displayValue(event?.location) },
    { label: "Host club", value: displayValue(event?.organizerClub) },
    { label: "Region", value: displayValue(regionLabel || event?.region) },
    { label: "Format", value: displayValue(event?.eventFormatLabel) },
    { label: "Courts", value: event?.courts != null ? String(event.courts) : displayValue(null) },
    { label: "Entry fee", value: displayValue(event?.entryFee) },
    {
      label: "Registered",
      value: event?.maxParticipants != null
        ? COPY.signedUpWithWaitlist(
          event?.joinedCount ?? 0,
          event.maxParticipants,
          event?.waitlistCount ?? 0,
        )
        : displayValue(null),
    },
  ];

  return (
    <div className="vs-info-grid">
      {items.map((item) => (
        <div key={item.label} className="vs-info-item">
          <dt className="vs-info-label">{item.label}</dt>
          <dd className="vs-info-value">{item.value}</dd>
        </div>
      ))}
    </div>
  );
}
