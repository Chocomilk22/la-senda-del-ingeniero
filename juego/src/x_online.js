/* =====================================================================
   MODO ONLINE (capacidad «room» de Claude)
   - El vestíbulo (el room del juego) muestra quién está conectado y en qué sala.
   - Cada sala es un room con nombre «senda-<código>»; «plaza» es la sala pública.
   - Todo viaja como presencia, unas 12 veces por segundo: posición, giro, arma,
     aspecto, vida y contadores de acciones (ataque, rodar, salto, saludo).
     Nada se guarda en ningún servidor.
   - Cada jugador tiene sus propios enemigos: los golpes de un compañero cercano
     también dañan a los tuyos.
   - Lo que llega de otros jugadores son datos no confiables: se validan y se acotan.
   ===================================================================== */
const OL={st:'off',why:'',lobby:null,room:null,fb:false,sala:'',peers:new Map(),pool:[],list:[],nLobby:0,conn:false,busy:false,
  sendT:0,minT:0,last:'',lastL:'',seq:{k:0,r:0,j:0,e:0},kv:[0,1,0,0],rv:[0,0,0],jv:[0],ev:[0,0],prev:{sw:0,spin:0,rl:0,jmp:0,hv:false},feed:[]};
const OL_MAX=8,OL_PUB='plaza';
const OL_EMO=['¡Hola!','¡Por aquí!','¡Ayuda!','¡Bien hecho!','¡Vamos!','¡Gracias!'];
const OL_COL=['#ff8a5a','#7dffb0','#c08aff','#ffd84a','#5ad8ff','#ff6fb0','#a0ff5a','#ffb347'];
const OL_KEYS=['n','sala','z','x','y','f','w','s','hp','mh','d','sh','wk','hv','cg','k','r','j','e','m'];

function olClean(s){s=String(s==null?'':s).replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g,'').replace(/\s+/g,' ').trim();return s.slice(0,16)||'Jugador'}
function olCode(s){return String(s==null?'':s).toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8)}
function olNick(){return olClean((SV&&SV.olNick)||NAME||'Jugador')}
function olZone(){if(!G||!G.L||!G.p||state==='title'||state==='victory'||state==='over'||state==='gameover')return 'menu';if(G.pvp)return 'pvp';return G.L.world?'valle':'c'+(G.lvl|0)}
function olZoneName(z){return z==='pvp'?'en la ARENA PvP':z==='valle'?'en el valle':/^c\d+$/.test(z)?'en el capítulo '+((+z.slice(1))+1):'en el menú'}
function olNum(v,lo,hi){return typeof v==='number'&&isFinite(v)?clamp(v,lo,hi):null}
function olRand(){const A='abcdefghjkmnpqrstuvwxyz23456789',b=new Uint8Array(4);try{crypto.getRandomValues(b)}catch(e){for(let i=0;i<4;i++)b[i]=Math.random()*256|0}let s='';for(const x of b)s+=A[x%A.length];return s}
function olColor(id){let h=0;for(const c of String(id))h=(h*31+c.charCodeAt(0))>>>0;return OL_COL[h%OL_COL.length]}
function olCount(){let n=0;for(const R of OL.peers.values())if(R.P)n++;return n}

