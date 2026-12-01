import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { getCategories, getProjects, getPublicSettings } from "@/lib/api";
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
    path: "/portfolio",
    title: `${dict.portfolio.title} — ${settings.company_name}`,
    description: dict.portfolio.subtitle,
  });
}

export default async function PortfolioPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; page?: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const sp = await searchParams;
  const activeCategory = sp.category || "";
  const page = Math.max(1, Number.parseInt(sp.page || "1", 10) || 1);
  const limit = 6;

  const dict = getDictionary(locale);
  const [categories, projectsRes] = await Promise.all([
    getCategories(locale),
    getProjects({
      lang: locale,
      category: activeCategory || undefined,
      page,
      limit,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(projectsRes.total / limit));

  function buildQueryHref(cat: string, targetPage: number): string {
    const qs = new URLSearchParams();
    if (cat) qs.set("category", cat);
    if (targetPage > 1) qs.set("page", String(targetPage));
    const str = qs.toString();
    return `/${locale}/portfolio${str ? `?${str}` : ""}`;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8C5A3C]">
          {dict.home.portfolioKicker}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1C1917] sm:text-4xl">
          {dict.portfolio.title}
        </h1>
        <p className="mt-3 text-base text-[#57534E]">
          {dict.portfolio.subtitle}
        </p>
      </div>

      {/* Category Filter Pills */}
      <div className="mt-8 flex flex-wrap gap-2">
        <Link
          href={buildQueryHref("", 1)}
          className={`rounded-full px-4 py-2 text-sm font-medium transition ${
            activeCategory === ""
              ? "bg-[#1C1917] text-white"
              : "border border-[#E7E2DA] bg-white text-[#1C1917] hover:border-[#8C5A3C]"
          }`}
        >
          {dict.portfolio.allFilter}
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={buildQueryHref(cat.slug, 1)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              activeCategory === cat.slug
                ? "bg-[#1C1917] text-white"
                : "border border-[#E7E2DA] bg-white text-[#1C1917] hover:border-[#8C5A3C]"
            }`}
          >
            {cat.title}
          </Link>
        ))}
      </div>

      {projectsRes.items.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[#E7E2DA] bg-white p-10 text-center text-sm text-[#57534E]">
          {dict.portfolio.empty}
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {projectsRes.items.map((proj) => (
            <Link
              key={proj.id}
              href={`/${locale}/portfolio/${proj.slug}`}
              className="group overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className="aspect-[16/10] overflow-hidden bg-[#F3EFE9]">
                <img
                  src={proj.cover_url || "/images/kitchen.jpg"}
                  alt={proj.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="rounded-full bg-[#F3EFE9] px-3 py-1 font-medium text-[#8C5A3C]">
                    {proj.category_title}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#57534E]">
                    <MapPin className="h-3.5 w-3.5 text-[#8C5A3C]" />
                    {proj.location_almaty}
                  </span>
                </div>
                <h2 className="mt-3 font-serif text-xl font-semibold text-[#1C1917] group-hover:text-[#8C5A3C]">
                  {proj.title}
                </h2>
                <p className="mt-2 line-clamp-2 text-sm text-[#57534E]">
                  {proj.description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-[#E7E2DA] pt-3 text-sm">
                  <span className="text-[#57534E]">{proj.dimensions}</span>
                  {proj.price_kzt !== null && (
                    <span className="font-semibold text-[#1C1917]">
                      {formatKZT(proj.price_kzt)}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-4">
          {page > 1 ? (
            <Link
              href={buildQueryHref(activeCategory, page - 1)}
              className="rounded-xl border border-[#E7E2DA] bg-white px-4 py-2 text-sm font-medium text-[#1C1917] hover:border-[#8C5A3C]"
            >
              {dict.portfolio.prevPage}
            </Link>
          ) : (
            <span className="rounded-xl border border-[#E7E2DA] bg-[#F3EFE9] px-4 py-2 text-sm text-[#57534E]/60">
              {dict.portfolio.prevPage}
            </span>
          )}
          <span className="text-sm text-[#57534E]">
            {dict.portfolio.pageOf} {page} / {totalPages}
          </span>
          {page < totalPages ? (
            <Link
              href={buildQueryHref(activeCategory, page + 1)}
              className="rounded-xl border border-[#E7E2DA] bg-white px-4 py-2 text-sm font-medium text-[#1C1917] hover:border-[#8C5A3C]"
            >
              {dict.portfolio.nextPage}
            </Link>
          ) : (
            <span className="rounded-xl border border-[#E7E2DA] bg-[#F3EFE9] px-4 py-2 text-sm text-[#57534E]/60">
              {dict.portfolio.nextPage}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
