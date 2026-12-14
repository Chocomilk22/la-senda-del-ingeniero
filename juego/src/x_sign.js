/* =====================================================================
   FIRMA DEL CREADOR CON PASSKEY (WebAuthn, P-256)
   - El passkey vive en el iPhone de la creadora (Face ID / Touch ID).
   - La firma (assets/firma.json) contiene SOLO la clave pública: cualquiera
     puede verificarla, nadie puede falsificarla sin el passkey.
   - El Modo creador exige una verificación en vivo con ese passkey.
   ===================================================================== */
setTimeout(()=>signInit(),1500);
const SIGN={st:'cargando',firma:null,hash:'',creator:false,msg:'',out:null,busy:false,god:false};
const b64u={enc:b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),
  dec:s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const r=atob(s),u=new Uint8Array(r.length);for(let i=0;i<r.length;i++)u[i]=r.charCodeAt(i);return u}};
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const sha=async d=>new Uint8Array(await crypto.subtle.digest('SHA-256',typeof d==='string'?new TextEncoder().encode(d):d));
function derToRaw(der){
  const d=new Uint8Array(der);if(d[0]!==0x30)return d;let i=2;const rd=()=>{i++;const l=d[i++];let v=d.slice(i,i+l);i+=l;while(v.length>32&&v[0]===0)v=v.slice(1);const o=new Uint8Array(32);o.set(v,32-v.length);return o};
  const r=rd(),s=rd(),out=new Uint8Array(64);out.set(r,0);out.set(s,32);return out;
}
const SIGN_STMT='La Senda del Ingeniero · manifiesto firmado por su desarrollador';
/* clave pública de la creadora (sólo la pública: la privada vive cifrada en su iPad).
   Una firma sólo cuenta como suya si la hizo esta clave. */
const CREATOR={kind:'device',id:'dev-31d3660c3ebffd50',pub:{crv:'P-256',kty:'EC',x:'99mg9kYUKde2ujI5hcir47caagbhRIl5TBOdhhex1HM',y:'I1TLX2HgwNwM5kJAqZqAOu8YaTphN_JZl6nnOamxyA8'}};
/* clave de usuario y contraseña de la creadora: solo su parte pública está en el juego.
   La privada se deriva al vuelo de usuario+contraseña (PBKDF2, 600 000 vueltas) y nunca se guarda. */
const CREATOR_PASS={kind:'pass',id:'pass-f898fdb8454a7504',pub:{crv:'P-256',kty:'EC',x:'HNlENDBSfcfGX4zLDK8NBCtmvG9Yn89Bxf5ZwnxwnUc',y:'noqfDKTBfTtG0ezuQ-U1mV3VNwXfUutWWuTE2ZWJSUc'}};
const isCreatorPub=k=>!!(k&&k.crv==='P-256'&&((k.x===CREATOR.pub.x&&k.y===CREATOR.pub.y)||(k.x===CREATOR_PASS.pub.x&&k.y===CREATOR_PASS.pub.y)));
const isRawKind=f=>!!f&&(f.kind==='device'||f.kind==='pass'||(f.id&&/^(dev|pass)-/.test(String(f.id))));
/* clave del dispositivo: firma ECDSA P-256 con WebCrypto (la clave privada no se puede exportar y queda en este iPad).
   Se usa cuando el visor de Claude no permite passkeys dentro de su marco. */
function devDB(){return new Promise((ok,ko)=>{const r=indexedDB.open('senda_firma',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)})}
/* ventana propia (HTML) para pedir la clave personal y mostrar el texto firmado: funciona dentro del visor, donde no se puede descargar */
function domBox(title,html){const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:99;background:rgba(5,3,20,.82);display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif';
  o.innerHTML='<div style="background:#16123a;border:2px solid #ffd84a;border-radius:16px;padding:20px;width:min(560px,90vw);color:#fff"><div style="color:#ffd84a;font-weight:700;font-size:18px;margin-bottom:10px">'+title+'</div>'+html+'</div>';document.body.appendChild(o);return o}