/* ---------------- conexión ---------------- */
async function olInit(){
  if(OL.lobby)return OL.lobby;if(OL.busy)return null;
  const C=typeof window!=='undefined'?window.claude:null;
  let r=null;
  if(C&&typeof C.use==='function'){
    /* dentro de Claude: capacidad «room» */
    OL.tr='claude';OL.busy=true;OL.st='conectando';OL.why='';
    try{r=await C.use('room')}catch(e){r=null}
    OL.busy=false;
    if(!r){OL.st='nodisp';OL.why='Tu cuenta no puede conectarse a este juego dentro de Claude. Pide a la creadora que te invite y entra con tu cuenta de Claude, o abre el enlace público del juego.';return null}
  }else if(/^https?:$/.test(location.protocol)&&typeof wsrCreate==='function'){
    /* fuera de Claude: servidor de salas por WebSocket */
    OL.tr='ws';try{r=wsrCreate()}catch(e){r=null}
    if(!r){OL.st='nodisp';OL.why='No se pudo iniciar la conexión con el servidor de salas.';return null}
  }else{OL.st='nodisp';OL.why='Abre el juego desde su enlace web (https://…) para jugar online.';return null}
  OL.lobby=r;OL.st='lobby';
  try{r.onPeers(ch=>{try{olLobby(ch.peers)}catch(e){console.warn('online',e)}},olFail);r.onConnection(c=>{if(c&&OL.down)OL.quiet=performance.now()+15000;OL.down=!c;OL.conn=!!c},olFail)}catch(e){console.warn('online',e)}
  olPres(true);return r;
}
function olFail(e){
  const c=e&&e.code;if(!/^(revoked|not_granted|capability_disabled|capability_removed|transform_error|version)$/.test(c||''))return;
  olDrop();OL.lobby=null;OL.room=null;OL.sala='';OL.fb=false;OL.st='nodisp';
  OL.why=c==='version'?'Tu versión del juego no coincide con la del servidor. Recarga la página.':c==='revoked'?'Se retiró tu acceso a este juego.':OL.tr==='ws'?((e&&e.message)||'El servidor rechazó la conexión.'):'Tu cuenta no puede conectarse a este juego dentro de Claude. Pide a la creadora que te invite, o abre el enlace público del juego.';
}
function olWs(){return OL.tr==='ws'&&OL.lobby&&OL.lobby.status?OL.lobby.status():null}
function olLobby(ps){
  let n=0;const m=new Map();
  for(const p of ps){if(p.kind!=='viewer')continue;n++;if(p.sameTab)continue;const pr=p.presence||{},s=olCode(pr.sala);if(!s)continue;
    const o=m.get(s)||{code:s,n:0,names:[]};o.n++;if(o.names.length<3)o.names.push(olClean(pr.n));m.set(s,o)}
  OL.nLobby=n;OL.list=[...m.values()].sort((a,b)=>(b.code===OL_PUB)-(a.code===OL_PUB)||b.n-a.n).slice(0,6);
  if(OL.fb&&OL.sala)olPeers(ps);
}
async function olJoin(code){
  code=olCode(code);if(!code){uiToast('Ese código no es válido');return false}
  if(!await olInit())return false;
  if(OL.sala===code&&OL.st==='sala')return true;
  if(OL.sala)await olLeave(true);
  OL.st='uniendo';OL.sala=code;OL.fb=false;let rm=null;
  try{rm=await OL.lobby.join('senda-'+code)}catch(e){
    if(e&&e.code==='not_permitted')OL.fb=true;
    else{if(OL.sala===code){OL.st='lobby';OL.sala=''}const c=e&&e.code;
      uiToast(c==='room_full'?'La sala '+code.toUpperCase()+' está llena (máximo 4 jugadores)':c==='invalid_argument'?'Ese código no es válido':c==='limit_reached'?'Hay muchas salas abiertas: inténtalo en un momento':OL.tr==='ws'&&!OL.conn?'Sin conexión con el servidor: se reintentará solo':'No se pudo entrar a la sala; inténtalo otra vez',3.4);return false}}
  if(OL.sala!==code){if(rm)try{await rm.leave()}catch(e){}return false}
  OL.room=rm;OL.st='sala';OL.last='';OL.lastL='';OL.feed=[];
  if(rm)rm.onPeers(ch=>{if(OL.room===rm)try{olPeers(ch.peers)}catch(e){console.warn('online',e)}},()=>{if(OL.room===rm){olLeave(true);uiToast('Se perdió la conexión con la sala '+code.toUpperCase(),3)}});
  else olPeers(OL.lobby.peers());
  olWarm();olPres(true);sfx('select');uiToast((code===OL_PUB?'Sala pública PLAZA':'Sala '+code.toUpperCase())+': ¡ya estás online!',3);
  return true;
}
async function olLeave(quiet){
  const rm=OL.room;OL.room=null;OL.sala='';OL.fb=false;olDrop();if(OL.lobby)OL.st='lobby';OL.last='';OL.lastL='';
  if(rm)try{await rm.leave()}catch(e){}
  olPres(true);if(!quiet)uiToast('Saliste de la sala');
}
/* prepara de antemano los avatares de los compañeros (máx. 3): así no hay tirón cuando alguien entra en plena partida */
function olWarm(){try{if(typeof SCENE==='undefined'||!SCENE||!R3.ready)return;const need=Math.max(0,3-OL.peers.size-OL.pool.length);
  for(let i=0;i<need;i++){const h=mkHuman(SKINS.azul);for(const o of [h.root,h.sword,h.shield,h.cape,h.hat,h.ballFx])if(o)o.visible=false;OL.pool.push(h)}}catch(e){console.warn('online',e)}}
function olDrop(){for(const R of OL.peers.values()){olHide(R);if(R.h)OL.pool.push(R.h);R.h=null}OL.peers.clear()}

