export const EVENT_FORMATS = [
  { id: "standard_doubles_mixer", label: "Standard Doubles Mixer", type: "doubles" },
  { id: "standard_singles_mixer", label: "Standard Singles Mixer", type: "single" },
  { id: "rotary_doubles_mixer", label: "Rotary Doubles Mixer", type: "doubles" },
  { id: "fixed_partner_doubles", label: "Fixed-Partner Doubles", type: "doubles" },
  { id: "beginner_doubles_mixer", label: "Beginner Doubles Mixer", type: "doubles" },
  { id: "social_doubles_mixer", label: "Social Doubles Mixer", type: "doubles" },
];

export const getFormatLabel = (id) =>
  EVENT_FORMATS.find((f) => f.id === id)?.label || id;
