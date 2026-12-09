/* =====================================================================
   INTRO: LA RED NEURONAL INTERACTIVA ("la mente del ingeniero")
   Una red de 6 capas (Colegio → Universidad → Código → Trabajo →
   Liderazgo → Tu camino) gira en 3D. Cada neurona es una fortaleza: al
   tocarla se activa, sus pulsos viajan por las sinapsis y cada neurona que
   dispara suena en la escala de la música del menú. Cuando la señal llega
   a "Tu camino", la red aprende: una onda dorada recorre la red hacia
   atrás, los pesos cambian de grosor y la pérdida baja. Al terminar de
   aprender, las neuronas se reordenan y forman el título. Si nadie toca
   nada, la red juega sola y la intro dura unos 15 s.
   Controles: tocar/clic = activar · arrastrar = girar · flechas o stick =
   mover el cursor · Enter/Ⓐ = activar · stick derecho = girar ·
   Esc/Ⓑ o SALTAR = saltar.
   ===================================================================== */
const NEON={on:true};
const NET={t:0,last:0,init:false,fo:0};
const NLAY=[
 {k:'COLEGIO',c:'#5ad8ff',w:['Curiosidad','Disciplina','Lectura','Amistad','Esfuerzo']},
 {k:'UNIVERSIDAD',c:'#9d8cff',w:['Lógica','Cálculo','Física','Constancia','Tesis','Paciencia','Estructuras','Ingenio']},
 {k:'CÓDIGO',c:'#7dffd8',w:['Python','Algoritmos','Bases de datos','Depurar','APIs','Git','Arquitectura','Pruebas','Automatizar','Datos']},
 {k:'TRABAJO',c:'#ffd84a',w:['Clientes','Equipo','Proyectos','Entregas','Negociar','Migraciones','Calidad','Mentoría']},
 {k:'LIDERAZGO',c:'#ffb347',w:['Visión','Liderar','Emprender','Legado','Equilibrio']},
 {k:'TU CAMINO',c:'#ffffff',w:['Tu camino']}
];
const NPENTA=[0,3,5,7,10];
function nHexA(h,a){const n=parseInt(h.slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')'}
function netSpr(col){NET.spr=NET.spr||{};if(NET.spr[col])return NET.spr[col];
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.16,nHexA(col,.95));g.addColorStop(.42,nHexA(col,.3));g.addColorStop(1,nHexA(col,0));
  x.fillStyle=g;x.fillRect(0,0,64,64);return NET.spr[col]=c}
function netInit(){
  Object.assign(NET,{init:true,N:[],S:[],P:[],R:[],bp:[],ph:'boot',t:0,yaw:-.6,pitch:.18,vyaw:0,vpit:0,zoom:0,learn:0,epoch:0,loss:1,lossH:[1],conv:0,
    fires:0,user:0,lastUser:-99,cur:{x:640,y:300},curOn:false,hov:null,auto:1.2,lastNote:0,snd:{},drag:null,bits:[]});
  const nl=NLAY.length;
  NLAY.forEach((L,li)=>{L.heat=0;const n=L.w.length,X=(li-(nl-1)/2)*1.3,R=n===1?0:.42+n*.14,off=li*.7;
    for(let i=0;i<n;i++){const a=off+i/n*PI*2;NET.N.push({li,i,x:X,y:Math.cos(a)*R,z:Math.sin(a)*R*.95,act:0,fire:0,ref:0,lbl:L.w[i],c:L.c,sx:0,sy:0,s:1,ap:0,b:Math.random()*6})}});
  for(const a of NET.N)for(const b of NET.N)if(b.li===a.li+1)NET.S.push({a,b,w:Math.random()*2-1,hot:0,gold:0});
  for(const a of NET.N)a.out=NET.S.filter(s=>s.a===a);
  NET.D=[];for(let i=0;i<230;i++){const u=Math.random()*2-1,th=Math.random()*PI*2,r=3.3+Math.random()*1.6,q=Math.sqrt(1-u*u);NET.D.push({x:Math.cos(th)*q*r*1.45,y:u*r*.75,z:Math.sin(th)*q*r,sx:0,sy:0,s:1,b:Math.random()*6})}
  for(let i=0;i<46;i++)NET.bits.push({x:Math.random()*960,y:Math.random()*540,v:8+Math.random()*22,c:Math.random()<.5?'0':'1',a:.04+Math.random()*.08});
}
function netProj(o){const cy=Math.cos(NET.yaw),sy=Math.sin(NET.yaw),cp=Math.cos(NET.pitch),sp=Math.sin(NET.pitch);
  const x=o.x*cy+o.z*sy,z=-o.x*sy+o.z*cy,y2=o.y*cp-z*sp,z2=o.y*sp+z*cp,f=520/Math.max(1,z2+7.4-NET.zoom);
  o.sx=480+x*f;o.sy=268-y2*f;o.s=f/70;o.dz=z2}
