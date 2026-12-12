/* =====================================================================
   COMBATE EN EQUIPO (online)
   - Ataque coordinado: golpear al mismo enemigo que un compañero (<2 s) hace
     +25 % y sube el COMBO DE GRUPO. Remate en equipo, formación y reparto.
   - SINCRONÍA: barra compartida (la lleva el anfitrión del cooperativo).
   - Combo de equipo: con la barra llena, uno lo lanza (B / LT+RT / EQUIPO) y
     los demás tienen 3 s para unirse. Dúo «Doble Engranaje» (2) o cuarteto
     «Gran Circuito» (3-4), con cinemática corta para toda la zona.
   ===================================================================== */
const TC={win:3000,sy:0,cg:0,cgT:0,lastCo:null,rem:0,lastHit:0,call:null,myCall:0,myCallT:0,join:null,callFail:false,done:{},n:0,lastKey:'',
  launch:null,launchT:0,run:null,pend:null,fm:false,tgtN:new Map(),pad:false,cue:''};
const TC_WIN=2000;

function tcOn(){return !!(G&&G.p&&G.L&&!G.pvp&&OL.sala&&coChap(CO.z)&&CO.role!=='solo'&&coGroupN()>0)}
function tcAdd(v){if(CO.role!=='host')return;TC.sy=clamp(TC.sy+v,0,100)}
function tcFormation(){return TC.fm}
function tcDefK(){return TC.fm?.9:1}
function tcPeerTk(tk){for(const R of OL.peers.values())if(R.tk===tk&&R.P&&R.vis)return R;return null}

/* ---------------- en el anfitrión: golpes coordinados y remates ---------------- */
function tcCoord(e,d){
  if(CO.role!=='host'||!coGroupN())return d;
  const by=CO.hitBy||CO.tk,now=performance.now();if(by==='team')return d;
  if(e.stunned&&e.stunBy&&e.stunBy!==by&&d>=e.hp&&e.type!=='boss'){TC.rem++;tcAdd(12);banner('¡REMATE EN EQUIPO!','#7dffb0',1.4);ring(e.x,e.y,54,'#7dffb0')}
  let k=1;
  if(e.lhBy&&e.lhBy!==by&&now-(e.lhT||0)<TC_WIN){k=1.25;TC.cg++;TC.cgT=3;tcAdd(3);TC.lastCo={k,by,t:now};fl(e.x,e.y-e.r-16,'¡COORDINADO!','#7dffb0');for(let i=0;i<6;i++)part(e.x,e.y,'#7dffb0',110)}
  e.lhBy=by;e.lhT=now;return d*k;
}
/* reparto: penaliza al jugador que ya tiene muchos enemigos encima */
function tcTgtCost(o,d){return d+45*(TC.tgtN.get(o)||0)}
function tcTgtAdd(o){TC.tgtN.set(o,(TC.tgtN.get(o)||0)+1)}

/* ---------------- llamada y unión ---------------- */
function tcCanPress(){return tcOn()&&state==='play'&&!TC.run&&((TC.call&&TC.call.tk!==CO.tk&&!TC.join)||(TC.sy>=100&&!TC.myCall))}
function tcPress(){
  if(!tcOn()||TC.run)return;const now=performance.now();
  if(TC.call&&TC.call.tk!==CO.tk){if(!TC.join){TC.join=[TC.call.tk,TC.call.id];sfx('select');msg('¡Te uniste al COMBO DE EQUIPO!',2);OL.wantAct=true}return}
  if(TC.sy<100){msg('La SINCRONÍA aún no está llena: pelead juntos',2);return}
  if(TC.myCall)return;
  TC.myCall=1+((Date.now()/100|0)%999983);TC.myCallT=now;TC.callFail=false;TC.okCall=false;sfx('appear');banner('¡COMBO DE EQUIPO! Uníos en 3 s','#7dffb0',2);OL.wantAct=true;
}
/* lo que viaja en la presencia de cada jugador */
function tcState(o){
  const now=performance.now();
  if(TC.myCall&&now-TC.myCallT<TC.win+600)o.tcc=TC.myCall;
  if(TC.join)o.tcj=TC.join;
}
function tcRecv(R,pr){
  R.tcc=coN(pr.tcc,1,1e6)||0;
  R.tcj=Array.isArray(pr.tcj)&&pr.tcj.length===2?[coN(pr.tcj[0],1,4e9)||0,coN(pr.tcj[1],1,1e6)||0]:null;
}
/* lo que viaja en la instantánea del anfitrión */
function tcSnap(o){o.y=Math.round(TC.sy);if(TC.cg)o.g=TC.cg;if(TC.launch&&performance.now()-TC.launchT<5000)o.tc=TC.launch}
function tcApply(R,co){
  TC.sy=clamp(coN(co.y,0,100)||0,0,100);const g=coN(co.g,0,9999)||0;if(g>TC.cg){TC.cgT=3}TC.cg=g;
  const L=co.tc;if(!Array.isArray(L)||L.length<6)return;
  const n=coN(L[0],1,1e6),k=coN(L[1],2,4),cx=coN(L[2],-1e6,1e6),cy=coN(L[3],-1e6,1e6);if(n==null||k==null||cx==null||cy==null)return;
  const key=R.tk+':'+n;if(key===TC.lastKey)return;TC.lastKey=key;
  const tks=L.slice(4,8).map(v=>coN(v,1,4e9)).filter(v=>v);
  tcStart(n,k|0,cx,cy,tks);
}

