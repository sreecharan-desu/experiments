/**
 * Parse tournamentsoftware-style event names into category + code.
 * Examples: "Open MS", "OPEN A, B MD", "U13 XD", "30+ WD", "35+ MS"
 */
const CODE_ALIASES = {
  MS: "MS", WS: "WS", MD: "MD", WD: "WD", XD: "XD",
  BS: "BS", GS: "GS", BD: "BD", GD: "GD",
};

const CODE_ORDER = ["MS", "WS", "MD", "WD", "XD", "BS", "GS", "BD", "GD"];

export const EVENT_CODE_LABELS = {
  MS: "Men's Singles",
  WS: "Women's Singles",
  MD: "Men's Doubles",
  WD: "Women's Doubles",
  XD: "Mixed Doubles",
  BS: "Boys' Singles",
  GS: "Girls' Singles",
  BD: "Boys' Doubles",
  GD: "Girls' Doubles",
};

export function eventCodeLabel(code = "") {
  const key = String(code || "").toUpperCase();
  return EVENT_CODE_LABELS[key] || key;
}
const MALE_CODES = new Set(["MS", "MD", "BS", "BD"]);
const FEMALE_CODES = new Set(["WS", "WD", "GS", "GD"]);
const MIXED_CODES = new Set(["XD"]);
const SINGLES_CODES = new Set(["MS", "WS", "BS", "GS"]);
const DOUBLES_CODES = new Set(["MD", "WD", "BD", "GD"]);

export function parseEventLabel(rawName = "") {
  const name = String(rawName || "").trim();
  if (!name) return { category: "Other", categoryMain: "Other", categorySub: "", code: "", label: name };

  const tokens = name.replace(/,/g, " ").split(/\s+/).filter(Boolean);
  let code = "";
  for (let i = tokens.length - 1; i >= 0; i -= 1) {
    const key = tokens[i].toUpperCase();
    if (CODE_ALIASES[key]) {
      code = CODE_ALIASES[key];
      tokens.splice(i, 1);
      break;
    }
  }

  let category = tokens.join(" ").trim() || "Other";
  let categoryMain = category;
  let categorySub = "";

  // Normalize OPEN variants — "OPEN A B" / "OPEN A, B" => main OPEN + sub "A, B"
  if (/^open/i.test(category)) {
    const rest = category.replace(/^open\s*/i, "").trim();
    categoryMain = "OPEN";
    if (rest) {
      categorySub = rest.replace(/\s+/g, ", ");
      category = `OPEN ${categorySub}`;
    } else {
      category = "OPEN";
    }
  }

  return { category, categoryMain, categorySub, code, label: name };
}

export function buildCategoryMatrix(events = []) {
  const rowsMap = new Map();
  const codeSet = new Set();

  events.forEach((ev) => {
    const name = ev.leagueName || ev.name || "";
    const { category, code } = parseEventLabel(name);
    if (!rowsMap.has(category)) rowsMap.set(category, {});
    if (code) {
      codeSet.add(code);
      rowsMap.get(category)[code] = {
        ...ev,
        category,
        code,
        displayName: name,
      };
    } else {
      rowsMap.get(category)._other = rowsMap.get(category)._other || [];
      rowsMap.get(category)._other.push(ev);
    }
  });

  const codes = CODE_ORDER.filter((c) => codeSet.has(c));

  const categoryOrder = [
    "OPEN",
    "OPEN A, B",
    "OPEN A",
    "OPEN B",
    "Semi-Competitive",
    "U9",
    "U11",
    "U13",
    "U15",
    "U17",
    "30+",
    "35+",
  ];

  const categories = [
    ...categoryOrder.filter((c) => rowsMap.has(c)),
    ...[...rowsMap.keys()].filter((c) => !categoryOrder.includes(c)),
  ];

  return {
    codes,
    rows: categories.map((category) => {
      let categoryMain = category;
      let categorySub = "";
      if (/^OPEN\b/i.test(category) && category.length > 4) {
        categoryMain = "OPEN";
        categorySub = category.replace(/^OPEN\s*/i, "").trim();
      }
      return {
        category,
        categoryMain,
        categorySub,
        cells: codes.map((code) => rowsMap.get(category)?.[code] || null),
        extras: rowsMap.get(category)?._other || [],
      };
    }),
  };
}

export function formatTimelineDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** singles | doubles | mixed */
export function getEventDiscipline(eventOrName) {
  const name = typeof eventOrName === "string"
    ? eventOrName
    : (eventOrName?.leagueName || eventOrName?.name || eventOrName?.eventName || "");
  const { code } = parseEventLabel(name);
  const type = typeof eventOrName === "object" ? eventOrName?.type : null;

  if (MIXED_CODES.has(code) || /\bxd\b|mixed/i.test(name)) return "mixed";
  if (DOUBLES_CODES.has(code) || type === "doubles" || /doubles/i.test(name)) return "doubles";
  if (SINGLES_CODES.has(code) || type === "single" || type === "singles" || /singles/i.test(name)) return "singles";
  if (type === "doubles") return "doubles";
  return "singles";
}

