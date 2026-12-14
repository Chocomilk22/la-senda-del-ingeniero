/* =====================================================================
   ONLINE · CAPÍTULOS EN COOPERATIVO Y ARENA PvP
   COOPERATIVO (jugadores de la misma sala en el mismo capítulo):
   - Uno hace de anfitrión (quien llegó primero al capítulo): simula los enemigos,
     los proyectiles enemigos, los objetos del capítulo y la puerta.
   - Los demás ven esos mismos enemigos (llegan unas 12 veces por segundo) y sus
     golpes se envían al anfitrión, que los aplica. Todos pelean contra los mismos.
   - Si el anfitrión se va, el siguiente toma el relevo con el estado que ya tenía.
   - Caer en combate no es el final: 20 s en el suelo; un compañero cerca
     mantiene ENTER / Ⓐ / ACCIÓN para reanimarte. Si nadie llega, reapareces.
   - Al terminar, cada jugador se lleva el capítulo completo y su oro.
   ARENA PvP (aparte de la partida): todos contra todos, 3 vidas, por rondas.
   - Cada jugador decide si su golpe acertó a otro y se lo avisa; quien recibe
     el golpe aplica el daño con su escudo y su voltereta (no se puede "forzar").
   Todo viaja como presencia del modo online: el servidor de salas no cambia.
   Lo que llega de otros jugadores se valida y se acota.
   ===================================================================== */
const CO={tk:(Math.random()*2e9|0)+1,z:'',zt:0,role:'solo',host:null,
  hs:0,hits:[],cs:0,cgets:[],rs:0,rvs:[],ks:0,kills:[],nid:1,net:false,
  killed:new Set(),seenK:new Set(),pseen:new Set(),tkSig:'',gotMask:0,door:false,
  rvR:null,rvT:0,lives:3,round:0,pk:[],pks:0,ph:[],phs:0,lastBy:null,lastByT:0,kills2:0,respT:0,ending:0,winner:'',pse:new Map(),warn:0};
const CO_TC={ev:'e',ta:'t',es:'s',dd:'d',boss:'B',imp:'I'},CO_CT={e:'ev',t:'ta',s:'es',d:'dd',B:'boss',I:'imp'};
const CO_DOWN=20,CO_RES=3,CO_LIVES=3;
let ARENA_LV=-1;

function coChap(z){return /^c\d+$/.test(z||'')||(z==='valle'&&ptOn())}
function coPeers(){const z=CO.z,L=[],g=ptOn();for(const R of OL.peers.values())if(R.P&&R.tk&&R.P.z===z&&(!g||(R.pt&&R.pt.i===PT.id)))L.push(R);return L}
function coGroupN(){return OL.sala&&coChap(CO.z)?coPeers().length:0}
function coIn(R){return !!(R&&R.tk&&R.P&&coChap(CO.z)&&R.P.z===CO.z&&(!ptOn()||(R.pt&&R.pt.i===PT.id)))}
function coN(v,lo,hi){return olNum(v,lo,hi)}
function coPush(list,o,max){list.push(o);if(list.length>max)list.shift()}

/* ---------------- quién es anfitrión ---------------- */
function coTick(dt){
  const now=performance.now();coZoneSync();const z=CO.z;
  if(G&&G.pvp&&state!=='title')coPvpTick(dt);
  if(!OL.sala||!coChap(z)||!G||!G.p){if(CO.role!=='solo')coSolo();return}
  const ps=coPeers();
  if(!ps.length){if(CO.role!=='solo')coSolo();coReviveScan(dt,ps);return}
  let host=null,best=CO.zt,bt=CO.tk;
  const LR=ptOn()?(ptLead()?'me':ptLeadR()):null;   /* en el grupo, el anfitrión del grupo simula a los enemigos */
  if(LR==='me')host=null;else if(LR&&ps.includes(LR))host=LR;
  else for(const R of ps){const s=R.cs||now;if(s<best-250||(Math.abs(s-best)<=250&&R.tk<bt)){best=s;bt=R.tk;host=R}}
  if(!host){if(CO.role==='guest')coPromote();CO.role='host';CO.host=null}
  else{if(CO.role!=='guest'){CO.role='guest';CO.door=false;if(!ptOn())msg(host.name+' es el anfitrión del capítulo: peleáis contra los mismos enemigos',3)}else if(CO.host&&CO.host!==host){CO.killed.clear();CO.tkSig=''}CO.host=host}
  coReviveScan(dt,ps);
}
function coZoneReset(){CO.role='solo';CO.host=null;CO.tkSig='';CO.gotMask=0;CO.door=false;CO.killed.clear();CO.pseen.clear();CO.rvR=null;CO.rvT=0}
function coSolo(){if(CO.role==='guest')coPromote();CO.role='solo';CO.host=null}
/* un invitado pasa a simular los enemigos que ya veía */
function coPromote(){if(!G||!G.enemies)return;CO.nid=1+Math.max(CO.nid,0,...G.enemies.map(e=>e.nid||0),...CO.killed);for(const e of G.enemies){if(!e.mir)continue;e.mir=false;e.tx=null;e.bf=null;if(e.cd==null)e.cd=1;if(!e.st)e.st='a'}}

