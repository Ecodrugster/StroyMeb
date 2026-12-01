"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, Save } from "lucide-react";
import { getAdminLeads, updateAdminLead } from "@/lib/api";
import { formatDateLocal, formatKZT } from "@/lib/format";
import type { Lead, LeadStatus } from "@/types";

const STATUS_OPTIONS: { value: LeadStatus; label: string; badge: string }[] = [
  { value: "new", label: "Новая", badge: "bg-amber-100 text-amber-900" },
  { value: "contacted", label: "Связались", badge: "bg-sky-100 text-sky-900" },
  { value: "measured", label: "Замер", badge: "bg-indigo-100 text-indigo-900" },
  { value: "contract", label: "Договор", badge: "bg-purple-100 text-purple-900" },
  { value: "production", label: "В цехе", badge: "bg-orange-100 text-orange-900" },
  { value: "done", label: "Сдан", badge: "bg-emerald-100 text-emerald-900" },
  { value: "canceled", label: "Отказ", badge: "bg-stone-200 text-stone-700" },
];

export function AdminLeadsView() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [notesDraft, setNotesDraft] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminLeads(filterStatus || undefined);
      setLeads(data);
      const drafts: Record<number, string> = {};
      for (const l of data) {
        drafts[l.id] = l.manager_notes || "";
      }
      setNotesDraft(drafts);
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleStatusChange(id: number, status: LeadStatus) {
    setSavingId(id);
    try {
      const updated = await updateAdminLead(id, { status });
      setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)));
    } finally {
      setSavingId(null);
    }
  }

  async function handleSaveNotes(id: number) {
    setSavingId(id);
    try {
      const updated = await updateAdminLead(id, {
        manager_notes: notesDraft[id] ?? "",
      });
      setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#1C1917]">
            Заявки (мини-CRM)
          </h1>
          <p className="text-sm text-[#57534E]">
            Отслеживайте обращения с сайта, язык клиента (RU / KZ) и расчёты калькулятора.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E7E2DA] bg-white px-4 py-2 text-sm font-medium text-[#1C1917] hover:border-[#8C5A3C]"
        >
          <RefreshCw className="h-4 w-4" />
          Обновить
        </button>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterStatus("")}
          className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            filterStatus === ""
              ? "bg-[#1C1917] text-white"
              : "border border-[#E7E2DA] bg-white text-[#57534E]"
          }`}
        >
          Все ({leads.length})
        </button>
        {STATUS_OPTIONS.map((st) => (
          <button
            key={st.value}
            type="button"
            onClick={() => setFilterStatus(st.value)}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              filterStatus === st.value
                ? "bg-[#1C1917] text-white"
                : "border border-[#E7E2DA] bg-white text-[#57534E]"
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-7 w-7 animate-spin text-[#8C5A3C]" />
        </div>
      ) : leads.length === 0 ? (
        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-10 text-center text-sm text-[#57534E]">
          Заявок пока нет.
        </div>
      ) : (
        <div className="space-y-4">
          {leads.map((lead) => {
            const stMeta = STATUS_OPTIONS.find((s) => s.value === lead.status);
            return (
              <div
                key={lead.id}
                className="rounded-2xl border border-[#E7E2DA] bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#57534E]">
                        #{lead.id}
                      </span>
                      <span className="font-serif text-lg font-semibold text-[#1C1917]">
                        {lead.name}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                          lead.locale === "kk"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-stone-100 text-stone-700"
                        }`}
                      >
                        {lead.locale === "kk" ? "KZ (kk)" : "RU (ru)"}
                      </span>
                      <span className="rounded-full bg-[#F3EFE9] px-2.5 py-0.5 text-xs font-medium text-[#8C5A3C]">
                        {lead.source}
                      </span>
                      {stMeta && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${stMeta.badge}`}
                        >
                          {stMeta.label}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#1C1917]">
                      {lead.phone}
                      {lead.district_almaty ? ` • ${lead.district_almaty}` : ""}
                    </p>
                    <p className="text-xs text-[#57534E]">
                      {formatDateLocal(lead.created_at, "ru")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Статус заявки #${lead.id}`}
                      value={lead.status}
                      disabled={savingId === lead.id}
                      onChange={(e) =>
                        void handleStatusChange(
                          lead.id,
                          e.target.value as LeadStatus
                        )
                      }
                      className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm font-medium text-[#1C1917]"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {(lead.estimated_min_kzt !== null || lead.calculator_payload) && (
                  <div className="mt-4 rounded-xl bg-[#FAF8F5] p-3.5 text-xs text-[#1C1917]">
                    {lead.estimated_min_kzt !== null &&
                      lead.estimated_max_kzt !== null && (
                        <p className="font-semibold text-[#8C5A3C]">
                          Оценка калькулятора: {formatKZT(lead.estimated_min_kzt)}{" "}
                          – {formatKZT(lead.estimated_max_kzt)}
                        </p>
                      )}
                    {lead.calculator_payload && (
                      <pre className="mt-1.5 overflow-x-auto whitespace-pre-wrap font-mono text-[11px] text-[#57534E]">
                        {JSON.stringify(lead.calculator_payload, null, 2)}
                      </pre>
                    )}
                  </div>
                )}

                {lead.comment && (
                  <p className="mt-3 text-sm text-[#57534E]">
                    <strong className="text-[#1C1917]">Комментарий клиента:</strong>{" "}
                    {lead.comment}
                  </p>
                )}

                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    placeholder="Заметка менеджера..."
                    value={notesDraft[lead.id] ?? ""}
                    onChange={(e) =>
                      setNotesDraft((prev) => ({
                        ...prev,
                        [lead.id]: e.target.value,
                      }))
                    }
                    className="flex-1 rounded-xl border border-[#E7E2DA] px-3.5 py-2 text-sm outline-none focus:border-[#8C5A3C]"
                  />
                  <button
                    type="button"
                    disabled={savingId === lead.id}
                    onClick={() => void handleSaveNotes(lead.id)}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8C5A3C] disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Сохранить заметку
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
