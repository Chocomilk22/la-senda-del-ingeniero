/* =====================================================================
   EXTRAS: ciclo de día y noche, Chispa (compañera), Golpe Maestro,
   logros y modo foto
   ===================================================================== */
const DAYLEN=420;
const sm3=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const mixN=(a,b,k)=>a+(b-a)*k,mixA=(a,b,k)=>[mixN(a[0],b[0],k),mixN(a[1],b[1],k),mixN(a[2],b[2],k)];
const PC1=new THREE.Color(),PC2=new THREE.Color();
function mixC(a,b,k){return PC1.set(a).lerp(PC2.set(b),k)}

/* ---------------- DÍA Y NOCHE (solo en el Valle) ---------------- */
let TODC=null,TODT=-1;
function todInfo(){
  const raw=G&&G.tod!=null?G.tod:.1;if(TODT===raw&&TODC)return TODC;TODT=raw;
  const t=((raw%1)+1)%1;
  const dawn=t>.94?sm3(.94,1,t):0,nk=sm3(.54,.62,t)*(1-dawn);
  const gk=Math.max(1-sm3(0,.09,t),sm3(.42,.53,t)*(1-sm3(.57,.64,t)),dawn);
  const night=nk>.5;let d;
  if(!night){const u=t>.9?0:clamp(t/.58,0,1);d=[Math.cos(PI*u)*.85,.22+.8*Math.sin(PI*u),.38]}
  else{const v=clamp((t-.58)/.42,0,1);d=[-Math.cos(PI*v)*.6,.5+.35*Math.sin(PI*v),-.45]}
  const l=Math.hypot(d[0],d[1],d[2]);d=[d[0]/l,d[1]/l,d[2]/l];
  const sunI=night?1.25*(2*nk-1):3.4*(1-2*nk)*(1-.3*gk)+.01;
  return TODC={t,nk,gk,night,dir:d,sunI};
}
function isNight(){return !!(G&&G.L&&G.L.world&&todInfo().nk>.5)}
function applyTOD(){
  const I=todInfo(),E=ENV,B=ENVS.world,nk=I.nk,gk=I.gk;
  E.sunD=I.dir;E.sunI=I.sunI;SUN.intensity=I.sunI;
  if(I.night)SUN.color.set('#9db8ff');else SUN.color.copy(mixC('#fff0d4','#ff9a50',gk));
  HEMI.intensity=.15+.3*nk;
  SCENE.backgroundIntensity=B.bgI*mixN(1,.05,nk)*(1-.25*gk);
  SCENE.environmentIntensity=B.envI*mixN(1,.24,nk)*(1-.18*gk);
  RN.toneMappingExposure=B.exp*mixN(1,.95,nk);
  if(SCENE.fog){SCENE.fog.color.copy(mixC('#b4cbd8','#e6b890',gk*.8)).lerp(PC2.set('#0a1226'),nk);SCENE.fog.density=B.fd*mixN(1,1.45,nk)*fogAltK()}
  E.tS=mixA(B.tS,[.74,.88,1.3],nk);E.tH=mixA(mixA(B.tH,[1.16,1,.8],gk),[.84,.95,1.22],nk);E.bloom=mixN(B.bloom,.6,nk);
  if(G.regTH)E.tH=[E.tH[0]*G.regTH[0],E.tH[1]*G.regTH[1],E.tH[2]*G.regTH[2]];
  bosqTOD(E,1-nk);
}
function skyObjs(){
  if(R3.sky)return R3.sky;
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const sc=mk(1024,512),x=sc.getContext('2d'),R=rng(4242);x.fillStyle='#000';x.fillRect(0,0,1024,512);
  for(let i=0;i<1100;i++){const px=R()*1024,py=R()*512,b=R(),r=b>.97?1.6:b>.8?1:.6;x.fillStyle=b>.93?(R()<.5?'#bcd4ff':'#ffe9c0'):'rgba(255,255,255,'+(.35+b*.6)+')';x.beginPath();x.arc(px,py,r,0,PI*2);x.fill();
    if(b>.985){const g=x.createRadialGradient(px,py,0,px,py,6);g.addColorStop(0,'rgba(200,220,255,.5)');g.addColorStop(1,'rgba(200,220,255,0)');x.fillStyle=g;x.fillRect(px-6,py-6,12,12)}}
  const st=new THREE.CanvasTexture(sc);st.colorSpace=THREE.SRGBColorSpace;st.wrapS=st.wrapT=THREE.RepeatWrapping;st.repeat.set(3,2);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(430,24,12),new THREE.MeshBasicMaterial({map:st,side:THREE.BackSide,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));
  dome.frustumCulled=false;dome.renderOrder=-5;
  const mc=mk(128,128),m=mc.getContext('2d');let g=m.createRadialGradient(56,52,6,64,64,60);g.addColorStop(0,'#ffffff');g.addColorStop(.8,'#dfe6f6');g.addColorStop(.97,'#b8c4dc');g.addColorStop(1,'rgba(184,196,220,0)');m.fillStyle=g;m.beginPath();m.arc(64,64,62,0,PI*2);m.fill();
  for(const [cx,cy,r] of [[44,48,11],[78,40,7],[84,78,13],[52,86,8],[66,62,5],[30,72,5]]){m.fillStyle='rgba(120,135,170,.38)';m.beginPath();m.arc(cx,cy,r,0,PI*2);m.fill();m.fillStyle='rgba(255,255,255,.2)';m.beginPath();m.arc(cx-1.5,cy-1.5,r*.7,0,PI*2);m.fill()}
  const mt=new THREE.CanvasTexture(mc);mt.colorSpace=THREE.SRGBColorSpace;
  const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:mt,color:new THREE.Color(1.5,1.55,1.7),transparent:true,depthWrite:false,fog:false,toneMapped:false}));moon.scale.setScalar(30);
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:R3.tex.glow,color:0x7f9cff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));halo.scale.setScalar(130);
  const n=80,gq=new THREE.BufferGeometry(),pp=new Float32Array(n*3),cc=new Float32Array(n*3),ss=new Float32Array(n),seed=[];
  for(let k=0;k<n;k++){ss[k]=.05+R()*.05;seed.push([R()*30,R()*2+.25,R()*30,R()*6,R()<.75?[1,.92,.5]:[.6,1,.9]])}
  gq.setAttribute('position',new THREE.BufferAttribute(pp,3));gq.setAttribute('color',new THREE.BufferAttribute(cc,3));gq.setAttribute('size',new THREE.BufferAttribute(ss,1));
  const fly=new THREE.Points(gq,AK.pMat);fly.frustumCulled=false;
  SCENE.add(dome,moon,halo,fly);
  return R3.sky={dome,moon,halo,fly,gq,pp,cc,n,seed};
}
function skySync(cam){
  const on=!!(G.L&&G.L.world);if(!on&&!R3.sky)return;const S=skyObjs(),I=on?todInfo():null,nk=on?I.nk:0,vis=nk>.02;
  S.dome.visible=S.moon.visible=S.halo.visible=vis;S.fly.visible=on;if(!on)return;
  S.dome.position.set(cam.e[0],cam.e[1],cam.e[2]);S.dome.material.opacity=nk*.95;S.dome.rotation.y=I.t*.6;
  const v=clamp((I.t-.58)/.42,0,1),md=[-Math.cos(PI*v)*.6,.5+.35*Math.sin(PI*v),-.45],l=Math.hypot(md[0],md[1],md[2]);
  S.moon.position.set(cam.e[0]+md[0]/l*360,cam.e[1]+md[1]/l*360,cam.e[2]+md[2]/l*360);S.moon.material.opacity=nk;S.halo.position.copy(S.moon.position);S.halo.material.opacity=nk*.45;
  const px=G.p.x/T,pz=G.p.y/T;
  for(let k=0;k<S.n;k++){const q=S.seed[k],fx=((q[0]-px)%30+30)%30-15,fz=((q[2]-pz)%30+30)%30-15,f=nk*(.55+.45*Math.sin(tt*2.6+q[3]*3)),dm=(1-nk)*.26*(.5+.5*Math.sin(tt*1.3+q[3]*5)),rc=G.regC||[1,.95,.6];
    S.pp[k*3]=px+fx+Math.sin(tt*.5+q[3])*.8;S.pp[k*3+1]=q[1]+Math.sin(tt*.9+q[3]*2)*.35;S.pp[k*3+2]=pz+fz+Math.cos(tt*.4+q[3])*.8;
    S.cc[k*3]=q[4][0]*f*1.6+rc[0]*dm;S.cc[k*3+1]=q[4][1]*f*1.6+rc[1]*dm;S.cc[k*3+2]=q[4][2]*f*1.6+rc[2]*dm}
  S.gq.attributes.position.needsUpdate=true;S.gq.attributes.color.needsUpdate=true;
}
function nightify(e){e.night=true;e.hp=e.max=Math.round(e.max*1.4);e.val*=2;e.agg=(e.agg||1)*1.25}
function plusWorldTick(dt){
  if(G.tod==null)G.tod=.1;G.tod=(G.tod+dt/DAYLEN)%1;
  const n=todInfo().nk>.5;if(G.wasN==null)G.wasN=n;
  if(n!==G.wasN){G.wasN=n;
    if(n){banner('CAE LA NOCHE','#9fb4ff',2.4);msg('De noche los hábitos son más fuertes… y sueltan el doble de oro',4.2);sfx('grow')}
    else{banner('AMANECE','#ffd84a',2.2);msg('Un nuevo día en el Valle. Recuperas un corazón.',3.4);sfx('reveal');G.p.hp=Math.min(G.maxhp,G.p.hp+2)}
    setTrack(worldTrack())}
}
function drawTodHUD(){
  const I=todInfo(),x=806,y=152,r=13,t=I.t,night=t>=.58&&t<.97;
  ctx.beginPath();ctx.arc(x,y,r+3,0,PI*2);ctx.fillStyle='rgba(10,8,30,.82)';ctx.fill();
  const k=night?(t-.58)/.39:(t>=.97?(t-.97)/.61:(t+.03)/.61);
  ctx.beginPath();ctx.arc(x,y,r+3,-PI/2,-PI/2+PI*2*clamp(k,0,1));ctx.strokeStyle=night?'#9fb4ff':'#ffd84a';ctx.lineWidth=2.5;ctx.stroke();
  if(night){ctx.fillStyle='#e6ecff';ctx.beginPath();ctx.arc(x,y,7,0,PI*2);ctx.fill();ctx.fillStyle='rgba(10,8,30,1)';ctx.beginPath();ctx.arc(x+3.5,y-2.5,6,0,PI*2);ctx.fill()}
  else{ctx.fillStyle=I.gk>.4?'#ffb060':'#ffe27a';ctx.beginPath();ctx.arc(x,y,5,0,PI*2);ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1.6;for(let i=0;i<8;i++){const a=i*PI/4+tt*.3;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*7,y+Math.sin(a)*7);ctx.lineTo(x+Math.cos(a)*10,y+Math.sin(a)*10);ctx.stroke()}}
  txt(night?'NOCHE':I.gk>.4?(t>.3&&t<.7?'OCASO':'ALBA'):'DÍA',x,y+r+12,9,night?'#9fb4ff':'#ffe27a','center');
}