/* ---------------- envío ---------------- */
function coZoneSync(){const z=olZone();if(z!==CO.z){CO.z=z;CO.zt=performance.now();coZoneReset()}}
function coState(){
  coZoneSync();const o={tk:CO.tk,za:Math.round((performance.now()-CO.zt)/100)/10};
  if(!G||!G.p)return o;
  const p=G.p;if(p.downT>0)o.dw=Math.ceil(p.downT);
  if(CO.rvs.length)o.rv=CO.rvs;
  if(G.pvp){o.pl=CO.lives;o.pr=CO.round;o.pK=CO.kills2;if(CO.ph.length)o.ph=CO.ph;if(CO.pk.length)o.pk=CO.pk;return o}
  if(!coChap(CO.z))return o;
  tcState(o);
  if(CO.role==='guest'){if(CO.hits.length)o.ch=CO.hits;if(CO.cgets.length)o.cg=CO.cgets}
  else if(CO.role==='host'){o.co=coSnap();tcSnap(o.co)}
  return o;
}
function coSnap(){
  const ps=coPeers(),pl=[G.p,...ps.map(R=>R.q)],lim=OL.tr==='claude'?14:26,plim=OL.tr==='claude'?6:14,r1=v=>Math.round(v);
  const near=e=>{let d=1e9;for(const q of pl)d=Math.min(d,hyp(q.x-e.x,q.y-e.y));return d};
  const es=G.enemies.filter(e=>!e.dead&&!e.pvp&&!e.loc&&CO_TC[e.type]).map(e=>[e,near(e)]).filter(a=>a[1]<34*T||a[0].type==='boss'||a[0].type==='imp').sort((a,b)=>a[1]-b[1]).slice(0,lim);
  const E=es.map(([e])=>{if(!e.nid)e.nid=CO.nid++;const fl=(e.shield?1:0)|(e.ph2?2:0)|(e.spawnT>0?4:0)|(e.elite?8:0)|(e.stunT>0?16:0)|(e.night?32:0)|(e.stunned?64:0)|(e.kd>0?128:0);
    return [e.nid,CO_TC[e.type],r1(e.x),r1(e.y),Math.round(e.hp*10),Math.round(e.max),Math.round((e.face||0)*100),String(e.st||'a').slice(0,6),fl,r1(e.r),String(e.mode||'').slice(0,6)]});
  const P=[];for(const q of G.projs){if(q.dead||q.from!=='e')continue;if(!q.nid)q.nid=CO.nid++;if(P.length>=plim)break;
    P.push([q.nid,r1(q.x),r1(q.y),r1(q.vx),r1(q.vy),Math.round((q.r||3)*10),Math.round((q.dmg||1)*10),String(q.c||'#ff4466').slice(0,9),Math.round((q.l||1)*10),String(q.kind||'').slice(0,8),q.home?Math.round(q.home*10):0])}
  let m=0;G.tokens.forEach((t,i)=>{if(t.got)m|=1<<i});
  return {l:G.lvl|0,z:CO.z,e:E,p:P,t:G.tokens.slice(0,12).map(t=>[r1(t.x),r1(t.y)]),g:m,d:G.doorOpen?1:0,k:CO.kills,h:CO.tk};
}
/* golpe de un invitado a un enemigo compartido: efecto inmediato y aviso al anfitrión */
function coHitSend(e,d,a,kb,pierce,stm){
  e.flash=.12;e.hp=Math.max(.05,e.hp-d);e.ha=a;hitReact(e,d,a,kb);
  for(let i=0;i<7;i++)part(e.x+Math.cos(a)*e.r*.4,e.y+Math.sin(a)*e.r*.4,i%2?'#fff2c0':'#ffffff',150);
  fl(e.x,e.y-e.r-4,'-'+(d%1?d.toFixed(1):d),'#fff');sfxAt('hit',e.x,e.y);G.hitstop=.05;G.shk=Math.max(G.shk,3);
  const p=G.p;G.streak++;G.streakT=3;p.en=Math.min(100,p.en+2);furyAdd(4);
  coPush(CO.hits,[++CO.hs,e.nid,Math.round(d*10),Math.round(a*100),Math.round(kb||0),pierce?1:0,Math.round((stm||1)*10)],16);
}
function coKilled(e){if(CO.role!=='host'||!e.nid)return;coPush(CO.kills,[++CO.ks,e.nid,e.val|0],12)}

