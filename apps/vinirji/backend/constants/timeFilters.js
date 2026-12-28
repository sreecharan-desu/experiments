const UPCOMING_TIME_FILTERS = [
  { value: "this_week", label: "Current week" },
  { value: "today", label: "Today" },
  { value: "next_2_weeks", label: "Next 2 weeks" },
  { value: "next_month", label: "Next month" },
  { value: "all", label: "All upcoming" },
];

const PAST_TIME_FILTERS = [
  { value: "past_week", label: "Previous week" },
  { value: "past_2_weeks", label: "Previous 2 weeks" },
  { value: "past_month", label: "Previous month" },
  { value: "all", label: "All past" },
];

module.exports = {
  UPCOMING_TIME_FILTERS,
  PAST_TIME_FILTERS,
};
