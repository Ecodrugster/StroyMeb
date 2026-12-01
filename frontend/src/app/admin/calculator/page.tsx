"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import {
  getAdminCalculatorRates,
  updateAdminCalculatorRate,
} from "@/lib/api";
import { formatKZT } from "@/lib/format";
import type { AdminCalculatorRate } from "@/types";

function CalculatorRatesManager() {
  const [rates, setRates] = useState<AdminCalculatorRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);

  useEffect(() => {
    getAdminCalculatorRates()
      .then(setRates)
      .finally(() => setLoading(false));
  }, []);

  function updateBaseRate(id: number, value: number) {
    setRates((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, base_rate_per_meter_kzt: value } : r
      )
    );
  }

  function updateMultiplier(
    id: number,
    group: "facade_multipliers" | "hardware_multipliers",
    key: string,
    val: number
  ) {
    setRates((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              [group]: {
                ...r[group],
                [key]: val,
              },
            }
          : r
      )
    );
  }

  async function handleSave(rate: AdminCalculatorRate) {
    setSavingId(rate.id);
    setSavedId(null);
    try {
      const updated = await updateAdminCalculatorRate(rate.id, rate);
      setRates((prev) => prev.map((r) => (r.id === rate.id ? updated : r)));
      setSavedId(rate.id);
    } finally {
      setSavingId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-7 w-7 animate-spin text-[#8C5A3C]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[#1C1917]">
          Ставки калькулятора (₸)
        </h1>
        <p className="text-sm text-[#57534E]">
          Изменяйте базовую стоимость за погонный метр и коэффициенты материалов/фурнитуры без правок в коде.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {rates.map((rate) => (
          <div
            key={rate.id}
            className="rounded-2xl border border-[#E7E2DA] bg-white p-6"
          >
            <div className="flex items-center justify-between border-b border-[#E7E2DA] pb-3">
              <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
                {rate.category_slug}
              </h2>
              <span className="text-sm font-semibold text-[#8C5A3C]">
                {formatKZT(rate.base_rate_per_meter_kzt)} / м
              </span>
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Базовая ставка за 1 п.м. (₸)
              </label>
              <input
                type="number"
                min={10000}
                step={5000}
                value={rate.base_rate_per_meter_kzt}
                onChange={(e) =>
                  updateBaseRate(rate.id, Number(e.target.value) || 0)
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                  Коэф. фасадов
                </p>
                <div className="space-y-2">
                  {Object.entries(rate.facade_multipliers).map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#1C1917]">{k}</span>
                      <input
                        type="number"
                        step="0.05"
                        min="0.5"
                        value={v}
                        onChange={(e) =>
                          updateMultiplier(
                            rate.id,
                            "facade_multipliers",
                            k,
                            Number(e.target.value) || 1
                          )
                        }
                        className="w-20 rounded-lg border border-[#E7E2DA] px-2 py-1 text-right text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                  Коэф. фурнитуры
                </p>
                <div className="space-y-2">
                  {Object.entries(rate.hardware_multipliers).map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#1C1917]">{k}</span>
                      <input
                        type="number"
                        step="0.05"
                        min="0.5"
                        value={v}
                        onChange={(e) =>
                          updateMultiplier(
                            rate.id,
                            "hardware_multipliers",
                            k,
                            Number(e.target.value) || 1
                          )
                        }
                        className="w-20 rounded-lg border border-[#E7E2DA] px-2 py-1 text-right text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#E7E2DA] pt-4">
              {savedId === rate.id ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Сохранено
                </span>
              ) : (
                <span />
              )}
              <button
                type="button"
                disabled={savingId === rate.id}
                onClick={() => void handleSave(rate)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#8C5A3C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#73482F] disabled:opacity-60"
              >
                {savingId === rate.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Сохранить ставки
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminCalculatorPage() {
  return (
    <AdminShell>
      <CalculatorRatesManager />
    </AdminShell>
  );
}