/* ---------------- recepción ---------------- */
function coRecv(R,pr){
  const tk=coN(pr.tk,1,4e9);if(!tk){R.tk=0;return}
  if(R.tk!==tk){R.tk=tk;R.last=null}
  tcRecv(R,pr);
  const za=coN(pr.za,0,1e7)||0,est=performance.now()-za*1000;if(R.P&&(R.zc!==R.P.z||Math.abs(est-(R.cs||0))>1500)){R.zc=R.P.z;R.cs=est}
  R.dw=coN(pr.dw,0,99)||0;R.pl=coN(pr.pl,0,9);R.pr=coN(pr.pr,0,1e6)||0;R.pK=coN(pr.pK,0,9999)||0;
  const L=(a,n)=>Array.isArray(a)?a.filter(x=>Array.isArray(x)&&x.length>=n&&coN(x[0],0,1e9)!=null).slice(-24):[];
  const ev={h:L(pr.ch,7),c:L(pr.cg,2),r:L(pr.rv,2),p:L(pr.ph,5),k:L(pr.pk,2)};
  if(!R.last){R.last={};for(const k in ev)R.last[k]=ev[k].reduce((m,x)=>Math.max(m,x[0]),0)}
  const fresh=k=>{const Lk=ev[k];if(!Lk.length)return[];const mx=Math.max(...Lk.map(x=>x[0]));if(mx<R.last[k]-100)R.last[k]=0;const o=Lk.filter(x=>x[0]>R.last[k]);R.last[k]=Math.max(R.last[k],mx);return o};
  /* reanimaciones dirigidas a mí */
  for(const x of fresh('r')){if(CO.role==='host')tcAdd(10);if(x[1]===CO.tk&&G&&G.p&&G.p.downT>0)coRevive(R)}
  /* PvP: golpes y derribos */
  const ph=fresh('p'),pk=fresh('k');
  if(G&&G.pvp&&R.P&&R.P.z==='pvp'){
    for(const x of ph)if(x[1]===CO.tk)coPvpTake(R,(coN(x[2],1,99)||10)/10);
    for(const x of pk)if(x[1]===CO.tk){CO.kills2++;banner('¡DERRIBASTE A '+R.name.toUpperCase()+'!','#ffd84a',2);sfx('kill');addScore(500)}
  }
  /* cooperativo */
  const hits=fresh('h'),gets=fresh('c');
  if(!G||!G.p||!coIn(R))return;
  if(CO.role==='host'){
    CO.net=true;CO.hitBy=R.tk;try{for(const x of hits){const e=G.enemies.find(o=>o.nid===x[1]&&!o.dead);if(!e)continue;
      hurtEnemy(e,clamp((coN(x[2],0,999)||0)/10,0,40),(coN(x[3],-700,700)||0)/100,clamp(coN(x[4],0,900)||0,0,900),!!x[5],clamp((coN(x[6],0,99)||10)/10,0,6))}}finally{CO.net=false;CO.hitBy=null}
    for(const x of gets){const i=coN(x[1],0,11);if(i!=null&&G.tokens[i]&&!G.tokens[i].got)coTake(i,R)}
  }else if(CO.role==='guest'&&CO.host===R&&pr.co&&typeof pr.co==='object')coApply(R,pr.co);
}
function coApply(R,co){
  if(typeof co.z==='string'?co.z!==CO.z:coN(co.l,0,99)!==(G.lvl|0))return;if(G.pvp||(G.L.world&&!ptOn()))return;
  try{tcApply(R,co)}catch(x){console.warn('equipo',x)}
  const now=performance.now(),hk=(coN(co.h,0,4e9)||0)+':';
  /* objetos del capítulo */
  const ts=Array.isArray(co.t)?co.t.filter(a=>Array.isArray(a)&&a.length>=2).slice(0,12):[];
  const sig=ts.map(a=>a.join(',')).join('|');
  let adopt=false;if(sig!==CO.tkSig){adopt=true;CO.tkSig=sig;const old=G.tokens;G.tokens=ts.map((a,i)=>({x:coN(a[0],0,1e5)||0,y:coN(a[1],0,1e5)||0,got:false,ph:(old[i]&&old[i].ph)||Math.random()*6}));G.tn=G.tokens.length;G.got=0;CO.gotMask=0}
  const m=coN(co.g,0,1e5)|0;
  G.tokens.forEach((t,i)=>{if((m>>i&1)&&!t.got){t.got=true;t.pend=false;G.got++;if(!adopt)coTokenFx(t)}});CO.gotMask=m;
  if(co.d&&!G.doorOpen){G.doorOpen=true;sfx('door');msg('¡La salida está abierta! Cada uno sale por la puerta para completar el capítulo',3.4)}
  /* derribos confirmados por el anfitrión */
  const K=Array.isArray(co.k)?co.k:[];
  for(const x of K){if(!Array.isArray(x))continue;const key=hk+x[0];if(CO.seenK.has(key))continue;CO.seenK.add(key);if(CO.seenK.size>400)CO.seenK.clear();
    const nid=coN(x[1],0,1e9);CO.killed.add(nid);const e=G.enemies.find(o=>o.nid===nid&&!o.dead);if(e)coKillFx(e,coN(x[2],0,1e5)||0)}
  /* enemigos */
  const seen=new Set(),E=Array.isArray(co.e)?co.e:[];
  for(const a of E){
    if(!Array.isArray(a)||a.length<10)continue;
    const nid=coN(a[0],1,1e9),type=CO_CT[a[1]],x=coN(a[2],-1e5,1e5),y=coN(a[3],-1e5,1e5);if(!nid||!type||x==null||y==null||CO.killed.has(nid))continue;
    let e=G.enemies.find(o=>o.nid===nid&&!o.dead);
    if(!e){
      if(type==='boss'||type==='imp'){e=G.enemies.find(o=>o.type===type&&!o.dead&&!o.nid);if(!e){e=type==='boss'?mkBoss(G.L.bcfg):mkImp(G.L.bcfg);G.enemies.push(e)}}
      else{e=mk(type,x,y);G.enemies.push(e)}
      if(a[8]&32&&!e.night&&typeof nightify==='function')nightify(e);
      e.nid=nid;e.x=x;e.y=y;e.tx=x;e.ty=y;e.vx=0;e.vy=0;e.ts=now;e.bf=R.tL!=null?[{t:R.tL,x,y}]:null;
    }else{const dt=Math.max(.04,(now-(e.ts||now))/1000);let vx=(x-(e.tx==null?e.x:e.tx))/dt,vy=(y-(e.ty==null?e.y:e.ty))/dt;const v=hyp(vx,vy);if(v>420){vx*=420/v;vy*=420/v}e.vx=vx;e.vy=vy;e.tx=x;e.ty=y;e.ts=now;if(R.tL!=null)olBuf(e.bf||(e.bf=[]),R.tL,x,y,12);else e.bf=null}
    e.mir=true;{const nh=Math.max(.05,(coN(a[4],0,1e6)||0)/10),kd=!!(a[8]&128);   /* reacciones de golpes que no son míos */
      if(e.hp!=null&&nh<e.hp-.05&&!(e.rt>0))hitReact(e,e.hp-nh,e.ha!=null?e.ha:0,kd?420:0);else if(kd&&e.rk!=='derribo')hitReact(e,1,e.ha||0,420);e.hp=nh}e.max=Math.max(1,coN(a[5],1,1e5)||e.max);e.face=(coN(a[6],-700,700)||0)/100;e.st=typeof a[7]==='string'?a[7].slice(0,6):'a';
    const fl=coN(a[8],0,255)|0;e.shield=!!(fl&1);e.ph2=!!(fl&2);e.spawnT=fl&4?.3:0;e.elite=!!(fl&8);e.stunT=fl&16?.3:0;e.stunned=!!(fl&64);e.r=clamp(coN(a[9],2,60)||e.r,2,60);if(typeof a[10]==='string'&&a[10])e.mode=a[10].slice(0,6);
    seen.add(nid);
  }
  for(const e of G.enemies)if(!e.dead&&!e.loc&&!seen.has(e.nid))e.dead=true;   /* fuera de alcance o propios del invitado */
  /* proyectiles enemigos: cada uno los simula y comprueba contra su propio personaje */
  for(const a of Array.isArray(co.p)?co.p:[]){
    if(!Array.isArray(a)||a.length<9)continue;const key=hk+a[0];if(CO.pseen.has(key))continue;CO.pseen.add(key);if(CO.pseen.size>600)CO.pseen.clear();
    const x=coN(a[1],-1e5,1e5),y=coN(a[2],-1e5,1e5),vx=coN(a[3],-900,900),vy=coN(a[4],-900,900);if(x==null||y==null||vx==null||vy==null)continue;
    const c=typeof a[7]==='string'&&/^#[0-9a-f]{3,8}$/i.test(a[7])?a[7]:'#ff4466';
    G.projs.push({from:'e',x,y,vx,vy,r:clamp((coN(a[5],1,200)||30)/10,1,20),dmg:clamp((coN(a[6],1,90)||10)/10,.5,9),kind:typeof a[9]==='string'?a[9].slice(0,8):'estres',c,l:clamp((coN(a[8],1,100)||10)/10,.1,10),dead:false,home:clamp((coN(a[10],0,90)||0)/10,0,9),nid:-1});
  }
}
function coTokenFx(t){const L=G.L;if(L.mult)G.capital=Math.round(G.capital*L.mult+300);else G.capital+=L.tv;const v=addScore(500);earn(60+30*G.lvl);fl(t.x,t.y-12,'+'+v,'#7dffb0');ring(t.x,t.y,40,'#ffe27a');sfx('get');checkMeta();msg(L.tok+' '+G.got+'/'+G.tn,2.2)}
function coKillFx(e,val){
  e.dead=true;const boss=e.type==='boss'||e.type==='imp',col=e.type==='ev'?'#38e8ff':e.type==='ta'?'#ffd84a':e.type==='es'?'#ff3b5c':e.type==='dd'?'#b9a8e8':'#b58cff';
  G.corpses.push({x:e.x,y:e.y,t:0,c:col,r:Math.max(.35,e.r/T*1.5)});for(let i=0;i<(boss?80:18);i++)part(e.x,e.y,col,boss?160:90);ring(e.x,e.y,boss?110:24,col);sfxAt('kill',e.x,e.y);
  const v=addScore(val||e.val||100);fl(e.x,e.y-10,'+'+v,'#ffd84a');try{plusKill(e)}catch(x){}
  if(G.L&&G.L.world){try{questKill(e)}catch(x){}try{avDrop(e)}catch(x){}}
  if(boss){G.endT=3.4;G.endFn=G.L.boss==='final'?'epi':'clear';G.endX=e.x;G.endY=e.y;G.hitstop=.25;G.p.inv=99;G.projs=[];G.p.lock=null;if(G.p.downT>0)coRevive(null);
    for(const o of G.enemies)if(o!==e)o.dead=true;shockAt(e.x,e.y,1.6);sfx('nova');msg((G.L.bcfg&&G.L.bcfg.win)||'¡Venciste juntos a tu mayor miedo!',3)}
}
/* invitado: los enemigos se mueven según el anfitrión; el daño por contacto se comprueba aquí */
function coMirror(edt,dt){
  const p=G.p,now=performance.now();
  for(const e of G.enemies){
    if(e.dead||e.pvp||e.loc)continue;e.flash=Math.max(0,(e.flash||0)-dt);e.t=(e.t||0)+edt;if(e.spawnT>0)e.spawnT-=dt;if(e.stunT>0)e.stunT-=edt;
    if(e.bf&&e.bf.length){const H=CO.host,[tx,ty,vx,vy]=olAt(e.bf,now-(H&&H.dl||110));   /* mismo búfer y retraso que el anfitrión */
      if(hyp(tx-e.x,ty-e.y)>6*T){e.x=tx;e.y=ty}else{const k=1-Math.exp(-dt*60);e.x+=(tx-e.x)*k;e.y+=(ty-e.y)*k}e.moving=hyp(vx,vy)>8}
    else if(e.tx!=null){const age=Math.min(.2,(now-e.ts)/1000),tx=e.tx+e.vx*age,ty=e.ty+e.vy*age;
      if(hyp(tx-e.x,ty-e.y)>6*T){e.x=tx;e.y=ty}else{const k=1-Math.exp(-dt*12);e.x+=(tx-e.x)*k;e.y+=(ty-e.y)*k}e.moving=hyp(e.vx,e.vy)>8}
    if(p.dead||e.spawnT>0)continue;const d=hyp(p.x-e.x,p.y-e.y);
    if(!(e.type==='ta'&&e.st==='s')&&!(e.type==='dd'&&e.st==='v')&&!(e.type==='imp'&&e.st!=='dash')&&d<p.r+e.r-1){const dm=e.type==='boss'?2:(e.type==='ta'&&e.st==='c'?2:1);hurtPlayer(dm,e.x,e.y,e.kind,e)}
    if(e.type==='es'&&d<50){p.en=Math.max(0,p.en-16*edt);if(p.en<=0){e.burn=(e.burn||0)+edt;if(e.burn>1.4){e.burn=0;hurtPlayer(1,e.x,e.y,'estres',e)}}}
  }
  G.enemies=G.enemies.filter(e=>!e.dead);
}
/* los enemigos comunes también persiguen a los compañeros online */
function coTargets(){return CO.role==='host'?coPeers().filter(R=>R.vis&&!R.P.d).map(R=>R.q):[]}

