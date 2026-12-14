/* =====================================================================
   AVENTURA · inventario y consumibles, nado, recuerdos ocultos,
   santuarios con puzles, rutina nocturna de aldeanos, música de combate
   y LOD por distancia. Se engancha al juego existente sin reemplazarlo.
   ===================================================================== */
const ITEMS={
 pocion:{n:'Poción de Ánimo',d:'Recupera 2 corazones.',c:'#ff6a8a',kind:'cons',use:p=>{if(p.hp>=G.maxhp)return 'Ya tienes la vida completa';p.hp=Math.min(G.maxhp,p.hp+4);if(p===G.p)G.hp=p.hp;ring(p.x,p.y,30,'#ff8aa0');return null}},
 cafe:{n:'Café de Madrugada',d:'Recupera 60 de energía.',c:'#c88a4a',kind:'cons',use:p=>{if(p.en>=100)return 'Tu energía ya está al máximo';p.en=Math.min(100,p.en+60);ring(p.x,p.y,30,'#7dffa0');return null}},
 tonico:{n:'Tónico de Furia',d:'Llena la mitad del Golpe Maestro.',c:'#ffb23a',kind:'cons',use:p=>{if((p.fury||0)>=100)return 'El Golpe Maestro ya está listo';p.fury=Math.min(100,(p.fury||0)+50);ring(p.x,p.y,30,'#ffb347');return null}},
 llave:{n:'Fragmento de llave',d:'Con tres fragmentos se abre el Santuario Sellado.',c:'#e8cf7a',kind:'key'},
 brujula:{n:'Brújula de Recuerdos',d:'Marca en el mapa los recuerdos que aún no encontraste.',c:'#7fd8ff',kind:'esp'},
 amuleto:{n:'Amuleto del Temple',d:'Siempre equipado: recibes un 20 % menos de daño.',c:'#ff9a5a',kind:'eq'},
 pluma:{n:'Pluma del Equilibrio',d:'Siempre equipada: tu energía se recupera un 30 % más rápido.',c:'#b8ffcf',kind:'eq'}
};
const CONS=['pocion','cafe','tonico'];
const MEMS=[
 'El cuaderno con tu primer diagrama de flujo, dibujado a lápiz.','La calculadora que nunca te falló en un examen.','Una nota escrita a mano: «Tú puedes con esto». La guardaste durante años.',
 'La primera vez que dijiste «no sé» en voz alta. Y aprendiste.','Un examen reprobado, doblado en cuatro. Te enseñó más que cualquier diez.','La noche en que casi abandonas la carrera. Al amanecer seguías ahí.',
 'El primer programa que compiló sin errores, a las dos de la mañana.','Una taza de café frío junto a la tesis terminada.','El gafete de tu primer trabajo, con la foto más nerviosa del mundo.',
 'Una servilleta con la idea que se convirtió en tu primer proyecto.','El primer cliente que confió en ti sin conocerte.','Un sistema antiguo migrado a tiempo. Nadie notó nada: ese era el éxito.',
 'La primera persona a la que enseñaste lo que sabes.','Una semilla sin plantar. Todavía estás a tiempo.','Una carta para tu yo del futuro: «Valió la pena».'
];
const SHR=[
 {id:'memoria',n:'Santuario de la Memoria',h:'Toca el altar y repite el orden en que brillan las runas (acércate a cada una y pulsa ENTER).',c:'#9fd8ff',rw:'Brújula de Recuerdos · 300 oro'},
 {id:'llamas',n:'Santuario de las Llamas',h:'Enciende los cuatro braseros del bosque antes de que se apague el primero (28 s).',c:'#ffae40',rw:'+1 corazón · 300 oro'},
 {id:'temple',n:'Santuario del Temple',h:'Toca el altar y supera tres oleadas sin salir del círculo de piedra.',c:'#ff7a5a',rw:'Amuleto del Temple · 300 oro'},
 {id:'sellado',n:'Santuario Sellado',h:'La puerta está sellada. Reúne tres fragmentos de llave escondidos en los alrededores.',c:'#e8cf7a',rw:'+1 corazón · Tónico · 300 oro'},
 {id:'equilibrio',n:'Santuario del Equilibrio',h:'Pisa las losas hasta que todas brillen. Cada losa cambia también a sus dos vecinas.',c:'#b8ffcf',rw:'Pluma del Equilibrio · 300 oro'}
];
const RUNEC=['#ff5a6a','#5ad0ff','#ffd84a','#7dff9a'],RUNEF=[392,523.25,659.25,783.99];
const AV={vis:new Map(),rt:{},lod:[],lodT:0,mat:{},geo:null,layout:null};

function AVS(){if(!G)return null;if(!G.av)G.av={inv:{pocion:2,cafe:1},mem:[],shr:{},quick:'pocion',seen:{}};const a=G.av;a.inv=a.inv||{};a.mem=a.mem||[];a.shr=a.shr||{};a.seen=a.seen||{};return a}
function invN(k){const a=AVS();return a?(a.inv[k]|0):0}
function invAdd(k,n){const a=AVS();if(!a)return;a.inv[k]=Math.max(0,(a.inv[k]|0)+(n==null?1:n))}
function hasItem(k){return invN(k)>0}
function avDmgK(){return hasItem('amuleto')?.8:1}
function avEnK(){return (hasItem('pluma')?1.3:1)*(blessK('calma')?1.35:1)}
function useItem(k,p){
  p=p||G.p;const it=ITEMS[k];if(!it||it.kind!=='cons'||!p||p.dead)return false;
  if(invN(k)<=0){uiToast('No te queda '+it.n,2);sfx('deny');return false}
  const why=it.use(p);if(why){uiToast(why,2);sfx('deny');return false}
  invAdd(k,-1);sfx('heart');fl(p.x,p.y-24,it.n,it.c);for(let i=0;i<10;i++)part(p.x+rnd(-8,8),p.y+rnd(-6,6),it.c,50);stat('items');return true;
}

