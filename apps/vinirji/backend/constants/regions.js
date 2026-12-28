const REGION_OPTIONS = [
  { value: "all", label: "Every region" },
  { value: "seattle", label: "Seattle" },
  { value: "boston", label: "Boston" },
  { value: "other", label: "Other" },
];

const REGION_VALUES = REGION_OPTIONS
  .map((option) => option.value)
  .filter((value) => value !== "all");

module.exports = {
  REGION_OPTIONS,
  REGION_VALUES,
};