/* ---------------- envío (presencia) ---------------- */
function olState(){
  const o={};for(const k of OL_KEYS)o[k]=null;
  o.v=1;o.n=olNick();o.sala=OL.sala||null;o.z=olZone();
  o.pt=ptState();
  if(o.z==='menu'||!G||!G.p){o.tk=CO.tk;return o}
  const p=G.p,r1=x=>Math.round((x||0)*10)/10,r2=x=>Math.round((x||0)*100)/100;
  o.x=r1(p.x);o.y=r1(p.y);o.f=r2(p.face);o.w=typeof wpnKey==='function'?wpnKey():'espada';o.s=SKINS[SV.skin]?SV.skin:'azul';
  o.hp=Math.max(0,Math.round(p.hp||0));o.mh=Math.round(G.maxhp||12);o.d=p.dead?1:0;o.sh=p.shield?1:0;o.wk=p.swimK>.05?r1(p.swimK):0;
  o.hv=p.hv?1:0;o.cg=p.chg>0?1:0;o.k=OL.kv;o.r=OL.rv;o.j=OL.jv;o.e=OL.ev;o.m=OL.emo||null;
  Object.assign(o,coState());
  return o;
}
function olPres(force){
  const L=OL.lobby;if(!L)return;
  const tgt=OL.room||(OL.fb&&OL.sala?L:null),full=olState();
  if(tgt){const s=JSON.stringify(full);if(force||s!==OL.last){OL.last=s;full.tm=Math.round(performance.now());   /* hora del emisor: ordena las muestras al otro lado */
    if(OL.tr==='claude'){NETST.bo+=s.length;NETST.mo++}tgt.presence(full).catch(e=>{OL.lastErr=String(e&&e.message||e).slice(0,80)})}}
  if(tgt!==L){const lo={};for(const k of OL_KEYS)lo[k]=null;lo.v=1;lo.n=full.n;lo.sala=full.sala;const s=JSON.stringify(lo);if(force||s!==OL.lastL){OL.lastL=s;L.presence(lo).catch(()=>{})}}
}
/* acciones del jugador local: se detectan mirando su estado, sin tocar el combate */
function olWatch(){
  const p=G&&G.p;if(!p)return false;const P=OL.prev,r2=x=>Math.round((x||0)*100)/100;let act=false;
  if((p.sw||0)>P.sw+.05){OL.seq.k++;OL.kv=[OL.seq.k,clamp(p.combo|0,1,3),P.hv?1:0,r2(p.swDir!=null?p.swDir:p.face)];act=true}
  if((p.spin||0)>P.spin+.05){OL.seq.k++;OL.kv=[OL.seq.k,1,2,r2(p.face)];act=true}
  if((p.rl||0)>P.rl+.05){OL.seq.r++;OL.rv=[OL.seq.r,r2(p.rdx),r2(p.rdy)];act=true}
  if((p.jmp||0)>P.jmp+.05){OL.seq.j++;OL.jv=[OL.seq.j];act=true}
  P.sw=p.sw||0;P.spin=p.spin||0;P.rl=p.rl||0;P.jmp=p.jmp||0;P.hv=!!p.hv;
  return act;
}
function olEmote(i){
  i=clamp(i|0,0,OL_EMO.length-1);if(!OL.sala){uiToast('Entra a una sala para saludar');return}
  OL.seq.e++;OL.ev=[OL.seq.e,i];OL.minT=0;OL.sendT=0;olFeed(olNick()+' (tú): '+OL_EMO[i],'#cfd8ff');OL.meEmo=OL_EMO[i];OL.meEmoT=3;sfx('select');
}
function olFeed(s,c){OL.feed.push({s,c:c||'#fff',t:5});if(OL.feed.length>4)OL.feed.shift()}
/* se llama en cada update(): envía la presencia y aplica la ayuda de los compañeros */
function olPump(dt){
  if(OL.auto&&state==='title'&&UI.introDone&&!UI.panel){const c=OL.auto;OL.auto=null;olOpen();olJoin(c)}
  if(!OL.lobby)return;
  OL.minT-=dt;OL.sendT-=dt;
  const act=olWatch();
  if(act)OL.wantAct=true;   /* una acción sale en cuanto lo permite el límite de envíos */
  /* frecuencia según quién te ve: 12 Hz con compañeros en tu zona, 4 Hz si están en otra, 1 Hz si estás solo en la sala */
  if((OL.sendT<=0||OL.wantAct)&&OL.minT<=0){const near=G&&G.pvp||(typeof coGroupN==='function'&&coGroupN()>0),any=olCount()>0;OL.sendT=!OL.sala||near?1/12:any?1/4:1;OL.minT=.05;OL.wantAct=false;olPres(false)}
  /* la tecla Y abre la rueda de gestos (x_emote.js): «Saludar» sale elegido y envía también el «¡Hola!» de siempre */
  for(const f of OL.feed)f.t-=dt;OL.feed=OL.feed.filter(f=>f.t>0);if(OL.meEmoT>0)OL.meEmoT-=dt;
  try{coTick(dt)}catch(e){if(!CO.warn){CO.warn=1;console.warn('coop',e)}}
  try{ptTick(dt)}catch(e){if(!PT.warn){PT.warn=1;console.warn('grupo',e)}}
  try{tcTick(dt)}catch(e){if(!TC.warn){TC.warn=1;console.warn('equipo',e)}}
  if(OL.quiet&&performance.now()>OL.quiet){OL.quiet=0;const live=new Set((OL.room||OL.lobby).peers().map(p=>p.peer));for(const [k,R] of OL.peers)if(R.miss&&!live.has(k))olGone(k,R)}
  for(const R of OL.peers.values()){if(R.emoT>0)R.emoT-=dt;
    if(R.pend.length){for(const a of R.pend)a.t-=dt;for(const a of R.pend)if(a.t<=0&&state==='play'&&R.vis&&!coIn(R)&&!(G&&G.pvp))olAssist(R.q,a.c,a.kind);R.pend=R.pend.filter(a=>a.t>0)}}
}