/* ---------------- botín de los enemigos ---------------- */
function avDrop(e){
  if(!G||!e)return;const R=Math.random(),boss=e.type==='boss'||e.type==='imp';
  const k=boss?'pocion':R<.065?'pocion':R<.12?'cafe':R<.145?'tonico':null;if(!k)return;
  (G.drops||(G.drops=[])).push({x:e.x,y:e.y,k,t:0,L:G.L,ph:Math.random()*6});
}
function dropsTick(dt){
  if(!G.drops||!G.drops.length)return;const p=G.p;
  for(const d of G.drops){if(d.L!==G.L){d.gone=true;continue}d.t+=dt;if(d.t>45)d.gone=true;
    if(d.t>.5&&!d.gone){for(const q of [p,G.p2])if(q&&!q.dead&&hyp(q.x-d.x,q.y-d.y)<13){d.gone=true;invAdd(d.k);sfx('get');fl(d.x,d.y-12,'+1 '+ITEMS[d.k].n,ITEMS[d.k].c);ring(d.x,d.y,18,ITEMS[d.k].c);if(!AVS().seen.inv){AVS().seen.inv=1;msg('Objeto guardado. U abre el inventario · X usa el objeto rápido',4.5)}break}}}
  G.drops=G.drops.filter(d=>!d.gone);
}

/* ---------------- nado en lagos ---------------- */
function swimTick(p,mx,my,dt){
  const w=!!(G.L&&G.L.world&&G.ponds&&G.ponds.length&&!(p.jmp>0)&&!p.dead&&inPond(p.x/T,p.y/T));
  p.swimK=(p.swimK||0)+((w?1:0)-(p.swimK||0))*Math.min(1,dt*6);
  if(!w){p.swim=false;return false}
  if(!p.swim){p.swim=true;p.sw=0;p.chg=0;p.spin=0;sfx('roll');ring(p.x,p.y,22,'#bfefff');for(let i=0;i<10;i++)part(p.x+rnd(-6,6),p.y+rnd(-6,6),'#d8f4ff',70);
    const a=AVS();if(!a.seen.swim){a.seen.swim=1;msg('Estás nadando: no puedes atacar, pero los hábitos no saben nadar. SHIFT para bucear',5);ach('nadador')}}
  p.shield=false;p.rech=false;p.lock=null;p.sw=0;p.chg=0;
  p.dive=Math.max(0,(p.dive||0)-dt);p.diveCD=Math.max(0,(p.diveCD||0)-dt);
  if(pr('KeyL','ShiftLeft','ShiftRight')&&p.diveCD<=0){p.dive=.75;p.diveCD=1.4;p.inv=Math.max(p.inv,.75);sfx('roll');ring(p.x,p.y,20,'#bfefff')}
  if(p.moving)p.face+=angD(Math.atan2(my,mx),p.face)*Math.min(1,dt*7);
  const sp=46*(1+.05*upLv('vel'))*(p.dive>0?1.8:1),ak=1-Math.exp(-dt*(p.moving?3.5:2.5));
  p.vmx=(p.vmx||0)+(mx*sp-(p.vmx||0))*ak;p.vmy=(p.vmy||0)+(my*sp-(p.vmy||0))*ak;mv(p,p.vmx*dt,p.vmy*dt);
  if(Math.hypot(p.vmx,p.vmy)>12&&Math.random()<dt*9){part(p.x-Math.cos(p.face)*5,p.y-Math.sin(p.face)*5,'#d8f4ff',30);if(Math.random()<.25)ring(p.x,p.y,12,'#bfefff')}
  if(Math.random()<dt*1.4&&p.dive<=0)sfx('step');
  mv(p,p.kx*dt,p.ky*dt);const k=Math.exp(-11*dt);p.kx*=k;p.ky*=k;
  return true;
}

