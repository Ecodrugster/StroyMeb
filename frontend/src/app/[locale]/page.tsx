import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  ExternalLink,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Wrench,
} from "lucide-react";
import { FAQAccordion } from "@/components/FAQAccordion";
import { LeadForm } from "@/components/LeadForm";
import { OpenLeadModalButton } from "@/components/LeadModalProvider";
import {
  getCategories,
  getFAQ,
  getProjects,
  getPublicSettings,
  getReviews,
} from "@/lib/api";
import { formatKZT } from "@/lib/format";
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
    path: "",
    title: `${settings.company_name} — ${dict.hero.title}`,
    description: dict.hero.subtitle,
  });
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const [settings, categories, featuredRes, reviews, faqItems] =
    await Promise.all([
      getPublicSettings(locale),
      getCategories(locale),
      getProjects({ lang: locale, featured: true, limit: 4 }),
      getReviews(locale),
      getFAQ(locale),
    ]);

  const materials = [
    {
      icon: Layers,
      title: dict.home.material1Title,
      text: dict.home.material1Text,
    },
    {
      icon: Sparkles,
      title: dict.home.material2Title,
      text: dict.home.material2Text,
    },
    {
      icon: Wrench,
      title: dict.home.material3Title,
      text: dict.home.material3Text,
    },
    {
      icon: ShieldCheck,
      title: dict.home.material4Title,
      text: dict.home.material4Text,
    },
  ];

  const steps = [
    { num: "01", title: dict.home.step1Title, text: dict.home.step1Text },
    { num: "02", title: dict.home.step2Title, text: dict.home.step2Text },
    { num: "03", title: dict.home.step3Title, text: dict.home.step3Text },
    { num: "04", title: dict.home.step4Title, text: dict.home.step4Text },
    { num: "05", title: dict.home.step5Title, text: dict.home.step5Text },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[#E7E2DA] bg-[#FAF8F5]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20 lg:px-8">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#8C5A3C]/25 bg-[#F3EFE9] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-[#8C5A3C]">
              <MapPin className="h-3.5 w-3.5" />
              {dict.hero.badge}
            </span>
            <h1 className="mt-5 font-serif text-3xl font-semibold leading-tight tracking-tight text-[#1C1917] sm:text-5xl">
              {dict.hero.title}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#57534E] sm:text-lg">
              {dict.hero.subtitle}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href={`/${locale}/calculator`}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#8C5A3C] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#73482F]"
              >
                <Calculator className="h-4 w-4" />
                {dict.hero.ctaCalculator}
              </Link>
              <OpenLeadModalButton
                label={dict.hero.ctaMeasurer}
                source="hero"
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#1C1917]/20 bg-white px-6 py-3.5 text-sm font-semibold text-[#1C1917] transition hover:border-[#8C5A3C] hover:text-[#8C5A3C]"
              />
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-[#E7E2DA] pt-6">
              <div>
                <p className="font-serif text-xl font-semibold text-[#1C1917] sm:text-2xl">
                  {dict.hero.stat1Value}
                </p>
                <p className="mt-1 text-xs text-[#57534E]">{dict.hero.stat1Label}</p>
              </div>
              <div>
                <p className="font-serif text-xl font-semibold text-[#1C1917] sm:text-2xl">
                  {dict.hero.stat2Value}
                </p>
                <p className="mt-1 text-xs text-[#57534E]">{dict.hero.stat2Label}</p>
              </div>
              <div>
                <p className="font-serif text-xl font-semibold text-[#1C1917] sm:text-2xl">
                  {dict.hero.stat3Value}
                </p>
                <p className="mt-1 text-xs text-[#57534E]">{dict.hero.stat3Label}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-[#E7E2DA] bg-[#F3EFE9] shadow-xl">
              <img
                src="/images/kitchen.jpg"
                alt={dict.hero.title}
                className="aspect-[16/11] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Categories Catalog */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8C5A3C]">
              {dict.home.categoriesKicker}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1C1917]">
              {dict.home.categoriesTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#57534E]">
              {dict.home.categoriesSubtitle}
            </p>
          </div>
          <Link
            href={`/${locale}/catalog`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8C5A3C] hover:text-[#73482F]"
          >
            {dict.home.allCategories}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/${locale}/catalog/${cat.slug}`}
              className="group overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className="aspect-[16/10] overflow-hidden bg-[#F3EFE9]">
                <img
                  src={cat.cover_url || "/images/kitchen.jpg"}
                  alt={cat.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-serif text-xl font-semibold text-[#1C1917] group-hover:text-[#8C5A3C]">
                    {cat.title}
                  </h3>
                  <span className="shrink-0 text-sm font-semibold text-[#8C5A3C]">
                    {locale === "kk"
                      ? `${formatKZT(cat.price_from_kzt)} ${dict.home.fromPrice}`
                      : `${dict.home.fromPrice} ${formatKZT(cat.price_from_kzt)}`}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#57534E]">
                  {cat.short_description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Calculator Banner */}
      <section className="border-y border-[#E7E2DA] bg-[#1C1917] text-[#FAF8F5]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 py-14 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#C89474]">
              {dict.home.calcKicker}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-white">
              {dict.home.calcTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#FAF8F5]/75 sm:text-base">
              {dict.home.calcSubtitle}
            </p>
          </div>
          <Link
            href={`/${locale}/calculator`}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#8C5A3C] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#A66E4C]"
          >
            <Calculator className="h-5 w-5" />
            {dict.home.calcButton}
          </Link>
        </div>
      </section>

      {/* Featured Portfolio */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8C5A3C]">
              {dict.home.portfolioKicker}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1C1917]">
              {dict.home.portfolioTitle}
            </h2>
          </div>
          <Link
            href={`/${locale}/portfolio`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8C5A3C] hover:text-[#73482F]"
          >
            {dict.home.allPortfolio}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {featuredRes.items.map((proj) => (
            <Link
              key={proj.id}
              href={`/${locale}/portfolio/${proj.slug}`}
              className="group overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white transition hover:shadow-lg"
            >
              <div className="aspect-[16/10] overflow-hidden bg-[#F3EFE9]">
                <img
                  src={proj.cover_url || "/images/kitchen.jpg"}
                  alt={proj.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
                  <span className="rounded-full bg-[#F3EFE9] px-3 py-1 font-medium text-[#8C5A3C]">
                    {proj.category_title}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#8C5A3C]" />
                    {proj.location_almaty}
                  </span>
                </div>
                <h3 className="mt-3 font-serif text-xl font-semibold text-[#1C1917] group-hover:text-[#8C5A3C]">
                  {proj.title}
                </h3>
                <p className="mt-2 line-clamp-2 text-sm text-[#57534E]">
                  {proj.materials_summary}
                </p>
                {proj.price_kzt !== null && (
                  <p className="mt-4 text-sm font-semibold text-[#1C1917]">
                    {formatKZT(proj.price_kzt)}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Materials & Hardware */}
      <section className="border-y border-[#E7E2DA] bg-[#F3EFE9]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8C5A3C]">
              {dict.home.materialsKicker}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1C1917]">
              {dict.home.materialsTitle}
            </h2>
            <p className="mt-2 text-sm text-[#57534E]">
              {dict.home.materialsSubtitle}
            </p>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {materials.map((m) => {
              const Icon = m.icon;
              return (
                <div
                  key={m.title}
                  className="rounded-2xl border border-[#E7E2DA] bg-white p-6"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3EFE9] text-[#8C5A3C]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-serif text-lg font-semibold text-[#1C1917]">
                    {m.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                    {m.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Production Steps */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8C5A3C]">
          {dict.home.stepsKicker}
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1C1917]">
          {dict.home.stepsTitle}
        </h2>
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((st) => (
            <div
              key={st.num}
              className="rounded-2xl border border-[#E7E2DA] bg-white p-5"
            >
              <span className="font-serif text-2xl font-bold text-[#8C5A3C]">
                {st.num}
              </span>
              <h3 className="mt-3 font-serif text-base font-semibold text-[#1C1917]">
                {st.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                {st.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Workshop Teaser */}
      <section className="border-y border-[#E7E2DA] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-[#E7E2DA]">
              <img
                src="/images/workshop.jpg"
                alt={dict.home.workshopTitle}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8C5A3C]">
              {dict.home.workshopKicker}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1C1917]">
              {dict.home.workshopTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#57534E] sm:text-base">
              {dict.home.workshopText}
            </p>
            <div className="mt-6 flex items-center gap-2 text-sm text-[#1C1917]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#8C5A3C]" />
              <span>{settings.address}</span>
            </div>
            <Link
              href={`/${locale}/about`}
              className="mt-7 inline-flex items-center gap-2 rounded-xl border border-[#1C1917]/20 px-5 py-3 text-sm font-semibold text-[#1C1917] transition hover:border-[#8C5A3C] hover:text-[#8C5A3C]"
            >
              {dict.home.workshopButton}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8C5A3C]">
              {dict.home.reviewsKicker}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1C1917]">
              {dict.home.reviewsTitle}
            </h2>
          </div>
          {settings.twogis_url && (
            <a
              href={settings.twogis_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E2DA] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1917] transition hover:border-[#8C5A3C]"
            >
              {dict.home.reviews2gis}
              <ExternalLink className="h-4 w-4 text-[#8C5A3C]" />
            </a>
          )}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {reviews.map((rv) => (
            <article
              key={rv.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E7E2DA] bg-white p-6"
            >
              <div>
                <div className="flex items-center gap-1 text-[#8C5A3C]">
                  {Array.from({ length: rv.rating }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#1C1917]/90">
                  «{rv.text}»
                </p>
              </div>
              <div className="mt-5 border-t border-[#E7E2DA] pt-4">
                <p className="text-sm font-semibold text-[#1C1917]">
                  {rv.author_name}
                </p>
                <p className="text-xs text-[#57534E]">{rv.district_or_item}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8C5A3C]">
            {dict.home.faqKicker}
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1C1917]">
            {dict.home.faqTitle}
          </h2>
        </div>
        <div className="mt-8">
          <FAQAccordion items={faqItems} />
        </div>
      </section>

      {/* Measurement Request CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 rounded-3xl border border-[#E7E2DA] bg-[#F3EFE9] p-6 sm:p-10 lg:grid-cols-12 lg:p-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8C5A3C]">
              {dict.home.leadSectionKicker}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1C1917]">
              {dict.home.leadSectionTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#57534E]">
              {dict.home.leadSectionSubtitle}
            </p>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-sm lg:col-span-7">
            <LeadForm locale={locale} dict={dict.leadForm} source="hero" />
          </div>
        </div>
      </section>
    </div>
  );
}
