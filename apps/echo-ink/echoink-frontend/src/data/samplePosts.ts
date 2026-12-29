import type { Post } from "../store/store";

/**
 * Static preview: the live echo.ink API is not running, so the reader is
 * populated with these clearly-labelled sample posts instead of network calls.
 * Set VITE_STATIC_PREVIEW=1 at build time to use them exclusively.
 */
export const STATIC_PREVIEW = import.meta.env.VITE_STATIC_PREVIEW === "1";

const AUTHORS = [
  { id: "sample-user-1", username: "sample-writer", email: "sample-writer@example.com", created_at: "2025-01-01T00:00:00.000Z", image_link: null, _count: { posts: 3 } },
  { id: "sample-user-2", username: "demo-editor", email: "demo-editor@example.com", created_at: "2025-01-01T00:00:00.000Z", image_link: null, _count: { posts: 2 } },
];

const RAW = [
  {
    "id": "sample-1",
    "title": "Sample: Why small posts beat big drafts",
    "description": "<p>This is a <b>sample post</b> bundled with the demo so the reader works without a backend.</p><p>The idea: a small post that is published beats a perfect draft that is not. Write one clear idea, add a title, publish, and move on.</p>",
    "created_at": "2025-01-10T09:00:00.000Z",
    "image_link": null,
    "is_edited": false,
    "last_edited": null,
    "tags": [
      "Writing",
      "Sample"
    ],
    "uidx": 0
  },
  {
    "id": "sample-2",
    "title": "Sample: A tour of the echo.ink reader",
    "description": "<p>This is a <b>sample post</b>. The home page lists posts as cards, the sidebar summarises top contributors and popular topics, and the category chips filter the list.</p><p>Open a card to read the full post, or use the search box in the navigation bar to filter by title, text or tag.</p>",
    "created_at": "2025-02-11T09:00:00.000Z",
    "image_link": null,
    "is_edited": false,
    "last_edited": null,
    "tags": [
      "Product",
      "Sample"
    ],
    "uidx": 1
  },
  {
    "id": "sample-3",
    "title": "Sample: Tags, categories and search",
    "description": "<p>This is a <b>sample post</b>. Tags become the featured categories at the top of the home page. Click one to filter, click it again to clear the filter.</p>",
    "created_at": "2025-03-12T09:00:00.000Z",
    "image_link": null,
    "is_edited": false,
    "last_edited": null,
    "tags": [
      "Product",
      "Tags",
      "Sample"
    ],
    "uidx": 0
  },
  {
    "id": "sample-4",
    "title": "Sample: Notes on building with Hono and Workers",
    "description": "<p>This is a <b>sample post</b> about the stack behind echo.ink: a Hono API on Cloudflare Workers, Prisma on Postgres, and a React + MUI frontend.</p><p>In this static demo none of that backend is running; the posts you see live in the page itself.</p>",
    "created_at": "2025-04-13T09:00:00.000Z",
    "image_link": null,
    "is_edited": false,
    "last_edited": null,
    "tags": [
      "Tech",
      "Hono",
      "Sample"
    ],
    "uidx": 1
  },
  {
    "id": "sample-5",
    "title": "Sample: Reading list for the week",
    "description": "<p>This is a <b>sample post</b>. A weekly reading list is a good first post: short, useful, and easy to write.</p><ul><li>Something technical</li><li>Something creative</li><li>Something unrelated</li></ul>",
    "created_at": "2025-05-14T09:00:00.000Z",
    "image_link": null,
    "is_edited": false,
    "last_edited": null,
    "tags": [
      "Notes",
      "Writing",
      "Sample"
    ],
    "uidx": 0
  }
];

export const SAMPLE_POSTS: Post[] = RAW.map(({ uidx, ...p }) => ({ ...p, User: AUTHORS[uidx] }));

export function getSamplePost(id: string): Post | null {
  return SAMPLE_POSTS.find((p) => p.id === id) ?? null;
}

export function searchSamplePosts(query: string): Post[] {
  const q = query.trim().toLowerCase();
  if (!q) return SAMPLE_POSTS;
  return SAMPLE_POSTS.filter((p) =>
    [p.title, p.description, p.User.username, ...p.tags].some((s) => s.toLowerCase().includes(q)),
  );
}