/* ---------------- CHISPA, tu compañera ---------------- */
const PETC='#7df9ff';
function petSay(s,d){if(G.pet)bubble(G.pet,s,d||3,{name:'Chispa',col:PETC,h:1.95})}
function petTick(dt){
  const p=G.p,c=G.pet;if(!c||!p)return;
  if(G.petP!==p){G.petP=p;G.petOK=true;G.petCD=0;c.zc=1.5;c.sayT=6;c.low=false}
  if(p.dead)return;
  c.zc-=dt;c.sayT-=dt;c.zap=Math.max(0,(c.zap||0)-dt);
  for(const it of G.items){const d=hyp(p.x-it.x,p.y-it.y);if(it.t>.3&&d<120&&d>=44){it.x+=(p.x-it.x)/d*170*dt;it.y+=(p.y-it.y)/d*170*dt}}
  if(c.zc<=0){let b=null,bd=125;
    for(const e of G.enemies){if(e.dead||e.pvp||e.spawnT>0||(e.type==='dd'&&e.st==='v'))continue;const d=hyp(e.x-c.x,e.y-c.y)-e.r;if(d<bd){bd=d;b=e}}
    if(b){c.zc=2.4;const a=Math.atan2(b.y-c.y,b.x-c.x);G.projs.push({from:'p',x:c.x,y:c.y,vx:Math.cos(a)*270,vy:Math.sin(a)*270,r:3.5,dmg:1,l:.9,c:PETC,kind:'idea',dead:false,pet:1});sfx('idea');c.zap=.3;c.look=a}else c.zc=.4}
  if(!G.petOK){G.petCD-=dt;if(G.petCD<=0){G.petOK=true;petSay('¡Lista para cuidarte otra vez!',2.6);sfx('get')}}
  if(c.sayT<=0){
    if(p.hp<=4&&!c.low){c.low=true;c.sayT=14;petSay('¡Te queda poca vida! Cúbrete y busca corazones.')}
    else if(canRech()&&p.en<18&&!p.rech){c.sayT=22;petSay('Mantén H para recargar energía.')}
    else if((p.fury||0)>=100){c.sayT=16;petSay('¡Furia al máximo! Pulsa G.')}
    else if(G.streak>=12){c.sayT=30;petSay(['¡Qué racha!','¡Así se hace!','¡Imparable!'][(Math.random()*3)|0],2)}
    else if(G.L.world&&!G.near&&!G.enemies.some(e=>!e.dead&&hyp(e.x-p.x,e.y-p.y)<150)){c.sayT=50;const i=unl();
      petSay(isNight()?'De noche el oro vale doble… pero ten cuidado.':(G.done[i]?'¡Completaste todo lo que hay por ahora!':'Tu siguiente capítulo brilla en el minimapa. ¡Vamos!'))}
    else c.sayT=3;
    if(p.hp>6)c.low=false}
}
function petSave(){
  const p=G.p,c=G.pet;if(!c||G.petOK===false)return false;
  G.petOK=false;G.petCD=G.L.world?90:1e9;p.hp=2;p.inv=2.4;p.flash=.3;G.hitstop=.18;G.shk=9;
  shockAt(p.x,p.y,1.5);ring(p.x,p.y,80,PETC);ring(p.x,p.y,46,'#ffffff');sfx('nova');sfx('heart');
  for(const e of G.enemies){if(e.dead||e.type==='boss')continue;const d=hyp(e.x-p.x,e.y-p.y);if(d<90){const a=Math.atan2(e.y-p.y,e.x-p.x);e.kx=Math.cos(a)*300;e.ky=Math.sin(a)*300;e.stunT=1.4}}
  G.projs=G.projs.filter(q=>q.from!=='e'||hyp(q.x-p.x,q.y-p.y)>100);
  for(let i=0;i<26;i++)part(p.x,p.y,i%2?PETC:'#ffffff',140);
  fl(p.x,p.y-26,'¡CHISPA TE SALVA!',PETC);petSay(G.L.world?'¡Te tengo! Necesito un rato para recargarme.':'¡Te tengo! Ya no puedo hacerlo otra vez en este capítulo.',3.4);
  stat('saves');ach('chispa');return true;
}
function mkPetVis(){
  const g=new THREE.Group(),bm=c=>new THREE.MeshBasicMaterial({color:c,toneMapped:false,transparent:true});
  const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.085,2),bm(new THREE.Color(.8,1.7,2)));g.add(core);
  const shell=new THREE.Mesh(new THREE.IcosahedronGeometry(.145,0),new THREE.MeshPhysicalMaterial({color:0xaef4ff,emissive:0x2ad0ff,emissiveIntensity:.7,roughness:.08,metalness:.1,transparent:true,opacity:.38,clearcoat:1,flatShading:true,depthWrite:false}));g.add(shell);
  const rg=new THREE.TorusGeometry(.21,.007,6,44),rings=[];for(let i=0;i<2;i++){const r=new THREE.Mesh(rg,bm(new THREE.Color(1.7,1.25,.4)));g.add(r);rings.push(r)}
  const eyes=new THREE.Group();for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.02,8,6),new THREE.MeshBasicMaterial({color:0x06202a}));e.scale.set(.8,1.3,.6);e.position.set(.078,.012,s*.034);eyes.add(e)}g.add(eyes);
  const sp=[];const og=new THREE.OctahedronGeometry(.022,0);for(let i=0;i<3;i++){const o=new THREE.Mesh(og,bm(new THREE.Color(1.6,1.5,.8)));g.add(o);sp.push(o)}
  return{g,core,shell,rings,eyes,sp};
}
function petSync(dt){
  const p=G.p;if(!p)return;const c=G.pet||(G.pet={zc:1.5,sayT:6});
  const v=R3.pet||(R3.pet=mkPetVis());if(v.g.parent!==SCENE)SCENE.add(v.g);
  const f=p.an?p.an.vf:p.face,tx=p.x/T-Math.cos(f)*.5+Math.cos(f+PI/2)*.55,tz=p.y/T-Math.sin(f)*.5+Math.sin(f+PI/2)*.55,th=(p.rech?1.05:1.5)+Math.sin(tt*2.2)*.07+(p.jmp>0?.5:0);
  if(c.px==null||Math.hypot(c.px-tx,c.pz-tz)>9){c.px=tx;c.pz=tz;c.ph=th}
  const k=1-Math.exp(-dt*4.2);c.px+=(tx-c.px)*k;c.pz+=(tz-c.pz)*k;c.ph+=(th-c.ph)*(1-Math.exp(-dt*6));c.x=c.px*T;c.y=c.pz*T;
  v.g.visible=!(state==='photo'&&G.ph&&G.ph.noPet)&&!(G.lastCam&&Math.hypot(G.lastCam.e[0]-c.px,G.lastCam.e[1]-c.ph,G.lastCam.e[2]-c.pz)<1.3);v.g.position.set(c.px,c.ph,c.pz);
  const ok=G.petOK!==false,la=c.zap>0&&c.look!=null?c.look:f;v.eyes.rotation.y=-la;
  const z=c.zap>0?1+c.zap*2.5:1;v.core.scale.setScalar((1+Math.sin(tt*7)*.08)*z);v.core.material.color.setRGB(ok?.8:.5,ok?1.7:.55,ok?2:.65);
  v.shell.rotation.set(tt*.9,tt*1.3,0);v.shell.material.emissiveIntensity=ok?.7:.12;
  v.rings[0].rotation.set(PI/2+Math.sin(tt*1.7)*.5,tt*1.1,0);v.rings[1].rotation.set(Math.cos(tt*1.3)*.6,0,tt*1.6);
  v.sp.forEach((o,i)=>{const a=tt*2.6+i*2.094;o.position.set(Math.cos(a)*.27,Math.sin(tt*3+i)*.07,Math.sin(a)*.27);o.rotation.set(tt*3,tt*2,0);o.visible=ok});
  if(v.g.visible)glow(c.px,c.ph,c.pz,ok?.34+c.zap:.26,ok?PETC:'#8a98a8',ok?.2+c.zap:.1);
}

