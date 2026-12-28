import type { LibraryFile } from "@/lib/library";

export const OS_SECTIONS = [
  {
    name: "Freelance OS",
    tagline: "Outreach, proposals, contracts, invoices",
    accent: "#2563eb",
  },
  {
    name: "Product OS",
    tagline: "PRD, MVP checklist, launch, pricing",
    accent: "#7c3aed",
  },
  {
    name: "X Growth OS",
    tagline: "Threads, hooks, content calendar",
    accent: "#0ea5e9",
  },
  {
    name: "AI OS",
    tagline: "725+ Cursor, Claude & GPT prompts",
    accent: "#059669",
  },
] as const;

export function findFirstFileInTree(nodes: LibraryFile[]): string | null {
  for (const node of nodes) {
    if (node.type === "file") return node.path;
    if (node.children) {
      const found = findFirstFileInTree(node.children);
      if (found) return found;
    }
  }
  return null;
}

export function collectFolderPaths(node: LibraryFile): string[] {
  const paths = [node.path];
  if (node.children) {
    for (const child of node.children) {
      if (child.type === "folder") {
        paths.push(...collectFolderPaths(child));
      }
    }
  }
  return paths;
}

export function findOsFolder(
  tree: LibraryFile[],
  osName: string
): LibraryFile | undefined {
  return tree.find((n) => n.name === osName && n.type === "folder");
}

export function countFilesInFolder(node: LibraryFile): number {
  if (node.type === "file") return 1;
  return (node.children ?? []).reduce((n, c) => n + countFilesInFolder(c), 0);
}
