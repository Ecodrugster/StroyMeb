"use client";

import { createContext, useContext, useState } from "react";
import { X } from "lucide-react";
import { LeadForm } from "./LeadForm";
import type { Dictionary } from "@/messages";
import type { LeadSource, Locale } from "@/types";

interface OpenModalOptions {
  source?: LeadSource;
  projectId?: number | null;
  defaultComment?: string;
}

interface LeadModalContextValue {
  openLeadModal: (opts?: OpenModalOptions) => void;
}

const LeadModalContext = createContext<LeadModalContextValue>({
  openLeadModal: () => {},
});

export function useLeadModal() {
  return useContext(LeadModalContext);
}

export function LeadModalProvider({
  locale,
  dict,
  children,
}: {
  locale: Locale;
  dict: Dictionary["leadForm"];
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [opts, setOpts] = useState<OpenModalOptions>({});

  function openLeadModal(nextOpts?: OpenModalOptions) {
    setOpts(nextOpts ?? {});
    setOpen(true);
  }

  return (
    <LeadModalContext.Provider value={{ openLeadModal }}>
      {children}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl border border-[#E7E2DA] bg-[#FAF8F5] p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={dict.close}
              className="absolute right-4 top-4 cursor-pointer rounded-full p-2 text-[#57534E] transition hover:bg-[#E7E2DA]/60 hover:text-[#1C1917]"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
              {dict.modalTitle}
            </h3>
            <p className="mt-1.5 text-sm text-[#57534E]">{dict.modalSubtitle}</p>
            <div className="mt-6">
              <LeadForm
                locale={locale}
                dict={dict}
                source={opts.source ?? "modal"}
                projectId={opts.projectId ?? null}
                defaultComment={opts.defaultComment ?? ""}
              />
            </div>
          </div>
        </div>
      )}
    </LeadModalContext.Provider>
  );
}

export function OpenLeadModalButton({
  label,
  source = "hero",
  projectId = null,
  defaultComment = "",
  className = "",
}: {
  label: string;
  source?: LeadSource;
  projectId?: number | null;
  defaultComment?: string;
  className?: string;
}) {
  const { openLeadModal } = useLeadModal();
  return (
    <button
      type="button"
      onClick={() => openLeadModal({ source, projectId, defaultComment })}
      className={className}
    >
      {label}
    </button>
  );
}
