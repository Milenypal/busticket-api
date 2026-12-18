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
# Alinea la contraseña de taquilla1 y taquilla2 en Keycloak con TAQUILLA_PASSWORD del .env.
# (Keycloak no vuelve a importar un realm que ya existe, así que se fija con kcadm.)
sincronizar() {
  sudo docker compose -f compose.yaml -f compose.azure.yaml exec -T identidad bash -c '
    K=/opt/keycloak/bin/kcadm.sh
    $K config credentials --server http://localhost:8080 --realm master \
      --user "$KC_BOOTSTRAP_ADMIN_USERNAME" --password "$KC_BOOTSTRAP_ADMIN_PASSWORD" >/dev/null &&
    for u in taquilla1 taquilla2; do $K set-password -r busticket --username "$u" --new-password "$TAQUILLA_PASSWORD"; done'
}
for _ in $(seq 1 30); do sincronizar 2>/dev/null && { echo "Contraseñas de taquilleros sincronizadas."; break; }; sleep 5; done
HOST="$(grep '^PUBLIC_HOST=' .env | cut -d= -f2-)"
for _ in $(seq 1 60); do
  if curl -fsS "https://$HOST/api/salud" >/dev/null; then echo "Despliegue verificado en https://$HOST/api/salud"; exit 0; fi
  sleep 5
done
echo "La API no respondió después del despliegue." >&2
exit 1