/* ---------------- tictac (todos) ---------------- */
function tcTick(dt){
  const now=performance.now();TC.tgtN.clear();
  if(!tcOn()){TC.fm=false;TC.call=null;if(!TC.run){TC.myCall=0;TC.join=null}if(CO.role!=='host'&&!OL.sala)TC.sy=0;return}
  const p=G.p;TC.fm=!p.dead&&coPeers().some(R=>R.vis&&!R.P.d&&hyp(R.q.x-p.x,R.q.y-p.y)<7*T);
  if(TC.cgT>0){TC.cgT-=dt;if(TC.cgT<=0&&CO.role==='host')TC.cg=0}
  /* llamada activa: la mía o la de un compañero */
  if(TC.myCall&&now-TC.myCallT>TC.win+600){if(!TC.run&&!TC.okCall){TC.callFail=true;msg('Nadie se unió al combo a tiempo',2.2)}TC.myCall=0;TC.okCall=false}
  let call=TC.myCall?{tk:CO.tk,id:TC.myCall,t0:TC.myCallT}:null;
  if(!call)for(const R of coPeers())if(R.tcc&&R.vis){const k=R.tk+':'+R.tcc;if(!TC.seen||TC.seen.k!==k)TC.seen={k,t0:now};call={tk:R.tk,id:R.tcc,t0:TC.seen.t0};break}
  TC.call=call;if(TC.join&&(!call||call.tk!==TC.join[0]||call.id!==TC.join[1]))TC.join=null;
  if(CO.role==='host'&&call&&!TC.done[call.tk+':'+call.id]){
    const parts=[call.tk];if(call.tk!==CO.tk&&TC.join)parts.push(CO.tk);
    for(const R of coPeers())if(R.tk!==call.tk&&R.tcj&&R.tcj[0]===call.tk&&R.tcj[1]===call.id)parts.push(R.tk);
    const all=coPeers().length+1;
    if(parts.length>=all||now-call.t0>TC.win){TC.done[call.tk+':'+call.id]=1;if(parts.length>=2&&TC.sy>=100)tcLaunch(parts.slice(0,4))}
  }
  if(TC.pend&&now-(TC.pendT||0)>6000)TC.pend=null;   /* si tardas en poder verla, ya no se reproduce */
  if(TC.pend&&state==='play'&&!TC.run){const a=TC.pend;TC.pend=null;tcStart(...a)}
  if(state==='play'){
    if(pr('KeyB'))tcPress();
    let pad=false;try{for(const g of navigator.getGamepads?navigator.getGamepads():[])if(g&&g.buttons[6]&&g.buttons[7]&&g.buttons[6].value>.5&&g.buttons[7].value>.5)pad=true}catch(e){}
    if(pad&&!TC.pad)tcPress();TC.pad=pad;
  }
}
function tcLaunch(tks){
  const pos=tks.map(tk=>tk===CO.tk?G.p:(tcPeerTk(tk)||{}).q).filter(Boolean);if(pos.length<2)return;
  let cx=pos.reduce((s,q)=>s+q.x,0)/pos.length,cy=pos.reduce((s,q)=>s+q.y,0)/pos.length;
  const es=G.enemies.filter(e=>!e.dead&&hyp(e.x-cx,e.y-cy)<12*T);
  if(es.length){const ex=es.reduce((s,e)=>s+e.x,0)/es.length,ey=es.reduce((s,e)=>s+e.y,0)/es.length;cx=cx*.5+ex*.5;cy=cy*.5+ey*.5}
  TC.n++;const k=Math.min(4,Math.max(2,tks.length));
  TC.launch=[TC.n,k,Math.round(cx),Math.round(cy),...tks];TC.launchT=performance.now();TC.sy=0;TC.okCall=true;
  tcStart(TC.n,k,cx,cy,tks);
}

