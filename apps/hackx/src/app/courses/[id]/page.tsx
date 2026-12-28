import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { COURSE_LIST, COURSES, isCourseId } from "@/lib/courses";
import { CourseBuy } from "@/components/course-buy";
import { CourseLangBadges } from "@/components/course-lang-badges";
import { CourseSyllabus } from "@/components/course-syllabus";
import { CourseThumb } from "@/components/course-thumb";
import { JsonLd } from "@/components/json-ld";
import { getCatalog, pricedCourse } from "@/lib/catalog";
import { courseJsonLd, coursePath, courseSeo, pageMetadata } from "@/lib/seo";
import { getSyllabiForTracks } from "@/lib/syllabus";

export const revalidate = 120;

export function generateStaticParams() {
  return COURSE_LIST.map((course) => ({ id: course.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!isCourseId(id)) return { title: "course" };
  const catalog = await getCatalog();
  const course = pricedCourse(COURSES[id], catalog);
  const seo = courseSeo(course, catalog);
  return pageMetadata({
    title: seo.title,
    description: seo.description,
    path: coursePath(id),
  });
}

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isCourseId(id)) notFound();
  const catalog = await getCatalog();
  const course = pricedCourse(COURSES[id], catalog);
  const percent = catalog.primary && catalog.primary.remaining > 0 ? catalog.primary.percent : undefined;
  const syllabi = await getSyllabiForTracks(course.tracks);

  return (
    <div>
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:py-24 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
        <JsonLd data={courseJsonLd(course, catalog)} />
        <div className="overflow-hidden rounded-2xl border border-primary/[0.06] bg-card">
          <div className="relative aspect-[16/10]">
            <CourseThumb courseId={course.id} priority />
          </div>
        </div>
        <div id="pay" className="scroll-mt-24">
          <p className="text-sm font-medium text-secondary">{course.tracks.join(" · ")}</p>
          <CourseLangBadges languages={course.languages} />
          <h1 className="font-display mt-3 text-4xl leading-[1.05] tracking-tight text-primary sm:text-5xl">
            {course.name}
          </h1>
          <p className="mt-4 max-w-xl text-pretty text-lg leading-relaxed text-secondary">{course.tagline}</p>
          <ul className="mt-6 space-y-2 text-sm text-secondary">
            {course.includes.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-accent/80" />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap items-end gap-3">
            <CourseBuy
              courseId={course.id}
              shortName={course.shortName}
              launch={course.launchPriceInr}
              amount={course.couponPriceInr}
              percent={percent}
            />
            <Link
              href="#syllabus"
              className="inline-flex h-11 items-center rounded-full px-5 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)] transition-colors duration-150 hover:bg-primary/[0.04]"
            >
              See syllabus
            </Link>
          </div>
        </div>
      </div>
      <CourseSyllabus tracks={course.tracks} syllabi={syllabi} payHref="#pay" />
    </div>
  );
}
