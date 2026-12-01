import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getCategories, getPublicSettings } from "@/lib/api";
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
    path: "/catalog",
    title: `${dict.catalog.title} — ${settings.company_name}`,
    description: dict.catalog.subtitle,
  });
}

export default async function CatalogPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const categories = await getCategories(locale);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8C5A3C]">
          {dict.home.categoriesKicker}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1C1917] sm:text-4xl">
          {dict.catalog.title}
        </h1>
        <p className="mt-3 text-base text-[#57534E]">{dict.catalog.subtitle}</p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/${locale}/catalog/${cat.slug}`}
            className="group flex flex-col overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div className="aspect-[16/10] overflow-hidden bg-[#F3EFE9]">
              <img
                src={cat.cover_url || "/images/kitchen.jpg"}
                alt={cat.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#1C1917] group-hover:text-[#8C5A3C]">
                  {cat.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                  {cat.short_description}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[#E7E2DA] pt-4">
                <span className="text-sm font-semibold text-[#8C5A3C]">
                  {locale === "kk"
                    ? `${formatKZT(cat.price_from_kzt)} ${dict.home.fromPrice}`
                    : `${dict.home.fromPrice} ${formatKZT(cat.price_from_kzt)}`}
                </span>
                <ArrowRight className="h-4 w-4 text-[#8C5A3C] transition group-hover:translate-x-1" />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
