# BusTicket � Sistema de taquilla
API acad�mica para consultar rutas, seleccionar asientos, registrar pasajeros, reservar, vender y consultar comprobantes internos. Cada taquilla autenticada administra sus propios pasajeros y reservas. Los pagos registran una operaci�n de demostraci�n; el proyecto no procesa dinero ni emite comprobantes tributarios.

## Inicio en Windows con Docker Desktop
Requisitos: Docker Desktop en modo contenedores Linux (x86-64), Docker Compose v2 y Node.js 22 o posterior. Reserve memoria suficiente para SQL Server y Keycloak (se recomiendan 6 GB para Docker). Extraiga ambas carpetas juntas. Desde PowerShell, dentro de `busticket-api`:

```powershell
node scripts/setup.cjs
docker compose up -d --build
docker compose ps -a
Invoke-RestMethod http://localhost:3000/api/salud
Invoke-RestMethod http://localhost:3000/api/viajes
```

El primer inicio descarga las im�genes y requiere internet. La salida correcta de salud contiene estado disponible, sql ok y redis ok. El servicio migrar termina con c�digo 0. Si algo falla, consulte `docker compose logs migrar api identidad`. Para pausar el proyecto use `docker compose down`; los datos quedan en vol�menes. Las credenciales generadas est�n solo en su archivo .env. Conserve ese archivo para volver a utilizar los mismos vol�menes. Los puertos p�blicos locales son 3000 y 8090. El contenedor SQL y Redis se comunican dentro de la red de Compose.

## Demostrar la venta
Abra request.http con la extensi�n REST Client de VS Code. Cargue DEMO_CLIENT_SECRET seg�n las instrucciones del archivo. Ejecute estado, rutas, viajes y asientos. Pida un token a Keycloak, registre un pasajero ficticio y cree una reserva. Conserve la respuesta de esa reserva. Registre su pago y consulte el comprobante. Para repetir use otro asiento libre. Para comparar horarios, utilice dos viajes del mismo bus. La fecha del filtro se interpreta en Per� y SalidaUTC indica la hora UTC.

## Pruebas autom�ticas
Desde esta carpeta con los servicios disponibles:

```powershell
npm install --no-package-lock
npm run build
npm test
node --env-file=.env --test tests/integration.test.cjs
```

La prueba integrada obtiene un token real de Keycloak y crea datos de prueba. Espera HTTP 201 y 409 al competir dos solicitudes, valida el reintento, la segunda salida, la cancelaci�n y un comprobante �nico al repetir un pago. Necesita dos viajes futuros y un asiento libre en ambos. Para renovar horarios en una base demo ya usada, agregue salidas futuras al cat�logo mediante SQL. Los datos iniciales se cargan una sola vez.

## Estructura (NestJS)
```
src/
  main.ts                      arranque: prefijo /api, ValidationPipe global, filtro de errores, PORT
  app.module.ts                módulo raíz; registra los middleware de logging y validación JSON
  config/env.ts                lectura de variables de entorno
  infra/infra.module.ts        providers con fábrica (useFactory) para SQL Server y Redis (DI global)
  common/middleware/           LoggingMiddleware (método, ruta, estado, duración) y JsonMiddleware (415)
  common/filters/              traducción de errores SQL a HTTP 404/409
  auth/                        OperadorGuard (JWT de Keycloak: firma, emisor, audiencia, rol) y decorador @Operador
  salud/                       módulo de salud (SQL + Redis)
  catalogo/                    controller · service (caché Redis 60 s) · repository · dto
  taquilla/                    controller · PasajerosService · VentasService · repository · dto
  comprobante/                 ComprobanteFactory (Factory Pattern)
  domain/fechas.ts             fecha peruana a intervalo UTC
```
Patrones: Repository (`*.repository.ts`), Service Layer (`*.service.ts`), Dependency Injection (constructores y tokens `DB`/`CACHE`), Factory (`ComprobanteFactory` y providers `useFactory`) y DTOs con class-validator (`dto/`). El cliente confidencial de demostración representa una taquilla, con el flujo de credenciales de cliente. No introduzca credenciales de una persona.

## Despliegue en Azure
La guía paso a paso está en `docs/DESPLIEGUE-AZURE.md`. Resumen: cree una VM Ubuntu 24.04 con `infra/azure/crear-vm.sh` (Cloud Shell), ejecute `infra/azure/instalar-en-vm.sh` dentro de la VM y abra `https://<nombre>.<region>.cloudapp.azure.com/api/salud`. `compose.azure.yaml` añade Caddy (HTTPS automático) delante de la API y de Keycloak.

## Integración y despliegue continuo
El flujo verifica compilación, pruebas unitarias e integración en cada pull request y en main. Obtiene el repo público busticket-db del mismo propietario. Tras superar las pruebas en main publica una imagen versionada en GHCR y, con los secretos del entorno `azure` (`AZURE_VM_HOST`, `AZURE_VM_USER`, `AZURE_VM_SSH_KEY`), actualiza la VM por SSH con `infra/azure/actualizar.sh`.

## Panel de taquilla, login con Keycloak y Swagger

- `GET /api/demo`: panel de taquilla. El botón **Iniciar sesión con Keycloak** abre la pantalla de login de Keycloak (usuarios `taquilla1` y `taquilla2`, contraseña `TAQUILLA_PASSWORD` del `.env`). Después muestra el estado del sistema y recorre la venta: viajes, mapa de asientos, pasajero, reserva, reintento idempotente, pago y comprobante, además de las validaciones 401, 400, 415 y 409.
- Patrón Backend-for-Frontend (`src/auth`): la API hace el flujo Authorization Code + PKCE con el secreto del cliente `busticket-web`, que solo existe en el servidor. Los tokens se guardan en Redis (`sesion:<id>`) y el navegador solo recibe la cookie HttpOnly `bt_sesion`. El access token (5 min) se renueva con el refresh_token cuando le quedan menos de 60 s; el cierre de sesión revoca la sesión en Keycloak.
  - `GET /api/auth/login` → pantalla de Keycloak · `GET /api/auth/callback` → crea la sesión · `GET /api/auth/sesion` → usuario y vencimiento · `POST /api/auth/renovar` → renovación inmediata · `POST /api/auth/logout` → cierre de sesión.
- `GET /api/docs`: documentación OpenAPI (Swagger UI); el botón *Authorize* acepta un JWT de Keycloak.
- `request.http` sigue usando el cliente de servicio `taquilla-demo` (client_credentials) para probar la API sin navegador.
