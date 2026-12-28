"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Shield } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { ADMIN_USERS_PAGE_SIZE, type PageMeta } from "@/lib/pagination";
import { Container, PageHeader } from "@/components/PageShell";
import { UserAvatar } from "@/components/UserAvatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { SelectField } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { profilePath } from "@/lib/username";
import type { UserProfile, UserRole } from "@/server/types/User";

type AdminUser = UserProfile & { role: UserRole };

const ROLE_LABEL: Record<UserRole, string> = {
  student: "Student",
  coach: "Coach / teacher",
  admin: "Admin",
};

const EMPTY_META: PageMeta = {
  total: 0,
  limit: ADMIN_USERS_PAGE_SIZE,
  offset: 0,
  hasMore: false,
  page: 1,
  pageCount: 1,
};

export default function AdminPage() {
  const router = useRouter();
  const { profile, loading } = useAuth();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [meta, setMeta] = useState<PageMeta>(EMPTY_META);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const role = profile?.role ?? "student";

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedQuery(query.trim()), 250);
    return () => window.clearTimeout(id);
  }, [query]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery]);

  const load = useCallback(async (nextPage: number, q: string) => {
    setUsers(null);
    const params = new URLSearchParams({
      page: String(nextPage),
      limit: String(ADMIN_USERS_PAGE_SIZE),
    });
    if (q) params.set("q", q);
    const data = await apiFetch<{ users: AdminUser[]; pagination: PageMeta }>(
      `/api/admin/users?${params}`,
    );
    setUsers(data.users);
    setMeta(data.pagination);
  }, []);

  useEffect(() => {
    if (role !== "admin") return;
    load(page, debouncedQuery).catch((err) => {
      toast.error("Could not load players", { description: errorMessage(err) });
      setUsers([]);
      setMeta(EMPTY_META);
    });
  }, [role, page, debouncedQuery, load]);

  const promote = async (username: string, next: UserRole) => {
    setBusy(username);
    try {
      await apiFetch("/api/admin/set-role", {
        method: "POST",
        body: JSON.stringify({ username, role: next }),
      });
      setUsers((rows) =>
        rows?.map((row) => (row.username === username ? { ...row, role: next } : row)) ?? null,
      );
      toast.success("Role updated", { description: `@${username} is now ${ROLE_LABEL[next]}.` });
    } catch (err) {
      toast.error("Could not update role", { description: errorMessage(err) });
    } finally {
      setBusy(null);
    }
  };

  if (!loading && role !== "admin") {
    return (
      <Container size="md">
        <PageHeader eyebrow="Admin" title="Players" />
        <EmptyState
          icon={<Shield className="h-5 w-5" />}
          title="Admins only"
          description="Listing players and promoting coaches is limited to administrators."
        />
      </Container>
    );
  }

  const from = meta.total === 0 ? 0 : meta.offset + 1;
  const to = Math.min(meta.offset + meta.limit, meta.total);

  return (
    <Container size="lg" className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Admin"
        title="Players"
        description="Search accounts and promote a player to coach / teacher. Open a row to see the full profile."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {users !== null ? <Badge tone="brand">{meta.total} accounts</Badge> : null}
            <Button asChild size="sm" variant="secondary">
              <Link href="/admin/feedback">Feedback inbox</Link>
            </Button>
          </div>
        }
      />

      <Card>
        <CardHeader
          title="Directory"
          action={
            <Button asChild size="sm" variant="secondary">
              <Link href="/teams">Create a tournament</Link>
            </Button>
          }
        />
        <CardBody className="space-y-4">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search username, name, or email"
            aria-label="Search players"
          />
          {users === null ? (
            <SkeletonRows rows={8} cols={5} />
          ) : users.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No matching players"
              description="Try another name or username."
            />
          ) : (
            <>
              <Table>
                <THead>
                  <tr>
                    <TH>Player</TH>
                    <TH>Email</TH>
                    <TH>Role</TH>
                    <TH className="text-right">Rapid</TH>
                    <TH className="text-right">Promote</TH>
                  </tr>
                </THead>
                <TBody>
                  {users.map((user) => (
                    <TR
                      key={user.uid}
                      className="cursor-pointer"
                      onClick={() => router.push(profilePath(user.username))}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          router.push(profilePath(user.username));
                        }
                      }}
                      tabIndex={0}
                      aria-label={`Open ${user.name}'s profile`}
                    >
                      <TD>
                        <span className="inline-flex min-w-0 items-center gap-2.5">
                          <UserAvatar
                            name={user.name || user.username}
                            photoURL={user.photoURL}
                            size="sm"
                          />
                          <span>
                            <span className="block font-semibold">{user.name}</span>
                            <span className="text-xs text-muted">@{user.username}</span>
                          </span>
                        </span>
                      </TD>
                      <TD className="text-sm text-muted">{user.email}</TD>
                      <TD>
                        <Badge tone={user.role === "admin" ? "brand" : "neutral"}>
                          {ROLE_LABEL[user.role]}
                        </Badge>
                      </TD>
                      <TD className="text-right font-mono tabular">{user.ratings?.rapid ?? "—"}</TD>
                      <TD className="text-right" onClick={(e) => e.stopPropagation()}>
                        <SelectField
                          aria-label={`Role for ${user.username}`}
                          value={user.role}
                          disabled={busy === user.username}
                          onChange={(e) => void promote(user.username, e.target.value as UserRole)}
                          className="ml-auto sm:w-44"
                        >
                          <option value="student">Student</option>
                          <option value="coach">Coach / teacher</option>
                          <option value="admin">Admin</option>
                        </SelectField>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
              <Pagination
                page={meta.page}
                pageCount={meta.pageCount}
                total={meta.total}
                from={from}
                to={to}
                onPageChange={setPage}
              />
            </>
          )}
        </CardBody>
      </Card>
    </Container>
  );
}
