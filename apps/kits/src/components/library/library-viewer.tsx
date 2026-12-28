"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  Copy,
  Download,
  FileText,
  Folder,
  Home,
  LayoutGrid,
  Loader2,
  LogOut,
  Menu,
  Search,
  User,
  X,
} from "lucide-react";
import { AccountMenu } from "@/components/ui/account-menu";
import { BuilderOsMark } from "@/components/icons/builder-os-mark";
import {
  countLibraryResources,
  getBreadcrumb,
} from "@/components/library/library-welcome";
import {
  LibraryWelcomeCards,
} from "@/components/library/library-explore";
import { collectFolderPaths } from "@/components/library/library-os-sections";
import { VariablesPanel } from "@/components/library/variables-panel";
import {
  MarkdownVariableCode,
  VariableProvider,
} from "@/components/library/inline-variable";
import { useVariableStore } from "@/hooks/use-variable-store";
import { APP_SHELL } from "@/lib/layout";
import type { LibraryFile } from "@/lib/library";
import {
  applyAllVariables,
  getRemainingTokens,
} from "@/lib/variable-store";
import { cn } from "@/lib/utils";
import {
  isAccessDeniedError,
  queueSessionLoggedOutToast,
} from "@/lib/auth-toast";

type FileContent = {
  title: string;
  content: string;
  path: string;
};

function prepareMarkdownContent(content: string): string {
  return content.replace(/\{\{([^}]+)\}\}/g, "`{{$1}}`");
}

const markdownComponents = {
  code: MarkdownVariableCode,
};

function nodeMatchesSearch(node: LibraryFile, query: string): boolean {
  const haystack = `${node.name} ${node.path}`.toLowerCase();
  return haystack.includes(query);
}

function filterLibraryTree(nodes: LibraryFile[], query: string): LibraryFile[] {
  return nodes.reduce<LibraryFile[]>((acc, node) => {
    const matches = nodeMatchesSearch(node, query);

    if (node.type === "file") {
      if (matches) acc.push(node);
      return acc;
    }

    const filteredChildren = node.children
      ? filterLibraryTree(node.children, query)
      : [];

    if (matches) {
      acc.push({
        ...node,
        children: node.children ?? [],
      });
    } else if (filteredChildren.length > 0) {
      acc.push({
        ...node,
        children: filteredChildren,
      });
    }

    return acc;
  }, []);
}

