import type { MetadataRoute } from "next";
import { getCategories, getProjects } from "@/lib/api";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const staticPaths = ["", "/catalog", "/portfolio", "/calculator", "/about", "/contacts"];

  const entries: MetadataRoute.Sitemap = [];

  for (const path of staticPaths) {
    const ruUrl = `${siteUrl}/ru${path}`;
    const kkUrl = `${siteUrl}/kk${path}`;
    for (const url of [ruUrl, kkUrl]) {
      entries.push({
        url,
        lastModified: new Date(),
        changeFrequency: path === "" ? "weekly" : "monthly",
        priority: path === "" ? 1.0 : 0.8,
        alternates: {
          languages: {
            "ru-KZ": ruUrl,
            "kk-KZ": kkUrl,
          },
        },
      });
    }
  }

  const [categories, projectsRes] = await Promise.all([
    getCategories("ru"),
    getProjects({ lang: "ru", page: 1, limit: 100 }),
  ]);

  for (const cat of categories) {
    const ruUrl = `${siteUrl}/ru/catalog/${cat.slug}`;
    const kkUrl = `${siteUrl}/kk/catalog/${cat.slug}`;
    for (const url of [ruUrl, kkUrl]) {
      entries.push({
        url,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.85,
        alternates: {
          languages: {
            "ru-KZ": ruUrl,
            "kk-KZ": kkUrl,
          },
        },
      });
    }
  }

  for (const proj of projectsRes.items) {
    const ruUrl = `${siteUrl}/ru/portfolio/${proj.slug}`;
    const kkUrl = `${siteUrl}/kk/portfolio/${proj.slug}`;
    for (const url of [ruUrl, kkUrl]) {
      entries.push({
        url,
        lastModified: new Date(proj.created_at),
        changeFrequency: "monthly",
        priority: 0.75,
        alternates: {
          languages: {
            "ru-KZ": ruUrl,
            "kk-KZ": kkUrl,
          },
        },
      });
    }
  }

  return entries;
}