/* ---------------- recepción ---------------- */
function olNew(peer){
  const q={net:true,wpn:'espada',x:0,y:0,r:5,face:0,hp:12,max:12,en:100,sw:0,swHit:true,swDir:0,combo:1,comboT:0,shield:false,rl:0,rlT:RLT,rdx:1,rdy:0,inv:0,flash:0,kx:0,ky:0,moving:false,dead:false,spin:0,jmp:0,chg:0,hv:null,swimK:0};
  q.an=newAn(q);
  return {peer,q,h:null,P:null,raw:null,name:'',named:false,col:olColor(peer),seq:{},tx:0,ty:0,vx:0,vy:0,tS:0,snap:true,emo:'',emoT:0,pend:[],vis:false,z:''};
}
function olPeers(ps){
  const seen=new Set();
  for(const p of ps){
    if(p.kind!=='viewer'||p.sameTab)continue;const pr=p.presence||{};
    if(OL.fb&&olCode(pr.sala)!==OL.sala)continue;
    seen.add(p.peer);let R=OL.peers.get(p.peer);
    if(!R){if(OL.peers.size>=24)continue;R=olNew(p.peer);OL.peers.set(p.peer,R)}
    if(R.raw!==pr){R.raw=pr;olRecv(R,pr)}
  }
  /* tras una reconexión, los demás van volviendo poco a poco: no se anuncian salidas falsas durante 15 s */
  const quiet=performance.now()<(OL.quiet||0);
  for(const [k,R] of OL.peers){if(seen.has(k)){R.miss=0;continue}if(quiet){R.miss=R.miss||performance.now();continue}olGone(k,R)}
}
function olGone(k,R){if(R.named)olFeed(R.name+' salió de la sala','#ffb08a');olHide(R);if(R.h)OL.pool.push(R.h);R.h=null;OL.peers.delete(k)
}
/* reloj de red: con la hora del emisor (tm) cada muestra se coloca en el tiempo en que ocurrió y se reproduce con un
   pequeño retraso que se adapta a la conexión (intervalo de envío + irregularidad medida), sin depender de cuándo llegó */
