"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import {
  createAdminProject,
  deleteAdminProject,
  getAdminCategories,
  getAdminProjects,
  updateAdminProject,
  uploadAdminImage,
} from "@/lib/api";
import { formatKZT } from "@/lib/format";
import type { AdminCategory, AdminProject, AdminProjectImage } from "@/types";

function emptyProject(defaultCategoryId: number): AdminProject {
  return {
    category_id: defaultCategoryId,
    slug: "",
    title_ru: "",
    title_kk: "",
    location_almaty_ru: "",
    location_almaty_kk: "",
    description_ru: "",
    description_kk: "",
    materials_summary_ru: "",
    materials_summary_kk: "",
    hardware_summary_ru: "",
    hardware_summary_kk: "",
    dimensions: "",
    production_days: 16,
    price_kzt: null,
    is_featured: false,
    is_published: true,
    images: [],
  };
}

function PortfolioManager() {
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AdminProject | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [projRes, cats] = await Promise.all([
        getAdminProjects(),
        getAdminCategories(),
      ]);
      setProjects(projRes.items);
      setCategories(cats);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    setError(null);
    try {
      const { url } = await uploadAdminImage(file);
      const nextImg: AdminProjectImage = {
        image_url: url,
        alt_ru: editing.title_ru || "Фото проекта",
        alt_kk: editing.title_kk || "Жоба фотосы",
        is_cover: editing.images.length === 0,
        sort_order: editing.images.length + 1,
      };
      setEditing({
        ...editing,
        images: [...editing.images, nextImg],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки фото");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function setCover(idx: number) {
    if (!editing) return;
    setEditing({
      ...editing,
      images: editing.images.map((img, i) => ({ ...img, is_cover: i === idx })),
    });
  }

  function removeImage(idx: number) {
    if (!editing) return;
    const next = editing.images.filter((_, i) => i !== idx);
    if (next.length > 0 && !next.some((i) => i.is_cover)) {
      const first = next[0];
      if (first) first.is_cover = true;
    }
    setEditing({ ...editing, images: next });
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      if (editing.id) {
        await updateAdminProject(editing.id, editing);
      } else {
        await createAdminProject(editing);
      }
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка сохранения проекта");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Удалить этот проект из портфолио?")) return;
    await deleteAdminProject(id);
    await load();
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#1C1917]">
            Портфолио (RU / KZ)
          </h1>
          <p className="text-sm text-[#57534E]">
            Добавляйте проекты на двух языках, загружайте фото в S3/MinIO и выбирайте обложку.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(emptyProject(categories[0]?.id ?? 1))}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#8C5A3C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#73482F]"
        >
          <Plus className="h-4 w-4" />
          Добавить проект
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="space-y-6 rounded-3xl border border-[#8C5A3C]/30 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-[#E7E2DA] pb-4">
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
              {editing.id ? `Редактирование #${editing.id}` : "Новый проект"}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="cursor-pointer rounded-lg p-1.5 text-[#57534E] hover:bg-[#F3EFE9]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Категория *
              </label>
              <select
                value={editing.category_id}
                onChange={(e) =>
                  setEditing({ ...editing, category_id: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title_ru}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                URL Slug *
              </label>
              <input
                type="text"
                required
                placeholder="kuhnya-esentai-2026"
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Габариты
              </label>
              <input
                type="text"
                placeholder="3.8 × 2.2 м"
                value={editing.dimensions}
                onChange={(e) =>
                  setEditing({ ...editing, dimensions: e.target.value })
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Название (RU) *
              </label>
              <input
                type="text"
                required
                value={editing.title_ru}
                onChange={(e) =>
                  setEditing({ ...editing, title_ru: e.target.value })
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Атауы (KZ)
              </label>
              <input
                type="text"
                value={editing.title_kk}
                onChange={(e) =>
                  setEditing({ ...editing, title_kk: e.target.value })
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Локация в Алматы (RU)
              </label>
              <input
                type="text"
                value={editing.location_almaty_ru}
                onChange={(e) =>
                  setEditing({ ...editing, location_almaty_ru: e.target.value })
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Алматыдағы орналасуы (KZ)
              </label>
              <input
                type="text"
                value={editing.location_almaty_kk}
                onChange={(e) =>
                  setEditing({ ...editing, location_almaty_kk: e.target.value })
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Описание (RU)
              </label>
              <textarea
                rows={3}
                value={editing.description_ru}
                onChange={(e) =>
                  setEditing({ ...editing, description_ru: e.target.value })
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Сипаттама (KZ)
              </label>
              <textarea
                rows={3}
                value={editing.description_kk}
                onChange={(e) =>
                  setEditing({ ...editing, description_kk: e.target.value })
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Материалы (RU)
              </label>
              <input
                type="text"
                value={editing.materials_summary_ru}
                onChange={(e) =>
                  setEditing({ ...editing, materials_summary_ru: e.target.value })
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Материалдар (KZ)
              </label>
              <input
                type="text"
                value={editing.materials_summary_kk}
                onChange={(e) =>
                  setEditing({ ...editing, materials_summary_kk: e.target.value })
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Фурнитура (RU)
              </label>
              <input
                type="text"
                value={editing.hardware_summary_ru}
                onChange={(e) =>
                  setEditing({ ...editing, hardware_summary_ru: e.target.value })
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Фурнитура (KZ)
              </label>
              <input
                type="text"
                value={editing.hardware_summary_kk}
                onChange={(e) =>
                  setEditing({ ...editing, hardware_summary_kk: e.target.value })
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Срок (дней) *
              </label>
              <input
                type="number"
                min={1}
                required
                value={editing.production_days}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    production_days: Number(e.target.value) || 14,
                  })
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1917]">
                Цена (₸, опционально)
              </label>
              <input
                type="number"
                min={0}
                value={editing.price_kzt ?? ""}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    price_kzt: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="w-full rounded-xl border border-[#E7E2DA] px-3 py-2.5 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 pt-5 text-sm font-medium text-[#1C1917]">
              <input
                type="checkbox"
                checked={editing.is_featured}
                onChange={(e) =>
                  setEditing({ ...editing, is_featured: e.target.checked })
                }
                className="h-4 w-4 accent-[#8C5A3C]"
              />
              На главной
            </label>
            <label className="flex items-center gap-2 pt-5 text-sm font-medium text-[#1C1917]">
              <input
                type="checkbox"
                checked={editing.is_published}
                onChange={(e) =>
                  setEditing({ ...editing, is_published: e.target.checked })
                }
                className="h-4 w-4 accent-[#8C5A3C]"
              />
              Опубликован
            </label>
          </div>

          {/* Photo Uploader */}
          <div className="rounded-2xl border border-[#E7E2DA] bg-[#FAF8F5] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#1C1917]">
                Фотографии проекта (JPEG/PNG/WebP до 5 МБ)
              </p>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#8C5A3C] bg-white px-3.5 py-2 text-xs font-semibold text-[#8C5A3C] hover:bg-[#8C5A3C] hover:text-white">
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                Загрузить фото
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => void handleFileUpload(e)}
                />
              </label>
            </div>

            {editing.images.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {editing.images.map((img, idx) => (
                  <div
                    key={`${img.image_url}-${idx}`}
                    className={`overflow-hidden rounded-xl border-2 bg-white ${
                      img.is_cover ? "border-[#8C5A3C]" : "border-[#E7E2DA]"
                    }`}
                  >
                    <img
                      src={img.image_url}
                      alt={img.alt_ru}
                      className="aspect-[16/10] w-full object-cover"
                    />
                    <div className="flex items-center justify-between p-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setCover(idx)}
                        className={`inline-flex cursor-pointer items-center gap-1 font-medium ${
                          img.is_cover ? "text-[#8C5A3C]" : "text-[#57534E]"
                        }`}
                      >
                        <Star className="h-3.5 w-3.5" />
                        {img.is_cover ? "Обложка" : "Сделать обложкой"}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="cursor-pointer text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="cursor-pointer rounded-xl border border-[#E7E2DA] px-5 py-2.5 text-sm font-medium text-[#1C1917]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#8C5A3C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#73482F] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Сохранить проект
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => {
          const cover =
            p.images.find((i) => i.is_cover)?.image_url ??
            p.images[0]?.image_url ??
            "/images/kitchen.jpg";
          return (
            <div
              key={p.id}
              className="overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white"
            >
              <img
                src={cover}
                alt={p.title_ru}
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="p-4">
                <p className="text-xs font-semibold text-[#8C5A3C]">
                  {p.category_title_ru}
                </p>
                <h3 className="mt-1 font-serif text-lg font-semibold text-[#1C1917]">
                  {p.title_ru}
                </h3>
                <p className="text-xs text-[#57534E]">{p.title_kk}</p>
                <p className="mt-2 text-sm font-semibold text-[#1C1917]">
                  {p.price_kzt !== null ? formatKZT(p.price_kzt) : "По запросу"}
                </p>
                <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#E7E2DA] pt-3">
                  <button
                    type="button"
                    onClick={() => setEditing(p)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E7E2DA] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#8C5A3C]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Изменить
                  </button>
                  {p.id && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(p.id!)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Удалить
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminPortfolioPage() {
  return (
    <AdminShell>
      <PortfolioManager />
    </AdminShell>
  );
}
