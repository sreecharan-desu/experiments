import { Faq } from "@/components/ui";
import { RichText } from "@/components/rich-text";
import { CookieChoices } from "@/components/cookie-choices";
import type { BlogBlock } from "@/lib/content/blog-bodies";
import type { LegalBlock } from "@/lib/content/legal";

type Block = BlogBlock | LegalBlock;

function headingId(block: { text: string; id?: string }) {
  return block.id;
}

export function DocBlocks({
  blocks,
  variant = "article",
}: {
  blocks: Block[];
  variant?: "article" | "legal";
}) {
  const h2Class =
    variant === "legal"
      ? "font-display mt-12 scroll-mt-24 text-2xl tracking-tight text-primary"
      : "font-display mt-12 scroll-mt-24 text-3xl tracking-tight text-primary";

  return (
    <div className="max-w-none space-y-5 text-[17px] leading-relaxed text-secondary">
      {blocks.map((block, i) => {
        if (block.type === "lede") {
          return (
            <p key={i} className="text-pretty text-lg leading-8 text-secondary">
              <RichText text={block.text} />
            </p>
          );
        }
        if (block.type === "p") {
          return (
            <p key={i} className="text-pretty">
              <RichText text={block.text} />
            </p>
          );
        }
        if (block.type === "h2") {
          return (
            <h2 key={i} id={headingId(block)} className={h2Class}>
              {block.text}
            </h2>
          );
        }
        if (block.type === "h3") {
          return (
            <h3
              key={i}
              id={headingId(block)}
              className="font-display mt-8 scroll-mt-24 text-xl tracking-tight text-primary"
            >
              {block.text}
            </h3>
          );
        }
        if (block.type === "ul") {
          return (
            <ul key={i} className="list-disc space-y-2 ps-5">
              {block.items.map((item) => (
                <li key={item}>
                  <RichText text={item} />
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === "ol") {
          return (
            <ol
              key={i}
              start={"start" in block ? block.start : undefined}
              className="list-decimal space-y-2 ps-5"
            >
              {block.items.map((item) => (
                <li key={item}>
                  <RichText text={item} />
                </li>
              ))}
            </ol>
          );
        }
        if (block.type === "table") {
          return (
            <div key={i} className="overflow-x-auto rounded-2xl border border-primary/[0.08]">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <thead className="bg-card text-primary">
                  <tr>
                    {block.headers.map((header) => (
                      <th key={header} className="px-4 py-3 font-medium">
                        <RichText text={header} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, ri) => (
                    <tr key={ri} className="border-t border-primary/[0.06]">
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-4 py-3 align-top">
                          <RichText text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (block.type === "faq") {
          return (
            <div key={i} className="pt-8">
              <h2 className={h2Class}>Frequently asked questions</h2>
              <div className="mt-4">
                <Faq
                  items={block.items.map((item) => ({
                    q: item.q,
                    a: <RichText text={item.a} />,
                  }))}
                  defaultOpen={0}
                />
              </div>
            </div>
          );
        }
        if (block.type === "choices") {
          return <CookieChoices key={i} />;
        }
        return null;
      })}
    </div>
  );
}