function domPin(title,confirm2){return new Promise(ok=>{const o=domBox(title,'<input id="p1" type="password" inputmode="numeric" autocomplete="off" placeholder="Clave personal (mínimo 6 caracteres)" style="width:100%;box-sizing:border-box;padding:12px;font-size:17px;border-radius:10px;border:1px solid #8c7cdc;background:#0c0a24;color:#fff;margin-bottom:8px">'+(confirm2?'<input id="p2" type="password" autocomplete="off" placeholder="Repite la clave" style="width:100%;box-sizing:border-box;padding:12px;font-size:17px;border-radius:10px;border:1px solid #8c7cdc;background:#0c0a24;color:#fff;margin-bottom:8px">':'')+'<div id="pe" style="color:#ff8aa0;font-size:13px;min-height:18px"></div><div style="display:flex;gap:10px;justify-content:flex-end;margin-top:8px"><button id="pc" style="padding:10px 16px;border-radius:10px;border:1px solid #8c7cdc;background:#1e184a;color:#fff;font-size:15px">Cancelar</button><button id="pk" style="padding:10px 16px;border-radius:10px;border:0;background:#ffd84a;color:#1a1030;font-weight:700;font-size:15px">Aceptar</button></div>');
  const p1=o.querySelector('#p1'),p2=o.querySelector('#p2'),done=v=>{o.remove();ok(v)};setTimeout(()=>p1.focus(),50);
  const go=()=>{if(p1.value.length<6){o.querySelector('#pe').textContent='Mínimo 6 caracteres';return}if(p2&&p1.value!==p2.value){o.querySelector('#pe').textContent='Las claves no coinciden';return}done(p1.value)};
  o.querySelector('#pk').onclick=go;o.querySelector('#pc').onclick=()=>done(null);o.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')go();if(e.key==='Escape')done(null)},true)})}
function domShow(text){const o=domBox('Manifiesto firmado','<div style="font-size:13px;color:#cfd8ff;margin-bottom:8px">Pulsa COPIAR y pégalo en el chat. Si no se copia, mantén pulsado el texto → Seleccionar todo → Copiar.</div><textarea readonly style="width:100%;box-sizing:border-box;height:220px;font-size:11px;border-radius:10px;background:#0c0a24;color:#9fe8b0;border:1px solid #8c7cdc;padding:8px">'+text.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</textarea><div style="display:flex;gap:10px;justify-content:flex-end;margin-top:10px"><span id="cs" style="color:#7dffb0;font-size:13px;align-self:center"></span><button id="cc" style="padding:10px 16px;border-radius:10px;border:0;background:#ffd84a;color:#1a1030;font-weight:700;font-size:15px">COPIAR</button><button id="cx" style="padding:10px 16px;border-radius:10px;border:1px solid #8c7cdc;background:#1e184a;color:#fff;font-size:15px">Cerrar</button></div>');
  const ta=o.querySelector('textarea');o.querySelector('#cc').onclick=async()=>{ta.focus();ta.select();ta.setSelectionRange(0,text.length);let k=false;try{await navigator.clipboard.writeText(text);k=true}catch(e){try{k=document.execCommand('copy')}catch(e2){}}o.querySelector('#cs').textContent=k?'¡Copiado!':'Selecciona y copia a mano'};
  o.querySelector('#cx').onclick=()=>o.remove();o.addEventListener('keydown',e=>e.stopPropagation(),true)}
/* clave de la creadora: ECDSA P-256 guardada solo en este dispositivo y cifrada con su clave personal (PBKDF2 + AES-GCM) */
function devDB(){return new Promise((ok,ko)=>{const r=indexedDB.open('senda_firma',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)})}
async function pinKey(pin,salt){const b=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},b,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function devKey(make){const db=await devDB();const get=()=>new Promise(ok=>{const q=db.transaction('k').objectStore('k').get('dev');q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null)});
  let k=await get();if(k&&k.enc&&!make)return k;if(!make)return k&&k.enc?k:null;
  const pin=await domPin('Crea tu clave personal de creadora',true);if(!pin)throw{message:'Cancelado'};
  const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);const pub=await crypto.subtle.exportKey('jwk',kp.publicKey);delete pub.key_ops;delete pub.ext;
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),pk8=await crypto.subtle.exportKey('pkcs8',kp.privateKey);
  const enc=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await pinKey(pin,salt),pk8));
  k={enc,salt,iv,pub,id:'dev-'+hex(await sha(JSON.stringify(pub))).slice(0,16)};
  await new Promise((ok,ko)=>{const t=db.transaction('k','readwrite');t.objectStore('k').put(k,'dev');t.oncomplete=ok;t.onerror=()=>ko(t.error)});k.pin=pin;return k}
