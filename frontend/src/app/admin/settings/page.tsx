"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { getAdminSettings, updateAdminSettings } from "@/lib/api";
import type { SiteSettings } from "@/types";

function SettingsManager() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAdminSettings()
      .then(setSettings)
      .catch(() => setError("Не удалось загрузить настройки"))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const updated = await updateAdminSettings(settings);
      setSettings(updated);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !settings) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-7 w-7 animate-spin text-[#8C5A3C]" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#1C1917]">
            Настройки компании (RU / KZ)
          </h1>
          <p className="text-sm text-[#57534E]">
            Все изменения сразу применяются в шапке, футере, на странице контактов и в кнопках WhatsApp / 2GIS на обеих языковых версиях сайта.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#8C5A3C] px-6 py-3 text-sm font-semibold text-white hover:bg-[#73482F] disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Сохранить настройки
        </button>
      </div>

      {saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          Настройки компании сохранены и обновлены на публичном сайте.
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 rounded-3xl border border-[#E7E2DA] bg-white p-6 sm:p-8 md:grid-cols-2">
        <div className="md:col-span-2">
          <label
            htmlFor="company_name"
            className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
          >
            Название компании *
          </label>
          <input
            id="company_name"
            type="text"
            required
            value={settings.company_name}
            onChange={(e) =>
              setSettings({ ...settings, company_name: e.target.value })
            }
            className="w-full rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="tagline_ru"
            className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
          >
            Слоган (RU)
          </label>
          <input
            id="tagline_ru"
            type="text"
            value={settings.tagline_ru}
            onChange={(e) =>
              setSettings({ ...settings, tagline_ru: e.target.value })
            }
            className="w-full rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="tagline_kk"
            className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
          >
            Ұран / Слоган (KZ)
          </label>
          <input
            id="tagline_kk"
            type="text"
            value={settings.tagline_kk}
            onChange={(e) =>
              setSettings({ ...settings, tagline_kk: e.target.value })
            }
            className="w-full rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="phone"
            className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
          >
            Телефон (отображаемый)
          </label>
          <input
            id="phone"
            type="text"
            value={settings.phone}
            onChange={(e) =>
              setSettings({ ...settings, phone: e.target.value })
            }
            className="w-full rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="whatsapp_phone"
            className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
          >
            Номер WhatsApp (цифры, например 77011234567)
          </label>
          <input
            id="whatsapp_phone"
            type="text"
            value={settings.whatsapp_phone}
            onChange={(e) =>
              setSettings({ ...settings, whatsapp_phone: e.target.value })
            }
            className="w-full rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="instagram_url"
            className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
          >
            Ссылка Instagram
          </label>
          <input
            id="instagram_url"
            type="url"
            value={settings.instagram_url}
            onChange={(e) =>
              setSettings({ ...settings, instagram_url: e.target.value })
            }
            className="w-full rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="twogis_url"
            className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
          >
            Ссылка 2GIS Алматы
          </label>
          <input
            id="twogis_url"
            type="url"
            value={settings.twogis_url}
            onChange={(e) =>
              setSettings({ ...settings, twogis_url: e.target.value })
            }
            className="w-full rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm"
          />
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="google_maps_url"
            className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
          >
            Ссылка Google Maps
          </label>
          <input
            id="google_maps_url"
            type="url"
            value={settings.google_maps_url}
            onChange={(e) =>
              setSettings({ ...settings, google_maps_url: e.target.value })
            }
            className="w-full rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="address_ru"
            className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
          >
            Адрес в Алматы (RU)
          </label>
          <input
            id="address_ru"
            type="text"
            value={settings.address_ru}
            onChange={(e) =>
              setSettings({ ...settings, address_ru: e.target.value })
            }
            className="w-full rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="address_kk"
            className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
          >
            Алматыдағы мекенжай (KZ)
          </label>
          <input
            id="address_kk"
            type="text"
            value={settings.address_kk}
            onChange={(e) =>
              setSettings({ ...settings, address_kk: e.target.value })
            }
            className="w-full rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="working_hours_ru"
            className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
          >
            График работы (RU)
          </label>
          <input
            id="working_hours_ru"
            type="text"
            value={settings.working_hours_ru}
            onChange={(e) =>
              setSettings({ ...settings, working_hours_ru: e.target.value })
            }
            className="w-full rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="working_hours_kk"
            className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
          >
            Жұмыс кестесі (KZ)
          </label>
          <input
            id="working_hours_kk"
            type="text"
            value={settings.working_hours_kk}
            onChange={(e) =>
              setSettings({ ...settings, working_hours_kk: e.target.value })
            }
            className="w-full rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="legal_info_ru"
            className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
          >
            Юридические реквизиты (RU)
          </label>
          <input
            id="legal_info_ru"
            type="text"
            value={settings.legal_info_ru}
            onChange={(e) =>
              setSettings({ ...settings, legal_info_ru: e.target.value })
            }
            className="w-full rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="legal_info_kk"
            className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
          >
            Заңды реквизиттер (KZ)
          </label>
          <input
            id="legal_info_kk"
            type="text"
            value={settings.legal_info_kk}
            onChange={(e) =>
              setSettings({ ...settings, legal_info_kk: e.target.value })
            }
            className="w-full rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm"
          />
        </div>
      </div>
    </form>
  );
}

export default function AdminSettingsPage() {
  return (
    <AdminShell>
      <SettingsManager />
    </AdminShell>
  );
}