/* ---------------- GOLPE MAESTRO (G) ---------------- */
function furyAdd(n){
  const p=G.p;if(!p||p.ult||p.dead)return;const b=p.fury||0;p.fury=Math.min(100,b+n);
  if(b<100&&p.fury>=100){sfx('charge');fl(p.x,p.y-28,'¡FURIA AL MÁXIMO!  [G]','#ffb347');ring(p.x,p.y,44,'#ffb347')}
}
function ultStart(){
  const p=G.p,ts=G.enemies.filter(e=>!e.dead&&!(e.spawnT>0)&&hyp(e.x-p.x,e.y-p.y)<135).sort((a,b)=>hyp(a.x-p.x,a.y-p.y)-hyp(b.x-p.x,b.y-p.y)).slice(0,7);
  if(!ts.length){fl(p.x,p.y-22,'No hay hábitos cerca','#ffb347');return}
  let cx=p.x,cy=p.y;for(const e of ts){cx+=e.x;cy+=e.y}cx/=ts.length+1;cy/=ts.length+1;
  p.fury=0;p.ult={t:0,n:0,ts,next:.5,tot:Math.max(6,ts.length),a0:rnd(0,6.28),cx,cy};p.chg=0;p.shield=false;p.rech=false;p.lock=null;p.sw=0;p.kx=p.ky=0;
  sfx('charge');banner('¡GOLPE MAESTRO!','#ffb347',1.6);G.shk=6;ring(p.x,p.y,70,'#ffb347');ring(p.x,p.y,36,'#ffffff');
  stat('ult');ach('maestro');
}
function ultTick(dt){
  const p=G.p,u=p.ult;u.t+=dt;p.moving=false;p.shield=false;
  if(u.t<u.next){if(u.n===0){if(p.an)p.an.pose='raise';if(Math.random()<dt*50){const a=rnd(0,6.28);part(p.x+Math.cos(a)*24,p.y+Math.sin(a)*24,Math.random()<.5?'#ffb347':'#fff2a0',18)}}return}
  if(p.an)p.an.pose=null;
  const alive=u.ts.filter(e=>!e.dead),F=1+.25*upLv('filo');
  if(u.n>=u.tot||!alive.length){
    for(const e of G.enemies){if(e.dead)continue;if(hyp(e.x-p.x,e.y-p.y)<80+e.r)hurtEnemy(e,6*F,Math.atan2(e.y-p.y,e.x-p.x),280,true)}
    for(const q of G.projs)if(q.from==='e'&&hyp(q.x-p.x,q.y-p.y)<90)q.dead=true;
    p.spin=SPINT;p.spinHit=true;shockAt(p.x,p.y,1.8);ring(p.x,p.y,90,'#ffb347');ring(p.x,p.y,60,'#fff2a0');ring(p.x,p.y,30,'#ffffff');
    for(let i=0;i<30;i++)part(p.x,p.y,i%2?'#ffb347':'#fff2a0',170);
    sfx('nova');G.shk=10;G.hitstop=.14;p.inv=Math.max(p.inv,.9);p.ult=null;return}
  const e=alive[u.n%alive.length];let px=p.x,py=p.y;
  for(let k=0;k<6;k++){const a=u.a0+u.n*2.4+k*1.05,x=e.x-Math.cos(a)*(e.r+11),y=e.y-Math.sin(a)*(e.r+11);if(!solid(Math.floor(x/T),Math.floor(y/T))){px=x;py=y;break}}
  for(let i=0;i<=9;i++)part(p.x+(px-p.x)*i/9,p.y+(py-p.y)*i/9,i%2?'#ffb347':'#fff2a0',22);
  (G.ultTr||(G.ultTr=[])).push({x0:p.x,y0:p.y,x1:px,y1:py,t:0});
  p.x=px;p.y=py;const a=Math.atan2(e.y-p.y,e.x-p.x);p.face=a;if(p.an)p.an.vf=a;p.combo=(u.n%3)+1;p.sw=.22;p.swHit=true;p.swDir=a;
  hurtEnemy(e,(u.n===u.tot-1?8:5)*F,a,40,true);ring(e.x,e.y,24,'#ffb347');sfx('slash');G.shk=Math.max(G.shk,5);
  u.n++;u.next=u.t+.15;
}

