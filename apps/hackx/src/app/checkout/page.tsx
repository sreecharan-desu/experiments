import type { Metadata } from "next";
import { cookies } from "next/headers";
import { auth } from "@/auth";
import { getCatalog, pricedCourse } from "@/lib/catalog";
import { COURSE_LIST, COURSES, isCourseId } from "@/lib/courses";
import { accessibleCourseIds } from "@/lib/entitlements";
import { getMyReferral } from "@/lib/referrals";
import { CheckoutClient } from "@/components/checkout-client";
import { courseSeo, pageMetadata } from "@/lib/seo";
import { listSyllabi } from "@/lib/syllabus";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ course?: string; ref?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const catalog = await getCatalog();
  const course = isCourseId(params.course) ? pricedCourse(COURSES[params.course], catalog) : null;
  if (course) {
    const seo = courseSeo(course, catalog);
    return pageMetadata({
      title: `enroll in ${course.name}`,
      description: seo.description,
      path: `/checkout?course=${course.id}`,
    });
  }
  const coupon = catalog.primary && catalog.primary.remaining > 0 ? catalog.primary : null;
  const dsa = pricedCourse(COURSES["dsa-dev"], catalog);
  const aiml = pricedCourse(COURSES["aiml-dsa"], catalog);
  return pageMetadata({
    title: "enroll in the launch cohort",
    description: coupon
      ? `Join hackx.wtf. ${dsa.name} at ${dsa.couponPriceInr} and ${aiml.name} at ${aiml.couponPriceInr} with ${coupon.code}.`
      : `Join hackx.wtf. ${dsa.name} at ${dsa.launchPriceInr} and ${aiml.name} at ${aiml.launchPriceInr}.`,
    path: "/checkout",
  });
}

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string; ref?: string }>;
}) {
  const params = await searchParams;
  const jar = await cookies();
  const initial = isCourseId(params.course) ? params.course : COURSE_LIST[0].id;
  const initialReferral = (params.ref || jar.get("hx_ref")?.value || "").trim().toUpperCase();
  const [catalog, syllabi, session] = await Promise.all([getCatalog(), listSyllabi(), auth()]);
  const email = session?.user?.email?.trim() ?? "";
  const [owned, mine] = await Promise.all([
    email ? accessibleCourseIds(email) : Promise.resolve([]),
    email ? getMyReferral(email) : Promise.resolve({ enabled: false as const }),
  ]);
  const user = email
    ? { name: session?.user?.name ?? "", email, image: session?.user?.image ?? "" }
    : null;
  return (
    <CheckoutClient
      initialCourseId={initial}
      initialCatalog={catalog}
      initialReferral={initialReferral}
      initialCreditInr={mine.enabled ? mine.creditInr : 0}
      user={user}
      syllabi={syllabi}
      ownedCourseIds={owned}
    />
  );
}
