import { DocBlocks } from "@/components/doc-blocks";
import type { LegalDoc } from "@/lib/content/legal";

export function LegalPage({ doc }: { doc: LegalDoc }) {
  const blocks = doc.blocks.filter((block, i) => {
    if (i < 2 && block.type === "p" && /Effective and last updated/i.test(block.text)) {
      return false;
    }
    return true;
  });

  return (
    <section className="mx-auto max-w-3xl px-4 pb-24 pt-14 sm:px-6">
      <h1 className="font-display text-4xl tracking-tight text-primary text-balance">
        {doc.h1}
      </h1>
      <p className="mt-4 text-sm text-secondary">Effective and last updated: {doc.updated}</p>
      <div className="mt-10">
        <DocBlocks blocks={blocks} variant="legal" />
      </div>
    </section>
  );
}
