import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calculator, MapPin } from "lucide-react";
import { OpenLeadModalButton } from "@/components/LeadModalProvider";
import { getCategoryBySlug, getPublicSettings } from "@/lib/api";
import { formatKZT } from "@/lib/format";
import { buildBilingualMetadata } from "@/lib/seo";
import { getDictionary, isValidLocale } from "@/messages";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) return {};
  const [data, settings] = await Promise.all([
    getCategoryBySlug(slug, locale),
    getPublicSettings(locale),
  ]);
  if (!data) return {};
  return buildBilingualMetadata({
    locale,
    path: `/catalog/${slug}`,
    title: `${data.category.seo_title || data.category.title} — ${settings.company_name}`,
    description: data.category.seo_description || data.category.short_description,
    image: data.category.cover_url,
  });
}

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const data = await getCategoryBySlug(slug, locale);
  if (!data) notFound();

  const { category, projects } = data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href={`/${locale}/catalog`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534E] hover:text-[#8C5A3C]"
      >
        <ArrowLeft className="h-4 w-4" />
        {dict.catalog.backToCatalog}
      </Link>

      <div className="mt-6 grid grid-cols-1 items-center gap-8 rounded-3xl border border-[#E7E2DA] bg-white p-6 sm:p-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <span className="inline-block rounded-full bg-[#F3EFE9] px-3.5 py-1 text-xs font-semibold text-[#8C5A3C]">
            {locale === "kk"
              ? `${formatKZT(category.price_from_kzt)} ${dict.home.fromPrice}`
              : `${dict.home.fromPrice} ${formatKZT(category.price_from_kzt)}`}
          </span>
          <h1 className="mt-4 font-serif text-3xl font-semibold text-[#1C1917] sm:text-4xl">
            {category.title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#57534E]">
            {category.short_description}
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/${locale}/calculator?category=${category.slug}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#8C5A3C] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#73482F]"
            >
              <Calculator className="h-4 w-4" />
              {dict.catalog.orderCategory}
            </Link>
            <OpenLeadModalButton
              label={dict.nav.callMeasurer}
              source="modal"
              defaultComment={category.title}
              className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#1C1917]/20 px-6 py-3.5 text-sm font-semibold text-[#1C1917] transition hover:border-[#8C5A3C] hover:text-[#8C5A3C]"
            />
          </div>
        </div>
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl bg-[#F3EFE9]">
            <img
              src={category.cover_url || "/images/kitchen.jpg"}
              alt={category.title}
              className="aspect-[16/10] w-full object-cover"
            />
          </div>
        </div>
      </div>

      <section className="mt-14">
        <h2 className="font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
          {dict.catalog.projectsInCategory}
        </h2>

        {projects.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#E7E2DA] bg-white p-8 text-center text-sm text-[#57534E]">
            {dict.catalog.noProjects}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((proj) => (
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
                <div className="p-5">
                  <p className="inline-flex items-center gap-1 text-xs text-[#57534E]">
                    <MapPin className="h-3.5 w-3.5 text-[#8C5A3C]" />
                    {proj.location_almaty}
                  </p>
                  <h3 className="mt-2 font-serif text-xl font-semibold text-[#1C1917] group-hover:text-[#8C5A3C]">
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
        )}
      </section>
    </div>
  );
}
