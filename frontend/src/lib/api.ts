import type {
  AdminCalculatorRate,
  AdminCategory,
  AdminProject,
  AuthUser,
  CalculatorEstimateRequest,
  CalculatorEstimateResponse,
  CategoryWithProjects,
  CreateLeadPayload,
  Lead,
  LeadStatus,
  Locale,
  PaginatedProjects,
  PublicCalculatorCategory,
  PublicCategory,
  PublicFAQItem,
  PublicProject,
  PublicReview,
  PublicSiteSettings,
  SiteSettings,
} from "@/types";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getApiBase(): string {
  if (typeof window === "undefined") {
    return (
      process.env.INTERNAL_API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:8080"
    ).replace(/\/+$/, "");
  }
  const raw = process.env.NEXT_PUBLIC_API_URL;
  if (raw !== undefined) {
    return raw.replace(/\/+$/, "");
  }
  return "http://localhost:8080";
}

async function request<T>(
  path: string,
  options: RequestInit & { nextRevalidate?: number | false } = {}
): Promise<T> {
  const { nextRevalidate, headers, ...rest } = options;
  const url = `${getApiBase()}${path}`;

  const fetchOpts: RequestInit = {
    ...rest,
    headers: {
      ...(rest.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...headers,
    },
    credentials: "include",
  };

  if (typeof window === "undefined") {
    if (nextRevalidate === false) {
      fetchOpts.cache = "no-store";
    } else if (typeof nextRevalidate === "number") {
      fetchOpts.next = { revalidate: nextRevalidate };
    }
  }

  const res = await fetch(url, fetchOpts);
  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    const errMsg =
      parsed &&
      typeof parsed === "object" &&
      "error" in parsed &&
      typeof (parsed as { error: unknown }).error === "string"
        ? (parsed as { error: string }).error
        : `API error (${res.status})`;
    throw new ApiError(res.status, errMsg);
  }

  return parsed as T;
}

// Public API

export const FALLBACK_SETTINGS: PublicSiteSettings = {
  company_name: "[Название компании]",
  tagline: "Корпусная мебель на заказ в Алматы",
  phone: "+7 (700) 000-00-00",
  whatsapp_phone: "77000000000",
  instagram_url: "https://instagram.com",
  twogis_url: "https://2gis.kz/almaty",
  google_maps_url: "https://maps.google.com/?q=Almaty",
  address: "г. Алматы",
  working_hours: "Пн–Сб: 09:00–19:00",
  legal_info: "",
};

export async function getPublicSettings(lang: Locale): Promise<PublicSiteSettings> {
  try {
    return await request<PublicSiteSettings>(`/api/v1/settings?lang=${lang}`, {
      nextRevalidate: false,
    });
  } catch {
    return FALLBACK_SETTINGS;
  }
}

export async function getCategories(lang: Locale): Promise<PublicCategory[]> {
  try {
    return await request<PublicCategory[]>(`/api/v1/categories?lang=${lang}`, {
      nextRevalidate: false,
    });
  } catch {
    return [];
  }
}

export async function getCategoryBySlug(
  slug: string,
  lang: Locale
): Promise<CategoryWithProjects | null> {
  try {
    return await request<CategoryWithProjects>(
      `/api/v1/categories/${encodeURIComponent(slug)}?lang=${lang}`,
      { nextRevalidate: false }
    );
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    return null;
  }
}

export async function getProjects(params: {
  lang: Locale;
  category?: string;
  featured?: boolean;
  page?: number;
  limit?: number;
}): Promise<PaginatedProjects> {
  const qs = new URLSearchParams();
  qs.set("lang", params.lang);
  if (params.category) qs.set("category", params.category);
  if (params.featured) qs.set("featured", "true");
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));

  try {
    return await request<PaginatedProjects>(`/api/v1/projects?${qs.toString()}`, {
      nextRevalidate: false,
    });
  } catch {
    return { items: [], total: 0, page: params.page ?? 1, limit: params.limit ?? 9 };
  }
}

