import Link from "next/link";
import { Clock, Instagram, MapPin, MessageCircle, Phone } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/format";
import type { Dictionary } from "@/messages";
import type { Locale, PublicSiteSettings } from "@/types";

interface FooterProps {
  locale: Locale;
  dict: Dictionary;
  settings: PublicSiteSettings;
}

export function Footer({ locale, dict, settings }: FooterProps) {
  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_phone,
    dict.whatsapp.defaultMessage
  );

  return (
    <footer className="border-t border-[#E7E2DA] bg-[#1C1917] text-[#FAF8F5]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#8C5A3C] font-serif text-lg font-bold text-white">
                M
              </span>
              <span className="font-serif text-xl font-semibold">
                {settings.company_name}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[#FAF8F5]/75">
              {settings.tagline}
            </p>
            {settings.legal_info && (
              <p className="text-xs text-[#FAF8F5]/55">{settings.legal_info}</p>
            )}
          </div>

          <div>
            <h4 className="font-sans text-sm font-semibold uppercase tracking-wider text-[#FAF8F5]/60">
              {dict.footer.navigation}
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#FAF8F5]/85">
              <li>
                <Link href={`/${locale}/catalog`} className="hover:text-white">
                  {dict.nav.catalog}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/portfolio`} className="hover:text-white">
                  {dict.nav.portfolio}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/calculator`} className="hover:text-white">
                  {dict.nav.calculator}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/about`} className="hover:text-white">
                  {dict.nav.about}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/contacts`} className="hover:text-white">
                  {dict.nav.contacts}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-sans text-sm font-semibold uppercase tracking-wider text-[#FAF8F5]/60">
              {dict.footer.contactsTitle}
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-[#FAF8F5]/85">
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#C89474]" />
                <a
                  href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}
                  className="hover:text-white"
                >
                  {settings.phone}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C89474]" />
                <span>{settings.address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#C89474]" />
                <span>{settings.working_hours}</span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-sans text-sm font-semibold uppercase tracking-wider text-[#FAF8F5]/60">
              {dict.footer.socialTitle}
            </h4>
            <div className="mt-4 flex flex-col gap-2.5">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-[#1C1917] transition hover:bg-[#1FB859]"
              >
                <MessageCircle className="h-4 w-4" />
                {dict.contacts.writeWhatsApp}
              </a>
              {settings.twogis_url && (
                <a
                  href={settings.twogis_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
                >
                  <MapPin className="h-4 w-4" />
                  {dict.contacts.open2gis}
                </a>
              )}
              {settings.instagram_url && (
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
                >
                  <Instagram className="h-4 w-4" />
                  {dict.contacts.openInstagram}
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#FAF8F5]/55 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.company_name}. {dict.footer.rights}
          </p>
          <Link href="/admin" className="hover:text-[#FAF8F5]">
            {dict.footer.adminLink}
          </Link>
        </div>
      </div>
    </footer>
  );
}
