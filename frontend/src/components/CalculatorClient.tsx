"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  Loader2,
  MessageCircle,
  RotateCcw,
} from "lucide-react";
import { estimateCalculator } from "@/lib/api";
import { buildWhatsAppUrl, formatKZT } from "@/lib/format";
import { LeadForm } from "./LeadForm";
import type { Dictionary } from "@/messages";
import type {
  CalculatorEstimateResponse,
  Locale,
  PublicCalculatorCategory,
  PublicSiteSettings,
} from "@/types";

interface CalculatorClientProps {
  locale: Locale;
  dict: Dictionary;
  categories: PublicCalculatorCategory[];
  settings: PublicSiteSettings;
  initialCategory?: string;
}

export function CalculatorClient({
  locale,
  dict,
  categories,
  settings,
  initialCategory,
}: CalculatorClientProps) {
  const defaultCat =
    categories.find((c) => c.category_slug === initialCategory) ?? categories[0];

  const [step, setStep] = useState(1);
  const [categorySlug, setCategorySlug] = useState(
    defaultCat?.category_slug ?? "kitchens"
  );
  const [layout, setLayout] = useState<"straight" | "l_shaped" | "u_shaped">(
    "straight"
  );
  const [meters, setMeters] = useState(3.2);
  const [facade, setFacade] = useState(defaultCat?.facades[1]?.code ?? "mdf");
  const [hardware, setHardware] = useState(
    defaultCat?.hardware[1]?.code ?? "hettich"
  );
  const [hasTallUnits, setHasTallUnits] = useState(false);
  const [hasLighting, setHasLighting] = useState(true);

  const [estimate, setEstimate] = useState<CalculatorEstimateResponse | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeCategory =
    categories.find((c) => c.category_slug === categorySlug) ?? defaultCat;

  function selectCategory(slug: string) {
    setCategorySlug(slug);
    const cat = categories.find((c) => c.category_slug === slug);
    if (cat) {
      if (!cat.facades.some((f) => f.code === facade) && cat.facades[0]) {
        setFacade(cat.facades[0].code);
      }
      if (!cat.hardware.some((h) => h.code === hardware) && cat.hardware[0]) {
        setHardware(cat.hardware[0].code);
      }
    }
  }

  async function handleCalculate() {
    setLoading(true);
    setError(null);
    try {
      const res = await estimateCalculator({
        category_slug: categorySlug,
        meters,
        facade,
        hardware,
        layout,
        has_tall_units: hasTallUnits,
        has_lighting: hasLighting,
      });
      setEstimate(res);
      setStep(5);
    } catch {
      setError(dict.leadForm.errorGeneric);
    } finally {
      setLoading(false);
    }
  }

  const activeFacadeLabel =
    activeCategory?.facades.find((f) => f.code === facade)?.label ?? facade;
  const activeHardwareLabel =
    activeCategory?.hardware.find((h) => h.code === hardware)?.label ?? hardware;

  const whatsappText = estimate
    ? dict.calculator.whatsappTemplate
        .replace("{category}", activeCategory?.category_title ?? categorySlug)
        .replace("{meters}", String(meters))
        .replace("{facade}", activeFacadeLabel)
        .replace("{hardware}", activeHardwareLabel)
        .replace("{min}", formatKZT(estimate.min_kzt))
        .replace("{max}", formatKZT(estimate.max_kzt))
    : dict.whatsapp.defaultMessage;

  const whatsappHref = buildWhatsAppUrl(settings.whatsapp_phone, whatsappText);

  const calcPayload = {
    category_slug: categorySlug,
    category_title: activeCategory?.category_title ?? categorySlug,
    layout,
    meters,
    facade,
    facade_label: activeFacadeLabel,
    hardware,
    hardware_label: activeHardwareLabel,
    has_tall_units: hasTallUnits,
    has_lighting: hasLighting,
  };

  return (
    <div className="rounded-3xl border border-[#E7E2DA] bg-white p-6 shadow-sm sm:p-8 lg:p-10">
      {/* Stepper Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E2DA] pb-6">
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((num) => (
            <div
              key={num}
              className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition ${
                num < step
                  ? "bg-[#8C5A3C] text-white"
                  : num === step
                    ? "bg-[#1C1917] text-white"
                    : "bg-[#F3EFE9] text-[#57534E]"
              }`}
            >
              {num < step ? <Check className="h-4 w-4" /> : num}
            </div>
          ))}
        </div>
        <span className="text-sm font-medium text-[#57534E]">
          {dict.calculator.stepLabel} {step} {dict.calculator.of} 5
        </span>
      </div>

      {/* Step 1: Category */}
      {step === 1 && (
        <div className="mt-8">
          <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
            {dict.calculator.step1Title}
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const selected = cat.category_slug === categorySlug;
              return (
                <button
                  key={cat.category_slug}
                  type="button"
                  onClick={() => selectCategory(cat.category_slug)}
                  className={`cursor-pointer rounded-2xl border p-5 text-left transition ${
                    selected
                      ? "border-[#8C5A3C] bg-[#FAF8F5] ring-2 ring-[#8C5A3C]/20"
                      : "border-[#E7E2DA] bg-white hover:border-[#8C5A3C]/50"
                  }`}
                >
                  <p className="font-serif text-lg font-semibold text-[#1C1917]">
                    {cat.category_title}
                  </p>
                  <p className="mt-1.5 text-xs text-[#57534E]">
                    {formatKZT(cat.base_rate_per_meter_kzt)} / {dict.calculator.metersUnit}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 2: Layout & Meters */}
      {step === 2 && (
        <div className="mt-8 space-y-8">
          <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
            {dict.calculator.step2Title}
          </h2>

          <div>
            <p className="mb-3 text-sm font-semibold text-[#1C1917]">
              {dict.calculator.layoutLabel}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { code: "straight" as const, label: dict.calculator.layoutStraight },
                { code: "l_shaped" as const, label: dict.calculator.layoutLShaped },
                { code: "u_shaped" as const, label: dict.calculator.layoutUShaped },
              ].map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLayout(opt.code)}
                  className={`cursor-pointer rounded-xl border px-4 py-3.5 text-sm font-medium transition ${
                    layout === opt.code
                      ? "border-[#8C5A3C] bg-[#FAF8F5] text-[#1C1917] ring-2 ring-[#8C5A3C]/20"
                      : "border-[#E7E2DA] bg-white text-[#57534E] hover:border-[#8C5A3C]/50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E7E2DA] bg-[#FAF8F5] p-6">
            <div className="flex items-baseline justify-between">
              <label
                htmlFor="calc-meters"
                className="text-sm font-semibold text-[#1C1917]"
              >
                {dict.calculator.metersLabel}
              </label>
              <span className="font-serif text-2xl font-semibold text-[#8C5A3C]">
                {meters.toFixed(1)} {dict.calculator.metersUnit}
              </span>
            </div>
            <input
              id="calc-meters"
              type="range"
              min={1}
              max={12}
              step={0.2}
              value={meters}
              onChange={(e) => setMeters(Number(e.target.value))}
              className="mt-4 h-2 w-full cursor-pointer accent-[#8C5A3C]"
            />
            <div className="mt-2 flex justify-between text-xs text-[#57534E]">
              <span>1.0 {dict.calculator.metersUnit}</span>
              <span>6.0 {dict.calculator.metersUnit}</span>
              <span>12.0 {dict.calculator.metersUnit}</span>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Facade Material */}
      {step === 3 && activeCategory && (
        <div className="mt-8">
          <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
            {dict.calculator.step3Title}
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {activeCategory.facades.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setFacade(opt.code)}
                className={`cursor-pointer rounded-2xl border p-5 text-left transition ${
                  facade === opt.code
                    ? "border-[#8C5A3C] bg-[#FAF8F5] ring-2 ring-[#8C5A3C]/20"
                    : "border-[#E7E2DA] bg-white hover:border-[#8C5A3C]/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif text-lg font-semibold text-[#1C1917]">
                    {opt.label}
                  </span>
                  <span className="rounded-full bg-[#F3EFE9] px-2.5 py-0.5 text-xs font-semibold text-[#8C5A3C]">
                    ×{opt.multiplier.toFixed(2)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 4: Hardware & Options */}
      {step === 4 && activeCategory && (
        <div className="mt-8 space-y-6">
          <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
            {dict.calculator.step4Title}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {activeCategory.hardware.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setHardware(opt.code)}
                className={`cursor-pointer rounded-2xl border p-5 text-left transition ${
                  hardware === opt.code
                    ? "border-[#8C5A3C] bg-[#FAF8F5] ring-2 ring-[#8C5A3C]/20"
                    : "border-[#E7E2DA] bg-white hover:border-[#8C5A3C]/50"
                }`}
              >
                <p className="font-serif text-lg font-semibold text-[#1C1917]">
                  {opt.label}
                </p>
                <p className="mt-1 text-xs font-medium text-[#8C5A3C]">
                  ×{opt.multiplier.toFixed(2)}
                </p>
              </button>
            ))}
          </div>

          <div className="space-y-3 rounded-2xl border border-[#E7E2DA] bg-[#FAF8F5] p-5">
            <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-[#1C1917]">
              <input
                type="checkbox"
                checked={hasTallUnits}
                onChange={(e) => setHasTallUnits(e.target.checked)}
                className="h-4 w-4 accent-[#8C5A3C]"
              />
              {dict.calculator.tallUnitsLabel}
            </label>
            <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-[#1C1917]">
              <input
                type="checkbox"
                checked={hasLighting}
                onChange={(e) => setHasLighting(e.target.checked)}
                className="h-4 w-4 accent-[#8C5A3C]"
              />
              {dict.calculator.lightingLabel}
            </label>
          </div>
        </div>
      )}

      {/* Step 5: Estimate Result + Lead Submission + Localized WhatsApp */}
      {step === 5 && estimate && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl bg-[#1C1917] p-6 text-[#FAF8F5]">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#C89474]">
                {dict.calculator.estimateTitle}
              </p>
              <p className="mt-3 font-serif text-3xl font-semibold text-white">
                {formatKZT(estimate.min_kzt)} – {formatKZT(estimate.max_kzt)}
              </p>
              <p className="mt-3 text-sm text-[#FAF8F5]/80">
                {dict.calculator.estimatedTerm}:{" "}
                <strong>
                  {estimate.estimated_days} {dict.portfolio.daysSuffix}
                </strong>
              </p>
              <p className="mt-4 border-t border-white/10 pt-4 text-xs leading-relaxed text-[#FAF8F5]/65">
                {dict.calculator.estimateNote}
              </p>
            </div>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 py-3.5 text-sm font-semibold text-[#1C1917] transition hover:bg-[#1FB859]"
            >
              <MessageCircle className="h-5 w-5" />
              {dict.calculator.whatsappButton}
            </a>

            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E7E2DA] bg-white px-5 py-3 text-sm font-medium text-[#1C1917] hover:border-[#8C5A3C]"
            >
              <RotateCcw className="h-4 w-4" />
              {dict.calculator.recalculate}
            </button>
          </div>

          <div className="rounded-2xl border border-[#E7E2DA] bg-[#FAF8F5] p-6 lg:col-span-7">
            <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
              {dict.calculator.sendLeadTitle}
            </h3>
            <div className="mt-5">
              <LeadForm
                locale={locale}
                dict={dict.leadForm}
                source="calculator"
                calculatorPayload={calcPayload}
                estimatedMinKZT={estimate.min_kzt}
                estimatedMaxKZT={estimate.max_kzt}
                compact
              />
            </div>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}

      {/* Navigation Footer for Steps 1..4 */}
      {step < 5 && (
        <div className="mt-8 flex items-center justify-between border-t border-[#E7E2DA] pt-6">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E7E2DA] bg-white px-5 py-3 text-sm font-medium text-[#1C1917] transition hover:border-[#8C5A3C] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            {dict.calculator.back}
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#8C5A3C] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#73482F]"
            >
              {dict.calculator.next}
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={handleCalculate}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#8C5A3C] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#73482F] disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Calculator className="h-4 w-4" />
              )}
              {loading ? dict.calculator.calculating : dict.calculator.calculate}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