export async function getProjectBySlug(
  slug: string,
  lang: Locale
): Promise<PublicProject | null> {
  try {
    return await request<PublicProject>(
      `/api/v1/projects/${encodeURIComponent(slug)}?lang=${lang}`,
      { nextRevalidate: false }
    );
  } catch {
    return null;
  }
}

export async function getReviews(lang: Locale): Promise<PublicReview[]> {
  try {
    return await request<PublicReview[]>(`/api/v1/reviews?lang=${lang}`, {
      nextRevalidate: false,
    });
  } catch {
    return [];
  }
}

export async function getFAQ(lang: Locale): Promise<PublicFAQItem[]> {
  try {
    return await request<PublicFAQItem[]>(`/api/v1/faq?lang=${lang}`, {
      nextRevalidate: false,
    });
  } catch {
    return [];
  }
}

export async function getCalculatorConfig(
  lang: Locale
): Promise<PublicCalculatorCategory[]> {
  try {
    return await request<PublicCalculatorCategory[]>(
      `/api/v1/calculator/config?lang=${lang}`,
      { nextRevalidate: false }
    );
  } catch {
    return [];
  }
}

export async function estimateCalculator(
  payload: CalculatorEstimateRequest
): Promise<CalculatorEstimateResponse> {
  return request<CalculatorEstimateResponse>("/api/v1/calculator/estimate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function createLead(
  payload: CreateLeadPayload
): Promise<{ id?: number; status: string; locale?: Locale }> {
  return request<{ id?: number; status: string; locale?: Locale }>(
    "/api/v1/leads",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

// Auth API

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ user: AuthUser }> {
  return request<{ user: AuthUser }>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function logoutAdmin(): Promise<void> {
  await request<{ status: string }>("/api/v1/auth/logout", {
    method: "POST",
  });
}

export async function getAuthMe(): Promise<{ user: AuthUser }> {
  return request<{ user: AuthUser }>("/api/v1/auth/me", {
    nextRevalidate: false,
  });
}

// Admin API

export async function getAdminSettings(): Promise<SiteSettings> {
  return request<SiteSettings>("/api/v1/admin/settings");
}

export async function updateAdminSettings(
  settings: SiteSettings
): Promise<SiteSettings> {
  return request<SiteSettings>("/api/v1/admin/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}

export async function getAdminCategories(): Promise<AdminCategory[]> {
  return request<AdminCategory[]>("/api/v1/admin/categories");
}

export async function getAdminLeads(status?: string): Promise<Lead[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  return request<Lead[]>(`/api/v1/admin/leads${qs}`);
}

export async function updateAdminLead(
  id: number,
  payload: { status?: LeadStatus; manager_notes?: string }
): Promise<Lead> {
  return request<Lead>(`/api/v1/admin/leads/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function getAdminProjects(): Promise<{
  items: AdminProject[];
  total: number;
}> {
  return request<{ items: AdminProject[]; total: number }>(
    "/api/v1/admin/projects"
  );
}

export async function createAdminProject(
  project: AdminProject
): Promise<AdminProject> {
  return request<AdminProject>("/api/v1/admin/projects", {
    method: "POST",
    body: JSON.stringify(project),
  });
}

export async function updateAdminProject(
  id: number,
  project: AdminProject
): Promise<AdminProject> {
  return request<AdminProject>(`/api/v1/admin/projects/${id}`, {
    method: "PUT",
    body: JSON.stringify(project),
  });
}

export async function deleteAdminProject(id: number): Promise<void> {
  await request<{ status: string }>(`/api/v1/admin/projects/${id}`, {
    method: "DELETE",
  });
}

export async function getAdminCalculatorRates(): Promise<AdminCalculatorRate[]> {
  return request<AdminCalculatorRate[]>("/api/v1/admin/calculator/rates");
}

export async function updateAdminCalculatorRate(
  id: number,
  rate: AdminCalculatorRate
): Promise<AdminCalculatorRate> {
  return request<AdminCalculatorRate>(`/api/v1/admin/calculator/rates/${id}`, {
    method: "PUT",
    body: JSON.stringify(rate),
  });
}

export async function uploadAdminImage(file: File): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append("file", file);
  return request<{ url: string }>("/api/v1/admin/upload", {
    method: "POST",
    body: formData,
  });
}
