"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type FaqItem = { q: string; a: string };

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="faq-list">
      {items.map((item, i) => {
        const isOpen = openIndex === i;
        return (
          <div key={item.q} className="faq-item">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : i)}
              className={cn("faq-trigger", isOpen && "faq-trigger--open")}
              aria-expanded={isOpen}
            >
              <span className="faq-question">{item.q}</span>
              <span className="faq-chevron">
                <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
              </span>
            </button>
            <div
              className={cn(
                "grid transition-all duration-300 ease-out",
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
              )}
            >
              <div className="overflow-hidden">
                <p className="faq-answer">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
