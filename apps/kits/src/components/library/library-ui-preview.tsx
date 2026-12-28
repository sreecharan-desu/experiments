import type { CSSProperties, ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ChevronDown,
  ChevronRight,
  Copy,
  FileText,
  LayoutGrid,
  Search,
  User,
} from "lucide-react";
import { BuilderOsMark } from "@/components/icons/builder-os-mark";
import { getBreadcrumb } from "@/components/library/library-welcome";
import {
  countFilesInFolder,
  findOsFolder,
  OS_SECTIONS,
} from "@/components/library/library-os-sections";
import { PRODUCTS } from "@/lib/constants";
import {
  getPublicLibraryTree,
  getPublicPreviewFile,
  type LibraryFile,
} from "@/lib/library";
import { cn } from "@/lib/utils";

const PREVIEW_FILE = "Freelance OS/Proposals/SaaS Proposal.md";

const EXPANDED_FOLDERS = new Set([
  "Freelance OS",
  "Freelance OS/Proposals",
]);

function prepareMarkdownContent(content: string): string {
  return content.replace(/\{\{([^}]+)\}\}/g, "`{{$1}}`");
}

function PreviewMarkdownCode({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  const text = String(children ?? "").replace(/`/g, "");
  if (/^\{\{[^}]+\}\}$/.test(text)) {
    return <span className="var-placeholder library-preview-var">{text}</span>;
  }
  const isBlock = className?.includes("language-");
  if (isBlock) {
    return (
      <pre>
        <code className={className}>{children}</code>
      </pre>
    );
  }
  return <code className={className}>{children}</code>;
}

function PreviewTreeItem({
  node,
  depth,
  activePath,
  compact,
}: {
  node: LibraryFile;
  depth: number;
  activePath: string;
  compact?: boolean;
}) {
  const isFolder = node.type === "folder";
  const isOpen = EXPANDED_FOLDERS.has(node.path);
  const isActive = activePath === node.path;

  if (
    compact &&
    depth === 0 &&
    node.name !== "README.md" &&
    node.name !== "Freelance OS"
  ) {
    return (
      <div
        className={cn(
          "library-preview-tree-row",
          depth === 0 ? "mt-3 first:mt-0" : "mt-0.5"
        )}
        style={{ paddingLeft: `${4 + depth * 12}px` }}
      >
        <ChevronRight className="h-3 w-3 shrink-0 text-muted-2" />
        <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-ink/70">
          {node.name}
        </span>
      </div>
    );
  }

  if (isFolder) {
    return (
      <div>
        <div
          className={cn(
            "library-preview-tree-row",
            depth === 0 ? "mt-3 first:mt-0" : "mt-0.5"
          )}
          style={{ paddingLeft: `${4 + depth * 12}px` }}
        >
          {isOpen ? (
            <ChevronDown className="h-3 w-3 shrink-0 text-muted-2" />
          ) : (
            <ChevronRight className="h-3 w-3 shrink-0 text-muted-2" />
          )}
          <span
            className={cn(
              "min-w-0 flex-1 truncate",
              depth === 0
                ? "text-[13px] font-medium text-ink/80"
                : "text-[13px] text-muted"
            )}
          >
            {node.name}
          </span>
        </div>
        {isOpen &&
          node.children?.map((child) => (
            <PreviewTreeItem
              key={child.path}
              node={child}
              depth={depth + 1}
              activePath={activePath}
              compact={compact}
            />
          ))}
      </div>
    );
  }

  const label = node.name.replace(/\.md$/, "");

  return (
    <div
      className={cn(
        "library-preview-tree-row library-preview-tree-file library-preview-tree-anim",
        isActive && "library-preview-tree-file--active library-preview-tree-anim--active"
      )}
      style={{ paddingLeft: `${16 + depth * 12}px` }}
    >
      <FileText className="h-3 w-3 shrink-0 opacity-40" strokeWidth={1.75} />
      <span className="truncate">{label}</span>
    </div>
  );
}

function PreviewOsNav({ tree }: { tree: LibraryFile[] }) {
  return (
    <div className="library-os-nav">
      <p className="library-os-nav-label">Inside this kit</p>
      <div className="library-os-nav-grid">
        {OS_SECTIONS.map((section, index) => {
          const folder = findOsFolder(tree, section.name);
          if (!folder) return null;
          const fileCount = countFilesInFolder(folder);
          const isActive = section.name === "Freelance OS";

          return (
            <div
              key={section.name}
              className={cn(
                "library-os-chip library-preview-chip-anim",
                isActive && "library-os-chip--active library-preview-chip-anim--active"
              )}
              style={
                {
                  "--os-accent": section.accent,
                  "--chip-delay": `${0.52 + index * 0.07}s`,
                } as CSSProperties
              }
            >
              <span className="library-os-chip-name">{section.name}</span>
              <span className="library-os-chip-meta">{fileCount} templates</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

type LibraryUiPreviewProps = {
  mobilePeek?: boolean;
  thumbnail?: boolean;
  className?: string;
};

export function LibraryUiPreview({
  mobilePeek,
  thumbnail,
  className,
}: LibraryUiPreviewProps) {
  const tree = getPublicLibraryTree();
  const file = getPublicPreviewFile(PREVIEW_FILE);
  const product = PRODUCTS["builder-os-v1"];
  const breadcrumbs = getBreadcrumb(file.path);
  const lineLimit = mobilePeek ? 14 : 20;
  const markdown = prepareMarkdownContent(
    file.content.split("\n").slice(0, lineLimit).join("\n")
  );

  return (
    <div
      className={cn(
        "library-preview",
        !thumbnail && "library-preview--animated",
        mobilePeek && "library-preview--peek",
        thumbnail && "library-preview--thumbnail",
        className
      )}
      aria-hidden
    >
      <div className="library-preview-shell">
        <header className="library-preview-header">
          <div className="library-preview-header-brand">
            <BuilderOsMark size={22} variant="light" showBadge={false} />
            <p className="truncate">{product.name}</p>
          </div>
          <div className="library-preview-header-actions">
            <span className="library-preview-ghost hidden md:inline-flex">
              <LayoutGrid className="h-3 w-3" />
              Catalog
            </span>
            <span className="library-preview-ghost">
              <User className="h-3 w-3" />
              <span className="hidden sm:inline">Details</span>
            </span>
          </div>
        </header>

        <div className="library-preview-body">
          <aside className="library-preview-sidebar">
            <div className="library-preview-search">
              <Search className="h-3 w-3 text-muted-2" strokeWidth={1.75} />
              <span>Search…</span>
            </div>

            <nav className="library-preview-nav">
              <PreviewOsNav tree={tree} />
              {tree.map((node) => (
                <PreviewTreeItem
                  key={node.path}
                  node={node}
                  depth={0}
                  activePath={PREVIEW_FILE}
                  compact
                />
              ))}
            </nav>
          </aside>

          <main className="library-preview-main">
            <article className="library-preview-doc">
              <div className="library-preview-doc-top">
                <p className="library-preview-breadcrumb">
                  {breadcrumbs.join(" / ")}
                </p>
                <span className="library-preview-ghost library-preview-copy library-preview-copy-anim">
                  <Copy className="h-3 w-3 opacity-50" />
                  Copy
                </span>
              </div>

              <div className="library-preview-prose">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{ code: PreviewMarkdownCode }}
                >
                  {markdown}
                </ReactMarkdown>
              </div>
            </article>
          </main>
        </div>
      </div>
    </div>
  );
}
