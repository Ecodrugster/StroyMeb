#!/usr/bin/env bash
set -euo pipefail

# Initial bootstrap script for a fresh Ubuntu 22.04 / 24.04 VPS.
# Usage: sudo bash deploy/vps-init.sh

if [[ "${EUID}" -ne 0 ]]; then
  echo "Please run as root (e.g. sudo bash deploy/vps-init.sh)"
  exit 1
fi

echo "==> 1. Updating system packages..."
apt-get update -y
apt-get install -y ca-certificates curl gnupg ufw git openssl

echo "==> 2. Installing Docker Engine & Docker Compose plugin..."
if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  chmod a+r /etc/apt/keyrings/docker.gpg
  # shellcheck disable=SC1091
  source /etc/os-release
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  systemctl enable --now docker
else
  echo "Docker is already installed: $(docker --version)"
fi

echo "==> 3. Configuring UFW firewall (allow 22, 80, 443)..."
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

echo "==> 4. Ensuring 2 GB swap file for low-RAM VPS..."
if ! swapon --show | grep -q '/swapfile'; then
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  if ! grep -q '/swapfile' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
  fi
fi

echo "==> 5. Creating backup directory /var/backups/stroymeb..."
mkdir -p /var/backups/stroymeb
chmod 700 /var/backups/stroymeb

echo "==> VPS bootstrap complete! Next step:"
echo "    Clone/upload the repository to /opt/stroymeb and run: ./deploy/deploy.sh"
