import Link from "next/link";
import { auth } from "@/auth";
import { SignInButtons } from "@/components/sign-in-buttons";
import { CourseThumb } from "@/components/course-thumb";
import { COURSE_LIST, COURSES, type CourseId } from "@/lib/courses";
import { getCatalog, pricedCourse } from "@/lib/catalog";
import { canWatchWithAccess, getWatchAccess } from "@/lib/entitlements";
import { formatDuration, formatINR } from "@/lib/format";
import { getContinueTarget, listProgress } from "@/lib/progress";
import { getMyReferral } from "@/lib/referrals";
import { listCommunity } from "@/lib/whatsapp";
import { ReferralCard } from "@/components/referral-card";
import { WhatsAppCta } from "@/components/whatsapp-cta";
import { pageMetadata } from "@/lib/seo";
import { listVideos } from "@/lib/videos";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "library",
  description: "Your courses and anything still available to enroll in.",
  path: "/learn",
  noIndex: true,
});

export default async function LearnPage() {
  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  if (!email) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-24 sm:px-6">
        <p className="text-sm font-medium text-secondary">Library</p>
        <h1 className="mt-3 text-2xl tracking-tight text-primary">Sign in to continue</h1>
        <p className="mt-3 text-sm leading-relaxed text-secondary">Use the account you enrolled with.</p>
        <div className="mt-8">
          <SignInButtons redirectTo="/learn" />
        </div>
      </div>
    );
  }

  const [access, catalog, videos, progressRows, referral, community] = await Promise.all([
    getWatchAccess(email),
    getCatalog(),
    listVideos(),
    listProgress(email),
    getMyReferral(email),
    listCommunity(),
  ]);
  const owned = access.admin ? COURSE_LIST.map((course) => course.id) : [...access.courses];
  const ownedSet = new Set<CourseId>(owned);
  const whatsappByCourse = Object.fromEntries(
    COURSE_LIST.filter((course) => ownedSet.has(course.id)).map((course) => {
      const item = community[course.id];
      return [course.id, item?.enabled && item.url ? item.url : null] as const;
    }),
  ) as Partial<Record<CourseId, string | null>>;
  const watchableById = new Map(
    videos.filter((video) => canWatchWithAccess(video, access)).map((video) => [video.id, video] as const),
  );
  const continueTarget = getContinueTarget(progressRows, watchableById);
  const progressByVideo = new Map(progressRows.map((row) => [row.videoId, row]));
  const yours = COURSE_LIST.filter((course) => ownedSet.has(course.id));
  const available = COURSE_LIST.filter((course) => !ownedSet.has(course.id)).map((course) =>
    pricedCourse(course, catalog),
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      {continueTarget ? (
        <Link
          href={`/learn/${continueTarget.video.courseId}/${continueTarget.video.slug}`}
          className="mb-10 flex flex-col gap-3 rounded-2xl border border-primary/[0.08] bg-card p-5 transition-colors duration-150 hover:border-primary/20 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="text-xs font-medium text-secondary">Continue</p>
            <p className="mt-1 text-lg tracking-tight text-primary">{continueTarget.video.title}</p>
            <p className="mt-1 text-sm text-secondary">{COURSES[continueTarget.video.courseId].name}</p>
          </div>
          <span className="inline-flex h-10 items-center justify-center rounded-full bg-accent px-4 text-sm font-medium text-white">
            Resume {formatDuration(continueTarget.progress.positionSec) || "lesson"}
          </span>
        </Link>
      ) : null}

      {referral.enabled ? (
        <ReferralCard
          code={referral.code}
          shareUrl={referral.shareUrl}
          creditInr={referral.creditInr}
          referredCount={referral.referredCount}
        />
      ) : null}

      {yours.length > 0 ? (
        <section>
          <h1 className="text-[15px] font-medium tracking-tight text-primary">Your courses</h1>
          <p className="mt-1 text-sm text-secondary">Recordings for this account.</p>
          <div className="mt-6 space-y-4">
            {yours.map((course) => {
              const lessons = videos.filter((video) => video.courseId === course.id && video.status === "ready");
              const done = lessons.filter((video) => progressByVideo.get(video.id)?.completedAt).length;
              const percent = lessons.length > 0 ? Math.round((done / lessons.length) * 100) : 0;
              const whatsapp = whatsappByCourse[course.id];
              return (
                <article
                  key={course.id}
                  className="overflow-hidden rounded-2xl border border-primary/[0.08] bg-card"
                >
                  <Link
                    href={`/learn/${course.id}`}
                    className="group/card block transition-[border-color] duration-150"
                  >
                    <div className="grid sm:grid-cols-[13rem_minmax(0,1fr)]">
                      <div className="relative aspect-[16/10] overflow-hidden sm:aspect-auto sm:h-full sm:min-h-[10rem]">
                        <CourseThumb courseId={course.id} />
                      </div>
                      <div className="p-5">
                        <p className="text-xs font-medium text-secondary">{course.tracks.join(" · ")}</p>
                        <h2 className="mt-1 text-lg tracking-tight text-primary">{course.name}</h2>
                        <p className="mt-1 text-sm leading-relaxed text-secondary">{course.tagline}</p>
                        {lessons.length > 0 ? (
                          <p className="mt-3 text-[13px] text-secondary">{percent}% complete</p>
                        ) : null}
                        <span className="mt-4 inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-medium text-white transition-colors duration-150 group-hover/card:bg-accent-hover">
                          Open course
                        </span>
                      </div>
                    </div>
                  </Link>
                  {whatsapp ? (
                    <div className="border-t border-primary/[0.06] px-5 py-3">
                      <WhatsAppCta href={whatsapp} compact />
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <div>
          <h1 className="text-[15px] font-medium tracking-tight text-primary">Library</h1>
          <p className="mt-1 text-sm text-secondary">You haven’t enrolled yet. Pick a course to get access.</p>
        </div>
      )}

      {available.length > 0 ? (
        <section className={yours.length > 0 ? "mt-12" : "mt-6"}>
          {yours.length > 0 ? (
            <>
              <h2 className="text-[15px] font-medium tracking-tight text-primary">Available</h2>
              <p className="mt-1 text-sm text-secondary">Enroll with this same account.</p>
            </>
          ) : null}
          <div className={`grid gap-4 lg:grid-cols-2 ${yours.length > 0 ? "mt-6" : ""}`}>
            {available.map((course) => (
              <article
                key={course.id}
                className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-primary/[0.08] bg-card"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <CourseThumb courseId={course.id} />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs font-medium text-secondary">{course.tracks.join(" · ")}</p>
                  <h2 className="mt-1 text-lg tracking-tight text-primary">{course.name}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-secondary">{course.tagline}</p>
                  <p className="mt-3 text-sm text-primary">
                    {course.couponPriceInr !== course.launchPriceInr ? (
                      <>
                        <span className="font-medium">{formatINR(course.couponPriceInr)}</span>
                        <span className="ml-2 text-secondary line-through">{formatINR(course.launchPriceInr)}</span>
                      </>
                    ) : (
                      <span className="font-medium">{formatINR(course.launchPriceInr)}</span>
                    )}
                  </p>
                  <Link
                    href={`/checkout?course=${course.id}`}
                    className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-accent text-sm font-medium text-white transition-colors duration-150 hover:bg-accent-hover"
                  >
                    Enroll in {course.shortName}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
