# SPEC.md — Техническое задание: двуязычная платформа мебельного производства в Алматы (RU/KZ)

## 1. Goal (Цель проекта)

Разработать масштабируемую двуязычную (`RU` / `KZ`) веб-платформу для компании по производству корпусной мебели на заказ в городе **Алматы (Казахстан)**. Система включает многостраничный SEO-сайт на Next.js, REST API на Go с базой PostgreSQL, серверный калькулятор стоимости в тенге (`₸`), интеграцию с Telegram/WhatsApp и защищённую админ-панель (мини-CRM, управление портфолио, ценами и настройками компании).

## 2. Scope & Inputs (Исходные данные и границы)

- **Локация:** Алматы и Алматинская область (Казахстан).
- **Языки интерфейса и контента:** Русский (`ru`, по умолчанию) и Казахский (`kk`) — обязательны с первого релиза, с полной поддержкой символов `Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І`.
- **Валюта:** Казахстанский тенге (`₸`, KZT).
- **Данные компании (отложенное заполнение):** название, слоган, адрес, телефон, WhatsApp, Instagram, ссылки 2GIS/Google Maps, график работы и юр. реквизиты **не хардкодятся** в коде — они хранятся в таблице `site_settings` в PostgreSQL (с seed-плейсхолдерами `[Название компании]`, `[+7 (7XX) XXX-XX-XX]` и т.д.) и редактируются в `/admin/settings`.

## 3. Структура монорепозитория

```text
/
├── AGENTS.md
├── SPEC.md
├── Makefile
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── cmd/
│   │   ├── api/main.go
│   │   ├── migrate/main.go
│   │   └── seed/main.go
│   ├── internal/
│   │   ├── config/
│   │   ├── database/
│   │   ├── model/
│   │   ├── repository/
│   │   ├── service/
│   │   ├── handler/
│   │   ├── middleware/
│   │   ├── storage/
│   │   └── notifier/
│   ├── migrations/
│   ├── Dockerfile
│   └── go.mod
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── [locale]/
│   │   │   └── admin/
│   │   ├── messages/
│   │   ├── components/
│   │   ├── lib/
│   │   └── types/
│   ├── Dockerfile
│   └── package.json
└── deploy/
    └── Caddyfile
```

## 4. Схема базы данных (PostgreSQL, с поддержкой RU/KZ)

Локализуемые поля хранятся в явных колонках `_ru` и `_kk`:

1. `users`: `id`, `email` (unique), `password_hash`, `role` (`admin` / `manager`), `created_at`.
2. `site_settings`: `id`, `company_name`, `tagline_ru`, `tagline_kk`, `phone`, `whatsapp_phone`, `instagram_url`, `twogis_url`, `google_maps_url`, `address_ru`, `address_kk`, `working_hours_ru`, `working_hours_kk`, `legal_info_ru`, `legal_info_kk`, `updated_at`.
3. `categories`: `id`, `slug` (unique), `title_ru`, `title_kk`, `short_description_ru`, `short_description_kk`, `seo_title_ru`, `seo_title_kk`, `seo_description_ru`, `seo_description_kk`, `price_from_kzt`, `cover_url`, `sort_order`, `is_active`.
4. `projects`: `id`, `category_id` (FK), `slug` (unique), `title_ru`, `title_kk`, `location_almaty_ru`, `location_almaty_kk`, `description_ru`, `description_kk`, `materials_summary_ru`, `materials_summary_kk`, `hardware_summary_ru`, `hardware_summary_kk`, `dimensions`, `production_days`, `price_kzt` (nullable), `is_featured`, `is_published`, `created_at`.
5. `project_images`: `id`, `project_id` (FK, cascade delete), `image_url`, `alt_ru`, `alt_kk`, `is_cover`, `sort_order`.
6. `calculator_rates`: `id`, `category_slug`, `base_rate_per_meter_kzt`, `facade_multipliers` (JSONB), `hardware_multipliers` (JSONB), `updated_at`.
7. `leads`: `id`, `name`, `phone`, `locale` (`ru` / `kk`), `district_almaty`, `source` (`hero`, `calculator`, `portfolio`, `contacts`, `modal`), `project_id` (nullable FK), `calculator_payload` (JSONB), `estimated_min_kzt`, `estimated_max_kzt`, `comment`, `status` (`new`, `contacted`, `measured`, `contract`, `production`, `done`, `canceled`), `manager_notes`, `created_at`, `updated_at`.
8. `reviews`: `id`, `author_name`, `district_or_item_ru`, `district_or_item_kk`, `rating` (1–5), `text_ru`, `text_kk`, `source_url`, `is_published`, `created_at`.
9. `faq_items`: `id`, `question_ru`, `question_kk`, `answer_ru`, `answer_kk`, `sort_order`, `is_published`.

## 5. Требования к Go Backend API

### Публичные эндпоинты (`/api/v1/...`)
Все публичные GET-эндпоинты поддерживают `?lang=ru|kk` (по умолчанию `ru`, fallback на `ru`):

- `GET /health`
- `GET /api/v1/settings?lang=...`
- `GET /api/v1/categories?lang=...` и `GET /api/v1/categories/{slug}?lang=...`
- `GET /api/v1/projects?lang=...&category=...&featured=...&page=...&limit=...` и `GET /api/v1/projects/{slug}?lang=...`
- `GET /api/v1/calculator/config?lang=...`
- `POST /api/v1/calculator/estimate`
- `POST /api/v1/leads` (валидация `+7...`, `locale` `ru`/`kk`, honeypot, IP rate limiter 5 req / 10 min, Telegram Bot API уведомление)
- `GET /api/v1/reviews?lang=...` и `GET /api/v1/faq?lang=...`

### Защищённые эндпоинты админ-панели (`/api/v1/admin/...`)
- `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`
- `GET /api/v1/admin/settings`, `PUT /api/v1/admin/settings`
- `GET /api/v1/admin/leads`, `PATCH /api/v1/admin/leads/{id}`
- `GET / POST / PUT / DELETE /api/v1/admin/projects`
- `POST /api/v1/admin/upload` (JPEG/PNG/WebP, до 5 МБ, S3/MinIO)
- `GET /api/v1/admin/calculator/rates`, `PUT /api/v1/admin/calculator/rates/{id}`

## 6. Требования к Frontend (Next.js) и UI/UX

- Публичные URL: `/ru/...` и `/kk/...` (редирект с `/`).
- Переключатель `RU | KZ` в `Header` и мобильном меню с сохранением текущей страницы.
- Словари `/frontend/src/messages/ru.json` и `kk.json`.
- Стиль: `#FAF8F5` фон, `#1C1917` текст, `#8C5A3C` акцент, `#25D366` только для WhatsApp. Шрифты `Manrope` + `Noto Serif` с `cyrillic-ext`.
- Админ-панель `/admin`: «Заявки», «Портфолио», «Калькулятор», «Настройки компании».
