/* =====================================================================
   ESTUDIO DE VOCES: voces humanas reales grabadas con el micrófono
   - Activa «Modo grabación» y, en cada escena, graba la línea (R o botón).
   - Se guardan en el dispositivo (IndexedDB) y se reproducen en lugar de
     la voz sintética. «Exportar voces» crea un paquete para publicarlas.
   ===================================================================== */
const STU={db:null,map:new Map(),pack:{},rec:null,chunks:[],cur:null,url:{},n:0};
function lineKey(s){let h=0x811c9dc5;s=String(s||'');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return 'v'+h.toString(16)}
function stuDB(){return new Promise(res=>{if(STU.db)return res(STU.db);try{const r=indexedDB.open('senda_voces',1);r.onupgradeneeded=()=>r.result.createObjectStore('v');r.onsuccess=()=>{STU.db=r.result;res(STU.db)};r.onerror=()=>res(null)}catch(e){res(null)}})}
async function stuLoad(){
  const db=await stuDB();if(db){const tx=db.transaction('v'),st=tx.objectStore('v'),rq=st.openCursor();rq.onsuccess=()=>{const c=rq.result;if(c){STU.map.set(c.key,c.value);c.continue()}else STU.n=STU.map.size}}
  try{const r=await fetch('assets/voces.json',{cache:'no-store'});if(r.ok){const j=await r.json();STU.pack=j.lineas||{}}}catch(e){}
}
setTimeout(stuLoad,1200);
function b64ToBlob(b,m){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Blob([u],{type:m})}
function stuHas(k){return STU.map.has(k)||!!STU.pack[k]}
function stuBlob(k){const v=STU.map.get(k);if(v)return v.blob;const p=STU.pack[k];if(p){if(!STU.url[k])STU.url[k]=b64ToBlob(p.d,p.m);return STU.url[k]}return null}
function stuStop(){if(STU.cur){try{STU.cur.pause()}catch(e){}STU.cur=null}}
function stuPlay(k){const b=stuBlob(k);if(!b)return false;stuStop();const a=new Audio(URL.createObjectURL(b));a.volume=clamp((SV.opt.sfx==null?.9:SV.opt.sfx)*1.1,0,1);a.play().catch(()=>{});STU.cur=a;return true}
/* voz de la línea: grabación humana si existe; si no, voz sintética */
function lineSpeak(b,text){stuStop();voxStop();if(!b||!b.say)return;const k=lineKey(b.say);if(A.on&&SV.opt.voz!==false&&stuPlay(k))return;if(!SV.opt.soloGrab)voxSay(text,b.who,b)}
async function stuRecToggle(){
  if(!CINE||!CINE.full)return;const b=CINE.b[CINE.i],k=lineKey(b.say);
  if(STU.rec){try{STU.rec.stop()}catch(e){}return}
  try{
    voxStop();stuStop();const ms=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    const mt=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';
    const r=new MediaRecorder(ms,mt?{mimeType:mt,audioBitsPerSecond:48000}:undefined);STU.chunks=[];STU.rec=r;STU.recK=k;STU.recT=performance.now();
    r.ondataavailable=e=>{if(e.data&&e.data.size)STU.chunks.push(e.data)};
    r.onstop=async()=>{ms.getTracks().forEach(t=>t.stop());const blob=new Blob(STU.chunks,{type:r.mimeType||mt||'audio/mp4'});STU.rec=null;
      if(blob.size<800){uiToast('Grabación demasiado corta',2);return}
      STU.map.set(k,{blob,who:b.who||'',txt:b.say});STU.n=STU.map.size;const db=await stuDB();if(db){const tx=db.transaction('v','readwrite');tx.objectStore('v').put({blob,who:b.who||'',txt:b.say},k)}
      uiToast('Voz guardada para esta línea ✓',2);stuPlay(k)};
    r.start();sfx('select');
  }catch(e){STU.rec=null;uiToast('El visor de Claude bloquea el micrófono: elige un audio grabado (Notas de Voz → Guardar en Archivos)',4.5);stuPick()}
}
/* alternativa sin micrófono: elegir un audio ya grabado (Notas de Voz, Archivos) para la línea actual */
function stuPick(){
  if(!CINE||!CINE.full)return;const b=CINE.b[CINE.i],k=lineKey(b.say);
  const inp=document.createElement('input');inp.type='file';inp.accept='audio/*,.m4a,.mp3,.wav,.aac,.caf';inp.style.display='none';document.body.appendChild(inp);
  inp.onchange=async()=>{const f=inp.files&&inp.files[0];inp.remove();if(!f)return;if(f.size>6e6){uiToast('Audio demasiado largo (máx. 6 MB)',2.6);return}
    const blob=new Blob([await f.arrayBuffer()],{type:f.type||'audio/mp4'});STU.map.set(k,{blob,who:b.who||'',txt:b.say});STU.n=STU.map.size;
    const db=await stuDB();if(db){const tx=db.transaction('v','readwrite');tx.objectStore('v').put({blob,who:b.who||'',txt:b.say},k)}uiToast('Voz guardada para esta línea ✓',2);stuPlay(k)};
  inp.click();
}
async function stuDelete(){if(!CINE||!CINE.full)return;const k=lineKey(CINE.b[CINE.i].say);STU.map.delete(k);STU.n=STU.map.size;const db=await stuDB();if(db){const tx=db.transaction('v','readwrite');tx.objectStore('v').delete(k)}uiToast('Grabación borrada',1.8)}
async function stuExport(){
  if(!STU.map.size){uiToast('Aún no hay voces grabadas',2);return}
  const out={formato:'senda-voces-1',fecha:new Date().toISOString(),lineas:{}};
  for(const [k,v] of STU.map){const buf=new Uint8Array(await v.blob.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=8192)s+=String.fromCharCode.apply(null,buf.subarray(i,i+8192));out.lineas[k]={m:v.blob.type||'audio/mp4',d:btoa(s),quien:v.who,texto:v.txt}}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));a.download='voces.json';a.click();uiToast('Si no se descarga, envíame tus audios de Notas de Voz y la frase de cada uno',4.5);
}
/* botones de grabación durante las escenas */
function drawStudioCine(){
  if(!SV.opt.grab||!CINE||!CINE.full)return;const b=CINE.b[CINE.i],k=lineKey(b.say),has=stuHas(k),rec=!!STU.rec;
  const lab=rec?'■ DETENER  ('+((performance.now()-STU.recT)/1000).toFixed(1)+' s)':'● GRABAR LÍNEA  [R]';
  uiBtn(lab,16,70,190,30,stuRecToggle,{sz:12});if(rec){ctx.fillStyle='rgba(255,40,60,'+(.5+.5*Math.sin(tt*8))+')';ctx.beginPath();ctx.arc(28,85,5,0,PI*2);ctx.fill()}
  if(!rec)uiBtn('♪ SUBIR AUDIO',16,118,190,26,stuPick,{sz:11});
  if(has&&!rec){uiBtn('▶ ESCUCHAR',212,70,104,30,()=>stuPlay(k),{sz:11});if(STU.map.has(k))uiBtn('BORRAR',322,70,76,30,stuDelete,{sz:11})}
  txt(has?'Esta línea ya tiene voz humana ✓':'Sin grabar · personaje: '+(CINE.who||''),16,156,10,has?'#7dffb0':'#ffd0a0','left');
}
function drawStudio(){
  dim();panel(230,70,500,400);txt('ESTUDIO DE VOCES',480,100,24,'#ffd84a','center',true,FSER);
  const L=['Activa el modo grabación y juega: en cada línea de diálogo','pulsa «● GRABAR» (o R). Si el micrófono está bloqueado,','graba en Notas de Voz, guárdalo en Archivos y usa «♪ SUBIR AUDIO».','Las voces humanas reemplazan a la voz del dispositivo.'];
  L.forEach((s,i)=>txt(s,480,130+i*17,11,'#cfd8ff','center',false));
  const o=SV.opt;
  uiRow('Modo grabación en escenas',o.grab?'SÍ':'NO',212,()=>{o.grab=!o.grab;saveSV()},()=>{o.grab=!o.grab;saveSV()});
  uiRow('Si una línea no tiene voz humana',o.soloGrab?'SILENCIO':'VOZ DEL IPAD',250,()=>{o.soloGrab=!o.soloGrab;saveSV()},()=>{o.soloGrab=!o.soloGrab;saveSV()});
  txt('Voces grabadas en este dispositivo: '+STU.map.size+'   ·   publicadas: '+Object.keys(STU.pack).length,480,296,12,'#7dffb0','center',false);
  uiBtn('EXPORTAR VOCES (voces.json)',300,316,360,36,stuExport,{sz:13});
  txt('Envíame voces.json y las incluyo en el juego publicado para todos.',480,370,10,'#9fb4c8','center',false);
  uiBtn('VOLVER  [ESC]',380,420,200,34,uiBack,{sz:12});
}
