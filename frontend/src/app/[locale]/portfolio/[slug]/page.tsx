import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Layers, MapPin, Ruler, Wrench } from "lucide-react";
import { OpenLeadModalButton } from "@/components/LeadModalProvider";
import { ProjectGallery } from "@/components/ProjectGallery";
import { getProjectBySlug, getPublicSettings } from "@/lib/api";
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
  const [project, settings] = await Promise.all([
    getProjectBySlug(slug, locale),
    getPublicSettings(locale),
  ]);
  if (!project) return {};
  return buildBilingualMetadata({
    locale,
    path: `/portfolio/${slug}`,
    title: `${project.title} — ${settings.company_name}`,
    description: project.description,
    image: project.cover_url,
  });
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const project = await getProjectBySlug(slug, locale);
  if (!project) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href={`/${locale}/portfolio`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534E] hover:text-[#8C5A3C]"
      >
        <ArrowLeft className="h-4 w-4" />
        {dict.portfolio.backToPortfolio}
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ProjectGallery images={project.images} fallbackTitle={project.title} />
        </div>

        <div className="lg:col-span-5">
          <span className="inline-block rounded-full bg-[#F3EFE9] px-3.5 py-1 text-xs font-semibold text-[#8C5A3C]">
            {project.category_title}
          </span>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-[#1C1917]">
            {project.title}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#57534E] sm:text-base">
            {project.description}
          </p>

          <div className="mt-6 rounded-2xl border border-[#E7E2DA] bg-white p-6">
            <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
              {dict.portfolio.specsTitle}
            </h2>
            <dl className="mt-4 space-y-3.5 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8C5A3C]" />
                <div>
                  <dt className="text-xs text-[#57534E]">{dict.portfolio.location}</dt>
                  <dd className="font-medium text-[#1C1917]">{project.location_almaty}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Ruler className="mt-0.5 h-4 w-4 shrink-0 text-[#8C5A3C]" />
                <div>
                  <dt className="text-xs text-[#57534E]">{dict.portfolio.dimensions}</dt>
                  <dd className="font-medium text-[#1C1917]">{project.dimensions}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#8C5A3C]" />
                <div>
                  <dt className="text-xs text-[#57534E]">{dict.portfolio.materials}</dt>
                  <dd className="font-medium text-[#1C1917]">{project.materials_summary}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-[#8C5A3C]" />
                <div>
                  <dt className="text-xs text-[#57534E]">{dict.portfolio.hardware}</dt>
                  <dd className="font-medium text-[#1C1917]">{project.hardware_summary}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#8C5A3C]" />
                <div>
                  <dt className="text-xs text-[#57534E]">{dict.portfolio.productionDays}</dt>
                  <dd className="font-medium text-[#1C1917]">
                    {project.production_days} {dict.portfolio.daysSuffix}
                  </dd>
                </div>
              </div>
            </dl>

            {project.price_kzt !== null && (
              <div className="mt-5 border-t border-[#E7E2DA] pt-4">
                <p className="text-xs text-[#57534E]">{dict.portfolio.budget}</p>
                <p className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]">
                  {formatKZT(project.price_kzt)}
                </p>
              </div>
            )}

            <OpenLeadModalButton
              label={dict.portfolio.orderSimilar}
              source="portfolio"
              projectId={project.id}
              defaultComment={`${dict.portfolio.orderSimilar}: ${project.title}`}
              className="mt-6 inline-flex w-full cursor-pointer items-center justify-center rounded-xl bg-[#8C5A3C] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#73482F]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
