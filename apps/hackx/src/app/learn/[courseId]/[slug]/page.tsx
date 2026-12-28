import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { auth } from "@/auth";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { LearnGate } from "@/components/learn-gate";
import { LearnWorkspace } from "@/components/learn-workspace";
import { LessonCommentsLoader } from "@/components/lesson-comments-loader";
import { LessonPlayerProvider } from "@/components/lesson-player-context";
import { LessonStage } from "@/components/lesson-stage";
import { COURSES, isCourseId } from "@/lib/courses";
import { canWatchWithAccess, getWatchAccess } from "@/lib/entitlements";
import { formatDuration } from "@/lib/format";
import { listProgress } from "@/lib/progress";
import { pageMetadata } from "@/lib/seo";
import { getVideoBySlug, listVideos, posterSrc } from "@/lib/videos";
import { lessonCode } from "@/lib/weeks";
import { getWhatsAppInvite } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseId: string; slug: string }>;
}): Promise<Metadata> {
  const { courseId, slug } = await params;
  if (!isCourseId(courseId)) {
    return pageMetadata({ title: "lesson", description: "Watch a hackx recording.", path: "/learn", noIndex: true });
  }
  const video = await getVideoBySlug(courseId, slug);
  return pageMetadata({
    title: video?.title ?? COURSES[courseId].name,
    description: COURSES[courseId].tagline,
    path: `/learn/${courseId}/${slug}`,
    noIndex: true,
  });
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ courseId: string; slug: string }>;
}) {
  const { courseId, slug } = await params;
  if (!isCourseId(courseId)) notFound();

  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  const video = await getVideoBySlug(courseId, slug);
  if (!video) notFound();

  const access = await getWatchAccess(email);
  if (!canWatchWithAccess(video, access)) {
    return (
      <LearnGate
        title={email ? "This lesson is in a paid course" : "Sign in to watch"}
        description={
          email
            ? "Enroll to unlock the full recording, or sign in with the email you paid with."
            : "Use the account you enrolled with."
        }
        redirectTo={`/learn/${courseId}/${slug}`}
        checkoutHref={`/checkout?course=${courseId}`}
      />
    );
  }

  const course = COURSES[courseId];
  const [playlist, progressRows, whatsapp] = await Promise.all([
    listVideos(courseId),
    email ? listProgress(email) : Promise.resolve([]),
    email ? getWhatsAppInvite(email, courseId, true) : Promise.resolve(null),
  ]);
  const done = new Set(progressRows.filter((row) => row.completedAt).map((row) => row.videoId));
  const progress = progressRows.find((row) => row.videoId === video.id) ?? null;
  const watchable = playlist.filter((item) => item.status === "ready" && canWatchWithAccess(item, access));
  const index = watchable.findIndex((item) => item.id === video.id);
  const prev = index > 0 ? watchable[index - 1] : null;
  const next = index >= 0 ? watchable[index + 1] : null;
  const code = lessonCode(
    video.week,
    playlist.filter((item) => item.week === video.week).findIndex((item) => item.id === video.id),
  );
  const src = `/api/learn/master?id=${encodeURIComponent(video.id)}`;
  const poster = posterSrc(video);

  return (
    <LearnWorkspace
      courseId={courseId}
      courseName={course.name}
      currentId={video.id}
      whatsapp={whatsapp}
      lessons={playlist.map((item) => ({
        id: item.id,
        slug: item.slug,
        title: item.title,
        durationSec: item.durationSec,
        status: item.status,
        completed: done.has(item.id),
        week: item.week,
        weekTitle: item.weekTitle,
      }))}
    >
      <LessonPlayerProvider>
        <h2 className="text-lg tracking-tight break-words text-primary">
          <span className="mr-2 text-sm font-normal tabular-nums text-secondary">{code}</span>
          {video.title}
          {video.durationSec ? (
            <span className="mt-1 block text-sm font-normal text-secondary sm:mt-0 sm:ml-2 sm:inline">
              {formatDuration(video.durationSec)}
            </span>
          ) : null}
        </h2>
        <div className="mt-3">
          {video.status === "ready" ? (
            <LessonStage
              src={src}
              title={video.title}
              poster={poster || undefined}
              videoId={video.id}
              startAt={progress && !progress.completedAt ? progress.positionSec : 0}
            />
          ) : (
            <div className="rounded-2xl border border-primary/[0.08] bg-card px-5 py-16 text-center text-sm text-secondary">
              This lesson is still processing. Come back in a bit.
            </div>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-sm">
          {prev ? (
            <Link
              href={`/learn/${courseId}/${prev.slug}`}
              className="inline-flex items-center gap-1.5 text-secondary transition-colors duration-150 hover:text-primary"
            >
              <ChevronLeft className="size-3.5" />
              Previous
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              href={`/learn/${courseId}/${next.slug}`}
              className="inline-flex items-center gap-1.5 font-medium text-primary transition-colors duration-150 hover:text-accent"
            >
              Next
              <ChevronRight className="size-3.5" />
            </Link>
          ) : null}
        </div>
        {video.status === "ready" ? (
          <Suspense
            fallback={<p className="mx-auto mt-10 max-w-3xl text-[13px] text-primary/35">Loading comments…</p>}
          >
            <LessonCommentsLoader videoId={video.id} email={email} />
          </Suspense>
        ) : null}
      </LessonPlayerProvider>
    </LearnWorkspace>
  );
}
