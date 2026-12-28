export const formatEventDateTime = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const weekday = date.toLocaleDateString("en-US", { weekday: "short" });
  const month = date.toLocaleDateString("en-US", { month: "short" });
  const day = String(date.getDate()).padStart(2, "0");
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${weekday} ${month} ${day}, ${time}`;
};

export const formatLadderDateTime = formatEventDateTime;

export const REGION_LABELS = {
  seattle: "Seattle",
  boston: "Boston",
  other: "Other",
};

export const formatRegion = (value) => {
  if (!value) return null;
  return REGION_LABELS[value] || String(value);
};

export const formatOptional = (value) => {
  if (value === null || value === undefined) return "—";
  const text = String(value).trim();
  return text || "—";
};

export const displayValue = (value, fallback = "Not available") => {
  if (value === null || value === undefined) return fallback;
  const text = String(value).trim();
  return text || fallback;
};
