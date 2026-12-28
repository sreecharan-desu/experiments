const LADDER_FORMATS = [
  "standard_doubles_mixer",
  "standard_singles_mixer",
  "rotary_doubles_mixer",
  "fixed_partner_doubles",
  "beginner_doubles_mixer",
  "social_doubles_mixer",
];

const LADDER_FORMAT_LABELS = {
  standard_doubles_mixer: "Doubles Round Robin",
  standard_singles_mixer: "Singles Round Robin",
  rotary_doubles_mixer: "Rotating Partners Doubles",
  fixed_partner_doubles: "Fixed Partner Doubles",
  beginner_doubles_mixer: "Beginner Friendly Doubles",
  social_doubles_mixer: "Social Doubles Session",
};

const formatToType = (ladderFormat) => (
  ladderFormat === "standard_singles_mixer" ? "single" : "doubles"
);

const getLadderFormatOptions = () => LADDER_FORMATS.map((id) => ({
  id,
  label: LADDER_FORMAT_LABELS[id] || id,
  type: formatToType(id),
}));

module.exports = {
  LADDER_FORMATS,
  LADDER_FORMAT_LABELS,
  formatToType,
  getLadderFormatOptions,
  // Aliases for compatibility
  EVENT_FORMATS: LADDER_FORMATS,
  EVENT_FORMAT_LABELS: LADDER_FORMAT_LABELS,
  getEventFormatOptions: getLadderFormatOptions,
};
