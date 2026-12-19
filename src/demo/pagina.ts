/** Página de demostración servida en GET /api/demo (HTML, CSS y JS sin dependencias). */
export const PAGINA_DEMO = String.raw`<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>BusTicket · Demostración del backend</title>
<style>
:root{--navy:#1F3864;--orange:#E8632B;--bg:#F4F6FA;--line:#DCE3EE;--text:#1E293B;--muted:#64748B;--ok:#047857;--err:#B91C1C;--warn:#B45309}
*{box-sizing:border-box}
body{margin:0;font-family:Calibri,Carlito,"Segoe UI",Arial,sans-serif;background:var(--bg);color:var(--text);font-size:15px}
header{background:var(--navy);color:#fff;border-bottom:6px solid var(--orange)}
.wrap{max-width:1120px;margin:0 auto;padding:0 20px}
header .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-top:18px;padding-bottom:16px;flex-wrap:wrap}
header h1{margin:0;font-size:26px;letter-spacing:.3px}
header h1 span{color:var(--orange)}
header p{margin:2px 0 0;opacity:.85}
nav a{color:#fff;text-decoration:none;margin-left:16px;font-weight:600;opacity:.9}
nav a:hover{opacity:1;text-decoration:underline}
main{padding:22px 0 40px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:18px}
.card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px 20px;box-shadow:0 1px 2px rgba(15,23,42,.04)}
.card h2{margin:0 0 4px;font-size:18px;color:var(--navy);display:flex;align-items:center;gap:10px}
.step{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:var(--orange);color:#fff;font-size:14px;font-weight:700}
.card p.hint{margin:0 0 12px;color:var(--muted);font-size:14px}
.full{grid-column:1/-1}
label{display:block;font-size:13px;color:var(--muted);margin:8px 0 4px;font-weight:600}
input,select{width:100%;padding:9px 10px;border:1px solid var(--line);border-radius:8px;font:inherit;background:#fff}
.row{display:flex;gap:10px;flex-wrap:wrap}.row>*{flex:1;min-width:120px}
button{background:var(--navy);color:#fff;border:0;border-radius:8px;padding:10px 14px;font:inherit;font-weight:700;cursor:pointer;margin-top:12px}
a.btn{display:inline-block;background:var(--navy);color:#fff;border-radius:8px;padding:10px 14px;font-weight:700;text-decoration:none;margin-top:12px}
button.alt{background:#fff;color:var(--navy);border:1.5px solid var(--navy)}
button.orange{background:var(--orange)}
button:disabled{opacity:.45;cursor:not-allowed}
.status{display:flex;gap:12px;flex-wrap:wrap;margin-top:6px}
.pill{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:999px;padding:7px 14px;font-weight:700}
.dot{width:10px;height:10px;border-radius:50%;background:#CBD5E1}
.dot.ok{background:var(--ok)}.dot.err{background:var(--err)}
table{width:100%;border-collapse:collapse;font-size:14px;margin-top:8px}
th{text-align:left;color:var(--muted);font-weight:700;border-bottom:2px solid var(--line);padding:6px}
td{padding:7px 6px;border-bottom:1px solid var(--line)}
tr.sel td{background:#FFF4EC}
tbody tr{cursor:pointer}tbody tr:hover td{background:#F8FAFC}
.seats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px;max-width:280px}
.seat{padding:10px 0;text-align:center;border-radius:8px;font-weight:700;border:1.5px solid var(--ok);color:var(--ok);background:#ECFDF5;cursor:pointer;margin:0}
.seat.busy{border-color:#CBD5E1;color:#94A3B8;background:#F1F5F9;cursor:not-allowed}
.seat.sel{background:var(--orange);border-color:var(--orange);color:#fff}
.out{margin-top:12px;background:#0F172A;color:#E2E8F0;border-radius:8px;padding:10px 12px;font:12.5px/1.45 Consolas,monospace;white-space:pre-wrap;word-break:break-all;max-height:240px;overflow:auto;display:none}
.badge{display:inline-block;padding:2px 8px;border-radius:6px;font-size:12px;font-weight:700;color:#fff}
.b2{background:var(--ok)}.b4{background:var(--warn)}.b5{background:var(--err)}
.receipt{border:2px dashed var(--orange);border-radius:10px;padding:14px;margin-top:12px;display:none}
.receipt h3{margin:0 0 6px;color:var(--navy)}
.receipt div{display:flex;justify-content:space-between;border-bottom:1px solid var(--line);padding:4px 0}
.tests button{margin-right:8px}
#log td{font-family:Consolas,monospace;font-size:12.5px;cursor:default}
footer{color:var(--muted);font-size:13px;text-align:center;padding:18px}
.claims{font-size:13px;margin-top:8px}
.claims b{color:var(--navy)}
</style>
</head>
<body>
<header><div class="wrap">
  <div><h1>Bus<span>Ticket</span></h1><p>Backend de reserva y venta de pasajes · NestJS · SQL Server · Redis · Keycloak · Azure</p></div>
  <nav><a href="/api/docs" target="_blank">Swagger</a><a href="https://github.com/Milenypal/busticket-api" target="_blank">busticket-api</a><a href="https://github.com/Milenypal/busticket-db" target="_blank">busticket-db</a></nav>
</div></header>
<main class="wrap">
<div class="grid">

<section class="card full">
  <h2>Estado del sistema</h2>
  <p class="hint">GET /api/salud consulta SQL Server y Redis desde la API.</p>
  <div class="status">
    <div class="pill"><span class="dot" id="dApi"></span>API NestJS</div>
    <div class="pill"><span class="dot" id="dSql"></span>SQL Server</div>
    <div class="pill"><span class="dot" id="dRedis"></span>Redis</div>
    <div class="pill"><span class="dot" id="dKc"></span>Sesión Keycloak</div>
  </div>
  <button class="alt" id="bSalud">Volver a comprobar</button>
</section>

<section class="card">
  <h2><span class="step">1</span>Sesión del taquillero (Keycloak)</h2>
  <p class="hint">Login en la pantalla de Keycloak. El token vive en el servidor (Redis) y se renueva solo antes de vencer.</p>
  <div id="sinSesion">
    <a class="btn" href="/api/auth/login">Iniciar sesión con Keycloak</a>
    <p id="sAviso" class="hint" style="display:none">El intento de inicio de sesión venció (dura 5 minutos). Pulse el botón otra vez.</p>
  </div>
  <div id="conSesion" style="display:none">
    <div class="claims"><b>Usuario:</b> <span id="sUsuario"></span><br><b>Rol:</b> taquilla<br><b>Token vence en:</b> <span id="sCuenta"></span> <span class="hint">(se renueva automáticamente)</span><br><b>Sesión hasta:</b> <span id="sFin"></span></div>
    <button class="alt" id="bRenovar">Renovar token ahora</button>
    <form method="post" action="/api/auth/logout" style="display:inline"><button class="orange" type="submit">Cerrar sesión</button></form>
  </div>
</section>

<section class="card">
  <h2><span class="step">2</span>Buscar viajes</h2>
  <p class="hint">Consulta pública; las rutas se sirven desde la caché de Redis (60 s).</p>
  <div class="row">
    <div><label for="ruta">Ruta</label><select id="ruta"></select></div>
    <div><label for="fecha">Fecha (opcional)</label><input id="fecha" type="date"></div>
  </div>
  <button id="bViajes">Buscar</button>
  <table id="tViajes"><thead><tr><th>Viaje</th><th>Ruta</th><th>Salida (Lima)</th><th>Tarifa</th></tr></thead><tbody></tbody></table>
</section>

<section class="card">
  <h2><span class="step">3</span>Elegir asiento</h2>
  <p class="hint">Verde: libre · gris: ocupado. Seleccione un viaje primero.</p>
  <div class="seats" id="asientos"></div>
</section>

<section class="card">
  <h2><span class="step">4</span>Registrar pasajero</h2>
  <p class="hint">POST /api/pasajeros con JWT. El DTO exige documento de 6 a 16 caracteres (A-Z, 0-9).</p>
  <div class="row">
    <div><label for="doc">Documento</label><input id="doc" maxlength="16"></div>
    <div><label for="nom">Nombre</label><input id="nom" value="Ana de Prueba"></div>
  </div>
  <button id="bPasajero">Registrar</button>
  <pre class="out" id="oPasajero"></pre>
</section>

<section class="card">
  <h2><span class="step">5</span>Reservar</h2>
  <p class="hint">sp_RegistrarReserva bloquea el viaje y valida el asiento. El reintento usa la misma solicitud (UUID).</p>
  <div id="resumen" class="hint">Viaje, asiento y pasajero pendientes.</div>
  <button id="bReservar" class="orange">Reservar asiento</button>
  <button id="bReintento" class="alt">Reintentar misma solicitud</button>
  <pre class="out" id="oReserva"></pre>
</section>

<section class="card">
  <h2><span class="step">6</span>Pagar y emitir comprobante</h2>
  <p class="hint">sp_RegistrarPago marca la reserva como VENDIDA; ComprobanteFactory arma la constancia.</p>
  <label for="metodo">Método</label>
  <select id="metodo"><option>EFECTIVO</option><option>TRANSFERENCIA</option></select>
  <button id="bPagar" class="orange">Pagar</button>
  <div class="receipt" id="recibo"></div>
</section>

<section class="card full tests">
  <h2>Validaciones y seguridad</h2>
  <p class="hint">Cada botón envía una petición incorrecta a propósito y muestra el código que devuelve la API.</p>
  <button class="alt" id="t401">Sin token → 401</button>
  <button class="alt" id="t400">DTO inválido → 400</button>
  <button class="alt" id="t415">Cuerpo no JSON → 415</button>
  <button class="alt" id="t409">Asiento ya vendido → 409</button>
  <button class="alt" id="t409b">Cancelar una venta → 409</button>
</section>

<section class="card full">
  <h2>Registro de peticiones</h2>
  <table id="log"><thead><tr><th>Hora</th><th>Método</th><th>Ruta</th><th>Estado</th><th>ms</th></tr></thead><tbody></tbody></table>
</section>

</div>
</main>
<footer>BusTicket · Laboratorio de Backend Inteligente y APIs Autónomas · Universidad Autónoma del Perú · 2026</footer>
<script>
var S={sesion:null,viaje:null,asiento:null,pasajero:null,reserva:null,solicitud:null,vendida:null};
function $(id){return document.getElementById(id)}
function lima(v){return new Date(v).toLocaleString('es-PE',{timeZone:'America/Lima',dateStyle:'medium',timeStyle:'short'})}
function soles(v){return 'S/ '+Number(v).toFixed(2)}
function log(m,u,st,ms){var tr=document.createElement('tr');var c=st<300?'b2':st<500?'b4':'b5';
  tr.innerHTML='<td>'+new Date().toLocaleTimeString('es-PE')+'</td><td>'+m+'</td><td>'+u+'</td><td><span class="badge '+c+'">'+st+'</span></td><td>'+ms+'</td>';
  var b=$('log').tBodies[0];b.insertBefore(tr,b.firstChild)}
function api(m,u,body,opt){opt=opt||{};var h={};var t0=performance.now();
  if(body!==undefined){h['Content-Type']=opt.tipo||'application/json'}
  return fetch(u,{method:m,headers:h,credentials:opt.sinToken?'omit':'same-origin',body:body===undefined?undefined:(opt.tipo?body:JSON.stringify(body))}).then(function(r){
    var ms=Math.round(performance.now()-t0);log(m,u.replace(location.origin,''),r.status,ms);
    return r.text().then(function(t){var d;try{d=JSON.parse(t)}catch(e){d=t}return {ok:r.ok,status:r.status,data:d}})})}
function show(id,r){var o=$(id);o.style.display='block';o.textContent=r.status+'\n'+JSON.stringify(r.data,null,2)}
function salud(){['dApi','dSql','dRedis'].forEach(function(i){$(i).className='dot'});
  api('GET','/api/salud').then(function(r){$('dApi').className='dot ok';
    $('dSql').className='dot '+(r.ok&&r.data.sql==='ok'?'ok':'err');$('dRedis').className='dot '+(r.ok&&r.data.redis==='ok'?'ok':'err')})
  .catch(function(){$('dApi').className='dot err'})}
function rutas(){api('GET','/api/rutas').then(function(r){if(!r.ok)return;var s=$('ruta');s.innerHTML='';
  r.data.forEach(function(x){var o=document.createElement('option');o.value=x.Origen+'|'+x.Destino;o.textContent=x.Origen+' → '+x.Destino;s.appendChild(o)})})}
function resumen(){var p=[];p.push(S.viaje?'Viaje '+S.viaje.ViajeID+' ('+S.viaje.Origen+' → '+S.viaje.Destino+')':'viaje pendiente');
  p.push(S.asiento?'asiento '+S.asiento.Numero:'asiento pendiente');p.push(S.pasajero?'pasajero '+S.pasajero.Nombre:'pasajero pendiente');$('resumen').textContent=p.join(' · ')}
function asientos(){if(!S.viaje)return;api('GET','/api/viajes/'+S.viaje.ViajeID+'/asientos').then(function(r){var g=$('asientos');g.innerHTML='';
  if(!r.ok)return;r.data.forEach(function(a){var b=document.createElement('button');b.className='seat'+(a.Disponible?'':' busy');b.textContent=a.Numero;
    if(S.asiento&&S.asiento.AsientoID===a.AsientoID&&a.Disponible)b.className+=' sel';
    b.onclick=function(){if(!a.Disponible)return;S.asiento=a;asientos();resumen()};g.appendChild(b)})})}
$('bSalud').onclick=salud;
function cuenta(){if(!S.sesion)return;var s=Math.max(0,Math.round((new Date(S.sesion.tokenExpira)-Date.now())/1000));$('sCuenta').textContent=Math.floor(s/60)+' min '+(s%60)+' s'}
function verSesion(r){if(!r.ok){S.sesion=null;$('sinSesion').style.display='block';$('conSesion').style.display='none';$('dKc').className='dot';return}
  S.sesion=r.data;$('dKc').className='dot ok';$('sinSesion').style.display='none';$('conSesion').style.display='block';
  $('sUsuario').textContent=r.data.nombre+' ('+r.data.usuario+')';$('sFin').textContent=new Date(r.data.sesionExpira).toLocaleTimeString('es-PE');cuenta()}
function sesion(){return api('GET','/api/auth/sesion').then(verSesion)}
if(/[?&]login=reintentar/.test(location.search)){$('sAviso').style.display='block';history.replaceState(null,'',location.pathname)}
$('bRenovar').onclick=function(){api('POST','/api/auth/renovar').then(function(r){if(r.ok)sesion();else verSesion(r)})};
setInterval(cuenta,1000);
setInterval(function(){if(S.sesion)sesion()},60000);
$('bViajes').onclick=function(){var p=$('ruta').value.split('|');var q='?origen='+encodeURIComponent(p[0]||'')+'&destino='+encodeURIComponent(p[1]||'');
  if($('fecha').value)q+='&fecha='+$('fecha').value;
  api('GET','/api/viajes'+q).then(function(r){var b=$('tViajes').tBodies[0];b.innerHTML='';if(!r.ok)return;
    if(!r.data.length){b.innerHTML='<tr><td colspan="4">Sin salidas para esa búsqueda.</td></tr>';return}
    r.data.forEach(function(v){var tr=document.createElement('tr');if(S.viaje&&S.viaje.ViajeID===v.ViajeID)tr.className='sel';
      tr.innerHTML='<td>'+v.ViajeID+'</td><td>'+v.Origen+' → '+v.Destino+'</td><td>'+lima(v.SalidaUTC)+'</td><td>'+soles(v.Tarifa)+'</td>';
      tr.onclick=function(){S.viaje=v;S.asiento=null;[].forEach.call(b.rows,function(x){x.className=''});tr.className='sel';asientos();resumen()};b.appendChild(tr)})})};
$('bPasajero').onclick=function(){api('POST','/api/pasajeros',{documento:$('doc').value.trim().toUpperCase(),nombre:$('nom').value}).then(function(r){show('oPasajero',r);if(r.ok){S.pasajero=r.data;resumen()}})};
function reservar(nueva){if(!S.viaje||!S.asiento||!S.pasajero){$('resumen').textContent='Complete viaje, asiento y pasajero.';return}
  if(nueva||!S.solicitud)S.solicitud=crypto.randomUUID();
  api('POST','/api/reservas',{solicitud:S.solicitud,pasajeroId:S.pasajero.PasajeroID,viajeId:S.viaje.ViajeID,asientoId:S.asiento.AsientoID}).then(function(r){show('oReserva',r);if(r.ok){S.reserva=r.data;asientos()}})}
$('bReservar').onclick=function(){reservar(true)};
$('bReintento').onclick=function(){reservar(false)};
$('bPagar').onclick=function(){if(!S.reserva)return;api('POST','/api/reservas/'+S.reserva.ReservaID+'/pagos',{metodo:$('metodo').value}).then(function(r){
  if(!r.ok){var d=$('recibo');d.style.display='block';d.textContent=r.status+' '+JSON.stringify(r.data);return}
  S.vendida={reserva:S.reserva,viaje:S.viaje,asiento:S.asiento};
  api('GET','/api/reservas/'+S.reserva.ReservaID+'/comprobante').then(function(c){var d=$('recibo');d.style.display='block';if(!c.ok){d.textContent=JSON.stringify(c.data);return}var x=c.data;
    d.innerHTML='<h3>Constancia '+x.Numero+'</h3><div><span>Pasajero</span><b>'+x.Pasajero+'</b></div><div><span>Ruta</span><b>'+x.Origen+' → '+x.Destino+'</b></div><div><span>Salida</span><b>'+lima(x.SalidaUTC)+'</b></div><div><span>Asiento</span><b>'+x.Asiento+'</b></div><div><span>Monto</span><b>'+soles(x.Monto)+' ('+x.Metodo+')</b></div><div><span>Tipo</span><b>'+x.Tipo+'</b></div>'})})};
$('t401').onclick=function(){api('GET','/api/pasajeros',undefined,{sinToken:true})};
$('t400').onclick=function(){api('POST','/api/pasajeros',{documento:'x',nombre:'A'})};
$('t415').onclick=function(){api('POST','/api/pasajeros','documento=ABC123',{tipo:'text/plain'})};
$('t409').onclick=function(){var v=S.vendida;if(!v||!S.pasajero){alertar();return}
  api('POST','/api/reservas',{solicitud:crypto.randomUUID(),pasajeroId:S.pasajero.PasajeroID,viajeId:v.viaje.ViajeID,asientoId:v.asiento.AsientoID})};
$('t409b').onclick=function(){var v=S.vendida;if(!v){alertar();return}api('PATCH','/api/reservas/'+v.reserva.ReservaID+'/cancelacion')};
function alertar(){log('—','Primero complete una venta (pasos 1 a 6)',0,0)}
$('doc').value='DNI'+Math.floor(Math.random()*90000000+10000000);
salud();rutas();sesion();
</script>
</body>
</html>
`;
