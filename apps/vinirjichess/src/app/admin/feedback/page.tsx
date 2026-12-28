"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageSquare, Shield } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { Container, PageHeader } from "@/components/PageShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { profilePath } from "@/lib/username";
import type { FeedbackReport, FeedbackStatus } from "@/server/types/Feedback";

function formatWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export default function AdminFeedbackPage() {
  const { profile, loading } = useAuth();
  const [reports, setReports] = useState<FeedbackReport[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const role = profile?.role ?? "student";

  const load = useCallback(async () => {
    setReports(null);
    const data = await apiFetch<{ reports: FeedbackReport[] }>("/api/admin/feedback");
    setReports(data.reports);
  }, []);

  useEffect(() => {
    if (role !== "admin") return;
    load().catch((err) => {
      toast.error("Could not load feedback", { description: errorMessage(err) });
      setReports([]);
    });
  }, [role, load]);

  const setStatus = async (reportId: string, status: FeedbackStatus) => {
    setBusyId(reportId);
    try {
      const data = await apiFetch<{ report: FeedbackReport; notified?: boolean }>(
        `/api/admin/feedback/${reportId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        },
      );
      setReports((rows) =>
        rows?.map((row) => (row.reportId === reportId ? data.report : row)) ?? null,
      );
      if (status === "done") {
        toast.success(data.notified ? "Marked done · Push sent to player" : "Marked done");
      } else {
        toast.success("Reopened");
      }
    } catch (err) {
      toast.error("Could not update", { description: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  if (!loading && role !== "admin") {
    return (
      <Container size="md">
        <PageHeader eyebrow="Admin" title="Feedback" />
        <EmptyState
          icon={<Shield className="h-5 w-5" />}
          title="Admins only"
          description="Bug reports and feedback are limited to administrators."
        />
      </Container>
    );
  }

  const openCount = reports?.filter((r) => r.status === "open").length ?? 0;

  return (
    <Container size="lg" className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Admin"
        title="Feedback"
        description="Bugs and ideas submitted from the Feedback button on any page."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {reports !== null ? (
              <Badge tone="brand">{openCount} open</Badge>
            ) : null}
            <Button asChild size="sm" variant="secondary">
              <Link href="/admin">Players</Link>
            </Button>
          </div>
        }
      />

      <Card>
        <CardHeader title="Inbox" />
        <CardBody className="space-y-4">
          {reports === null ? (
            <SkeletonRows rows={6} cols={3} />
          ) : reports.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="h-5 w-5" />}
              title="No reports yet"
              description="When someone taps Feedback and sends a note, it shows up here."
            />
          ) : (
            <ul className="divide-y divide-ink/8">
              {reports.map((report) => (
                <li key={report.reportId} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={report.kind === "bug" ? "danger" : "neutral"}>
                        {report.kind === "bug" ? "Bug" : "Feedback"}
                      </Badge>
                      <Badge tone={report.status === "open" ? "brand" : "neutral"}>
                        {report.status}
                      </Badge>
                      <span className="text-xs text-muted">{formatWhen(report.createdAt)}</span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-ink">{report.message}</p>
                    <p className="text-xs text-muted">
                      <Link
                        href={profilePath(report.username)}
                        className="font-semibold text-ink underline-offset-2 hover:underline"
                      >
                        {report.name}
                      </Link>
                      <span> · @{report.username}</span>
                      {report.email ? <span> · {report.email}</span> : null}
                      <span className="block font-mono sm:inline sm:before:content-['·_']">
                        {report.pagePath}
                      </span>
                    </p>
                  </div>
                  <div className="shrink-0">
                    {report.status === "open" ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={busyId === report.reportId}
                        onClick={() => void setStatus(report.reportId, "done")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                        Done
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        loading={busyId === report.reportId}
                        onClick={() => void setStatus(report.reportId, "open")}
                      >
                        Reopen
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </Container>
  );
}
