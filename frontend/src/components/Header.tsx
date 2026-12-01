"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Phone, X } from "lucide-react";
import { useLeadModal } from "./LeadModalProvider";
import type { Dictionary } from "@/messages";
import type { Locale, PublicSiteSettings } from "@/types";

interface HeaderProps {
  locale: Locale;
  dict: Dictionary["nav"];
  settings: PublicSiteSettings;
}

export function Header({ locale, dict, settings }: HeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { openLeadModal } = useLeadModal();

  const navItems = [
    { href: `/${locale}/catalog`, label: dict.catalog },
    { href: `/${locale}/portfolio`, label: dict.portfolio },
    { href: `/${locale}/calculator`, label: dict.calculator },
    { href: `/${locale}/about`, label: dict.about },
    { href: `/${locale}/contacts`, label: dict.contacts },
  ];

  function switchedPath(target: Locale): string {
    if (!pathname) return `/${target}`;
    if (pathname === `/${locale}`) return `/${target}`;
    if (pathname.startsWith(`/${locale}/`)) {
      return `/${target}${pathname.slice(locale.length + 1)}`;
    }
    return `/${target}`;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7E2DA] bg-[#FAF8F5]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link
          href={`/${locale}`}
          className="flex min-w-0 items-center gap-2.5 text-[#1C1917]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#8C5A3C] font-serif text-lg font-bold text-white">
            M
          </span>
          <span className="truncate font-serif text-lg font-semibold tracking-tight sm:text-xl">
            {settings.company_name}
          </span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
          {navItems.map((item) => {
            const active =
              pathname === item.href || pathname?.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition ${
                  active
                    ? "text-[#8C5A3C]"
                    : "text-[#1C1917]/80 hover:text-[#8C5A3C]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <div
            className="flex items-center rounded-lg border border-[#E7E2DA] bg-white p-0.5 text-xs font-semibold"
            role="group"
            aria-label="Language switcher"
          >
            <Link
              href={switchedPath("ru")}
              className={`rounded-md px-2.5 py-1 transition ${
                locale === "ru"
                  ? "bg-[#1C1917] text-white"
                  : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              RU
            </Link>
            <Link
              href={switchedPath("kk")}
              className={`rounded-md px-2.5 py-1 transition ${
                locale === "kk"
                  ? "bg-[#1C1917] text-white"
                  : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              KZ
            </Link>
          </div>

          <a
            href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1C1917] hover:text-[#8C5A3C]"
          >
            <Phone className="h-4 w-4 text-[#8C5A3C]" />
            <span>{settings.phone}</span>
          </a>

          <button
            type="button"
            onClick={() => openLeadModal({ source: "modal" })}
            className="cursor-pointer rounded-xl bg-[#8C5A3C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#73482F]"
          >
            {dict.callMeasurer}
          </button>
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <div className="flex items-center rounded-lg border border-[#E7E2DA] bg-white p-0.5 text-xs font-semibold">
            <Link
              href={switchedPath("ru")}
              className={`rounded-md px-2 py-1 ${
                locale === "ru" ? "bg-[#1C1917] text-white" : "text-[#57534E]"
              }`}
            >
              RU
            </Link>
            <Link
              href={switchedPath("kk")}
              className={`rounded-md px-2 py-1 ${
                locale === "kk" ? "bg-[#1C1917] text-white" : "text-[#57534E]"
              }`}
            >
              KZ
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={dict.menu}
            className="rounded-lg border border-[#E7E2DA] bg-white p-2 text-[#1C1917]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E7E2DA] bg-[#FAF8F5] px-4 py-5 lg:hidden">
          <nav className="flex flex-col gap-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-base font-medium text-[#1C1917] hover:bg-[#F3EFE9]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-3 border-t border-[#E7E2DA] pt-4">
            <a
              href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}
              className="inline-flex items-center gap-2 px-3 text-sm font-semibold text-[#1C1917]"
            >
              <Phone className="h-4 w-4 text-[#8C5A3C]" />
              {settings.phone}
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openLeadModal({ source: "modal" });
              }}
              className="w-full rounded-xl bg-[#8C5A3C] px-4 py-3 text-sm font-semibold text-white"
            >
              {dict.callMeasurer}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