function netFire(n,v,user){
  if(n.ref>0||NET.ph==='conv')return;n.fire=1;n.ref=.3;n.act=0;NET.fires++;NLAY[n.li].heat=1;netNote(n,user);
  if(n.li===NLAY.length-1){netLearn(user);return}
  const last=n.li===NLAY.length-2;for(const s of n.out)if(NET.P.length<320&&(last||Math.random()<.45+.55*Math.abs(s.w)))NET.P.push({s,t:0,v:v*(.8+.2*Math.abs(s.w)),u:user})}
function netLearn(user){
  NET.epoch++;NET.learn=Math.min(1,NET.learn+(user?.2:.09));NET.loss=Math.max(.018,NET.loss*.7+Math.random()*.02);NET.lossH.push(NET.loss);if(NET.lossH.length>40)NET.lossH.shift();
  NET.bp.push({t:0});for(const s of NET.S)s.w=clamp(s.w+(Math.random()-.5)*.3,-1,1);
  const o=NET.N[NET.N.length-1];NET.R.push({x:o.sx,y:o.sy,t:0,c:'#ffd27a',big:1});
  if(NET.learn>=1&&NET.ph==='live')netConverge()}
function netNote(n,user){
  if(!A.ctx||A.ctx.state!=='running')return;const now=A.ctx.currentTime;if(!user&&now-NET.lastNote<.08)return;NET.lastNote=now;
  try{if(n.li===NLAY.length-1){[0,7,12,15,19].forEach((d,k)=>tone(mtof(69+d),now+k*.035,1.8,'sine',.06,A.sfx));nz(now,.7,.05,A.sfx,1800,7000);return}
    const q=n.i+n.li*2,m=69+NPENTA[q%5]+12*(Math.floor(q/5)%2)-(n.li<2?12:0);
    tone(mtof(m),now,user?1:.6,user?'triangle':'sine',user?.1:.045,A.sfx);tone(mtof(m+12),now,.3,'sine',user?.03:.012,A.sfx)}catch(e){}}
function netTap(x,y,snap){
  if(NET.ph==='conv')return;NET.user++;NET.lastUser=NET.t;let best=null,bd=snap?80:120;
  for(const n of NET.N){if(n.ap<.5)continue;const d=Math.hypot(n.sx-x,n.sy-y);if(d<bd){bd=d;best=n}}
  NET.R.push({x,y,t:0,c:best?best.c:'#9fd8ff'});
  if(best){best.ref=0;netFire(best,1.3,true)}
  else if(A.ctx&&A.ctx.state==='running')try{nz(A.ctx.currentTime,.25,.04,A.sfx,900,3000)}catch(e){}}
