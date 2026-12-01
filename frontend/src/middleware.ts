import { NextRequest, NextResponse } from "next/server";

const SUPPORTED_LOCALES = ["ru", "kk"] as const;
const LOCALE_COOKIE = "NEXT_LOCALE";

function detectLocale(req: NextRequest): "ru" | "kk" {
  const cookieLocale = req.cookies.get(LOCALE_COOKIE)?.value;
  if (cookieLocale === "kk" || cookieLocale === "ru") {
    return cookieLocale;
  }
  const acceptLang = (req.headers.get("accept-language") || "").toLowerCase();
  if (acceptLang.startsWith("kk") || acceptLang.includes(",kk") || acceptLang.startsWith("kz")) {
    return "kk";
  }
  return "ru";
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/uploads") ||
    pathname === "/health" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const hasLocale = SUPPORTED_LOCALES.some(
    (loc) => pathname === `/${loc}` || pathname.startsWith(`/${loc}/`)
  );

  if (hasLocale) {
    const activeLocale = pathname.startsWith("/kk") ? "kk" : "ru";
    const res = NextResponse.next();
    res.cookies.set(LOCALE_COOKIE, activeLocale, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
    return res;
  }

  const targetLocale = detectLocale(req);
  const url = req.nextUrl.clone();
  url.pathname = pathname === "/" ? `/${targetLocale}` : `/${targetLocale}${pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