export function isDoublesOrMixed(eventOrName) {
  const d = getEventDiscipline(eventOrName);
  return d === "doubles" || d === "mixed";
}

function normalizeGender(gender) {
  const g = String(gender || "").trim().toLowerCase();
  if (!g) return null;
  if (g === "m" || g === "male" || g === "man" || g === "boy" || g === "men") return "male";
  if (g === "f" || g === "female" || g === "woman" || g === "girl" || g === "women") return "female";
  return null;
}

function ageOnDate(dob, asOf) {
  if (!dob || !asOf) return null;
  const birth = new Date(dob);
  const ref = new Date(asOf);
  if (Number.isNaN(birth.getTime()) || Number.isNaN(ref.getTime())) return null;
  let age = ref.getFullYear() - birth.getFullYear();
  const m = ref.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && ref.getDate() < birth.getDate())) age -= 1;
  return age;
}

function categoryAgeGate(category, age) {
  if (age == null) return true;
  const uMatch = String(category || "").match(/^U(\d+)/i);
  if (uMatch) return age < Number(uMatch[1]);
  const plusMatch = String(category || "").match(/^(\d+)\+/);
  if (plusMatch) return age >= Number(plusMatch[1]);
  return true; // OPEN / Semi-Competitive / Other
}

/**
 * Gender + optional age eligibility for an event.
 * If DOB missing, age gates are skipped (show all age categories).
 * If gender missing, gender filter is skipped.
 */
export function isEventEligibleForPlayer(event, profile = {}, tournament = {}) {
  const name = event?.leagueName || event?.name || "";
  const { category, code } = parseEventLabel(name);
  const gender = normalizeGender(profile.gender);
  const asOf = tournament.startDate || tournament.endDate || new Date();
  const age = ageOnDate(profile.dateOfBirth || profile.dob, asOf);

  if (gender === "male" && FEMALE_CODES.has(code)) return false;
  if (gender === "female" && MALE_CODES.has(code)) return false;

  if (!categoryAgeGate(category, age)) return false;

  return true;
}

export function filterEligibleEvents(events = [], profile = {}, tournament = {}) {
  return (events || []).filter((ev) => isEventEligibleForPlayer(ev, profile, tournament));
}

export function getParticipationLimits(tournament = {}) {
  const lim = tournament?.participationLimit || {};
  return {
    maxTotal: lim.maxTotal ?? 3,
    maxSingles: lim.maxSingles ?? 3,
    maxDoubles: lim.maxDoubles ?? 3,
    maxMixed: lim.maxMixed ?? 3,
  };
}

export function countSelectedByDiscipline(selectedList = []) {
  const counts = { singles: 0, doubles: 0, mixed: 0, total: 0 };
  selectedList.forEach((item) => {
    const d = item.discipline || getEventDiscipline(item.eventName || item);
    if (d === "singles") counts.singles += 1;
    else if (d === "mixed") counts.mixed += 1;
    else counts.doubles += 1;
    counts.total += 1;
  });
  return counts;
}

/** Format "Last, First" when possible from a full name. */
export function formatPlayerLastFirst(name = "") {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  let last = parts[parts.length - 1];
  let firstParts = parts.slice(0, -1);
  // "BDP Player 01" → Last "Player 01", First "BDP" (don't leave bare digits as last name)
  if (/^\d+$/.test(last) && firstParts.length) {
    last = `${firstParts[firstParts.length - 1]} ${last}`;
    firstParts = firstParts.slice(0, -1);
  }
  if (!firstParts.length) return last;
  return `${last}, ${firstParts.join(" ")}`;
}

export function groupPlayersAlphabetically(players = []) {
  const groups = new Map();
  (players || []).forEach((p) => {
    const display = formatPlayerLastFirst(p.name || p.fullName || "");
    const letter = (display.charAt(0) || "#").toUpperCase();
    const key = /[A-Z]/.test(letter) ? letter : "#";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ ...p, displayName: display || p.name });
  });
  const letters = [...groups.keys()].sort((a, b) => {
    if (a === "#") return 1;
    if (b === "#") return -1;
    return a.localeCompare(b);
  });
  return letters.map((letter) => ({
    letter,
    players: groups.get(letter).sort((a, b) =>
      String(a.displayName || "").localeCompare(String(b.displayName || ""))
    ),
  }));
}