async function devSign(k,challenge){
  const pin=k.pin||await domPin('Escribe tu clave personal de creadora');if(!pin)throw{message:'Cancelado'};
  let pk8;try{pk8=await crypto.subtle.decrypt({name:'AES-GCM',iv:k.iv},await pinKey(pin,k.salt),k.enc)}catch(e){throw{message:'Clave personal incorrecta'}}
  const priv=await crypto.subtle.importKey('pkcs8',pk8,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);delete k.pin;
  return new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},priv,challenge))}
async function signVerify(f,challenge,ad,cd,sig){
  if(isRawKind(f)){const key=await crypto.subtle.importKey('jwk',f.pub,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);return crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,sig,challenge)}
  const cdj=JSON.parse(new TextDecoder().decode(cd));if(cdj.type!=='webauthn.get'||cdj.challenge!==b64u.enc(challenge))return false;
  if(!(ad[32]&4))return false;
  const key=await crypto.subtle.importKey('jwk',f.pub,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  const data=new Uint8Array(ad.length+32);data.set(ad,0);data.set(await sha(cd),ad.length);
  return crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,derToRaw(sig),data);
}
/* manifiesto de firma del desarrollador (assets/firma_manifest.json) */
function canon(o){if(o===null||typeof o!=='object')return JSON.stringify(o);if(Array.isArray(o))return '['+o.map(canon).join(',')+']';return '{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}'}
function manPayload(m){const c=JSON.parse(JSON.stringify(m));delete c.digital_signature;if(c.signature_manifest){delete c.signature_manifest.status}return canon(c)}
function sigFromMan(m){const d=m&&m.digital_signature;if(!d||!d.public_key||!d.signature)return null;return{kind:d.key_kind==='device'||d.key_kind==='pass'?d.key_kind:undefined,id:d.credential_id,pub:d.public_key,hash:d.payload_sha256,ad:d.authenticator_data,cd:d.client_data_json,sig:d.signature,fecha:d.signed_at,autora:(m.developer&&m.developer.display_name)||''}}
async function signInit(){
  try{
    if(!window.crypto||!crypto.subtle){SIGN.st='nocrypto';return}
    let m=null;try{const r=await fetch('assets/firma_manifest.json',{cache:'no-store'});if(r.ok)m=await r.json()}catch(e){}
    try{const l=localStorage.getItem('senda_manifest');if(l){const lm=JSON.parse(l);if(!m||(lm.integrity&&m.integrity&&canon(lm.integrity)===canon(m.integrity)))m=lm}}catch(e){}
    SIGN.man=m;SIGN.dev=m&&m.developer&&m.developer.display_name||'';SIGN.copy=m&&m.ownership&&m.ownership.copyright||'';
    if(m){SIGN.hash=hex(await sha(manPayload(m)));SIGN.integ=true;
      for(const f of (m.integrity&&m.integrity.files||[]).filter(f=>/^(game\.js|lib\/three\.bundle\.js)$/.test(f.path))){
        const b=await (await fetch(f.path+AVER,{cache:'no-cache'})).arrayBuffer();   /* misma URL que el script: revalida con el servidor sin volver a descargarlo */if(hex(await sha(b))!==f.sha256){SIGN.integ=false;SIGN.bad=f.path}}}
    else{const src=await (await fetch('game.js'+AVER,{cache:'no-cache'})).text();SIGN.hash=hex(await sha(src));SIGN.integ=true}
    let f=sigFromMan(m);
    if(!f){try{const l=localStorage.getItem('senda_firma');if(l)f=JSON.parse(l)}catch(e){}}
    if(SIGN.signedNow)return;
    if(f&&f.pub&&!isCreatorPub(f.pub)){SIGN.firma=null;SIGN.st=SIGN.integ?'ajena':'mod';return}
    if(!f||!f.pub||!f.sig){SIGN.firma={kind:CREATOR.kind,id:CREATOR.id,pub:CREATOR.pub,autora:SIGN.dev||''};SIGN.st=SIGN.integ?'pend':'mod';return}SIGN.firma=f;
    const ok=await signVerify(f,await sha(SIGN_STMT+'|'+f.hash),b64u.dec(f.ad),b64u.dec(f.cd),b64u.dec(f.sig));
    SIGN.st=!ok?'invalida':(f.hash===SIGN.hash&&SIGN.integ)?'ok':'otra';
  }catch(e){console.warn('firma',e);SIGN.st='error'}
}
function waErr(e){
  const n=e&&e.name;if(n==='NotAllowedError')return 'Cancelado o sin permiso. Si persiste, abre el juego en su propia pestaña (botón ↗).';
  if(n==='SecurityError')return 'Este marco no permite passkeys: abre el juego en su propia pestaña (botón ↗).';
  if(n==='InvalidStateError')return 'Ese iPhone ya tiene un passkey de desarrollador para este juego.';
  return 'No se pudo usar el passkey: '+((e&&e.message)||n||'error');
}
async function waGet(challenge,credId){
  const a=await navigator.credentials.get({publicKey:{challenge,timeout:90000,userVerification:'required',allowCredentials:credId?[{type:'public-key',id:b64u.dec(credId)}]:[]}});
  const r=a.response;return{id:a.id,ad:new Uint8Array(r.authenticatorData),cd:new Uint8Array(r.clientDataJSON),sig:new Uint8Array(r.signature)};
}
/* 1) crear el passkey en el iPhone y 2) firmar esta versión del juego */
async function signCreate(){
  if(SIGN.busy)return;SIGN.busy=true;SIGN.msg='Confirma con Face ID / Touch ID en tu iPhone…';
  try{
    if(!window.PublicKeyCredential||window.self!==window.top){await signDevice();SIGN.busy=false;return}
    let cr;try{cr=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'La Senda del Ingeniero'},
      user:{id:crypto.getRandomValues(new Uint8Array(16)),name:(SIGN.dev||NAME||'creadora').toLowerCase().replace(/\s+/g,'.'),displayName:(SIGN.dev||'Creadora')+' · La Senda del Ingeniero'},
      pubKeyCredParams:[{type:'public-key',alg:-7}],authenticatorSelection:{residentKey:'preferred',userVerification:'required'},timeout:90000,attestation:'none'}})}catch(e){if(e&&e.name==='InvalidStateError')throw e;await signDevice();SIGN.busy=false;return}
    if(!cr.response.getPublicKey)throw{message:'Actualiza iOS/Safari para crear la firma'};
    const key=await crypto.subtle.importKey('spki',cr.response.getPublicKey(),{name:'ECDSA',namedCurve:'P-256'},true,['verify']);
    const pub=await crypto.subtle.exportKey('jwk',key);delete pub.key_ops;delete pub.ext;
    await signThis({id:cr.id,pub});
  }catch(e){SIGN.msg=waErr(e)}SIGN.busy=false;
}
async function signDevice(){
  SIGN.msg='Creando tu clave de creadora en este dispositivo…';const k=await devKey(true);SIGN._k=k;await signThis({id:k.id,pub:k.pub,kind:'device'});
}
async function signThis(base){
  if(SIGN.passKey){const ch=await sha(SIGN_STMT+'|'+SIGN.hash),sg=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},SIGN.passKey,ch));
    const f={v:3,kind:'pass',autora:SIGN.dev||NAME||'Creadora',id:CREATOR_PASS.id,pub:CREATOR_PASS.pub,hash:SIGN.hash,ad:'',cd:'',sig:b64u.enc(sg),fecha:new Date().toISOString()};
    if(!await signVerify(f,ch,null,null,sg))throw{message:'La firma no se pudo verificar'};
    return signDone(f,'ES256 (ECDSA P-256) · clave derivada de usuario y contraseña (PBKDF2-SHA256, 600 000 vueltas)')}
  const f0=base||SIGN.firma;
  if(f0.kind==='device'||String(f0.id).startsWith('dev-')){const k=SIGN._k||await devKey(false);SIGN._k=null;if(!k||k.id!==f0.id)throw{message:'Este dispositivo no tiene la clave de la creadora'};
    const ch=await sha(SIGN_STMT+'|'+SIGN.hash),sg=await devSign(k,ch);
    const f={v:2,kind:'device',autora:SIGN.dev||NAME||'Creadora',id:k.id,pub:k.pub,hash:SIGN.hash,ad:'',cd:'',sig:b64u.enc(sg),fecha:new Date().toISOString()};
    if(!await signVerify(f,ch,null,null,sg))throw{message:'La firma no se pudo verificar'};return signDone(f,'ES256 (ECDSA P-256) · clave del dispositivo (WebCrypto, no exportable)')}
  SIGN.msg='Firmando esta versión: confirma con tu passkey…';
  const a=await waGet(await sha(SIGN_STMT+'|'+SIGN.hash),f0.id);
  const f={v:1,autora:SIGN.dev||NAME||'Creadora',id:f0.id,pub:f0.pub,hash:SIGN.hash,ad:b64u.enc(a.ad),cd:b64u.enc(a.cd),sig:b64u.enc(a.sig),fecha:new Date().toISOString()};
  if(!await signVerify(f,await sha(SIGN_STMT+'|'+f.hash),a.ad,a.cd,a.sig))throw{message:'La firma no se pudo verificar'};
  return signDone(f,'ES256 (ECDSA P-256) · passkey WebAuthn');
}
async function signDone(f,alg){
  SIGN.firma=f;SIGN.signedNow=true;SIGN.st=SIGN.integ===false?'otra':'ok';
  if(SIGN.man){const m=JSON.parse(JSON.stringify(SIGN.man));m.signature_manifest.status='SIGNED';m.digital_signature=Object.assign({},m.digital_signature,{algorithm:alg,key_kind:f.kind||'passkey',public_key:f.pub,credential_id:f.id,payload_sha256:f.hash,authenticator_data:f.ad,client_data_json:f.cd,signature:f.sig,signed_at:f.fecha,status:'SIGNED'});SIGN.man=m;SIGN.out=JSON.stringify(m,null,2);try{localStorage.setItem('senda_manifest',SIGN.out)}catch(e){}}
  else{SIGN.out=JSON.stringify(f);try{localStorage.setItem('senda_firma',SIGN.out)}catch(e){}}
  SIGN.msg='¡Firmado! Copia el manifiesto y pégalo en el chat para publicarlo.';try{domShow(SIGN.out)}catch(e){}
  try{await navigator.clipboard.writeText(SIGN.out)}
  catch(e){SIGN.msg='¡Firmada! Pulsa «Ver y copiar manifiesto firmado» y pégalo en el chat.'}
}
async function signResign(){if(SIGN.busy)return;SIGN.busy=true;try{await signThis()}catch(e){SIGN.msg=waErr(e)}SIGN.busy=false}
/* Modo creador: verificación en vivo con un desafío aleatorio */
async function signUnlock(){
  if(SIGN.busy)return;const f=SIGN.firma;if(!f){SIGN.msg='Primero crea tu firma.';return}
  SIGN.busy=true;SIGN.msg='Confirma con tu passkey…';
  try{const ch=crypto.getRandomValues(new Uint8Array(32));
    if(f.kind==='device'||String(f.id).startsWith('dev-')){const k=await devKey(false);if(!k||k.id!==f.id||!await signVerify(f,ch,null,null,await devSign(k,ch)))throw{message:'Este dispositivo no tiene la clave de la creadora'};SIGN.creator=true;SIGN.msg='Identidad verificada. Modo creador activo.';sfx('get');SIGN.busy=false;return}
    const a=await waGet(ch,f.id);
    if(a.id!==f.id||!await signVerify(f,ch,a.ad,a.cd,a.sig))throw{message:'Este passkey no es el del desarrollador'};
    SIGN.creator=true;SIGN.msg='Identidad verificada. Modo creador activo.';sfx('get')}
  catch(e){SIGN.msg=e&&e.name==='NotAllowedError'?'Acceso denegado: este dispositivo no tiene el passkey del desarrollador (o se canceló).':e&&e.name?waErr(e):e.message}SIGN.busy=false;
}
function signDownload(){if(!SIGN.out)return;domShow(SIGN.out)}
function signBadge(){
  const s=SIGN.st,who=SIGN.dev||'la creadora';return s==='ok'?['✓ Firmado por '+who,'#7dffb0']:s==='mod'?['✗ Archivos modificados ('+(SIGN.bad||'')+')','#ff7a9a']:s==='otra'?['✓ '+who+' verificado · versión sin firmar','#ffe27a']:s==='invalida'?['✗ Firma no válida','#ff7a9a']:s==='sin'?['Sin firma del creador','#8890a8']:s==='pend'?['Versión pendiente de la firma de '+who,'#ffe27a']:s==='ajena'?['✗ Firmado con una clave que no es de '+who,'#ff7a9a']:s==='cargando'?['Verificando firma…','#8890a8']:['Firma no disponible','#8890a8'];
}
function drawSignBadge(){const b=signBadge();uiBtn('',8,504,300,34,()=>uiOpen('firma'),{hidden:true});if(SIGN.copy)txt(SIGN.copy,16,514,10,'#cfd8ff','left');txt(b[0],16,530,11,b[1],'left')}
function drawFirma(){
  dim();panel(190,56,580,430);txt('FIRMA DEL CREADOR',480,88,24,'#ffd84a','center',true,FSER);
  const b=signBadge(),f=SIGN.firma;txt(b[0],480,118,14,b[1],'center');
  const L=[];
  if(SIGN.man){const g=SIGN.man.game||{};L.push((g.title||'')+' · v'+(g.version||'')+' · build '+(g.build||'')+'   ·   '+(SIGN.copy||''));L.push('Integridad de archivos: '+(SIGN.integ?'✓ coincide con el manifiesto':'✗ '+(SIGN.bad||'')+' no coincide'))}
  if(f){L.push('Desarrollador: '+(f.autora||SIGN.dev||'—')+'   ·   Firmado: '+(f.fecha?f.fecha.slice(0,10):'—'));L.push('Huella de la clave: '+(f.pub.x||'').slice(0,16)+'…');}
  L.push('Huella del manifiesto: '+SIGN.hash.slice(0,24)+'…');
  L.forEach((s,i)=>txt(s,480,140+i*17,11,'#cfd8ff','center',false));
  let y=146+L.length*17+14;const btn=(l,fn,o)=>{uiBtn(l,330,y,300,38,fn,o);y+=46};
  if(SIGN.creator){
    btn('DESBLOQUEAR LOS 20 CAPÍTULOS',()=>{if(!G||!G.L){SIGN.msg='Empieza o carga una partida primero';return}G.prog=LV.length-1;G.done=Array.from({length:LV.length-1},()=>true);saveGame();SIGN.msg='Capítulos desbloqueados (vuelve al valle)'});
    btn('INVENCIBLE: '+(SIGN.god?'SÍ':'NO'),()=>{SIGN.god=!SIGN.god});
    btn('+1000 ORO',()=>{SV.gold+=1000;saveSV();SIGN.msg='+1000 oro'});
    if(SIGN.st!=='ok')btn('FIRMAR ESTA VERSIÓN',signResign,{off:SIGN.busy});
  }else{btn('ENTRAR CON USUARIO Y CONTRASEÑA',signPassLogin,{off:SIGN.busy});
    if(f)btn('ENTRAR CON LA CLAVE DE ESTE DISPOSITIVO',signUnlock,{off:SIGN.busy,sz:12})}
  if(SIGN.out)btn('VER Y COPIAR MANIFIESTO FIRMADO',signDownload);
  if(SIGN.msg)wrap(SIGN.msg,520,12).forEach((s,i)=>txt(s,480,y+6+i*16,12,'#ffe9a0','center',false));
  uiBtn('VOLVER  [ESC]',380,440,200,32,uiBack,{sz:12});
}