const olP90=a=>{if(!a.length)return 0;const s=a.slice().sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(s.length*.9))]};
function olClock(R,pr){
  const tm=olNum(pr.tm,0,1e11),now=performance.now();
  if(tm==null){R.tL=null;R.buf=null;return}
  const o=now-tm;
  if(R.om==null||o<R.om-4000||o-R.om>4000||(R.ltm!=null&&tm<R.ltm)){R.om=o;R.ivs=[];R.exs=[];R.ltm=null;R.buf=[]}
  else if(o<R.om)R.om=o;else R.om+=(o-R.om)*.002;
  if(R.ltm!=null){const iv=tm-R.ltm;if(iv>0&&iv<400){R.ivs.push(iv);if(R.ivs.length>16)R.ivs.shift()}}
  R.ltm=tm;R.exs.push(o-R.om);if(R.exs.length>40)R.exs.shift();
  R.dlT=clamp(olP90(R.ivs.length?R.ivs:[1000/12])+olP90(R.exs)+8,60,300);
  R.tL=tm+R.om;
}
/* muestra con hora: si llevaba un rato sin llegar nada (estaba quieto), se supone quieto hasta justo antes */
function olBuf(b,t,x,y,n){const L=b[b.length-1];if(L&&t<=L.t)return;if(L&&t-L.t>250)b.push({t:t-1000/12,x:L.x,y:L.y});b.push({t,x,y});if(b.length>n)b.shift()}
/* posición en el instante rt: interpola entre las dos muestras que lo rodean; si no hay una posterior, se queda en la última */
function olAt(b,rt){
  while(b.length>2&&b[1].t<=rt)b.shift();
  const a=b[0];if(rt<=a.t||b.length<2)return b.length<2?[b[0].x,b[0].y,0,0]:[a.x,a.y,0,0];
  const c=b[1];if(rt>c.t)return[c.x,c.y,0,0];
  const d=Math.max(1,c.t-a.t),f=(rt-a.t)/d;return[a.x+(c.x-a.x)*f,a.y+(c.y-a.y)*f,(c.x-a.x)/d*1000,(c.y-a.y)/d*1000];
}
function olRecv(R,pr){
  olClock(R,pr);
  {const now=performance.now();if(R.rxT){const d=now-R.rxT;if(d<3000){R.ia=R.ia?R.ia+(d-R.ia)*.1:d;R.iaj=(R.iaj||0)+(Math.abs(d-R.ia)-(R.iaj||0))*.1}}R.rxT=now}
  const P={n:olClean(pr.n),z:typeof pr.z==='string'?pr.z.slice(0,12):'menu',x:olNum(pr.x,-1e6,1e6),y:olNum(pr.y,-1e6,1e6),f:olNum(pr.f,-50,50)||0,
    w:typeof pr.w==='string'&&WPN[pr.w]?pr.w:'espada',s:typeof pr.s==='string'&&SKINS[pr.s]?pr.s:'azul',hp:olNum(pr.hp,0,999)||0,mh:olNum(pr.mh,1,999)||12,
    d:!!pr.d,sh:!!pr.sh,wk:olNum(pr.wk,0,1)||0,hv:!!pr.hv,cg:!!pr.cg};
  if(!pr.n)return;   /* presencia vacía (recién llegado o reconectando): se conserva lo último conocido */
  R.name=P.n;if(!R.named){R.named=true;olFeed('¡'+R.name+' entró a la sala!','#7dffb0');sfx('appear')}
  if(P.z!==R.z){R.z=P.z;R.snap=true;if(R.ivs)R.ivs.length=0}
  if(P.x!=null&&P.y!=null){const now=performance.now()/1000;
    if(R.tS&&!R.snap){const d=Math.max(.04,now-R.tS);let vx=(P.x-R.tx)/d,vy=(P.y-R.ty)/d;const v=Math.hypot(vx,vy);if(v>400){vx*=400/v;vy*=400/v}R.vx=vx;R.vy=vy}else{R.vx=0;R.vy=0}
    R.tx=P.x;R.ty=P.y;R.tS=now;
    if(R.tL!=null){const b=R.buf||(R.buf=[]);if(R.snap)b.length=0;olBuf(b,R.tL,P.x,P.y,16)}}
  const q=R.q,ar=(a,n)=>Array.isArray(a)&&a.length>=n&&olNum(a[0],0,1e9)!=null;
  /* gesto del compañero (y unirse si es de equipo y estoy cerca y libre) */
  if(ar(pr.m,2)&&typeof pr.m[1]==='string'){if(R.seq.m!==pr.m[0]){R.seq.m=pr.m[0];const id=pr.m[1].slice(0,12);if(EMO_BY[id]){q.emo=id;q.emoT=0;emoJoin(R,id)}}}else if(q.emo)q.emo=null;
  if(ar(pr.k,4)){if(R.seq.k!=null&&pr.k[0]!==R.seq.k){const c=clamp(olNum(pr.k[1],1,3)|0,1,3),kind=clamp(olNum(pr.k[2],0,2)|0,0,2),dir=olNum(pr.k[3],-50,50)||0;
      q.swDir=dir;q.face=dir;if(kind===2){q.spin=SPINT}else{q.combo=c;q.sw=.26;q.swHit=true}R.pend.push({t:kind===2?.12:.09,c,kind});if(R.pend.length>6)R.pend.shift()}R.seq.k=pr.k[0]}
  if(ar(pr.r,3)){if(R.seq.r!=null&&pr.r[0]!==R.seq.r){q.rl=RLT;q.rlT=RLT;q.rdx=olNum(pr.r[1],-1,1)||0;q.rdy=olNum(pr.r[2],-1,1)||0}R.seq.r=pr.r[0]}
  if(ar(pr.j,1)){if(R.seq.j!=null&&pr.j[0]!==R.seq.j)q.jmp=JMPT;R.seq.j=pr.j[0]}
  if(ar(pr.e,2)){if(R.seq.e!=null&&pr.e[0]!==R.seq.e){const s=OL_EMO[clamp(olNum(pr.e[1],0,9)|0,0,OL_EMO.length-1)];R.emo=s;R.emoT=3;olFeed(R.name+': '+s,R.col);sfx('select')}R.seq.e=pr.e[0]}
  R.P=P;
  try{coRecv(R,pr)}catch(e){if(!CO.warn){CO.warn=1;console.warn('coop',e)}}
  try{ptRecv(R,pr)}catch(e){if(!PT.warn){PT.warn=1;console.warn('grupo',e)}}
}
/* golpe de un compañero: daña a los enemigos de este jugador que estén a su alcance */
function olAssist(q,c,kind){
  if(!G||!G.enemies||!G.p)return;const p=G.p;if(hyp(q.x-p.x,q.y-p.y)>22*T)return;
  const w=WPN[q.wpn]||WPN.espada,F=(1+.25*upLv('filo'))*w.dmg*.8,heavy=kind===1,spin=kind===2;
  const dm=heavy?3.2:spin?1.5:c===3?2:1,reach=(heavy?32:spin?30:c===3?28:25)*w.reach,arc=spin?PI:Math.max(heavy?1.7:1.3,w.arc),kb=heavy?300:c===3?230:140,stm=heavy?2.6:1;
  for(const e of G.enemies){if(e.dead||e.spawnT>0||e.type==='imp')continue;const d=hyp(e.x-q.x,e.y-q.y),a=Math.atan2(e.y-q.y,e.x-q.x);
    if(d<reach+e.r&&(Math.abs(angD(a,q.swDir))<arc||d<e.r+7))hurtEnemy(e,dm*F,a,kb,false,stm)}
}

