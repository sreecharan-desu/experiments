import type { PublicCoupon } from "@/lib/offer";
import { ChevronDown } from "@/components/icons";

export function faqItems(coupon: PublicCoupon | null) {
  const couponFaq = coupon
    ? {
        q: `What is ${coupon.code}?`,
        a: `${coupon.percent}% off if you're in the first ${coupon.limit} students. After that, launch price. Checkout always uses the live amount, so if a coupon closes or a price changes mid-pay, you go back to the new price.`,
      }
    : {
        q: "Do prices or coupons change?",
        a: "Yes — launch prices and coupons on checkout are live. If either changes while you're paying, checkout goes back so you confirm the new amount.",
      };

  return [
    {
      q: "Will this feel like another recorded dump?",
      a: "No. You work a real problem, struggle with the intuition, derive the approach, then write the code. You're here to get that loop, not to collect hours watched.",
    },
    {
      q: "What's actually in each course?",
      a: "The course page has the live syllabus — topics, projects, and resources. Recordings follow that map, and we update it as lessons ship.",
    },
    couponFaq,
    {
      q: "What do I need to already know?",
      a: "You should be comfortable writing basic code. We won't start from what a variable is. We will start from problems worth thinking about.",
    },
    {
      q: "What language are the lessons in?",
      a: "English and Telugu. Tinglish (Telugu + English) — we switch when it makes the idea land, not as a performance.",
    },
    {
      q: "Which course should I pick?",
      a: "Building products and implementation interviews: dsa + dev. Going into ml systems with the same habit: ai/ml + dsa. Both share the dsa spine.",
    },
    {
      q: "How do I get access after I pay?",
      a: "Use the email you actually check. We send access there. Keep the payment id from the success page if something's missing.",
    },
  ];
}

export function Faq({
  items,
  asPage = false,
}: {
  items: { q: string; a: string }[];
  asPage?: boolean;
}) {
  const Title = asPage ? "h1" : "h2";
  return (
    <section id="faq" className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24 scroll-mt-20">
      <Title className="font-display text-3xl tracking-tight text-primary sm:text-4xl">FAQ</Title>
      <div className="mt-10 border-t border-primary/5">
        {items.map((item, i) => (
          <details key={item.q} className="group border-b border-primary/5" open={i === 0}>
            <summary className="cursor-pointer list-none py-5 text-left text-lg font-medium text-primary marker:content-none [&::-webkit-details-marker]:hidden">
              <span className="flex items-start justify-between gap-3">
                <span className="min-w-0 text-pretty">{item.q}</span>
                <ChevronDown className="mt-1 size-4 shrink-0 text-primary/35 transition-transform duration-150 group-open:rotate-180" />
              </span>
            </summary>
            <p className="max-w-2xl pb-5 text-base leading-relaxed text-secondary">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
