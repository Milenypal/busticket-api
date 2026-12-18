const fs = require('node:fs');
const {randomBytes} = require('node:crypto');
const secret = () => randomBytes(24).toString('hex') + 'Aa9!';
const content = [
  'PORT=3000', 'SQL_HOST=localhost', 'SQL_PORT=1433', 'SQL_DATABASE=BusTicket',
  'SQL_USER=busticket_app', 'SQL_PASSWORD=' + secret(), 'SQL_TRUST_CERT=true',
  'MSSQL_SA_PASSWORD=' + secret(), 'REDIS_URL=redis://localhost:6379',
  'OIDC_ISSUER=http://localhost:8090/realms/busticket', 'OIDC_AUDIENCE=busticket-api',
  'DEMO_CLIENT_SECRET=' + secret(), 'WEB_CLIENT_SECRET=' + secret(),
  'TAQUILLA_PASSWORD=Taquilla-' + randomBytes(4).toString('hex'), 'KC_BOOTSTRAP_ADMIN_USERNAME=admin',
  'KC_BOOTSTRAP_ADMIN_PASSWORD=' + secret()
].join('\n') + '\n';
if (!fs.existsSync('.env')) { fs.writeFileSync('.env', content, {flag:'wx',mode:0o600}); console.log('Entorno local creado.'); }
else {
  // Conserva el .env existente y solo agrega las variables nuevas que falten.
  const actual = fs.readFileSync('.env', 'utf8');
  const faltan = content.split('\n').filter(l => l && !new RegExp('^' + l.split('=')[0] + '=', 'm').test(actual));
  if (faltan.length) fs.appendFileSync('.env', (actual.endsWith('\n') ? '' : '\n') + faltan.join('\n') + '\n');
  console.log(faltan.length ? 'Se agregaron al .env: ' + faltan.map(l => l.split('=')[0]).join(', ') : 'Se conserva el archivo .env existente.');
}
