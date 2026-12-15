const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JsonMiddleware}=require('../dist/common/middleware/json.middleware');
const {LoggingMiddleware}=require('../dist/common/middleware/logging.middleware');
function peticion(method,tipo,largo='10') {
  return {method,headers:{'content-length':largo,'content-type':tipo},is:t=>(tipo||'').startsWith(t)};
}
test('el middleware acepta JSON en POST',()=>{
  let paso=false; new JsonMiddleware().use(peticion('POST','application/json'),{},()=>{paso=true;});
  assert.ok(paso);
});
test('el middleware rechaza texto plano con 415',()=>{
  assert.throws(()=>new JsonMiddleware().use(peticion('PATCH','text/plain'),{},()=>{}),e=>e.getStatus()===415);
});
test('el middleware no exige cuerpo en GET',()=>{
  let paso=false; new JsonMiddleware().use(peticion('GET',undefined,'0'),{},()=>{paso=true;});
  assert.ok(paso);
});
test('el registro de peticiones espera el fin de la respuesta',()=>{
  let fin; const res={statusCode:201,once:(ev,cb)=>{assert.equal(ev,'finish');fin=cb;}};
  let paso=false; new LoggingMiddleware().use({method:'POST',originalUrl:'/api/reservas?x=1'},res,()=>{paso=true;});
  assert.ok(paso); assert.equal(typeof fin,'function'); fin();
});