/* ---------------- la cinemática del combo ---------------- */
function tcStart(n,k,cx,cy,tks){
  stat('combos');
  if(!G||!G.p||!G.L||TC.run)return;
  if(state==='pause'||state==='map'){UI.panel=null;state='play'}
  if(state!=='play'){TC.pend=[n,k,cx,cy,tks];TC.pendT=performance.now();return}
  const acts=[];for(const tk of tks){if(tk===CO.tk)acts.push({e:G.p,me:true});else{const R=tcPeerTk(tk);if(R){R.cine=true;acts.push({e:R.q,R})}}}
  for(const a of acts){const e=a.e;a.x0=e.x;a.y0=e.y;a.f0=e.face}
  if(tks.includes(CO.tk)){TC.myCall=0;TC.join=null;TC.okCall=true}
  const R0=(k===2?1.7:2.4)*T,m=Math.max(acts.length,1),a0=k===2?0:-PI/2;
  for(let i=0;i<acts.length;i++){const a=acts[i],ang=a0+i*PI*2/m;a.sx=cx+Math.cos(ang)*R0;a.sy=cy+Math.sin(ang)*R0;a.ex=cx-Math.cos(ang)*R0;a.ey=cy-Math.sin(ang)*R0;a.ang=ang}
  const names=acts.map(a=>a.me?olNick():a.R.name);
  TC.run={n,k,cx,cy,ca:tcCamAngle(cx,cy),acts,t:0,ph:0,hit:false,gy:6.5,gr:0,rune:0,beam:0,pil:0,flash:0,names,title:k===2?'¡DOBLE ENGRANAJE!':'¡GRAN CIRCUITO!',sub:(k===2?'DÚO':k===3?'TRÍO':'CUARTETO')+' · '+names.join(' · ')};
  sfx('select');
  cine(k===2?tcDuo():tcQuartet(),()=>{TC.run=null},{skip:false,bars:70,cleanup:tcRestore});
}
function tcPlace(a,x,y,face){const e=a.e;e.x=x;e.y=y;e.face=face;if(e.an){e.an.px=x;e.an.py=y;e.an.vx=0;e.an.vy=0}}
/* dirección de cámara con la vista más despejada (casas, árboles, rocas) */
function tcCamAngle(cx,cy){
  let best=0,bs=1e9;for(let i=0;i<16;i++){const a=i/16*PI*2;let sc=0;for(let d=1;d<=7;d+=.5){if(blocked(cx+Math.cos(a)*d*T,cy+Math.sin(a)*d*T,6))sc+=8-d}if(sc<bs){bs=sc;best=a}}
  return best;
}
function tcDuo(){
  const r=TC.run,X=r.cx/T,Z=r.cy/T,face=a=>Math.atan2(r.cy-a.e.y,r.cx-a.e.x),A=r.ca;
  const C=(a,d,h,ty,f)=>CV([X+Math.cos(a)*d,h,Z+Math.sin(a)*d],[X,ty,Z],f);
  return [
    {d:.9,on:()=>{r.ph=1;for(const a of r.acts){tcPlace(a,a.sx,a.sy,0);a.e.face=face(a);a.e.chg=.6}sfx('appear')},
      tick:(dt)=>{for(const a of r.acts){a.e.chg=.6;a.e.face=face(a)}},cam:k=>C(A+.4-k*.15,3.3-k*.5,.85+k*.25,1.05,.72)},
    {d:1,on:()=>{r.ph=2;sfx('slash');for(const a of r.acts){a.e.chg=0;a.e.sw=.3}},
      tick:(dt,c)=>{const k=clamp(c.t/1,0,1),q=k*k*(3-2*k);for(const a of r.acts){const x=a.sx+(a.ex-a.sx)*q,y=a.sy+(a.ey-a.sy)*q;tcPlace(a,x,y,Math.atan2(a.ey-a.sy,a.ex-a.sx));a.e.sw=.3;a.e.moving=true}
        if(k>.5&&!r.mid){r.mid=1;sfx('hit');G.shk=Math.max(G.shk,5);r.flash=.35}},cam:k=>C(A+.25+k*.8,3.9,1.3+k*.5,1,.8)},
    {d:1.3,on:()=>{r.ph=3;sfx('nova');for(const a of r.acts){a.e.sw=0;a.e.moving=false;a.e.face=face(a)+PI;a.e.chg=.4}},
      tick:(dt,c)=>{const k=clamp(c.t/1.3,0,1);r.gy=6.5-5.2*k*k;r.gr+=dt*(3+9*k);if(k>.88&&!r.hit)tcImpact()},cam:k=>C(A,5.4,1.9+k*.9,1.3+(1-k)*2.6,.9)},
    {d:1,on:()=>{r.ph=4;for(const a of r.acts){a.e.chg=0;a.e.jmp=.25}},tick:(dt)=>{r.gr+=dt*2},cam:k=>C(A-.15,5.8+k*.6,2.6+k*.8,1,.9)}
  ];
}
function tcQuartet(){
  const r=TC.run,X=r.cx/T,Z=r.cy/T,face=a=>Math.atan2(r.cy-a.e.y,r.cx-a.e.x),A=r.ca;
  const C=(a,d,h,ty,f)=>CV([X+Math.cos(a)*d,h,Z+Math.sin(a)*d],[X,ty,Z],f);
  return [
    {d:1,on:()=>{r.ph=1;for(const a of r.acts){tcPlace(a,a.sx,a.sy,0);a.e.face=face(a);a.e.chg=.6}sfx('appear')},
      tick:(dt,c)=>{r.rune=clamp(c.t/1,0,1);for(const a of r.acts){a.e.chg=.6;a.e.face=face(a)}},cam:k=>C(A+.3+k*.5,6.2,4.6-k*1.2,.4,.86)},
    {d:1,on:()=>{r.ph=2;sfx('select');sfx('appear')},
      tick:(dt,c)=>{r.beam=clamp(c.t/.6,0,1);r.gr+=dt*4;for(const a of r.acts){a.e.chg=0;a.e.jmp=c.t<.7?.3:0}},cam:k=>C(A+.8+k*.9,5.2,2+k*1.3,1.3,.84)},
    {d:1.2,on:()=>{r.ph=3;sfx('nova')},
      tick:(dt,c)=>{const k=clamp(c.t/1.2,0,1);r.pil=k;r.gr+=dt*(6+10*k);if(k>.85&&!r.hit)tcImpact()},cam:k=>C(A+.2,6.2,1.2+k*4.6,1.6+k*2.6,.92)},
    {d:1,on:()=>{r.ph=4},tick:(dt,c)=>{r.pil=Math.max(0,1-c.t*1.4);r.beam=Math.max(0,1-c.t*1.6);r.gr+=dt*3},cam:k=>C(A,6.4+k*.5,4+k*.8,.8,.92)}
  ];
}
function tcImpact(){
  const r=TC.run;if(!r||r.hit)return;r.hit=true;r.flash=1;
  shockAt(r.cx,r.cy,r.k===2?2:2.6);ring(r.cx,r.cy,r.k===2?150:200,'#ffd84a');ring(r.cx,r.cy,96,'#ffffff');ring(r.cx,r.cy,60,'#7dffb0');
  for(let i=0;i<70;i++)part(r.cx+rnd(-30,30),r.cy+rnd(-30,30),i%3?'#ffd84a':'#ffffff',240);
  G.shk=Math.max(G.shk,14);G.hitstop=Math.max(G.hitstop,.12);sfx('nova');sfx('kill');
  if(r.acts.some(a=>a.me))furyAdd(25);
  if(CO.role==='host'){let n=0;CO.hitBy='team';try{for(const e of G.enemies){if(e.dead||e.pvp||hyp(e.x-r.cx,e.y-r.cy)>10*T)continue;n++;
      const d=e.type==='boss'?e.max*(r.k===2?.1:.16):(r.k===2?14:20);hurtEnemy(e,d,Math.atan2(e.y-r.cy,e.x-r.cx),320,true,3);if(!e.dead&&e.type!=='boss')stunAdd(e,1e6)}}finally{CO.hitBy=null}
    TC.lastHit=n}
}
function tcRestore(){
  const r=TC.run;if(!r)return;if(!r.hit)tcImpact();
  for(const a of r.acts){const e=a.e;tcPlace(a,a.x0,a.y0,a.f0);e.chg=0;e.sw=0;e.jmp=0;e.moving=false;if(a.R){a.R.cine=false;a.R.snap=true}}
  if(G&&G.p)G.c3={x:G.p.x,y:G.p.y,vx:0,vy:0};
}