/* ---------------- LOGROS ---------------- */
const ACH=[
 ['primera','Primer paso','Derrota a tu primer hábito',20],
 ['cazador','Cazador de hábitos','Derrota 50 hábitos',60],
 ['implacable','Implacable','Derrota 250 hábitos',200],
 ['parada','Reflejos de acero','Logra una parada perfecta',30],
 ['muro','Muro perfecto','Logra 25 paradas perfectas',120],
 ['racha','Imparable','Alcanza una racha de 30 golpes',80],
 ['maestro','Golpe Maestro','Desata tu furia con la tecla G',40],
 ['chispa','Segunda oportunidad','Chispa te salva de un golpe mortal',30],
 ['noche','Dueño de la noche','Derrota 15 hábitos nocturnos',100],
 ['jefe','Cara a cara','Vence a un mini-jefe o jefe',120],
 ['cap1','La senda comienza','Completa tu primer capítulo',30],
 ['cap10','Mitad del camino','Completa 10 capítulos',150],
 ['cap20','Ingeniero de tu vida','Completa los 20 capítulos',500],
 ['mision','Buen vecino','Completa una misión secundaria',40],
 ['heroe','Héroe del valle','Completa todas las misiones secundarias',250],
 ['imposible','Lo imposible era posible','Completa un capítulo en IMPOSIBLE',300],
 ['foto','Para el recuerdo','Usa el modo foto (tecla O)',20],
 ['nadador','Pez en el agua','Nada en un lago del valle',20],
 ['recuerdo','Lo que fuiste','Encuentra tu primer recuerdo oculto',30],
 ['recuerdos','Memoria completa','Encuentra los 15 recuerdos ocultos',250],
 ['santuario','Peregrino','Supera tu primer santuario',60],
 ['santuarios','Guardián de los santuarios','Supera los 5 santuarios',300],
 ['viajero','Atajo del caminante','Usa el viaje rápido desde el mapa 3D',20]
];
function stat(k,n){SV.st=SV.st||{};SV.st[k]=(SV.st[k]||0)+(n==null?1:n);return SV.st[k]}
function achN(){return ACH.filter(a=>SV.ach&&SV.ach[a[0]]).length}
function ach(id){
  SV.ach=SV.ach||{};if(SV.ach[id])return;const a=ACH.find(x=>x[0]===id);if(!a)return;
  SV.ach[id]=1;SV.gold+=a[3];saveSV();(UI.achQ||(UI.achQ=[])).push({a,t0:0});
}
function plusKill(e){
  const n=stat('kills');ach('primera');if(n>=50)ach('cazador');if(n>=250)ach('implacable');
  if(e.type==='boss'||e.type==='imp')ach('jefe');
  if(e.night){if(stat('night')>=15)ach('noche');G.items.push({type:'c',v:Math.round(8*((G.prog||0)+1)),x:e.x,y:e.y,vx:rnd(-40,40),vy:rnd(-40,40),t:0})}
  furyAdd(6);
}
function plusChapter(){
  const n=(G.done||[]).filter(Boolean).length;ach('cap1');if(n>=10)ach('cap10');if(n>=LV.length)ach('cap20');if(IMPOSIBLE)ach('imposible');
}
function plusQuest(){ach('mision');if(SQ.every(q=>{const s=qS(q.id);return s&&s.st==='done'}))ach('heroe')}
function achDraw(){
  const Q=UI.achQ;if(!Q||!Q.length)return;const q=Q[0],now=performance.now()/1000;if(!q.t0){q.t0=now;sfx('get')}
  const t=now-q.t0,D=3.6;if(t>D){Q.shift();return}
  const k=Math.min(1,t*4,(D-t)*3),e=k*k*(3-2*k),w=330,x=480-w/2,y=-60+e*132;
  ctx.save();ctx.globalAlpha=e;rr(x,y,w,52,12);const g=ctx.createLinearGradient(0,y,0,y+52);g.addColorStop(0,'rgba(48,34,10,.95)');g.addColorStop(1,'rgba(20,14,34,.95)');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#ffd84a';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#ffd84a';ctx.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,r=i%2?7:15;ctx.lineTo(x+30+Math.cos(a)*r,y+26+Math.sin(a)*r)}ctx.closePath();ctx.fill();
  txt('LOGRO DESBLOQUEADO',x+56,y+14,10,'#ffd84a','left');txt(q.a[1],x+56,y+30,15,'#ffffff','left');txt('+'+q.a[3]+' oro',x+w-14,y+30,12,'#ffe27a','right');
  ctx.restore();
}
function drawAch(){
  panel(150,40,660,470);txt('LOGROS  '+achN()+' / '+ACH.length,480,72,24,'#ffd84a','center',true,FSER);
  ACH.forEach((a,i)=>{const col=i%2,row=(i/2)|0,x=172+col*314,y=94+row*33,ok=SV.ach&&SV.ach[a[0]];
    rr(x,y,304,30,8);ctx.fillStyle=ok?'rgba(70,52,12,.85)':'rgba(22,20,44,.85)';ctx.fill();ctx.strokeStyle=ok?'rgba(255,216,74,.9)':'rgba(120,120,160,.4)';ctx.lineWidth=1.2;ctx.stroke();
    txt(ok?'★':'☆',x+16,y+15,17,ok?'#ffd84a':'#667','center',false);txt(a[1],x+32,y+9,12,ok?'#fff':'#9aa','left',false);txt(a[2],x+32,y+22,9.5,ok?'#ffe9a0':'#778','left',false);txt('+'+a[3],x+296,y+9,10,ok?'#ffe27a':'#667','right',false)});
  const s=SV.st||{};txt('Hábitos vencidos: '+(s.kills||0)+'   ·   Paradas perfectas: '+(s.parry||0)+'   ·   Golpes Maestros: '+(s.ult||0),480,464,11,'#9fb4c8','center');
  uiBtn('VOLVER  [ESC]',380,478,200,26,uiBack,{sz:12});
}

