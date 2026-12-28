import { notFound } from "next/navigation";
import { getCatalog, pricedCourse } from "@/lib/catalog";
import { COURSE_LIST, COURSES, isCourseId } from "@/lib/courses";
import { formatINR } from "@/lib/format";
import { renderOgImage } from "@/lib/og/render";

export const alt = "hackx.wtf course";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return COURSE_LIST.map((course) => ({ id: course.id }));
}

export default async function OpenGraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isCourseId(id)) notFound();
  const catalog = await getCatalog();
  const course = pricedCourse(COURSES[id], catalog);
  const coupon = catalog.primary && catalog.primary.remaining > 0 ? catalog.primary : null;
  return renderOgImage({
    title: `${course.name}.`,
    subtitle: course.tagline,
    note: "Lessons are in Tinglish — Telugu + English.",
    footer:
      coupon && course.couponPriceInr !== course.launchPriceInr
        ? `${formatINR(course.couponPriceInr)} with ${coupon.code}  ·  ${formatINR(course.launchPriceInr)} launch`
        : `${formatINR(course.launchPriceInr)} lifetime`,
    courses: [
      {
        n: "01",
        name: course.shortName,
        line: course.tracks.join(" · "),
      },
    ],
  });
}