/* ---------------- 3D ---------------- */
function olHide(R){R.vis=false;const h=R.h;if(h)for(const o of [h.root,h.sword,h.shield,h.cape,h.hat,h.ballFx])if(o)o.visible=false}
function olStep(R,dt){
  if(R.cine){heroAnim(R.q,dt);return}   /* lo mueve la cinemática del combo de equipo */
  const q=R.q,P=R.P;let tx,ty,vx=R.vx,vy=R.vy,k=1-Math.exp(-dt*14);
  if(R.buf&&R.buf.length&&R.tL!=null){   /* búfer de interpolación con retraso adaptativo */
    const ms=dt*1000;R.dl=R.dl==null?(R.dlT||110):R.dl+clamp((R.dlT||110)-R.dl,-.1*ms,.05*ms);   /* baja hasta 10 % más rápido, sube 5 % */
    [tx,ty,vx,vy]=olAt(R.buf,performance.now()-R.dl);k=1-Math.exp(-dt*60);
  }else{const now=performance.now()/1000,age=Math.min(.25,now-R.tS);tx=R.tx+R.vx*age;ty=R.ty+R.vy*age}   /* compañero con versión antigua */
  if(R.snap||hyp(tx-q.x,ty-q.y)>14*T){q.x=tx;q.y=ty;if(q.an){q.an.px=tx;q.an.py=ty;q.an.vx=0;q.an.vy=0}R.snap=false}
  else{q.x+=(tx-q.x)*k;q.y+=(ty-q.y)*k}
  q.face=P.f;q.moving=Math.hypot(vx,vy)>6;if(q.emo){q.emoT+=dt;const E=EMO_BY[q.emo];if(!E||!E.loop&&q.emoT>E.d+.5)q.emo=null}
  q.sw=Math.max(0,q.sw-dt);q.rl=Math.max(0,q.rl-dt);q.jmp=Math.max(0,q.jmp-dt);q.spin=Math.max(0,q.spin-dt);
  q.shield=P.sh&&!P.d;q.dead=P.d;q.swimK=P.wk;q.swim=P.wk>.5;q.hv=P.hv?(q.hv||{t:.2,w:.4}):null;q.chg=P.cg?.3:0;q.wpn=P.w;q.hp=P.hp;q.max=P.mh;
  heroAnim(q,dt);
}
function olSync(dt){
  if(!OL.peers.size)return;
  const z=olZone(),ok=!!(G&&G.p&&typeof SCENE!=='undefined'&&SCENE)&&z!=='menu'&&state!=='title';
  let n=0;
  for(const R of OL.peers.values()){
    const P=R.P;
    if(!ok||!P||P.z!==z||P.x==null||n>=OL_MAX){if(R.vis||R.h)olHide(R);R.snap=true;continue}
    n++;olStep(R,dt);
    if(!R.h)R.h=OL.pool.pop()||mkHuman(SKINS[P.s]||SKINS.azul);
    if(R.h.sc!==SCENE||!R.h.root.parent)humanTo(R.h,SCENE);
    setSkin(R.h,SKINS[P.s]||SKINS.azul);
    syncHuman(R.h,R.q,dt,{});R.vis=true;
    if(state==='play')ringFx(R.q.x/T,.04,R.q.y/T,.42,R.col,.55);
  }
}

/* ---------------- HUD ---------------- */
const OL_TW=new Map();
function olTag(x,y,s,col,sz){
  ctx.font='bold '+sz+'px '+FNT;const ck=sz+'|'+s;let w=OL_TW.get(ck);if(w==null){w=Math.ceil(ctx.measureText(s).width)+14;if(OL_TW.size>200)OL_TW.clear();OL_TW.set(ck,w)}
  rr(x-w/2,y-sz*.8,w,sz*1.6,sz*.8);ctx.fillStyle='rgba(8,10,28,.74)';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=1.2;ctx.stroke();txt(s,x,y+1,sz,'#fff','center',false);
}
function olHUD(){
  if(!OL.sala)return;
  const n=olCount();
  txt('ONLINE · '+(OL.sala===OL_PUB?'PLAZA':'SALA '+OL.sala.toUpperCase())+' · '+(n+1)+(n?' jugadores':' jugador'),944,132,11,OL.conn||OL.fb?'#7dffb0':'#ffb08a','right');
  OL.feed.forEach((f,i)=>{ctx.globalAlpha=clamp(f.t,0,1);txt(f.s,944,288+i*16,11,f.c,'right');ctx.globalAlpha=1});
  if(!(state==='play'||state==='pause'||state==='cine'))return;
  if(OL.meEmoT>0&&G&&G.p){const s=proj(G.p.x/T,1.75,G.p.y/T);if(s){ctx.globalAlpha=clamp(OL.meEmoT,0,1);olTag(s[0],s[1],OL.meEmo,'#7db8ff',12);ctx.globalAlpha=1}}
  for(const R of OL.peers.values()){
    if(!R.vis)continue;const q=R.q,P=R.P,s=proj(q.x/T,1.55,q.y/T);
    if(s&&s[0]>-30&&s[0]<990&&s[1]>-20&&s[1]<560){
      olTag(s[0],s[1],R.name+(P.d?' · caído':''),R.col,10);
      const f=clamp(P.hp/P.mh,0,1);ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(s[0]-18,s[1]+10,36,3);ctx.fillStyle=f>.5?'#7dffa0':f>.25?'#ffd84a':'#ff7a7a';ctx.fillRect(s[0]-18,s[1]+10,36*f,3);
      if(R.emoT>0){ctx.globalAlpha=clamp(R.emoT,0,1);olTag(s[0],s[1]-22,R.emo,R.col,12);ctx.globalAlpha=1}
    }else if(G&&G.p&&state==='play'){
      /* flecha en el borde hacia el compañero que no se ve */
      const wx=q.x-G.p.x,wy=q.y-G.p.y,cc=Math.cos(CY),ss=Math.sin(CY),a=Math.atan2(ss*wx+cc*wy,cc*wx-ss*wy),ex=480+Math.cos(a)*420,ey=270+Math.sin(a)*220,dm=Math.round(hyp(wx,wy)/T);
      ctx.save();ctx.translate(ex,ey);ctx.rotate(a);ctx.fillStyle=R.col;ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-6,-6);ctx.lineTo(-6,6);ctx.closePath();ctx.fill();ctx.restore();
      txt(R.name+' · '+dm+' m',ex,ey+14,9,R.col,'center');
    }
  }
}