/* ---------------- MODO FOTO (O) ---------------- */
const PH_POSE=[null,'victory','raise'];
function photoStart(){
  const p=G.p;if(!p||p.dead||playerBusy()||p.ult)return false;const c=G.lastCam||gameCam(),cx=p.x/T,cz=p.y/T;
  G.ph={yaw:Math.atan2(c.e[2]-cz,c.e[0]-cx),pit:.22,dist:3.2,fov:.62,help:true,pose:0,noPet:false};p.shield=false;p.chg=0;p.rech=false;
  state='photo';sfx('select');ach('foto');return true;
}
function photoUpdate(dt){
  const h=G.ph,p=G.p,r=1.5*dt;
  if(dn('KeyA','ArrowLeft'))h.yaw+=r;if(dn('KeyD','ArrowRight'))h.yaw-=r;
  if(dn('KeyW','ArrowUp'))h.pit=Math.min(1.35,h.pit+r*.7);if(dn('KeyS','ArrowDown'))h.pit=Math.max(-.2,h.pit-r*.7);
  if(dn('KeyQ'))h.dist=Math.max(1,h.dist-3.2*dt);if(dn('KeyE'))h.dist=Math.min(10,h.dist+3.2*dt);
  if(dn('KeyZ'))h.fov=Math.max(.28,h.fov-.5*dt);if(dn('KeyX'))h.fov=Math.min(1.15,h.fov+.5*dt);
  if(dn('KeyC')){p.face+=2*dt;if(p.an)p.an.vf=p.face}
  if(pr('KeyJ','Space')){h.pose=(h.pose+1)%PH_POSE.length;if(p.an)p.an.pose=PH_POSE[h.pose];sfx('select')}
  if(pr('KeyK')){h.noPet=!h.noPet;sfx('select')}
  if(pr('KeyH'))h.help=!h.help;
  if(pr('Escape','KeyO','KeyP','Enter')){if(p.an)p.an.pose=null;state='play';sfx('select')}
}
function photoCam(){
  const h=G.ph,p=G.p,cx=p.x/T,cz=p.y/T,cy=1.05,cp=Math.cos(h.pit);
  return{e:[cx+Math.cos(h.yaw)*cp*h.dist,Math.max(.12,cy+Math.sin(h.pit)*h.dist),cz+Math.sin(h.yaw)*cp*h.dist],c:[cx,cy,cz],fov:h.fov};
}
function drawPhoto(){
  const h=G.ph;if(!h||!h.help)return;
  ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=2;for(const [x,y,sx,sy] of [[24,24,1,1],[936,24,-1,1],[24,516,1,-1],[936,516,-1,-1]]){ctx.beginPath();ctx.moveTo(x+sx*26,y);ctx.lineTo(x,y);ctx.lineTo(x,y+sy*26);ctx.stroke()}
  rr(170,470,620,46,12);ctx.fillStyle='rgba(10,8,30,.72)';ctx.fill();
  txt('MODO FOTO',480,455,13,'#ffd84a','center');
  txt('WASD: girar cámara   Q/E: acercar/alejar   Z/X: zoom de lente   C: girar héroe',480,485,11,'#fff','center',false);
  txt('J: cambiar pose   K: mostrar/ocultar a Chispa   H: ocultar esta ayuda   ESC: salir',480,502,11,'#cfd8ff','center',false);
}