/* ---------------- objetos del capítulo ---------------- */
function coTokens(){
  if(!G||!G.L||G.L.world||G.pvp||!coChap(CO.z))return false;
  const p=G.p;if(p.dead)return CO.role!=='solo';
  if(CO.role==='guest'){
    G.tokens.forEach((t,i)=>{if(t.got||t.pend||hyp(t.x-p.x,t.y-p.y)>=12)return;t.pend=true;coPush(CO.cgets,[++CO.cs,i],8);sfx('select');ring(t.x,t.y,26,'#ffe27a')});
    return true;
  }
  if(CO.role!=='host')return false;
  for(let i=0;i<G.tokens.length;i++){const t=G.tokens[i];if(!t.got&&hyp(t.x-p.x,t.y-p.y)<12){coTake(i,null);break}}
  return true;
}
function coTake(i,R){
  const t=G.tokens[i],L=G.L;if(!t||t.got)return;t.got=true;G.got++;
  if(L.mult)G.capital=Math.round(G.capital*L.mult+300);else G.capital+=L.tv;
  const v=addScore(500);earn(60+30*G.lvl);fl(t.x,t.y-12,'+'+v,'#7dffb0');ring(t.x,t.y,40,'#ffe27a');sfx('get');checkMeta();
  const w=L.waves[G.got-1];
  if(w){spawnGroup(w,false);G.hadWave=true;banner('¡EMBOSCADA DE HÁBITOS!','#ff8aa0');sfx('spawn');G.shk=Math.max(G.shk,5)}
  msg((R?R.name+' consiguió: ':'')+L.tok+' '+G.got+'/'+G.tn,2.4);
}

