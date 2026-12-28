import { getCatalog, pricedCourse } from "@/lib/catalog";
import { COURSE_LIST } from "@/lib/courses";
import { formatINR } from "@/lib/format";
import { renderOgImage } from "@/lib/og/render";

export const alt = "enroll in hackx.wtf — Tinglish lessons, lifetime access";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const catalog = await getCatalog();
  const dsa = pricedCourse(COURSE_LIST[0], catalog);
  const aiml = pricedCourse(COURSE_LIST[1], catalog);
  const coupon = catalog.primary && catalog.primary.remaining > 0 ? catalog.primary : null;
  return renderOgImage({
    title: "join the launch cohort.",
    subtitle: coupon
      ? `Two courses. ${coupon.percent}% off with ${coupon.code} while it lasts.`
      : "Two courses. Lifetime access on the email you pay with.",
    note: "Lessons are in Tinglish — Telugu + English.",
    footer: `${formatINR(dsa.couponPriceInr)} ${dsa.shortName}  ·  ${formatINR(aiml.couponPriceInr)} ${aiml.shortName}`,
  });
}