function netConverge(){
  NET.ph='conv';NET.conv=0;NET.vyaw=0;NET.vpit=0;
  const all=NET.N.concat(NET.D);for(const o of all){netProj(o);o.fx=o.sx;o.fy=o.sy;o.fs=o.s}
  let tp=nTextPts();for(let i=tp.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;const t=tp[i];tp[i]=tp[j];tp[j]=t}
  tp=tp.slice(0,all.length).sort((a,b)=>a[0]-b[0]);all.sort((a,b)=>a.fx-b.fx);all.forEach((o,i)=>{const p=tp[i]||[480,240];o.tx=p[0];o.ty=p[1];o.dl=Math.random()*.35});
  NET.mesh=[];for(let i=0;i<tp.length;i++){const d=[];for(let j=0;j<tp.length;j++)if(j!==i){const q=Math.hypot(tp[i][0]-tp[j][0],tp[i][1]-tp[j][1]);if(q<26)d.push([q,j])}d.sort((a,b)=>a[0]-b[0]);for(const [q,j] of d.slice(0,2))if(i<j)NET.mesh.push([tp[i],tp[j]])}
  for(const n of NET.N)n.fire=1;NET.bp.push({t:0});
  if(A.ctx&&A.ctx.state==='running')try{const c=A.ctx.currentTime;nz(c,2.4,.12,A.sfx,300,6000);tone(55,c,3,'sine',.25,A.sfx,110);[0,3,7,12,15].forEach((d,k)=>tone(mtof(57+d),c+.9+k*.06,2.4,'triangle',.05,A.sfx))}catch(e){}}
/* el fondo de la red neuronal lo pinta el navegador (degradado CSS bajo el lienzo): sin rellenar 2 millones de píxeles por fotograma */
let NEONBG=false;
function neonBg(on){if(on===NEONBG)return;NEONBG=on;const c=document.getElementById('c');if(!c)return;
  c.style.background=on?'radial-gradient(circle closest-side at 50% 50%,rgba(36,52,110,.42) 7%,rgba(14,12,40,.25) 126%,rgba(0,0,0,0) 229%),#02030a':''}