/* ---------------- HUD y sincronización 3D ---------------- */
function plusHUD(){
  const p=G.p;UI.fuD=UI.fuD==null?(p.fury||0):UI.fuD+((p.fury||0)-UI.fuD)*Math.min(1,(UI.dt||.016)*8);const f=clamp(UI.fuD/100,0,1),full=(p.fury||0)>=100;
  bar(16,74,160,5,f,full?'#fff2a0':'#ffb347',full?'#ffb347':'#ff5a2a');
  if(false){const x=16+4*66,y=486;rr(x,y,60,44,8);ctx.fillStyle=full?'rgba(90,50,8,.92)':'rgba(30,20,24,.88)';ctx.fill();ctx.strokeStyle=full?'rgba(255,179,71,'+(.7+.3*Math.sin(tt*8))+')':'#555';ctx.lineWidth=2;ctx.stroke();
    txt('G',x+8,y+13,15,full?'#fff':'#777');txt('MAESTRO',x+6,y+30,9,full?'#ffb347':'#777');ctx.fillStyle='#ffb347';ctx.fillRect(x+5,y+38,50*f,2)}
  if(full&&!p.ult&&state==='play'){ctx.globalAlpha=.7+.3*Math.sin(tt*8);txt('¡G: GOLPE MAESTRO!',480,372,14,'#ffb347','center');ctx.globalAlpha=1}
  combatHUD();coopHUD();try{olHUD()}catch(e){if(!OL.e3){OL.e3=1;console.warn('online',e)}}
  if(G.L.world){drawTodHUD();drawRegionCard()}
  if(G.pet&&G.petOK===false&&G.L.world&&G.petCD<1e8)txt('Chispa se recarga: '+Math.ceil(G.petCD)+' s',16,128,10,'#8fb8c8');
}
function plusSync(dt,cam){
  skySync(cam);cineSync(dt,cam);biomeSync(dt,cam);petSync(dt);combatSync(dt);coopSync(dt);try{olSync(dt)}catch(e){if(!OL.e2){OL.e2=1;console.warn('online',e)}}try{tcSync(dt)}catch(e){if(!TC.e2){TC.e2=1;console.warn('equipo',e)}}avSync(dt);
  const p=G.p;
  if(isNight())for(const e of G.enemies)if(e.night&&!e.dead)glow(e.x/T,.7,e.y/T,1.5,'#5a7cff',.22+.06*Math.sin(tt*5+e.t));
  if(p.ult){const q=.5+.5*Math.sin(tt*24);glow(p.x/T,.9,p.y/T,2.6,'#ffb347',.4+.15*q);ringFx(p.x/T,.06,p.y/T,1.2+q*.15,'#ffb347',.7);if(p.ult.n===0){const k=clamp(p.ult.t/.5,0,1);ringFx(p.x/T,.08,p.y/T,2.6*(1-k)+.3,'#fff2a0',k)}}
  if(G.ultTr){for(const s of G.ultTr){s.t+=dt;const a=clamp(1-s.t/.45,0,1);for(let i=0;i<=5;i++){const k=i/5;glow((s.x0+(s.x1-s.x0)*k)/T,.95,(s.y0+(s.y1-s.y0)*k)/T,.7,'#ffb347',.5*a)}}G.ultTr=G.ultTr.filter(s=>s.t<.45)}
}
