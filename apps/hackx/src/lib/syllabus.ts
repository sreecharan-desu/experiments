import { ensureSchema, sql } from "@/lib/db";
import { isTrackId, TRACK_IDS, trackLabel, type TrackId } from "@/lib/courses";
import { logError } from "@/lib/log";

export type TopicGroup = {
  heading: string;
  items: string[];
};

export type SyllabusProject = {
  title: string;
  difficulty: string;
  features: string;
  concepts: string;
  focus: string;
};

export type SyllabusResource = {
  title: string;
  url: string;
};

export type SyllabusTrack = {
  track: TrackId;
  title: string;
  note: string;
  topics: TopicGroup[];
  projects: SyllabusProject[];
  resources: SyllabusResource[];
};

function group(heading: string, items: string[]): TopicGroup {
  return { heading, items };
}

function project(input: {
  title: string;
  difficulty?: string;
  features?: string;
  concepts?: string;
  focus?: string;
}): SyllabusProject {
  return {
    title: input.title,
    difficulty: input.difficulty ?? "",
    features: input.features ?? "",
    concepts: input.concepts ?? "",
    focus: input.focus ?? "",
  };
}

function resource(title: string, url = ""): SyllabusResource {
  return { title, url };
}

export const DEFAULT_SYLLABI: Record<TrackId, SyllabusTrack> = {
  dsa: {
    track: "dsa",
    title: "DSA",
    note: "Cheat sheets will be provided with Java / Python code.",
    topics: [
      group("Basics", [
        "C++ Basics",
        "Time / Space Complexities",
        "C++ STL",
        "Sorting Algorithms",
        "Arrays",
        "Linked List",
        "Stack",
        "Queues",
        "Binary Search",
        "Recursion",
        "Dynamic Programming",
        "Graphs",
      ]),
      group("Advanced", [
        "Advanced Graphs",
        "Advanced Binary Tree",
        "Binary Search Tree",
        "Bit Manipulation",
        "Strings",
        "Sliding Window",
        "Heaps",
        "Greedy Algorithms",
        "Advanced Dynamic Programming",
      ]),
    ],
    projects: [
      project({
        title: "Task Manager",
        difficulty: "Easy",
        features: "Add, delete, update, mark tasks as complete, filter by status or priority, sort by due date.",
        concepts: "Arrays, hashing, sorting, basic CRUD.",
        focus: "Lists, HashMap, sorting.",
      }),
      project({
        title: "Social Network",
        difficulty: "Hard",
        features: "User registration, friend system, news feed, follow/unfollow, search users.",
        concepts: "Graphs, BFS, priority queue, hashing.",
        focus: "Adjacency list, HashMap, priority queue.",
      }),
      project({
        title: "File System Simulator",
        difficulty: "Hard",
        features: "Create/delete files and folders, move/copy, search, size calculation, permissions.",
        concepts: "Trees, hashing, recursion.",
        focus: "Tree, HashMap, stack.",
      }),
    ],
    resources: [],
  },
  development: {
    track: "development",
    title: "Development",
    note: "",
    topics: [
      group("", [
        "HTML/CSS",
        "JS Basics",
        "JS Architecture",
        "Async JS",
        "Node vs Browser JS",
        "HTTP and Express",
        "Databases and MongoDB",
        "Postgres + Prisma/Drizzle",
        "Typescript",
        "Turborepo",
        "BunJS",
        "React",
        "Tailwind CSS",
        "NextJS",
        "Websockets + WebRTC",
        "Queues/Pubsubs",
      ]),
    ],
    projects: [
      project({ title: "URL Shortener" }),
      project({ title: "Collaborative Whiteboard" }),
      project({ title: "Uptime Monitoring Platform", difficulty: "Capstone" }),
    ],
    resources: [
      resource("MDN Web Docs", "https://developer.mozilla.org"),
      resource("JavaScript.info", "https://javascript.info"),
      resource("Fullstack Open (Free)", "https://fullstackopen.com"),
      resource("Awesome Web Dev (GitHub)", "https://github.com/sorrycc/awesome-javascript"),
    ],
  },
  "ai/ml": {
    track: "ai/ml",
    title: "AI/ML",
    note: "",
    topics: [
      group("", [
        "AI/ML Introduction & History",
        "Python for ML",
        "Numpy",
        "Pandas",
        "Data Cleaning with Pandas",
        "Data Visualization (Matplotlib & Seaborn)",
        "Statistics for ML",
        "What is Machine Learning?",
        "Classification Algorithms",
        "Regression Algorithms",
        "Model Evaluation & Metrics",
        "Data Preprocessing and Feature Engineering",
        "Advanced ML Algorithms (Tree Based Models)",
        "Unsupervised Learning (Clustering, PCA)",
        "End-to-End ML Project (Part 1)",
        "End-to-End ML Project (Part 2)",
        "Model Deployment Basics",
        "Model Monitoring & Maintenance",
        "ML Projects (Mini + Capstone)",
        "ML Roadmap and next steps",
      ]),
    ],
    projects: [
      project({ title: "Data Detective" }),
      project({ title: "Scam/Spam Detector" }),
      project({ title: "Recommendation Engine" }),
      project({ title: "Capstone", difficulty: "Capstone" }),
    ],
    resources: [
      resource("Scikit Learn Documentation", "https://scikit-learn.org/stable/"),
      resource("Andrej Karpathy YT Channel", "https://www.youtube.com/@AndrejKarpathy"),
      resource("Chris Albon Blog", "https://chrisalbon.com"),
      resource("Coursera (free)", "https://www.coursera.org"),
    ],
  },
};

