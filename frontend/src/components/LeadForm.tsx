"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { createLead } from "@/lib/api";
import type { Dictionary } from "@/messages";
import type { LeadSource, Locale } from "@/types";

interface LeadFormProps {
  locale: Locale;
  dict: Dictionary["leadForm"];
  source: LeadSource;
  projectId?: number | null;
  calculatorPayload?: Record<string, unknown> | null;
  estimatedMinKZT?: number | null;
  estimatedMaxKZT?: number | null;
  defaultComment?: string;
  compact?: boolean;
  onSuccess?: () => void;
}

export function LeadForm({
  locale,
  dict,
  source,
  projectId = null,
  calculatorPayload = null,
  estimatedMinKZT = null,
  estimatedMaxKZT = null,
  defaultComment = "",
  compact = false,
  onSuccess,
}: LeadFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [district, setDistrict] = useState("");
  const [comment, setComment] = useState(defaultComment);
  const [website, setWebsite] = useState(""); // honeypot
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError(dict.errorName);
      return;
    }
    const digits = phone.replace(/\D/g, "");
    if (
      !(
        (digits.length === 11 && (digits.startsWith("7") || digits.startsWith("8"))) ||
        (digits.length === 10 && digits.startsWith("7"))
      )
    ) {
      setError(dict.errorPhone);
      return;
    }

    setLoading(true);
    try {
      await createLead({
        name: name.trim(),
        phone: phone.trim(),
        locale,
        district_almaty: district.trim(),
        source,
        project_id: projectId,
        calculator_payload: calculatorPayload,
        estimated_min_kzt: estimatedMinKZT,
        estimated_max_kzt: estimatedMaxKZT,
        comment: comment.trim(),
        website,
      });
      setSubmitted(true);
      onSuccess?.();
    } catch {
      setError(dict.errorGeneric);
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-[#8C5A3C]/25 bg-[#F3EFE9] p-6 text-center">
        <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-[#8C5A3C]" />
        <h4 className="font-serif text-xl font-semibold text-[#1C1917]">
          {dict.successTitle}
        </h4>
        <p className="mt-2 text-sm text-[#57534E]">{dict.successText}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor={`website-${source}`}>Website</label>
        <input
          id={`website-${source}`}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className={compact ? "grid grid-cols-1 gap-4 sm:grid-cols-2" : "space-y-4"}>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#1C1917]">
            {dict.nameLabel} *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={dict.namePlaceholder}
            className="w-full rounded-xl border border-[#E7E2DA] bg-white px-4 py-3 text-sm text-[#1C1917] outline-none transition focus:border-[#8C5A3C] focus:ring-2 focus:ring-[#8C5A3C]/15"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#1C1917]">
            {dict.phoneLabel} *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={dict.phonePlaceholder}
            className="w-full rounded-xl border border-[#E7E2DA] bg-white px-4 py-3 text-sm text-[#1C1917] outline-none transition focus:border-[#8C5A3C] focus:ring-2 focus:ring-[#8C5A3C]/15"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-[#1C1917]">
          {dict.districtLabel}
        </label>
        <input
          type="text"
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          placeholder={dict.districtPlaceholder}
          className="w-full rounded-xl border border-[#E7E2DA] bg-white px-4 py-3 text-sm text-[#1C1917] outline-none transition focus:border-[#8C5A3C] focus:ring-2 focus:ring-[#8C5A3C]/15"
        />
      </div>

      {!compact && (
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#1C1917]">
            {dict.commentLabel}
          </label>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={dict.commentPlaceholder}
            className="w-full rounded-xl border border-[#E7E2DA] bg-white px-4 py-3 text-sm text-[#1C1917] outline-none transition focus:border-[#8C5A3C] focus:ring-2 focus:ring-[#8C5A3C]/15"
          />
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#8C5A3C] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#73482F] disabled:opacity-60"
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        {loading ? dict.submitting : dict.submit}
      </button>

      <p className="text-xs leading-relaxed text-[#57534E]">{dict.privacyNote}</p>
    </form>
  );
}