function TreeItem({
  node,
  depth,
  activePath,
  expanded,
  forceExpand,
  onToggle,
  onSelect,
}: {
  node: LibraryFile;
  depth: number;
  activePath: string | null;
  expanded: Set<string>;
  forceExpand?: boolean;
  onToggle: (path: string) => void;
  onSelect: (path: string) => void;
}) {
  const isFolder = node.type === "folder";
  const isOpen = forceExpand || expanded.has(node.path);
  const isActive = activePath === node.path;

  if (isFolder) {
    return (
      <div>
        <button
          type="button"
          onClick={() => onToggle(node.path)}
          className={cn(
            "library-tree-folder flex w-full items-center gap-1.5 rounded-md py-1 pr-2 text-left transition-colors hover:bg-black/[0.04]",
            depth === 0 ? "mt-1.5 first:mt-0" : "mt-0.5"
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
        </button>
        {isOpen && node.children && (
          <div>
            {node.children.map((child) => (
              <TreeItem
                key={child.path}
                node={child}
                depth={depth + 1}
                activePath={activePath}
                expanded={expanded}
                forceExpand={forceExpand}
                onToggle={onToggle}
                onSelect={onSelect}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const label = node.name.replace(/\.md$/, "");

  return (
    <button
      type="button"
      onClick={() => onSelect(node.path)}
      className={cn(
        "flex w-full items-center gap-1.5 rounded-md py-1 pr-2 text-left text-[13px] transition-colors",
        isActive
          ? "bg-black/[0.06] font-medium text-ink"
          : "text-muted hover:bg-black/[0.04] hover:text-ink"
      )}
      style={{ paddingLeft: `${16 + depth * 12}px` }}
    >
      <FileText className="h-3 w-3 shrink-0 opacity-40" strokeWidth={1.75} />
      <span className="truncate">{label}</span>
    </button>
  );
}

export function LibraryViewer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status: sessionStatus } = useSession();
  const urlPaymentId = searchParams.get("payment_id") ?? "";

  const [paymentId, setPaymentId] = useState(urlPaymentId);
  const [tree, setTree] = useState<LibraryFile[]>([]);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [file, setFile] = useState<FileContent | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [fileLoading, setFileLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [variablesOpen, setVariablesOpen] = useState(false);

  const redirectHomeLoggedOut = useCallback(() => {
    queueSessionLoggedOutToast();
    router.replace("/");
  }, [router]);

  const {
    store,
    loaded: varsLoaded,
    syncing,
    updateToken,
    saveProfile,
  } = useVariableStore(paymentId);

  const isWelcome = file?.path === "README.md";
  const breadcrumbs = file ? getBreadcrumb(file.path) : [];
  const displayContent = file ? prepareMarkdownContent(file.content) : "";
  const remainingPlaceholders = file
    ? getRemainingTokens(file.content, store, file.path)
    : [];
  const copyText = file
    ? applyAllVariables(file.content, store, file.path)
    : "";

  const loadFile = useCallback(
    async (filePath: string) => {
      setFileLoading(true);
      setError("");
      try {
        const res = await fetch(
          `/api/library/file?payment_id=${encodeURIComponent(paymentId)}&path=${encodeURIComponent(filePath)}`
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to load");
        setFile(data);
        setActivePath(filePath);
        setSidebarOpen(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load file");
      } finally {
        setFileLoading(false);
      }
    },
    [paymentId]
  );

  useEffect(() => {
    let cancelled = false;

    async function resolveAccess() {
      if (urlPaymentId) {
        setPaymentId(urlPaymentId);
        return urlPaymentId;
      }

      const res = await fetch("/api/library/access");
      const data = await res.json();
      if (cancelled) return null;
      if (data.paymentId) {
        setPaymentId(data.paymentId);
        return data.paymentId as string;
      }
      return null;
    }

    async function init() {
      setLoading(true);
      setError("");
      let accessDenied = false;
      try {
        const resolvedId = await resolveAccess();
        if (!resolvedId) {
          accessDenied = true;
          redirectHomeLoggedOut();
          return;
        }

        const treeRes = await fetch(
          `/api/library/tree?payment_id=${encodeURIComponent(resolvedId)}`
        );

        const data = await treeRes.json();
        if (!treeRes.ok) {
          const message = data.error ?? "Access denied";
          if (treeRes.status === 401 || message === "Access denied") {
            accessDenied = true;
            redirectHomeLoggedOut();
            return;
          }
          throw new Error(message);
        }

        setTree(data.tree);
        const allFolders = new Set<string>();
        function collectFolders(nodes: LibraryFile[]) {
          for (const n of nodes) {
            if (n.type === "folder") {
              allFolders.add(n.path);
              if (n.children) collectFolders(n.children);
            }
          }
        }
        collectFolders(data.tree);
        setExpanded(allFolders);

        const defaultPath =
          data.tree.find((n: LibraryFile) => n.name === "README.md")?.path ??
          data.tree[0]?.children?.[0]?.path ??
          data.tree[0]?.path;
        if (defaultPath) {
          setFileLoading(true);
          const fileRes = await fetch(
            `/api/library/file?payment_id=${encodeURIComponent(resolvedId)}&path=${encodeURIComponent(defaultPath)}`
          );
          const fileData = await fileRes.json();
          if (!fileRes.ok) throw new Error(fileData.error ?? "Failed to load");
          setFile(fileData);
          setActivePath(defaultPath);
          setFileLoading(false);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load library";
        if (isAccessDeniedError(message)) {
          accessDenied = true;
          redirectHomeLoggedOut();
          return;
        }
        setError(message);
      } finally {
        if (!cancelled && !accessDenied) {
          setLoading(false);
        }
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [urlPaymentId, redirectHomeLoggedOut]);

  const jumpToSection = useCallback(
    (folderPath: string, filePath: string | null) => {
      const folder = tree.find((n) => n.path === folderPath);
      if (folder) {
        setExpanded((prev) => {
          const next = new Set(prev);
          next.add(folderPath);
          for (const p of collectFolderPaths(folder)) next.add(p);
          return next;
        });
      }
      if (filePath) void loadFile(filePath);
      setSidebarOpen(false);
    },
    [tree, loadFile]
  );

  const toggleFolder = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const copyContent = async () => {
    if (!copyText) return;
    await navigator.clipboard.writeText(copyText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredTree = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tree;
    return filterLibraryTree(tree, q);
  }, [tree, search]);

  const isSearching = Boolean(search.trim());

  if (loading) {
    return (
      <div className="library-shell flex min-h-0 flex-1 items-center justify-center bg-paper">
        <Loader2 className="h-5 w-5 animate-spin text-muted-2" />
      </div>
    );
  }

  if (error && !tree.length) {
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <p className="text-[15px] font-semibold text-ink">Something went wrong</p>
        <p className="mt-2 text-[13px] text-muted">{error}</p>
      </div>
    );
  }

  return (
      <div className="library-shell flex min-h-0 flex-1 flex-col overflow-hidden bg-paper">
      <header
        className={`library-header glass-header relative z-50 flex h-12 shrink-0 items-center justify-between gap-3 ${APP_SHELL}`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            className="flex size-8 shrink-0 items-center justify-center rounded-md hover:bg-black/[0.04] lg:hidden"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
          <nav
            className="library-app-brand flex min-w-0 items-center gap-2"
            aria-label="App location"
          >
            <Link href="/products" className="library-nav-exit">
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <LayoutGrid className="h-3.5 w-3.5 shrink-0 sm:hidden" strokeWidth={2} />
              <span className="hidden sm:inline">All kits</span>
              <span className="sm:hidden">Kits</span>
            </Link>
            <span className="text-[12px] text-line-strong" aria-hidden>
              /
            </span>
            <button
              type="button"
              onClick={() => loadFile("README.md")}
              title="Back to kit home"
              className={cn(
                "library-nav-kit-home",
                isWelcome && "library-nav-kit-home--active"
              )}
            >
              <BuilderOsMark size={18} variant="light" showBadge={false} />
              <span className="truncate">Builder OS</span>
            </button>
          </nav>
        </div>

        {!isWelcome && breadcrumbs.length > 0 && (
          <p className="library-header-crumb pointer-events-none absolute left-1/2 hidden max-w-[min(38%,24rem)] -translate-x-1/2 truncate lg:block">
            {breadcrumbs.join(" / ")}
          </p>
        )}

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          {!isWelcome && file && (
            <button
              type="button"
              onClick={copyContent}
              className="library-ghost-btn"
            >
              <Copy className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setVariablesOpen((open) => !open)}
            className={cn(
              "library-ghost-btn",
              variablesOpen && "bg-black/[0.06] text-ink"
            )}
            aria-expanded={variablesOpen}
          >
            <User className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Your details</span>
          </button>
          <a
            href={`/api/downloads?payment_id=${paymentId}`}
            className="library-ghost-btn hidden sm:inline-flex"
            download
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </a>

          {sessionStatus === "authenticated" && session?.user?.email ? (
            <>
              <span className="library-header-divider" aria-hidden />
              <AccountMenu
                email={session.user.email}
                name={session.user.name}
                image={session.user.image}
              />
              <button
                type="button"
                onClick={() => void signOut({ callbackUrl: "/" })}
                className="header-cta cursor-pointer"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4 text-muted" strokeWidth={2} />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </>
          ) : sessionStatus === "loading" ? (
            <div
              className="ml-1 h-8 w-8 animate-pulse rounded-full bg-surface"
              aria-hidden
            />
          ) : null}
        </div>
      </header>

      <VariablesPanel
        open={variablesOpen}
        onClose={() => setVariablesOpen(false)}
        profile={store.profile}
        onSave={saveProfile}
        syncing={syncing}
      />

      <div className="relative flex min-h-0 flex-1">
        <aside
          className={cn(
            "library-sidebar z-20 flex w-[252px] shrink-0 flex-col min-h-0 lg:w-[268px]",
            "absolute inset-y-0 left-0 transition-transform duration-200 lg:static lg:translate-x-0",
            sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          )}
        >
          <div className="shrink-0 border-b border-line/50 px-3 py-2.5">
            <div className="library-search">
              <Search className="library-search-icon" strokeWidth={1.75} />
              <input
                type="search"
                placeholder="Search templates…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="library-search-input"
              />
            </div>
          </div>

          <nav className="library-sidebar-nav">
            {filteredTree.length === 0 ? (
              <p className="library-search-empty">
                No templates match &ldquo;{search.trim()}&rdquo;
              </p>
            ) : (
              filteredTree.map((node) => (
                <TreeItem
                  key={node.path}
                  node={node}
                  depth={0}
                  activePath={activePath}
                  expanded={expanded}
                  forceExpand={isSearching}
                  onToggle={toggleFolder}
                  onSelect={loadFile}
                />
              ))
            )}
          </nav>

          <div className="library-sidebar-footer">
            {!isWelcome && (
              <button
                type="button"
                onClick={() => loadFile("README.md")}
                className="library-sidebar-nav-link"
              >
                <Home className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                Kit home
              </button>
            )}
            <Link href="/products" className="library-sidebar-nav-link">
              <LayoutGrid className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              All kits
            </Link>
          </div>
        </aside>

        {sidebarOpen && (
          <button
            type="button"
            className="absolute inset-0 z-10 bg-ink/15 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          />
        )}

        <main className="library-main min-h-0 min-w-0 flex-1 overflow-y-auto bg-paper">
          {fileLoading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-muted-2" />
            </div>
          ) : file ? (
            <article className="library-page">
              {!isWelcome && (
                <button
                  type="button"
                  onClick={() => loadFile("README.md")}
                  className="library-page-home-link"
                >
                  <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
                  Back to kit home
                </button>
              )}

              {!isWelcome && breadcrumbs.length > 0 && (
                <p className="library-breadcrumb lg:hidden">
                  {breadcrumbs.join(" / ")}
                </p>
              )}

              {!isWelcome && remainingPlaceholders.length > 0 && (
                <p className="library-hint">
                  Click highlighted fields to fill inline —{" "}
                  {remainingPlaceholders.slice(0, 4).map((token, i) => (
                    <span key={token}>
                      {i > 0 && ", "}
                      <span className="var-placeholder">{`{{${token}}}`}</span>
                    </span>
                  ))}
                  {remainingPlaceholders.length > 4 &&
                    ` +${remainingPlaceholders.length - 4} more`}
                </p>
              )}

              <div className="library-prose">
                {file && varsLoaded ? (
                  <VariableProvider
                    filePath={file.path}
                    store={store}
                    updateToken={updateToken}
                  >
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={markdownComponents}
                    >
                      {displayContent}
                    </ReactMarkdown>
                  </VariableProvider>
                ) : (
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-2" />
                )}
              </div>

              {isWelcome && (
                <LibraryWelcomeCards tree={tree} onJump={jumpToSection} />
              )}
            </article>
          ) : null}
        </main>
      </div>
    </div>
  );
}