function parseGroups(value: unknown): TopicGroup[] {
  const raw = asArray(value);
  return raw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as { heading?: unknown; items?: unknown };
      const items = asArray(row.items)
        .map((entry) => (typeof entry === "string" ? entry.trim() : ""))
        .filter(Boolean);
      if (items.length === 0) return null;
      return {
        heading: typeof row.heading === "string" ? row.heading.trim() : "",
        items,
      };
    })
    .filter((item): item is TopicGroup => Boolean(item));
}

function parseProjects(value: unknown): SyllabusProject[] {
  const raw = asArray(value);
  return raw
    .map((item) => {
      if (typeof item === "string") {
        const title = item.trim();
        return title ? project({ title }) : null;
      }
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      const title = typeof row.title === "string" ? row.title.trim() : "";
      if (!title) return null;
      return project({
        title,
        difficulty: typeof row.difficulty === "string" ? row.difficulty : "",
        features: typeof row.features === "string" ? row.features : "",
        concepts: typeof row.concepts === "string" ? row.concepts : "",
        focus: typeof row.focus === "string" ? row.focus : "",
      });
    })
    .filter((item): item is SyllabusProject => Boolean(item));
}

function parseResources(value: unknown): SyllabusResource[] {
  const raw = asArray(value);
  return raw
    .map((item) => {
      if (typeof item === "string") {
        const title = item.trim();
        return title ? resource(title) : null;
      }
      if (!item || typeof item !== "object") return null;
      const row = item as { title?: unknown; url?: unknown };
      const title = typeof row.title === "string" ? row.title.trim() : "";
      if (!title) return null;
      return resource(title, typeof row.url === "string" ? row.url.trim() : "");
    })
    .filter((item): item is SyllabusResource => Boolean(item));
}

function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapTrack(row: Record<string, unknown>): SyllabusTrack | null {
  const track = typeof row.track === "string" && isTrackId(row.track) ? row.track : null;
  if (!track) return null;
  const fallback = DEFAULT_SYLLABI[track];
  const topics = parseGroups(row.topics);
  return {
    track,
    title: typeof row.title === "string" && row.title.trim() ? row.title.trim() : fallback.title,
    note: typeof row.note === "string" ? row.note : "",
    topics: topics.length > 0 ? topics : fallback.topics,
    projects: parseProjects(row.projects),
    resources: parseResources(row.resources),
  };
}