/* ---------------- disposición de recuerdos y santuarios (determinista) ---------------- */
function clearAt(x,y,r){for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const gy=G.grid[y+j];if(!gy||gy[x+i]!==0)return false}return !inPond(x+.5,y+.5)}
function avLayout(){
  if(!G||!G.L||!G.L.world||!G.free)return null;
  if(AV.layout&&AV.layout.free===G.free)return AV.layout;
  const R=rng(4242),mem=[],shr=[],D=(G.wd&&G.wd.dress)||[],BIG={temple:12,mill:9,gtree:9,spire:8,cave:7,lava:8,basalt:6,ruin:7,fall:9,shaft:6};
  REG.forEach((rg,ri)=>{
    /* santuario: el claro libre más cercano al corazón de la región */
    let best=null,bd=1e9;
    const okAt=(x,y)=>{if(!G.free.has||!G.free.has(x,y))return false;if(!clearAt(x,y,3))return false;if(G.wd.dB&&bigMount(x,y,G.wd.dB[y][x])>1.2)return false;
      if(Math.hypot(x-VILLAGE.x,y-VILLAGE.y)<18||LMK.some(l=>Math.hypot(l.x-x,l.y-y)<9))return false;if(G.ponds.some(q=>Math.hypot(q.x-x,q.z-y)<q.r+5))return false;
      return !D.some(o=>Math.hypot(o.x-x,o.y-y)<(BIG[o.t]||2.2))};
    {const cx=Math.floor(rg.c[0]+4),cy=Math.floor(rg.c[1]+3);for(let r=0;r<110&&!best;r+=1){for(let i=-r;i<=r&&!best;i++)for(const [X,Y] of [[cx+i,cy-r],[cx+i,cy+r],[cx-r,cy+i],[cx+r,cy+i]])if(!best&&okAt(X,Y)){best=[X+.5,Y+.5]}}}
    if(best){const s={i:ri,x:best[0],y:best[1],...SHR[ri]},ex=[];
      const around=(n,r0,r1)=>{const o=[];for(let k=0;k<n;k++){const a=R()*0+k/n*PI*2+ri,r=r0+R()*(r1-r0),q=freeNear(s.x+Math.cos(a)*r,s.y+Math.sin(a)*r);if(q)o.push([q[0],q[1]])}return o};
      if(s.id==='memoria')for(let k=0;k<4;k++){const a=k/4*PI*2+.4;ex.push([s.x+Math.cos(a)*2.4,s.y+Math.sin(a)*2.4])}
      if(s.id==='llamas')ex.push(...around(4,6,9));
      if(s.id==='sellado')ex.push(...around(3,9,14));
      if(s.id==='equilibrio')for(let k=0;k<5;k++){const a=k/5*PI*2-PI/2;ex.push([s.x+Math.cos(a)*2.2,s.y+Math.sin(a)*2.2])}
      s.ex=ex;shr.push(s)}
    /* recuerdos: tres por región, lejos de los caminos */
    for(let k=0;k<3;k++){let q=null;for(let t=0;t<40&&!q;t++){const a=R()*PI*2,r=10+R()*95,x=rg.c[0]+Math.cos(a)*r,y=rg.c[1]+Math.sin(a)*r;
        if(x<3||y<3||x>WWD-4||y>WHD-4)continue;const f=freeNear(x,y);if(!f||inPond(f[0],f[1]))continue;if(G.wd&&G.wd.dP&&G.wd.dP[Math.floor(f[1])][Math.floor(f[0])]<3)continue;if(mem.some(m=>Math.hypot(m.x-f[0],m.y-f[1])<20))continue;if(G.wd.dB&&bigMount(f[0],f[1],G.wd.dB[Math.floor(f[1])][Math.floor(f[0])])>3)continue;q=f}
      if(q)mem.push({id:ri*3+k,ri,x:q[0],y:q[1],ph:R()*6})}
  });
  AV.layout={free:G.free,mem,shr};return AV.layout;
}
function shrState(id){const a=AVS();return a.shr[id]||(a.shr[id]={})}
function rtOf(s){return AV.rt[s.id]||(AV.rt[s.id]={st:'idle'})}

/* ---------------- lógica por frame ---------------- */
function avTick(dt){
  if(!G||!G.p||state!=='play')return;const p=G.p;
  dropsTick(dt);terPhys(p,dt);
  if(pr('KeyU')){state='pause';uiOpen('inv');UI.avTab=0;return}
  if(pr('KeyX')&&!p.dead){const a=AVS();let k=a.quick;if(!invN(k))k=CONS.find(c=>invN(c)>0);if(k)useItem(k,p);else{uiToast('No tienes consumibles. Los hábitos derrotados a veces los sueltan',2.6);sfx('deny')}}
}
function avWorldTick(dt){
  const Lo=avLayout();if(!Lo)return;const p=G.p,a=AVS();if(!p._uns){p._uns=1;physUnstick(p)}const px=p.x/T,py=p.y/T;
  /* recuerdos */
  for(const m of Lo.mem){if(a.mem.includes(m.id))continue;const d=Math.hypot(m.x-px,m.y-py);
    if(d<5&&Math.random()<dt*1.2)sfx('step');
    if(d<.9){a.mem.push(m.id);const n=a.mem.length;sfx('reveal');G.shk=3;ring(p.x,p.y,50,'#bfe8ff');banner('RECUERDO '+n+' / 15','#bfe8ff',2.4);msg('«'+MEMS[m.id]+'»',6);
      if(n%5===0){G.hc=(G.hc||0)+1;G.maxhp+=2;p.hp=G.hp=G.maxhp;setTimeout(()=>{if(G)banner('¡+1 CORAZÓN POR TUS RECUERDOS!','#ff8aa0',2.4)},2600)}
      if(n===1)ach('recuerdo');if(n>=15)ach('recuerdos');saveGame()}}
  /* santuarios */
  for(const s of Lo.shr){const st=shrState(s.id),rt=rtOf(s),d=Math.hypot(s.x-px,s.y-py);
    if(d<14&&!st.seen){st.seen=1;sfx('reveal');banner(s.n.toUpperCase(),s.c,2.8);msg(st.done?'Ya superaste este santuario.':s.h,5.5)}
    if(st.done)continue;shrLogic(s,st,rt,d,dt)}
  /* rutina nocturna: los aldeanos de la aldea vuelven a su puerta y encienden un farol */
  const night=isNight();
  for(const n of G.npcs||[]){if(n.hx==null)continue;if(n.dayX==null){n.dayX=n.hx;n.dayY=n.hy}
    if(night&&!n.atHome){let b=null,bd=24;for(const H of G.houses||[]){const dx=H.x+1.5,dy=H.y+3.4,dd=Math.hypot(dx-n.dayX/T,dy-n.dayY/T);if(dd<bd){bd=dd;b=[dx,dy]}}
      n.atHome=true;if(b){n.hx=b[0]*T;n.hy=b[1]*T;n.tx=n.hx;n.ty=n.hy}}
    else if(!night&&n.atHome){n.atHome=false;n.hx=n.dayX;n.hy=n.dayY;n.tx=n.hx;n.ty=n.hy}}
}
/* intensidad de combate para la música (Valle y capítulos): tres enemigos cerca = máxima; un jefe en pelea la sube
   a 0,75 y más cuanto más herido está. Sube en un segundo y baja en unos cuatro. */
