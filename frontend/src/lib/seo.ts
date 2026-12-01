import type { Metadata } from "next";
import type { Locale, PublicSiteSettings } from "@/types";

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
}

export function buildBilingualMetadata(params: {
  locale: Locale;
  path: string; // e.g. "" or "/catalog" or "/portfolio/slug"
  title: string;
  description: string;
  image?: string;
}): Metadata {
  const siteUrl = getSiteUrl();
  const normalizedPath = params.path.startsWith("/") || params.path === ""
    ? params.path
    : `/${params.path}`;

  const canonical = `${siteUrl}/${params.locale}${normalizedPath}`;
  const ruUrl = `${siteUrl}/ru${normalizedPath}`;
  const kkUrl = `${siteUrl}/kk${normalizedPath}`;

  return {
    title: params.title,
    description: params.description,
    alternates: {
      canonical,
      languages: {
        "ru-KZ": ruUrl,
        "kk-KZ": kkUrl,
        "x-default": ruUrl,
      },
    },
    openGraph: {
      title: params.title,
      description: params.description,
      url: canonical,
      locale: params.locale === "kk" ? "kk_KZ" : "ru_KZ",
      alternateLocale: params.locale === "kk" ? ["ru_KZ"] : ["kk_KZ"],
      type: "website",
      images: params.image
        ? [{ url: params.image.startsWith("http") ? params.image : `${siteUrl}${params.image}` }]
        : [{ url: `${siteUrl}/images/kitchen.jpg` }],
    },
  };
}

export function buildLocalBusinessJsonLd(
  settings: PublicSiteSettings,
  locale: Locale
) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "FurnitureStore",
    name: settings.company_name,
    description: settings.tagline,
    url: `${siteUrl}/${locale}`,
    telephone: settings.phone,
    priceRange: "₸₸",
    address: {
      "@type": "PostalAddress",
      addressLocality: locale === "kk" ? "Алматы" : "Алматы",
      addressRegion: locale === "kk" ? "Алматы қаласы" : "Алматы",
      addressCountry: "KZ",
      streetAddress: settings.address,
    },
    areaServed: [
      { "@type": "City", name: "Almaty" },
      { "@type": "AdministrativeArea", name: "Almaty Region" },
    ],
    openingHours: settings.working_hours,
    sameAs: [settings.instagram_url, settings.twogis_url].filter(Boolean),
  };
}
