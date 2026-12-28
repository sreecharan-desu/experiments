import { displayValue } from "./constants";
import { COPY } from "./copy";

export default function LadderInfoGrid({ event, ladder, regionLabel }) {
  const item = ladder || event;
  const items = [
    { label: "Date & time", value: item?.formattedDate || displayValue(null) },
    { label: "Venue", value: displayValue(item?.location) },
    { label: "Host club", value: displayValue(item?.organizerClub) },
    { label: "Region", value: displayValue(regionLabel || item?.region) },
    { label: "Format", value: displayValue(item?.eventFormatLabel || item?.ladderFormatLabel) },
    { label: "Courts", value: item?.courts != null ? String(item.courts) : displayValue(null) },
    { label: "Entry fee", value: displayValue(item?.entryFee) },
    {
      label: "Registered",
      value: item?.maxParticipants != null
        ? COPY.signedUpWithWaitlist(
          item?.joinedCount ?? 0,
          item.maxParticipants,
          item?.waitlistCount ?? 0,
        )
        : displayValue(null),
    },
  ];

  return (
    <div className="vs-info-grid">
      {items.map((entry) => (
        <div key={entry.label} className="vs-info-item">
          <dt className="vs-info-label">{entry.label}</dt>
          <dd className="vs-info-value">{entry.value}</dd>
        </div>
      ))}
    </div>
  );
}