function combatKTick(dt){
  const p=G&&G.p;if(!p)return;
  let c=0,bs=0;for(const e of G.enemies||[]){if(e.dead)continue;const d=hyp(e.x-p.x,e.y-p.y);if(d<9*T)c++;if((e.type==='boss'||e.type==='imp')&&d<16*T)bs=Math.max(bs,.75+.25*(1-clamp(e.hp/Math.max(1,e.max||1),0,1)))}
  const tgK=Math.max(clamp(c/3,0,1),bs);
  G.combatK=(G.combatK||0)+(tgK-(G.combatK||0))*Math.min(1,dt*(tgK>(G.combatK||0)?1.2:.35));
}
function shrReward(s){
  const st=shrState(s.id),rt=rtOf(s),p=G.p;st.done=1;try{physGate()}catch(e){}rt.st='done';earn(300);sfx('clear');G.shk=6;ring(s.x*T,s.y*T,90,s.c);ring(s.x*T,s.y*T,60,'#fff');
  for(let i=0;i<30;i++)part(s.x*T+rnd(-20,20),s.y*T+rnd(-20,20),i%2?s.c:'#fff',120);
  if(s.id==='memoria')invAdd('brujula');if(s.id==='temple')invAdd('amuleto');if(s.id==='equilibrio')invAdd('pluma');
  if(s.id==='llamas'||s.id==='sellado'){G.hc=(G.hc||0)+1;G.maxhp+=2;p.hp=G.hp=G.maxhp}
  if(s.id==='sellado')invAdd('tonico');invAdd('pocion');
  const nd=SHR.filter(q=>shrState(q.id).done).length;ach('santuario');if(nd>=5)ach('santuarios');
  if(ptOn())PT.paid['s:'+s.id]=1;
}
function shrSolve(s){
  shrReward(s);if(ptOn()&&!PT.applying)ptReq('sd',s.id);const p=G.p;
  const hx=p.x/T,hz=p.y/T,cam0=G.lastCam||gameCam(),dx=hx-s.x,dz=hz-s.y,dl=Math.hypot(dx,dz)||1,C0=CV([s.x+dx/dl*5.5+1.5,3.2,s.y+dz/dl*5.5+1.5],[s.x,1.1,s.y],.7);
  cine([{d:1,cam:k=>lerpCam(cam0,C0,k)},{d:3.2,banner:{a:'¡SANTUARIO SUPERADO!',b:s.n,n:s.rw},cam:k=>CV([C0.e[0]+k*.6,C0.e[1]+k*.3,C0.e[2]],C0.c,.7),on:()=>sfx('reveal')},{d:.8,banner:null,cam:k=>lerpCam(C0,gameCam(),k)}],()=>saveGame(),{bars:44});
}
function shrFail(s,rt,why){rt.st='idle';rt.t=0;rt.lit=null;sfx('deny');G.shk=3;msg(why,3.2);fl(G.p.x,G.p.y-26,'INTÉNTALO DE NUEVO','#ff8aa0')}
function shrLogic(s,st,rt,d,dt){
  const p=G.p;rt.t=(rt.t||0)+dt;
  if(s.id==='memoria'&&rt.st==='show'){const k=Math.floor(rt.t/.75);rt.on=rt.t%.75<.5?rt.seq[k]:-1;
    if(rt.t%.75<dt&&k<rt.seq.length&&A.ctx)tone(RUNEF[rt.seq[k]],A.ctx.currentTime,.45,'triangle',.22,A.sfx);
    if(k>=rt.seq.length){rt.st='input';rt.i=0;rt.on=-1;msg('Tu turno: toca las runas en el mismo orden',3)}}
  if(s.id==='memoria'&&rt.flash>0){rt.flash-=dt;if(rt.flash<=0)rt.on=-1}
  if(s.id==='llamas'&&rt.st==='run'){rt.left-=dt;if(rt.left<=0)shrFail(s,rt,'Las llamas se apagaron. Enciende el primero y corre');else if((rt.left|0)!==(rt.lastS|0)&&rt.left<8){sfx('select')}rt.lastS=rt.left}
  if(s.id==='temple'&&rt.st==='run'){
    if(d>16){for(const e of rt.foes||[])e.dead=true;shrFail(s,rt,'Saliste del círculo: la prueba se reinicia');return}
    if((rt.foes||[]).every(e=>e.dead)){rt.w=(rt.w||0)+1;if(rt.w>=3){shrSolve(s);return}tWave(s,rt)}}
  if(s.id==='sellado'){rt.got=rt.got||[];
    s.ex.forEach((f,i)=>{if(st['k'+i])return;const df=Math.hypot(f[0]-p.x/T,f[1]-p.y/T);
      if(df<7&&!rt['g'+i]){rt['g'+i]=1;for(let k=0;k<2;k++){const e=mk(k?'ta':'ev',(f[0]+rnd(-2,2))*T,(f[1]+rnd(-2,2))*T);e.spawnT=.9;if(CO.role==='guest')e.loc=true;if(isNight())nightify(e);G.enemies.push(e)}fl(f[0]*T,f[1]*T-20,'¡GUARDIANES DEL FRAGMENTO!','#ff8aa0');sfx('slow')}
      if(df<.9){st['k'+i]=1;invAdd('llave');sfx('get');ring(p.x,p.y,30,'#e8cf7a');fl(p.x,p.y-20,'Fragmento de llave '+invN('llave')+'/3','#e8cf7a');saveGame()}})}
  if(s.id==='equilibrio'){if(!rt.bits){const r=rng(7+(G.prog|0)),a=(r()*5)|0,b=(a+1+((r()*3)|0))%5;rt.bits=[1,1,1,1,1];for(const q of [a,b])for(const o of [-1,0,1])rt.bits[(q+o+5)%5]^=1}
    let on=-1;s.ex.forEach((f,i)=>{if(Math.hypot(f[0]-p.x/T,f[1]-p.y/T)<.7)on=i});
    if(on>=0&&rt.on!==on){for(const o of [-1,0,1])rt.bits[(on+o+5)%5]^=1;if(A.ctx)tone(RUNEF[on%4]*(rt.bits[on]?1:.75),A.ctx.currentTime,.3,'triangle',.2,A.sfx);ring(s.ex[on][0]*T,s.ex[on][1]*T,16,s.c);
      if(rt.bits.every(b=>b)){rt.on=on;shrSolve(s);return}}
    rt.on=on}
}
function tWave(s,rt){
  const W=[['ev','ev','ev'],['ta','ta','ev','ev'],['es','dd','dd','ev','ev']][rt.w];rt.foes=[];
  W.forEach((t,i)=>{const a=i/W.length*PI*2+rt.w,e=mk(t,(s.x+Math.cos(a)*3.6)*T,(s.y+Math.sin(a)*3.6)*T);e.spawnT=.9;if(CO.role==='guest')e.loc=true;if(isNight())nightify(e);G.enemies.push(e);rt.foes.push(e)});
  banner('OLEADA '+(rt.w+1)+' / 3','#ff7a5a',1.8);sfx('slow');G.shk=4;
}
/* objetivos de interacción (ENTER) cerca del jugador */
function avNear(bd){
  const Lo=avLayout();if(!Lo)return null;const p=G.p,px=p.x/T,py=p.y/T;let best=null;
  const cand=(d,s,fn)=>{if(d<bd){bd=d;best={k:'av',s,fn}}};
  for(const s of Lo.shr){const st=shrState(s.id),rt=rtOf(s),d=Math.hypot(s.x-px,s.y-py);if(st.done)continue;
    if(s.id==='memoria'){if(rt.st==='idle')cand(d,'ENTER · Tocar el altar de la Memoria',()=>{rt.st='show';rt.t=0;const r=Math.random;rt.seq=Array.from({length:5},()=>(r()*4)|0);sfx('reveal');msg('Observa el orden de las runas…',2.5)});
      if(rt.st==='input')s.ex.forEach((f,i)=>cand(Math.hypot(f[0]-px,f[1]-py)*.8,'ENTER · Tocar la runa',()=>{rt.on=i;rt.flash=.4;if(A.ctx)tone(RUNEF[i],A.ctx.currentTime,.4,'triangle',.25,A.sfx);
        if(rt.seq[rt.i]===i){rt.i++;if(rt.i>=rt.seq.length)shrSolve(s)}else shrFail(s,rt,'Esa no era la runa. Toca el altar para empezar otra vez')}))}
    if(s.id==='llamas'){rt.lit=rt.lit||[0,0,0,0];s.ex.forEach((f,i)=>{if(!rt.lit[i])cand(Math.hypot(f[0]-px,f[1]-py),'ENTER · Encender el brasero',()=>{rt.lit[i]=1;sfx('nova');ring(f[0]*T,f[1]*T,26,'#ffae40');
        if(rt.st!=='run'){rt.st='run';rt.left=28;msg('¡28 segundos para encender los demás!',2.6)}if(rt.lit.every(b=>b))shrSolve(s)})})}
    if(s.id==='temple'&&rt.st==='idle')cand(d,'ENTER · Iniciar la prueba del Temple',()=>{rt.st='run';rt.w=0;tWave(s,rt);msg('No salgas del círculo de piedra',3)});
    if(s.id==='sellado')cand(d,invN('llave')>=3?'ENTER · Abrir la puerta sellada':'Puerta sellada · fragmentos '+invN('llave')+'/3',()=>{if(invN('llave')>=3){invAdd('llave',-3);shrSolve(s)}else{sfx('deny');msg('Faltan '+(3-invN('llave'))+' fragmentos de llave. Están escondidos cerca, protegidos por hábitos',3.6)}})}
  return best;
}

