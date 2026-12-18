#!/usr/bin/env bash
# Instala Docker, descarga los dos repositorios y levanta BusTicket con HTTPS.
# Ejecútelo DENTRO de la máquina virtual (Ubuntu 24.04):
#   bash instalar-en-vm.sh <usuario-o-organizacion-github> <nombre-dns-completo>
# Ejemplo:
#   bash instalar-en-vm.sh Milenypal busticket-mileny.chilecentral.cloudapp.azure.com
set -euo pipefail
OWNER="${1:?Indique el usuario u organización de GitHub dueño de los repositorios}"
PUBLIC_HOST="${2:?Indique el nombre DNS de la VM, por ejemplo busticket-grupo5.eastus.cloudapp.azure.com}"
BASE="$HOME/busticket"

echo "== 1/5 Memoria de intercambio (4 GB) para SQL Server"
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 4G /swapfile && sudo chmod 600 /swapfile
  sudo mkswap /swapfile >/dev/null && sudo swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

echo "== 2/5 Docker Engine y Docker Compose"
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

echo "== 3/5 Repositorios"
mkdir -p "$BASE" && cd "$BASE"
for repo in busticket-api busticket-db; do
  if [ -d "$repo/.git" ]; then git -C "$repo" pull --ff-only
  else git clone "https://github.com/$OWNER/$repo.git"; fi
done
cd "$BASE/busticket-api"

echo "== 4/5 Variables de entorno (.env con claves aleatorias)"
if [ ! -f .env ]; then
  clave() { echo "$(openssl rand -hex 24)Aa9!"; }
  umask 077
  cat > .env <<ENV
PORT=3000
SQL_HOST=localhost
SQL_PORT=1433
SQL_DATABASE=BusTicket
SQL_USER=busticket_app
SQL_PASSWORD=$(clave)
SQL_TRUST_CERT=true
MSSQL_SA_PASSWORD=$(clave)
REDIS_URL=redis://localhost:6379
OIDC_ISSUER=https://$PUBLIC_HOST/realms/busticket
OIDC_AUDIENCE=busticket-api
DEMO_CLIENT_SECRET=$(clave)
KC_BOOTSTRAP_ADMIN_USERNAME=admin
KC_BOOTSTRAP_ADMIN_PASSWORD=$(clave)
ENV
fi
# Variables agregadas en versiones posteriores (login de taquilleros con Keycloak).
agregar() { grep -q "^$1=" .env || echo "$1=$2" >> .env; }
agregar WEB_CLIENT_SECRET "$(openssl rand -hex 24)Aa9!"
agregar TAQUILLA_PASSWORD "Taquilla-$(openssl rand -hex 4)"
if grep -q '^PUBLIC_HOST=' .env; then sed -i "s|^PUBLIC_HOST=.*|PUBLIC_HOST=$PUBLIC_HOST|" .env
else echo "PUBLIC_HOST=$PUBLIC_HOST" >> .env; fi

echo "== 5/5 Contenedores (la primera vez tarda varios minutos)"
sudo docker compose -f compose.yaml -f compose.azure.yaml up -d --build

echo "Esperando a https://$PUBLIC_HOST/api/salud ..."
for _ in $(seq 1 120); do
  if curl -fsS "https://$PUBLIC_HOST/api/salud"; then
    echo; echo "BusTicket está disponible en https://$PUBLIC_HOST/api"
    echo "Panel: https://$PUBLIC_HOST/api/demo  (usuarios taquilla1 y taquilla2)"
    echo "Contraseña de los taquilleros:"; grep '^TAQUILLA_PASSWORD=' .env | cut -d= -f2-
    echo "Secreto de la taquilla demo (para request.http):"
    grep '^DEMO_CLIENT_SECRET=' .env | cut -d= -f2-
    exit 0
  fi
  sleep 5
done
echo "La API aún no responde. Revise: sudo docker compose -f compose.yaml -f compose.azure.yaml logs --tail 80"
exit 1
