import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  Building2,
  Clock,
  Instagram,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
} from "lucide-react";
import { LeadForm } from "@/components/LeadForm";
import { getPublicSettings } from "@/lib/api";
import { buildWhatsAppUrl } from "@/lib/format";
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
    path: "/contacts",
    title: `${dict.contacts.title} — ${settings.company_name}`,
    description: dict.contacts.subtitle,
  });
}

export default async function ContactsPage({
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

  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_phone,
    dict.whatsapp.defaultMessage
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8C5A3C]">
          {dict.nav.contacts}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1C1917] sm:text-4xl">
          {dict.contacts.title}
        </h1>
        <p className="mt-3 text-base text-[#57534E]">{dict.contacts.subtitle}</p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <div className="rounded-3xl border border-[#E7E2DA] bg-white p-6 sm:p-8">
            <dl className="space-y-5">
              <div className="flex items-start gap-3.5">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#8C5A3C]" />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-[#57534E]">
                    {dict.contacts.phoneLabel}
                  </dt>
                  <dd className="mt-1 text-lg font-semibold text-[#1C1917]">
                    <a
                      href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}
                      className="hover:text-[#8C5A3C]"
                    >
                      {settings.phone}
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#8C5A3C]" />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-[#57534E]">
                    {dict.contacts.addressLabel}
                  </dt>
                  <dd className="mt-1 text-base text-[#1C1917]">
                    {settings.address}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#8C5A3C]" />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-[#57534E]">
                    {dict.contacts.hoursLabel}
                  </dt>
                  <dd className="mt-1 text-base text-[#1C1917]">
                    {settings.working_hours}
                  </dd>
                </div>
              </div>

              {settings.legal_info && (
                <div className="flex items-start gap-3.5">
                  <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-[#8C5A3C]" />
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-[#57534E]">
                      {dict.contacts.legalLabel}
                    </dt>
                    <dd className="mt-1 text-sm text-[#57534E]">
                      {settings.legal_info}
                    </dd>
                  </div>
                </div>
              )}
            </dl>

            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-semibold text-[#1C1917] transition hover:bg-[#1FB859]"
              >
                <MessageCircle className="h-4 w-4" />
                {dict.contacts.writeWhatsApp}
              </a>
              {settings.instagram_url && (
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-4 py-3 text-sm font-semibold text-[#1C1917] transition hover:border-[#8C5A3C]"
                >
                  <Instagram className="h-4 w-4 text-[#8C5A3C]" />
                  {dict.contacts.openInstagram}
                </a>
              )}
              {settings.twogis_url && (
                <a
                  href={settings.twogis_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E7E2DA] bg-white px-4 py-3 text-sm font-semibold text-[#1C1917] transition hover:border-[#8C5A3C]"
                >
                  <Navigation className="h-4 w-4 text-[#8C5A3C]" />
                  {dict.contacts.open2gis}
                </a>
              )}
              {settings.google_maps_url && (
                <a
                  href={settings.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E7E2DA] bg-white px-4 py-3 text-sm font-semibold text-[#1C1917] transition hover:border-[#8C5A3C]"
                >
                  <MapPin className="h-4 w-4 text-[#8C5A3C]" />
                  {dict.contacts.openGoogleMaps}
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-[#E7E2DA] bg-white p-6 sm:p-8 lg:col-span-6">
          <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
            {dict.contacts.formTitle}
          </h2>
          <div className="mt-6">
            <LeadForm locale={locale} dict={dict.leadForm} source="contacts" />
          </div>
        </div>
      </div>
    </div>
  );
}