/* ---------------- visuales 3D ---------------- */
function avMatE(c,e){const k=c+'|'+(e||0);if(!AV.mat[k])AV.mat[k]=new THREE.MeshStandardMaterial({color:col3(c),emissive:col3(c),emissiveIntensity:e||0,roughness:.45,metalness:.1});return AV.mat[k]}
function avGeo(){if(AV.geo)return AV.geo;AV.geo={plat:new THREE.CylinderGeometry(3.3,3.5,.28,40),pil:new THREE.CylinderGeometry(.22,.27,2.5,10),cap:new THREE.BoxGeometry(.62,.2,.62),altar:new THREE.BoxGeometry(.95,.85,.95),
  cry:new THREE.OctahedronGeometry(.3,0),rune:new THREE.BoxGeometry(.55,1.15,.26),bowl:new THREE.CylinderGeometry(.38,.22,.42,14),leg:new THREE.CylinderGeometry(.07,.09,.75,8),plate:new THREE.CylinderGeometry(.55,.6,.09,20),
  mem:new THREE.OctahedronGeometry(.17,0),flask:new THREE.SphereGeometry(.13,12,10),neck:new THREE.CylinderGeometry(.04,.05,.13,8),door:new THREE.BoxGeometry(1.5,2.1,.22),lint:new THREE.BoxGeometry(2.3,.35,.5)};return AV.geo}
