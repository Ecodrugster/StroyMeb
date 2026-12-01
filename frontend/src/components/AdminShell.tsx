"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Calculator,
  ExternalLink,
  FolderKanban,
  Inbox,
  Loader2,
  LogOut,
  Settings,
} from "lucide-react";
import { getAuthMe, logoutAdmin } from "@/lib/api";
import type { AuthUser } from "@/types";

const NAV_TABS = [
  { href: "/admin/leads", match: ["/admin", "/admin/leads"], label: "Заявки", icon: Inbox },
  { href: "/admin/portfolio", match: ["/admin/portfolio"], label: "Портфолио", icon: FolderKanban },
  { href: "/admin/calculator", match: ["/admin/calculator"], label: "Калькулятор", icon: Calculator },
  { href: "/admin/settings", match: ["/admin/settings"], label: "Настройки компании", icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    getAuthMe()
      .then((res) => {
        if (active) {
          setUser(res.user);
          setChecking(false);
        }
      })
      .catch(() => {
        if (active) {
          router.replace("/admin/login");
        }
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    try {
      await logoutAdmin();
    } finally {
      router.replace("/admin/login");
    }
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5]">
        <Loader2 className="h-8 w-8 animate-spin text-[#8C5A3C]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <header className="border-b border-[#E7E2DA] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1C1917] font-serif text-base font-bold text-white">
              A
            </span>
            <div>
              <p className="font-serif text-lg font-semibold text-[#1C1917]">
                Админ-панель
              </p>
              <p className="text-xs text-[#57534E]">{user?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <Link
              href="/ru"
              className="inline-flex items-center gap-1 rounded-lg border border-[#E7E2DA] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:border-[#8C5A3C]"
            >
              Сайт RU
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/kk"
              className="inline-flex items-center gap-1 rounded-lg border border-[#E7E2DA] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:border-[#8C5A3C]"
            >
              Сайт KZ
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#F3EFE9] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-[#E7E2DA]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Выйти
            </button>
          </div>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.match.includes(pathname || "");
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                  active
                    ? "border-[#8C5A3C] text-[#8C5A3C]"
                    : "border-transparent text-[#57534E] hover:text-[#1C1917]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
