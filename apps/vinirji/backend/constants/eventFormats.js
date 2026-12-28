const EVENT_FORMATS = [
  "standard_doubles_mixer",
  "standard_singles_mixer",
  "rotary_doubles_mixer",
  "fixed_partner_doubles",
  "beginner_doubles_mixer",
  "social_doubles_mixer",
];

const EVENT_FORMAT_LABELS = {
  standard_doubles_mixer: "Doubles Round Robin",
  standard_singles_mixer: "Singles Round Robin",
  rotary_doubles_mixer: "Rotating Partners Doubles",
  fixed_partner_doubles: "Fixed Partner Doubles",
  beginner_doubles_mixer: "Beginner Friendly Doubles",
  social_doubles_mixer: "Social Doubles Session",
};

const formatToType = (eventFormat) => (
  eventFormat === "standard_singles_mixer" ? "single" : "doubles"
);

const getEventFormatOptions = () => EVENT_FORMATS.map((id) => ({
  id,
  label: EVENT_FORMAT_LABELS[id] || id,
  type: formatToType(id),
}));

module.exports = {
  EVENT_FORMATS,
  EVENT_FORMAT_LABELS,
  formatToType,
  getEventFormatOptions,
};