function mesh(g,m,x,y,z,sx,sy,sz){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);if(sx)o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;return o}
function mkShrine(s){
  const g=new THREE.Group(),Gm=avGeo(),rock=MT.rock||avMatE('#8a8678'),moss=MT.moss||avMatE('#5a7a3a');g.position.set(s.x,gH(s.x,s.y),s.y);
  g.add(mesh(Gm.plat,rock,0,.14,0));
  for(let k=0;k<6;k++){const a=k/6*PI*2;g.add(mesh(Gm.pil,rock,Math.cos(a)*3,1.25,Math.sin(a)*3));g.add(mesh(Gm.cap,moss,Math.cos(a)*3,2.55,Math.sin(a)*3))}
  const v={g,s,parts:[]};
  if(s.id!=='sellado'){g.add(mesh(Gm.altar,rock,0,.7,0));v.cry=mesh(Gm.cry,avMatE(s.c,1.4),0,1.6,0);v.cry.castShadow=false;g.add(v.cry)}
  else{g.add(mesh(Gm.pil,rock,-1,1.25,0,1.4,1,1.4));g.add(mesh(Gm.pil,rock,1,1.25,0,1.4,1,1.4));g.add(mesh(Gm.lint,rock,0,2.6,0));v.door=mesh(Gm.door,MT.wood||avMatE('#6a4a2a'),0,1.05,0);g.add(v.door);v.cry=mesh(Gm.cry,avMatE(s.c,1.4),0,3.05,0);g.add(v.cry)}
  s.ex.forEach((f,i)=>{const lx=f[0]-s.x,lz=f[1]-s.y;let o;
    if(s.id==='memoria'){const m=new THREE.MeshStandardMaterial({color:col3('#6a6a72'),emissive:col3(RUNEC[i]),emissiveIntensity:.15,roughness:.7});o=mesh(Gm.rune,m,lx,.58,lz);o.rotation.y=-Math.atan2(lz,lx)+PI/2;o.userData.m=m}
    else if(s.id==='llamas'){o=new THREE.Group();o.position.set(lx,0,lz);o.add(mesh(Gm.leg,MT.darkMetal||rock,0,.38,0));o.add(mesh(Gm.bowl,MT.darkMetal||rock,0,.9,0))}
    else if(s.id==='equilibrio'){const m=new THREE.MeshStandardMaterial({color:col3('#7a7a80'),emissive:col3(s.c),emissiveIntensity:0,roughness:.6});o=mesh(Gm.plate,m,lx,.32,lz);o.userData.m=m}
    else if(s.id==='sellado'){o=mesh(Gm.cry,avMatE('#e8cf7a',1.2),lx,.6,lz,.8,.8,.8)}
    if(o){g.add(o);v.parts.push(o)}});
  return v;
}
function mkMem(){const o=new THREE.Mesh(avGeo().mem,avMatE('#bfe8ff',1.6));o.castShadow=false;return o}
function mkDropV(k){const g=new THREE.Group(),Gm=avGeo(),m=avMatE(ITEMS[k].c,.8);g.add(mesh(Gm.flask,m,0,.13,0));g.add(mesh(Gm.neck,avMatE('#e8e0d0',.2),0,.3,0));return g}
function avPut(key,mk){let v=AV.vis.get(key);const par=R3.lvGroup;if(!par)return null;if(!v||v.g.parent!==par){v=mk();if(!v.g)v={g:v};par.add(v.g);AV.vis.set(key,v)}v.seen=1;return v}
function avSync(dt){
  if(!G||!G.L||!R3.lvGroup)return;
  for(const v of AV.vis.values())v.seen=0;
  const p=G.p,px=p.x/T,py=p.y/T;
  for(const d of G.drops||[]){if(d.L!==G.L)continue;const v=avPut(d,()=>mkDropV(d.k));if(!v)continue;v.g.position.set(d.x/T,.05+Math.abs(Math.sin(tt*3+d.ph))*.12+gH(d.x/T,d.y/T),d.y/T);v.g.rotation.y=tt*2+d.ph;glow(d.x/T,.3,d.y/T,.6,ITEMS[d.k].c,.3)}
  const Lo=G.L.world?avLayout():null;
  if(Lo){const a=AVS();
    for(const m of Lo.mem){if(a.mem.includes(m.id))continue;const dd=Math.hypot(m.x-px,m.y-py);if(dd>16)continue;
      const v=avPut('m'+m.id,mkMem);v.g.position.set(m.x,.6+Math.sin(tt*2+m.ph)*.1+gH(m.x,m.y),m.y);v.g.rotation.y=tt*1.4;const k=clamp(1-dd/16,0,1);glow(m.x,.6,m.y,.9+.3*Math.sin(tt*5+m.ph),'#bfe8ff',.12+.25*k);if(Math.random()<dt*3*k)glow(m.x+rnd(-.4,.4),.3+Math.random()*.8,m.y+rnd(-.4,.4),.12,'#ffffff',.5)}
    for(const s of Lo.shr){const dd=Math.hypot(s.x-px,s.y-py);if(dd>70)continue;const v=avPut('s'+s.i,()=>mkShrine(s)),st=shrState(s.id),rt=rtOf(s);
      v.cry.position.y=(s.id==='sellado'?3.05:1.6)+Math.sin(tt*1.6)*.08;v.cry.rotation.y=tt*.9;if(st.done||dd<40)glow(s.x,v.cry.position.y,s.y,st.done?2.2:1.4,s.c,st.done?.35:.2+.08*Math.sin(tt*3));
      if(s.id==='memoria')v.parts.forEach((o,i)=>{o.userData.m.emissiveIntensity=(rt.on===i?2.6:.15)+(st.done?.8:0);if(rt.on===i)glow(o.position.x+s.x,1.1,o.position.z+s.y,1.6,RUNEC[i],.5)});
      if(s.id==='llamas')v.parts.forEach((o,i)=>{const lit=st.done||(rt.lit&&rt.lit[i]);if(lit){const fx=o.position.x+s.x,fz=o.position.z+s.y;glow(fx,1.25,fz,1.3+.2*Math.sin(tt*9+i),'#ffae40',.55);if(Math.random()<dt*12)part(fx*T+rnd(-3,3),fz*T+rnd(-3,3),Math.random()<.5?'#ffae40':'#ffe27a',30)}});
      if(s.id==='equilibrio'){const b=st.done?[1,1,1,1,1]:rt.bits||[0,0,0,0,0];v.parts.forEach((o,i)=>{o.userData.m.emissiveIntensity=b[i]?1.5:0;if(b[i])glow(o.position.x+s.x,.4,o.position.z+s.y,.9,s.c,.25)})}
      if(s.id==='sellado'){v.door.position.y=st.done?Math.max(-1.1,v.door.position.y-dt*.8):1.05;v.parts.forEach((o,i)=>{o.visible=!st['k'+i];o.position.y=.6+Math.sin(tt*2+i)*.1;o.rotation.y=tt*1.5;if(o.visible&&Math.hypot(o.position.x+s.x-px,o.position.z+s.y-py)<12)glow(o.position.x+s.x,.6,o.position.z+s.y,.8,'#e8cf7a',.3)})}
      if(s.id==='temple'&&rt.st==='run')ringFx(s.x,.32,s.y,16,'#ff7a5a',.25+.1*Math.sin(tt*4))}
    if(isNight())for(const n of G.npcs||[])if(n.atHome&&hyp(n.x-p.x,n.y-p.y)<30*T)glow(n.x/T+Math.cos(n.face||0)*.3,1,n.y/T+Math.sin(n.face||0)*.3,.9+.1*Math.sin(tt*7+n.x),'#ffcf70',.4)}
  for(const [k,v] of AV.vis)if(!v.seen){if(v.g.parent)v.g.parent.remove(v.g);AV.vis.delete(k)}
  lodTick(dt);if(typeof strTick==='function')strTick(dt);
}