/* ---------------- efectos 3D (dentro del render) ---------------- */
let TC_M=null;
function tcMeshes(){
  if(TC_M)return TC_M;const add=c=>new THREE.MeshBasicMaterial({color:col3(c),transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const sh=new THREE.Shape(),Nt=12,R1=1,R2=.8;for(let i=0;i<Nt*4;i++){const a=i/(Nt*4)*PI*2,rr=(i%4<2)?R1:R2;const x=Math.cos(a)*rr,y=Math.sin(a)*rr;if(i)sh.lineTo(x,y);else sh.moveTo(x,y)}
  const hole=new THREE.Path();hole.absarc(0,0,.38,0,PI*2,true);sh.holes.push(hole);
  const gm=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.22,bevelEnabled:true,bevelThickness:.04,bevelSize:.03,bevelSegments:1,curveSegments:6}),new THREE.MeshStandardMaterial({color:col3('#e0a823'),metalness:.85,roughness:.28,emissive:col3('#6a4200'),emissiveIntensity:.9}));
  gm.position.z=-.11;const gear=new THREE.Group();gear.add(gm);gear.gm=gm;
  const rune=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshBasicMaterial({map:eterRuneTex(),color:col3('#ffe27a').multiplyScalar(2.4),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));rune.rotation.x=-PI/2;
  const pil=new THREE.Mesh(new THREE.CylinderGeometry(.55,1,1,24,1,true),add('#ffd98a'));
  for(const m of [gear,rune,pil]){m.visible=false;m.frustumCulled=false;m.renderOrder=5;SCENE.add(m)}
  TC_M={gear,rune,pil};return TC_M;
}
function tcSync(dt){
  const r=TC.run;
  if(!r){if(TC_M)for(const k in TC_M)TC_M[k].visible=false;return}
  const M=tcMeshes();for(const k in M)if(M[k].parent!==SCENE)SCENE.add(M[k]);
  const X=r.cx/T,Z=r.cy/T,t=performance.now()/1000;r.flash=Math.max(0,r.flash-dt*1.6);
  for(const a of r.acts){const e=a.e;glow(e.x/T,1,e.y/T,1.5+Math.sin(t*9)*.15,'#ffd84a',.28);ringFx(e.x/T,.04,e.y/T,.9,'#ffd84a',.7);
    if(r.ph===2&&r.k===2)slashFx(e.x/T,1,e.y/T,1.3,t*14,'#ffe27a',.55)}
  M.gear.visible=r.k===2&&r.ph>=3;if(M.gear.visible){const s=r.ph>=4?1.9+Math.sin(t*6)*.06:1.1+.8*(1-r.gy/6.5);M.gear.scale.set(s,s,s);M.gear.position.set(X,Math.max(1.9,r.gy+1.2),Z);M.gear.rotation.set(0,Math.atan2(Math.cos(r.ca),Math.sin(r.ca)),0);M.gear.gm.rotation.z=r.gr}
  M.rune.visible=r.k>2&&r.rune>0;if(M.rune.visible){const s=3.2*r.rune;M.rune.scale.set(s,s,s);M.rune.position.set(X,.06,Z);M.rune.rotation.z=r.gr*.4}
  M.pil.visible=r.k>2&&r.pil>0;if(M.pil.visible){M.pil.scale.set(.35+r.pil*.75,14*r.pil,.35+r.pil*.75);M.pil.position.set(X,7*r.pil,Z);M.pil.material.opacity=.1+.22*r.pil}
  if(r.k>2&&r.beam>0){const L=r.acts;for(let i=0;i<L.length;i++){const a=L[i].e,b=L[(i+1)%L.length].e;
      for(let s=0;s<=12;s++){const u=s/12;glow((a.x+(b.x-a.x)*u)/T,1.1,(a.y+(b.y-a.y)*u)/T,.34*r.beam,'#7dffb0',.45)}
      for(let s=0;s<=6;s++){const u=s/6;glow((a.x+(r.cx-a.x)*u)/T,1.1+u*.8,(a.y+(r.cy-a.y)*u)/T,.3*r.beam,'#bfe6ff',.4)}}}
  if(r.ph>=3)ringFx(X,.05,Z,(r.k===2?5:7)*(1-r.flash*.5),'#ffd84a',.6+r.flash);
  if(r.flash>0)glow(X,1.2,Z,6*r.flash,'#fff2c0',.6*r.flash);
}

