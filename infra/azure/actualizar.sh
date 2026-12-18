#!/usr/bin/env bash
# Despliegue continuo: lo ejecuta GitHub Actions por SSH después de cada push a main.
set -euo pipefail
BASE="$HOME/busticket"
git -C "$BASE/busticket-db" pull --ff-only
git -C "$BASE/busticket-api" pull --ff-only
cd "$BASE/busticket-api"
# Variables agregadas en versiones posteriores (login de taquilleros con Keycloak).
agregar() { grep -q "^$1=" .env || echo "$1=$2" >> .env; }
agregar WEB_CLIENT_SECRET "$(openssl rand -hex 24)Aa9!"
agregar TAQUILLA_PASSWORD "Taquilla-$(openssl rand -hex 4)"
sudo docker compose -f compose.yaml -f compose.azure.yaml up -d --build --remove-orphans
sudo docker image prune -f >/dev/null
HOST="$(grep '^PUBLIC_HOST=' .env | cut -d= -f2-)"
for _ in $(seq 1 60); do
  if curl -fsS "https://$HOST/api/salud" >/dev/null; then echo "Despliegue verificado en https://$HOST/api/salud"; exit 0; fi
  sleep 5
done
echo "La API no respondió después del despliegue." >&2
exit 1