/* ---------------- LOD por distancia: los detalles pequeños lejanos no se dibujan ---------------- */
function lodBuild(grp){
  AV.lod=[];AV.lodT=0;if(!grp)return;grp.updateMatrixWorld(true);const M=new THREE.Matrix4(),P=new V3(),Q=new THREE.Quaternion(),S=new V3();
  for(const o of grp.children){if(o.userData.str||o.isInstancedMesh||o.isLight)continue;const atO=Math.abs(o.position.x)+Math.abs(o.position.z)<.01;if(atO)continue;
    const bx=new THREE.Box3().setFromObject(o);if(bx.isEmpty())continue;const bs=bx.getBoundingSphere(new THREE.Sphere());if(bs.radius>60)continue;AV.lod.push({o,c:bs.center.clone(),r:bs.radius,big:true})}
  grp.traverse(o=>{if(!o.isInstancedMesh||!o.count||o.frustumCulled===false||(o.parent&&o.parent.userData.str))return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();if(!o.boundingSphere)o.computeBoundingSphere();
    const bs=o.boundingSphere;if(!bs||bs.radius>60)return;o.getMatrixAt(0,M);M.decompose(P,Q,S);const unit=o.geometry.boundingSphere.radius*Math.max(S.x,S.y,S.z);
    if(unit>2.6)return;const c=bs.center.clone().applyMatrix4(o.matrixWorld);AV.lod.push({o,c,r:bs.radius,small:unit<.9})});
}
function lodTick(dt){
  AV.lodT-=dt;if(AV.lodT>0||!AV.lod.length||!CAM)return;AV.lodT=.25;
  const q=(typeof QL!=='undefined'&&QL.lvl)||'alta',f={baja:.6,media:.8,alta:1,ultra:1.35}[q]||1,cp=CAM.position;
  for(const L of AV.lod){const d=L.c.distanceTo(cp)-L.r;L.o.visible=d<(L.big?240:L.small?42:100)*f}
}

/* ---------------- música: capa de combate en el valle ---------------- */
function avCombatLayer(tr,pos,bar,t,sp,note,sh){
  const k=G&&G.L&&G.L.world?(G.combatK||0):0;if(k<.05||!(tr===TRK.world||tr===TRK.night))return;
  if(pos===0||pos===3||pos===4||pos===6){tone(pos===0?64:78,t,.32,'sine',.3*k,A.mus,38);nz(t,.12,.12*k,A.mus,260,110)}
  oTone(mtof(note(sh+(pos%2?2:0))-12),t,sp*.5,INS.str,.05*k);
  if(pos===7&&bar%2===1)oTone(mtof(note(sh+4)),t,sp*1.8,INS.horn,.09*k);
}

/* ---------------- música: capa de combate en los capítulos ----------------
   Según la intensidad: bombo en cada pulso (y contratiempo al final del compás), caja, charles, bajo que salta de octava
   y cuerdas en staccato. Con la intensidad a cero la música queda como estaba. */
function chapCombatLayer(tr,pos,bar,t,sp,note,sh,chip){
  const k=G&&G.L&&!G.L.world?(G.combatK||0):0;if(k<.05)return;
  const epic=tr.lead==='sawtooth';
  if(pos%2===0||(k>.6&&pos===7))tone(pos===0?62:70,t,.2,'sine',(epic?.12:.24)*k,A.mus,40);
  if(pos===2||pos===6)nz(t,.08,.14*k,A.mus,1700,700);
  if(k>.3&&(pos&1))nz(t,.025,.05*k,A.mus,8000);
  const bass=mtof(note(sh)-24+(pos%2?12:0));
  if(chip)tone(bass,t,sp*.45,'square',.05*k,A.mus);else oTone(bass,t,sp*.45,INS.cello,.08*k);
  if(k>.5&&!chip)oTone(mtof(note(sh+[0,2,4,2][pos&3])),t,sp*.35,INS.str,.03*k);
}

