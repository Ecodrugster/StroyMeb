import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/format";
import type { Dictionary } from "@/messages";
import type { PublicSiteSettings } from "@/types";

export function WhatsAppFloat({
  settings,
  dict,
}: {
  settings: PublicSiteSettings;
  dict: Dictionary["whatsapp"];
}) {
  if (!settings.whatsapp_phone) return null;
  const href = buildWhatsAppUrl(settings.whatsapp_phone, dict.defaultMessage);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={dict.tooltip}
      title={dict.tooltip}
      className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-[#1C1917] shadow-lg transition hover:scale-105 hover:bg-[#1FB859]"
    >
      <MessageCircle className="h-7 w-7" />
    </a>
  );
}