/* ---------------- HUD ---------------- */
function tcHUD(){
  if(!tcOn()||state!=='play')return;
  const x=16,y=94,w=160,f=TC.sy/100,full=TC.sy>=100,t=performance.now()/1000;
  txt('SINCRONÍA'+(full?' · ¡LLENA! [B]':''),x,y,9,full?'#7dffb0':'#9fb4ff','left',false);
  ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(x,y+6,w,6);ctx.fillStyle=full?'rgba(125,255,176,'+(.7+.3*Math.sin(t*8))+')':'#7db8ff';ctx.fillRect(x,y+6,w*f,6);
  if(TC.fm)txt('FORMACIÓN · −10% daño',x,y+24,9,'#ffe9a0','left',false);
  if(TC.cg>=2&&TC.cgT>0){ctx.globalAlpha=clamp(TC.cgT,0,1);txt('COMBO DE GRUPO ×'+TC.cg,480,112,18,'#7dffb0','center',true,FSER);ctx.globalAlpha=1}
  const now=performance.now();
  if(TC.call&&TC.call.tk!==CO.tk){const R=tcPeerTk(TC.call.tk),left=Math.max(0,(TC.win-(now-TC.call.t0))/1000);
    txt(TC.join?'Te uniste · ¡preparados!':'¡'+(R?R.name:'Un compañero')+' lanza un COMBO DE EQUIPO! Pulsa B · '+left.toFixed(1)+' s',480,140,15,'#7dffb0','center',true)}
  else if(TC.myCall){const n=coPeers().filter(R=>R.tcj&&R.tcj[0]===CO.tk&&R.tcj[1]===TC.myCall).length;txt('COMBO DE EQUIPO · '+(n?n+' compañero'+(n>1?'s':'')+' listo'+(n>1?'s':''):'esperando a que se unan…'),480,140,15,'#7dffb0','center',true)}
  else if(full)txt('¡SINCRONÍA LLENA! Pulsa B para un COMBO DE EQUIPO',480,140,13,'#7dffb0','center',false);
}
function tcDraw(){
  const r=TC.run;if(!r||state!=='cine')return;
  if(r.ph===1){txt('COMBO DE EQUIPO',480,84,14,'#ffd84a','center',true,FSER);txt(r.sub,480,104,12,'#dfe6ff','center',false)}
  if(r.ph>=3&&r.hit){const a=Math.min(1,(1-r.flash)*2);ctx.globalAlpha=a;const g=ctx.createLinearGradient(0,206,0,306);g.addColorStop(0,'rgba(4,6,18,0)');g.addColorStop(.5,'rgba(4,6,18,.62)');g.addColorStop(1,'rgba(4,6,18,0)');ctx.fillStyle=g;ctx.fillRect(0,206,960,100);
    txt(r.title,480,250,44,'#ffe27a','center',true,FSER);txt(r.sub,480,288,14,'#ffffff','center',false);ctx.globalAlpha=1}
}