/* ---- entrar con usuario y contraseña ---- */
function domLogin(){return new Promise(ok=>{
  const o=domBox('Usuario y contraseña de la creadora','<form id="lf" autocomplete="on"><input id="lu" name="username" type="text" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="Usuario" style="width:100%;box-sizing:border-box;padding:12px;font-size:17px;border-radius:10px;border:1px solid #5ad8ff;background:#0b0a24;color:#fff;margin-bottom:10px"><input id="lp" name="password" type="password" autocomplete="current-password" placeholder="Contraseña" style="width:100%;box-sizing:border-box;padding:12px;font-size:17px;border-radius:10px;border:1px solid #5ad8ff;background:#0b0a24;color:#fff"><div style="display:flex;gap:10px;margin-top:14px"><button type="submit" style="flex:1;padding:12px;font-size:16px;border-radius:10px;border:0;background:#ffd84a;color:#16123a;font-weight:700">ENTRAR</button><button type="button" id="lx" style="flex:1;padding:12px;font-size:16px;border-radius:10px;border:1px solid #888;background:transparent;color:#fff">CANCELAR</button></div></form>');
  const u=o.querySelector('#lu'),pw=o.querySelector('#lp'),done=v=>{o.remove();ok(v)};setTimeout(()=>u.focus(),50);
  o.querySelector('#lf').addEventListener('submit',e=>{e.preventDefault();done({u:u.value,p:pw.value})});o.querySelector('#lx').onclick=()=>done(null);
  o.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')done(null)},true);o.addEventListener('keyup',e=>e.stopPropagation(),true)})}
async function passKeyFrom(user,pass){
  user=String(user||'').trim().toLowerCase();
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(String(pass||'')),'PBKDF2',false,['deriveBits']);
  const raw=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode('senda-del-ingeniero|creadora|'+user),iterations:600000,hash:'SHA-256'},base,256));
  const N=BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');
  let v=0n;for(const b of raw)v=(v<<8n)|BigInt(b);const d=v%(N-1n)+1n;
  const db=new Uint8Array(32);let t=d;for(let i=31;i>=0;i--){db[i]=Number(t&255n);t>>=8n}
  try{return await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',d:b64u.enc(db),x:CREATOR_PASS.pub.x,y:CREATOR_PASS.pub.y},{name:'ECDSA',namedCurve:'P-256'},false,['sign'])}catch(e){return null}
}
async function signPassLogin(){
  if(SIGN.busy)return;const c=await domLogin();if(!c)return;
  SIGN.busy=true;SIGN.msg='Comprobando…';
  try{const k=await passKeyFrom(c.u,c.p);let ok=false;
    if(k){const ch=crypto.getRandomValues(new Uint8Array(32)),sg=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},k,ch));ok=await signVerify({kind:'pass',id:CREATOR_PASS.id,pub:CREATOR_PASS.pub},ch,null,null,sg)}
    if(!ok){SIGN.msg='Usuario o contraseña incorrectos.';await new Promise(r=>setTimeout(r,1500))}
    else{SIGN.passKey=k;SIGN.creator=true;SIGN.msg='Identidad verificada. Modo creador activo.';sfx('get')}}
  catch(e){SIGN.msg='No se pudo comprobar: '+((e&&e.message)||e)}
  SIGN.busy=false;
}