function encode(track: SyllabusTrack) {
  return {
    title: track.title.trim() || trackLabel(track.track),
    note: track.note.trim(),
    topics: JSON.stringify(
      track.topics
        .map((group) => ({
          heading: group.heading.trim(),
          items: group.items.map((item) => item.trim()).filter(Boolean),
        }))
        .filter((group) => group.items.length > 0),
    ),
    projects: JSON.stringify(
      track.projects
        .map((item) => ({
          title: item.title.trim(),
          difficulty: item.difficulty.trim(),
          features: item.features.trim(),
          concepts: item.concepts.trim(),
          focus: item.focus.trim(),
        }))
        .filter((item) => item.title),
    ),
    resources: JSON.stringify(
      track.resources
        .map((item) => ({ title: item.title.trim(), url: item.url.trim() }))
        .filter((item) => item.title),
    ),
  };
}

export function emptyGroup(): TopicGroup {
  return { heading: "", items: [""] };
}

export function emptyProject(): SyllabusProject {
  return project({ title: "" });
}

export function emptyResource(): SyllabusResource {
  return resource("");
}

async function seedSyllabi() {
  await ensureSchema();
  const query = sql();
  for (const track of TRACK_IDS) {
    const seed = DEFAULT_SYLLABI[track];
    const encoded = encode(seed);
    await query`
      INSERT INTO syllabi (track, title, note, topics, projects, resources)
      VALUES (${track}, ${encoded.title}, ${encoded.note}, ${encoded.topics}, ${encoded.projects}, ${encoded.resources})
      ON CONFLICT (track) DO NOTHING
    `;
  }
}

export async function listSyllabi(): Promise<SyllabusTrack[]> {
  try {
    await seedSyllabi();
    const query = sql();
    const rows = await query`SELECT track, title, note, topics, projects, resources FROM syllabi`;
    const byTrack = new Map<TrackId, SyllabusTrack>();
    for (const row of rows) {
      const mapped = mapTrack(row as Record<string, unknown>);
      if (mapped) byTrack.set(mapped.track, mapped);
    }
    return TRACK_IDS.map((track) => byTrack.get(track) ?? DEFAULT_SYLLABI[track]);
  } catch (error) {
    logError("syllabus.list", error);
    return TRACK_IDS.map((track) => DEFAULT_SYLLABI[track]);
  }
}

export async function getSyllabiForTracks(tracks: TrackId[]) {
  const all = await listSyllabi();
  const byTrack = new Map(all.map((item) => [item.track, item]));
  return tracks.map((track) => byTrack.get(track)).filter((item): item is SyllabusTrack => Boolean(item));
}

export function sanitizeSyllabus(input: SyllabusTrack): SyllabusTrack {
  const track = input.track;
  if (!isTrackId(track)) throw new Error("Unknown track.");
  const encoded = encode({ ...input, track });
  return {
    track,
    title: encoded.title,
    note: encoded.note,
    topics: parseGroups(encoded.topics),
    projects: parseProjects(encoded.projects),
    resources: parseResources(encoded.resources),
  };
}

export async function saveSyllabus(input: SyllabusTrack) {
  const track = sanitizeSyllabus(input);
  if (track.topics.length === 0) throw new Error("Add at least one topic.");
  await ensureSchema();
  const query = sql();
  const encoded = encode(track);
  await query`
    INSERT INTO syllabi (track, title, note, topics, projects, resources, updated_at)
    VALUES (${track.track}, ${encoded.title}, ${encoded.note}, ${encoded.topics}, ${encoded.projects}, ${encoded.resources}, now())
    ON CONFLICT (track) DO UPDATE SET
      title = excluded.title,
      note = excluded.note,
      topics = excluded.topics,
      projects = excluded.projects,
      resources = excluded.resources,
      updated_at = now()
  `;
  return track;
}