/* ---------------- HUD, mapa e inventario ---------------- */
function avHUD(){
  if(!G||!G.p||state!=='play')return;const a=AVS(),k=invN(a.quick)?a.quick:CONS.find(c=>invN(c)>0);
  const p=G.p;if(p.swim){txt(p.dive>0?'BUCEANDO':'NADANDO · SHIFT bucear',480,430,13,'#bfefff','center',true)}
  if(G.L.world){const Lo=avLayout();if(Lo)for(const s of Lo.shr){const rt=rtOf(s);
    if(s.id==='llamas'&&rt.st==='run'){txt('LLAMAS: '+Math.ceil(rt.left)+' s  ·  '+rt.lit.filter(b=>b).length+'/4',480,66,15,rt.left<8?'#ff8a5a':'#ffae40','center',true)}
    if(s.id==='temple'&&rt.st==='run')txt('PRUEBA DEL TEMPLE · OLEADA '+(rt.w+1)+'/3',480,66,15,'#ff7a5a','center',true);
    if(s.id==='memoria'&&rt.st==='input')txt('MEMORIA · '+rt.i+'/'+rt.seq.length,480,66,15,'#9fd8ff','center',true)}}
}
function avMap(ox,oy,s){
  const Lo=avLayout();if(!Lo)return;const a=AVS();
  for(const q of Lo.shr){const st=shrState(q.id);if(!st.seen)continue;const x=ox+q.x*s,y=oy+q.y*s;ctx.save();ctx.translate(x,y);ctx.rotate(PI/4);ctx.fillStyle=st.done?q.c:'rgba(10,8,30,.9)';ctx.strokeStyle=q.c;ctx.lineWidth=2;ctx.fillRect(-5,-5,10,10);ctx.strokeRect(-5,-5,10,10);ctx.restore()}
  if(hasItem('brujula'))for(const m of Lo.mem)if(!a.mem.includes(m.id)){ctx.fillStyle='rgba(191,232,255,'+(.55+.35*Math.sin(tt*4+m.ph))+')';ctx.beginPath();ctx.arc(ox+m.x*s,oy+m.y*s,2.6,0,PI*2);ctx.fill()}
  txt('◆ Santuarios '+SHR.filter(q=>shrState(q.id).done).length+'/5   ✦ Recuerdos '+a.mem.length+'/15',ox+6,oy+WHD*s-8,11,'#bfe8ff');
}
function drawInv(){
  dim();panel(70,24,820,492);txt('INVENTARIO',480,54,26,'#ffd84a','center',true,FSER);
  const a=AVS(),tabs=['OBJETOS','RECUERDOS','SANTUARIOS','EQUIPO'];UI.avTab=UI.avTab||0;
  tabs.forEach((t,i)=>uiBtn(t+(UI.avTab===i?' ●':''),104+i*190,72,180,30,()=>{UI.avTab=i;sfx('select')},{sz:12}));
  const T0=UI.avTab;let y=120;
  if(T0===0){
    const ks=Object.keys(ITEMS).filter(k=>ITEMS[k].kind!=='eq'&&(invN(k)>0||CONS.includes(k)));
    for(const k of ks){const it=ITEMS[k],n=invN(k);ctx.fillStyle=it.c;ctx.globalAlpha=n?1:.35;ctx.beginPath();ctx.arc(110,y+18,11,0,PI*2);ctx.fill();ctx.globalAlpha=1;
      txt(it.n+'  ×'+n+(a.quick===k?'   ★ RÁPIDO (X)':''),132,y+11,14,n?'#fff':'#8a90a8');txt(it.d,132,y+29,11,'#a9b4e8');
      if(it.kind==='cons'){uiBtn('USAR',616,y+4,100,28,()=>{if(useItem(k))uiToast(it.n+' usado',1.6)},{sz:12,off:!n});uiBtn('ASIGNAR A X',724,y+4,140,28,()=>{a.quick=k;sfx('select');uiToast(it.n+' asignado a la tecla X',2)},{sz:11})}
      y+=46}
    txt('Los hábitos derrotados a veces sueltan consumibles. X usa el objeto rápido en cualquier momento.',480,y+16,11,'#9fb4c8','center',false)}
  if(T0===1){txt('Recuerdos encontrados: '+a.mem.length+' / 15  ·  cada 5 recuerdos ganas un corazón',480,y,13,'#bfe8ff','center');y+=18;
    for(let i=0;i<15;i++){const got=a.mem.includes(i),cx=98+(i%3)*258,cy=y+((i/3)|0)*66;rr(cx,cy,248,58,8);ctx.fillStyle=got?'rgba(191,232,255,.12)':'rgba(255,255,255,.04)';ctx.fill();
      txt(REG[(i/3)|0].n,cx+10,cy+13,10,got?'#bfe8ff':'#6a7090');(got?wrap(MEMS[i],228,11):['???']).slice(0,3).forEach((l,j)=>txt(l,cx+10,cy+29+j*13,11,got?'#fff':'#55607a'))}}
  if(T0===2){for(const s of SHR){const st=shrState(s.id),stt=st.done?'SUPERADO ✓':st.seen?'DESCUBIERTO':'SIN DESCUBRIR';
      txt('◆ '+s.n,104,y+10,15,st.done?s.c:'#fff');txt(stt,856,y+10,12,st.done?'#7dffb0':st.seen?'#ffe27a':'#8a90a8','right');
      txt(st.seen?s.h:'Explora '+REG[SHR.indexOf(s)].n+' para encontrarlo.',104,y+30,11,'#a9b4e8');txt('Recompensa: '+s.rw,104,y+46,10,'#ffd84a');y+=68}}
  if(T0===3){txt('ARMA EQUIPADA',104,y+8,13,'#ffd84a');txt(W().n+' · '+W().d,104,y+28,12,'#fff');uiBtn('CAMBIAR ARMA',684,y,180,30,()=>uiOpen('arsenal'),{sz:12});y+=60;
    txt('ACCESORIOS',104,y,13,'#ffd84a');y+=18;for(const k of ['amuleto','pluma']){const it=ITEMS[k],h=hasItem(k);txt((h?'✓ ':'✗ ')+it.n,104,y+8,13,h?it.c:'#6a7090');txt(h?it.d:'Se consigue en un santuario.',104,y+26,11,'#a9b4e8');y+=44}
    txt('MEJORAS DE LA TIENDA',104,y+6,13,'#ffd84a');y+=24;const U={vida:'Vida',filo:'Filo',energia:'Energía',vel:'Velocidad',innov:'Innovación'};
    Object.keys(U).forEach((k,i)=>txt(U[k]+'  nivel '+upLv(k),104+(i%3)*250,y+((i/3)|0)*22,12,'#fff'));y+=50;
    txt('Corazones: '+G.maxhp/2+'  ·  Skin: '+((SKINS[SV.skin]||{}).n||SV.skin),104,y,12,'#cfd8ff')}
  uiBtn('VOLVER  [ESC]',380,470,200,32,uiBack,{sz:12});
}