/* ---------------- caer y reanimar ---------------- */
function coDie(kind){
  if(!G||!G.p)return false;const p=G.p;
  if(G.pvp){
    CO.lives=Math.max(0,CO.lives-1);p.dead=true;p.hp=0;CO.respT=CO_RES;sfx('over');G.shk=8;
    const by=CO.lastBy&&performance.now()-CO.lastByT<6000?CO.lastBy:null;if(by&&by.tk)coPush(CO.pk,[++CO.pks,by.tk],6);
    banner(CO.lives>0?'¡DERRIBADO! · '+CO.lives+(CO.lives===1?' vida':' vidas'):'¡ELIMINADO!','#ff8aa0',2.2);
    if(by)olFeed(by.name+' te derribó',by.col);
    return true;
  }
  if(!coChap(CO.z)||!coGroupN())return false;
  p.dead=true;p.hp=0;p.downT=CO_DOWN;p.lock=null;sfx('over');G.shk=8;
  msg('¡Caíste! Un compañero puede reanimarte acercándose y manteniendo ENTER',3.4);
  return true;
}
function coDownTick(dt){
  const p=G.p;
  if(G.pvp){if(CO.lives>0){CO.respT-=dt;if(CO.respT<=0)coPvpSpawn()}return}
  p.downT-=dt;p.kx*=.9;p.ky*=.9;
  if(p.downT<=0){
    /* nadie llegó a tiempo: reaparece al inicio del capítulo con media vida */
    if(G.L.world){const [x,y]=freeNear(VILLAGE.x+4.5,VILLAGE.y+.5);p.x=x*T;p.y=y*T}
    else{const f=G.free[0]||[2,G.h>>1];p.x=(2+.5)*T;p.y=((G.h>>1)+.5)*T;if(blocked(p.x,p.y,5)){p.x=(f[0]+.5)*T;p.y=(f[1]+.5)*T}}
    G.c3={x:p.x,y:p.y,vx:0,vy:0};coRevive(null,true);
  }
}
function coRevive(R,alone){
  const p=G.p;p.dead=false;p.downT=0;p.hp=Math.max(2,Math.ceil(G.maxhp/2));p.inv=2;p.flash=.3;if(p.an)p.an.dt=0;
  ring(p.x,p.y,40,'#7dffb0');shockAt(p.x,p.y,.7);sfx('heart');
  msg(R?R.name+' te reanimó':alone?(G.L.world?'Volviste a la aldea':'Volviste al inicio del capítulo'):'¡De pie!',2.6);
}
function coReviveScan(dt,ps){
  CO.rvR=null;const p=G&&G.p;if(!p||p.dead||state!=='play'||!ps.length){CO.rvT=0;return}
  let b=null,bd=30;for(const R of ps)if(R.vis&&R.P.d&&R.dw>0){const d=hyp(R.q.x-p.x,R.q.y-p.y);if(d<bd){bd=d;b=R}}
  CO.rvR=b;if(!b){CO.rvT=0;return}
  if(keys.Enter){CO.rvT+=dt;if(Math.random()<dt*20)part(b.q.x,b.q.y,'#7dffb0',50);if(CO.rvT>=1.4){CO.rvT=0;coPush(CO.rvs,[++CO.rs,b.tk],6);if(CO.role==='host')tcAdd(10);ring(b.q.x,b.q.y,36,'#7dffb0');sfx('heart');olFeed('Reanimaste a '+b.name,'#7dffb0')}}
  else CO.rvT=Math.max(0,CO.rvT-dt*2);
}

