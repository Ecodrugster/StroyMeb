# План разработки и Техническое задание (ТЗ) для Google Antigravity: двуязычная платформа для мебельного производства в Алматы (Next.js + Go + PostgreSQL, RU/KZ)

Документ спроектирован для создания **полноценного продакшн-проекта** (двуязычный многостраничный сайт `RU / KZ` + серверный калькулятор + мини-CRM для заявок + админ-панель для управления проектами, ценами и контактами компании) на стеке **Go (Golang) + PostgreSQL + S3/MinIO + Next.js**. Структура ТЗ адаптирована под методологию [Google Antigravity](https://antigravity.google/docs/learn/prompting/) и [Spec-Driven Development](https://codelabs.developers.google.com/codelabs/getting-started-with-spec-driven-development-in-antigravity).

> Все данные компании (название, контакты, адрес в Алматы, ссылки на 2GIS/WhatsApp, прайс и фото) можно внести **после разработки** — прямо через админ-панель `/admin` (таблица `site_settings` и разделы контента) без правок в коде. На время разработки используются тестовые seed-данные.

## Часть 1. Подробный план разработки и запуска (6–8 недель в спокойном темпе)

### Этап 1. Проектирование и фиксация бизнес-правил (2–4 дня)

Поскольку реальные контакты, фото и цены вы сможете загрузить позже через админку, до старта кода достаточно зафиксировать лишь структуру:

| Решение | Что зафиксировать до Спринта 1 | Зачем это нужно заранее |
| :--- | :--- | :--- |
| **Языки (`RU` + `KZ`)** | Оба языка закладываются сразу в схему БД (`_ru` / `_kk`), URL (`/ru/...`, `/kk/...`) и админку | Исключает болезненную переделку БД и роутинга после запуска |
| **Направления мебели** | Базовый список категорий (кухни, шкафы-купе, гардеробные, прихожие, детские, коммерческая мебель) | Формирует SEO-страницы и структуру калькулятора |
| **Логика калькулятора** | Какие параметры влияют на цену в `₸` (размер в метрах, класс фасадов, класс фурнитуры) | Задаёт формулу в Go-сервисе; сами цифры ставок меняются в `/admin` |
| **Воронка заявок** | Статусы мини-CRM (`Новая` → `Связались` → `Замер` → `Договор` → `В цехе` → `Сдан` / `Отказ`) | Закладывается в таблицу `leads` и уведомления Telegram |

### Этап 2. Архитектура системы и стек

Проект строится как **монорепозиторий** с чистым разделением бэкенда, фронтенда и инфраструктуры:

- **Backend (`/backend` — Go 1.23+):**
  - **Слоистая архитектура (Clean Architecture):** `cmd/api`, `internal/handler`, `internal/service`, `internal/repository`, `internal/model`, `internal/middleware`, `migrations/`.
  - **HTTP-роутер:** `go-chi/chi` (минимум магии, полная совместимость со стандартным `net/http`).
  - **База данных:** PostgreSQL 16 + драйвер `pgx/v5` + SQL-миграции (`golang-migrate`).
  - **Хранение фото:** S3-совместимое хранилище (локально — **MinIO** в Docker; в продакшне — Cloudflare R2, AWS S3 или локальный S3-провайдер в РК).
  - **Безопасность и логи:** `log/slog`, JWT-авторизация админа в `httpOnly`-куках, `bcrypt`, rate limiting на эндпоинты заявок, строгая валидация входных данных.
- **Frontend (`/frontend` — Next.js 15+ App Router + TypeScript):**
  - **Локализация (`RU` / `KZ`):** маршрутизация `/ru/...` и `/kk/...` через сегмент `[locale]` + словари интерфейса (`ru.json`, `kk.json`), переключатель `RU | KZ` в шапке и полная поддержка казахской кириллицы (`Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І`).
  - **SSR / ISR:** серверный рендеринг страниц каталога и портфолио для локального SEO в Алматы на обоих языках.
  - **Стилизация:** Tailwind CSS + `lucide-react`.
  - **Админ-панель (`/admin`):** встроенный защищённый интерфейс для управления заявками, проектами, ценами и контактами компании.
- **Инфраструктура (`/deploy` и корень):**
  - `docker-compose.yml` (PostgreSQL, MinIO, Go API, Next.js, Caddy/Nginx с авто-SSL) и `Makefile`.

### Этап 3. Структура сайта и админ-панели

#### Публичная часть (на двух языках: `/ru/...` и `/kk/...`)
1. **Главная (`/[locale]`):** Hero-блок с оффером по Алматы, каталог категорий, краткий квиз-калькулятор, избранные проекты, материалы и фурнитура, этапы производства, блок «О цехе», отзывы (с кнопкой 2GIS), FAQ и форма вызова замерщика.
2. **Каталог (`/[locale]/catalog` и `/[locale]/catalog/[slug]`):** отдельные SEO-страницы под каждое направление мебели на русском и казахском языках.
3. **Портфолио (`/[locale]/portfolio` и `/[locale]/portfolio/[slug]`):** фильтрация по категориям, детальная страница проекта с галереей, характеристиками, районом/ЖК Алматы и кнопкой «Заказать похожий».
4. **Калькулятор (`/[locale]/calculator`):** 5-шаговый расчёт стоимости в `₸` через Go API, отправка заявки в БД/Telegram и кнопка перехода в **WhatsApp** с предзаполненным текстом на выбранном языке (`RU` или `KZ`).
5. **О производстве (`/[locale]/about`) и Контакты (`/[locale]/contacts`):** фото цеха, гарантии, карта Алматы, кнопки **2GIS**, **Google Maps**, **WhatsApp**, **Instagram**.

#### Админ-панель (`/admin`)
1. **Заявки (мини-CRM):** таблица заявок с фильтром по статусам, указанием языка клиента (`RU`/`KZ`), параметрами калькулятора, сменой статуса и заметками менеджера.
2. **Портфолио и каталог:** добавление/редактирование проектов и категорий на двух языках (`RU` / `KZ`), загрузка фото в S3/MinIO, выбор обложки.
3. **Калькулятор:** редактирование базовых ставок в `₸` и коэффициентов материалов/фурнитуры.
4. **Настройки компании:** редактирование названия, телефона, WhatsApp, Instagram, адреса в Алматы (`RU`/`KZ`), графика работы, ссылок 2GIS/Google Maps и реквизитов — чтобы заполнить все данные компании позже без программиста.

### Этап 4. Организация работы в Google Antigravity

Согласно [документации Rules](https://antigravity.google/docs/rules/) и [руководству по промптингу Antigravity](https://antigravity.google/docs/learn/prompting/):

1. Положите в корень репозитория файлы `AGENTS.md` (Часть 3) и `SPEC.md` (Часть 2).
2. Двигайтесь пошагово по 7 спринтам (Часть 4) в режиме **Planning Mode**: утверждайте план-артефакт перед генерацией кода.
3. После каждого спринта запускайте автоматические проверки (`go vet ./...`, `go test -race ./...`, `npm run lint`, `npm run build`) и проверяйте обе языковые версии (`/ru` и `/kk`) во встроенном браузере Antigravity (`/browser`) на ширинах `1440px` и `375px`.

### Этап 5. Деплой, локальное SEO и запуск

- **Сервер и домен:** VPS (от 2 vCPU / 4 GB RAM, желательно в Казахстане) + домен `.kz`, HTTPS через Caddy/Nginx, ежедневный бэкап `pg_dump`.
- **Двуязычное SEO (Алматы):** теги `hreflang` (`ru-KZ`, `kk-KZ`), раздельные `title`/`description` на двух языках, `sitemap.ts`, `robots.ts`, микроразметка `Schema.org` (`FurnitureStore` / `LocalBusiness`).
- **Аналитика:** Google Analytics 4, Яндекс.Метрика (Вебвизор), привязка карточек в 2GIS и Google Business Profile.

---

## Часть 2. Техническое задание (ТЗ) для Google Antigravity (`SPEC.md`)

> Сохраните этот раздел как `SPEC.md` в корне репозитория. Все бизнес-данные компании управляются через таблицу `site_settings` и админ-панель `/admin`, поэтому разработку можно начинать сразу на тестовых seed-данных.

### 1. Goal (Цель проекта)

Разработать масштабируемую двуязычную (`RU` / `KZ`) веб-платформу для компании по производству корпусной мебели на заказ в городе **Алматы (Казахстан)**. Система включает многостраничный SEO-сайт на Next.js, REST API на Go с базой PostgreSQL, серверный калькулятор стоимости в тенге (`₸`), интеграцию с Telegram/WhatsApp и защищённую админ-панель (мини-CRM, управление портфолио, ценами и настройками компании).

### 2. Scope & Inputs (Исходные данные и границы)

- **Локация:** Алматы и Алматинская область (Казахстан).
- **Языки интерфейса и контента:** Русский (`ru`, по умолчанию) и Казахский (`kk`) — обязательны с первого релиза, с полной поддержкой символов `Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І`.
- **Валюта:** Казахстанский тенге (`₸`, KZT).
- **Данные компании (отложенное заполнение):** название, слоган, адрес, телефон, WhatsApp, Instagram, ссылки 2GIS/Google Maps, график работы и юр. реквизиты **не хардкодятся** в коде — они хранятся в таблице `site_settings` в PostgreSQL (с seed-плейсхолдерами `[Название компании]`, `[+7 (7XX) XXX-XX-XX]` и т.д.) и редактируются в `/admin/settings`.

### 3. Структура монорепозитория

```text
/
├── AGENTS.md
├── SPEC.md
├── Makefile
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── cmd/api/main.go
│   ├── internal/
│   │   ├── config/
│   │   ├── database/
│   │   ├── model/
│   │   ├── repository/
│   │   ├── service/
│   │   ├── handler/
│   │   ├── middleware/
│   │   └── notifier/        # Telegram Bot API
│   ├── migrations/          # SQL-миграции up/down
│   ├── Dockerfile
│   └── go.mod
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── [locale]/    # Публичные страницы (/ru/..., /kk/...)
│   │   │   └── admin/       # Защищённая админ-панель
│   │   ├── messages/        # Словари UI: ru.json, kk.json
│   │   ├── components/
│   │   ├── lib/             # Типизированный API-клиент к Go-бэкенду
│   │   └── types/
│   ├── Dockerfile
│   └── package.json
└── deploy/
    └── Caddyfile            # Reverse proxy + авто-SSL
```

### 4. Схема базы данных (PostgreSQL, с поддержкой RU/KZ)

Для простоты, строгой типизации в Go и удобства SQL-запросов локализуемые поля хранятся в явных колонках `_ru` и `_kk`:

1. `users`: `id`, `email` (unique), `password_hash`, `role` (`admin` / `manager`), `created_at`.
2. `site_settings` (singleton-таблица настроек компании): `id`, `company_name`, `tagline_ru`, `tagline_kk`, `phone`, `whatsapp_phone`, `instagram_url`, `twogis_url`, `google_maps_url`, `address_ru`, `address_kk`, `working_hours_ru`, `working_hours_kk`, `legal_info_ru`, `legal_info_kk`, `updated_at`.
3. `categories`: `id`, `slug` (unique), `title_ru`, `title_kk`, `short_description_ru`, `short_description_kk`, `seo_title_ru`, `seo_title_kk`, `seo_description_ru`, `seo_description_kk`, `price_from_kzt`, `cover_url`, `sort_order`, `is_active`.
4. `projects` (портфолио): `id`, `category_id` (FK), `slug` (unique), `title_ru`, `title_kk`, `location_almaty_ru`, `location_almaty_kk`, `description_ru`, `description_kk`, `materials_summary_ru`, `materials_summary_kk`, `hardware_summary_ru`, `hardware_summary_kk`, `dimensions`, `production_days`, `price_kzt` (nullable), `is_featured`, `is_published`, `created_at`.
5. `project_images`: `id`, `project_id` (FK, cascade delete), `image_url`, `alt_ru`, `alt_kk`, `is_cover`, `sort_order`.
6. `calculator_rates`: `id`, `category_slug`, `base_rate_per_meter_kzt`, `facade_multipliers` (JSONB), `hardware_multipliers` (JSONB), `updated_at`.
7. `leads` (заявки / мини-CRM): `id`, `name`, `phone`, `locale` (`ru` / `kk`), `district_almaty`, `source` (`hero`, `calculator`, `portfolio`, `contacts`, `modal`), `project_id` (nullable FK), `calculator_payload` (JSONB), `estimated_min_kzt`, `estimated_max_kzt`, `comment`, `status` (`new`, `contacted`, `measured`, `contract`, `production`, `done`, `canceled`), `manager_notes`, `created_at`, `updated_at`.
8. `reviews`: `id`, `author_name`, `district_or_item_ru`, `district_or_item_kk`, `rating` (1–5), `text_ru`, `text_kk`, `source_url`, `is_published`, `created_at`.
9. `faq_items`: `id`, `question_ru`, `question_kk`, `answer_ru`, `answer_kk`, `sort_order`, `is_published`.

Включить команду `seed` с демонстрационными двуязычными данными (плейсхолдеры для контактов в `site_settings`, 6 категорий, 4–6 тестовых проектов, ставки калькулятора, FAQ и создание первого админа из `.env`).

### 5. Требования к Go Backend API

#### Публичные эндпоинты (`/api/v1/...`)
Все публичные GET-эндпоинты поддерживают query-параметр `?lang=ru|kk` (по умолчанию `ru`; если поле на `kk` временно пустое — безопасный fallback на `ru`):

- `GET /health` — проверка доступности API и подключения к PostgreSQL.
- `GET /api/v1/settings?lang=...` — контакты, адрес, ссылки 2GIS/WhatsApp/Instagram и реквизиты из `site_settings`.
- `GET /api/v1/categories?lang=...` и `GET /api/v1/categories/{slug}?lang=...` — категории и привязанные проекты.
- `GET /api/v1/projects?lang=...&category=...&featured=...&page=...&limit=...` и `GET /api/v1/projects/{slug}?lang=...` — портфолио с галереей.
- `GET /api/v1/calculator/config?lang=...` — категории, материалы и коэффициенты.
- `POST /api/v1/calculator/estimate` — серверный расчёт ориентировочной вилки (`min_kzt`, `max_kzt`).
- `POST /api/v1/leads` — создание заявки (валидация телефона `+7...`, поле `locale` `ru`/`kk`, honeypot-защита, IP rate limiter: 5 запросов / 10 мин), сохранение в PostgreSQL и асинхронное уведомление в Telegram Bot API с указанием языка клиента (в dev без токена — безопасный mock-лог).
- `GET /api/v1/reviews?lang=...` и `GET /api/v1/faq?lang=...` — отзывы и FAQ.

#### Защищённые эндпоинты админ-панели (`/api/v1/admin/...`)
Админские эндпоинты возвращают и принимают **оба языка (`_ru` и `_kk`)** одновременно:

- `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me` — JWT в `httpOnly`, `SameSite=Lax` cookie.
- `GET /api/v1/admin/settings`, `PUT /api/v1/admin/settings` — редактирование всех данных компании.
- `GET /api/v1/admin/leads`, `PATCH /api/v1/admin/leads/{id}` — список заявок, смена статуса и заметки менеджера.
- `POST / PUT / DELETE /api/v1/admin/projects` — управление портфолио (RU/KZ).
- `POST /api/v1/admin/upload` — загрузка изображений (JPEG/PNG/WebP, до 5 МБ) в S3/MinIO.
- `PUT /api/v1/admin/calculator/rates/{id}` — обновление ставок калькулятора в `₸`.

### 6. Требования к Frontend (Next.js) и UI/UX

- **Локализация и роутинг:**
  - Публичные URL с префиксом языка: `/ru/...` и `/kk/...` (редирект с `/` на `/ru` с учётом `Accept-Language` или сохранённой куки).
  - Переключатель `RU | KZ` в `Header` (и в мобильном меню), сохраняющий текущую страницу при смене языка.
  - Полный перевод всех кнопок, форм, ошибок валидации, шагов калькулятора и предзаполненного текста для WhatsApp в `/frontend/src/messages/ru.json` и `kk.json`.
- **Стиль и шрифты:** тёплый интерьерный минимализм (`#FAF8F5` фон, `#1C1917` текст, `#8C5A3C` акцент, `#25D366` только для WhatsApp), контраст WCAG AA (`>= 4.5:1`). Шрифты с гарантированной поддержкой казахских букв (`Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І`) — например, `Manrope` + `Noto Serif` или `Cormorant Garamond` (с `subsets: ['cyrillic', 'cyrillic-ext', 'latin']`).
- **Адаптивность:** Mobile-First (`375px`, `768px`, `1280px`, `1440px`), без горизонтального скролла.
- **Админ-панель (`/admin`):** 4 вкладки — **«Заявки»**, **«Портфолио»** (поля RU и KZ + загрузка фото), **«Калькулятор»** и **«Настройки компании»** (контакты, адреса, ссылки 2GIS/WhatsApp/Instagram).

### 7. Constraints (Ограничения для Antigravity)

- **Go:** строго параметризованные SQL-запросы через `pgx/v5` (без GORM), `context.Context` с таймаутами, явная обработка ошибок, graceful shutdown.
- **Frontend:** строгий TypeScript (без `any`), без MUI/AntD/Bootstrap, все запросы к API через `/frontend/src/lib/api.ts`, никаких жёстко вшитых русских строк в компонентах (все UI-тексты только из словарей `ru.json` / `kk.json`).
- **Секреты и данные:** никаких захардкоженных паролей, токенов или контактов компании — секреты в `.env`, данные компании в `site_settings`.

### 8. Verification (Критерии приёмки)

1. **Backend:** `go vet ./...` и `go test -race ./...` проходят без ошибок (unit-тесты калькулятора, валидации заявок, fallback локализации `kk -> ru`, JWT middleware).
2. **Frontend:** `npm run lint` и `npm run build` без ошибок TypeScript.
3. **Браузерная проверка (Desktop 1440px и Mobile 375px):**
   - переключение `RU | KZ` работает на главной, в каталоге, портфолио и калькуляторе; казахские символы (`Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І`) отображаются корректно без «выпадающих» шрифтов;
   - редактирование контактов в `/admin/settings` сразу обновляет шапку, футер и кнопки WhatsApp/2GIS на публичном сайте;
   - заявка из калькулятора на `/kk/calculator` сохраняется в `/admin` с пометкой `locale: kk`.

---

## Часть 3. Файл правил `AGENTS.md` для корня репозитория

```markdown
# AGENTS.md — Правила разработки (Next.js + Go + PostgreSQL, RU/KZ)

## Контекст проекта
- Монорепозиторий двуязычной (RU + KZ) платформы для производства корпусной мебели в Алматы (Казахстан).
- Спецификация и схема БД описаны в `SPEC.md`. Всегда сверяйся с ней перед началом задачи.
- Стек: `/backend` (Go 1.23+, chi, pgx/v5, PostgreSQL, S3/MinIO) и `/frontend` (Next.js App Router, TypeScript strict, Tailwind CSS, lucide-react).

## Правила для Go (`/backend`)
1. Слоистая архитектура: handler → service → repository. Никакого SQL в HTTP-хендлерах.
2. Только `pgx/v5` и параметризованные SQL-запросы. Не добавлять GORM.
3. Всегда прокидывать `context.Context` с таймаутами, логировать через `log/slog`, возвращать единый JSON-формат ошибок (`{"error": "..."}`).
4. Публичные GET-эндпоинты обязаны принимать `?lang=ru|kk` с безопасным fallback на `ru` при пустом переводе.
5. Писать unit-тесты (`*_test.go`) на калькулятор, валидацию, локализацию и auth middleware.

## Правила для Next.js (`/frontend`)
1. Строгий TypeScript без `any`. Все вызовы API только через `/frontend/src/lib/api.ts`.
2. Двуязычность обязательна: не хардкодить тексты интерфейса в JSX — использовать словари `ru.json` и `kk.json`. Контакты и бренд подгружать из `GET /api/v1/settings`.
3. Шрифты подключать с поддержкой казахской кириллицы (`cyrillic-ext`). Валюта — `₸` с разделителями разрядов (`450 000 ₸`).
4. Публичные страницы рендерить на сервере (SSR/ISR) под `/[locale]/...` для SEO. Дизайн — Mobile-First (`375px` и `1440px`).

## Обязательная верификация перед завершением задачи
- Для `/backend`: `go vet ./...` и `go test -race ./...`.
- Для `/frontend`: `npm run lint` и `npm run build`.
- Для UI и интеграций: проверить `/ru` и `/kk` во встроенном браузере Antigravity (1440px и 375px) без ошибок в консоли.
```

---

## Часть 4. Пошаговые промпты для Google Antigravity (7 спринтов)

Включите **Planning Mode** и выполняйте спринты последовательно.

### Спринт 1. Инфраструктура, Docker Compose, двуязычная БД и скелет Go API

> Прочитай `AGENTS.md` и `SPEC.md`. Создай базовую инфраструктуру монорепозитория:
> 1. `docker-compose.yml` (PostgreSQL 16, MinIO для S3, `backend`, `frontend`), `.env.example` и `Makefile`.
> 2. Скелет `/backend` на Go (Clean Architecture, `chi`, `pgx/v5`, `log/slog`, graceful shutdown, `GET /health` с проверкой БД).
> 3. SQL-миграции в `/backend/migrations/` для всех 9 таблиц из `SPEC.md` (включая `site_settings` и колонки `_ru` / `_kk`) и команду `seed` с тестовыми двуязычными данными, плейсхолдерами контактов и созданием админа из `.env`.
>
> Сначала покажи план файлов. После реализации проверь `go vet ./...`, `go build ./...` и запуск миграций.

### Спринт 2. Публичное двуязычное REST API на Go + калькулятор + Telegram-бот

> Опираясь на `SPEC.md` и `AGENTS.md`, реализуй в `/backend` публичные маршруты `/api/v1` с поддержкой `?lang=ru|kk` (и fallback на `ru`):
> 1. `GET /settings`, `GET /categories`, `GET /categories/{slug}`, `GET /projects` (фильтры + пагинация), `GET /projects/{slug}`, `GET /reviews`, `GET /faq`.
> 2. `GET /calculator/config` и `POST /calculator/estimate` (расчёт вилки в `₸`).
> 3. `POST /leads` — валидация телефона `+7`, сохранение `locale` (`ru`/`kk`), honeypot, IP rate limiter (5 req / 10 min), запись в PostgreSQL и отправка в Telegram Bot API с указанием языка клиента (mock-лог в dev, если токен пуст).
> 4. Unit-тесты для калькулятора, валидации, fallback локализации и rate limiter.
>
> Выполни `go vet ./...` и `go test -race ./...`.

### Спринт 3. Авторизация и Admin API на Go (RU/KZ + настройки компании + S3/MinIO)

> Опираясь на `SPEC.md`, добавь в `/backend`:
> 1. JWT-авторизацию (`/api/v1/auth/login`, `/logout`, `/me`) с `bcrypt`, `httpOnly` cookie и auth middleware.
> 2. Защищённые маршруты `/api/v1/admin`: `GET/PUT /settings` (настройки компании RU/KZ), `GET /leads` и `PATCH /leads/{id}`, CRUD проектов `/projects` (поля `_ru` и `_kk`), обновление ставок `PUT /calculator/rates/{id}`.
> 3. Загрузку изображений `POST /api/v1/admin/upload` в S3/MinIO (проверка JPEG/PNG/WebP, до 5 МБ).
> 4. Тесты на auth middleware и доступ к защищённым маршрутам.
>
> Проверь `go vet ./...` и `go test -race ./...`.

### Спринт 4. Фронтенд-каркас на Next.js (`[locale]` RU/KZ), дизайн-система и Главная

> Опираясь на `SPEC.md` и `AGENTS.md`, инициализируй `/frontend` (Next.js App Router, TypeScript strict, Tailwind CSS, `lucide-react`):
> 1. Роутинг `/[locale]/...` (`ru`, `kk`), middleware редиректа с `/`, словари `/src/messages/ru.json` и `kk.json` (грамотный литературный казахский перевод для мебельной тематики), типизированный клиент `/src/lib/api.ts`.
> 2. Шрифты с поддержкой казахской кириллицы (`Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І`), дизайн-систему из `SPEC.md`, `Header` с переключателем `RU | KZ` и мобильным меню, `Footer`, `WhatsAppFloat` и `LeadModal` (данные контактов подгружаются из `GET /api/v1/settings`).
> 3. Главную страницу `/[locale]` с данными с Go-бэкенда.
>
> Выполни `npm run lint`, `npm run build` и проверь `/ru` и `/kk` в браузере на 1440px и 375px.

### Спринт 5. Двуязычные SEO-страницы каталога, портфолио, контакты и калькулятор

> Опираясь на `SPEC.md`, реализуй остальные публичные страницы в `/frontend/src/app/[locale]/`:
> 1. `/[locale]/catalog` и `/[locale]/catalog/[slug]` (SSR + локализованные SEO-метатеги под Алматы).
> 2. `/[locale]/portfolio` (фильтры + пагинация) и `/[locale]/portfolio/[slug]` (галерея, характеристики, кнопка «Заказать похожий»).
> 3. `/[locale]/calculator` — 5-шаговый калькулятор, вызывающий `POST /api/v1/calculator/estimate`, отправляющий заявку в `POST /api/v1/leads` с текущим `locale` и формирующий ссылку WhatsApp на выбранном языке.
> 4. `/[locale]/about` и `/[locale]/contacts` (адрес, кнопки 2GIS / Google Maps из `settings` и форма замера).
>
> Проверь `npm run build` и протестируй прохождение калькулятора на `/ru/calculator` и `/kk/calculator` в браузере.

### Спринт 6. Защищённая админ-панель (`/admin`) с редактированием данных компании

> Опираясь на `SPEC.md`, реализуй админ-панель в `/frontend/src/app/admin/`:
> 1. Вход `/admin/login` и защиту маршрутов через `/api/v1/auth/me`.
> 2. Вкладку **«Заявки»** (мини-CRM со статусами, отображением языка клиента `RU`/`KZ`, параметрами калькулятора и заметками).
> 3. Вкладку **«Портфолио»** (форма с полями RU и KZ + загрузка фото через `/api/v1/admin/upload`).
> 4. Вкладку **«Калькулятор»** (редактирование ставок в `₸`) и вкладку **«Настройки компании»** (редактирование контактов, адресов RU/KZ, ссылок 2GIS/WhatsApp/Instagram из `site_settings`).
>
> Выполни `npm run build` и проверь сквозной сценарий в браузере: изменение контактов в `/admin/settings` → обновление на `/ru` и `/kk`; заявка с `/kk/calculator` → отображение в `/admin`.

### Спринт 7. Двуязычное SEO (Алматы, `hreflang`), продакшн-сборка и аудит

> Заверши подготовку проекта к продакшн-деплою согласно `SPEC.md`:
> 1. Добавь `robots.ts`, `sitemap.ts` (динамические URL для `/ru/...` и `/kk/...`), теги `alternates.languages` (`ru-KZ`, `kk-KZ`), Open Graph-метаданные и JSON-LD `LocalBusiness` / `FurnitureStore` для Алматы.
> 2. Настрой продакшн `Dockerfile` для `/backend` (multi-stage) и `/frontend` (standalone), а также `/deploy/Caddyfile` для reverse proxy и авто-SSL.
> 3. Прогони `go test -race ./...`, `npm run lint`, `npm run build`, проверь `/ru` и `/kk` в браузере на `1440px` и `375px` и напиши краткий `README.md` по запуску на VPS.