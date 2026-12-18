const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID,randomBytes}=require('node:crypto');
// Local por defecto; para probar la VM de Azure defina API_URL y OIDC_TOKEN_URL.
const base=process.env.API_URL || 'http://localhost:'+(process.env.PORT || 3000)+'/api';
const tokenUrl=process.env.OIDC_TOKEN_URL || 'http://localhost:8090/realms/busticket/protocol/openid-connect/token';
async function api(path,method='GET',data,token) {
  const headers={'Content-Type':'application/json'};
  if(token) headers.Authorization='Bearer '+token;
  const res=await fetch(base+path,{method,headers,body:data?JSON.stringify(data):undefined});
  return {status:res.status,body:await res.json()};
}
async function token() {
  const res=await fetch(tokenUrl,{
    method:'POST',body:new URLSearchParams({grant_type:'client_credentials',client_id:'taquilla-demo',client_secret:process.env.DEMO_CLIENT_SECRET})
  });
  assert.equal(res.status,200,'Keycloak debe emitir un token');
  return (await res.json()).access_token;
}
test('ciclo de taquilla, concurrencia, cancelaci�n y reintento de pago',async()=>{
  assert.equal((await api('/salud')).status,200);
  assert.equal((await api('/pasajeros')).status,401);
  const jwt=await token();
  assert.equal((await api('/pasajeros','POST',{nombre:'A',documento:'x'},jwt)).status,400);
  const p=await api('/pasajeros','POST',{nombre:'Pasajera de prueba',documento:randomBytes(7).toString('hex').toUpperCase()},jwt);
  assert.equal(p.status,201);
  const viajes=(await api('/viajes?origen=Lima&destino=Ica')).body;
  assert.ok(viajes.length>=2,'Se requieren dos salidas futuras de demostraci�n');
  const [primero,segundo]=viajes;
  const libres=(await api('/viajes/'+primero.ViajeID+'/asientos')).body.filter(a=>a.Disponible);
  const otros=(await api('/viajes/'+segundo.ViajeID+'/asientos')).body.filter(a=>a.Disponible);
  const asiento=libres.find(a=>otros.some(b=>b.AsientoID===a.AsientoID));
  assert.ok(asiento,'Se requiere un asiento disponible en dos salidas');
  const d={viajeId:primero.ViajeID,asientoId:asiento.AsientoID,pasajeroId:p.body.PasajeroID,solicitud:randomUUID()};
  const intentos=[d,{...d,solicitud:randomUUID()}];
  const respuestas=await Promise.all(intentos.map(item=>api('/reservas','POST',item,jwt)));
  assert.deepEqual(respuestas.map(r=>r.status).sort(),[201,409]);
  const ganador=respuestas.findIndex(r=>r.status===201);
  const id=respuestas[ganador].body.ReservaID;
  const repetida=await api('/reservas','POST',intentos[ganador],jwt);
  assert.equal(repetida.body.ReservaID,id);
  const otra=await api('/reservas','POST',{...d,viajeId:segundo.ViajeID,solicitud:randomUUID()},jwt);
  assert.equal(otra.status,201);
  const path='/reservas/'+otra.body.ReservaID;
  assert.equal((await api(path+'/cancelacion','PATCH',{},jwt)).body.Estado,'CANCELADA');
  assert.equal((await api(path+'/pagos','POST',{metodo:'EFECTIVO'},jwt)).status,409);
  const pagos=await Promise.all([1,2].map(()=>api('/reservas/'+id+'/pagos','POST',{metodo:'EFECTIVO'},jwt)));
  assert.ok(pagos.every(r=>r.status===201));
  assert.equal(pagos[0].body.Numero,pagos[1].body.Numero);
  const c=await api('/reservas/'+id+'/comprobante','GET',undefined,jwt);
  assert.equal(c.status,200);
  assert.equal(c.body.Numero,pagos[0].body.Numero);
  assert.equal(c.body.Monto,primero.Tarifa);
  assert.equal((await api('/reservas/'+id+'/cancelacion','PATCH',{},jwt)).status,409);
});
// Navegador mínimo: guarda cookies por host y sigue redirecciones a mano.
function navegador(){
  const jar={};
  const cab=url=>{const c=jar[new URL(url).host]||{};return Object.entries(c).map(([k,v])=>k+'='+v).join('; ')};
  const guardar=(url,res)=>{const h=new URL(url).host;jar[h]=jar[h]||{};
    for(const sc of res.headers.getSetCookie()){const [kv]=sc.split(';');const i=kv.indexOf('=');const k=kv.slice(0,i),v=kv.slice(i+1);
      if(v===''||/max-age=0|expires=thu, 01 jan 1970/i.test(sc))delete jar[h][k];else jar[h][k]=v;}};
  return {jar,async ir(url,opt={}){let actual=url,res,o=opt;
    for(let n=0;n<10;n++){res=await fetch(actual,{...o,redirect:'manual',headers:{...(o.headers||{}),Cookie:cab(actual)}});guardar(actual,res);
      const loc=res.headers.get('location');if(!loc||res.status<300||res.status>=400)break;
      actual=new URL(loc,actual).toString();o={};}
    return {res,url:actual};}};
}
test('login de taquillero con Keycloak, renovación del token y cierre de sesión',async()=>{
  const nav=navegador();
  const host=new URL(base).host;
  assert.equal((await nav.ir(base+'/auth/sesion')).res.status,401);
  // 1. El panel redirige a la pantalla de login de Keycloak.
  const pantalla=await nav.ir(base+'/auth/login');
  assert.equal(pantalla.res.status,200);
  assert.match(pantalla.url,/\/protocol\/openid-connect\/auth/);
  const html=await pantalla.res.text();
  const accion=/<form[^>]*id="kc-form-login"[^>]*action="([^"]+)"/.exec(html);
  assert.ok(accion,'Debe mostrarse el formulario de Keycloak');
  // 2. Keycloak autentica al usuario y vuelve al callback; el backend crea la sesión.
  const fin=await nav.ir(accion[1].replace(/&amp;/g,'&'),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({username:'taquilla1',password:process.env.TAQUILLA_PASSWORD})});
  assert.match(fin.url,/\/api\/demo$/);
  assert.equal(fin.res.status,200);
  assert.ok(nav.jar[host].bt_sesion,'Debe existir la cookie de sesión');
  // 3. La sesión no expone tokens y permite usar la API de taquilla.
  const s1=await nav.ir(base+'/auth/sesion');
  assert.equal(s1.res.status,200);
  const d1=await s1.res.json();
  assert.equal(d1.usuario,'taquilla1');
  assert.ok(!JSON.stringify(d1).includes('eyJ'),'La sesión no debe devolver tokens');
  assert.equal((await nav.ir(base+'/pasajeros')).res.status,200);
  // 4. Renovación con el refresh_token.
  await new Promise(r=>setTimeout(r,1100));
  const r2=await nav.ir(base+'/auth/renovar',{method:'POST'});
  assert.equal(r2.res.status,201);
  assert.ok(new Date((await r2.res.json()).tokenExpira)>new Date(d1.tokenExpira),'El token renovado vence después');
  assert.equal((await nav.ir(base+'/pasajeros')).res.status,200);
  // 5. Cierre de sesión: se borra la cookie y la sesión deja de servir.
  const idViejo=nav.jar[host].bt_sesion;
  const salida=await fetch(base+'/auth/logout',{method:'POST',redirect:'manual',headers:{Cookie:'bt_sesion='+idViejo}});
  assert.equal(salida.status,303);
  assert.match(salida.headers.get('location'),/\/protocol\/openid-connect\/logout/);
  assert.equal((await fetch(base+'/pasajeros',{headers:{Cookie:'bt_sesion='+idViejo}})).status,401);
});
test('panel de taquilla y Swagger',async()=>{
  const pagina=await fetch(base+'/demo');
  assert.equal(pagina.status,200);
  const html=await pagina.text();
  assert.match(html,/Iniciar sesión con Keycloak/);
  assert.ok(!/client_secret|DEMO_CLIENT_SECRET/.test(html),'El panel no debe pedir secretos');
  const docs=await fetch(base.replace(/\/api$/,'')+'/api/docs-json');
  assert.equal(docs.status,200);
  const openapi=await docs.json();
  assert.ok(openapi.paths['/api/reservas']&&openapi.paths['/api/auth/login'],'Swagger debe documentar reservas y login');
});
