-- 000001_init.up.sql
-- Bilingual (RU / KK) schema for Almaty custom furniture platform

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'manager')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_settings (
    id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    company_name TEXT NOT NULL DEFAULT '',
    tagline_ru TEXT NOT NULL DEFAULT '',
    tagline_kk TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    whatsapp_phone TEXT NOT NULL DEFAULT '',
    instagram_url TEXT NOT NULL DEFAULT '',
    twogis_url TEXT NOT NULL DEFAULT '',
    google_maps_url TEXT NOT NULL DEFAULT '',
    address_ru TEXT NOT NULL DEFAULT '',
    address_kk TEXT NOT NULL DEFAULT '',
    working_hours_ru TEXT NOT NULL DEFAULT '',
    working_hours_kk TEXT NOT NULL DEFAULT '',
    legal_info_ru TEXT NOT NULL DEFAULT '',
    legal_info_kk TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
    id BIGSERIAL PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title_ru TEXT NOT NULL,
    title_kk TEXT NOT NULL DEFAULT '',
    short_description_ru TEXT NOT NULL DEFAULT '',
    short_description_kk TEXT NOT NULL DEFAULT '',
    seo_title_ru TEXT NOT NULL DEFAULT '',
    seo_title_kk TEXT NOT NULL DEFAULT '',
    seo_description_ru TEXT NOT NULL DEFAULT '',
    seo_description_kk TEXT NOT NULL DEFAULT '',
    price_from_kzt BIGINT NOT NULL DEFAULT 0,
    cover_url TEXT NOT NULL DEFAULT '',
    sort_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS projects (
    id BIGSERIAL PRIMARY KEY,
    category_id BIGINT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    slug TEXT NOT NULL UNIQUE,
    title_ru TEXT NOT NULL,
    title_kk TEXT NOT NULL DEFAULT '',
    location_almaty_ru TEXT NOT NULL DEFAULT '',
    location_almaty_kk TEXT NOT NULL DEFAULT '',
    description_ru TEXT NOT NULL DEFAULT '',
    description_kk TEXT NOT NULL DEFAULT '',
    materials_summary_ru TEXT NOT NULL DEFAULT '',
    materials_summary_kk TEXT NOT NULL DEFAULT '',
    hardware_summary_ru TEXT NOT NULL DEFAULT '',
    hardware_summary_kk TEXT NOT NULL DEFAULT '',
    dimensions TEXT NOT NULL DEFAULT '',
    production_days INT NOT NULL DEFAULT 14,
    price_kzt BIGINT NULL,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_category_id ON projects(category_id);
CREATE INDEX IF NOT EXISTS idx_projects_featured_published ON projects(is_featured, is_published);

CREATE TABLE IF NOT EXISTS project_images (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    alt_ru TEXT NOT NULL DEFAULT '',
    alt_kk TEXT NOT NULL DEFAULT '',
    is_cover BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_project_images_project_id ON project_images(project_id);

CREATE TABLE IF NOT EXISTS calculator_rates (
    id BIGSERIAL PRIMARY KEY,
    category_slug TEXT NOT NULL UNIQUE REFERENCES categories(slug) ON DELETE CASCADE,
    base_rate_per_meter_kzt BIGINT NOT NULL,
    facade_multipliers JSONB NOT NULL DEFAULT '{}'::jsonb,
    hardware_multipliers JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leads (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    locale TEXT NOT NULL DEFAULT 'ru' CHECK (locale IN ('ru', 'kk')),
    district_almaty TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL DEFAULT 'modal' CHECK (source IN ('hero', 'calculator', 'portfolio', 'contacts', 'modal')),
    project_id BIGINT NULL REFERENCES projects(id) ON DELETE SET NULL,
    calculator_payload JSONB NULL,
    estimated_min_kzt BIGINT NULL,
    estimated_max_kzt BIGINT NULL,
    comment TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'measured', 'contract', 'production', 'done', 'canceled')),
    manager_notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_status_created ON leads(status, created_at DESC);

CREATE TABLE IF NOT EXISTS reviews (
    id BIGSERIAL PRIMARY KEY,
    author_name TEXT NOT NULL,
    district_or_item_ru TEXT NOT NULL DEFAULT '',
    district_or_item_kk TEXT NOT NULL DEFAULT '',
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    text_ru TEXT NOT NULL,
    text_kk TEXT NOT NULL DEFAULT '',
    source_url TEXT NOT NULL DEFAULT '',
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS faq_items (
    id BIGSERIAL PRIMARY KEY,
    question_ru TEXT NOT NULL,
    question_kk TEXT NOT NULL DEFAULT '',
    answer_ru TEXT NOT NULL,
    answer_kk TEXT NOT NULL DEFAULT '',
    sort_order INT NOT NULL DEFAULT 0,
    is_published BOOLEAN NOT NULL DEFAULT TRUE
);
