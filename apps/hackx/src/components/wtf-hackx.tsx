import { Logo } from "@/components/logo";

export function WtfHackx({ asPage = false }: { asPage?: boolean }) {
  const Title = asPage ? "h1" : "h2";
  return (
    <section id="about" className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24 scroll-mt-20">
      <div className="grid items-center gap-8 lg:grid-cols-[1.3fr_0.7fr]">
        <div>
          <p className="text-sm font-medium text-secondary">about</p>
          <Title className="font-display mt-3 text-3xl tracking-tight text-primary sm:text-5xl">
            wtf is hackx?
          </Title>
          <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-secondary">
            We teach the best of DSA, development, and ai/ml — what actually needs to be taught. Learn the stuff you actually need to, the way you&apos;ll have to use it.
          </p>
        </div>
        <Logo stacked withWtf className="max-w-full text-[2.25rem] sm:text-5xl lg:justify-self-end lg:text-6xl" />
      </div>
      <div className="mt-14 grid gap-10 md:grid-cols-3">
        {items.map((item) => (
          <article key={item.n}>
            <p className="font-display text-sm text-secondary">{item.n}</p>
            <h3 className="font-display mt-3 text-2xl tracking-tight text-primary">{item.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-secondary">{item.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

const items = [
  {
    n: "01",
    title: "What we teach",
    body: "The best of dsa, development, and ai/ml — what actually needs to be taught. Judgment that shows up in interviews and in real systems, not another 80-hour playlist.",
  },
  {
    n: "02",
    title: "What you do here",
    body: "You get a problem. You struggle, derive the approach, then write the code. Same loop for dsa, for development, and for ai/ml.",
  },
  {
    n: "03",
    title: "What you leave with",
    body: "Lifetime recordings on the email you pay with. Two courses at launch. Rewatch until the idea sticks — not until a timer runs out.",
  },
];
