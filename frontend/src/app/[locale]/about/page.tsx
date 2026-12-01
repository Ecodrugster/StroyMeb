import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2, Factory, FileCheck2, Ruler, Sparkles } from "lucide-react";
import { LeadForm } from "@/components/LeadForm";
import { getPublicSettings } from "@/lib/api";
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
    path: "/about",
    title: `${dict.about.title} — ${settings.company_name}`,
    description: dict.about.subtitle,
  });
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const [dict, settings] = await Promise.all([
    Promise.resolve(getDictionary(locale)),
    getPublicSettings(locale),
  ]);

  const principles = [
    { icon: Factory, title: dict.about.p1Title, text: dict.about.p1Text },
    { icon: Ruler, title: dict.about.p2Title, text: dict.about.p2Text },
    { icon: FileCheck2, title: dict.about.p3Title, text: dict.about.p3Text },
    { icon: Sparkles, title: dict.about.p4Title, text: dict.about.p4Text },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8C5A3C]">
            {dict.home.workshopKicker}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1C1917] sm:text-4xl">
            {dict.about.title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#57534E]">
            {dict.about.subtitle}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-[#57534E]">
            {dict.home.workshopText}
          </p>
          <div className="mt-6 space-y-2 text-sm text-[#1C1917]">
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#8C5A3C]" />
              <span>{settings.address}</span>
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#8C5A3C]" />
              <span>{settings.working_hours}</span>
            </p>
          </div>
        </div>
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-[#E7E2DA]">
            <img
              src="/images/workshop.jpg"
              alt={dict.about.title}
              className="aspect-[16/10] w-full object-cover"
            />
          </div>
        </div>
      </div>

      <section className="mt-16">
        <h2 className="font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
          {dict.about.principlesTitle}
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {principles.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.title}
                className="rounded-2xl border border-[#E7E2DA] bg-white p-6"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3EFE9] text-[#8C5A3C]">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-serif text-lg font-semibold text-[#1C1917]">
                  {p.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                  {p.text}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-16 grid grid-cols-1 gap-10 rounded-3xl border border-[#E7E2DA] bg-[#F3EFE9] p-6 sm:p-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
            {dict.about.ctaTitle}
          </h2>
          <p className="mt-3 text-sm text-[#57534E]">{dict.about.ctaSubtitle}</p>
        </div>
        <div className="rounded-2xl bg-white p-6 lg:col-span-7">
          <LeadForm locale={locale} dict={dict.leadForm} source="contacts" />
        </div>
      </section>
    </div>
  );
}
