#!/usr/bin/env bash
set -euo pipefail

# One-command production deploy script for VPS (Docker Compose + Caddy SSL).
# Usage: ./deploy/deploy.sh

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

if ! command -v docker >/dev/null 2>&1; then
  echo "ERROR: Docker is not installed. Run: sudo bash deploy/vps-init.sh"
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "ERROR: Docker Compose plugin is not available."
  exit 1
fi

if [[ ! -f .env ]]; then
  echo "==> .env file not found. Let's generate a secure production .env!"
  read -r -p "Введите ваш домен (например, mebel-almaty.kz) или оставьте пустым для запуска по IP: " INPUT_DOMAIN
  read -r -p "Email администратора [/admin] (по умолчанию admin@mebel-almaty.kz): " INPUT_EMAIL
  INPUT_EMAIL="${INPUT_EMAIL:-admin@mebel-almaty.kz}"

  PG_PASS="$(openssl rand -hex 20)"
  JWT_SEC="$(openssl rand -hex 32)"
  S3_SEC="$(openssl rand -hex 20)"
  ADM_PASS="$(openssl rand -base64 16 | tr -dc 'A-Za-z0-9' | head -c 16)"

  if [[ -n "${INPUT_DOMAIN}" ]]; then
    DOMAIN_VAL="${INPUT_DOMAIN}"
    SITE_URL="https://${INPUT_DOMAIN}"
    CORS_VAL="https://${INPUT_DOMAIN}"
    S3_PUB="https://${INPUT_DOMAIN}/storage"
    COOKIE_SEC="true"
  else
    read -r -p "Введите публичный IP сервера (например, 185.x.x.x): " INPUT_IP
    INPUT_IP="${INPUT_IP:-localhost}"
    DOMAIN_VAL=":80"
    SITE_URL="http://${INPUT_IP}"
    CORS_VAL="http://${INPUT_IP}"
    S3_PUB="http://${INPUT_IP}/storage"
    COOKIE_SEC="false"
  fi

  cat > .env <<EOF
DOMAIN=${DOMAIN_VAL}
NEXT_PUBLIC_SITE_URL=${SITE_URL}
CORS_ALLOWED_ORIGINS=${CORS_VAL}
COOKIE_SECURE=${COOKIE_SEC}

POSTGRES_USER=stroymeb
POSTGRES_PASSWORD=${PG_PASS}
POSTGRES_DB=stroymeb

JWT_SECRET=${JWT_SEC}
ADMIN_EMAIL=${INPUT_EMAIL}
ADMIN_PASSWORD=${ADM_PASS}

S3_ACCESS_KEY=stroymeb_s3
S3_SECRET_KEY=${S3_SEC}
S3_BUCKET=stroymeb-uploads
S3_PUBLIC_URL=${S3_PUB}

TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
EOF
  chmod 600 .env

  echo ""
  echo "============================================================"
  echo "  Сгенерирован файл .env с надёжными случайными паролями!"
  echo "  URL сайта:      ${SITE_URL}"
  echo "  Админ-панель:   ${SITE_URL}/admin"
  echo "  Email админа:   ${INPUT_EMAIL}"
  echo "  Пароль админа:  ${ADM_PASS}"
  echo "  (Сохраните этот пароль в надёжном месте!)"
  echo "============================================================"
  echo ""
fi

echo "==> 1. Building and starting production containers..."
docker compose -f docker-compose.prod.yml up -d --build --remove-orphans

echo "==> 2. Waiting for backend container to become healthy..."
for _ in $(seq 1 30); do
  if docker compose -f docker-compose.prod.yml exec -T backend wget -qO- http://127.0.0.1:8080/health >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

echo "==> 3. Running SQL migrations..."
docker compose -f docker-compose.prod.yml exec -T backend /app/migrate up

echo "==> 4. Running idempotent seed (admin, default categories, rates, placeholders)..."
docker compose -f docker-compose.prod.yml exec -T backend /app/seed

echo "==> 5. Installing daily PostgreSQL backup cron job (03:00)..."
CRON_CMD="0 3 * * * ${ROOT_DIR}/deploy/backup.sh >> /var/log/stroymeb-backup.log 2>&1"
if command -v crontab >/dev/null 2>&1; then
  (crontab -l 2>/dev/null | grep -Fv "${ROOT_DIR}/deploy/backup.sh" || true; echo "${CRON_CMD}") | crontab -
fi

echo "==> 6. Verifying services..."
docker compose -f docker-compose.prod.yml ps

echo ""
echo "Деплой успешно завершён!"
echo "Проверьте логи при необходимости: docker compose -f docker-compose.prod.yml logs -f"
