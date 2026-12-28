import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/auth";
import { LearnGate } from "@/components/learn-gate";
import { LearnWorkspace } from "@/components/learn-workspace";
import { CourseSyllabus } from "@/components/course-syllabus";
import { COURSES, isCourseId } from "@/lib/courses";
import { canAccessCourse } from "@/lib/entitlements";
import { getContinueTarget, listProgress } from "@/lib/progress";
import { pageMetadata } from "@/lib/seo";
import { getSyllabiForTracks } from "@/lib/syllabus";
import { listVideos } from "@/lib/videos";
import { getWhatsAppInvite } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseId: string }>;
}): Promise<Metadata> {
  const { courseId } = await params;
  if (!isCourseId(courseId)) {
    return pageMetadata({ title: "course", description: "Your recordings.", path: "/learn", noIndex: true });
  }
  const course = COURSES[courseId];
  return pageMetadata({
    title: course.name,
    description: course.tagline,
    path: `/learn/${courseId}`,
    noIndex: true,
  });
}

export default async function LearnCoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  if (!isCourseId(courseId)) notFound();

  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  const course = COURSES[courseId];
  if (!(await canAccessCourse(email, courseId))) {
    return (
      <LearnGate
        title={email ? `Enroll in ${course.name}` : "Sign in to continue"}
        description={
          email
            ? "This account does not have this course yet."
            : "Use the account you enrolled with, or enroll from checkout."
        }
        redirectTo={`/learn/${courseId}`}
        checkoutHref={`/checkout?course=${courseId}`}
      />
    );
  }

  const [lessons, progressRows, whatsapp, syllabi] = await Promise.all([
    listVideos(courseId),
    listProgress(email),
    getWhatsAppInvite(email, courseId, true),
    getSyllabiForTracks(course.tracks),
  ]);
  const videoById = new Map(lessons.map((video) => [video.id, video]));
  const resume = getContinueTarget(
    progressRows.filter((row) => row.courseId === courseId),
    videoById,
  );
  const firstReady = lessons.find((video) => video.status === "ready");
  const dest = resume?.video ?? firstReady;
  if (dest) redirect(`/learn/${courseId}/${dest.slug}`);

  return (
    <LearnWorkspace
      courseId={courseId}
      courseName={course.name}
      lessons={[]}
      whatsapp={whatsapp}
      tracks={course.tracks}
      syllabi={syllabi}
    >
      <div className="mx-auto w-full max-w-4xl">
        <p className="rounded-2xl border border-primary/[0.08] bg-card px-4 py-3 text-sm leading-relaxed text-secondary sm:px-5">
          Recordings will be uploaded soon. You already have the course — this is the syllabus they&apos;ll follow.
        </p>
        <ul className="mt-6 space-y-2 text-sm text-secondary">
          {course.includes.map((item) => (
            <li key={item} className="flex gap-2">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-accent/80" />
              {item}
            </li>
          ))}
        </ul>
        <div className="mt-10">
          <CourseSyllabus tracks={course.tracks} syllabi={syllabi} embedded />
        </div>
      </div>
    </LearnWorkspace>
  );
}
