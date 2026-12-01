# Двуязычная платформа мебельного производства в Алматы (RU / KZ)

Полноценный продакшн-монорепозиторий на стеке **Go 1.23+ (chi, pgx/v5) + PostgreSQL 16 + S3/MinIO + Next.js 15 App Router (TypeScript strict, Tailwind CSS)** с полной поддержкой русского (`/ru/...`) и казахского (`/kk/...`) языков, серверным калькулятором в тенге (`₸`), мини-CRM для заявок, уведомлениями в Telegram и защищённой админ-панелью (`/admin`).

> Все данные компании (название, слоган, контакты, адрес в Алматы, ссылки 2GIS/Google Maps/WhatsApp/Instagram, реквизиты, ставки калькулятора и портфолио) редактируются в `/admin` без правок в коде.

## Структура проекта

- `/backend` — REST API на Go (Clean Architecture: `handler → service → repository`), SQL-миграции, сидер, S3/MinIO-загрузчик, Telegram-уведомления.
- `/frontend` — Next.js App Router, маршрутизация `/[locale]/...` (`ru`, `kk`), словари `ru.json`/`kk.json`, защищённая админ-панель `/admin`.
- `/deploy/Caddyfile` — reverse proxy и автоматический HTTPS (Let's Encrypt) для домена `.kz`.
- `docker-compose.yml` — полный стек (`postgres`, `minio`, `backend`, `frontend`, `caddy`).

---

## Быстрый старт через Docker Compose

1. Скопируйте `.env.example` в `.env` и заполните секреты (`JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`):
   ```bash
   cp .env.example .env
   ```
2. Поднимите все контейнеры:
   ```bash
   docker compose up -d --build
   ```
3. Примените SQL-миграции и загрузите тестовые двуязычные данные (`seed`):
   ```bash
   docker compose exec backend /app/migrate up
   docker compose exec backend /app/seed
   ```
4. Откройте в браузере:
   - Русская версия: `http://localhost:3000/ru`
   - Казахская версия: `http://localhost:3000/kk`
   - Админ-панель: `http://localhost:3000/admin` (логин/пароль из `.env`)

---

## Локальный запуск без Docker (предпросмотр в памяти)

Если на машине нет Docker/PostgreSQL, бэкенд поддерживает встроенный сидированный режим `DB_DRIVER=memory` и локальное сохранение загруженных фото в `./uploads`:

```bash
# Терминал 1: Go API (порт 8080)
cd backend
DB_DRIVER=memory go run ./cmd/api

# Терминал 2: Next.js Frontend (порт 3000)
cd frontend
npm install
npm run dev
```

---

## Деплой на VPS (Казахстан / домен `.kz`)

1. Подготовьте VPS (рекомендуется от 2 vCPU / 4 GB RAM, Ubuntu 24.04) с установленными Docker и Docker Compose.
2. Направьте A-запись вашего домена (например, `mebel-almaty.kz`) на IP сервера.
3. Задайте в `.env`:
   ```env
   APP_ENV=production
   DOMAIN=mebel-almaty.kz
   COOKIE_SECURE=true
   CORS_ALLOWED_ORIGINS=https://mebel-almaty.kz
   NEXT_PUBLIC_SITE_URL=https://mebel-almaty.kz
   NEXT_PUBLIC_API_URL=https://mebel-almaty.kz
   S3_PUBLIC_URL=https://mebel-almaty.kz
   ```
4. Запустите стек и выполните миграции + seed:
   ```bash
   docker compose up -d --build
   docker compose exec backend /app/migrate up
   docker compose exec backend /app/seed
   ```
   Caddy автоматически выпустит SSL-сертификат для вашего домена и настроит проксирование `/api/*`, `/health`, `/uploads/*` → `backend:8080`, остальные маршруты → `frontend:3000`.
5. Настройте ежедневный бэкап PostgreSQL через `cron`:
   ```bash
   0 3 * * * docker compose -f /opt/stroymeb/docker-compose.yml exec -T postgres pg_dump -U stroymeb stroymeb | gzip > /backups/stroymeb_$(date +\%F).sql.gz
   ```
6. Зайдите в `https://mebel-almaty.kz/admin/settings` и замените тестовые плейсхолдеры контактов на реальные данные вашей компании.

---

## Проверки качества

```bash
make backend-vet
make backend-test
make frontend-lint
make frontend-build
```
