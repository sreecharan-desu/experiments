import type { Space } from "./store";

/**
 * Static preview: the hosted StudySpace API is gone, so the home page lists
 * these demo spaces instead of making network calls. They are sample data only.
 * Set VITE_STATIC_PREVIEW=1 at build time to use them exclusively.
 */
export const STATIC_PREVIEW = import.meta.env.VITE_STATIC_PREVIEW === "1";

function at(hour: number): string {
  const d = new Date();
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
}

const base = {
  Creator: "demo-user",
  Joined: false,
  isExpired: false,
  Expiry: at(23) as unknown as Date,
  DateCreatedOn: at(6) as unknown as Date,
};

export const SAMPLE_SPACES: Space[] = [
  {
    ...base,
    _id: "sample-1",
    Title: "[Demo] Data structures problem session",
    Description: "Sample space. Work through arrays and linked lists together, one problem at a time.",
    Venue: "Library, table 4",
    Subject: "Data Structures",
    FromTime: at(10) as unknown as Date,
    ToTime: at(12) as unknown as Date,
    Users: ["demo-a", "demo-b", "demo-c"],
    Author: "Demo Host",
  },
  {
    ...base,
    _id: "sample-2",
    Title: "[Demo] Calculus revision circle",
    Description: "Sample space. Limits and derivatives revision before the quiz; bring your notes.",
    Venue: "Block B, room 12",
    Subject: "Mathematics",
    FromTime: at(13) as unknown as Date,
    ToTime: at(15) as unknown as Date,
    Users: ["demo-a", "demo-d"],
    Author: "Demo Mentor",
  },
  {
    ...base,
    _id: "sample-3",
    Title: "[Demo] Quiet reading hour",
    Description: "Sample space. Silent group reading and note-taking, no talking.",
    Venue: "Reading hall",
    Subject: "General",
    FromTime: at(16) as unknown as Date,
    ToTime: at(17) as unknown as Date,
    Users: ["demo-b"],
    Author: "Demo Host",
  },
];