/* ---------------- ARENA PvP ---------------- */
function coArenaLv(){if(ARENA_LV<0)ARENA_LV=Math.max(0,LV.findIndex(l=>l.boss&&!/^(imp|perf|final)$/.test(l.boss)));return ARENA_LV}
function coArena(){
  if(!OL.sala){uiToast('Entra a una sala para ir a la arena');return}
  if(!G||!G.p||!G.L){uiToast('Empieza o carga una partida primero',2.6);return}
  if(CINE)cineEnd();UI.panel=null;state='play';
  G.noIntro=true;startLevel(coArenaLv());state='play';
  G.pvp={t:0};G.enemies=[];G.tokens=[];G.tn=0;G.got=0;G.items=[];G.grass.forEach(g=>g.cut=true);G.doorOpen=false;
  let r=0;for(const R of OL.peers.values())if(R.P&&R.P.z==='pvp')r=Math.max(r,R.pr||0);
  CO.round=r;CO.lives=CO_LIVES;CO.kills2=0;CO.ending=0;CO.winner='';CO.pse.clear();
  coPvpSpawn();banner('ARENA PvP','#ff8aa0',2.4);msg('Todos contra todos · '+CO_LIVES+' vidas · gana quien quede en pie',3.4);sfx('reveal');
}
function coArenaExit(){if(!G||!G.pvp)return;UI.panel=null;state='play';G.pvp=null;for(const e of CO.pse.values())e.dead=true;CO.pse.clear();enterWorld({});}
function coPvpSpawn(){
  const p=G.p;let best=null,bd=-1;
  for(let k=0;k<40;k++){const f=G.free[(Math.random()*G.free.length)|0];if(!f)break;const x=(f[0]+.5)*T,y=(f[1]+.5)*T;let d=1e9;for(const R of OL.peers.values())if(R.vis)d=Math.min(d,hyp(R.q.x-x,R.q.y-y));if(d>bd){bd=d;best=[x,y]}}
  if(best){p.x=best[0];p.y=best[1]}
  p.dead=false;p.downT=0;p.hp=G.maxhp;p.en=100;p.inv=2;p.flash=.3;p.kx=p.ky=0;if(p.an)p.an.dt=0;G.c3={x:p.x,y:p.y,vx:0,vy:0};ring(p.x,p.y,36,'#ffe27a');sfx('appear');
}
function coPvpPlayers(){const L=[{me:true,name:olNick(),l:CO.lives,r:CO.round,k:CO.kills2,col:'#7db8ff'}];for(const R of OL.peers.values())if(R.P&&R.tk&&R.P.z==='pvp')L.push({R,name:R.name,l:R.pl==null?CO_LIVES:R.pl,r:R.pr||0,k:R.pK||0,col:R.col});return L}
function coPvpTick(dt){
  G.pvp.t+=dt;
  /* los rivales son "objetivos" para el combate: así cualquier golpe, poder o proyectil los alcanza */
  const live=new Set();
  for(const R of OL.peers.values()){
    if(!R.P||!R.tk||R.P.z!=='pvp'||!R.vis||R.P.d||(R.pl!=null&&R.pl<=0))continue;live.add(R);
    let e=CO.pse.get(R);if(!e||e.dead){e={type:'pvp',pvp:true,peer:R,r:6,flash:0,kx:0,ky:0,st:'a',t:0,dead:false,val:0,kind:'pvp',name:R.name};CO.pse.set(R,e);G.enemies.push(e)}
    e.x=R.q.x;e.y=R.q.y;e.face=R.q.face;e.hp=Math.max(.1,R.P.hp);e.max=R.P.mh;e.flash=Math.max(0,e.flash-dt);
  }
  for(const [R,e] of CO.pse)if(!live.has(R)){e.dead=true;CO.pse.delete(R)}
  /* rondas */
  const P=coPvpPlayers().filter(x=>x.r===CO.round);
  if(CO.ending>0){CO.ending-=dt;if(CO.ending<=0){CO.round++;CO.lives=CO_LIVES;CO.winner='';coPvpSpawn();banner('¡RONDA '+(CO.round+1)+'!','#ffd84a',2)}}
  else if(P.length>=2){const alive=P.filter(x=>x.l>0);if(alive.length<=1){CO.ending=5;CO.winner=alive.length?alive[0].name:'';banner(alive.length?(alive[0].me?'¡GANASTE LA RONDA!':'¡GANA '+alive[0].name.toUpperCase()+'!'):'¡EMPATE!','#ffd84a',4);sfx(alive.length&&alive[0].me?'clear':'select');if(alive.length&&alive[0].me){addScore(2000);earn(150)}}}
}
function coPvpHit(e,d,a,kb){
  const R=e.peer;if(!R||!R.tk)return;e.flash=.12;
  for(let i=0;i<6;i++)part(e.x+Math.cos(a)*4,e.y+Math.sin(a)*4,'#ffffff',140);fl(e.x,e.y-14,'-'+Math.max(1,Math.round(d)),'#ffb08a');sfxAt('hit',e.x,e.y);G.hitstop=.04;G.shk=Math.max(G.shk,2);
  const now=performance.now();if(e.lastHit&&now-e.lastHit<120)return;e.lastHit=now;
  coPush(CO.ph,[++CO.phs,R.tk,Math.round(clamp(d,.5,8)*10),Math.round(G.p.x),Math.round(G.p.y)],10);
}
function coPvpTake(R,d){
  const p=G.p;if(state!=='play'||p.dead||p.rl>0||CO.ending>0)return;
  CO.lastBy=R;CO.lastByT=performance.now();
  const keep=[IM.dmg,IM.oneHit];IM.dmg=1;IM.oneHit=false;
  try{hurtPlayer(clamp(Math.round(d),1,4),R.q.x,R.q.y,'pvp',null)}finally{IM.dmg=keep[0];IM.oneHit=keep[1]}
}

