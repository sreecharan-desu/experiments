export type CourseId = "dsa-dev" | "aiml-dsa";
export type TrackId = "dsa" | "development" | "ai/ml";

export type Course = {
  id: CourseId;
  name: string;
  shortName: string;
  tagline: string;
  launchPriceInr: number;
  couponPriceInr: number;
  tracks: TrackId[];
  languages: string[];
  includes: string[];
  thumbnail: string;
};

export const TRACK_IDS: TrackId[] = ["dsa", "development", "ai/ml"];

export function isTrackId(value: string | null | undefined): value is TrackId {
  return value === "dsa" || value === "development" || value === "ai/ml";
}

export function trackLabel(track: TrackId) {
  if (track === "ai/ml") return "AI/ML";
  if (track === "development") return "Development";
  return "DSA";
}

export const SYLLABUS_IMAGES: Record<TrackId, string> = {
  dsa: "/syllabus/dsa.png",
  development: "/syllabus/development.png?v=2",
  "ai/ml": "/syllabus/aiml.png",
};

export const COURSES: Record<CourseId, Course> = {
  "dsa-dev": {
    id: "dsa-dev",
    name: "dsa + dev",
    shortName: "dsa + dev",
    tagline: "for when you need to build it and explain the structure.",
    launchPriceInr: 599,
    couponPriceInr: 449,
    tracks: ["dsa", "development"],
    languages: ["Tinglish"],
    thumbnail: "/covers/dsa-dev.jpg",
    includes: [
      "dsa from real problems, not named patterns",
      "how the web actually works, then you build with it",
      "lifetime access to the recordings",
    ],
  },
  "aiml-dsa": {
    id: "aiml-dsa",
    name: "ai/ml + dsa",
    shortName: "ai/ml + dsa",
    tagline: "ml you can feel first. math when you actually need it.",
    launchPriceInr: 699,
    couponPriceInr: 524,
    tracks: ["ai/ml", "dsa"],
    languages: ["Tinglish"],
    thumbnail: "/covers/aiml-dsa.jpg",
    includes: [
      "practical ml from a problem, not a paper",
      "dsa the same way — struggle, derive, then code",
      "lifetime access to the recordings",
    ],
  },
};

export const COURSE_LIST = Object.values(COURSES);

export function isCourseId(value: string | null | undefined): value is CourseId {
  return value === "dsa-dev" || value === "aiml-dsa";
}

export function inPaise(inr: number) {
  return inr * 100;
}

export function discountedInr(launchInr: number, percent: number) {
  const value = Math.round((launchInr * (100 - percent)) / 100);
  return Math.max(1, value);
}

export function priceFor(course: Course, couponApplied: boolean) {
  return couponApplied ? course.couponPriceInr : course.launchPriceInr;
}
