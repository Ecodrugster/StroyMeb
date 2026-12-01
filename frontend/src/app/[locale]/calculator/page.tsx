import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalculatorClient } from "@/components/CalculatorClient";
import { getCalculatorConfig, getPublicSettings } from "@/lib/api";
import { buildBilingualMetadata } from "@/lib/seo";
import { getDictionary, isValidLocale } from "@/messages";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const [dict, settings] = await Promise.all([
    Promise.resolve(getDictionary(locale)),
    getPublicSettings(locale),
  ]);
  return buildBilingualMetadata({
    locale,
    path: "/calculator",
    title: `${dict.calculator.title} — ${settings.company_name}`,
    description: dict.calculator.subtitle,
  });
}

export default async function CalculatorPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const sp = await searchParams;
  const dict = getDictionary(locale);
  const [categories, settings] = await Promise.all([
    getCalculatorConfig(locale),
    getPublicSettings(locale),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8C5A3C]">
          {dict.home.calcKicker}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1C1917] sm:text-4xl">
          {dict.calculator.title}
        </h1>
        <p className="mt-3 text-base text-[#57534E]">
          {dict.calculator.subtitle}
        </p>
      </div>

      <div className="mt-10">
        <CalculatorClient
          locale={locale}
          dict={dict}
          categories={categories}
          settings={settings}
          initialCategory={sp.category}
        />
      </div>
    </div>
  );
}