/* ---------------- HUD y panel ---------------- */
function coHUD(){
  if(!G||!G.p||state!=='play')return;const p=G.p;
  if(G.pvp){
    txt('RONDA '+(CO.round+1),480,52,13,'#ff8aa0','center',true,FSER);
    txt('Vidas '+'♥'.repeat(CO.lives)+'♡'.repeat(Math.max(0,CO_LIVES-CO.lives))+'   ·   Derribos '+CO.kills2,480,72,12,'#fff','center');
    const L=coPvpPlayers().sort((a,b)=>b.k-a.k);L.slice(0,5).forEach((x,i)=>txt(x.name+'  '+'♥'.repeat(x.l)+'  '+x.k,944,150+i*16,11,x.col,'right',false));
    if(L.length<2)txt('Esperando rivales: invita a tu sala a la ARENA desde MODO ONLINE',480,104,11,'#cfd8ff','center',false);
    if(p.dead&&CO.lives>0)txt('Reapareces en '+Math.max(0,Math.ceil(CO.respT))+' s',480,300,20,'#ffe9a0','center',true,FSER);
    if(p.dead&&CO.lives<=0&&!(CO.ending>0))txt('Eliminado · espera a que termine la ronda',480,300,18,'#ff8aa0','center',true,FSER);
    return;
  }
  if(p.downT>0){txt('CAÍDO · '+Math.ceil(p.downT)+' s',480,250,26,'#ff8aa0','center',true,FSER);txt('Espera a que un compañero te reanime',480,280,13,'#fff','center')}
  if(CO.rvR){const s=proj(CO.rvR.q.x/T,1.2,CO.rvR.q.y/T);const dev=typeof icDev==='function'?icDev():'kb',k=dev==='pad'?(icPadLab('interact')||'Ⓐ'):dev==='touch'?'ACCIÓN':'ENTER';
    txt('Mantén '+k+' para reanimar a '+CO.rvR.name,480,350,14,'#7dffb0','center',true);if(s&&CO.rvT>0)icRing(s[0],s[1],16,CO.rvT/1.4,'#7dffb0',4)}
  if(ptOn())txt('GRUPO · '+(ptLead()?'eres el anfitrión':'anfitrión: '+(PT.lname||'…'))+' · '+(ptMembers().length+1)+' jugadores',16,136,10,'#7dffb0','left',false);
  else if(CO.role!=='solo'&&coChap(CO.z))txt('COOPERATIVO · '+(CO.role==='host'?'eres el anfitrión':'anfitrión: '+(CO.host?CO.host.name:'…'))+' · '+(coGroupN()+1)+' jugadores',944,168,10,'#7dffb0','right',false);
}
function coPanelBtns(){
  if(!OL.sala)return;
  if(ptOn()){txt('Estás jugando en grupo: la arena PvP y unirse a capítulos ajenos se usan fuera del grupo',480,312,10,'#9fb4ff','center',false);return}
  if(G&&G.pvp)uiBtn('SALIR DE LA ARENA',270,296,200,30,coArenaExit,{sz:12});
  else uiBtn('ARENA PvP',270,296,200,30,coArena,{sz:12});
  const R=[...OL.peers.values()].find(R=>R.P&&coChap(R.P.z)&&R.P.z!==olZone());
  if(R)uiBtn('IR AL CAPÍTULO DE '+R.name.toUpperCase().slice(0,10),490,296,200,30,()=>coJoinChapter(R),{sz:11});
  else uiBtn('IR CON UN COMPAÑERO',490,296,200,30,()=>uiToast('Cuando un compañero entre a un capítulo, podrás unirte aquí',2.6),{sz:11});
}
function coJoinChapter(R){
  if(!G||!G.p||!G.L){uiToast('Empieza o carga una partida primero',2.6);return}
  const n=+(R.P.z||'').slice(1);if(!(n>=0&&n<LV.length))return;
  if(CINE)cineEnd();UI.panel=null;state='play';if(G.pvp)G.pvp=null;startLevel(n);
}
