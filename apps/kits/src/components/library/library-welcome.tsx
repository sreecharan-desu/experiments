export function countLibraryResources(nodes: import("@/lib/library").LibraryFile[]): number {
  let count = 0;
  for (const node of nodes) {
    if (node.type === "file") count += 1;
    if (node.children) count += countLibraryResources(node.children);
  }
  return count;
}

export function getBreadcrumb(path: string): string[] {
  return path.replace(/\.md$/, "").split("/").filter(Boolean);
}
