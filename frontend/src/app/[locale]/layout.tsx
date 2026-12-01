import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { LeadModalProvider } from "@/components/LeadModalProvider";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { getPublicSettings } from "@/lib/api";
import { buildLocalBusinessJsonLd } from "@/lib/seo";
import { getDictionary, isValidLocale } from "@/messages";

export const dynamic = "force-dynamic";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const [dict, settings] = await Promise.all([
    Promise.resolve(getDictionary(locale)),
    getPublicSettings(locale),
  ]);

  const jsonLd = buildLocalBusinessJsonLd(settings, locale);

  return (
    <LeadModalProvider locale={locale} dict={dict.leadForm}>
      <div className="flex min-h-screen flex-col" lang={locale}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Header locale={locale} dict={dict.nav} settings={settings} />
        <main className="flex-1">{children}</main>
        <Footer locale={locale} dict={dict} settings={settings} />
        <WhatsAppFloat settings={settings} dict={dict.whatsapp} />
      </div>
    </LeadModalProvider>
  );
}
