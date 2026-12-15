# Despliegue de BusTicket en una máquina virtual de Azure

Esta guía deja la API pública en `https://<su-nombre>.<region>.cloudapp.azure.com/api` con HTTPS, SQL Server, Redis y Keycloak corriendo en una sola VM Linux. Tiempo estimado: 30 a 45 minutos.

## Arquitectura

```
Internet ──443/80──► Caddy (HTTPS, Let's Encrypt)
                       ├─ /api/*     ─► NestJS (busticket-api, PORT=3000)
                       └─ /realms/*  ─► Keycloak (token y claves JWKS)
            red interna Docker: SQL Server 2022 · Redis 7 · migrar (scripts de busticket-db)
```

Solo los puertos 22 (SSH), 80 y 443 quedan abiertos. SQL Server, Redis y la consola de administración de Keycloak no se publican.

## 0. Requisitos

- Una suscripción de Azure. Con el correo institucional puede activar **Azure for Students** (crédito gratuito, sin tarjeta) en https://azure.microsoft.com/free/students
- Los repositorios `busticket-api` y `busticket-db` públicos en GitHub, con los cambios en `main`.
- Tamaño recomendado: **Standard_B2ms** (2 vCPU, 8 GB). SQL Server necesita al menos 2 GB de RAM. Si su suscripción no permite ese tamaño en la región, pruebe otra región (`eastus2`, `westus2`, `brazilsouth`) o el tamaño `Standard_D2s_v5`.
- Costo: la VM consume crédito mientras está encendida. **Deténgala (Detener / Deallocate) al terminar cada práctica** y elimínela después de la exposición (paso 7).

## 1. Crear la VM (opción A: Azure Cloud Shell, recomendada)

1. Entre a https://portal.azure.com y abra **Cloud Shell** (icono `>_` en la barra superior). Elija **Bash**.
2. Descargue y ejecute el script (cambie `busticket-grupo5` por una etiqueta única en minúsculas):

```bash
curl -fsSLO https://raw.githubusercontent.com/<USUARIO_GITHUB>/busticket-api/main/infra/azure/crear-vm.sh
DNS=busticket-grupo5 bash crear-vm.sh
```

Al final muestra el nombre público, por ejemplo `busticket-grupo5.eastus.cloudapp.azure.com`. Anótelo.

## 1. Crear la VM (opción B: desde el portal)

1. **Máquinas virtuales → Crear → Máquina virtual de Azure**.
2. Pestaña *Aspectos básicos*:
   - Grupo de recursos: nuevo, `rg-busticket`.
   - Nombre: `vm-busticket`. Región: `East US` (o la que permita su suscripción).
   - Imagen: **Ubuntu Server 24.04 LTS – x64 Gen2**.
   - Tamaño: **Standard_B2ms**.
   - Autenticación: **Clave pública SSH**, usuario `azureuser`, generar nuevo par de claves (descargue el `.pem`).
   - Puertos de entrada públicos: **SSH (22), HTTP (80), HTTPS (443)**.
3. Pestaña *Discos*: disco del SO de 64 GB, SSD estándar.
4. **Revisar y crear → Crear**. Descargue la clave privada cuando se la ofrezca.
5. Al terminar, abra la VM → **Información general → Nombre DNS → Configurar**. Escriba la etiqueta (por ejemplo `busticket-grupo5`) y **Guardar**. El nombre completo será `busticket-grupo5.<region>.cloudapp.azure.com`.

> El nombre DNS es obligatorio: Caddy lo usa para obtener el certificado HTTPS gratuito de Let's Encrypt, y Keycloak lo usa como emisor (`iss`) de los tokens.

## 2. Conectarse por SSH

Desde Cloud Shell (opción A) la clave ya está creada:

```bash
ssh azureuser@busticket-grupo5.eastus.cloudapp.azure.com
```

Desde Windows PowerShell con la clave descargada (opción B):

```powershell
ssh -i $HOME\Downloads\vm-busticket_key.pem azureuser@busticket-grupo5.eastus.cloudapp.azure.com
```

## 3. Instalar y levantar BusTicket (dentro de la VM)

```bash
curl -fsSLO https://raw.githubusercontent.com/<USUARIO_GITHUB>/busticket-api/main/infra/azure/instalar-en-vm.sh
bash instalar-en-vm.sh <USUARIO_GITHUB> busticket-grupo5.eastus.cloudapp.azure.com
```

