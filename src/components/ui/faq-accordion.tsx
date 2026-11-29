"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FaqItem } from "@/lib/constants/landing-content";

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndexes, setOpenIndexes] = useState<number[]>([0]);
  const isAllOpen = openIndexes.length === items.length;

  const toggleItem = (index: number) => {
    setOpenIndexes((current) =>
      current.includes(index)
        ? current.filter((openIndex) => openIndex !== index)
        : [...current, index],
    );
  };

  const toggleAll = () => {
    setOpenIndexes(isAllOpen ? [] : items.map((_, index) => index));
  };

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <Button variant="ghost" size="sm" onClick={toggleAll}>
          {isAllOpen ? "Tutup semua" : "Buka semua"}
        </Button>
      </div>
      <div className="divide-y divide-line-200 rounded-card border border-line-200 bg-white">
        {items.map((item, index) => {
          const isOpen = openIndexes.includes(index);
          const buttonId = `faq-button-${index}`;
          const panelId = `faq-panel-${index}`;

          return (
            <div key={item.question}>
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleItem(index)}
                  className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-navy-900 transition-colors duration-150 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                >
                  {item.question}
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-5 w-5 shrink-0 text-primary-600 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
              </h3>
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                hidden={!isOpen}
                className="px-5 pb-4 text-sm leading-relaxed text-body"
              >
                {item.answer}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