function netBitSpr(ch){const K='bit'+ch+GCS;if(NET[K])return NET[K];const c=document.createElement('canvas'),s=GCS;c.width=Math.ceil(10*s);c.height=Math.ceil(16*s);const x=c.getContext('2d');
  x.scale(s,s);x.font='11px monospace';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#7fd8ff';x.fillText(ch,5,8);NET[K]=c;return c}
function netEnd(){NEON.on=false;NET.fo=1;NET.foL=performance.now()/1000;UI.tk=Math.max(UI.tk||0,4.2)}
function netSkip(){if(!NEON.on)return;NEON.on=false;NET.fo=0}
const neonSkip=netSkip;
function netActive(){return state==='title'&&NEON.on&&!UI.panel}
/* entrada de teclado y mando (se llama desde uiUpdate mientras dura la intro) */
function netInput(){
  const now=performance.now()/1000,dt=Math.min(.05,now-(NET.inL||now));NET.inL=now;if(!NET.init)return;
  if(pr('Escape','Backspace')){netSkip();for(const k in press)press[k]=false;return}
  let mx=(dn('ArrowRight','KeyD')?1:0)-(dn('ArrowLeft','KeyA')?1:0),my=(dn('ArrowDown','KeyS')?1:0)-(dn('ArrowUp','KeyW')?1:0);
  const ax=typeof PAD1!=='undefined'&&PAD1.ax;if(ax&&Math.hypot(ax[0],ax[1])>.15){mx=ax[0];my=ax[1]}
  if(mx||my){NET.curOn=true;NET.lastUser=NET.t;NET.cur.x=clamp(NET.cur.x+mx*dt*480,20,940);NET.cur.y=clamp(NET.cur.y+my*dt*480,50,490)}
  if(ax&&Math.hypot(ax[2]||0,ax[3]||0)>.15){NET.yaw+=ax[2]*dt*1.8;NET.pitch=clamp(NET.pitch+ax[3]*dt*1.3,-.75,.75);NET.lastUser=NET.t}
  if(pr('Enter','Space','KeyJ'))netTap(NET.cur.x,NET.cur.y,true);
  for(const k in press)press[k]=false}
(function(){const st=document.getElementById('stage');if(!st)return;
  const pos=e=>{const r=st.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*960,y:(e.clientY-r.top)/r.height*540}};
  const onSkip=p=>p.x>842&&p.y<62;
  st.addEventListener('pointerdown',e=>{if(!netActive()||!NET.init)return;const p=pos(e);NET.drag={x:p.x,y:p.y,m:0,sk:onSkip(p)};NET.ptr=true;NET.cur.x=p.x;NET.cur.y=p.y;NET.curOn=false;NET.lastUser=NET.t});
  st.addEventListener('pointermove',e=>{if(!netActive()||!NET.init)return;const p=pos(e);if(e.pointerType==='mouse'||NET.drag){NET.cur.x=p.x;NET.cur.y=p.y;NET.curOn=false;NET.ptr=true}
    if(NET.drag){const dx=p.x-NET.drag.x,dy=p.y-NET.drag.y;NET.drag.m+=Math.abs(dx)+Math.abs(dy);NET.drag.x=p.x;NET.drag.y=p.y;
      if(NET.drag.m>12&&NET.ph!=='conv'){NET.yaw+=dx*.009;NET.pitch=clamp(NET.pitch+dy*.007,-.75,.75);NET.vyaw=dx*.009*30;NET.vpit=dy*.007*30;NET.lastUser=NET.t}}});
  const up=e=>{if(!NET.drag)return;const d=NET.drag;NET.drag=null;if(!netActive())return;const p=pos(e);if(d.m<12&&!d.sk&&!onSkip(p))netTap(p.x,p.y,false)};
  st.addEventListener('pointerup',up);st.addEventListener('pointercancel',()=>{NET.drag=null});
})();
/* dibujo y simulación de un fotograma */
function drawNeonIntro(){
  if(!NET.init)netInit();
  const now=performance.now()/1000,dt=Math.min(.05,now-(NET.last||now));NET.last=now;NET.t+=dt;const t=NET.t,nl=NLAY.length;
  /* fases */
  if(NET.ph==='boot'&&t>2.3)NET.ph='live';
  if(NET.ph==='live'&&(t>(NET.user?30:15.5)))netConverge();
  if(NET.ph==='conv'){NET.conv+=dt;if(NET.conv>3.5){netEnd();return}}
  /* rotación con inercia y deriva lenta */
  if(!NET.drag&&NET.ph!=='conv'){NET.yaw+=NET.vyaw*dt+dt*.11;NET.pitch=clamp(NET.pitch+NET.vpit*dt,-.75,.75);NET.vyaw*=Math.exp(-dt*2.6);NET.vpit*=Math.exp(-dt*2.6);NET.pitch+=(.18-NET.pitch)*dt*.25}
  NET.zoom+=((NET.ph==='boot'?-1.6*(1-t/2.3):0)-NET.zoom)*Math.min(1,dt*3);
  /* actividad propia */
  if(NET.ph==='live'){NET.auto-=dt;if(NET.auto<=0){const ins=NET.N.filter(n=>n.li===0);netFire(ins[(Math.random()*ins.length)|0],1.05,false);NET.auto=NET.t-NET.lastUser<3.5?1.6:.5+Math.random()*.35}}
  /* simulación */
  for(const n of NET.N){n.act*=Math.exp(-dt*1.5);n.fire=Math.max(0,n.fire-dt*2);n.ref-=dt;n.ap=NET.ph==='boot'?clamp((t-.25-n.li*.26-n.i*.035)/.45,0,1):1}
  for(const L of NLAY)L.heat=Math.max(0,L.heat-dt*1.2);
  for(const s of NET.S){s.hot=Math.max(0,s.hot-dt*2.6);s.gold=Math.max(0,s.gold-dt*1.8)}
  for(const p of NET.P){p.t+=dt*(p.u?2.2:1.8);if(p.t>=1){const b=p.s.b;p.s.hot=1;b.act+=p.v*(p.s.w>0?.95:.4);if(b.act>(b.li===NLAY.length-1?.32:.46))netFire(b,Math.max(.9,p.v*.98),p.u)}}
  NET.P=NET.P.filter(p=>p.t<1);
  for(const w of NET.bp){w.t+=dt*1.5;const f=(nl-1)-w.t*nl;for(const s of NET.S)if(Math.abs(s.a.li+.5-f)<.5)s.gold=1}
  NET.bp=NET.bp.filter(w=>w.t<1.2);
  for(const o of NET.N)netProj(o);for(const o of NET.D)netProj(o);
  /* fondo */
  ctx.setTransform(GCS,0,0,GCS,0,0);
  if(!NEONBG){ctx.fillStyle='#02030a';ctx.fillRect(0,0,960,540);
    const bg=ctx.createRadialGradient(480,270,20,480,270,620);bg.addColorStop(0,'rgba(36,52,110,.42)');bg.addColorStop(.55,'rgba(14,12,40,.25)');bg.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=bg;ctx.fillRect(0,0,960,540)}
  ctx.save();const b0=netBitSpr('0'),b1=netBitSpr('1');for(const b of NET.bits){b.y-=b.v*dt;if(b.y<-10){b.y=550;b.x=Math.random()*960;b.c=Math.random()<.5?'0':'1'}ctx.globalAlpha=b.a;ctx.drawImage(b.c==='0'?b0:b1,b.x-5,b.y-11,10,16)}ctx.restore();
  const cv=NET.ph==='conv'?NET.conv:0,mv=o=>{const k=clamp((cv-.25-(o.dl||0))/1.5,0,1);return k*k*k*(k*(k*6-15)+10)};
  ctx.save();ctx.globalCompositeOperation='lighter';
  /* polvo mental */
  const sd=netSpr('#7fb8ff');
  for(const o of NET.D){let x=o.sx,y=o.sy,s=o.s,a=.18+.1*Math.sin(t*1.3+o.b);if(cv>0){const e=mv(o);x=o.fx+(o.tx-o.fx)*e;y=o.fy+(o.ty-o.fy)*e;s=o.fs*(1-e)+.9*e;a=a*(1-e)+.85*e}
    if(NET.ph==='boot')a*=clamp(t/1.5,0,1);const z=7*s;ctx.globalAlpha=a;ctx.drawImage(cv>0&&mv(o)>.5?netSpr('#ffd27a'):sd,x-z/2,y-z/2,z,z)}
  /* sinapsis */
  const sf=cv>0?clamp(1-cv/1.1,0,1):1;
  if(sf>0){ctx.lineCap='round';
    for(const s of NET.S){const a=s.a,b=s.b,gr=NET.ph==='boot'?clamp((t-.55-a.li*.26)/.5,0,1)*Math.min(a.ap,b.ap):1;if(gr<=0)continue;
      const dep=clamp(1-(a.dz+b.dz)*.06,.4,1.2),base=(.05+.2*Math.abs(s.w))*dep,al=(base+s.hot*.75+s.gold*.6)*sf;
      ctx.globalAlpha=Math.min(1,al);ctx.strokeStyle=s.gold>s.hot?'#ffd27a':s.hot>.05?a.c:(s.w>0?'#4fc8ff':'#ff4fa8');ctx.lineWidth=(.6+Math.abs(s.w)*1.6+s.hot*1.4)*Math.min(1.4,(a.s+b.s)*.5);
      ctx.beginPath();ctx.moveTo(a.sx,a.sy);ctx.lineTo(a.sx+(b.sx-a.sx)*gr,a.sy+(b.sy-a.sy)*gr);ctx.stroke()}
    /* pulsos */
    for(const p of NET.P){const a=p.s.a,b=p.s.b,x=a.sx+(b.sx-a.sx)*p.t,y=a.sy+(b.sy-a.sy)*p.t,z=(p.u?20:14)*(a.s+(b.s-a.s)*p.t);ctx.globalAlpha=sf*(.7+.3*p.v);ctx.drawImage(netSpr(p.u?'#ffffff':a.c),x-z/2,y-z/2,z,z)}}
  /* neuronas */
  let hov=null,hd=NET.curOn?70:44;
  if(NET.ptr||NET.curOn)for(const n of NET.N){if(n.ap<=0)continue;const d=Math.hypot(n.sx-NET.cur.x,n.sy-NET.cur.y);if(d<hd&&NET.ph!=='conv'){hd=d;hov=n}}
  NET.hov=hov;
  const order=NET.N.slice().sort((a,b)=>b.dz-a.dz);
  for(const n of order){if(n.ap<=0)continue;let x=n.sx,y=n.sy,sc=n.s;if(cv>0){const e=mv(n);x=n.fx+(n.tx-n.fx)*e;y=n.fy+(n.ty-n.fy)*e;sc=n.fs*(1-e)+.6*e}
    const out=n.li===nl-1,pulse=.5+.5*Math.sin(t*2.2+n.b),en=clamp(.28+n.act*.9+n.fire*1.2+(n===hov?.35:0)+pulse*.08,0,2.2),z=(out?54:30)*sc*(.55+en*.6)*n.ap;
    ctx.globalAlpha=Math.min(1,.55+en*.3)*n.ap;ctx.drawImage(netSpr(cv>0&&mv(n)>.5?'#ffd27a':n.c),x-z/2,y-z/2,z,z);
    if(n.fire>.05){const r=z*(.4+(1-n.fire)*1.1);ctx.globalAlpha=n.fire*.6;ctx.strokeStyle=n.c;ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(x,y,r,0,PI*2);ctx.stroke()}}
  /* ondas de toque */
  for(const r of NET.R){r.t+=dt;const k=r.t/(r.big?1.1:.7);if(k>=1)continue;ctx.globalAlpha=(1-k)*.7;ctx.strokeStyle=r.c;ctx.lineWidth=2*(1-k)+.5;ctx.beginPath();ctx.arc(r.x,r.y,(r.big?24:10)+k*(r.big?150:70),0,PI*2);ctx.stroke()}
  NET.R=NET.R.filter(r=>r.t<(r.big?1.1:.7));
  /* malla del título */
  if(cv>1.1){ctx.globalAlpha=clamp((cv-1.1)/.8,0,1)*.55;ctx.strokeStyle='#ffcf7a';ctx.lineWidth=.8;ctx.beginPath();for(const m of NET.mesh){ctx.moveTo(m[0][0],m[0][1]);ctx.lineTo(m[1][0],m[1][1])}ctx.stroke()}
  ctx.restore();ctx.globalAlpha=1;
  /* etiquetas de capa y de la neurona señalada */
  if(cv<.6){const la=(NET.ph==='boot'?clamp((t-1)/.8,0,1):1)*(1-cv/.6);
    for(let li=0;li<nl;li++){const ns=NET.N.filter(n=>n.li===li);let mxs=0,mys=0,yb=0;for(const n of ns){mxs+=n.sx;mys+=n.sy;yb=Math.max(yb,n.sy)}mxs/=ns.length;
      const L=NLAY[li];ctx.globalAlpha=la*(.42+.58*L.heat);txt(L.k,mxs,Math.min(468,yb+30),11,L.heat>.1?L.c:'#a8b8d8','center',false);}
    ctx.globalAlpha=1;
    if(hov&&la>.5){const w=Math.max(70,hov.lbl.length*8.2+22),bx=clamp(hov.sx+16,8,950-w),by=clamp(hov.sy-34,46,480);ctx.globalAlpha=.9;ctx.fillStyle='rgba(6,10,26,.85)';ctx.fillRect(bx,by,w,22);ctx.strokeStyle=hov.c;ctx.lineWidth=1;ctx.strokeRect(bx+.5,by+.5,w-1,21);ctx.globalAlpha=1;
      txt(hov.lbl,bx+w/2,by+11,12,hov.c,'center',false)}}
  /* cursor de teclado o mando */
  if(NET.curOn&&cv===0){const c=NET.cur,r=13+Math.sin(t*6)*2;ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(c.x,c.y,r,0,PI*2);ctx.stroke();
    for(let k=0;k<4;k++){const a=k*PI/2+t;ctx.beginPath();ctx.moveTo(c.x+Math.cos(a)*(r+3),c.y+Math.sin(a)*(r+3));ctx.lineTo(c.x+Math.cos(a)*(r+9),c.y+Math.sin(a)*(r+9));ctx.stroke()}}
  /* título final */
  if(cv>1.7){const k=clamp((cv-1.7)/.9,0,1);ctx.save();ctx.globalAlpha=k;metalTxt('LA SENDA',480,190,34,FSER,null);metalTxt('DEL INGENIERO',480,280,78,FSER,clamp((cv-2.1)/.9,0,1));ctx.restore();
    if(cv>2.3){ctx.globalAlpha=clamp((cv-2.3)*3,0,1);txt('UNA HISTORIA DE VIDA',480,350,14,'#cfe8ff','center',false);ctx.fillStyle='rgba(90,216,255,.8)';ctx.fillRect(480-110,366,220,1.5);ctx.globalAlpha=1}}
  /* HUD */
  const ha=(NET.ph==='boot'?clamp((t-.3)/.6,0,1):1)*(cv>0?clamp(1-cv/.5,0,1):1);
  if(ha>0){ctx.globalAlpha=ha;
    txt('RED NEURONAL · LA MENTE DEL INGENIERO',24,54,12,'#9fd8ff','left',false);ctx.fillStyle='rgba(90,216,255,.7)';ctx.fillRect(24,64,250,1);
    const boot=['> iniciando red neuronal…','> 6 capas · '+NET.N.length+' neuronas · '+NET.S.length+' sinapsis','> cargando recuerdos…'];
    if(NET.ph==='boot'){boot.forEach((s,i)=>{const n=Math.floor(clamp((t-.2-i*.55)*40,0,s.length));if(n>0)txt(s.slice(0,n),24,84+i*16,11,'#7fd8ff','left',false)})}
    else txt('ÉPOCA '+NET.epoch+' · PÉRDIDA '+NET.loss.toFixed(3),24,84,11,'#7fd8ff','left',false);
    /* curva de pérdida y barra de aprendizaje */
    const gx=24,gy=430,gw=170,gh=44;ctx.strokeStyle='rgba(127,216,255,.25)';ctx.lineWidth=1;ctx.strokeRect(gx+.5,gy+.5,gw,gh);
    ctx.strokeStyle='#7dffd8';ctx.lineWidth=1.5;ctx.beginPath();NET.lossH.forEach((v,i)=>{const x=gx+i/Math.max(1,NET.lossH.length-1)*gw,y=gy+gh-v*gh*.92;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();
    txt('APRENDIZAJE '+Math.round(NET.learn*100)+'%',gx,gy+gh+16,11,'#ffd27a','left',false);ctx.fillStyle='rgba(255,210,122,.2)';ctx.fillRect(gx,gy+gh+24,gw,3);ctx.fillStyle='#ffd27a';ctx.fillRect(gx,gy+gh+24,gw*NET.learn,3);
    const pad=typeof PAD!=='undefined'&&PAD.on,hint=pad?'Ⓐ activar neurona · stick izquierdo: cursor · stick derecho: girar · Ⓑ saltar':'Toca una neurona para activarla · arrastra para girar la red';
    ctx.globalAlpha=ha*(.65+.35*Math.sin(t*2.4));txt(hint,480,500,13,'#e8f0ff','center',false);ctx.globalAlpha=ha;
    if(NET.user===0&&NET.ph==='live')txt('La red aprende sola si no la tocas',480,518,10,'rgba(200,220,255,.6)','center',false);
    ctx.globalAlpha=1}
  /* barras de cine, grano y destello final */
  const bh=30*(t<1?t:1);ctx.fillStyle='#000';ctx.fillRect(0,0,960,bh);ctx.fillRect(0,540-bh,960,bh);
  ctx.globalAlpha=.04;for(let i=0;i<60;i++){ctx.fillStyle=Math.random()<.5?'#fff':'#000';ctx.fillRect(Math.random()*960,Math.random()*540,2,2)}ctx.globalAlpha=1;
  if(cv>2.8){ctx.globalAlpha=clamp((cv-2.8)/.7,0,1);ctx.fillStyle='#fff';ctx.fillRect(0,0,960,540);ctx.globalAlpha=1}
  soundHint();
  if(cv<2.8)uiBtn('SALTAR ▸',846,12,100,30,netSkip,{small:true});
}
/* destello que se desvanece sobre la portada y aviso de sonido */
function netAfter(){
  if(NET.fo>0){const now=performance.now()/1000;NET.fo=Math.max(0,1-(now-NET.foL)/.9);ctx.setTransform(GCS,0,0,GCS,0,0);ctx.globalAlpha=NET.fo*NET.fo;ctx.fillStyle='#fff';ctx.fillRect(0,0,960,540);ctx.globalAlpha=1}
  soundHint();
}
/* el navegador no deja sonar nada hasta el primer toque: se avisa con una pastilla */
function soundHint(){
  if(A.ctx&&A.ctx.state==='running'||!A.on)return;const a=.6+.4*Math.sin(performance.now()/260);
  ctx.setTransform(GCS,0,0,GCS,0,0);ctx.globalAlpha=a;ctx.fillStyle='rgba(6,10,26,.8)';const w=262,x=480-w/2,y=40;ctx.fillRect(x,y,w,24);ctx.strokeStyle='#7fd8ff';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,23);
  txt('♪ Toca la pantalla para activar el sonido',480,y+12,12,'#cfeaff','center',false);ctx.globalAlpha=1}

function nTextPts(){const c=document.createElement('canvas');c.width=960;c.height=260;const x=c.getContext('2d');x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
  x.font='bold 34px '+FSER;x.fillText('LA SENDA',480,70);x.font='bold 78px '+FSER;x.fillText('DEL INGENIERO',480,160);
  const d=x.getImageData(0,0,960,260).data,o=[];for(let y=0;y<260;y+=4)for(let X=0;X<960;X+=4)if(d[(y*960+X)*4+3]>128)o.push([X,y+120]);return o}
/* texto con glitch: copias RGB desplazadas y franjas cortadas */
function glitchTxt(s,x,y,sz,col,k,font,align){
  align=align||'center';if(k<=.01){txt(s,x,y,sz,col,align,true,font);return}
  ctx.save();ctx.globalCompositeOperation='lighter';const j=k*14;
  ctx.globalAlpha*=.7;txt(s,x-j*(.5+Math.random()),y+(Math.random()-.5)*k*4,sz,'#ff2a5a',align,false,font);txt(s,x+j*(.5+Math.random()),y+(Math.random()-.5)*k*4,sz,'#2ab8ff',align,false,font);ctx.restore();
  const bands=4;for(let b=0;b<bands;b++){const y0=y-sz*.7+b*sz*1.4/bands,dx=Math.random()<k?(Math.random()-.5)*k*40:0;ctx.save();ctx.beginPath();ctx.rect(0,y0,960,sz*1.4/bands+1);ctx.clip();txt(s,x+dx,y,sz,col,align,true,font);ctx.restore()}
}
/* texto metálico: degradado plateado con brillo que cruza */
function metalTxt(s,x,y,sz,font,shine){
  ctx.font='bold '+sz+'px '+(font||FSER);const w=ctx.measureText(s).width;const g=ctx.createLinearGradient(0,y-sz*.6,0,y+sz*.5);
  g.addColorStop(0,'#ffffff');g.addColorStop(.45,'#dfe6f0');g.addColorStop(.55,'#9aa6b8');g.addColorStop(1,'#f4f7ff');
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=12;ctx.fillStyle=g;ctx.fillText(s,x,y);ctx.shadowBlur=0;
  if(shine!=null){const sx=x-w/2-80+shine*(w+160);const sg=ctx.createLinearGradient(sx,0,sx+80,0);sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(255,255,255,.85)');sg.addColorStop(1,'rgba(255,255,255,0)');
    ctx.globalCompositeOperation='source-atop';ctx.fillStyle=sg;ctx.fillText(s,x,y)}ctx.restore();
}
