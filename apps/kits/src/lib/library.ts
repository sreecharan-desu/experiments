import fs from "fs";
import path from "path";
import { hasValidPurchase } from "./db";
import type { ProductSlug } from "./constants";

export type LibraryFile = {
  name: string;
  path: string;
  type: "file" | "folder";
  children?: LibraryFile[];
};

const CONTENT_ROOT = path.join(process.cwd(), "content", "builder-os");

async function assertAccess(paymentId: string, productSlug: ProductSlug) {
  const valid = await hasValidPurchase(paymentId, productSlug);
  if (!valid) {
    throw new Error("Unauthorized");
  }
}

export function resolveLibraryPath(relativePath: string): string {
  const decoded = decodeURIComponent(relativePath).replace(/^\/+/, "");
  const resolved = path.resolve(CONTENT_ROOT, decoded);
  if (
    resolved !== CONTENT_ROOT &&
    !resolved.startsWith(CONTENT_ROOT + path.sep)
  ) {
    throw new Error("Invalid path");
  }
  return resolved;
}

function buildTree(dir: string, base = ""): LibraryFile[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const nodes: LibraryFile[] = [];

  const sorted = entries.sort((a, b) => {
    if (a.isDirectory() && !b.isDirectory()) return -1;
    if (!a.isDirectory() && b.isDirectory()) return 1;
    return a.name.localeCompare(b.name);
  });

  for (const entry of sorted) {
    if (entry.name.startsWith(".")) continue;

    const rel = base ? `${base}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      nodes.push({
        name: entry.name,
        path: rel,
        type: "folder",
        children: buildTree(path.join(dir, entry.name), rel),
      });
    } else if (entry.name.endsWith(".md")) {
      nodes.push({ name: entry.name, path: rel, type: "file" });
    }
  }

  return nodes;
}

/** Custom sort: README first, then OS folders in product order */
export function sortLibraryTree(nodes: LibraryFile[]): LibraryFile[] {
  const order = [
    "README.md",
    "Freelance OS",
    "Product OS",
    "X Growth OS",
    "AI OS",
  ];

  return [...nodes].sort((a, b) => {
    const ai = order.indexOf(a.name);
    const bi = order.indexOf(b.name);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.name.localeCompare(b.name);
  });
}

export function getPublicLibraryTree(): LibraryFile[] {
  if (!fs.existsSync(CONTENT_ROOT)) {
    return [];
  }
  return sortLibraryTree(buildTree(CONTENT_ROOT));
}

export function getPublicPreviewFile(relativePath: string): {
  title: string;
  content: string;
  path: string;
} {
  const filePath = resolveLibraryPath(relativePath);
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    throw new Error("File not found");
  }
  if (!filePath.endsWith(".md")) {
    throw new Error("Unsupported file");
  }
  const content = fs.readFileSync(filePath, "utf-8");
  const title = path.basename(filePath, ".md");
  return { title, content, path: relativePath };
}

export async function getLibraryTree(
  paymentId: string,
  productSlug: ProductSlug = "builder-os-v1"
): Promise<LibraryFile[]> {
  await assertAccess(paymentId, productSlug);
  if (!fs.existsSync(CONTENT_ROOT)) {
    throw new Error("Content not found");
  }
  return sortLibraryTree(buildTree(CONTENT_ROOT));
}

export async function getLibraryFile(
  paymentId: string,
  relativePath: string,
  productSlug: ProductSlug = "builder-os-v1"
): Promise<{ title: string; content: string; path: string }> {
  await assertAccess(paymentId, productSlug);
  const filePath = resolveLibraryPath(relativePath);
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    throw new Error("File not found");
  }
  if (!filePath.endsWith(".md")) {
    throw new Error("Unsupported file");
  }
  const content = fs.readFileSync(filePath, "utf-8");
  const title = path.basename(filePath, ".md");
  return { title, content, path: relativePath };
}

export function getDefaultLibraryPath(tree: LibraryFile[]): string | null {
  const readme = tree.find((n) => n.name === "README.md");
  if (readme) return readme.path;

  function firstFile(nodes: LibraryFile[]): string | null {
    for (const node of nodes) {
      if (node.type === "file") return node.path;
      if (node.children) {
        const found = firstFile(node.children);
        if (found) return found;
      }
    }
    return null;
  }

  return firstFile(tree);
}