/* ---------------- panel ---------------- */
function olAsk(title,ph,val){return new Promise(ok=>{
  const o=domBox(title,'<input id="oi" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="16" style="width:100%;box-sizing:border-box;padding:12px;font-size:17px;border-radius:10px;border:1px solid #5ad8ff;background:#0b0a24;color:#fff"><div style="display:flex;gap:10px;margin-top:14px"><button id="ok" style="flex:1;padding:12px;font-size:16px;border-radius:10px;border:0;background:#ffd84a;color:#16123a;font-weight:700">ACEPTAR</button><button id="ox" style="flex:1;padding:12px;font-size:16px;border-radius:10px;border:1px solid #888;background:transparent;color:#fff">CANCELAR</button></div>');
  const i=o.querySelector('#oi');i.placeholder=ph||'';i.value=val||'';const done=v=>{o.remove();ok(v)};setTimeout(()=>{i.focus();i.select()},50);
  o.querySelector('#ok').onclick=()=>done(i.value);o.querySelector('#ox').onclick=()=>done(null);
  o.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')done(i.value);if(e.key==='Escape')done(null)},true);o.addEventListener('keyup',e=>e.stopPropagation(),true)})}
async function olAskCode(){const v=await olAsk('Escribe el código de la sala','Ej.: K7QM','');if(v!=null){if(!olCode(v))uiToast('Ese código no es válido');else olJoin(v)}}
async function olAskNick(){const v=await olAsk('Tu nombre en el modo online','Hasta 16 letras',olNick());if(v!=null){SV.olNick=olClean(v);saveSV();olPres(true);uiToast('Ahora te verán como '+SV.olNick)}}
function olCopy(){
  const c=OL.sala.toUpperCase(),link=OL.tr==='ws'?location.origin+location.pathname+'#sala-'+OL.sala:'';
  const s=link?'¡Únete a mi sala '+c+' en La Senda del Ingeniero! '+link:'¡Únete a mi sala '+c+' en La Senda del Ingeniero! Abre el juego → MODO ONLINE → UNIRSE CON CÓDIGO → '+c;
  try{navigator.clipboard.writeText(s).then(()=>uiToast('Invitación copiada: pégala en un mensaje',2.6),()=>uiToast('Código de la sala: '+c,3))}catch(e){uiToast('Código de la sala: '+c,3)}
}
function olOpen(){uiOpen('online');if(!OL.lobby&&!OL.busy)olInit()}
function drawOnline(){
  dim();panel(170,36,620,470);txt('MODO ONLINE',480,68,24,'#ffd84a','center',true,FSER);
  const back=()=>uiBtn('VOLVER  [ESC]',380,462,200,32,uiBack,{sz:12});
  const st=OL.st,line=(s,y,c,sz)=>wrap(s,560,sz||12).forEach((l,i)=>txt(l,480,y+i*16,sz||12,c||'#cfd8ff','center',false));
  if(st==='off'||st==='conectando'||(st==='lobby'&&!OL.lobby)){
    txt('Conectando'+'.'.repeat(1+((tt*3)|0)%3),480,200,16,'#cfd8ff','center');line('Buscando a las personas que tienen el juego abierto ahora mismo.',230,'#9fb4ff');back();return}
  if(st==='nodisp'){
    txt('Modo online no disponible',480,110,16,'#ffb08a','center');line(OL.why,138);
    line('Para jugar juntos: la creadora comparte el juego invitando a cada persona; cada una lo abre con su cuenta de Claude, entra en MODO ONLINE y se une con el código de la sala.',200,'#9fb4ff');
    uiBtn('REINTENTAR',330,300,300,38,()=>{OL.st='off';olInit()});back();return}
  const ws=olWs();
  if(ws&&!ws.conn&&!OL.sala){
    txt(ws.ever?'Conexión perdida con el servidor':'Conectando con el servidor de salas'+(ws.why?'':'.'.repeat(1+((tt*3)|0)%3)),480,150,16,ws.ever||ws.why?'#ffb08a':'#cfd8ff','center');
    if(ws.why||ws.ever)line((ws.why?ws.why+'. ':'')+(ws.retryIn>0?'Nuevo intento en '+ws.retryIn+' s.':'Reintentando…'),180,'#cfd8ff');
    line('Si sigue sin conectar, puede que el servidor esté apagado o que tu red bloquee la conexión.',230,'#8890a8',11);
    uiBtn('REINTENTAR AHORA',330,300,300,38,()=>{document.dispatchEvent(new Event('visibilitychange'))});back();return}
  txt('Tu nombre: '+olNick(),480,100,14,'#fff','center');
  txt((OL.nLobby||1)+(OL.nLobby===1?' persona conectada al juego':' personas conectadas al juego')+(OL.conn?'':' · reconectando'+(ws&&ws.retryIn?' en '+ws.retryIn+' s':'…')),480,120,11,OL.conn?'#7dffb0':'#ffb08a','center',false);
  if(st==='uniendo'){txt('Entrando a la sala '+OL.sala.toUpperCase()+'…',480,220,16,'#cfd8ff','center');back();return}
  if(!OL.sala){
    uiBtn('CREAR SALA PRIVADA',190,140,280,38,()=>olJoin(olRand()));
    uiBtn('UNIRSE CON CÓDIGO',490,140,280,38,olAskCode);
    const pub=OL.list.find(s=>s.code===OL_PUB);
    uiBtn('SALA PÚBLICA · PLAZA'+(pub?'  ('+pub.n+')':''),190,186,280,38,()=>olJoin(OL_PUB));
    uiBtn('CAMBIAR MI NOMBRE',490,186,280,38,olAskNick);
    txt('SALAS ABIERTAS AHORA',480,246,13,'#ffd84a','center');
    const L=OL.list.filter(s=>s.code!==OL_PUB).slice(0,4);
    if(!L.length)txt('Todavía no hay salas privadas abiertas. Crea una y comparte el código.',480,272,11,'#8890a8','center',false);
    L.forEach((s,i)=>uiBtn('',230,262+i*40,500,34,()=>olJoin(s.code),{draw:(bx,by,bw,bh)=>{txt('SALA '+s.code.toUpperCase(),bx+16,by+bh/2,14,'#fff','left');txt(s.n+(s.n===1?' jugador · ':' jugadores · ')+s.names.join(', '),bx+bw-14,by+bh/2,11,'#9fb4ff','right',false)}}));
    line(OL.tr==='ws'?'Máximo 4 jugadores por sala. Comparte el código o la invitación con enlace.':'Dentro de Claude, cada persona juega con su cuenta de Claude e invitada al juego. Sin cuenta, usa el enlace público del juego.',430,'#8890a8',10);
    back();return}
  txt(OL.sala===OL_PUB?'SALA PÚBLICA · PLAZA':'SALA  '+OL.sala.toUpperCase(),480,148,26,'#7dffb0','center',true,FSER);
  if(OL.sala!==OL_PUB)uiBtn('COPIAR INVITACIÓN',380,166,200,30,olCopy,{sz:12});
  const rows=[['Tú',olZoneName(olZone()),'#7db8ff']];for(const R of OL.peers.values())if(R.P)rows.push([R.name,olZoneName(R.P.z)+(R.P.d?' · caído':''),R.col]);
  rows.slice(0,5).forEach((r,i)=>{const y=214+i*17;ctx.fillStyle=r[2];ctx.beginPath();ctx.arc(320,y,4,0,PI*2);ctx.fill();txt(r[0],332,y,12,'#fff','left',false);txt(r[1],640,y,11,'#9fb4ff','right',false)});
  if(rows.length===1)txt('Esperando compañeros: comparte el código de la sala.',480,240,11,'#8890a8','center',false);
  uiBtn(PT.stage==='off'?(ptInvites().length?'JUGAR JUNTOS  · ¡INVITACIÓN!':'JUGAR JUNTOS'):ptOn()?'JUGAR JUNTOS · EN MARCHA':'JUGAR JUNTOS · GRUPO',270,334,200,30,ptOpen,{sz:11});
  uiBtn('PARTIDAS ONLINE',490,334,200,30,()=>uiOpen('oslots'),{sz:12});
  OL_EMO.forEach((s,i)=>uiBtn(s,182+i*100,372,96,30,()=>olEmote(i),{sz:11}));
  uiBtn('SALIR DE LA SALA',380,428,200,28,()=>olLeave(),{sz:12});
  coPanelBtns();
  txt('JUGAR JUNTOS: toda la historia en grupo · En la arena, todos contra todos · Tecla Y: gestos y saludos',480,416,9,'#8890a8','center',false);
  back();
}

/* invitación con enlace: …#sala-abcd entra directo a esa sala al abrir el juego */
try{const m=/^#sala-([a-z0-9]{1,8})$/i.exec(location.hash||'');if(m)OL.auto=olCode(m[1])}catch(e){}