El script:
1. Crea 4 GB de memoria de intercambio.
2. Instala Docker Engine y Docker Compose.
3. Clona `busticket-api` y `busticket-db` en `~/busticket`.
4. Genera `.env` con contraseñas aleatorias y `PUBLIC_HOST`.
5. Ejecuta `docker compose -f compose.yaml -f compose.azure.yaml up -d --build` (SQL Server, migraciones, Redis, Keycloak, API y Caddy).
6. Espera a que `https://<nombre>/api/salud` responda y muestra el `DEMO_CLIENT_SECRET` para las pruebas.

La primera ejecución tarda de 5 a 10 minutos (descarga de imágenes y compilación).

## 4. Verificar

En el navegador o en PowerShell:

```powershell
Invoke-RestMethod https://busticket-grupo5.eastus.cloudapp.azure.com/api/salud
Invoke-RestMethod https://busticket-grupo5.eastus.cloudapp.azure.com/api/viajes
```

Respuesta esperada de salud: `estado: disponible, sql: ok, redis: ok`.

Comandos útiles dentro de la VM:

```bash
cd ~/busticket/busticket-api
sudo docker compose -f compose.yaml -f compose.azure.yaml ps -a
sudo docker compose -f compose.yaml -f compose.azure.yaml logs --tail 80 api proxy identidad migrar
```

## 5. Demostración con request.http

1. En `request.http`, comente las dos líneas *Local* y descomente las dos líneas *Azure* con su nombre DNS.
2. Cargue el secreto que mostró el script (o `grep DEMO_CLIENT_SECRET ~/busticket/busticket-api/.env` en la VM):
   ```powershell
   $env:DEMO_CLIENT_SECRET = "<valor>"
   code .
   ```
3. Ejecute las solicitudes 1 a 16 en orden: salud, catálogo, token de Keycloak, pasajero, reserva, pago, comprobante, cancelación y las pruebas de validación (415, 400, 401).

Prueba integrada contra Azure desde su PC:

```powershell
$env:API_URL = "https://busticket-grupo5.eastus.cloudapp.azure.com/api"
$env:OIDC_TOKEN_URL = "https://busticket-grupo5.eastus.cloudapp.azure.com/realms/busticket/protocol/openid-connect/token"
$env:DEMO_CLIENT_SECRET = "<valor>"
npm run build; node --test tests/integration.test.cjs
```

## 6. Despliegue continuo (CI/CD) desde GitHub Actions

El flujo `.github/workflows/entrega.yml` compila, prueba, publica la imagen en GHCR y, si está activado, entra por SSH a la VM y ejecuta `infra/azure/actualizar.sh` (git pull + `docker compose up -d --build` + verificación de salud).

1. En la VM, cree una clave solo para GitHub Actions:
   ```bash
   ssh-keygen -t ed25519 -N "" -f ~/.ssh/github_actions
   cat ~/.ssh/github_actions.pub >> ~/.ssh/authorized_keys
   cat ~/.ssh/github_actions        # copie la clave privada completa
   ```
2. En GitHub: **Settings → Environments → New environment** `azure`. Agregue los secretos:
   - `AZURE_VM_HOST`: `busticket-grupo5.eastus.cloudapp.azure.com`
   - `AZURE_VM_USER`: `azureuser`
   - `AZURE_VM_SSH_KEY`: la clave privada copiada.
3. **Settings → Secrets and variables → Actions → Variables**: cree `DESPLIEGUE_ACTIVO` con valor `si`.
4. Cada merge a `main` actualizará la VM. Revise la pestaña **Actions** para la evidencia del despliegue.

## 7. Apagar y eliminar

- Pausar (no cobra cómputo): portal → VM → **Detener**. o `az vm deallocate -g rg-busticket -n vm-busticket`.
- Reanudar: **Iniciar** o `az vm start -g rg-busticket -n vm-busticket`. Los contenedores se reinician solos (`restart: unless-stopped`).
- Eliminar todo tras la evaluación: `az group delete -n rg-busticket --yes`.

## Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| `SkuNotAvailable` o cuota al crear la VM | Cambie la región (`REGION=eastus2`) o el tamaño (`TAMANO=Standard_D2s_v5`). |
| El navegador no abre `https://...` | Revise que los puertos 80 y 443 estén abiertos en *Redes* de la VM y que el nombre DNS esté configurado. Vea `logs proxy`. |
| `sql` reiniciándose | Falta memoria: use B2ms o mayor y confirme la memoria de intercambio con `free -h`. |
| 401 *Token inválido* | El token se pidió a `localhost` y no a la URL de Azure. Use el `@oidc` de Azure en request.http. |
| `migrar` termina con error | `logs migrar`. Confirme que `busticket-db` está junto a `busticket-api` en `~/busticket`. |
