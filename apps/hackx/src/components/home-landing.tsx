import { COURSE_LIST } from "@/lib/courses";
import { getCatalog, offerLine, pricedCourse } from "@/lib/catalog";
import { CourseCard } from "@/components/course-card";
import { EnrollCta } from "@/components/enroll-cta";
import { Faq, faqItems } from "@/components/faq";
import { Hero } from "@/components/hero";
import { JsonLd } from "@/components/json-ld";
import { WtfHackx } from "@/components/wtf-hackx";
import { MethodSteps } from "@/components/method-steps";
import { InstructorSection } from "@/components/instructor-section";
import { ScrollSpy } from "@/components/scroll-spy";
import { LiquidButton } from "@/components/ui/liquid-glass-button";
import { faqJsonLd, itemListJsonLd } from "@/lib/seo";

export async function HomeLanding() {
  const catalog = await getCatalog();
  const faqs = faqItems(catalog.primary);
  const courses = COURSE_LIST.map((course) => pricedCourse(course, catalog));
  const coupon = catalog.primary && catalog.primary.remaining > 0 ? catalog.primary : null;

  return (
    <div>
      <JsonLd data={itemListJsonLd()} />
      <JsonLd data={faqJsonLd(faqs)} />
      <ScrollSpy />

      <Hero coupon={coupon} />

      <WtfHackx />

      <section id="courses" className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24 scroll-mt-20">
        <h2 className="font-display text-3xl leading-[1.05] tracking-tight text-primary sm:text-5xl">
          Pick the course
          <br />
          that matches you.
        </h2>
        <p className="mt-4 max-w-xl text-pretty text-lg leading-[29px] text-secondary">
          {offerLine(catalog.primary)}
        </p>
        <div className="mt-12 grid gap-4 lg:grid-cols-2">
          <CourseCard course={courses[0]} featured />
          <CourseCard course={courses[1]} />
        </div>
      </section>



      <MethodSteps />

      <InstructorSection />

      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
        <h2 className="font-display text-3xl leading-[1.05] tracking-tight text-primary sm:text-5xl">
          Choose how to start.
        </h2>
        <p className="mt-4 max-w-xl text-pretty text-lg leading-[29px] text-secondary">
          Enroll when you&apos;re ready, or read how a lesson actually runs.
        </p>
        <div className="mt-12 grid gap-4 lg:grid-cols-2">
          <article className="flex flex-col rounded-2xl border border-primary/[0.06] bg-card p-6 transition-colors duration-300 hover:border-primary/20 hover:shadow-primary/[0.03]">
            <h3 className="font-display text-2xl tracking-tight text-primary">Enroll in a course</h3>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-secondary">
              dsa + dev or ai/ml + dsa. Same email you pay with. Lifetime recordings.
            </p>
            <div className="mt-8 flex">
              <EnrollCta />
            </div>
          </article>
          <article className="flex flex-col rounded-2xl border border-primary/[0.06] bg-card p-6 transition-colors duration-300 hover:border-primary/20 hover:shadow-primary/[0.03]">
            <h3 className="font-display text-2xl tracking-tight text-primary">See the method first</h3>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-secondary">
              Problem, then the cut, then the code. No 80-hour playlist. No named pattern on the slide.
            </p>
            <div className="mt-8 flex">
              <LiquidButton
                href="/#method"
                variant="outline"
                size="lg"
              >
                How you learn
              </LiquidButton>
            </div>
          </article>
        </div>
      </section>

      <Faq items={faqs} />
    </div>
  );
}
