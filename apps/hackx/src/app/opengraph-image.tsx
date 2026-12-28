import { getCatalog, pricedCourse } from "@/lib/catalog";
import { COURSE_LIST } from "@/lib/courses";
import { formatINR } from "@/lib/format";
import { renderOgImage } from "@/lib/og/render";

export const alt = "hackx.wtf — learn the stuff you actually need to build. Lessons in Tinglish.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const catalog = await getCatalog();
  const dsa = pricedCourse(COURSE_LIST[0], catalog);
  const aiml = pricedCourse(COURSE_LIST[1], catalog);
  const coupon = catalog.primary && catalog.primary.remaining > 0 ? catalog.primary : null;
  return renderOgImage({
    title: "learn the stuff you actually need to build.",
    accentWord: "build",
    subtitle: "Two tracks. Learn what you will be building in real companies, in our own mother tongue.",
    note: "Lessons are in Tinglish — Telugu + English.",
    footer: coupon
      ? `${formatINR(dsa.couponPriceInr)} ${dsa.shortName}  ·  ${formatINR(aiml.couponPriceInr)} ${aiml.shortName}  ·  ${coupon.code}`
      : `${formatINR(dsa.launchPriceInr)} ${dsa.shortName}  ·  ${formatINR(aiml.launchPriceInr)} ${aiml.shortName}`,
  });
}
