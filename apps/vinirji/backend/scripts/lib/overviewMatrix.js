/** Shared Overview Events matrix helpers for meeting go-ahead. */

const CODE_ALIASES = {
  MS: "MS", WS: "WS", MD: "MD", WD: "WD", XD: "XD",
  BS: "BS", GS: "GS", BD: "BD", GD: "GD",
};

function normalizeEventTitle(rawName = "") {
  const original = String(rawName || "").trim();
  const tokens = original.replace(/,/g, " ").split(/\s+/).filter(Boolean);
  if (!tokens.length) return original;
  let code = "";
  for (let i = tokens.length - 1; i >= 0; i -= 1) {
    const key = tokens[i].toUpperCase();
    if (CODE_ALIASES[key]) {
      code = CODE_ALIASES[key];
      tokens.splice(i, 1);
      break;
    }
  }
  if (!code) return original;
  const rest = tokens.join(" ").replace(/^open\s*/i, "").trim();
  const category = /^open\b/i.test(original) || !tokens.length
    ? (rest ? `OPEN ${rest}` : "OPEN")
    : tokens.join(" ");
  return `${category} ${code}`.replace(/\s+/g, " ").trim();
}

function parseEventLabel(rawName = "") {
  const name = String(rawName || "").trim();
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
  if (/^open\b/i.test(category)) {
    const rest = category.replace(/^open\s*/i, "").trim();
    category = rest ? `OPEN ${rest}` : "OPEN";
  }
  return { category, code, label: name };
}

function assertOverviewMatrix(eventDocs) {
  const rows = new Map();
  const codes = new Set();
  const unlabeled = [];
  for (const ev of eventDocs) {
    const name = ev.leagueName || ev.name || "";
    const { category, code } = parseEventLabel(name);
    if (!code) {
      unlabeled.push(name || String(ev._id));
      continue;
    }
    codes.add(code);
    if (!rows.has(category)) rows.set(category, new Set());
    rows.get(category).add(code);
  }
  if (unlabeled.length) {
    throw new Error(
      `Overview matrix would be empty/broken — events missing MS/WS/MD… code in the title: ${unlabeled.join(", ")}. Rename to e.g. "OPEN MS".`,
    );
  }
  if (!rows.size || !codes.size) {
    throw new Error("Overview matrix would be empty — no parseable events on this tournament.");
  }
  const codeOrder = ["MS", "WS", "MD", "WD", "XD", "BS", "GS", "BD", "GD"].filter((c) => codes.has(c));
  console.log("\nOverview matrix check (must be non-empty):");
  console.log(`  categories: ${[...rows.keys()].join(", ")}`);
  console.log(`  codes:      ${codeOrder.join(", ")}`);
  for (const [cat, set] of rows) {
    console.log(`  ${String(cat).padEnd(12)} ${codeOrder.map((c) => (set.has(c) ? c : "·")).join("  ")}`);
  }
  return { rows, codes: codeOrder };
}

module.exports = {
  CODE_ALIASES,
  normalizeEventTitle,
  parseEventLabel,
  assertOverviewMatrix,
};
