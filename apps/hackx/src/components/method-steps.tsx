const steps = [
  {
    n: "01",
    title: "You start from a problem",
    body: "No recipe on the slide. You get a real constraint, sit with it, and wait until the structure is obvious.",
    mock: {
      lang: "problem",
      lines: [
        ["comment", "# a real constraint. no name yet."],
        ["code", "given = what_breaks()"],
        ["comment", "# sit until the shape shows"],
      ],
    },
  },
  {
    n: "02",
    title: "You take it apart",
    body: "If people usually cram it, you build a tiny version first. Then you see where that same idea shows up when it actually has to work.",
    mock: {
      lang: "build",
      lines: [
        ["comment", "# smallest cut that still counts"],
        ["code", "part = cut(given)"],
        ["comment", "# then where it has to work"],
      ],
    },
  },
  {
    n: "03",
    title: "Then you write the code",
    body: "You only add theory when it earns its place. The code comes after you can explain why it has to look like that.",
    mock: {
      lang: "write",
      lines: [
        ["comment", "# write it when you can explain it"],
        ["code", "return make(part)"],
        ["comment", "# theory only if it earned it"],
      ],
    },
  },
];

export function MethodSteps({ asPage = false }: { asPage?: boolean }) {
  const Title = asPage ? "h1" : "h2";
  return (
    <section id="method" className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24 scroll-mt-20">
      <p className="text-sm font-medium text-secondary">how you learn</p>
      <Title className="font-display mt-3 text-3xl leading-[1.05] tracking-tight text-primary sm:text-5xl">
        You won&apos;t memorize it.
        <br />
        You&apos;ll derive it.
      </Title>
      <p className="mt-4 max-w-xl text-pretty text-lg leading-[29px] text-secondary">
        Every lesson starts with a problem you might actually hit. You sit with it, take it apart, then write the code.
      </p>

      <div className="relative mt-16 hidden md:block">
        <div className="absolute top-[7px] right-[16.6%] left-[16.6%] h-px bg-primary/15" />
        <div className="grid grid-cols-3">
          {steps.map((step) => (
            <div key={step.n} className="flex justify-center">
              <span className="size-3.5 rounded-full border border-primary/40 bg-background" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {steps.map((step) => (
          <article
            key={step.n}
            className="flex flex-col rounded-2xl border border-primary/[0.06] bg-card p-6 transition-colors duration-300 hover:border-primary/20 hover:shadow-primary/[0.03]"
          >
            <p className="font-display text-4xl tracking-tight text-primary">{step.n}</p>
            <h3 className="font-display mt-5 text-2xl tracking-tight text-primary">{step.title}</h3>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-secondary">{step.body}</p>
            <div className="mt-8 overflow-hidden rounded-xl bg-codeblock">
              <div className="flex items-center justify-between border-b border-white/5 px-3 py-2">
                <span className="font-mono text-[11px] text-secondary">{step.mock.lang}</span>
                <span className="flex gap-1">
                  <span className="size-1.5 rounded-full bg-[#FF5F57]" />
                  <span className="size-1.5 rounded-full bg-[#FFBD2E]" />
                  <span className="size-1.5 rounded-full bg-[#28C840]" />
                </span>
              </div>
              <pre className="px-3 py-3 font-mono text-[12px] leading-5">
                {step.mock.lines.map(([kind, text]) => (
                  <span key={text} className={`block ${kind === "comment" ? "text-secondary" : "text-white"}`}>
                    {text}
                  </span>
                ))}
              </pre>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
