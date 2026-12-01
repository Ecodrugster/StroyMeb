"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { PublicFAQItem } from "@/types";

export function FAQAccordion({ items }: { items: PublicFAQItem[] }) {
  const [openId, setOpenId] = useState<number | null>(items[0]?.id ?? null);

  return (
    <div className="divide-y divide-[#E7E2DA] rounded-2xl border border-[#E7E2DA] bg-white">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : item.id)}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left"
              aria-expanded={isOpen}
            >
              <span className="text-base font-semibold text-[#1C1917]">
                {item.question}
              </span>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-[#8C5A3C] transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-6 pb-5 text-sm leading-relaxed text-[#57534E]">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
