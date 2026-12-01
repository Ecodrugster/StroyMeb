export type Locale = "ru" | "kk";

export interface PublicSiteSettings {
  company_name: string;
  tagline: string;
  phone: string;
  whatsapp_phone: string;
  instagram_url: string;
  twogis_url: string;
  google_maps_url: string;
  address: string;
  working_hours: string;
  legal_info: string;
}

export interface SiteSettings {
  id: number;
  company_name: string;
  tagline_ru: string;
  tagline_kk: string;
  phone: string;
  whatsapp_phone: string;
  instagram_url: string;
  twogis_url: string;
  google_maps_url: string;
  address_ru: string;
  address_kk: string;
  working_hours_ru: string;
  working_hours_kk: string;
  legal_info_ru: string;
  legal_info_kk: string;
  updated_at?: string;
}

export interface PublicCategory {
  id: number;
  slug: string;
  title: string;
  short_description: string;
  seo_title: string;
  seo_description: string;
  price_from_kzt: number;
  cover_url: string;
  sort_order: number;
}

export interface AdminCategory {
  id: number;
  slug: string;
  title_ru: string;
  title_kk: string;
  price_from_kzt: number;
  is_active: boolean;
}

export interface PublicProjectImage {
  id: number;
  image_url: string;
  alt: string;
  is_cover: boolean;
  sort_order: number;
}

export interface AdminProjectImage {
  id?: number;
  project_id?: number;
  image_url: string;
  alt_ru: string;
  alt_kk: string;
  is_cover: boolean;
  sort_order: number;
}

export interface PublicProject {
  id: number;
  category_id: number;
  category_slug: string;
  category_title: string;
  slug: string;
  title: string;
  location_almaty: string;
  description: string;
  materials_summary: string;
  hardware_summary: string;
  dimensions: string;
  production_days: number;
  price_kzt: number | null;
  is_featured: boolean;
  cover_url: string;
  images: PublicProjectImage[];
  created_at: string;
}

export interface AdminProject {
  id?: number;
  category_id: number;
  category_slug?: string;
  category_title_ru?: string;
  category_title_kk?: string;
  slug: string;
  title_ru: string;
  title_kk: string;
  location_almaty_ru: string;
  location_almaty_kk: string;
  description_ru: string;
  description_kk: string;
  materials_summary_ru: string;
  materials_summary_kk: string;
  hardware_summary_ru: string;
  hardware_summary_kk: string;
  dimensions: string;
  production_days: number;
  price_kzt: number | null;
  is_featured: boolean;
  is_published: boolean;
  created_at?: string;
  images: AdminProjectImage[];
}

export interface PaginatedProjects {
  items: PublicProject[];
  total: number;
  page: number;
  limit: number;
}

export interface CategoryWithProjects {
  category: PublicCategory;
  projects: PublicProject[];
}

export interface CalculatorOption {
  code: string;
  label: string;
  multiplier: number;
}

export interface PublicCalculatorCategory {
  category_slug: string;
  category_title: string;
  base_rate_per_meter_kzt: number;
  facades: CalculatorOption[];
  hardware: CalculatorOption[];
}

export interface CalculatorEstimateRequest {
  category_slug: string;
  meters: number;
  facade: string;
  hardware: string;
  layout: string;
  has_tall_units: boolean;
  has_lighting: boolean;
}

export interface CalculatorEstimateResponse {
  category_slug: string;
  min_kzt: number;
  max_kzt: number;
  estimated_days: number;
  currency: string;
  base_rate_per_meter_kzt: number;
}

export interface AdminCalculatorRate {
  id: number;
  category_slug: string;
  base_rate_per_meter_kzt: number;
  facade_multipliers: Record<string, number>;
  hardware_multipliers: Record<string, number>;
  updated_at?: string;
}

export type LeadStatus =
  | "new"
  | "contacted"
  | "measured"
  | "contract"
  | "production"
  | "done"
  | "canceled";

export type LeadSource = "hero" | "calculator" | "portfolio" | "contacts" | "modal";

export interface CreateLeadPayload {
  name: string;
  phone: string;
  locale: Locale;
  district_almaty?: string;
  source: LeadSource;
  project_id?: number | null;
  calculator_payload?: Record<string, unknown> | null;
  estimated_min_kzt?: number | null;
  estimated_max_kzt?: number | null;
  comment?: string;
  website?: string;
}

export interface Lead {
  id: number;
  name: string;
  phone: string;
  locale: Locale;
  district_almaty: string;
  source: LeadSource;
  project_id: number | null;
  calculator_payload: Record<string, unknown> | null;
  estimated_min_kzt: number | null;
  estimated_max_kzt: number | null;
  comment: string;
  status: LeadStatus;
  manager_notes: string;
  created_at: string;
  updated_at: string;
}

export interface PublicReview {
  id: number;
  author_name: string;
  district_or_item: string;
  rating: number;
  text: string;
  source_url: string;
  created_at: string;
}

export interface PublicFAQItem {
  id: number;
  question: string;
  answer: string;
  sort_order: number;
}

export interface AuthUser {
  id: number;
  email: string;
  role: string;
  created_at: string;
}
