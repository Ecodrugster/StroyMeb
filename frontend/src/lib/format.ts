import type { Locale } from "@/types";

/**
 * Formats an integer amount in Kazakhstani Tenge with non-breaking space separators:
 * e.g. 450000 -> "450 000 ₸"
 */
export function formatKZT(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = rounded
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
  return `${formatted}\u00A0₸`;
}

export function buildWhatsAppUrl(whatsappPhone: string, text: string): string {
  const digits = whatsappPhone.replace(/\D/g, "");
  const encoded = encodeURIComponent(text);
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function formatDateLocal(iso: string, locale: Locale): string {
  try {
    return new Intl.DateTimeFormat(locale === "kk" ? "kk-KZ" : "ru-KZ", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}
