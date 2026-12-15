'use strict';
/* versión de los recursos: cambia en cada publicación para que el navegador pueda guardarlos en caché mucho tiempo */
const GAME_VER='3.18.0',AVER='?v='+GAME_VER;
/* =====================================================================
   LA SENDA DEL INGENIERO · REMASTER
   Aventura de acción original: fijado de objetivo, espada, escudo,
   superpoderes, cinemáticas y jefes. Todo en un solo archivo, sin librerías.
   ===================================================================== */
const cv=document.getElementById('c'),gcv=document.getElementById('g'),MAINCTX=cv.getContext('2d');let ctx=MAINCTX;
let GCS=1;
const WSC=7.6; /* escala del valle: 1148×859 m (≈0,99 km² de mapa, ≈0,66 km² jugables) */
const VW=480,VH=270,SC=2,T=16,PI=Math.PI;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rnd=(a,b)=>a+Math.random()*(b-a);
const ri=(a,b)=>Math.floor(rnd(a,b+1));
const hyp=Math.hypot;
function angD(a,b){let d=a-b;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;return d}
function rng(s){s=s>>>0;return function(){s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
/* perfil para iPad y iPhone (GPU móvil de Apple): menos píxeles internos, sombras a media
   frecuencia, menos luces dinámicas, materiales sin capas extra, texturas y mallas más ligeras.
   ?apple=phone o ?apple=tablet lo fuerzan (pruebas); ?apple=0 lo desactiva. */
const APL=(()=>{try{const ua=navigator.userAgent||'',tp=navigator.maxTouchPoints||0,qs=(location.search.match(/[?&]apple=(\w+)/)||[])[1];
  if(qs==='0')return null;const ios=/iPad|iPhone|iPod/.test(ua)||(tp>1&&/Macintosh/.test(ua));if(!ios&&!qs)return null;
  const sm=Math.min(screen.width||0,screen.height||0),phone=qs==='phone'||(qs!=='tablet'&&(/iPhone|iPod/.test(ua)||(sm>0&&sm<600)));
  return phone?{kind:'phone',qMax:1.2,rs:.85,sh:1024,shExt:13,lights:1,grass:.3,texMax:512,aniso:4,head:[64,56,14],face:512,bq:.6,rays:false}
              :{kind:'tablet',qMax:1.35,rs:.85,sh:1024,shExt:15,lights:2,grass:.45,texMax:1024,aniso:4,head:[84,76,18],face:768,bq:.75,rays:true}}catch(e){return null}})();
function fit(){
  const s=Math.min(innerWidth/960,innerHeight/540),st=document.getElementById('stage');
  st.style.width=(960*s)+'px';st.style.height=(540*s)+'px';
  const dpr=window.devicePixelRatio||1,ul=(()=>{try{return SV.opt.q==='ultra'}catch(e){return false}})(),q=clamp(s*dpr,1,ul?2.6:APL?APL.qMax:1.67);
  GCS=Math.round(clamp(s*dpr,1,2)*2)/2;
  cv.width=Math.round(960*GCS);cv.height=Math.round(540*GCS);
  R3W=Math.round(960*q);R3H=Math.round(540*q);
}
addEventListener('resize',fit);fit();

let state='title',G=null,tt=0,NAME='INGENIERO',best=0;
try{best=+localStorage.getItem('senda_best')||0}catch(e){}

/* ============================ ENTRADA ============================ */
const keys={},press={};
const dn=(...c)=>c.some(k=>keys[k]);
const pr=(...c)=>c.some(k=>press[k]);
addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Tab'].includes(e.code))e.preventDefault();
  initAudio();
  if(!keys[e.code])press[e.code]=true;
  keys[e.code]=true;KLAST={code:e.code,key:e.key,t:performance.now()};
  if(state==='title'&&UI.panel==='name'){
    if(e.key==='Backspace')NAME=NAME.slice(0,-1);
    else if(e.key.length===1&&NAME.length<12&&/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]/.test(e.key))NAME+=e.key.toUpperCase();
  }else if(e.code==='KeyM')toggleMute();
});
addEventListener('keyup',e=>{keys[e.code]=false});
let KLAST={code:'',t:-1e9},PAUSEWHY='';
/* si la página pierde el foco: con teclado se pausa; si se está jugando con mando
   (iPadOS puede mover el foco del sistema con el mando) no se pausa y se recupera el foco */
/* pausa automática al perder el foco o salir de la pestaña:
   - con un mando conectado nunca se pausa sola (iPadOS y el visor de claude.ai pueden
     quitarle el foco a la página aunque sigas jugando);
   - si se pausó sola, al volver a la página continúa sola;
   - se puede desactivar del todo en Mando y cooperativo. */
function padOn(){return typeof PAD!=='undefined'&&PAD.on}
function autoPauseOK(){return !(SV&&SV.opt&&SV.opt.autoPause===false)&&!padOn()}
function autoPause(why){for(const k in keys)keys[k]=false;if(state==='play'&&autoPauseOK()){state='pause';UI.panel=null;PAUSEWHY=why;G.autoP=true}}
function autoResume(){refocus();if(state==='pause'&&G&&G.autoP&&!UI.panel){state='play';G.autoP=false;PAUSEWHY=''}}
function refocus(){try{window.focus();const st=document.getElementById('stage');st&&st.focus&&st.focus({preventScroll:true})}catch(e){}}
addEventListener('blur',()=>{autoPause('la página perdió el foco');if(padOn())setTimeout(refocus,30)});
addEventListener('focus',()=>autoResume());
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause('saliste de la pestaña');else autoResume()});

/* ============================ AUDIO CHIPTUNE ============================ */
const A={ctx:null,m:null,mus:null,sfx:null,nb:null,on:true,track:null,step:0,next:0};
function initAudio(){
  if(A.ctx){if(A.ctx.state==='suspended')A.ctx.resume();return}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  try{
    const c=A.ctx=new C();
    A.m=c.createGain();A.m.gain.value=A.on?0.55:0;A.m.connect(c.destination);
    A.mus=c.createGain();A.mus.gain.value=0.5;A.mus.connect(A.m);
    A.sfx=c.createGain();A.sfx.gain.value=0.8;A.sfx.connect(A.m);applyVol();
    const len=c.sampleRate;A.nb=c.createBuffer(1,len,c.sampleRate);
    const d=A.nb.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
    setInterval(musicTick,40);
    if(!A.track)setTrack(TRK.title);
  }catch(e){A.ctx=null}
}
/* música desde el primer instante: el contexto se crea al cargar la página; si el
   navegador lo deja en pausa (Safari y Chrome exigen un gesto), el primer toque,
   clic o tecla en cualquier parte lo activa */
function audioKick(){initAudio();if(A.ctx&&A.ctx.state!=='running')try{A.ctx.resume()}catch(e){}}
for(const ev of ['pointerdown','pointerup','touchend','mousedown','keydown','click'])addEventListener(ev,audioKick,{capture:true,passive:true});
addEventListener('load',()=>setTimeout(audioKick,30));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&A.ctx&&A.ctx.state!=='running')try{A.ctx.resume()}catch(e){}});
function toggleMute(){A.on=!A.on;if(A.m)A.m.gain.value=A.on?0.55:0}
const mtof=m=>440*Math.pow(2,(m-69)/12);
function tone(f,t,d,type,v,dest,f2){
  const c=A.ctx,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);
  if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+0.005);
  g.gain.exponentialRampToValueAtTime(0.0001,t+d);
  o.connect(g);g.connect(dest);o.start(t);o.stop(t+d+0.03);
}
function nz(t,d,v,dest,f1,f2){
  const c=A.ctx,s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();
  s.buffer=A.nb;f.type='bandpass';f.frequency.setValueAtTime(f1,t);
  if(f2)f.frequency.exponentialRampToValueAtTime(f2,t+d);
  f.Q.value=0.8;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
  s.connect(f);f.connect(g);g.connect(dest);s.start(t,Math.random()*0.4);s.stop(t+d+0.02);
}
function jingle(arr,st,d,type){const t=A.ctx.currentTime;arr.forEach((f,i)=>tone(f,t+i*st,st*1.5,type||'square',0.13,d))}
/* sonido situado: suena a la izquierda o a la derecha según dónde esté la fuente respecto a la cámara,
   y más bajo cuanto más lejos del jugador (entero hasta 6 m; desde 36 m se queda en el 12 %; desde 60 m no suena) */
function sfxPos(x,y){
  if(typeof CAM==='undefined'||!CAM||!G||!G.p)return null;
  const e=CAM.matrixWorld.elements,rl=Math.hypot(e[0],e[2])||1,wx=x/T,wz=y/T,vx=wx-CAM.position.x,vz=wz-CAM.position.z,vl=Math.hypot(vx,vz)||1;
  const d=Math.hypot(wx-G.p.x/T,wz-G.p.y/T);
  return{pan:clamp((vx*e[0]+vz*e[2])/(rl*vl),-1,1)*.85,g:clamp(1-(d-6)/30,.12,1),d};
}
function sfxAt(n,x,y){
  if(!A.ctx||!A.on||A.ctx.state!=='running')return;
  const P=sfxPos(x,y);if(!P||!A.ctx.createStereoPanner){sfx(n);return}
  if(P.d>60)return;
  const c=A.ctx,base=A.sfx,g=c.createGain(),pn=c.createStereoPanner();g.gain.value=P.g;pn.pan.value=P.pan;g.connect(pn);pn.connect(base);
  A.sfx=g;try{sfx(n)}finally{A.sfx=base}
  setTimeout(()=>{try{g.disconnect();pn.disconnect()}catch(e){}},2500);
}
function sfx(n){
  if(!A.ctx||!A.on||A.ctx.state!=='running')return;
  const c=A.ctx,t=c.currentTime,d=A.sfx;
  switch(n){
    case 'slash':nz(t,0.12,0.5,d,1800,500);tone(300,t,0.08,'square',0.07,d,150);break;
    case 'hit':tone(220,t,0.1,'square',0.18,d,90);nz(t,0.06,0.4,d,2500);break;
    case 'kill':tone(400,t,0.25,'square',0.18,d,60);nz(t,0.25,0.5,d,1200,200);break;
    case 'hurt':tone(260,t,0.3,'sawtooth',0.2,d,70);break;
    case 'block':tone(1200,t,0.06,'square',0.15,d);tone(1800,t+0.04,0.08,'square',0.1,d);break;
    case 'parry':tone(880,t,0.08,'square',0.18,d);tone(1320,t+0.06,0.12,'square',0.18,d);tone(1760,t+0.12,0.16,'square',0.14,d);break;
    case 'coin':tone(988,t,0.07,'square',0.12,d);tone(1319,t+0.07,0.16,'square',0.12,d);break;
    case 'heart':tone(523,t,0.08,'triangle',0.2,d);tone(659,t+0.08,0.08,'triangle',0.2,d);tone(784,t+0.16,0.14,'triangle',0.2,d);break;
    case 'token':[523,659,784,1047,1319].forEach((f,i)=>tone(f,t+i*0.07,0.14,'square',0.13,d));break;
    case 'slow':tone(200,t,0.6,'sine',0.25,d,800);tone(400,t,0.6,'triangle',0.15,d,1600);break;
    case 'idea':tone(1400,t,0.18,'square',0.1,d,500);break;
    case 'nova':nz(t,0.5,0.7,d,3000,200);tone(100,t,0.5,'sawtooth',0.2,d,400);break;
    case 'roll':nz(t,0.2,0.3,d,900,300);break;
    case 'step':nz(t,0.05,0.09,d,520+Math.random()*260,160);tone(70+Math.random()*20,t,0.05,'sine',0.05,d,45);break;
    case 'dash':tone(500,t,0.15,'square',0.07,d,900);break;
    case 'bump':tone(120,t,0.15,'square',0.2,d,60);break;
    case 'bolt':tone(700,t,0.2,'sawtooth',0.07,d,300);break;
    case 'door':tone(220,t,0.4,'triangle',0.25,d,440);tone(330,t+0.15,0.5,'triangle',0.25,d,660);break;
    case 'select':tone(660,t,0.06,'square',0.1,d);tone(880,t+0.06,0.08,'square',0.1,d);break;
    case 'buy':nz(t,0.05,0.3,d,4000);tone(1319,t,0.07,'square',0.12,d);tone(1760,t+0.07,0.07,'square',0.12,d);tone(2093,t+0.14,0.22,'square',0.12,d);break;case 'deny':tone(170,t,0.2,'square',0.16,d,100);tone(130,t+0.1,0.2,'square',0.14,d,80);break;case 'equip':[392,523,659,784].forEach((f,i)=>tone(f,t+i*0.05,0.12,'triangle',0.2,d));break;case 'fahh':fahh(c,t,d);break;case 'grow':tone(70,t,0.8,'sawtooth',0.25,d,45);break;
    case 'spawn':tone(300,t,0.2,'triangle',0.1,d,700);break;
    case 'roar':tone(90,t,0.7,'sawtooth',0.25,d,40);nz(t,0.5,0.4,d,500,100);break;
    case 'clear':jingle([523,659,784,1047,784,1047,1319],0.11,d);break;
    case 'over':jingle([392,370,349,330,294,262,196],0.2,d,'triangle');break;
    case 'win':jingle([523,659,784,1047,1319,1047,1319,1568,2093],0.14,d);break;
    case 'blip':tone(1180,t,0.03,'square',0.03,d);break;
    case 'get':[523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,t+i*0.06,0.22,'triangle',0.16,d));tone(2093,t+0.38,0.6,'sine',0.12,d);break;
    case 'appear':tone(330,t,0.9,'sine',0.14,d,990);tone(495,t+0.1,0.9,'sine',0.1,d,1480);nz(t,0.8,0.1,d,6000,2000);break;
    case 'reveal':[392,494,587,740].forEach((f,i)=>tone(f,t+i*0.12,0.7,'triangle',0.08,d));break;
    case 'charge':tone(300,t,0.4,'sine',0.12,d,900);tone(1200,t+0.3,0.2,'square',0.05,d);break;
    case 'spin':nz(t,0.35,0.6,d,600,3500);tone(180,t,0.35,'sawtooth',0.12,d,520);break;
    case 'jump':tone(260,t,0.18,'square',0.08,d,620);break;
    case 'land':tone(110,t,0.25,'sawtooth',0.2,d,40);nz(t,0.3,0.6,d,900,120);break;
    case 'vanish':tone(900,t,0.25,'sine',0.1,d,240);break;
  }
}
function mkTrack(seed,root,scale,bpm,dens,lead,lv,hat,shift){
  const R=rng(seed),L=scale.length,motif=[];let idx=L;
  for(let i=0;i<8;i++){if(i===0||R()<dens){idx=clamp(idx+Math.floor(R()*5)-2,L-2,L*2+1);motif.push(idx)}else motif.push(null)}
  return{root,scale,bpm,motif,lead,lv,hat,shift};
}
const MP=[0,2,4,7,9],NP=[0,3,5,7,10],DO=[0,2,3,5,7,9,10],PH=[0,1,3,5,7,8,10];
const TRK={
  title:mkTrack(5,57,MP,92,.8,'triangle',.13,false,[0,-1,-2,-1]),
  l1:mkTrack(21,60,MP,124,.8,'square',.08,true,[0,-1,-2,-1]),
  l2:mkTrack(33,62,DO,128,.75,'square',.08,true,[0,-2,-3,-1]),
  l3:mkTrack(47,57,NP,134,.85,'square',.08,true,[0,-1,-3,-2]),
  l4:mkTrack(58,59,DO,132,.8,'square',.08,true,[0,-1,-2,-3]),
  l5:mkTrack(71,64,MP,138,.85,'square',.08,true,[0,-2,-1,-3]),
  l6:mkTrack(83,55,NP,144,.9,'square',.08,true,[0,-1,-3,-1]),
  l7:mkTrack(109,58,DO,130,.8,'triangle',.11,true,[0,-1,-3,-2]),
  l8:mkTrack(121,61,MP,136,.85,'square',.08,true,[0,-2,-1,-3]),
  l9:mkTrack(137,60,NP,150,.9,'square',.08,true,[0,-1,-2,-4]),
  mboss:mkTrack(149,52,PH,152,.95,'sawtooth',.06,true,[0,-1,-3,-2]),
  boss:mkTrack(97,50,PH,160,.95,'sawtooth',.06,true,[0,-2,-4,-1])
};
TRK.world=mkTrack(205,57,MP,84,.7,'triangle',.1,false,[0,-1,-2,-1]);TRK.night=mkTrack(311,52,NP,72,.6,'triangle',.09,false,[0,-2,-3,-1]);
function setTrack(tr){A.track=tr;A.step=0;A.next=A.ctx?A.ctx.currentTime+0.1:0}
function musicTick(){
  if(!A.ctx||!A.track||!A.on||A.ctx.state!=='running')return;
  try{ambTick()}catch(e){}
  const tr=A.track,c=A.ctx,sp=60/tr.bpm/2;
  if(A.next<c.currentTime)A.next=c.currentTime+0.05;
  while(A.next<c.currentTime+0.2){(SV.opt.chip?playStep:playStepO)(tr,A.step,A.next,sp);A.next+=sp;A.step=(A.step+1)%32}
}
function playStep(tr,s,t,sp){
  const L=tr.scale.length,bar=s>>3,pos=s&7,sh=tr.shift[bar];
  const note=i=>tr.root+12*Math.floor(i/L)+tr.scale[((i%L)+L)%L];
  const m=tr.motif[bar===3?7-pos:pos];
  if(m!=null)tone(mtof(note(m+sh)+12),t,sp*0.85,tr.lead,tr.lv,A.mus);
  if(pos%2===0){const deg=[0,0,2,0][pos>>1];tone(mtof(note(sh+deg)-12),t,sp*1.7,'triangle',0.2,A.mus)}
  if(pos===0||pos===4)tone(120,t,0.12,'sine',0.3,A.mus,40);
  if(pos===2||pos===6)nz(t,0.09,0.25,A.mus,1800);
  if(tr.hat&&(pos&1))nz(t,0.03,0.1,A.mus,7000);
  if(tr.hat)chapCombatLayer(tr,pos,bar,t,sp,note,sh,true);
}

/* ============================ DATOS DE NIVELES ============================ */
/* th: entorno visual · tm: modelo del objeto · diff: dificultad (vida, velocidad, agresividad, élites) · heart: corazón contenedor al completarlo
   intro: diálogo de la cinemática inicial (F = Tu Yo del Futuro, N = tú) */
const LV=[
 {n:'Terminar el colegio',sub:'Capítulo 1 · El Patio de las Sombras',tok:'Libro',tm:'book',tokD:'Una lección más aprendida. Nadie te la puede quitar.',tn:3,w:34,h:20,obs:12,grass:40,par:90,trk:'l1',meta:60,tv:30,th:'nature',diff:0,
  desc:'Reúne los 3 libros del patio. Cada libro atrae una emboscada de hábitos: véncelos y cruza la puerta.',done:'Colegio terminado. El primer paso está dado.',
  pal:{f1:'#4a8a3a',f2:'#448236',wall:'#7b7d8e',wl:'#a0a2b4',wd:'#55576a',rock:'#8a8678',deco:'#6fb04c'},
  start:{ev:3},waves:[{ev:2},{ev:3},{ev:3,ta:1}],
  intro:[['F','¿Recuerdas este patio, {N}? Aquí empezó todo. Aquí aprendiste que nadie iba a hacer el camino por ti.'],['N','Siento que todavía no es mi momento.'],['F','Nadie lo está. Por eso se empieza por lo pequeño: tres libros, tres lecciones, un primer paso.'],['F','Y vendrá la EVASIÓN: te rodea, te embiste, te convence de que mañana es mejor día. No le creas.'],['N','Entonces hoy. Espada con J, escudo con K, rodar con L.'],['F','Así se habla. Yo te espero al otro lado de la puerta.']]},
 {n:'Entrar a la universidad',sub:'Capítulo 2 · El Campus Antiguo',tok:'Crédito',tm:'scroll',tokD:'Un paso más cerca de tu título.',tn:3,w:36,h:21,obs:16,grass:30,par:110,trk:'l2',meta:200,tv:60,th:'campus',diff:.1,heart:true,
  desc:'Consigue los 3 créditos académicos. Las Tareas Inútiles embisten: aprende a esquivar y a contraatacar.',done:'Admitido. La puerta de tu carrera está abierta.',
  pal:{f1:'#b09a6a',f2:'#a58f60',wall:'#9b5242',wl:'#c27560',wd:'#6e3329',rock:'#7a6a55',deco:'#8c7a50'},
  start:{ev:3,ta:1},waves:[{ev:2,ta:1},{ev:3,ta:1},{ev:2,ta:2}],
  intro:[['F','El colegio quedó atrás. Ahora el campus te pondrá a prueba.'],['F','Las TAREAS INÚTILES embisten sin pensar. Rueda para esquivarlas y castígalas cuando choquen contra un muro.'],['F','Un truco que me costó años aprender: después de un corte, MANTÉN J y suelta para lanzar un ATAQUE GIRATORIO.'],['N','Tres créditos. Ni uno menos.']]},
 {n:'Aprender a programar',sub:'Capítulo 3 · El Servidor Dormido',tok:'Código {}',tm:'code',tokD:'Ahora la máquina te entiende.',tn:4,w:38,h:22,obs:20,grass:20,par:130,trk:'l3',meta:450,tv:120,th:'cyber',diff:.2,
  desc:'Recupera 4 bloques de código. Aparece el ESTRÉS: su aura drena tu energía y dispara ansiedad. Usa el escudo.',done:'Ya sabes programar. Tu mente es tu mejor herramienta.',
  pal:{f1:'#10203a',f2:'#0d1a32',wall:'#1c3a63',wl:'#2e7fa8',wd:'#102846',rock:'#1d4f6e',deco:'#2cf2a3'},
  start:{ev:3,es:1},waves:[{ev:3,es:1},{ta:2,ev:2},{es:1,ev:3},{ta:2,es:1}],
  intro:[['F','Aquí aprendiste a hablar con las máquinas... y aquí conociste al ESTRÉS.'],['F','Su aura drena tu energía. Levanta el escudo (K) justo cuando llegue un disparo y se lo devolverás.'],['N','Cuatro bloques de código. Paso a paso.']]},
 {n:'Graduarte de ingeniero',sub:'Capítulo 4 · La Biblioteca de la Tesis',tok:'Capítulo',tm:'thesis',tokD:'Una página más de tu tesis.',tn:4,w:38,h:22,obs:22,grass:10,par:150,trk:'l7',meta:650,tv:150,th:'library',diff:.35,heart:true,
  desc:'Escribe los 4 capítulos de tu tesis. Aparece LA DUDA: se esfuma, reaparece y lanza orbes que te persiguen. Fíjala con Z y cae sobre ella con el salto de ataque (F).',done:'Tesis aprobada. ¡Ya eres ingeniero!',
  pal:{f1:'#8a6238',f2:'#7a5630',wall:'#6a4a3a',wl:'#9a7458',wd:'#3e2a1e',rock:'#5a3a24',deco:'#ffc860'},
  start:{ev:3,dd:1},waves:[{ev:2,dd:1},{ta:2,ev:2},{es:1,dd:1,ev:2},{dd:2,ta:1,ev:2}],
  intro:[['F','La tesis. Noches largas, café frío... y un enemigo nuevo: LA DUDA.'],['F','Aparece y desaparece, y te susurra que no eres capaz. Sus orbes te persiguen: córtalos o esquívalos.'],['F','Fíjala con Z y cae sobre ella con un SALTO DE ATAQUE (F). Desde arriba no hay defensa que valga.'],['N','Cuatro capítulos y por fin seré ingeniero.']]},
 {n:'Conseguir el primer trabajo',sub:'Capítulo 5 · La Torre de Oficinas',tok:'Contrato',tm:'contract',tokD:'Tu trabajo tiene valor. Que nadie te diga lo contrario.',tn:3,w:38,h:22,obs:22,grass:16,par:140,trk:'l4',meta:900,tv:250,th:'office',diff:.5,
  desc:'Firma 3 contratos. Los hábitos llegan en grupos: usa la Inteligencia (Q) para frenar el tiempo.',done:'Primer empleo conseguido. Ya eres ingeniero en acción.',
  pal:{f1:'#8fa0b3',f2:'#8697aa',wall:'#4b5b72',wl:'#6b7e99',wd:'#364458',rock:'#5a6c85',deco:'#c9d6e8'},
  start:{ev:4,ta:1},waves:[{ev:3,es:1,ta:1},{ta:2,es:1,dd:1},{ev:4,es:1,dd:1}],
  intro:[['F','Título en mano. Ahora toca demostrar lo que sabes en la Torre de Oficinas.'],['F','Los hábitos llegan en grupo. Usa tu INTELIGENCIA (Q) para frenar el tiempo cuando te rodeen.'],['N','Tres contratos. Que vean de qué soy capaz.']]},
 {n:'El Síndrome del Impostor',sub:'Capítulo 6 · El Salón de los Espejos',tok:'',tn:0,w:30,h:20,obs:6,grass:0,par:150,trk:'mboss',meta:99999,tv:0,boss:'imp',th:'mirror',diff:.6,heart:true,
  bcfg:{name:'EL IMPOSTOR',sub:'Tu reflejo que duda de ti',kind:'impostor',tk:'imp',hp:1,skin:'IMPSK',win:'¡Venciste al Impostor! Eres quien dices ser.',intro:'¡EL IMPOSTOR te imita! Rodéalo o devuélvele sus ataques'},
  desc:'Te imita y bloquea de frente. Rodéalo, golpéalo cuando quede expuesto y devuélvele sus ataques con el escudo.',done:'Venciste al Impostor. El puesto es tuyo porque te lo ganaste.',
  pal:{f1:'#2a2440',f2:'#221d38',wall:'#3a3460',wl:'#8a86c0',wd:'#1c1830',rock:'#2a2648',deco:'#a8c0ff'},
  start:{},waves:[],
  intro:[['N','Tengo el trabajo... pero siento que en cualquier momento descubrirán que no sé nada.'],['F','Ese pensamiento tiene forma. Y se parece mucho a ti.'],['F','Copia cada movimiento y bloquea de frente. Rodéalo, castígalo cuando quede expuesto y devuélvele sus disparos con el escudo.']]},
 {n:'Ahorrar la primera cantidad',sub:'Capítulo 7 · La Bóveda Dorada',tok:'Ahorro',tm:'coin',tokD:'Tu capital crece. Tu yo del futuro te lo agradece.',tn:4,w:40,h:22,obs:24,grass:20,par:160,trk:'l5',meta:1800,tv:500,th:'vault',diff:.7,
  desc:'Reúne 4 ahorros. Cada uno multiplica tu capital, pero atrae más hábitos. La constancia (rachas) te da energía.',done:'Primer capital ahorrado. Tu dinero ya trabaja contigo.',
  pal:{f1:'#5a4630',f2:'#533f2b',wall:'#8c6a2a',wl:'#d9b54a',wd:'#5d4418',rock:'#6f5638',deco:'#ffd84a'},
  start:{ev:4,ta:1},waves:[{ev:4,ta:1},{es:2,ev:2,dd:1},{ta:2,ev:3},{es:2,ta:1,ev:2,dd:1}],
  intro:[['F','Venciste al Impostor. El trabajo ya es tuyo: ahora haz que tu esfuerzo rinda.'],['F','Cada ahorro atrae más hábitos. Mantén tus RACHAS: la constancia multiplica tus puntos y tu energía.'],['N','Poco a poco. Pero sin parar.']]},
 {n:'Liderar tu primer gran proyecto',sub:'Capítulo 8 · La Plaza de los Entregables',tok:'Entregable',tm:'gear',tokD:'Tu equipo avanza contigo.',tn:4,w:40,h:23,obs:22,grass:24,par:170,trk:'l8',meta:2600,tv:400,th:'plaza',diff:.85,heart:true,
  desc:'Ya no respondes solo por ti. Entrega 4 avances mientras aparecen enemigos ÉLITE con aura dorada: más resistentes y más valiosos.',done:'Proyecto entregado. Tu equipo confía en ti.',
  pal:{f1:'#b8a48c',f2:'#ab9780',wall:'#8a7a8a',wl:'#c8b8c0',wd:'#5a4a52',rock:'#7a6a6a',deco:'#ff9a6a'},
  start:{ev:4,ta:1,dd:1},waves:[{ev:3,ta:2,dd:1},{es:2,ev:3},{dd:2,ta:2,ev:2},{ev:4,es:2,ta:1,dd:1}],
  intro:[['F','Ya no solo respondes por ti. Ahora un equipo confía en tus decisiones.'],['F','Verás enemigos ÉLITE con aura dorada. Delegar no es huir: es enfocarte en lo importante.'],['N','Cuatro entregables. Nadie se queda atrás.']]},
 {n:'Continuar con tus inversiones',sub:'Capítulo 9 · El Mercado del Futuro',tok:'Inversión',tm:'chart',tokD:'Tu capital se multiplica x1.5.',tn:4,w:42,h:24,obs:26,grass:20,par:180,trk:'l6',meta:4000,tv:0,mult:1.5,th:'market',diff:1,
  desc:'Cada inversión multiplica tu capital x1.5. El mercado no perdona la prisa: mantén la calma bajo presión.',done:'Tus inversiones crecen. Es hora de construir algo propio.',
  pal:{f1:'#1e3a4a',f2:'#1a3442',wall:'#2a5a52',wl:'#3fcf9a',wd:'#173b36',rock:'#2e5a66',deco:'#3fcf9a'},
  start:{ev:4,ta:2,es:1},waves:[{ev:4,es:1,ta:1},{ta:3,es:1,dd:1},{es:2,ev:3,dd:1},{ev:4,ta:2,es:2}],
  intro:[['F','Tu capital ya trabaja contigo. Cada inversión lo multiplica por 1.5.'],['F','El mercado premia la paciencia, no el pánico. Respira, apunta y no te precipites.']]},
 {n:'Emprender tu propio camino',sub:'Capítulo 10 · La Cima del Emprendedor',tok:'Cliente',tm:'star',tokD:'Alguien confía en lo que construiste.',tn:5,w:42,h:24,obs:26,grass:16,par:220,trk:'l9',meta:9000,tv:900,th:'rooftop',diff:1.2,heart:true,
  desc:'Consigue 5 clientes para tu propio proyecto. Todos tus hábitos atacan a la vez y los ÉLITE abundan.',done:'Tu proyecto es real. Ahora toca hacerlo crecer.',
  pal:{f1:'#6a5a68',f2:'#615262',wall:'#3a3440',wl:'#9a8aa0',wd:'#2a2430',rock:'#4a4048',deco:'#ffb060'},
  start:{ev:4,ta:2,dd:1},waves:[{ev:4,ta:1,dd:1},{es:2,ta:2,ev:2},{dd:2,es:1,ev:3},{ta:3,es:2,dd:1},{ev:5,es:2,ta:2,dd:2}],
  intro:[['N','¿Y si construyo algo propio?'],['F','Ese fue el salto más difícil... y el que más valió la pena. Consigue 5 clientes.'],['F','Todos tus hábitos vendrán a la vez. Y esto apenas comienza.']]},
 {n:'Certificar tu experiencia',sub:'Capítulo 11 · La Academia de Cristal',tok:'Certificación',tm:'cert',tokD:'Tu experiencia, ahora con sello y firma.',tn:4,w:42,h:24,obs:24,grass:0,par:220,trk:'l7',meta:12000,tv:1200,th:'academy',diff:1.3,heart:true,
  desc:'Aprueba 4 certificaciones. LA DUDA vuelve con fuerza: «¿y si no sabes lo suficiente?». Demuéstrale lo contrario.',done:'Certificaciones aprobadas. Lo que sabes ya tiene nombre y sello.',
  pal:{f1:'#c8ccd8',f2:'#bcc0cc',wall:'#7a4a3a',wl:'#a86a52',wd:'#4a2a20',rock:'#6a6a78',deco:'#9fd0ff'},
  start:{ev:3,dd:2,ta:1},waves:[{dd:2,ev:3},{ta:2,es:1,ev:2},{dd:2,es:2,ev:2},{ev:4,ta:2,dd:2,es:1}],
  intro:[['F','Ya tienes experiencia de sobra. Ahora toca demostrar, con sello y firma, todo lo que sabes.'],['N','¿Certificarme? Llevo años haciéndolo en la práctica...'],['F','Por eso mismo. Cuatro exámenes. LA DUDA te dirá que todavía no es momento: ignórala.']]},
 {n:'Migrar el sistema heredado',sub:'Capítulo 12 · Las Ruinas del Sistema Antiguo',tok:'Módulo migrado',tm:'code',tokD:'Datos antiguos, vida nueva.',tn:5,w:44,h:25,obs:30,grass:26,par:240,trk:'l3',meta:16000,tv:1500,th:'ruins',diff:1.4,
  desc:'Migra 5 módulos de un sistema de hace diez años. Las TAREAS INÚTILES abundan: cada dato sucio es una emboscada.',done:'Migración completada. Nada se perdió, todo mejoró.',
  pal:{f1:'#9a8a6a',f2:'#8f7f60',wall:'#8a7e6a',wl:'#b0a48c',wd:'#5a5040',rock:'#7a6e5a',deco:'#ffcf7a'},
  start:{ev:3,ta:2},waves:[{ta:3,ev:2},{es:1,ta:2,ev:2},{dd:1,ta:3,ev:2},{es:2,ta:2,dd:1},{ev:4,ta:3,es:1,dd:1}],
  intro:[['F','Este sistema tiene más años que algunos de tus clientes. Y todo el negocio depende de él.'],['N','Migrarlo sin perder un solo dato... no es poca cosa.'],['F','Cinco módulos. Paciencia, orden y pruebas. Las TAREAS INÚTILES saldrán de cada rincón: no dejes que te distraigan.']]},
 {n:'El Agotamiento',sub:'Capítulo 13 · El Desierto de las Horas Extra',tok:'',tn:0,w:30,h:20,obs:6,grass:0,par:170,trk:'mboss',meta:99999,tv:0,boss:'burn',th:'desert',diff:1.45,heart:true,
  bcfg:{name:'EL AGOTAMIENTO',sub:'La llama que te consume',kind:'agotamiento',meter:'CANSANCIO',tk:'burn',hp:.72,vpal:'burn',win:'¡Venciste al Agotamiento! Descansar también es avanzar.',intro:'¡EL AGOTAMIENTO crece si te detienes! No le des tregua'},
  desc:'Trabajar sin parar tiene un precio. Crece si dejas de golpearlo: no le des tregua y cuida tu energía.',done:'Venciste al Agotamiento. Descansar también es parte del camino.',
  pal:{f1:'#c89a68',f2:'#bd8f5e',wall:'#a8784a',wl:'#d8a878',wd:'#6a4628',rock:'#9a6a40',deco:'#ff7a3a'},
  start:{},waves:[],
  intro:[['N','Proyectos, clientes, migraciones... ya ni recuerdo cuándo dormí ocho horas.'],['F','Yo sí lo recuerdo. Así nació EL AGOTAMIENTO: la llama que te consume por dentro.'],['F','Se alimenta de tus pausas largas. Ataca sin parar, esquiva rodando y no te quedes sin energía.']]},
 {n:'Formar a tu equipo',sub:'Capítulo 14 · El Taller de Aprendices',tok:'Aprendiz',tm:'gear',tokD:'Alguien más ya sabe hacerlo. Gracias a ti.',tn:4,w:42,h:24,obs:24,grass:0,par:230,trk:'l8',meta:20000,tv:1800,th:'workshop',diff:1.5,
  desc:'Forma a 4 aprendices. Enseñar es multiplicarte: protégelos de los hábitos mientras aprenden.',done:'Tu equipo ya vuela solo. Y tú puedes mirar más lejos.',
  pal:{f1:'#8a6a48',f2:'#7f6040',wall:'#4a4e58',wl:'#7a808e',wd:'#2a2e36',rock:'#5a5e68',deco:'#ffb060'},
  start:{ev:4,ta:2},waves:[{ev:3,ta:2,dd:1},{es:2,ev:3},{ta:3,dd:2,ev:1},{ev:4,es:2,ta:2,dd:1}],
  intro:[['F','Ya no puedes hacerlo todo con tus manos. Llegó el momento de enseñar.'],['N','¿Y si lo hacen distinto a como lo haría yo?'],['F','Lo harán distinto. A veces, mejor. Forma a cuatro aprendices y confía en ellos.']]},
 {n:'Liderar la tecnología',sub:'Capítulo 15 · La Torre de Control',tok:'Decisión',tm:'chart',tokD:'Una decisión difícil, bien tomada.',tn:5,w:44,h:25,obs:28,grass:0,par:250,trk:'l6',meta:26000,tv:2400,th:'control',diff:1.6,heart:true,
  desc:'Toma 5 decisiones técnicas que marcarán el rumbo. El ESTRÉS rodea la torre: escudo arriba e Inteligencia (Q).',done:'Ahora diriges la tecnología. Tu visión guía a todos.',
  pal:{f1:'#141c38',f2:'#111830',wall:'#24305a',wl:'#4a62b0',wd:'#141a34',rock:'#2a3666',deco:'#7a9cff'},
  start:{es:2,ev:3,ta:1},waves:[{es:2,ev:3},{ta:3,dd:1,es:1},{es:3,ev:2,dd:1},{ta:2,dd:2,es:2},{ev:5,es:3,ta:2,dd:2}],
  intro:[['F','Te ofrecieron dirigir el área técnica. Ya no decides por un proyecto, sino por toda la empresa.'],['N','Cada decisión pesa más que la anterior.'],['F','Por eso el ESTRÉS rodea esta torre. Escudo arriba, mente fría: cinco decisiones.']]},
 {n:'Cerrar el gran contrato',sub:'Capítulo 16 · El Puerto de las Propuestas',tok:'Propuesta',tm:'contract',tokD:'Cada propuesta, más sólida que la anterior.',tn:5,w:46,h:25,obs:28,grass:10,par:260,trk:'l5',meta:34000,tv:3500,th:'harbor',diff:1.7,
  desc:'Prepara 5 propuestas para el cliente más grande que has tenido. Los ÉLITE no perdonan errores.',done:'Contrato firmado. El barco más grande ya zarpa contigo.',
  pal:{f1:'#7a5a3a',f2:'#6e5034',wall:'#6a7480',wl:'#9aa4b0',wd:'#3a4048',rock:'#5a646e',deco:'#7ad0ff'},
  start:{ev:4,ta:2,dd:1},waves:[{ev:3,ta:2,es:1},{dd:2,ta:2,ev:2},{es:2,ev:4},{ta:3,dd:2,es:1},{ev:5,es:2,ta:3,dd:2}],
  intro:[['N','Es el cliente más grande que hemos tenido. Una empresa en varios países.'],['F','Recuerdo esas noches de estimaciones. Cada cifra contaba.'],['F','Cinco propuestas. Revisa cada detalle... pero no dejes que el miedo a equivocarte te paralice.']]},
 {n:'El Perfeccionismo',sub:'Capítulo 17 · El Laberinto de Cristal',tok:'',tn:0,w:30,h:20,obs:6,grass:0,par:170,trk:'mboss',meta:99999,tv:0,boss:'perf',th:'glass',diff:1.75,heart:true,
  bcfg:{name:'EL PERFECCIONISMO',sub:'El reflejo que nunca está conforme',kind:'perfeccionismo',tk:'perf',hp:1.25,skin:'PERFSK',win:'¡Venciste al Perfeccionismo! Hecho y bien es mejor que perfecto y nunca.',intro:'¡EL PERFECCIONISMO bloquea de frente! Rodéalo y castiga sus errores'},
  desc:'Te imita como el Impostor, pero nunca está conforme: bloquea más y castiga cada error. Paciencia y precisión.',done:'Venciste al Perfeccionismo. Hecho y bien es mejor que perfecto y nunca.',
  pal:{f1:'#d8dce8',f2:'#cdd2e0',wall:'#b8bccc',wl:'#e8ecf8',wd:'#8a8ea0',rock:'#a0a4b8',deco:'#e8f0ff'},
  start:{},waves:[],
  intro:[['N','Esta propuesta todavía no está lista... déjame revisarla una vez más.'],['F','Ya la revisaste once veces.'],['F','Ese reflejo de cristal es EL PERFECCIONISMO. Bloquea todo de frente: rodéalo y golpéalo cuando se exponga.']]},
 {n:'Equilibrar trabajo y familia',sub:'Capítulo 18 · El Jardín del Equilibrio',tok:'Momento',tm:'heartT',tokD:'Un momento que ningún éxito reemplaza.',tn:5,w:44,h:25,obs:26,grass:40,par:250,trk:'l1',meta:40000,tv:3000,th:'garden',diff:1.8,
  desc:'Rescata 5 momentos con quienes más quieres. La EVASIÓN y las TAREAS INÚTILES quieren robártelos.',done:'Encontraste el equilibrio. El éxito sabe mejor compartido.',
  pal:{f1:'#5a9a4a',f2:'#528f42',wall:'#6a5a40',wl:'#8a7a58',wd:'#3a3020',rock:'#7a7468',deco:'#ffb0c8'},
  start:{ev:4,ta:2},waves:[{ev:4,ta:1},{ta:3,ev:2,dd:1},{es:2,ev:3,ta:1},{dd:2,ta:2,ev:3},{ev:5,ta:3,es:2,dd:1}],
  intro:[['F','Llegaste lejos. Pero dime... ¿cuándo fue la última vez que estuviste de verdad con tu familia?'],['N','Siempre hay un correo urgente, una reunión más...'],['F','Los correos se responden mañana. Estos momentos no vuelven. Rescata cinco.']]},
 {n:'Dejar un legado',sub:'Capítulo 19 · La Cumbre del Legado',tok:'Semilla',tm:'seed',tokD:'Algo que crecerá cuando ya no estés mirando.',tn:5,w:46,h:26,obs:28,grass:16,par:270,trk:'l9',meta:50000,tv:4000,th:'summit',diff:1.85,heart:true,
  desc:'Planta 5 semillas: personas que formaste, ideas que compartiste, puertas que abriste. Todos los hábitos atacan a la vez.',done:'Tu legado ya está sembrado. Solo queda enfrentar tu mayor miedo.',
  pal:{f1:'#e0d8c8',f2:'#d6cebd',wall:'#c8bca8',wl:'#e8dcc8',wd:'#8a7e6a',rock:'#a89c88',deco:'#ffe9a0'},
  start:{ev:4,ta:2,es:1,dd:1},waves:[{ev:4,ta:2,dd:1},{es:2,ta:2,ev:3},{dd:3,es:1,ev:2},{ta:3,es:2,dd:2},{ev:6,es:3,ta:3,dd:2}],
  intro:[['N','Desde aquí arriba se ve todo el camino. El colegio, la universidad, la primera línea de código...'],['F','Y todas las personas que te ayudaron a llegar. Ahora te toca abrirles camino a otros.'],['F','Cinco semillas. Después de esto, solo queda él.']]},
 {n:'El Fantasma del Objetivo Perdido',sub:'Capítulo 20 · La Sombra del Miedo',tok:'',tn:0,w:30,h:20,obs:5,grass:8,par:150,trk:'boss',meta:99999,tv:0,boss:'final',th:'void',diff:1.95,
  bcfg:{name:'EL FANTASMA DEL OBJETIVO PERDIDO',sub:'La Sombra del Miedo',kind:'miedo',meter:'POSTERGACIÓN',tk:'boss',hp:1.15,win:'¡Venciste a tu mayor miedo!',intro:'¡Aparece EL FANTASMA DEL OBJETIVO PERDIDO!'},
  desc:'Tu mayor miedo: no poder cumplir tu objetivo. CRECE cada vez que postergas y se debilita cuando avanzas. ¡No pares de atacar!',done:'',
  pal:{f1:'#1a1030',f2:'#150c28',wall:'#3a2266',wl:'#7a52d6',wd:'#24143f',rock:'#35245a',deco:'#7a52d6'},
  start:{},waves:[],
  intro:[['F','Aquí está. Tu mayor miedo: no cumplir tu objetivo.'],['F','Crece cada vez que postergas. Cuando su vida baje de un tercio, se volverá más feroz y llamará a la Duda.'],['N','Esta vez no voy a postergar.']]}
];
const HAB={
  evasion:{t:'LA EVASIÓN',d:'Te derrotó la EVASIÓN: meterte en otras tareas y actividades para no pensar en lo que te agobia.',a:'Antídoto: ATENCIÓN + DISCIPLINA. Enfrenta primero eso que te agobia, aunque sean 10 minutos, antes de escapar a otra actividad.'},
  estres:{t:'EL ESTRÉS',d:'Te derrotó el ESTRÉS: dejar que la presión se acumule hasta drenar toda tu energía.',a:'Antídoto: divide el problema en pasos pequeños, respira y descansa a tiempo. Tu CONSTANCIA rinde más con energía.'},
  duda:{t:'LA DUDA',d:'Te derrotó LA DUDA: cuestionar cada paso hasta no dar ninguno.',a:'Antídoto: decide con la información que tienes y ajusta en el camino. La acción disipa la duda.'},
  impostor:{t:'EL SÍNDROME DEL IMPOSTOR',d:'Te derrotó EL IMPOSTOR: creer que no mereces lo que ya lograste.',a:'Antídoto: mira tu historial. Cada capítulo que superaste fue real. No compitas contra tu reflejo: rodéalo y sigue avanzando.'},
  agotamiento:{t:'EL AGOTAMIENTO',d:'Te derrotó EL AGOTAMIENTO: trabajar sin pausas hasta quedarte sin energía.',a:'Antídoto: el descanso también es productivo. Pausas cortas, sueño completo y límites claros.'},
  perfeccionismo:{t:'EL PERFECCIONISMO',d:'Te derrotó EL PERFECCIONISMO: no entregar nada hasta que fuera perfecto.',a:'Antídoto: define qué es «suficientemente bueno», entrega y mejora con la retroalimentación.'},
  miedo:{t:'EL MIEDO A NO CUMPLIR TU OBJETIVO',d:'Te derrotó EL FANTASMA DEL OBJETIVO PERDIDO: el miedo a no cumplir tu objetivo, que crece cada vez que postergas.',a:'Antídoto: un paso pequeño hoy, sin esperar el momento perfecto. Cada avance lo hace más débil.'}
};
const WIN=['LIBERTAD','AYUDAR A TU FAMILIA','DEMOSTRARTE ALGO A TI MISMO','SEGURIDAD','VIAJAR','GANAR MUCHO DINERO CON TUS INVERSIONES'];

/* ============================ MUNDO ============================ */
function flood(grid,w,h,sx,sy){
  const r=[];for(let y=0;y<h;y++)r.push(new Array(w).fill(false));
  const st=[[sx,sy]];r[sy][sx]=true;
  while(st.length){const c=st.pop();
    for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=c[0]+d[0],ny=c[1]+d[1];
      if(nx<0||ny<0||nx>=w||ny>=h||r[ny][nx]||grid[ny][nx]!==0)continue;
      r[ny][nx]=true;st.push([nx,ny]);
    }}
  return r;
}
function newGame(){
  G={lvl:0,score:0,capital:0,hc:0,maxhp:12,hp:99,dispScore:0,vt:0,lvScore:0,lvCap:0,done:[],prog:0,qs:{},wpos:null};
  enterWorld({first:true});
}
function startLevel(i){
  if(SV.opt.camMode!=='clasica')CY=-PI/2;
  G.pvp=null;
  const L=LV[i],w=Math.round(L.w*1.8),h=Math.round(L.h*1.8),R=rng(900+i*131);
  G.bless=null;G.maxhp=12+2*(G.hc||0)+2*upLv('vida');G.hp=Math.min(G.hp,G.maxhp);G.lvl=i;G.L=L;G.w=w;G.h=h;G.lvScore=G.score;G.lvCap=G.capital;
  const grid=[];for(let y=0;y<h;y++)grid.push(new Array(w).fill(0));
  for(let x=0;x<w;x++){grid[0][x]=1;grid[h-1][x]=1}
  for(let y=0;y<h;y++){grid[y][0]=1;grid[y][w-1]=1}
  /* la puerta de salida aparece en un muro distinto en cada capítulo */
  const sx=2,sy=h>>1,side=['r','t','b'][Math.floor(R()*3)];let dxx,dy;
  if(side==='r'){dxx=w-1;dy=3+Math.floor(R()*(h-7));grid[dy][dxx]=0;grid[dy+1][dxx]=0}
  else{dxx=Math.floor(w*.42+R()*(w*.5-4));dy=side==='t'?0:h-1;grid[dy][dxx]=0;grid[dy][dxx+1]=0}
  G.door={side,x:dxx,y:dy};const din=side==='r'?[w-2,dy]:side==='t'?[dxx,1]:[dxx,h-2];
  for(let k=0;k<Math.round(L.obs*3);k++){
    const tx=3+Math.floor(R()*(w-7)),ty=2+Math.floor(R()*(h-4));
    const sw=R()<0.3?2:1,sh=R()<0.3?2:1;
    if(tx<8&&Math.abs(ty-sy)<5)continue;
    if(Math.hypot(tx-din[0],ty-din[1])<5)continue;
    for(let a=0;a<sw;a++)for(let b=0;b<sh;b++){const X=tx+a,Y=ty+b;if(X>0&&Y>0&&X<w-1&&Y<h-1)grid[Y][X]=2}
  }
  organicEdges(grid,w,h,L.boss?[[0,0,0]]:[[sx,sy,4.5],[din[0],din[1],5]],!!L.boss);
  let reach=flood(grid,w,h,sx,sy);
  if(!reach[din[1]][din[0]]){const cv=(x,y)=>{for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){const X=x+a,Y=y+b;if(X>0&&Y>0&&X<w-1&&Y<h-1)grid[Y][X]=0}};
    let x=din[0],y=din[1];while(y!==sy){cv(Math.min(x,w-3),y);y+=y<sy?1:-1}while(x!==sx){cv(x,Math.min(y,h-3));x+=x<sx?1:-1}reach=flood(grid,w,h,sx,sy)}
  G.grid=grid;G.doorY=dy;G.doorOpen=false;G.hits=[];G.punch=0;G.dramaDone=0;G.pendDrama=null;
  G.free=[];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(reach[y][x]&&!grid[y][x]&&x>=4)G.free.push([x,y]);
  G.p={x:(sx+.5)*T,y:(sy+.5)*T,r:5,hp:G.hp,en:100,face:0,sw:0,swHit:true,swDir:0,combo:0,comboT:0,shield:false,shT:0,rl:0,rdx:1,rdy:0,rollCD:0,ecd:0,rcd:0,inv:0.6,flash:0,kx:0,ky:0,lock:null,moving:false,dead:false,spin:0,spinDir:1,spinHit:true,chg:0,jmp:0,jcd:0,jvx:0,jvy:0,jhit:true,faceOv:null};
  G.enemies=[];G.projs=[];G.parts=[];G.floats=[];G.rings=[];G.items=[];G.grass=[];G.tokens=[];G.corpses=[];G.shock=null;G.camBlend=0;G.camFrom=null;G.lastCam=null;G.endT=0;G.endFn=null;G.endX=null;
  G.cz={d:7.4,h:6.2,f:.95,ty:0};CYV=CY;
  G.time=0;G.slowT=0;G.streak=0;G.streakT=0;G.got=0;G.hitstop=0;G.shk=0;G.bars=0;G.endT=0;G.msg=null;
  G.metaDone=G.capital>=L.meta;G.introT=5;G.flashT=0;
  for(let n=0;n<L.tn;n++){
    for(let tries=0;tries<400;tries++){
      const f=G.free[Math.floor(Math.random()*G.free.length)],x=(f[0]+.5)*T,y=(f[1]+.5)*T;
      if(x<9*T)continue;
      if(G.tokens.some(t=>hyp(t.x-x,t.y-y)<110))continue;
      G.tokens.push({x,y,got:false,ph:Math.random()*6});break;
    }
  }
  G.tn=G.tokens.length;
  for(let k=0;k<L.grass;k++){
    const f=G.free[Math.floor(Math.random()*G.free.length)];
    G.grass.push({x:f[0]*T+rnd(3,13),y:f[1]*T+rnd(4,14),cut:false,ph:Math.random()*6});
  }
  if(L.boss==='imp'||L.boss==='perf')G.enemies.push(mkImp(L.bcfg));else if(L.boss)G.enemies.push(mkBoss(L.bcfg));else spawnGroup(L.start,true);
  const tw=w*T,th=h*T;
  G.c3={x:G.p.x,y:G.p.y,vx:0,vy:0};
  buildStatic();
  setupStory();
  setTrack(TRK[L.trk]);
  startIntro();
}
/* ===== DIFICULTADES (se elige antes de empezar la partida) ===== */
const DIFS={
  facil:{n:'FÁCIL',c:'#7dffb0',d:'Enemigos más débiles, lentos y menos numerosos. Recibes menos daño.',
    hp:.7,spd:.85,agg:.75,cnt:.7,boss:.7,shot:.85,orbs:0,respawn:0,cap:0,dmg:.5,oneHit:false,elite:false,hard:false},
  normal:{n:'NORMAL',c:'#9fb4ff',d:'La experiencia original del juego, tal como fue diseñada.',
    hp:1,spd:1,agg:1,cnt:1,boss:1,shot:1,orbs:0,respawn:0,cap:0,dmg:1,oneHit:false,elite:false,hard:false},
  dificil:{n:'DIFÍCIL',c:'#ffb060',d:'Enemigos más resistentes, rápidos y numerosos. Llegan refuerzos y duelen más. H recarga energía.',
    hp:1.8,spd:1.35,agg:2,cnt:1.5,boss:1.8,shot:1.3,orbs:3,respawn:9,cap:22,dmg:1.5,oneHit:false,elite:false,hard:false},
  imposible:{n:'IMPOSIBLE',c:'#ff4466',d:'Hordas élite y golpes que quitan media vida. Para ganar: parada perfecta, rodar a tiempo y H para recargar energía.',
    hp:2.6,spd:1.4,agg:2.8,cnt:2,boss:2.6,shot:1.35,orbs:3,respawn:6.5,cap:26,dmg:2.5,oneHit:false,elite:.5,hard:true,heal:.45,guard:2,rollInv:.24,jmpInv:.2,spdCap:.92}
};
const DIFK=['facil','normal','dificil','imposible'];
let DIF='normal',IM=DIFS.normal,IMPOSIBLE=false;
function canRech(){return IMPOSIBLE||DIF==='dificil'}
function setDif(k){if(!DIFS[k])k='normal';DIF=k;IM=DIFS[k];IMPOSIBLE=!!IM.hard}
function mk(type,x,y){
  const b={type,x,y,kx:0,ky:0,flash:0,t:Math.random()*5,st:'a',cd:rnd(0.6,1.6),t2:0,dead:false,hw:false,dirn:Math.random()<.5?1:-1,dx:0,dy:0};
  if(type==='ev')Object.assign(b,{r:5,hp:2,max:2,spd:55,val:100,kind:'evasion',name:'Evasor'});
  else if(type==='ta')Object.assign(b,{r:6,hp:3,max:3,spd:32,val:200,kind:'evasion',name:'Tarea Inútil'});
  else if(type==='dd')Object.assign(b,{r:6,hp:3,max:3,spd:30,val:250,kind:'duda',name:'Duda',vis:1});
  else Object.assign(b,{r:8,hp:6,max:6,spd:20,val:300,kind:'estres',name:'Estrés',burn:0});
  /* dificultad progresiva por capítulo + enemigos élite */
  const D=(G&&G.L&&G.L.diff)||0;b.hp=b.max=Math.round(b.hp*(1+.35*D));b.spd*=1+.12*D;b.agg=1+.25*D;
  if(D>0&&!(G.L&&G.L.boss)&&Math.random()<.11*D){b.elite=true;b.hp=b.max=Math.round(b.hp*1.8);b.val*=2;b.r+=1}
  b.hp=b.max=Math.max(1,Math.round(b.hp*IM.hp));b.spd*=IM.spd;b.agg*=IM.agg;
  if(IM.elite&&!b.elite&&Math.random()<(IM.elite===true?1:IM.elite)){b.elite=true;b.hp=b.max=Math.round(b.hp*1.8);b.val*=2;b.r+=1}
  if(IM.spdCap)b.spd=Math.min(b.spd,82*IM.spdCap*(type==='ev'?1:.8));
  return b;
}
function mkBoss(c){
  c=c||{};const hp=Math.round(64*IM.boss*(c.hp||1));
  return{type:'boss',x:(G.w-9)*T,y:G.h*T/2,r:22,hp,max:hp,agg:IM.agg,grow:1,sc:1,noHit:0,name:c.name||'EL FANTASMA DEL OBJETIVO PERDIDO',sub:c.sub,meter:c.meter,tk:c.tk,vpal:c.vpal,kind:c.kind||'miedo',val:5000,st:'a',mode:'a',cd:2.5,t:0,t2:0,sa:0,fcd:0,flash:0,kx:0,ky:0,dead:false,hw:false,dx:0,dy:0};
}
function mkImp(c){
  c=c||{};const hp=Math.round(38*IM.boss*(c.hp||1));
  const e={type:'imp',x:(G.w-8)*T,y:G.h*T/2,r:6,hp,max:hp,name:c.name||'EL IMPOSTOR',sub:c.sub,tk:c.tk,skinK:c.skin,kind:c.kind||'impostor',val:3000,st:'stalk',cd:2.2,t:0,t2:0,flash:0,kx:0,ky:0,dead:false,hw:false,dx:0,dy:0,
    face:PI,sw:0,swHit:true,swDir:PI,combo:1,cmb:0,shield:true,rl:0,rdx:-1,rdy:0,inv:0,moving:false,dirn:1,agg:1};
  e.an=newAn(e);return e;
}
function spawnGroup(def,far){
  const p=G.p;
  for(const t of ['ev','ta','es','dd'])for(let i=0,nn=Math.round((def[t]||0)*IM.cnt);i<nn;i++){
    let x,y,tries=0;
    do{const f=G.free[Math.floor(Math.random()*G.free.length)];x=(f[0]+.5)*T;y=(f[1]+.5)*T;tries++}while(hyp(x-p.x,y-p.y)<(far?150:110)&&tries<60);
    const ne=mk(t,x,y);if(!far)ne.spawnT=.9;G.enemies.push(ne);ring(x,y,18,'#b58cff');
  }
}
function solid(tx,ty){
  if(tx<0||ty<0||tx>=G.w||ty>=G.h)return true;
  if(G.grid[ty][tx])return true;
  if(!G.doorOpen&&G.door){const d=G.door;if(d.side==='r'?(tx===d.x&&ty>=d.y&&ty<=d.y+1):(ty===d.y&&tx>=d.x&&tx<=d.x+1))return true}
  return false;
}
function blocked(x,y,r){
  const x0=Math.floor((x-r)/T),x1=Math.floor((x+r-.01)/T),y0=Math.floor((y-r)/T),y1=Math.floor((y+r-.01)/T);
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)if(solid(i,j))return true;
  return false;
}
function mv(e,dx,dy){
  /* los hábitos no saben nadar: no entran a los lagos del valle (sí pueden salir) */
  const wb=!!(e.type&&G.L&&G.L.world&&G.ponds&&G.ponds.length)&&!inPond(e.x/T,e.y/T),ph=!!(G.L&&G.L.world)&&!physHit(e.x,e.y,e.r||5,e);
  if(dx){if(terStepOk(e.x,e.y,e.x+dx,e.y)&&!blocked(e.x+dx,e.y,e.r)&&!(wb&&inPond((e.x+dx)/T,e.y/T))&&!(ph&&physHit(e.x+dx,e.y,e.r||5,e)))e.x+=dx;else e.hw=true}
  if(dy){if(terStepOk(e.x,e.y,e.x,e.y+dy)&&!blocked(e.x,e.y+dy,e.r)&&!(wb&&inPond(e.x/T,(e.y+dy)/T))&&!(ph&&physHit(e.x,e.y+dy,e.r||5,e)))e.y+=dy;else e.hw=true}
}
function mvFree(e,dx,dy){
  e.x=clamp(e.x+dx,2*T,(G.w-2)*T);e.y=clamp(e.y+dy,2*T,(G.h-2)*T);
}
function nearest(r){
  const p=G.p;let b=null,bd=r;
  for(const e of G.enemies){if(e.dead)continue;const d=hyp(e.x-p.x,e.y-p.y)-e.r*0.5;if(d<bd){bd=d;b=e}}
  return b;
}
/* ---- efectos ---- */
function part(x,y,c,s){if(QL.det&&(G.parts.length>=(QL.det>=2?160:240)||Math.random()<(QL.det>=2?.5:.25)))return;
  if(G.p2&&G.parts.length>=280&&coopOn())return;   /* cooperativo local: dos jugadores, mismo presupuesto de partículas */   /* presupuesto de partículas con detalle reducido */
  G.parts.push({x,y,h:rnd(4,12),vx:rnd(-1,1)*s,vy:rnd(-1,1)*s,vz:rnd(30,100),l:rnd(.3,.7),m:.7,c,s:ri(1,2)})}
function ring(x,y,max,c){G.rings.push({x,y,r:2,max,c})}
function fl(x,y,s,c){G.floats.push({x,y,s,c,t:0})}
function msg(s,d){const same=G.msg&&G.msg.s===s&&G.msg.t>0;G.msg={s,t:d||2.8,d0:same?G.msg.d0+(d||2.8)-G.msg.t:d||2.8}}
function mult(){return 1+Math.min(6,Math.floor(G.streak/5))*0.5}
function addScore(n){const v=Math.round(n*mult());G.score+=v;return v}
function dropLoot(x,y,b){
  const r=Math.random();
  if(r<0.4*b)G.items.push({type:'c',v:Math.round(6*(G.lvl+1)),x,y,vx:rnd(-40,40),vy:rnd(-40,40),t:0});
  else if(r<(0.4+0.15*(IM.heal==null?1:IM.heal))*b&&G.p.hp<G.maxhp)G.items.push({type:'h',v:2,x,y,vx:rnd(-40,40),vy:rnd(-40,40),t:0});
}
function cutGrass(g){
  g.cut=true;addScore(5);
  for(let i=0;i<5;i++)part(g.x,g.y,'#6fcf4a',50);
  dropLoot(g.x,g.y,0.6);
}
/* ---- daño ---- */
function hurtEnemy(e,d,a,kb,pierce,stm){
  if(e.dead)return;if(blessK('valor')&&!CO.net)d*=1.2;   /* el invitado ya aplicó su bendición */
  if(e.pvp){coPvpHit(e,d,a,kb);return}if(e.mir&&CO.role==='guest'){coHitSend(e,d,a,kb,pierce,stm);return}
  if(CO.role==='host')d=tcCoord(e,d);
  if(e.type==='dd'&&e.st==='v')return;
  if(e.type==='imp'&&!pierce&&e.shield&&Math.abs(angD(a+PI,e.face))<1.25){
    sfx('block');e.flash=.05;for(let i=0;i<5;i++)part(e.x-Math.cos(a)*6,e.y-Math.sin(a)*6,'#c8d8ff',60);
    const p=G.p;p.kx-=Math.cos(a)*110;p.ky-=Math.sin(a)*110;fl(e.x,e.y-14,'¡BLOQUEO!','#c8d8ff');G.streak=0;return;
  }
  if(e.type==='ta'&&e.st==='s')d+=1;
  e.hp-=d;stunAdd(e,d*(stm||1)*(G.p&&G.p.axe?1.8:W().stn)*.9);if(e.type!=='boss'&&e.type!=='imp'&&kb>=260){const up=kb>=400?5.6:3.8;e.vz=Math.max(e.vz||0,up)}e.flash=0.12;e.ha=a;hitReact(e,d,a,kb);(G.hits||(G.hits=[])).push({x:e.x,y:e.y,t:0,rot:a+PI/2+rnd(-.5,.5),big:d>=2||kb>=200});G.punch=Math.min(.35,(G.punch||0)+(d>=2?.16:.08));
  for(let i=0;i<7;i++)part(e.x+Math.cos(a)*e.r*.4,e.y+Math.sin(a)*e.r*.4,i%2?'#fff2c0':'#ffffff',150);
  if((e.type==='boss'||e.type==='imp')&&!e.ph2&&e.hp>0&&e.hp<=e.max*.5&&G.L.bcfg&&G.L.bcfg.mid){e.ph2=true;if(!coGroupN())G.pendDrama=e}
  if(e.type==='boss'){e.noHit=0;e.kx+=Math.cos(a)*kb*0.12;e.ky+=Math.sin(a)*kb*0.12}
  else{e.kx+=Math.cos(a)*kb;e.ky+=Math.sin(a)*kb;if(e.st==='d'||e.st==='c'){e.st='a';e.cd=1}}
  if(!CO.net){const p=G.p;G.streak++;G.streakT=3;p.en=Math.min(100,p.en+2);furyAdd(4);if(G.streak>=30)ach('racha')}
  for(let i=0;i<6;i++)part(e.x,e.y,'#fff',60);
  fl(e.x,e.y-e.r-4,'-'+(d%1?d.toFixed(1):d),'#fff');
  sfxAt('hit',e.x,e.y);G.hitstop=0.05;G.shk=Math.max(G.shk,3);
  if(e.hp<=0)killEnemy(e);
}
function killEnemy(e){
  e.dead=true;coKilled(e);plusKill(e);avDrop(e);const v=addScore(e.val);fl(e.x,e.y-10,'+'+v,'#ffd84a');sfxAt('kill',e.x,e.y);if(G.L.world)questKill(e);
  const col=e.type==='ev'?'#38e8ff':e.type==='ta'?'#ffd84a':e.type==='es'?'#ff3b5c':e.type==='dd'?'#b9a8e8':'#b58cff';
  const boss=e.type==='boss'||e.type==='imp';
  G.corpses.push({x:e.x,y:e.y,t:0,c:col,r:Math.max(.35,e.r/T*1.5)});
  for(let i=0;i<(boss?80:18);i++)part(e.x,e.y,col,boss?160:90);
  ring(e.x,e.y,boss?110:24,col);
  if(boss){
    G.endT=3.4;G.p.vic=0;G.endFn=G.L.boss==='final'?'epi':'clear';G.endX=e.x;G.endY=e.y;G.hitstop=0.25;G.p.inv=99;G.projs=[];G.p.lock=null;
    for(const o of G.enemies)if(o!==e)o.dead=true;
    shockAt(e.x,e.y,1.6);sfx('nova');msg((G.L.bcfg&&G.L.bcfg.win)||'¡Venciste a tu mayor miedo!',3);
  }else{dropLoot(e.x,e.y,1);
    if(G.hadWave&&!G.enemies.some(o=>!o.dead&&o!==e)){G.hadWave=false;G.slow2=.85;G.endX=e.x;G.endY=e.y;banner('¡EMBOSCADA SUPERADA!','#7dffb0',2);setTimeout(()=>{if(G&&G.p)bubble(G.p,QUIPS[(Math.random()*QUIPS.length)|0],2,{col:'#bfe8ff',h:1.85})},500)}
    else if(Math.random()<.18)bubble(G.p,QUIPS[(Math.random()*QUIPS.length)|0],1.6,{col:'#bfe8ff',h:1.85})}
}
function hurtPlayer(n,sx,sy,kind,src){
  if(TC.fm&&n>0&&!G.pvp){TC.acc=(TC.acc||0)+n*.1;const cut=Math.floor(TC.acc);if(cut>0){TC.acc-=cut;n=Math.max(0,n-cut);if(!n){fl(G.p.x,G.p.y-24,'¡FORMACIÓN!','#ffe9a0');return false}}}
  const p=G.p;
  if(p.inv>0||p.dead||p.ult||SIGN.god||state!=='play')return false;
  const a=Math.atan2(sy-p.y,sx-p.x);
  if(p.shield&&Math.abs(angD(a,p.face))<1.35&&!(src&&src.unbl&&(src.st==='d'||src.st==='c'))){
    const perf=p.shT<.22;p.inv=perf?.35:.15;p.shFl=.25;p.shPerf=perf;
    for(let i=0;i<(perf?12:6);i++)part(p.x+Math.cos(a)*8,p.y+Math.sin(a)*8,perf?'#fff2a0':'#bfe8ff',perf?110:60);
    if(perf){sfx('parry');furyAdd(18);ach('parada');if(stat('parry')>=25)ach('muro');p.en=Math.min(100,p.en+8);p.counterT=1.3;G.hitstop=.12;G.punch=Math.min(.35,(G.punch||0)+.2);ring(p.x+Math.cos(a)*8,p.y+Math.sin(a)*8,30,'#fff2a0');fl(p.x,p.y-20,'¡PARADA PERFECTA!','#fff2a0');addScore(50);
      if(src&&src.type!=='boss'){src.kx=Math.cos(a)*260;src.ky=Math.sin(a)*260;src.stunT=1.1;if(src.type==='imp'){src.st='stun';src.t2=1.2;src.shield=false}}}
    else{sfx('block');p.en=Math.max(0,p.en-4*(IM.guard||1));p.kx-=Math.cos(a)*70;p.ky-=Math.sin(a)*70;if(src&&src.type!=='boss'){src.kx=Math.cos(a)*180;src.ky=Math.sin(a)*180}
      if(p.en<=0){p.gb=1;p.shield=false;fl(p.x,p.y-20,'¡GUARDIA ROTA!','#ff8aa0');sfx('hurt');G.shk=5}}
    return 'block';
  }
  const rb=p.rech;if(rb){p.rech=false;p.rechCD=1.2;p.rechHit=true;fl(p.x,p.y-24,'¡CONCENTRACIÓN ROTA!','#ff8aa0')}
  p.hp-=(IM.oneHit?999:Math.max(1,Math.round(n*IM.dmg*(rb?1.4:1)*avDmgK())));p.inv=1.1;p.flash=0.3;p.kx=-Math.cos(a)*130;p.ky=-Math.sin(a)*130;
  poiseHit(p,src);p.hurtAt=G.time;emoStop(p);EMW.open=false;G.streak=0;G.shk=6;G.hitstop=0.07;sfx('hurt');fl(p.x,p.y-14,'-'+(n/2)+' ♥','#ff5470');
  if(p.hp<=0&&!G.pvp&&petSave())return true;
  if(p.hp<=0){p.hp=0;die(kind)}
  return true;
}
function die(kind){
  if(coDie(kind))return;
  saveSV();G.p.dead=true;G.overKind=kind;state='over';A.track=null;sfx('over');G.overT=0;
}
/* ---- jugador ---- */
const JMPC=15,JMPCD=.9,RLT=.46;
function spinHit(){
  const p=G.p,dmg=2*(1+.25*upLv('filo'));
  for(const e of G.enemies){if(e.dead)continue;if(hyp(e.x-p.x,e.y-p.y)<32+e.r)hurtEnemy(e,dmg,Math.atan2(e.y-p.y,e.x-p.x),230)}
  for(const g of G.grass)if(!g.cut&&hyp(g.x-p.x,g.y-p.y)<36)cutGrass(g);
  for(const q of G.projs)if(q.from==='e'&&hyp(q.x-p.x,q.y-p.y)<34){q.dead=true;addScore(10)}
  ring(p.x,p.y,36,'#fff2a0');shockAt(p.x,p.y,.8);
}
function jumpLand(){
  const p=G.p,dmg=3*(1+.25*upLv('filo'));
  for(const e of G.enemies){if(e.dead)continue;if(hyp(e.x-p.x,e.y-p.y)<28+e.r)hurtEnemy(e,dmg,Math.atan2(e.y-p.y,e.x-p.x),200,true)}
  for(const g of G.grass)if(!g.cut&&hyp(g.x-p.x,g.y-p.y)<30)cutGrass(g);
  sfx('land');ring(p.x,p.y,32,'#ffe27a');ring(p.x,p.y,18,'#ffffff');shockAt(p.x,p.y,1);G.shk=Math.max(G.shk,7);G.hitstop=.06;
  for(let i=0;i<12;i++)part(p.x,p.y,'#cdbd9a',80);
}
function shieldBash(){
  const p=G.p,fx=p.x+Math.cos(p.face)*12,fy=p.y+Math.sin(p.face)*12;let hit=false;
  for(const e of G.enemies){if(e.dead)continue;const d=hyp(e.x-p.x,e.y-p.y),a=Math.atan2(e.y-p.y,e.x-p.x);
    if(d<24+e.r&&Math.abs(angD(a,p.face))<1.1){hit=true;if(e.type==='imp'){e.shield=false;e.st='stun';e.t2=1.1}hurtEnemy(e,1,a,e.type==='boss'?60:300,true);if(e.type!=='boss')e.stunT=.9}}
  for(const q of G.projs)if(q.from==='e'&&hyp(q.x-fx,q.y-fy)<20){q.from='p';q.vx=Math.cos(p.face)*240;q.vy=Math.sin(p.face)*240;q.dmg=2;q.l=1.5;q.refl=true;q.home=0}
  ring(fx,fy,22,'#bfe8ff');for(let i=0;i<8;i++)part(fx,fy,'#cdbd9a',70);G.shk=Math.max(G.shk,hit?6:3);if(hit){sfx('block');G.hitstop=.06}p.shFl=.2;p.shPerf=false;
}
function swordHit(){
  const p=G.p,w=W(),fist=!!p.axe,reach=(p.combo===3?28:25)*(fist?.72:w.reach),arc=fist?1.15:w.arc,dmg=(p.combo===3?2:1)*(1+.25*upLv('filo'))*(p.counterT>0?2:1)*(fist?.6:w.dmg);
  if(p.combo===3&&!fist&&wpnKey()==='martillo'){for(const e of G.enemies){if(e.dead)continue;const dd=hyp(e.x-p.x,e.y-p.y);if(dd<52+e.r&&dd>=reach+e.r)hurtEnemy(e,dmg*.6,Math.atan2(e.y-p.y,e.x-p.x),180,true)}ring(p.x,p.y,52,'#ff9a5a')}if(p.counterT>0&&G.enemies.some(e=>!e.dead&&hyp(e.x-p.x,e.y-p.y)<reach+e.r)){p.counterT=0;fl(p.x,p.y-24,'¡CONTRAATAQUE!','#ffd84a')}
  if(p.combo===3){const fx=p.x+Math.cos(p.swDir)*16,fy=p.y+Math.sin(p.swDir)*16;ring(fx,fy,26,'#fff2a0');ring(fx,fy,14,'#ffffff');for(let i=0;i<10;i++)part(fx,fy,'#cdbd9a',90);shockAt(fx,fy,.55);G.shk=Math.max(G.shk,5);sfx('land')}
  for(const e of G.enemies){
    if(e.dead)continue;const d=hyp(e.x-p.x,e.y-p.y);
    if(d<reach+e.r){const a=Math.atan2(e.y-p.y,e.x-p.x);if(Math.abs(angD(a,p.swDir))<arc||d<e.r+7)hurtEnemy(e,dmg,a,p.combo===3?230:140)}
  }
  for(const g of G.grass){
    if(g.cut)continue;const d=hyp(g.x-p.x,g.y-p.y);
    if(d<reach+4&&Math.abs(angD(Math.atan2(g.y-p.y,g.x-p.x),p.swDir))<1.6)cutGrass(g);
  }
  for(const q of G.projs){
    if(q.from!=='e')continue;
    if(hyp(q.x-p.x,q.y-p.y)<reach+4&&Math.abs(angD(Math.atan2(q.y-p.y,q.x-p.x),p.swDir))<arc){q.dead=true;addScore(10);for(let i=0;i<4;i++)part(q.x,q.y,q.c,40)}
  }
}
function updatePlayer(dt){
  const p=G.p;
  if(p.downT>0||(G.pvp&&p.dead)){coDownTick(dt);return}
  p.inv=Math.max(0,p.inv-dt);p.flash=Math.max(0,p.flash-dt);p.rollCD-=dt;p.ecd-=dt;p.rcd-=dt;
  p.sw=Math.max(0,p.sw-dt*(p.axe?1.15:W().spd));p.comboT-=dt;if(p.rl>0)p.rl-=dt;warpTick(p,dt);
  p.en=Math.min(100,p.en+(7+2.5*upLv('energia')+Math.min(G.streak,20)*0.35)*avEnK()*(TC.fm?1.3:1)*dt);
  if(p.ult){ultTick(dt);return}
  if(pr('KeyG')&&(p.fury||0)>=100&&p.rl<=0&&p.jmp<=0&&p.spin<=0)ultStart();
  if(p.ult)return;
  if(p.bufW&&!p.hv&&p.sw<=0){wpnSet(p.bufW);p.bufW=null}
  axeTick(dt);p.bufI=Math.max(0,(p.bufI||0)-dt);p.bufT=Math.max(0,(p.bufT||0)-dt);p.bufJ=Math.max(0,(p.bufJ||0)-dt);p.bufL=Math.max(0,(p.bufL||0)-dt);
  poiseTick(p,dt);if(stagTick(p,dt))return;
  emoTick(p,dt);if(emoWheel(p))return;   /* gestos: se cancelan con cualquier acción; con la rueda abierta no se mueve */
  if(W().thr&&p.bufT>0&&!(p.sw>0)&&!p.hv){p.bufT=0;p.axe?axeRecall():axeThrow()}
  else if(!W().thr&&p.bufT>0){p.bufT=0;fl(p.x,p.y-24,'Equipa el Hacha (tecla 2 o cruceta ↓) para lanzarla','#7fd8ff')}
  if(p.bufI>0&&!p.shield&&!p.hv&&!(p.sw>0)&&!(p.rl>0)&&!(p.jmp>0)){p.bufI=0;heavyStart()}
  if(p.hv){heavyTick(dt);return}
  if(dn('KeyZ')){if(!p.lock||p.lock.dead||hyp(p.lock.x-p.x,p.lock.y-p.y)>190)p.lock=nearest(190)}else p.lock=null;
  const kk=typeof kkOn==='function'&&kkOn();let mx=(dn('KeyD')||!kk&&dn('ArrowRight')?1:0)-(dn('KeyA')||!kk&&dn('ArrowLeft')?1:0),my=(dn('KeyS')||!kk&&dn('ArrowDown')?1:0)-(dn('KeyW')||!kk&&dn('ArrowUp')?1:0);
  /* stick analógico: 360° y la inclinación decide caminar, trotar o correr */
  p.amag=1;{const ax=typeof PAD1!=='undefined'&&PAD1.ax;if(ax&&state==='play'){const m=Math.hypot(ax[0],ax[1]);if(m>.12){mx=ax[0];my=ax[1];p.amag=Math.min(1,m)}}}
  if(typeof TCH!=='undefined'&&TCH.m>.12&&state==='play'){mx=TCH.ax;my=TCH.ay;p.amag=Math.min(1,TCH.m)}
  p.moving=!!(mx||my);if(p.moving){const l=hyp(mx,my);mx/=l;my/=l;const cc=Math.cos(CY),ss=Math.sin(CY),ax=mx*cc+my*ss,ay=-mx*ss+my*cc;mx=ax;my=ay}
  if(swimTick(p,mx,my,dt))return;
  p.gb=Math.max(0,(p.gb||0)-dt);p.shFl=Math.max(0,(p.shFl||0)-dt);p.counterT=Math.max(0,(p.counterT||0)-dt);p.bashCD=(p.bashCD||0)-dt;
  p.shield=dn('KeyK')&&p.rl<=0&&p.sw<=0.02&&p.spin<=0&&p.jmp<=0&&!(p.gb>0);
  p.shT=p.shield?p.shT+dt:0;
  /* RECARGA (H, solo IMPOSIBLE): quieto y concentrado recuperas energía muy rápido, pero quedas expuesto */
  p.rechCD=(p.rechCD||0)-dt;
  if(canRech()&&dn('KeyH')&&p.rl<=0&&p.sw<=0&&p.spin<=0&&p.jmp<=0&&!p.shield&&!(p.bash>0)&&!(p.rechCD>0)&&p.en<100){
    if(!p.rech){p.rech=true;p.rechT=0;sfx('charge');ring(p.x,p.y,26,'#7dffa0')}
    p.rechT+=dt;p.chg=0;p.en=Math.min(100,p.en+36*(p.moving?.75:1)*Math.min(1,p.rechT/.5)*dt);
    if(Math.random()<dt*30)part(p.x+rnd(-10,10),p.y+rnd(-7,7),Math.random()<.5?'#7dffa0':'#ffe27a',35);
    if(p.en>=100){p.rech=false;p.rechCD=.4;p.rechHit=false;sfx('get');fl(p.x,p.y-22,'¡ENERGÍA AL MÁXIMO!','#7dffa0');ring(p.x,p.y,36,'#7dffa0')}
  }else p.rech=false;
  /* golpe de escudo: J mientras se cubre */
  if(p.shield&&pr('KeyJ','Space')&&p.bashCD<=0&&p.en>=8){p.bufJ=0;p.en-=8;p.bash=.24;p.bashHit=false;p.bashCD=.6;sfx('dash');p.kx+=Math.cos(p.face)*150;p.ky+=Math.sin(p.face)*150}
  if(p.bash>0){p.bash-=dt;if(!p.bashHit&&p.bash<.14){p.bashHit=true;shieldBash()}}
  if((pr('KeyL','ShiftLeft','ShiftRight')||p.bufL>0)&&p.rollCD<=0&&p.rl<=0&&p.jmp<=0&&p.spin<=0){p.chg=0;p.bufL=0;
    /* la esquiva cancela el golpe que aún no ha impactado (y corta la recuperación del que ya impactó) */
    if(p.sw>0){p.swHit=true;p.sw=0}p.wpT=0;
    p.rl=RLT;p.rlT=RLT;p.rollCD=0.62;p.inv=Math.max(p.inv,IM.rollInv||0.36);
    let rdx,rdy,back;
    if(p.moving){rdx=mx;rdy=my;back=Math.abs(angD(Math.atan2(my,mx),p.face))>1.95}else{rdx=-Math.cos(p.face);rdy=-Math.sin(p.face);back=true}
    p.rdx=rdx;p.rdy=rdy;p.rback=back;if(!back&&!p.lock)p.face=Math.atan2(rdy,rdx);
    sfx('roll');for(let i=0;i<6;i++)part(p.x,p.y+4,'#cdbd9a',45);
  }
  if(p.lock)p.face=Math.atan2(p.lock.y-p.y,p.lock.x-p.x);
  else if(p.moving&&p.shield&&p.rl<=0)p.face+=angD(Math.atan2(my,mx),p.face)*Math.min(1,dt*16);
  else if(p.moving&&!p.shield&&p.sw<=0&&p.rl<=0)p.face=Math.atan2(my,mx);
  if((pr('KeyJ','Space')||p.bufJ>0)&&p.rl<=0&&!p.shield&&p.sw<=0.08&&p.spin<=0&&p.jmp<=0){p.bufJ=0;
    p.combo=p.comboT>0?(p.combo%3)+1:1;p.comboT=0.6;p.sw=0.26;p.swHit=false;
    const wp=warpStart(p);if(!wp&&!p.lock){const e=nearest(44);if(e){const a=Math.atan2(e.y-p.y,e.x-p.x);if(Math.abs(angD(a,p.face))<1.3)p.face=a}}swingVar(p);
    p.swDir=p.face;sfx('slash');const lg=wp?18:70;p.kx+=Math.cos(p.face)*lg;p.ky+=Math.sin(p.face)*lg;
  }
  if(p.sw>0&&!p.swHit&&p.sw<=0.17){p.swHit=true;swordHit()}
  /* carga y ataque giratorio: mantén J tras un corte y suelta */
  if(dn('KeyJ','Space')&&p.sw<=0&&p.rl<=0&&!p.shield&&p.spin<=0&&p.jmp<=0){const w0=p.chg<CHGT;p.chg+=dt;if(w0&&p.chg>=CHGT){sfx('charge');ring(p.x,p.y,22,'#fff2a0')}}
  else if(!dn('KeyJ','Space')&&p.chg>0){if(p.chg>=CHGT&&p.en>=12){p.en-=12;p.spin=SPINT;p.spinDir=1;p.spinHit=false;sfx('spin');G.shk=Math.max(G.shk,4)}p.chg=0}
  else if(p.rl>0||p.shield)p.chg=0;
  if(p.spin>0){p.spin-=dt;if(!p.spinHit&&p.spin<=SPINT*.6){p.spinHit=true;spinHit()}}
  /* salto de ataque (F): cae sobre el objetivo fijado y atraviesa defensas */
  p.jcd-=dt;
  if(pr('KeyF')&&p.jmp<=0&&p.jcd<=0&&p.rl<=0&&p.spin<=0&&p.en>=JMPC){
    p.en-=JMPC;p.jmp=JMPT;p.jcd=JMPCD;p.inv=Math.max(p.inv,IM.jmpInv||.32);p.chg=0;p.sw=0;
    const tg=p.lock&&!p.lock.dead?p.lock:nearest(110);let a=p.face,d=56;
    if(tg){a=Math.atan2(tg.y-p.y,tg.x-p.x);d=clamp(hyp(tg.x-p.x,tg.y-p.y)-tg.r-5,0,85);p.face=a}
    p.jvx=Math.cos(a)*d/JMPT;p.jvy=Math.sin(a)*d/JMPT;p.jhit=false;sfx('jump');
  }
  if(p.jmp>0){p.jmp-=dt;mv(p,p.jvx*dt,p.jvy*dt);if(p.jmp<=0){p.jmp=0;if(!p.jhit){p.jhit=true;jumpLand()}}}
  /* superpoderes */
  if(pr('KeyQ')&&p.en>=35&&G.slowT<=0){p.en-=35;G.slowT=4;sfx('slow');fl(p.x,p.y-18,'INTELIGENCIA','#7db8ff');ring(p.x,p.y,60,'#7db8ff')}
  if(pr('KeyE')&&p.en>=10&&p.ecd<=0){
    p.en-=10;p.ecd=0.28;sfx('idea');
    const a=p.lock?Math.atan2(p.lock.y-p.y,p.lock.x-p.x):p.face;
    G.projs.push({from:'p',x:p.x+Math.cos(a)*8,y:p.y+Math.sin(a)*8,vx:Math.cos(a)*230,vy:Math.sin(a)*230,r:4,dmg:2,l:1.3,c:'#ffe27a',kind:'idea',dead:false});
  }
  const rc=60-6*upLv('innov');
  if(pr('KeyR')&&p.en>=rc&&p.rcd<=0){
    p.en-=rc;p.rcd=1;sfx('nova');sfx('fahh');shockAt(p.x,p.y,1.2);fl(p.x,p.y-30,'¡FAHHH!','#ff7ac8');ring(p.x,p.y,85,'#ffe27a');ring(p.x,p.y,55,'#fff');G.shk=7;fl(p.x,p.y-18,'INNOVACIÓN','#ffe27a');
    for(const e of G.enemies)if(!e.dead&&hyp(e.x-p.x,e.y-p.y)<85+e.r)hurtEnemy(e,3,Math.atan2(e.y-p.y,e.x-p.x),260);
    for(const q of G.projs)if(q.from==='e'&&hyp(q.x-p.x,q.y-p.y)<95)q.dead=true;
  }
  /* movimiento */
  if(p.jmp>0){}
  else if(p.rl>0){const k=1-p.rl/(p.rlT||RLT),sp=k<.78?238:238*(1-(k-.78)/.22*.8);mv(p,p.rdx*sp*dt,p.rdy*sp*dt);if(Math.random()<dt*28)part(p.x-p.rdx*4,p.y-p.rdy*4+3,'#d8c8a8',30)}
  else{const am=p.amag==null?1:p.amag;let sp=82*(1+.05*upLv('vel'))*(am>.96?1:am<.5?.2+.4*am:.4+.6*(am-.5)/.46);const free=p.moving&&!p.shield&&!p.rech&&p.sw<=0&&p.chg<=0&&p.spin<=0&&am>.9;
    p.runT=free?(p.runT||0)+dt:Math.max(0,(p.runT||0)-dt*4);p.sprint=sm3(.7,1.6,p.runT)*(G.L.world?(WWD>400?.6:.3):.16);sp*=(1+p.sprint)*terSlopeK(p,mx,my);
    if(p.shield)sp*=0.42;if(p.rech)sp*=0.72;if(p.sw>0)sp*=0.55;if(p.chg>0)sp*=0.6;if(p.spin>0)sp*=0.4;
    const ak=1-Math.exp(-dt*(p.moving?14:18));p.vmx=(p.vmx||0)+(mx*sp-(p.vmx||0))*ak;p.vmy=(p.vmy||0)+(my*sp-(p.vmy||0))*ak;
    if(p.sprint>.12&&Math.random()<dt*14)part(p.x-mx*5,p.y-my*5+3,'#d8c8a8',28);mv(p,p.vmx*dt,p.vmy*dt)}
  mv(p,p.kx*dt,p.ky*dt);const k=Math.exp(-11*dt);p.kx*=k;p.ky*=k;
}
/* ---- enemigos ---- */
function shoot(from,x,y,a,spd,dmg,kind,c,r,l){
  if(from==='e')spd*=IM.shot;
  G.projs.push({from,x,y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,r,dmg,kind,c,l,dead:false});
}
function bossAI(e,edt,d,ux,uy){
  const ph=e.hp/e.max;
  e.noHit+=edt;e.cd-=edt*(e.agg||1);
  if(e.noHit>5.5){
    e.noHit=0;e.grow=Math.min(1.9,e.grow+0.22);e.hp=Math.min(e.max,e.hp+2);
    msg('¡El miedo crece cuando postergas! ¡ATACA!',2.6);sfx('grow');G.shk=6;ring(e.x,e.y,70,'#b58cff');
  }
  e.sc=clamp(0.75+ph*0.45+(e.grow-1)*0.5,0.7,2.0);e.r=17*e.sc;
  if(e.mode==='a'){
    const spd=(16+(1-ph)*22)*e.grow*IM.spd,f=d>90?1:-0.4;
    mvFree(e,(ux*f+Math.cos(e.t*0.9)*0.5)*spd*edt,(uy*f+Math.sin(e.t*1.3)*0.5)*spd*edt);
    if(e.cd<=0){
      const o=['ring','aim'];if(ph<0.75)o.push('spiral','summon');if(ph<0.4)o.push('dash','ring');if(ph<0.3)o.push('cross','doubt','cross');
      const a=o[Math.floor(Math.random()*o.length)];
      if(a==='ring'){const n=12+Math.floor((1-ph)*8),s=Math.random()*6;for(let i=0;i<n;i++)shoot('e',e.x,e.y,s+i*2*PI/n,62,1,'miedo','#b58cff',4,5);e.cd=2.6;sfxAt('bolt',e.x,e.y)}
      else if(a==='aim'){const b=Math.atan2(uy,ux);for(let k=-2;k<=2;k++)shoot('e',e.x,e.y,b+k*0.22,92,1,'miedo','#ff7ac8',4,4);e.cd=2.2;sfxAt('bolt',e.x,e.y)}
      else if(a==='spiral'){e.mode='s';e.t2=1.6;e.sa=0;e.fcd=0}
      else if(a==='summon'){let n=0;for(const o2 of G.enemies)if(o2.type==='ev'&&!o2.dead)n++;if(n<4){for(let i=0;i<2;i++){G.enemies.push(mk('ev',e.x+rnd(-30,30),e.y+rnd(-30,30)))}sfxAt('spawn',e.x,e.y);ring(e.x,e.y,40,'#b58cff')}e.cd=3.5}
      else if(a==='dash'){e.mode='t';e.t2=0.6;sfxAt('roar',e.x,e.y)}
      else if(a==='cross'){e.mode='x';e.t2=2.2;e.sa=Math.random()*6;e.fcd=0;sfxAt('roar',e.x,e.y);G.shk=5}
      else if(a==='doubt'){let n=0;for(const o2 of G.enemies)if(o2.type==='dd'&&!o2.dead)n++;if(n<2){G.enemies.push(mk('dd',e.x+rnd(-40,40),e.y+rnd(-40,40)));sfxAt('spawn',e.x,e.y);ring(e.x,e.y,50,'#b9a8e8')}e.cd=2.6}
    }
  }else if(e.mode==='t'){e.t2-=edt;if(e.t2<=0){e.mode='d';e.t2=0.6;e.dx=ux;e.dy=uy;sfx('dash')}}
  else if(e.mode==='d'){e.t2-=edt;mvFree(e,e.dx*210*edt,e.dy*210*edt);if(e.t2<=0){e.mode='a';e.cd=1.5}}
  else if(e.mode==='s'){
    e.t2-=edt;e.fcd-=edt;
    if(e.fcd<=0){e.fcd=0.1;e.sa+=0.5;shoot('e',e.x,e.y,e.sa,70,1,'miedo','#b58cff',4,5);shoot('e',e.x,e.y,e.sa+PI,70,1,'miedo','#b58cff',4,5)}
    if(e.t2<=0){e.mode='a';e.cd=2}
  }else if(e.mode==='x'){
    e.t2-=edt;e.fcd-=edt;
    if(e.fcd<=0){e.fcd=0.14;e.sa+=0.17;for(let k=0;k<4;k++)shoot('e',e.x,e.y,e.sa+k*PI/2,78,1,'miedo','#ff7ac8',4,5)}
    if(e.t2<=0){e.mode='a';e.cd=1.8}
  }
}
/* LA DUDA: se esfuma, reaparece cerca y lanza orbes que persiguen */
function dudaAI(e,edt,d,ux,uy){
  e.cd-=edt*(e.agg||1);e.t2-=edt;
  if(e.st==='a'){
    const rad=clamp((d-95)/60,-1,1);mv(e,(-uy*e.dirn*.7+ux*rad*.8)*e.spd*edt,(ux*e.dirn*.7+uy*rad*.8)*e.spd*edt);
    if(e.cd<=0){e.st='v';e.t2=.4;sfx('vanish');for(let i=0;i<8;i++)part(e.x,e.y,'#b9a8e8',60)}
  }else if(e.st==='v'){
    if(e.t2<=0){const p=G.p;for(let k=0;k<40;k++){const f=G.free[Math.floor(Math.random()*G.free.length)],x=(f[0]+.5)*T,y=(f[1]+.5)*T,q=hyp(x-p.x,y-p.y);if(q>60&&q<125){e.x=x;e.y=y;break}}
      e.st='r';e.t2=.35;ring(e.x,e.y,20,'#b9a8e8');sfxAt('spawn',e.x,e.y)}
  }else if(e.st==='r'){if(e.t2<=0){e.st='c';e.t2=.6}}
  else if(e.st==='c'){
    if(e.t2<=0){const n=IM.orbs||((G.L.diff||0)>.8?2:1),b=Math.atan2(uy,ux);for(let k=0;k<n;k++){shoot('e',e.x,e.y,b+(k-(n-1)/2)*.6,58,1,'duda','#c8b0ff',4,4.2);G.projs[G.projs.length-1].home=1.5}
      sfxAt('bolt',e.x,e.y);e.st='a';e.cd=rnd(2.2,3.4)}
  }
}
/* EL IMPOSTOR: te imita, bloquea de frente y castiga con combos */
function impAI(e,edt,d,ux,uy){
  const ph=e.hp/e.max,fast=(ph<.5?1.3:1)*IM.spd,pa=Math.atan2(uy,ux);
  e.cd-=edt*fast;e.t2-=edt;e.sw=Math.max(0,e.sw-edt);e.rl=Math.max(0,e.rl-edt);e.inv=0;e.moving=false;
  if(e.st==='stalk'){
    e.shield=true;e.face=pa;const rad=clamp((d-58)/40,-1,1),sp=48*fast;
    mv(e,(-uy*e.dirn*.8+ux*rad)*sp*edt,(ux*e.dirn*.8+uy*rad)*sp*edt);e.moving=true;if(e.hw)e.dirn*=-1;
    if(e.cd<=0){const r=Math.random();e.st=r<.55?'tc':r<.82?'ts':'td';e.t2=e.st==='ts'?.42:e.st==='td'?.35:.45;e.shield=false;sfx('dash')}
  }else if(e.st==='tc'){e.face=pa;if(e.t2<=0){e.st='combo';e.cmb=0;e.t2=0}}
  else if(e.st==='combo'){
    e.face=pa;e.shield=false;
    if(d>24&&e.sw<=0){mv(e,ux*125*fast*edt,uy*125*fast*edt);e.moving=true}
    if(e.sw<=0&&e.t2<=0&&d<36){if(e.cmb>=3){e.st='rec';e.t2=1.3/fast;return}e.cmb++;e.combo=e.cmb;e.sw=.26;e.swDir=pa;e.swHit=false;e.t2=.36/fast;sfx('slash')}
    if(e.sw>0&&!e.swHit&&e.sw<=.17){e.swHit=true;if(d<32&&Math.abs(angD(pa,e.swDir))<1.3)hurtPlayer(e.cmb===3?3:2,e.x,e.y,'impostor',e)}
    if(e.t2<-2.2){e.st='rec';e.t2=1}
  }else if(e.st==='ts'){e.face=pa;if(e.t2<=0){const n=ph<.5?3:1;for(let k=0;k<n;k++)shoot('e',e.x,e.y,pa+(k-(n-1)/2)*.28,135,2,'impostor','#b58cff',4.5,3);sfxAt('bolt',e.x,e.y);e.st='stalk';e.cd=rnd(1.2,2)}}
  else if(e.st==='td'){e.face=pa;if(e.t2<=0){e.st='dash';e.t2=.42;e.dx=ux;e.dy=uy;e.rl=.3;e.rdx=ux;e.rdy=uy;sfx('roll')}}
  else if(e.st==='dash'){mv(e,e.dx*215*edt,e.dy*215*edt);if(e.t2<=0){e.st='rec';e.t2=.7/fast}}
  else if(e.st==='rec'||e.st==='stun'){e.shield=false;if(e.t2<=0){e.st='stalk';e.cd=rnd(1.4,2.2)/fast}}
}
function updateEnemies(edt,dt){
  if(CO.role==='guest'){
    /* enemigos propios del invitado (pruebas de santuario): IA normal; el resto, como los ve el anfitrión */
    const all=G.enemies,loc=all.filter(e=>e.loc&&!e.dead);
    if(loc.length){G.enemies=loc;CO.role='loc';try{updateEnemies(edt,dt)}finally{CO.role='guest';const nw=G.enemies.filter(e=>!all.includes(e));for(const e of nw)e.loc=true;G.enemies=all.concat(nw)}}
    coMirror(edt,dt);return}
  const p=G.p;
  if(IM.respawn&&CO.role!=='loc'&&!(G.endT>0)&&!G.pvp){G.imT=(G.imT==null?IM.respawn:G.imT)-edt;if(G.imT<=0){G.imT=IM.respawn;if(G.enemies.length<IM.cap)spawnGroup(G.L.boss?{ev:2}:{ev:2,ta:1,es:1,dd:1},false)}}
  for(const e of G.enemies){
    if(e.dead||e.pvp)continue;
    const p=coopTgt(e);
    e.hw=false;e.flash=Math.max(0,e.flash-dt);e.t+=edt;
    if(e.spawnT>0){e.spawnT-=dt;if(Math.random()<dt*20)part(e.x+rnd(-6,6),e.y+rnd(-6,6),'#b58cff',30);continue}
    if(e.kd>0&&e.type!=='boss'){e.kd-=edt;mv(e,e.kx*edt,e.ky*edt);const k3=Math.exp(-6*edt);e.kx*=k3;e.ky*=k3;continue}   /* derribado: no actúa */
    if(e.stunT>0&&e.type!=='boss'){e.stunT-=edt;mv(e,e.kx*edt,e.ky*edt);const k2=Math.exp(-7*edt);e.kx*=k2;e.ky*=k2;if(e.st==='d'||e.st==='c'||e.st==='w'||e.st==='t')e.st='a';continue}
    /* aturdido tras una parada perfecta en cinemática (también los jefes) */
    if(e.daze>0){e.daze-=edt;mv(e,e.kx*edt,e.ky*edt);const k3=Math.exp(-6*edt);e.kx*=k3;e.ky*=k3;e.moving=false;e.sw=0;if(Math.random()<dt*10)part(e.x+rnd(-e.r,e.r)*.6,e.y-e.r*.6,'#ffe27a',30);continue}
    const dx=p.x-e.x,dy=p.y-e.y,d=hyp(dx,dy)||1,ux=dx/d,uy=dy/d;
    if(G.L.world&&d>150&&!e.aggro){e.wa=(e.wa||0)+rnd(-1,1)*edt*1.6;e.hw=false;mv(e,Math.cos(e.wa)*e.spd*.3*edt,Math.sin(e.wa)*e.spd*.3*edt);if(e.hw)e.wa+=PI*.7;continue}
    if(G.L.world&&d<120)e.aggro=true;
    if(e.type==='boss')bossAI(e,edt,d,ux,uy);
    else if(e.type==='dd')dudaAI(e,edt,d,ux,uy);
    else if(e.type==='imp')impAI(e,edt,d,ux,uy);
    else if(e.type==='ev'){
      e.cd-=edt*(e.agg||1);
      if(e.st==='a'){
        const rad=clamp((d-70)/70,-1,1);
        mv(e,(-uy*e.dirn*0.9+ux*rad*0.8)*e.spd*edt,(ux*e.dirn*0.9+uy*rad*0.8)*e.spd*edt);
        if(e.cd<=0&&d<130){if(attackers()<maxAtk()){e.st='t';e.t2=0.5;teleStart(e)}else e.cd=rnd(.4,.9)}
      }else if(e.st==='t'){e.t2-=edt;if(e.t2<=0){e.st='d';e.t2=0.5;e.dx=ux;e.dy=uy;sfx('dash')}}
      else if(e.st==='d'){e.t2-=edt;mv(e,e.dx*175*edt,e.dy*175*edt);if(e.t2<=0||e.hw){e.st='a';e.cd=rnd(1.4,2.6)}}
    }else if(e.type==='ta'){
      e.cd-=edt*(e.agg||1);
      if(e.st==='a'){const rad=clamp((d-58)/40,-1,1);mv(e,(ux*rad-uy*e.dirn*.55)*e.spd*edt,(uy*rad+ux*e.dirn*.55)*e.spd*edt);if(e.hw)e.dirn*=-1;if(e.cd<=0&&d<120){if(attackers()<maxAtk()){e.st='w';e.t2=0.75;e.dx=ux;e.dy=uy;teleStart(e)}else e.cd=rnd(.4,.9)}}
      else if(e.st==='w'){e.t2-=edt;if(e.t2>0.25){e.dx=ux;e.dy=uy}if(e.t2<=0){e.st='c';e.t2=0.9;sfx('dash')}}
      else if(e.st==='c'){
        mv(e,e.dx*190*edt,e.dy*190*edt);e.t2-=edt;
        if(e.hw){e.st='s';e.t2=1.3;G.shk=Math.max(G.shk,3);sfx('bump');for(let i=0;i<6;i++)part(e.x,e.y,'#ffd84a',50)}
        else if(e.t2<=0){e.st='a';e.cd=rnd(1.5,2.5)}
      }else if(e.st==='s'){e.t2-=edt;if(e.t2<=0){e.st='a';e.cd=rnd(1.5,2.5)}}
    }else if(e.type==='es'){
      e.cd-=edt*(e.agg||1);
      const v=clamp((d-105)/105,-1,1);
      mv(e,(ux*v-uy*e.dirn*0.5)*e.spd*edt,(uy*v+ux*e.dirn*0.5)*e.spd*edt);
      if(e.cd<=0&&d<230){const b=Math.atan2(uy,ux);for(let k=-1;k<=1;k++)shoot('e',e.x,e.y,b+k*0.3,82,1,'estres','#ff4466',3.5,3.2);e.cd=2.4;sfxAt('bolt',e.x,e.y)}
      if(d<50){
        p.en=Math.max(0,p.en-16*edt);
        if(p.en<=0){e.burn+=edt;if(e.burn>1.4){e.burn=0;hurtPlayer(1,e.x,e.y,'estres',e)}}
      }
    }
    if(e.type==='boss'){e.x=clamp(e.x+e.kx*edt,2*T,(G.w-2)*T);e.y=clamp(e.y+e.ky*edt,2*T,(G.h-2)*T)}
    else mv(e,e.kx*edt,e.ky*edt);
    const kk=Math.exp(-9*edt);e.kx*=kk;e.ky*=kk;
    if(!(e.type==='ta'&&e.st==='s')&&!(e.type==='dd'&&e.st==='v')&&!(e.type==='imp'&&e.st!=='dash')&&hyp(p.x-e.x,p.y-e.y)<p.r+e.r-1){
      const dm=e.type==='boss'?2:(e.type==='ta'&&e.st==='c'?2:1);
      p===G.p?hurtPlayer(dm,e.x,e.y,e.kind,e):p.net?0:hurtP2(dm,e.x,e.y,e);
    }
  }
  const L=G.enemies;
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){
    const a=L[i],b=L[j];if(a.dead||b.dead||a.pvp||b.pvp||a.type==='boss'||b.type==='boss')continue;
    const d=hyp(a.x-b.x,a.y-b.y),m=a.r+b.r;
    if(d<m&&d>0.01){const pu=(m-d)/2*0.5,ux=(a.x-b.x)/d,uy=(a.y-b.y)/d;mv(a,ux*pu,uy*pu);mv(b,-ux*pu,-uy*pu)}
  }
  G.enemies=G.enemies.filter(e=>!e.dead);
}
function updateProjs(edt,dt){
  const p=G.p;
  for(const q of G.projs){
    if(q.dead)continue;
    const t=q.from==='p'?dt:edt;
    if(q.home&&q.from==='e'){const a=Math.atan2(p.y-q.y,p.x-q.x),c=Math.atan2(q.vy,q.vx),na=c+clamp(angD(a,c),-q.home*t,q.home*t),sp=hyp(q.vx,q.vy);q.vx=Math.cos(na)*sp;q.vy=Math.sin(na)*sp}
    q.x+=q.vx*t;q.y+=q.vy*t;q.l-=t;
    if(q.l<=0||solid(Math.floor(q.x/T),Math.floor(q.y/T))){q.dead=true;for(let i=0;i<3;i++)part(q.x,q.y,q.c,30);continue}
    if(q.from==='e'){
      if(hyp(q.x-p.x,q.y-p.y)<p.r+q.r+1){
        const a=Math.atan2(q.y-p.y,q.x-p.x);
        if(p.shield&&Math.abs(angD(a,p.face))<1.4){
          p.shFl=.25;p.shPerf=p.shT<.3;
          if(p.shT<0.3){p.counterT=1.3;q.from='p';q.vx=-q.vx*1.4;q.vy=-q.vy*1.4;q.dmg=3;q.l=2;q.refl=true;q.home=0;sfx('parry');fl(p.x,p.y-16,'¡PARADA!','#ffe27a');addScore(25);ring(q.x,q.y,16,'#ffe27a')}
          else{q.dead=true;sfx('block');p.en=Math.max(0,p.en-2*(IM.guard||1));for(let i=0;i<4;i++)part(q.x,q.y,'#ffe27a',40)}
        }else if(hurtPlayer(q.dmg,q.x,q.y,q.kind))q.dead=true;
      }
    }else{
      for(const e of G.enemies){
        if(e.dead)continue;
        if(hyp(q.x-e.x,q.y-e.y)<e.r+q.r){if(e.type==='imp'&&q.refl&&!e.dead){e.st='stun';e.t2=1.4;e.shield=false}hurtEnemy(e,q.dmg*(q.refl&&e.type==='imp'?2:1),Math.atan2(q.vy,q.vx),90,!!q.refl);if(q.frz&&!e.dead&&e.type!=='boss'){e.stunT=Math.max(e.stunT||0,1.4);e.frz=1.4}q.dead=true;break}
      }
    }
  }
  G.projs=G.projs.filter(q=>!q.dead);
}
function checkMeta(){
  if(!G.metaDone&&G.capital>=G.L.meta){G.metaDone=true;addScore(1000);G.p.hp=Math.min(G.maxhp,G.p.hp+2);msg('¡Meta de capital alcanzada! +1000 puntos',3);sfx('heart')}
}
function updateItems(dt){
  const p=G.p;
  for(const it of G.items){
    it.t+=dt;it.x+=it.vx*dt;it.y+=it.vy*dt;const k=Math.exp(-6*dt);it.vx*=k;it.vy*=k;
    const d=hyp(p.x-it.x,p.y-it.y);
    if(d<44&&it.t>0.3){it.x+=(p.x-it.x)/d*120*dt;it.y+=(p.y-it.y)/d*120*dt}
    if(d<10&&it.t>0.2){
      it.dead=true;
      if(it.type==='c'){G.capital+=it.v;earn(it.v);addScore(10);sfx('coin');fl(it.x,it.y-6,'+$'+it.v,'#ffd84a');checkMeta()}
      else{p.hp=Math.min(G.maxhp,p.hp+it.v);sfx('heart');fl(it.x,it.y-6,'+♥','#ff5470')}
    }
    if(it.t>14)it.dead=true;
  }
  G.items=G.items.filter(i=>!i.dead);
}
function updateTokens(dt){
  if(coTokens())return;
  const p=G.p,L=G.L;
  for(const t of G.tokens){
    if(t.got||hyp(t.x-p.x,t.y-p.y)>=12)continue;
    t.got=true;G.got++;
    if(L.mult)G.capital=Math.round(G.capital*L.mult+300);else G.capital+=L.tv;
    const v=addScore(500);earn(60+30*G.lvl);fl(t.x,t.y-12,'+'+v,'#7dffb0');ring(t.x,t.y,40,'#ffe27a');
    checkMeta();
    const w=L.waves[G.got-1];
    getCine(()=>{const go=()=>{if(w){spawnGroup(w,false);G.hadWave=true;banner('¡EMBOSCADA DE HÁBITOS!','#ff8aa0');sfx('spawn');G.shk=Math.max(G.shk,5)}else msg(L.tok+' '+G.got+'/'+G.tn,2.2)};
      if(L.drama&&L.drama.mid&&!G.dramaDone&&G.got===Math.ceil(G.tn/2)){G.dramaDone=1;dramaMid(L,go)}
      else{go();if(L.mid&&G.got===Math.ceil(G.tn/2)){const p=G.p;G.ghost=futAt(p.x+26,p.y-22,0);G.ghost.line=L.mid}}});
    return;
  }
}
function updateFx(dt){
  for(const q of G.parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.h+=q.vz*dt;q.vz-=260*dt;if(q.h<0){q.h=0;q.vz*=-.35}q.l-=dt}
  if(G.parts.length>200)G.parts.splice(0,G.parts.length-200);
  G.parts=G.parts.filter(q=>q.l>0);
  for(const r of G.rings)r.r+=r.max*3*dt;
  G.rings=G.rings.filter(r=>r.r<r.max);
  for(const f of G.floats){f.t+=dt}
  G.floats=G.floats.filter(f=>f.t<0.9);
  G.shk=Math.max(0,G.shk-dt*30);G.punch=Math.max(0,(G.punch||0)-dt*1.4);if(G.hits){for(const q of G.hits)q.t+=dt;G.hits=G.hits.filter(q=>q.t<.3)}
  if(G.msg){G.msg.t-=dt;if(G.msg.t<=0)G.msg=null}
  G.bars+=((G.p.lock?16:0)-G.bars)*Math.min(1,dt*10);
  G.dispScore+=(G.score-G.dispScore)*Math.min(1,dt*8);
}
function camUpdate(dt){
  if(dn('KeyC'))CY-=1.9*dt;
  if(dn('KeyV'))CY+=1.9*dt;
  camFollow(dt);
}
/* seguimiento cinematográfico: muelle críticamente amortiguado + anticipación + encuadre en fijado */
function camFollow(dt){
  const p=G.p,lk=p.lock&&!p.lock.dead?p.lock:null,an=p.an||{vx:0,vy:0,spd:0},c=G.c3;
  let tx=p.x+(lk?(lk.x-p.x)*.3:an.vx*.16),ty=p.y+(lk?(lk.y-p.y)*.3:an.vy*.16);
  if((G.endT>0||G.slow2>0)&&G.endX!=null){tx=G.endX;ty=G.endY}
  if(p.ult){tx=p.ult.cx;ty=p.ult.cy}
  coopCamS(dt);if(coopCam()>=0&&G.p2&&coopOn()&&!G.p2.dead&&!(G.endT>0)){tx=(tx+G.p2.x)/2;ty=(ty+G.p2.y)/2}
  const w=6.5;c.vx=c.vx||0;c.vy=c.vy||0;
  c.vx+=((tx-c.x)*w*w-2*w*c.vx)*dt;c.vy+=((ty-c.y)*w*w-2*w*c.vy)*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;
  const z=G.cz,dead=state==='over',end=G.endT>0;
  const cm=SV.opt.camMode!=='clasica',sl=G.slow2>0;
  let td=dead?4.6:lk?(cm?5.1:6.6):end?5.2:(cm?5.7:7.4)+Math.min(1,an.spd)*.35,th=dead?3.2:lk?(cm?2.9:5.3):end?3.4:(cm?3.25:6.2);if(sl){td*=.72;th*=.75}
  if(cm&&!dead){const sx=Math.sin(CYV),sz=Math.cos(CYV),cx=c.x/T,cz=c.y/T,lim=(p0,d,lo,hi)=>d>.001?(hi-p0)/d:d<-.001?(lo-p0)/d:1e9,tm=Math.min(lim(cx,sx,.45,G.w-.45),lim(cz,sz,.45,G.h-.45));if(tm<td){const nd=Math.max(3.7,tm);th+=(td-nd)*.35;td=nd}}
  const tf=lk?.86:(cm?.9:.95),k=Math.min(1,dt*(sl?5:3));
  z.d+=(td-z.d)*k;z.h+=(th-z.h)*k;z.f+=(tf-z.f)*k;z.ty+=((end||sl?.7:(cm?.5:0))-z.ty)*k;
  if(end)CY+=dt*.35;
  CYV+=angD(CY,CYV)*Math.min(1,dt*12);
  if(G.camBlend>0)G.camBlend=Math.max(0,G.camBlend-dt*1.6);
}
function play(dt){
  combatKTick(dt);
  if(G.p){const p=G.p;for(let i=0;i<4;i++)if(pr('Digit'+(i+1)))p.bufW=WPK[i];if(pr('KeyI'))p.bufI=.25;if(pr('KeyT'))p.bufT=.25;
    /* golpe y esquiva pulsados durante otro golpe o una pausa de impacto no se pierden: quedan en espera un instante */
    if(pr('KeyJ','Space')&&!p.shield)p.bufJ=.2;if(pr('KeyL','ShiftLeft','ShiftRight'))p.bufL=.15}
  if(G.hitstop>0){G.hitstop-=dt;updateFx(dt);return}
  animTick(dt);
  G.time+=dt;
  const slow=G.slowT>0;G.slowT=Math.max(0,G.slowT-dt);
  const edt=dt*(G.p.ult?.04:slow?0.35:1);
  if(G.endT>0){G.endT-=dt;if(G.p.an)G.p.an.pose=G.endT<2.5?'victory':null;if(G.endT<=0){if(G.p.an)G.p.an.pose=null;if(G.endFn==='clear')levelClear();else epilogueCine();return}}
  updatePlayer(dt);
  if(state!=='play')return;
  avTick(dt);if(state!=='play')return;
  p2Tick(dt);
  if(G.waitQ&&G.waitQ.length&&!playerBusy()){const f=G.waitQ.shift();f();if(state!=='play')return}
  skinFx();
  updateEnemies(edt,dt);
  if(state!=='play')return;
  updateProjs(edt,dt);
  updateItems(dt);petTick(dt);updateTokens(dt);updateFx(dt);
  if(state!=='play')return;
  if(G.streak>0){G.streakT-=dt;if(G.streakT<=0)G.streak=0}
  if(G.pendDrama&&state==='play'&&!(G.endT>0)&&!playerBusy()){const e=G.pendDrama;G.pendDrama=null;if(!e.dead){bossDrama(e);return}}
  if(G.L.world){worldTick(dt);if(state==='play')camUpdate(dt);return}
  if(!G.L.boss){
    if(!G.doorOpen&&CO.role!=='guest'&&G.got>=G.tn&&G.enemies.length===0&&!(G.waitQ&&G.waitQ.length)){G.doorOpen=true;sfx('door');doorCine();return}
    if(G.doorOpen&&doorOut(G.p))levelClear();
  }
  camUpdate(dt);
}
function levelClear(){
  G.clearT=0;state='clear';A.track=null;sfx('clear');earn(150+60*G.lvl);saveSV();
  G.clearBonus=Math.max(0,Math.round((G.L.par-G.time)*8));G.score+=G.clearBonus;G.hp=G.p.hp;
  ptClear();
}
function nextLevel(){
  const ci=G.lvl,first=!G.done[ci];
  if(first&&G.L.heart){G.hc=(G.hc||0)+1;G.maxhp+=2;G.hp=G.maxhp}else G.hp=Math.min(G.maxhp,G.hp+4);
  G.done[ci]=true;const before=G.prog||0;G.prog=ci<=before?Math.max(before,ci+1):before;plusChapter();
  enterWorld({at:ci,reveal:G.prog>before&&G.prog<LV.length?G.prog:null});saveGame();
}
/* las cinemáticas esperan a que el personaje vuelva a su postura neutral */
function playerBusy(){const p=G&&G.p;if(!p)return false;return !!p.ult||p.rl>0||p.sw>0||p.spin>0||p.jmp>0||p.bash>0||G.hitstop>0||(p.an&&(p.an.air>.02||p.an.rolling))}
function whenIdle(fn){if(state==='play'&&playerBusy()){(G.waitQ||(G.waitQ=[])).push(fn);return true}return false}
function doorInfo(){const d=G.door||{side:'r',x:G.w-1,y:G.doorY};if(d.side==='r')return{x:G.w-.5,z:d.y+1,nx:1,nz:0,tx:0,tz:1};if(d.side==='t')return{x:d.x+1,z:.5,nx:0,nz:-1,tx:1,tz:0};return{x:d.x+1,z:G.h-.5,nx:0,nz:1,tx:1,tz:0}}
function doorOut(p){const d=G.door||{side:'r'};if(d.side==='r')return p.x>(G.w-1)*T+5;if(d.side==='t')return p.y<T-5;return p.y>(G.h-1)*T+5}
function retry(){G.score=G.lvScore;G.capital=G.lvCap;G.hp=G.maxhp;if(G.L.world)enterWorld({respawn:true});else startLevel(G.lvl)}
function toTitle(){if(PT.stage!=='off'){ptReset();OL.wantAct=true}state='title';UI.panel=null;UI.sel=0;UI.introDone=true;setTrack(TRK.title)}
function endGame(){
  state='victory';G.vt=0;A.track=null;sfx('win');G.hp=G.p.hp;earn(1500);if(ptOn())ptSave();else SV.slot=null;saveSV();
  G.score+=Math.round(G.p.hp*100);
  if(G.score>best){best=G.score;try{localStorage.setItem('senda_best',String(best))}catch(e){}}
}
function update(dt){
  UI.msgT=Math.max(0,UI.msgT-dt);try{padPoll(dt)}catch(e){}try{olPump(dt)}catch(e){if(!OL.e1){OL.e1=1;console.warn('online',e)}}
  try{tchTick(dt);icWorldTick(dt)}catch(e){if(!IC.e1){IC.e1=1;console.warn('icine',e)}}
  switch(state){
    case 'title':uiUpdate();break;
    case 'cine':cineUpdate(dt);break;
    case 'photo':photoUpdate(dt);break;
    case 'fade':animTick(dt);updateFx(dt);break;
    case 'play':if(ptFrozen()){animTick(dt);updateFx(dt);if(pr('KeyP','Escape')){state='pause';UI.panel=null}break}if(pr('KeyO')&&photoStart())break;if(pr('KeyP','Escape')){const c=press.KeyP?'KeyP':'Escape',fromPad=typeof PADK!=='undefined'&&PADK[c];G.autoP=false;PAUSEWHY=fromPad?'botón '+(PAD1.pauseBtn||'Menú')+' del mando':(c==='KeyP'?'tecla P':'tecla Escape')+(KLAST.code===c&&performance.now()-KLAST.t<600?' (llegó como tecla «'+(KLAST.key||c)+'»)':'');state='pause';UI.panel=null;UI.sel=0;break}if(G.slow2>0){G.slow2-=dt;if(G.slow2<=0)G.endX=null;play(dt*.28)}else play(dt);break;
    case 'pause':uiUpdate();break;
    case 'map':if(map3dOk()){map3dTick(dt);break}if(pr('Tab','Escape','KeyN','Enter','KeyP'))state='play';break;
    case 'clear':animTick(dt);updateFx(dt);if(UI.panel)uiUpdate();else if(pr('Enter'))ptContinue();else if(pr('KeyB'))uiOpen('shop');break;
    case 'over':G.overT+=dt;animTick(dt);camFollow(dt);updateFx(dt);if(UI.panel)uiUpdate();else if(pr('Enter'))retry();else if(pr('KeyT'))toTitle();else if(pr('KeyB'))uiOpen('shop');break;
    case 'victory':G.vt+=dt;updateFx(dt);if(G.vt>2&&pr('Enter'))toTitle();break;
  }
}

/* ============================ DIBUJO 2D (HUD moderno) ============================ */
const FNT='"Segoe UI","Trebuchet MS",Verdana,Arial,sans-serif',FSER='Georgia,"Palatino Linotype","Book Antiqua","Times New Roman",serif';
function txt(s,x,y,sz,c,al,sh,ff){txtFast(s,x,y,sz,c,al,sh,ff)}
function wrap(s,w,sz,ff){
  ctx.font='bold '+sz+'px '+(ff||FNT);
  const ws=s.split(' '),out=[];let l='';
  for(const wd of ws){const t=l?l+' '+wd:wd;if(ctx.measureText(t).width>w&&l){out.push(l);l=wd}else l=t}
  out.push(l);return out;
}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
/* tema «cristal neón»: esquinas cortadas, borde degradado cian→ámbar y una luz que recorre el contorno */
function chPath(x,y,w,h,c){c=Math.min(c,w/2,h/2);ctx.beginPath();ctx.moveTo(x+c,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w,y+h-c);ctx.lineTo(x+w-c,y+h);ctx.lineTo(x,y+h);ctx.lineTo(x,y+c);ctx.closePath()}
function panel(x,y,w,h,c){
  const now=performance.now()/1000,g=ctx.createLinearGradient(x,y,x+w*.4,y+h);g.addColorStop(0,c||'rgba(16,24,48,.94)');g.addColorStop(1,c||'rgba(6,8,22,.96)');
  chPath(x,y,w,h,22);ctx.fillStyle=g;ctx.fill();
  ctx.save();chPath(x,y,w,h,22);ctx.clip();ctx.globalAlpha=.06;ctx.strokeStyle='#5ad8ff';ctx.lineWidth=1;for(let gy=y+((now*12)%24);gy<y+h;gy+=24){ctx.beginPath();ctx.moveTo(x,gy);ctx.lineTo(x+w,gy);ctx.stroke()}
  ctx.globalAlpha=1;const hg=ctx.createLinearGradient(x,0,x+w,0);hg.addColorStop(0,'rgba(90,216,255,0)');hg.addColorStop(.5,'rgba(90,216,255,.22)');hg.addColorStop(1,'rgba(90,216,255,0)');ctx.fillStyle=hg;ctx.fillRect(x,y,w,3);ctx.restore();
  const bg=ctx.createLinearGradient(x,y,x+w,y+h);bg.addColorStop(0,'rgba(90,216,255,.95)');bg.addColorStop(.55,'rgba(140,120,255,.6)');bg.addColorStop(1,'rgba(255,179,71,.95)');
  chPath(x,y,w,h,22);ctx.strokeStyle=bg;ctx.lineWidth=1.8;ctx.stroke();
  const P=2*(w+h),run=(now*.35%1)*P;ctx.save();chPath(x,y,w,h,22);ctx.setLineDash([90,P-90]);ctx.lineDashOffset=-run;ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=2.4;ctx.shadowColor='#5ad8ff';ctx.shadowBlur=10;ctx.stroke();ctx.restore();
  ctx.strokeStyle='rgba(255,179,71,.95)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+w-34,y+h);ctx.lineTo(x+w-22,y+h);ctx.lineTo(x+w,y+h-22);ctx.lineTo(x+w,y+h-34);ctx.stroke();
  ctx.strokeStyle='rgba(90,216,255,.95)';ctx.beginPath();ctx.moveTo(x,y+34);ctx.lineTo(x,y+22);ctx.lineTo(x+22,y);ctx.lineTo(x+34,y);ctx.stroke();
}
function heartPath(x,y){ctx.beginPath();ctx.moveTo(x+10.5,y+18);ctx.bezierCurveTo(x-3,y+9,x,y-1,x+5.5,y+.5);ctx.bezierCurveTo(x+8.5,y+1.3,x+10,y+3,x+10.5,y+4.8);ctx.bezierCurveTo(x+11,y+3,x+12.5,y+1.3,x+15.5,y+.5);ctx.bezierCurveTo(x+21,y-1,x+24,y+9,x+10.5,y+18);ctx.closePath()}
function heart(x,y,f){
  heartPath(x,y);ctx.fillStyle='rgba(38,8,18,.88)';ctx.fill();
  if(f>=.5){ctx.save();heartPath(x,y);ctx.clip();const g=ctx.createLinearGradient(0,y,0,y+18);g.addColorStop(0,'#ff9aaa');g.addColorStop(.45,'#ff3b5c');g.addColorStop(1,'#a50f2e');ctx.fillStyle=g;ctx.fillRect(x-3,y-2,f>=1?28:13.5,22);
    ctx.fillStyle='rgba(255,255,255,.5)';ctx.beginPath();ctx.ellipse(x+6,y+5,3.2,2,-.6,0,PI*2);ctx.fill();ctx.restore()}
  heartPath(x,y);ctx.lineWidth=1.6;ctx.strokeStyle='rgba(255,226,230,.75)';ctx.stroke();
}
const NOO={};
function newAn(p){return{px:p.x,py:p.y,vx:0,vy:0,spd:0,ph:0,vf:p.face||0,lean:0,bank:0,sh:0,hit:0,bl:2+Math.random()*3,sx:-.32,sy:-.12,sz:0,svx:0,svy:0,svz:0,land:0,rolling:false,rt:0,rs:1,dt:0,air:0,pose:null,look:0}}
function heroAnim(p,dt){
  if(G&&p===G.p){idleTick(p,dt);vicTick(p,dt)}
  const a=p.an||(p.an=newAn(p)),idt=1/Math.max(dt,1e-4);
  const dx=p.x-a.px,dy=p.y-a.py;a.px=p.x;a.py=p.y;
  const k=Math.min(1,dt*10);a.vx+=(dx*idt-a.vx)*k;a.vy+=(dy*idt-a.vy)*k;
  const v=Math.hypot(a.vx,a.vy),tgt=p.rl>0||p.jmp>0?0:clamp(v/82,0,1.6);
  a.spd+=(tgt-a.spd)*Math.min(1,dt*12);
  if(!(p.rl>0)&&!(p.jmp>0)){a.ph+=Math.hypot(dx,dy)/T*9.8;if(G&&(p===G.p||p===G.p2)&&state==='play'){a.stp=(a.stp||0)+Math.hypot(dx,dy);const sl=a.spd>.85?17:13;if(a.stp>sl&&!a.lcOn){a.stp=0;sfx('step');if(a.spd>.85)for(let i=0;i<2;i++)part(p.x+rnd(-3,3),p.y+3,'#cdbd9a',22)}}}
  const tf=p.faceOv!=null?p.faceOv:(p.face||0),rate=p.lock?22:13;a.vf+=angD(tf,a.vf)*Math.min(1,dt*rate);
  const turn=angD(tf,a.vf);a.bank+=(clamp(turn*.6,-.3,.3)*Math.min(1,a.spd)-a.bank)*Math.min(1,dt*8);
  a.lean+=((Math.min(1,a.spd)*.13+Math.max(0,a.spd-1)*.22+(p.sw>0?.12:0))-a.lean)*Math.min(1,dt*8);
  a.sh+=((p.shield?1:0)-a.sh)*Math.min(1,dt*16);
  a.hit=Math.max(0,a.hit-dt);if(p.flash>.27)a.hit=.32;
  a.bl-=dt;if(a.bl<0)a.bl=2.2+Math.random()*3.2;
  a.look+=((p.lock?0:Math.sin(tt*.55)*.25*(1-Math.min(1,a.spd)))-a.look)*Math.min(1,dt*3);
  /* bufanda: muelle amortiguado en espacio local */
  const c=Math.cos(a.vf),s=Math.sin(a.vf),fw=(a.vx*c+a.vy*s)/82,sd=(-a.vx*s+a.vy*c)/82;
  const tx=-.3-fw*.22,ty=-.16+Math.min(.12,Math.abs(fw)*.1),tz=-sd*.2+Math.sin(tt*3.1)*.03;
  a.svx+=((tx-a.sx)*60-a.svx*9)*dt;a.svy+=((ty-a.sy)*60-a.svy*9)*dt;a.svz+=((tz-a.sz)*60-a.svz*9)*dt;
  a.sx+=a.svx*dt;a.sy+=a.svy*dt;a.sz+=a.svz*dt;
  a.land=Math.max(0,a.land-dt);
  if(p.rl>0&&!a.rolling){a.rolling=true;const rel=angD(Math.atan2(p.rdy,p.rdx),p.face||0);a.rt=!p.lock?0:(Math.abs(rel)>2.2?1:(Math.abs(rel)>.7?2:0));a.rs=rel<0?-1:1}
  if(!(p.rl>0)&&a.rolling){a.rolling=false;a.land=.14}
  if(p.jmp>0){const kk=1-p.jmp/JMPT;a.air=Math.sin(Math.min(1,kk/.85)*PI)*.62;a.jl=true}else{if(a.jl){a.jl=false;a.land=.2}a.air=Math.max(0,a.air-dt*4)}
  if(p.dead)a.dt=Math.min(1,a.dt+dt*2.4);else a.dt=0;
  return a;
}
function enemyAnim(e,dt,px,py){
  const ang=Math.atan2(py-e.y,px-e.x);let t=ang;
  if(e.type==='ev'&&e.st==='d')t=Math.atan2(e.dy,e.dx);
  if(e.type==='ta'&&(e.st==='w'||e.st==='c'))t=Math.atan2(e.dy,e.dx);
  if(e.vf==null)e.vf=t;e.vf+=angD(t,e.vf)*Math.min(1,dt*9);
  e.sq=(e.sq||0)*Math.exp(-dt*10);if(e.flash>.1)e.sq=1;
  e.vis=e.vis==null?1:e.vis;
  if(e.type==='dd'){const tv=e.st==='v'?0:1;e.vis+=(tv-e.vis)*Math.min(1,dt*9)}
}
let DOORK=0;
function animTick(dt){
  if(!G||!G.p)return;
  const p=G.p;heroAnim(p,dt);eliteTick();
  for(const e of G.enemies){if(e.pvp)continue;enemyAnim(e,dt,p.x,p.y);if(e.type==='imp')heroAnim(e,dt)}
  if(G.corpses){for(const c of G.corpses)c.t+=dt;G.corpses=G.corpses.filter(c=>c.t<.7)}
  DOORK=G.doorOpen?Math.min(1,DOORK+dt*1.4):0;
  if(G.shock){G.shock.t+=dt;if(G.shock.t>.55)G.shock=null}
  storyTick(dt);
  if(SV.opt.fx&&G.torches&&ENV&&(ENV.torch==='brazier'||ENV.torch==='candle')){for(const t of G.torches)if(Math.random()<dt*2.2)G.parts.length<190&&G.parts.push({x:t.x*T+rnd(-2,2),y:t.z*T+rnd(-2,2),h:15,vx:rnd(-6,6),vy:rnd(-6,6),vz:rnd(30,55),l:rnd(.5,1),m:1,c:ENV.flame,s:1,emb:1})}
}
function shockAt(x,y,k){if(G)G.shock={x,y,t:0,k:k||1}}
/* ============================ PERSONAJE PRINCIPAL ============================ */
const JMPT=.46,SPINT=.36,CHGT=.55;
const IMPSK={tun:'#1c1630',acc:'#8a5aff',hair:'#0a0812',skin:'#a898c8',pants:'#120c20',em:.14,eye:'#c070ff',boot:'#140c22',glove:'#1a1028'};
const PERFSK={tun:'#e8ecf4',arm:'#eef2fa',cloth:'#9aa4c0',acc:'#7ad8ff',metal:'#dfe6f2',visor:'#bfefff',glow:'#9fe8ff',em:.35,dark:'#3a4258'};
const FUTSK={arm:'#d8cdb4',cloth:'#8a7650',metal:'#b89a58',glow:'#ffe9a0',gloss:.12,cape:'#d8ccb0',ctrim:'#ffd84a',visor:'#3a2a10',tun:'#e8e0cc',acc:'#ffd84a',hair:'#d0d0dc',skin:'#f0c8a0',pants:'#8a7a6a',em:.06,hat:'halo',long:true,eye:'#c08a30',boot:'#8a6a4a'};
/* =====================================================================
   MOTOR DE RENDER "ESTILO UE5" — Three.js (WebGL2)
   HDRI + PBR · sombras suaves · GTAO · bloom HDR · ACES · grading
   Personajes con esqueleto y animación capturada · hierba instanciada
   ===================================================================== */
var R3W,R3H;
let GLOK=false,CY=0,CYV=0,CAME=[0,0,0];
const QL={det:0,lvl:'alta',rs:1,max:1,warm:0,ft:16.7,slow:0,fast:0,post:true,ao:true,sh:2048,grass:1};
const RT={ok:true};if(APL){QL.lvl='media';QL.rs=APL.rs}else if(/Mobi|Android|iPad/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent))||(navigator.hardwareConcurrency||8)<=4){QL.lvl='media';QL.rs=.85}
/* iPad/iPhone: las capas de barniz, terciopelo e iridiscencia (dos reflejos extra por píxel) se apagan */
if(APL){const PM=THREE.MeshPhysicalMaterial;THREE.MeshPhysicalMaterial=class extends PM{constructor(p){super(p);this.clearcoat=0;this.sheen=0;this.iridescence=0;this.transmission=0}}}
const R3={ready:false,prog:0,tex:{},hdr:{},env:{},gltf:{},cur:null,lvGroup:null,t:0,lights:[],vis:new Map(),pool:{}};
const V3=THREE.Vector3,TQ=new THREE.Quaternion(),TV=new V3(),TV2=new V3(),TV3=new V3();
let RN=null,SCENE=null,TSCENE=null,CAM=null,COMP=null,PASSES={},SUN=null,HEMI=null,PMREM=null;
try{
  RN=new THREE.WebGLRenderer({canvas:gcv,antialias:false,powerPreference:'high-performance',stencil:false});
  RN.outputColorSpace=THREE.SRGBColorSpace;RN.toneMapping=THREE.ACESFilmicToneMapping;RN.toneMappingExposure=1;
  RN.shadowMap.enabled=true;RN.shadowMap.type=THREE.PCFShadowMap;RN.setPixelRatio(1);
  GLOK=true;
  /* iOS puede quitarle la GPU a la pestaña al volver de otra app: se recarga sola al recuperarla */
  gcv.addEventListener('webglcontextlost',e=>{e.preventDefault();RT.lost=true},false);
  gcv.addEventListener('webglcontextrestored',()=>{try{saveSV()}catch(_){}location.reload()},false);
}catch(e){console.error(e);GLOK=false}
/* ---------------- utilidades de color/ruido (compartidas con la lógica) ---------------- */
const CC={};
function C(c){if(typeof c!=='string')return c;let r=CC[c];if(r)return r;let h=c.slice(1);if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];r=CC[c]=[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255];return r}
const lin=c=>{c=C(c);return[Math.pow(c[0],2.2),Math.pow(c[1],2.2),Math.pow(c[2],2.2)]};
const mixc=(a,b,k)=>{a=C(a);b=C(b);return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]};
const shd3=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
const WH=[1,1,1];
function hh(x,y){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return(hh(xi,yi)*(1-u)+hh(xi+1,yi)*u)*(1-v)+(hh(xi,yi+1)*(1-u)+hh(xi+1,yi+1)*u)*v}
function fbm2(x,y){return vn(x,y)*.5+vn(x*2.03+5.2,y*2.03+1.3)*.3+vn(x*4.1+9.1,y*4.1+3.7)*.2}
const col3=c=>{const a=C(c);return new THREE.Color(a[0],a[1],a[2])};
/* ---------------- texturas procedurales en lienzo (corteza, musgo, hojas, hierba) ---------------- */
function cnv(n){const c=document.createElement('canvas');c.width=c.height=n;return c}
function ctex(c,srgb,rep){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=APL?APL.aniso:8;if(rep)t.repeat.set(rep[0],rep[1]);return t}
function heightToNormal(hgt,n,str){
  const c=cnv(n),x=c.getContext('2d'),im=x.createImageData(n,n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const l=hgt[j*n+(i+n-1)%n],r=hgt[j*n+(i+1)%n],u=hgt[((j+n-1)%n)*n+i],d=hgt[((j+1)%n)*n+i];let nx=(l-r)*str,ny=(u-d)*str,nz=1;const k=Math.hypot(nx,ny,nz);const o=(j*n+i)*4;im.data[o]=(nx/k*.5+.5)*255;im.data[o+1]=(ny/k*.5+.5)*255;im.data[o+2]=(nz/k*.5+.5)*255;im.data[o+3]=255}
  x.putImageData(im,0,0);return c;
}
function tileNoise(i,j,n,f,s){const p=n/f;let v=0,a=.5,fr=1;for(let o=0;o<5;o++){const P=Math.max(1,Math.round(p/fr));const x=i/n*fr*f,y=j/n*fr*f,xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),w=yf*yf*(3-2*yf),M=Math.round(fr*f);const H=(a2,b2)=>hh(((a2%M)+M)%M+s*131,((b2%M)+M)%M+o*977);v+=a*((H(xi,yi)*(1-u)+H(xi+1,yi)*u)*(1-w)+(H(xi,yi+1)*(1-u)+H(xi+1,yi+1)*u)*w);a*=.5;fr*=2}return v}
function mkBark(){
  const n=512,h=new Float32Array(n*n),c=cnv(n),x=c.getContext('2d'),im=x.createImageData(n,n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const ng=tileNoise(i,j*.12,n,6,3),gr=Math.abs(Math.sin((i/n*22+ng*5)*PI)),v=Math.pow(gr,.35)*.7+tileNoise(i,j,n,24,5)*.3;h[j*n+i]=v;
    const k=.35+v*.65,o=(j*n+i)*4;im.data[o]=(.42*k)*255;im.data[o+1]=(.31*k)*255;im.data[o+2]=(.22*k)*255;im.data[o+3]=255}
  x.putImageData(im,0,0);return{map:ctex(c,true),normal:ctex(heightToNormal(h,n,6))};
}
function mkMoss(){const n=256,c=cnv(n),x=c.getContext('2d'),im=x.createImageData(n,n),h=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const v=tileNoise(i,j,n,16,9);h[j*n+i]=v;const o=(j*n+i)*4;im.data[o]=(.18+v*.2)*255;im.data[o+1]=(.32+v*.3)*255;im.data[o+2]=(.08+v*.08)*255;im.data[o+3]=255}x.putImageData(im,0,0);return{map:ctex(c,true),normal:ctex(heightToNormal(h,n,4))}}
function mkGrassCard(){
  const w=256,hgt=256,c=document.createElement('canvas');c.width=w;c.height=hgt;const x=c.getContext('2d'),R=rng(11);
  for(let k=0;k<46;k++){const bx=R()*w,bw=4+R()*6,bh=hgt*(.45+R()*.55),lean=(R()-.5)*60,g=x.createLinearGradient(0,hgt,0,hgt-bh);
    const tone=R();g.addColorStop(0,'rgb(30,55,18)');g.addColorStop(.5,`rgb(${70+tone*40|0},${120+tone*50|0},${35+tone*20|0})`);g.addColorStop(1,`rgb(${150+tone*60|0},${190+tone*40|0},${80+tone*30|0})`);
    x.fillStyle=g;x.beginPath();x.moveTo(bx-bw/2,hgt);x.quadraticCurveTo(bx+lean*.3,hgt-bh*.6,bx+lean,hgt-bh);x.quadraticCurveTo(bx+lean*.3+bw*.2,hgt-bh*.6,bx+bw/2,hgt);x.fill()}
  const t=ctex(c,true);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t;
}
function mkLeafCard(hue){
  const n=256,c=cnv(n),x=c.getContext('2d'),R=rng(23+hue*10|0);
  for(let k=0;k<70;k++){const cx=n/2+(R()-.5)*n*.8,cy=n/2+(R()-.5)*n*.8;if(Math.hypot(cx-n/2,cy-n/2)>n*.46)continue;const a=R()*PI*2,s=10+R()*14,l=.25+R()*.3;
    x.save();x.translate(cx,cy);x.rotate(a);const g=x.createLinearGradient(-s,0,s,0);g.addColorStop(0,`hsl(${hue+R()*14},55%,${l*60}%)`);g.addColorStop(1,`hsl(${hue+10},60%,${l*100}%)`);x.fillStyle=g;
    x.beginPath();x.moveTo(-s,0);x.quadraticCurveTo(0,-s*.55,s,0);x.quadraticCurveTo(0,s*.55,-s,0);x.fill();x.strokeStyle='rgba(20,40,10,.35)';x.lineWidth=1;x.beginPath();x.moveTo(-s,0);x.lineTo(s,0);x.stroke();x.restore()}
  const t=ctex(c,true);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t;
}
function mkFernCard(){
  const w=128,hgt=512,c=document.createElement('canvas');c.width=w;c.height=hgt;const x=c.getContext('2d');
  x.strokeStyle='#3a5a18';x.lineWidth=3;x.beginPath();x.moveTo(w/2,hgt);x.lineTo(w/2,8);x.stroke();
  for(let k=0;k<26;k++){const y=hgt-14-k*18,len=(w*.46)*Math.sin((k+2)/28*PI)+4;for(const s of [-1,1]){const g=x.createLinearGradient(w/2,y,w/2+s*len,y-8);g.addColorStop(0,'#3d6e1c');g.addColorStop(1,k>18?'#c8d840':'#7ab83a');x.fillStyle=g;x.beginPath();x.moveTo(w/2,y);x.quadraticCurveTo(w/2+s*len*.6,y-14,w/2+s*len,y-10);x.quadraticCurveTo(w/2+s*len*.5,y+2,w/2,y+6);x.fill()}}
  const t=ctex(c,true);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t;
}
function mkGlow(){const n=128,c=cnv(n),x=c.getContext('2d'),g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,n,n);const t=new THREE.CanvasTexture(c);return t}
function mkBeam(){const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,64,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,256);const g2=x.createLinearGradient(0,0,0,256);g2.addColorStop(0,'rgba(0,0,0,1)');g2.addColorStop(.2,'rgba(0,0,0,0)');g2.addColorStop(.85,'rgba(0,0,0,0)');g2.addColorStop(1,'rgba(0,0,0,1)');x.globalCompositeOperation='destination-out';x.fillStyle=g2;x.fillRect(0,0,64,256);return new THREE.CanvasTexture(c)}
function mkWindows(night,neon){const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d'),R=rng(night?5:6);x.fillStyle=night?'#151820':'#8a8e96';x.fillRect(0,0,128,256);
  for(let j=0;j<16;j++)for(let i=0;i<6;i++){const lit=night?R()<.55:R()<.08;x.fillStyle=lit?(neon&&R()<.4?(R()<.5?'#3fffc0':'#ff5ab0'):`hsl(${38+R()*12},90%,${60+R()*20}%)`):(night?'#0c0f16':'#4a5a6e');x.fillRect(6+i*20,6+j*16,14,10)}
  const t=ctex(c,true);return t}
/* ---------------- carga de recursos ---------------- */
const ASSET={hdr:{forest:'forest_slope',dawn:'kiara_1_dawn',night:'dikhololo_night',interior:'st_fagans_interior',warehouse:'empty_warehouse_01',sunset:'venice_sunset',city:'potsdamer_platz'},
  tex:{dirt:'dirt.jpg',sand:'sand.jpg',cobble:'cobble.jpg',cobble_n:'cobble_n.jpg',stars:'stars.jpg',grass:'grass.jpg',grass_n:'grass_n.jpg',ground:'ground_d.jpg',ground_n:'ground_n.jpg',rock:'rock_d.jpg',rock_n:'rock_n.jpg',rock_orm:'rock_orm.jpg',wood:'wood_d.jpg',wood_b:'wood_b.jpg',wood_r:'wood_r.jpg',brick:'brick_d.jpg',brick_b:'brick_b.jpg',floor:'floor_d.jpg',floor_n:'floor_n.jpg',water_n:'waternormals.jpg',caustic:'caustic.jpg'},
  fx:{flare0:'flare0.png',flare3:'flare3.png',spark:'spark.png',smoke:'smoke.png',fire:'fire.png',cloud:'cloud.png'},
  gltf:{soldier:'soldier.json',robot:'robot.json',sword:'sword.json',parrot:'parrot.json',stork:'stork.json'}};
/* HDRI empaquetado como PNG RGBE (mitad superior: mantisas RGB · mitad inferior: exponente) */
/* modelos glTF guardados como JSON con el binario en base64: se rearma un GLB en memoria */
/* toda URL de assets/ lleva la versión: así el navegador puede guardarla en caché sin miedo a quedarse con una vieja */
const avUrl=u=>/^assets\//.test(u)&&u.indexOf('?')<0?u+AVER:u;
async function loadGLBJson(url,loader){
  const js=await (await fetch(avUrl(url))).json();let bin=new Uint8Array(0);
  const u=js.buffers&&js.buffers[0]&&js.buffers[0].uri;
  if(u&&u.startsWith('data:')){const b=atob(u.slice(u.indexOf(',')+1));bin=new Uint8Array(b.length);for(let i=0;i<b.length;i++)bin[i]=b.charCodeAt(i);delete js.buffers[0].uri}
  /* modelos en texto: cada vista trae sus números y su tipo; se rearma el búfer binario aquí */
  else if(js.bufferViews&&js.bufferViews.some(v=>v.data)){
    const TA={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},parts=[];let n=0;
    for(const v of js.bufferViews){const a=(TA[v.dataType]||Uint8Array).from(v.data||[]),b=new Uint8Array(a.buffer);n=(n+3)&~3;v.buffer=0;v.byteOffset=n;v.byteLength=b.length;parts.push([n,b]);n+=b.length;delete v.data;delete v.dataType}
    bin=new Uint8Array((n+3)&~3);for(const [o,b] of parts)bin.set(b,o);js.buffers=[{byteLength:bin.length}];
  }
  let J=new TextEncoder().encode(JSON.stringify(js));const jp=(4-J.length%4)%4,bp=(4-bin.length%4)%4;
  const total=12+8+J.length+jp+(bin.length?8+bin.length+bp:0),buf=new ArrayBuffer(total),dv=new DataView(buf),u8=new Uint8Array(buf);
  dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);
  dv.setUint32(12,J.length+jp,true);dv.setUint32(16,0x4E4F534A,true);u8.set(J,20);for(let i=0;i<jp;i++)u8[20+J.length+i]=32;
  if(bin.length){const o=20+J.length+jp;dv.setUint32(o,bin.length+bp,true);dv.setUint32(o+4,0x004E4942,true);u8.set(bin,o+8)}
  return await loader.parseAsync(buf,url.slice(0,url.lastIndexOf('/')+1));
}
/* ---- entornos HDR bajo demanda ---- */
const HDR_EAGER=['dawn','forest'],HDR_LATER=['night','sunset','interior','warehouse','city'];
R3.hdrP={};
function ensureHdr(k){
  if(!k||!ASSET.hdr[k]||R3.env[k])return Promise.resolve();
  if(R3.hdrP[k])return R3.hdrP[k];
  return R3.hdrP[k]=loadRGBE('assets/hdr/'+ASSET.hdr[k]+'.png'+AVER).then(t=>{t.mapping=THREE.EquirectangularReflectionMapping;R3.hdr[k]=t;R3.env[k]=PMREM.fromEquirectangular(t).texture}).catch(e=>{console.warn('hdr',k,e);R3.hdrP[k]=null});
}
/* tras mostrar el título se traen los demás, de uno en uno y sin prisa */
function hdrPrefetch(){const k=HDR_LATER.find(k=>!R3.env[k]&&!R3.hdrP[k]);if(!k)return;ensureHdr(k).then(()=>setTimeout(hdrPrefetch,300))}
async function loadRGBE(url){
  const blob=await (await fetch(url)).blob();
  const bmp=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const W=bmp.width,H2=bmp.height,H=H2>>1,cv=document.createElement('canvas');cv.width=W;cv.height=H2;
  const c2=cv.getContext('2d',{willReadFrequently:true});c2.drawImage(bmp,0,0);const px=c2.getImageData(0,0,W,H2).data;
  const out=new Uint16Array(W*H*4),toH=THREE.DataUtils.toHalfFloat,o1=W*H*4,LUT=new Array(256);
  /* cada exponente tiene sólo 256 valores posibles: se convierten una vez y se reutilizan */
  for(let i=0,n=W*H;i<n;i++){const e=px[o1+i*4],j=i*4;if(!e){out[j]=out[j+1]=out[j+2]=0;out[j+3]=15360;continue}
    let L=LUT[e];if(!L){L=LUT[e]=new Uint16Array(256);const f=Math.pow(2,e-136);for(let m=0;m<256;m++)L[m]=toH(m*f)}
    out[j]=L[px[j]];out[j+1]=L[px[j+1]];out[j+2]=L[px[j+2]];out[j+3]=15360}
  const t=new THREE.DataTexture(out,W,H,THREE.RGBAFormat,THREE.HalfFloatType);t.flipY=true;t.colorSpace=THREE.LinearSRGBColorSpace;t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;
}
/* en iPad/iPhone las texturas grandes se reducen al cargarlas (menos memoria y menos ancho de banda) */
function aplTex(t){const im=t.image,M=APL&&APL.texMax;if(!M||!im||!(im.width>M||im.height>M))return t;
  const k=M/Math.max(im.width,im.height),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);t.image=c;t.needsUpdate=true;return t}
function loadAssets(){
  if(!GLOK)return;
  PMREM=new THREE.PMREMGenerator(RN);
  const LM=new THREE.LoadingManager();LM.setURLModifier(avUrl);
  const tl=new THREE.TextureLoader(LM),hl=new THREE.HDRLoader(LM),gl2=new THREE.GLTFLoader(LM);
  const jobs=[];let done=0;const tick=()=>{done++;R3.prog=.85*done/jobs.length;if(done*2>jobs.length)loadPhase('Preparando la iluminación y los personajes…')};
  const srgb=new Set(['grass','ground','rock','wood','brick','floor','dirt','sand','cobble','stars']);
  for(const k in ASSET.tex)jobs.push(new Promise(res=>tl.load('assets/tex/'+ASSET.tex[k],t=>{aplTex(t);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(APL?APL.aniso:8,RN.capabilities.getMaxAnisotropy());if(srgb.has(k))t.colorSpace=THREE.SRGBColorSpace;R3.tex[k]=t;tick();res()},undefined,()=>{tick();res()})));
  for(const k in ASSET.fx)jobs.push(new Promise(res=>tl.load('assets/fx/'+ASSET.fx[k],t=>{t.colorSpace=THREE.SRGBColorSpace;R3.tex[k]=t;tick();res()},undefined,()=>{tick();res()})));
  /* solo los 2 entornos HDR del título y del primer mundo bloquean la carga; el resto llega después (hdrPrefetch) o al necesitarlo (ensureHdr) */
  for(const k of HDR_EAGER)if(ASSET.hdr[k])jobs.push(ensureHdr(k).then(()=>tick()));
  for(const k in ASSET.gltf)jobs.push(loadGLBJson('assets/models/'+ASSET.gltf[k],gl2).then(g=>{R3.gltf[k]=g}).catch(e=>console.error('gltf',k,e)).then(()=>tick()));
  /* al final se compilan todos los efectos y se suben las texturas detrás de la pantalla de carga (que sigue animada);
     se deja pintar un fotograma entre pasos para que la barra avance */
  const nf=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
  Promise.all(jobs).then(async()=>{try{R3.prog=.88;loadPhase('Compilando efectos y materiales…');await nf();initWorldKit();R3.prog=.92;await nf();prewarm();R3.prog=.96;await nf();warmTitle();R3.prog=1;await nf();R3.ready=true;loadReveal();setTimeout(hdrPrefetch,1500)}catch(e){console.error(e)}});
}
/* compila los shaders tal como se van a usar. Con post-proceso la escena se dibuja en un búfer intermedio
   (sin mapeo de tonos): esa variante es distinta de la de pantalla y compilar la otra no evita el tirón */
/* la oclusión lee la profundidad del búfer donde se acaba de dibujar la escena (el de lectura al empezar) */
function compRender(){mbPre();const ao=PASSES.ao;if(ao&&ao._renderGBuffer===false){const d=COMP.readBuffer.depthTexture;if(d){ao.gtaoMaterial.uniforms.tDepth.value=d;ao.pdMaterial.uniforms.tDepth.value=d;ao.depthRenderMaterial.uniforms.tDepth.value=d}}COMP.render()}
function rnCompile(scene,cam){const rt=RN.getRenderTarget();try{RN.setRenderTarget(QL.post&&COMP?COMP.renderTarget1:null);RN.compile(scene,cam)}catch(e){console.warn('compile',e)}finally{RN.setRenderTarget(rt)}}
/* sube a la GPU las texturas de una escena antes de su primer fotograma */
function rnUpload(scene){const seen=R3.upl||(R3.upl=new WeakSet());scene.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
  for(const m of ms)for(const k in m){const t=m[k];if(t&&t.isTexture&&!seen.has(t)){seen.add(t);try{RN.initTexture(t)}catch(e){}}}})}
/* un fotograma «en seco» (queda tapado por el siguiente): compila las sombras, el cielo y todo el post-proceso
   que pueda usarse después (rayos, desenfoque, oclusión), así el primer fotograma real no se traba */
function rnDry(scene){if(!GLOK||!COMP)return;const P=PASSES,keep=[P.rays&&P.rays.enabled,P.dof&&P.dof.enabled,P.ao&&P.ao.enabled,P.up&&P.up.enabled];
  try{if(P.rays)P.rays.enabled=QL.post&&(!APL||APL.rays);if(P.dof){P.dof.enabled=QL.post;P.dof.scene=scene}if(P.ao){P.ao.enabled=QL.post;P.ao.scene=scene}if(P.up)P.up.enabled=QL.post;
    P.render.scene=scene;RN.shadowMap.needsUpdate=true;terPre(scene);try{if(QL.post)compRender();else{RN.setRenderTarget(null);RN.render(scene,CAM)}}finally{terPost()}}
  catch(e){console.warn('dry',e)}finally{if(P.rays)P.rays.enabled=keep[0];if(P.dof)P.dof.enabled=keep[1];if(P.ao)P.ao.enabled=keep[2];if(P.up)P.up.enabled=keep[3]}}
function rnUploadAll(){const seen=R3.upl||(R3.upl=new WeakSet());for(const g of [R3.tex,R3.hdr])for(const k in g){const t=g[k];if(t&&t.isTexture&&!seen.has(t)){seen.add(t);try{RN.initTexture(t)}catch(e){}}}}
/* ---------------- materiales compartidos ---------------- */
const MT={};
function initWorldKit(){
  const T2=R3.tex,rep=(t,a,b)=>{if(!t)return null;const c=t.clone();c.repeat.set(a,b);c.needsUpdate=true;return c};
  const bark=mkBark(),moss=mkMoss();R3.tex.bark=bark.map;R3.tex.bark_n=bark.normal;R3.tex.moss=moss.map;R3.tex.moss_n=moss.normal;
  R3.tex.grassCard=mkGrassCard();R3.tex.leaf=mkLeafCard(95);R3.tex.leafA=mkLeafCard(28);R3.tex.fern=mkFernCard();R3.tex.glow=mkGlow();R3.tex.beam=mkBeam();
  MT.rock=new THREE.MeshStandardMaterial({map:T2.rock,normalMap:T2.rock_n,aoMap:T2.rock_orm,roughnessMap:T2.rock_orm,metalnessMap:null,roughness:1,normalScale:new THREE.Vector2(1.2,1.2)});
  MT.bark=new THREE.MeshStandardMaterial({map:bark.map,normalMap:bark.normal,roughness:.92,normalScale:new THREE.Vector2(1.6,1.6)});
  MT.moss=new THREE.MeshStandardMaterial({map:moss.map,normalMap:moss.normal,roughness:1});
  MT.wood=new THREE.MeshStandardMaterial({map:T2.wood,bumpMap:T2.wood_b,roughnessMap:T2.wood_r,bumpScale:.02,roughness:1});
  MT.brick=new THREE.MeshStandardMaterial({map:T2.brick,bumpMap:T2.brick_b,bumpScale:.03,roughness:.9});
  MT.metal=new THREE.MeshStandardMaterial({color:0x8a919c,metalness:1,roughness:.32});
  MT.gold=new THREE.MeshStandardMaterial({color:0xffc84a,metalness:1,roughness:.22});
  MT.darkMetal=new THREE.MeshStandardMaterial({color:0x1a222e,metalness:.85,roughness:.38});
  MT.grassBlade=new THREE.MeshStandardMaterial({map:R3.tex.grassCard,alphaTest:.45,side:THREE.DoubleSide,roughness:.85});
  windify(MT.grassBlade,1);
  MT.leaf=new THREE.MeshStandardMaterial({map:R3.tex.leaf,alphaTest:.45,side:THREE.DoubleSide,roughness:.8});windify(MT.leaf,.35);
  MT.leafA=new THREE.MeshStandardMaterial({map:R3.tex.leafA,alphaTest:.45,side:THREE.DoubleSide,roughness:.8});windify(MT.leafA,.35);
  MT.fern=new THREE.MeshStandardMaterial({map:R3.tex.fern,alphaTest:.45,side:THREE.DoubleSide,roughness:.8});windify(MT.fern,.6);
  MT.add=c=>new THREE.MeshBasicMaterial({color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
  MT.water=new THREE.MeshPhysicalMaterial({color:0x0c3a46,roughness:.04,metalness:0,normalMap:rep(T2.water_n,6,6),normalScale:new THREE.Vector2(.35,.35),transparent:true,opacity:.86,envMapIntensity:1.3,clearcoat:1,clearcoatRoughness:.05});
  MT.pond=MT.water.clone();MT.pond.opacity=.8;MT.pond.color=new THREE.Color(0x0e4a5a);MT.pond.normalScale=new THREE.Vector2(.55,.55);MT.pond.normalMap=rep(T2.water_n,1.5,1.5);
  buildActorKit();
}
/* viento + empuje del jugador en vértices (hierba, hojas, helechos) */
const WINDU={uTime:{value:0},uWind:{value:1},uPush:{value:new V3(0,0,0)}};
function windify(m,amp){
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,WINDU);sh.uniforms.uAmp={value:amp};
    sh.vertexShader='uniform float uTime,uWind,uAmp;uniform vec3 uPush;varying float vCamD;\n'+sh.vertexShader.replace('#include <begin_vertex>',
`#include <begin_vertex>
float hgt=max(position.y,0.);
vec4 wp0=modelMatrix*vec4(transformed,1.);
#ifdef USE_INSTANCING
wp0=modelMatrix*instanceMatrix*vec4(transformed,1.);
#endif
float ph=uTime*1.7+wp0.x*.45+wp0.z*.35;
transformed.x+=(sin(ph)*.12+sin(ph*2.3+wp0.z)*.04)*hgt*uWind*uAmp;
transformed.z+=cos(ph*.8)*.08*hgt*uWind*uAmp;
vec2 dd=wp0.xz-uPush.xy;float dl=length(dd);float kk=uPush.z*hgt*clamp(1.-dl/.9,0.,1.);
transformed.xz+=dd/(dl+.001)*kk*.45;transformed.y-=kk*.15;vCamD=distance((modelMatrix*vec4(transformed,1.)).xyz,cameraPosition);
#ifdef USE_INSTANCING
vCamD=distance((modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz,cameraPosition);
#endif
`).replace('uniform float uTime,uWind,uAmp;uniform vec3 uPush;\n','uniform float uTime,uWind,uAmp;uniform vec3 uPush;varying float vCamD;\n');
    sh.fragmentShader='varying float vCamD;\n'+sh.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\nif(vCamD<2.6){float dth=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);if(dth>(vCamD-1.2)/1.4)discard;}');
  };
  m.customProgramCacheKey=()=>'wind'+amp;
}
/* ---------------- entornos por capítulo ---------------- */
const ENVS={
 nature:{hdr:'forest',bgI:1,envI:1,exp:1.05,sun:[.55,.85,.4],sunC:'#fff0d4',sunI:3.4,fog:'#a9c6d6',fd:.012,bloom:.35,floor:'grass',wall:'roots',out:'nature',obst:'rock',torch:'brazier',flame:'#ffae40',ptc:'leaves',acc:'#ffe27a',birds:1,rays:1,tS:[.9,.98,1.08],tH:[1.07,1.02,.92],sat:1.08,con:1.08,grass:1,leaf:'leaf'},
 campus:{hdr:'dawn',bgI:1,envI:1,exp:1.1,sun:[-.5,.6,.45],sunC:'#ffd29a',sunI:3.2,fog:'#e2c8a8',fd:.012,bloom:.35,floor:'ground',wall:'brick',out:'nature',obst:'rock',torch:'brazier',flame:'#ffae40',ptc:'leaves',acc:'#ffd84a',birds:1,rays:1,tS:[.93,.97,1.06],tH:[1.07,1,.9],sat:1.05,con:1.07,grass:.7,leaf:'leafA'},
 cyber:{hdr:'night',bgI:.35,envI:.6,exp:1.25,sun:[.3,.9,-.3],sunC:'#7fb0ff',sunI:.9,fog:'#061428',fd:.03,bloom:.9,floor:'tech',wall:'metal',out:'cyber',obst:'server',torch:'neon',flame:'#40e8ff',ptc:'data',acc:'#2cf2a3',tS:[.9,1,1.1],tH:[1,1.04,1.06],sat:1.12,con:1.1,grass:0},
 library:{hdr:'interior',bgI:.55,envI:.6,exp:.95,sun:[.4,.8,.5],sunC:'#ffd8a8',sunI:1.1,fog:'#2a1a10',fd:.025,bloom:.6,floor:'wood',wall:'stone',out:'none',obst:'shelf',torch:'candle',flame:'#ffb050',ptc:'dust',acc:'#ffc860',tS:[.95,.97,1.04],tH:[1.08,1.01,.88],sat:1.05,con:1.1,grass:0,stoneTint:'#b89878'},
 office:{hdr:'city',bgI:.9,envI:.9,exp:.92,sun:[.35,.9,.55],sunC:'#fff6ea',sunI:2.8,fog:'#c9d3de',fd:.012,bloom:.3,floor:'tiles',wall:'stone',out:'city',obst:'desk',torch:'lamp',flame:'#fff2c0',ptc:'dust',acc:'#9fd0ff',tS:[.96,.99,1.05],tH:[1.03,1.01,.98],sat:1.02,con:1.1,grass:0,stoneTint:'#c8ccd4'},
 mirror:{hdr:'night',bgI:.12,envI:.5,exp:1.3,sun:[-.4,.85,.3],sunC:'#c0b0ff',sunI:1.2,fog:'#110922',fd:.03,bloom:.9,floor:'obsidian',wall:'stone',out:'void',obst:'crystal',torch:'crystal',flame:'#a8c0ff',ptc:'motes',acc:'#a8c0ff',tS:[.92,.92,1.1],tH:[1,.98,1.06],sat:1.05,con:1.12,grass:0,stoneTint:'#6a6690'},
 vault:{hdr:'warehouse',bgI:.45,envI:.65,exp:.82,sun:[.4,.85,.45],sunC:'#ffd890',sunI:1.6,fog:'#26190a',fd:.025,bloom:.34,floor:'marble',wall:'stone',out:'vault',obst:'gold',torch:'brazier',flame:'#ffc040',ptc:'gold',acc:'#ffcf40',tS:[.96,.96,1.02],tH:[1.08,1.02,.86],sat:1.1,con:1.08,grass:0,stoneTint:'#c8a878'},
 plaza:{hdr:'sunset',bgI:1,envI:1,exp:1.05,sun:[-.6,.45,-.35],sunC:'#ffb27a',sunI:3,fog:'#d99c86',fd:.012,bloom:.4,floor:'brick',wall:'stone',out:'city',obst:'planter',torch:'lamp',flame:'#ffd090',ptc:'petals',acc:'#ff9a6a',birds:1,rays:1,tS:[.9,.94,1.1],tH:[1.08,1,.94],sat:1.08,con:1.06,grass:.4,leaf:'leaf',stoneTint:'#d0b8a8'},
 market:{hdr:'night',bgI:.4,envI:.6,exp:1.25,sun:[.3,.9,.3],sunC:'#8fe8ff',sunI:1,fog:'#082630',fd:.028,bloom:.9,floor:'tiles',wall:'metal',out:'city',night:1,neon:1,obst:'crystal',torch:'neon',flame:'#3fcf9a',ptc:'data',acc:'#3fcf9a',tS:[.9,1.02,1.06],tH:[.98,1.04,1.04],sat:1.12,con:1.1,grass:0},
 rooftop:{hdr:'sunset',bgI:1,envI:.85,exp:.95,sun:[.7,.38,.2],sunC:'#ffa25a',sunI:3,fog:'#ee9a6c',fd:.01,bloom:.45,floor:'tiles',wall:'metal',out:'city',obst:'crate',torch:'lamp',flame:'#ffd090',ptc:'embers',acc:'#ffb060',birds:1,rays:1,tS:[.9,.92,1.1],tH:[1.08,1,.9],sat:1.1,con:1.06,grass:0},
 void:{hdr:'night',bgI:.08,envI:.45,exp:1.3,sun:[-.3,.9,.3],sunC:'#c49cff',sunI:1.3,fog:'#13061f',fd:.028,bloom:1,floor:'obsidian',wall:'stone',out:'void',obst:'crystal',torch:'crystal',flame:'#c080ff',ptc:'embers',acc:'#a060ff',tS:[.94,.9,1.1],tH:[1.04,.96,1.08],sat:1.08,con:1.12,grass:0,stoneTint:'#5a4680'},
 title:{hdr:'dawn',bgI:1,envI:1,exp:1,sun:[-.55,.42,-.6],sunC:'#ffc890',sunI:3.2,fog:'#e8c8a8',fd:.0045,bloom:.55,floor:'grass',wall:'roots',out:'nature',obst:'rock',torch:'brazier',flame:'#ffae40',ptc:'motes',acc:'#ffd84a',tS:[.9,.95,1.1],tH:[1.1,1.02,.9],sat:1.1,con:1.08,grass:1,leaf:'leaf'},
 world:{hdr:'forest',bgI:1,envI:1,exp:1.05,sun:[.5,.8,.35],sunC:'#fff0d4',sunI:3.4,fog:'#b4cbd8',fd:.0088,bloom:.35,floor:'grass',wall:'roots',out:'nature',obst:'rock',torch:'brazier',flame:'#ffae40',ptc:'leaves',acc:'#ffe27a',birds:1,rays:1,tS:[.9,.98,1.08],tH:[1.07,1.02,.92],sat:1.08,con:1.08,grass:1,leaf:'leaf'},
 academy:{hdr:'interior',bgI:.6,envI:.65,exp:.98,sun:[.4,.85,.45],sunC:'#fff0e0',sunI:1.6,fog:'#3a3040',fd:.022,bloom:.5,floor:'tiles',wall:'brick',out:'city',obst:'shelf',torch:'candle',flame:'#ffd090',ptc:'dust',acc:'#9fd0ff',tS:[.94,.98,1.06],tH:[1.04,1.01,.95],sat:1.05,con:1.08,grass:0,floorTint:'#e8ecf4'},
 ruins:{hdr:'dawn',bgI:1,envI:.95,exp:1.02,sun:[-.55,.62,.4],sunC:'#ffd8a0',sunI:3.1,fog:'#d8c4a4',fd:.012,bloom:.35,floor:'cobble',wall:'stone',out:'nature',obst:'rock',torch:'brazier',flame:'#ffae40',ptc:'dust',acc:'#ffcf7a',birds:1,tS:[.94,.97,1.04],tH:[1.07,1,.9],sat:1.04,con:1.08,grass:.6,leaf:'leafA',stoneTint:'#a89c88'},
 desert:{hdr:'sunset',bgI:1,envI:.85,exp:.98,sun:[.65,.42,-.3],sunC:'#ff9a5a',sunI:3.2,fog:'#e8a070',fd:.014,bloom:.55,floor:'sand',wall:'stone',out:'nature',obst:'rock',torch:'brazier',flame:'#ff7a3a',ptc:'embers',acc:'#ff7a3a',tS:[.95,.9,1],tH:[1.12,.98,.84],sat:1.1,con:1.1,grass:0,leaf:'leafA',stoneTint:'#c89a68',floorTint:'#f0c890'},
 workshop:{hdr:'warehouse',bgI:.5,envI:.7,exp:1,sun:[.4,.85,.4],sunC:'#ffe0b0',sunI:1.8,fog:'#2a2218',fd:.022,bloom:.5,floor:'wood',wall:'metal',out:'city',obst:'desk',torch:'lamp',flame:'#ffd090',ptc:'dust',acc:'#ffb060',tS:[.96,.97,1.02],tH:[1.06,1.01,.9],sat:1.06,con:1.08,grass:0},
 control:{hdr:'night',bgI:.35,envI:.6,exp:1.2,sun:[.3,.9,-.3],sunC:'#8aa0ff',sunI:.9,fog:'#080c24',fd:.028,bloom:.85,floor:'tech',wall:'metal',out:'cyber',obst:'server',torch:'neon',flame:'#7a9cff',ptc:'data',acc:'#7a9cff',night:1,tS:[.9,.95,1.12],tH:[1,1.02,1.06],sat:1.1,con:1.1,grass:0},
 harbor:{hdr:'sunset',bgI:1,envI:.85,exp:.98,sun:[-.6,.45,-.35],sunC:'#ffb27a',sunI:3,fog:'#c89a8a',fd:.012,bloom:.4,floor:'wood',wall:'stone',out:'nature',obst:'crate',torch:'lamp',flame:'#ffd090',ptc:'dust',acc:'#7ad0ff',birds:1,tS:[.9,.96,1.1],tH:[1.08,1,.94],sat:1.08,con:1.06,grass:.3,leaf:'leaf',stoneTint:'#8a949e'},
 glass:{hdr:'night',bgI:.15,envI:.7,exp:1.15,sun:[-.4,.85,.3],sunC:'#e0e8ff',sunI:1.5,fog:'#1a1c2c',fd:.026,bloom:.8,floor:'marble',wall:'stone',out:'void',obst:'crystal',torch:'crystal',flame:'#d8f0ff',ptc:'motes',acc:'#e8f0ff',tS:[.94,.96,1.08],tH:[1,1,1.04],sat:.95,con:1.12,grass:0,stoneTint:'#c8ccdc',floorTint:'#f4f6fc'},
 garden:{hdr:'forest',bgI:1,envI:1,exp:1.05,sun:[.5,.8,.35],sunC:'#fff0d4',sunI:3.3,fog:'#c4d8c8',fd:.011,bloom:.4,floor:'grass',wall:'roots',out:'nature',obst:'planter',torch:'lamp',flame:'#ffd8a0',ptc:'petals',acc:'#ffb0c8',birds:1,rays:1,tS:[.92,.98,1.06],tH:[1.06,1.02,.94],sat:1.12,con:1.06,grass:1,leaf:'leafA'},
 summit:{hdr:'dawn',bgI:1,envI:.9,exp:1,sun:[.55,.6,.45],sunC:'#ffe0c0',sunI:3.2,fog:'#e8dcd0',fd:.01,bloom:.45,floor:'marble',wall:'stone',out:'nature',obst:'crystal',torch:'crystal',flame:'#ffe9a0',ptc:'gold',acc:'#ffe9a0',birds:1,tS:[.94,.97,1.05],tH:[1.06,1.02,.92],sat:1.05,con:1.06,grass:.3,leaf:'leafA',stoneTint:'#d8ccb8'},
 titleOld:{hdr:'night',bgI:.3,envI:.6,exp:1.25,sun:[-.5,.8,.6],sunC:'#b0a0ff',sunI:1.6,fog:'#140c2a',fd:.04,bloom:.8,floor:'obsidian',wall:'stone',out:'void',acc:'#7a52d6',ptc:'motes',tS:[.92,.92,1.1],tH:[1.05,1,1.02],sat:1.08,con:1.08}
};
let ENV=null;
function setEnv(k){const e=ENVS[k]||ENVS.nature,s=e.sun,l=Math.hypot(s[0],s[1],s[2]);ENV=Object.assign({},e,{k,sunD:[s[0]/l,s[1]/l,s[2]/l]});return ENV}
setEnv('title');
/* ---------------- calidad adaptativa ---------------- */
function applyQuality(){
  const q=(typeof SV!=='undefined'&&SV.opt&&SV.opt.q)||'auto',lv=q==='auto'?(QL.lvl||'alta'):q;
  const P={ultra:[1,true,true,4096,1.5,24],alta:[1,true,true,2048,1,21],media:[.85,true,false,1536,.6,17],baja:[.7,false,false,1024,.3,14]}[lv]||[1,true,true,2048,1,21];
  if(APL){P[2]=false;P[3]=Math.min(P[3],APL.sh);P[4]=Math.min(P[4],APL.grass);P[5]=Math.min(P[5],APL.shExt)}
  QL.max=P[0];QL.rs=Math.min(QL.rs,P[0]);QL.post=P[1];QL.ao=P[2];QL.grass=P[4];
  if(SUN){const sc=SUN.shadow.camera,e=P[5];if(sc.right!==e){sc.left=-e;sc.right=e;sc.top=e;sc.bottom=-e;sc.far=110;sc.updateProjectionMatrix();SUN.shadow.normalBias=.02+e*.0012;SUN.shadow.radius=lv==='ultra'?5:lv==='alta'?4:3}}
  if(SUN&&SUN.shadow.mapSize.x!==P[3]){SUN.shadow.mapSize.set(P[3],P[3]);if(SUN.shadow.map){SUN.shadow.map.dispose();SUN.shadow.map=null}}
}
/* ---------------- ESCALADO INTELIGENTE ----------------
   La escena se dibuja a una resolución interna y se reescala a la pantalla con un
   filtro de nitidez adaptativo (tipo FSR/CAS), así se gana rendimiento sin perder detalle.
   - Mide la mediana y el percentil 90 de los últimos fotogramas (ignora tirones sueltos).
   - Solo cambia en escalones fijos, con esperas entre cambios: no oscila ni se traba.
   - Opciones: INTELIGENTE (dinámico), NATIVO (100 %) y RENDIMIENTO (75 % fijo). */
const ESC_LV=APL&&APL.kind==='phone'?[1,.9,.8,.7,.6,.5]:[1,.9,.8,.7,.6];
QL.win=[];QL.cool=0;QL.changes=0;QL.budget=1000/60;QL.cap=0;QL.hi=0;
function escMode(){const m=SV&&SV.opt&&SV.opt.esc;return m==='nativo'||m==='rend'?m:'auto'}
function escName(){const m=escMode();return(m==='nativo'?'NATIVO':m==='rend'?'RENDIMIENTO':'INTELIGENTE')+' · '+Math.round(QL.rs*100)+' %'}
function escStep(d){const L=ESC_LV.filter(v=>v<=QL.max+1e-6);let i=L.findIndex(v=>Math.abs(v-QL.rs)<.026);if(i<0)i=L.findIndex(v=>v<QL.rs);if(i<0)i=L.length-1;const j=clamp(i+d,0,L.length-1);if(j===i)return false;QL.rs=L[j];QL.changes++;QL.win.length=0;return true}
/* escalones de detalle: antes de bajar la resolución se recorta lo que casi no se ve
   1: menos partículas y efectos lejanos fuera · 2: además sombras en fotogramas alternos · 3: además los lejanos se animan a la mitad */
function detStep(d){const n=clamp((QL.det|0)+d,0,3);if(n===(QL.det|0))return false;QL.det=n;QL.changes=(QL.changes||0)+1;QL.win.length=0;return true}
function qualityTick(rdt){
  const ms=rdt*1000,m=escMode();QL.warm+=rdt;QL.cool-=rdt;
  if(m==='nativo'){QL.rs=QL.max;return}
  if(m==='rend'){QL.rs=Math.min(QL.max,.75);return}
  if(QL.cap30)return;
  /* el navegador limita a 30 fps (modo de bajo consumo del iPhone/iPad): se nota en el menú, donde casi no hay
     trabajo; entonces la meta pasa a 30 fps en vez de bajar la calidad sin motivo. Si vuelven los 60, se recupera */
  if(state!=='play'&&state!=='cine'&&ms>29&&ms<38&&(RT.work||0)<10){if(++QL.cap>60&&!RT.lowPow){RT.lowPow=true;QL.budget=1000/30;QL.win.length=0}}else if(ms<20){QL.cap=0;if(RT.lowPow&&++QL.hi>40){RT.lowPow=false;QL.budget=1000/60;QL.win.length=0}}else QL.hi=0;
  if(ms>120||!R3.ready||(SV.opt&&SV.opt.q==='ultra'))return;   /* cambio de pestaña o carga: no cuenta */
  QL.win.push(ms);if(QL.win.length>48)QL.win.shift();QL.ft+=(ms-QL.ft)*.05;
  if(QL.warm<3||QL.win.length<36)return;
  const s=QL.win.slice().sort((a,b)=>a-b),med=s[s.length>>1],p90=s[Math.floor(s.length*.9)],B=QL.budget;
  /* en iPad/iPhone se reacciona antes: la meta son 60 fps estables */
  if(med>B*(APL?1.1:1.2)){QL.slow+=rdt;QL.fast=0}else{QL.slow=Math.max(0,QL.slow-rdt*2);QL.fast=p90<B*.82?QL.fast+rdt:0}
  if(QL.slow>(APL?1:1.6)&&QL.cool<=0){QL.slow=0;QL.cool=APL?2.5:4;
    if(!detStep(1)&&!escStep(1)&&(SV.opt.q||'auto')==='auto'){
      if(med>B*1.6&&QL.lvl!=='baja'){(QL.ban||(QL.ban={}))[QL.lvl]=true;   /* no se vuelve a subir a un nivel del que hubo que bajar */
        if(QL.lvl==='ultra'){QL.lvl='alta';applyQuality()}else if(QL.lvl==='alta'){QL.lvl='media';QL.rs=.85;applyQuality()}else if(QL.lvl==='media'){QL.lvl='baja';QL.rs=.8;applyQuality()}QL.cool=8;QL.win.length=0}
      /* iPad/iPhone muy calientes o antiguos: 30 fps estables en vez de 40 a saltos */
      else if(APL&&QL.lvl==='baja'&&med>B*1.25){QL.cap30=true;QL.win.length=0}}}
  /* al recuperar se devuelve primero la resolución (lo que más se nota) y luego el detalle */
  if(QL.fast>6&&QL.cool<=0&&(QL.rs<QL.max-1e-6||QL.det>0)){QL.fast=0;QL.cool=8;if(QL.rs<QL.max-1e-6)escStep(-1);else detStep(-1)}
  /* con resolución y detalle completos y 20 s de margen sostenido, sube un nivel: como mucho uno por encima del
     detectado y nunca a uno del que ya tuvo que bajar en esta sesión */
  else if(QL.fast>20&&QL.cool<=0&&!APL&&(SV.opt.q||'auto')==='auto'&&QL.rs>=QL.max-1e-6&&!QL.det){
    const i=HW_ORD.indexOf(QL.lvl),cap=Math.min(3,HW_ORD.indexOf(HW.tier||'alta')+1),nx=HW_ORD[i+1];
    if(i>=0&&i<cap&&nx&&!(QL.ban&&QL.ban[nx])){QL.lvl=nx;QL.fast=0;QL.cool=10;QL.win.length=0;applyQuality()}}
}
/* ---------------- escena, cámara, luces, post-proceso ---------------- */
function initRender(){
  if(!GLOK)return;
  SCENE=new THREE.Scene();TSCENE=new THREE.Scene();
  CAM=new THREE.PerspectiveCamera(54,16/9,.08,600);
  SUN=new THREE.DirectionalLight(0xffffff,3);SUN.castShadow=true;SUN.shadow.mapSize.set(2048,2048);SUN.shadow.bias=-.0004;SUN.shadow.normalBias=.03;SUN.shadow.radius=3;
  const sc=SUN.shadow.camera;sc.left=-15;sc.right=15;sc.top=15;sc.bottom=-15;sc.near=.5;sc.far=80;
  HEMI=new THREE.HemisphereLight(0xbfd8ff,0x40301c,.25);
  R3.lights=[];for(let i=0;i<(APL?APL.lights:6);i++){const l=new THREE.PointLight(0xffaa55,0,7,1.6);R3.lights.push(l)}
  for(const s of [SCENE,TSCENE]){}
  SCENE.add(SUN,SUN.target,HEMI);for(const l of R3.lights)SCENE.add(l);
  /* la profundidad de la escena queda en una textura: la oclusión ambiental la reutiliza en vez de volver a dibujar
     toda la escena una segunda vez (cada búfer del compositor tiene la suya, así nunca se lee y escribe la misma) */
  {const rt=new THREE.WebGLRenderTarget(960,540,{type:THREE.HalfFloatType});if(!APL)rt.depthTexture=new THREE.DepthTexture(960,540);COMP=new THREE.EffectComposer(RN,rt)}
  PASSES.render=new THREE.RenderPass(SCENE,CAM);COMP.addPass(PASSES.render);
  if(!APL)try{PASSES.ao=new THREE.GTAOPass(SCENE,CAM,960,540);PASSES.ao.blendIntensity=1;if(PASSES.ao.updateGtaoMaterial)PASSES.ao.updateGtaoMaterial({radius:.5,distanceExponent:1.6,thickness:1.2,scale:1.15,samples:12});
    /* los sprites y efectos aditivos no deben generar oclusión (evita rectángulos oscuros al cargar la espada) */
    PASSES.ao._overrideVisibility=function(){const cache=this._visibilityCache;this.scene.traverse(o=>{if(!o.visible)return;const m=o.material;if(o.isPoints||o.isLine||o.isLine2||o.isSprite||(m&&!Array.isArray(m)&&((m.transparent&&m.depthWrite===false)||m.blending===THREE.AdditiveBlending))){o.visible=false;cache.push(o)}})};
    if(COMP.renderTarget1.depthTexture&&COMP.renderTarget2.depthTexture&&COMP.renderTarget1.depthTexture!==COMP.renderTarget2.depthTexture)PASSES.ao.setGBuffer(COMP.renderTarget1.depthTexture);
    COMP.addPass(PASSES.ao)}catch(e){console.warn('GTAO',e);PASSES.ao=null}
  PASSES.san=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);if(any(isnan(c))||any(isinf(c)))c=vec4(0.,0.,0.,1.);gl_FragColor=vec4(min(c.rgb,vec3(64.)),c.a);}'});COMP.addPass(PASSES.san);
  /* profundidad de campo cinematográfica (solo en cinemáticas) */
  if(!APL)try{PASSES.dof=new THREE.BokehPass(SCENE,CAM,{focus:3,aperture:.0007,maxblur:.008});PASSES.dof.enabled=false;const r0=PASSES.dof.render.bind(PASSES.dof);
    PASSES.dof.render=function(a,b,c,d,e){const hid=[];this.scene.traverse(o=>{if(!o.visible)return;const m=o.material;if(o.isPoints||o.isLine||o.isSprite||(m&&!Array.isArray(m)&&((m.transparent&&m.depthWrite===false)||m.blending===THREE.AdditiveBlending))){o.visible=false;hid.push(o)}});try{r0(a,b,c,d,e)}finally{for(const o of hid)o.visible=true}};
    COMP.addPass(PASSES.dof)}catch(e){console.warn('DOF',e);PASSES.dof=null}
  PASSES.rays=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null},uSun:{value:new THREE.Vector2(.5,.5)},uK:{value:0},uCol:{value:new V3(1,.9,.7)},uN:{value:20}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 uSun;uniform float uK;uniform vec3 uCol;uniform int uN;varying vec2 vUv;
void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 d=uSun-vUv;float dist=length(d*vec2(1.78,1.));float fn=float(uN);d*=.9/fn;
 float j=fract(sin(dot(vUv,vec2(12.9898,78.233)))*43758.5453);vec2 p=vUv+d*j;vec3 acc=vec3(0.);float w=1.,ws=0.;
 for(int i=0;i<26;i++){if(i>=uN)break;p+=d;vec3 s=min(texture2D(tDiffuse,clamp(p,.001,.999)).rgb,vec3(7.));float l=max(max(s.r,s.g),s.b);acc+=s*smoothstep(1.25,3.2,l)*w;ws+=w;w*=.95;}
 gl_FragColor=vec4(c.rgb+min(acc/ws*uK*uCol/(1.+dist*dist*2.2),vec3(.6)),c.a);}`});PASSES.rays.enabled=false;COMP.addPass(PASSES.rays);
  PASSES.bloom=new THREE.UnrealBloomPass(new THREE.Vector2(480,270),.4,.55,1.5);COMP.addPass(PASSES.bloom);
  /* iPad/iPhone: el brillo se calcula a la mitad de resolución (se nota igual, cuesta una cuarta parte) */
  if(APL){const bs=PASSES.bloom.setSize.bind(PASSES.bloom);PASSES.bloom.setSize=(w,h)=>bs(Math.max(64,w>>1),Math.max(36,h>>1))}
  PASSES.out=new THREE.OutputPass();COMP.addPass(PASSES.out);
  PASSES.grade=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null},uTS:{value:new V3(1,1,1)},uTH:{value:new V3(1,1,1)},uSat:{value:1},uCon:{value:1},uVig:{value:.5},uAb:{value:0},uShock:{value:new THREE.Vector4()},uTime:{value:0},uSlow:{value:0},uAsp:{value:16/9},uGrain:{value:.02}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D tDiffuse;uniform vec3 uTS,uTH;uniform float uSat,uCon,uVig,uAb,uTime,uSlow,uAsp,uGrain;uniform vec4 uShock;varying vec2 vUv;
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 uv=vUv;if(uShock.w>0.){vec2 d=uv-uShock.xy;d.x*=uAsp;float r=length(d);float rq=(r-uShock.z)*16.;float ring=exp(-rq*rq);uv-=d/(r+.0001)*ring*uShock.w*.03*vec2(1./uAsp,1.);}
vec2 cd=uv-.5;float k=(uAb+uSlow*.012)*dot(cd,cd)*4.;vec3 c=vec3(texture2D(tDiffuse,uv-cd*k).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv+cd*k).b);
float l=dot(c,vec3(.299,.587,.114));c*=mix(uTS,uTH,smoothstep(.1,.85,l));l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,uSat*(1.-uSlow*.5));c=(c-.5)*uCon+.5;c=mix(c,c*vec3(.85,.95,1.15),uSlow*.6);
float v=smoothstep(1.,.3,length(cd*vec2(1.,.85))*1.25);c*=mix(1.,v,uVig);c+=(hs(uv*1000.+uTime*61.)-.5)*uGrain;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`});
  COMP.addPass(PASSES.grade);
  if(!APL)try{PASSES.smaa=new THREE.SMAAPass(960,540);COMP.addPass(PASSES.smaa)}catch(e){PASSES.smaa=null}
  /* reescalado con nitidez adaptativa al contraste (último paso: se dibuja a la resolución de la pantalla) */
  PASSES.up=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null},uPx:{value:new THREE.Vector2(1/960,1/540)},uS:{value:.5}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 uPx;uniform float uS;varying vec2 vUv;
void main(){vec3 e=texture2D(tDiffuse,vUv).rgb,b=texture2D(tDiffuse,vUv-vec2(0.,uPx.y)).rgb,h=texture2D(tDiffuse,vUv+vec2(0.,uPx.y)).rgb,d=texture2D(tDiffuse,vUv-vec2(uPx.x,0.)).rgb,f=texture2D(tDiffuse,vUv+vec2(uPx.x,0.)).rgb;
 vec3 mn=min(e,min(min(b,d),min(f,h))),mx=max(e,max(max(b,d),max(f,h)));vec3 amp=sqrt(clamp(min(mn,2.-mx)/max(mx,vec3(.0001)),0.,1.));
 vec3 w=-amp*mix(.125,.2,uS);gl_FragColor=vec4(clamp((b*w+d*w+f*w+h*w+e)/(1.+4.*w),0.,1.),1.);}`});
  PASSES.up.enabled=false;COMP.addPass(PASSES.up);
  loadAssets();
}
let LASTSZ='',LASTCV='';
function resizeRender(){
  const FW=Math.max(320,R3W||960),FH=Math.max(180,R3H||540),W=Math.max(320,Math.round(FW*QL.rs)),H=Math.max(180,Math.round(FH*QL.rs)),up=QL.post&&!!PASSES.up&&W<FW;
  /* con post-proceso, el lienzo queda a resolución completa y solo la escena interna se escala */
  const cw=up?FW:W,ch=up?FH:H,kc=cw+'x'+ch;if(kc!==LASTCV){LASTCV=kc;RN.setSize(cw,ch,false);gcv.style.width='100%';gcv.style.height='100%'}
  if(PASSES.up){PASSES.up.enabled=up;if(up){PASSES.up.uniforms.uPx.value.set(1/W,1/H);PASSES.up.uniforms.uS.value=clamp((1-QL.rs)/.4,0,1)}}
  const k=W+'x'+H;if(k===LASTSZ)return;LASTSZ=k;COMP.setSize(W,H);if(PASSES.ao)PASSES.ao.setSize(W,H);
}
function applySceneEnv(scene,E){
  const env=R3.env[E.hdr],bg=R3.hdr[E.hdr];if(!env)ensureHdr(E.hdr);   /* si aún no está, se pide; el fotograma que lo detecte lo aplicará */
  scene.environment=env||null;scene.background=bg||new THREE.Color(E.fog);scene.backgroundIntensity=E.bgI;scene.environmentIntensity=E.envI;scene.backgroundBlurriness=E.out==='none'||E.out==='void'?.35:0;
  scene.fog=new THREE.FogExp2(col3(E.fog),E.fd);
  RN.toneMappingExposure=E.exp;
  if(scene===SCENE){SUN.color.copy(col3(E.sunC));SUN.intensity=E.sunI;HEMI.intensity=.15}
}
function renderFrame(scene,o){
  o=o||{};resizeRender();
  WINDU.uTime.value=tt;
  const E=ENV,g=PASSES.grade.uniforms;
  g.uTS.value.set(...(E.tS||WH));g.uTH.value.set(...(E.tH||WH));g.uSat.value=E.sat||1;g.uCon.value=E.con||1;g.uVig.value=SV.opt.fx?.55:0;g.uTime.value=tt%100;g.uSlow.value=o.slow||0;g.uAb.value=o.ab||0;g.uGrain.value=SV.opt.fx?.018:0;
  const sk=o.shock;g.uShock.value.set(sk?sk[0]:0,sk?sk[1]:0,sk?sk[2]:0,sk?sk[3]:0);
  PASSES.bloom.strength=(E.bloom||.4)*(o.bloomK||1);
  PASSES.render.scene=scene;if(PASSES.ao){PASSES.ao.scene=scene;PASSES.ao.enabled=QL.post&&(QL.ao||(state==='cine'&&QL.lvl!=='baja'))}
  if(PASSES.smaa)PASSES.smaa.enabled=QL.post;
  if(PASSES.dof){const on=!!o.dof&&QL.post&&QL.lvl!=='baja';PASSES.dof.enabled=on;if(on){PASSES.dof.scene=scene;const u=PASSES.dof.uniforms;u.focus.value=o.dof.focus;u.aperture.value=o.dof.ap||.0007;u.maxblur.value=o.dof.max||.008}}
  if(PASSES.rays){const r=o.rays,on=!!r&&QL.post&&QL.lvl!=='baja'&&(!APL||APL.rays);PASSES.rays.enabled=on;if(on){const u=PASSES.rays.uniforms;u.uSun.value.set(r.x,r.y);u.uK.value=r.k;u.uCol.value.set(r.c[0],r.c[1],r.c[2]);u.uN.value=APL?10:QL.lvl==='alta'?22:13}}
  /* iPad/iPhone: el mapa de sombras se redibuja en fotogramas alternos (la mitad de trabajo, sin desajustes) */
  if(APL||QL.det>=2){RN.shadowMap.autoUpdate=false;RT.shF=(RT.shF||0)+1;RN.shadowMap.needsUpdate=(RT.shF&1)===1||!!o.shNow||!!QL.cap30}else RN.shadowMap.autoUpdate=true;
  terPre(scene);try{if(QL.post)compRender();else{RN.setRenderTarget(null);RN.render(scene,CAM)}}finally{terPost()}
}
function setCam(cam){
  const tg=typeof gH==='function'?gH(cam.c[0],cam.c[2]):0,cy=cam.c[1]+tg;let ey=Math.max(cam.e[1]+tg,(tg||cam.e[1]!==undefined)&&typeof gH==='function'?gH(cam.e[0],cam.e[2])+.5:-99);
  /* si una colina tapa la vista, la cámara sube por encima */
  if(tg||(typeof terOn==='function'&&terOn()))for(let t=.15;t<=1;t+=.17){const px=cam.c[0]+(cam.e[0]-cam.c[0])*t,pz=cam.c[2]+(cam.e[2]-cam.c[2])*t,need=gH(px,pz)+.7,ly=cy+(ey-cy)*t;if(need>ly)ey=cy+(need-cy)/t}
  CAM.position.set(cam.e[0],ey,cam.e[2]);CAM.lookAt(cam.c[0],cam.c[1]+tg,cam.c[2]);
  const f=(cam.fov||.95)*180/PI;if(Math.abs(CAM.fov-f)>.01){CAM.fov=f;CAM.updateProjectionMatrix()}
  CAM.updateMatrixWorld();CAME=cam.e;
}
function proj(x,y,z){if(!CAM)return null;TV.set(x,y+gH(x,z),z).project(CAM);if(TV.z>1||TV.z<-1)return null;return[(TV.x*.5+.5)*960,(1-(TV.y*.5+.5))*540]}
/* ============================ ESCENARIOS ============================ */
const GLSL_NOISE=`float r3h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float r3n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r3h(i),r3h(i+vec2(1,0)),f.x),mix(r3h(i+vec2(0,1)),r3h(i+vec2(1,1)),f.x),f.y);}
float r3f(vec2 p){return r3n(p)*.5+r3n(p*2.03+3.1)*.28+r3n(p*4.3+7.7)*.14+r3n(p*8.9+1.3)*.08;}`;
/* suelo mojado por la lluvia (solo el Valle): uWet = cuánto se ha empapado (tarda en secarse), uRainR = lluvia ahora (ondas en los charcos) */
const WETU={uWet:{value:0},uRainR:{value:0}};
/* charcos y suelo mojado, común al suelo de los niveles y al terreno: oscurece, da brillo y alisa el relieve en los charcos,
   con ondas de gotas mientras llueve. Solo trabaja si hay humedad (rama uniforme, sin coste con el suelo seco). */
const GLSL_WET=`vec2 wetRip(vec2 p,float t){vec2 id=floor(p),f=fract(p);float h=r3h(id);vec2 c=vec2(r3h(id+1.7),r3h(id+5.3))*.5+.25;
  float ph=fract(t*.8+h),R=ph*.2,w=1.-ph;vec2 d=f-c;float r=length(d),x=(r-R)*30.,s=-2.*x*30.*exp(-x*x)*w;return r>1e-4?d/r*s*.01:vec2(0.);}
float wetPud(vec2 xz,float wet){return smoothstep(.57,.67,r3f(xz*.21+1.7))*smoothstep(.3,.8,wet);}`;
const FLOORU={uPond:{value:[new V3(-99,-99,0),new V3(-99,-99,0)]},uTime:WINDU.uTime,uWet:WETU.uWet,uRainR:WETU.uRainR};
/* suelo con mezcla de texturas en espacio de mundo, estanques con cáusticas y efectos por estilo */
function floorMat(kind,opts){
  const T2=R3.tex,o=opts||{};let m;
  const rp=(t,s)=>{if(!t)return null;const c=t.clone();c.repeat.set(s,s);c.needsUpdate=true;return c};
  if(kind==='grass')m=new THREE.MeshStandardMaterial({map:rp(T2.grass,o.rep||1),normalMap:rp(T2.grass_n,(o.rep||1)*4),roughness:.95,normalScale:new THREE.Vector2(.8,.8)});
  else if(kind==='ground')m=new THREE.MeshStandardMaterial({map:rp(T2.ground,o.rep||1),normalMap:rp(T2.ground_n,o.rep||1),roughness:.95,color:col3(o.tint||'#ffffff')});
  else if(kind==='sand')m=new THREE.MeshStandardMaterial({map:rp(T2.sand||T2.ground,(o.rep||1)*.7),normalMap:rp(T2.ground_n,o.rep||1),normalScale:new THREE.Vector2(.6,.6),roughness:.96,color:col3(o.tint||'#ffffff')});
  else if(kind==='cobble')m=new THREE.MeshStandardMaterial({map:rp(T2.cobble||T2.floor,(o.rep||1)*.8),normalMap:rp(T2.cobble_n||T2.floor_n,(o.rep||1)*.8),normalScale:new THREE.Vector2(1.2,1.2),roughness:.88,color:col3(o.tint||'#ffffff')});
  else if(kind==='wood')m=new THREE.MeshStandardMaterial({map:rp(T2.wood,o.rep||1),bumpMap:rp(T2.wood_b,o.rep||1),roughnessMap:rp(T2.wood_r,o.rep||1),bumpScale:.015});
  else if(kind==='brick')m=new THREE.MeshStandardMaterial({map:rp(T2.brick,o.rep||1),bumpMap:rp(T2.brick_b,o.rep||1),bumpScale:.03,roughness:.88});
  else if(kind==='tiles'||kind==='marble')m=new THREE.MeshStandardMaterial({map:rp(T2.floor,o.rep||1),normalMap:rp(T2.floor_n,o.rep||1),roughness:kind==='marble'?.3:.38,color:col3(o.tint||'#ffffff').multiplyScalar(.82),envMapIntensity:.55});
  else if(kind==='tech')m=new THREE.MeshStandardMaterial({color:0x0e1622,metalness:.8,roughness:.32,normalMap:rp(T2.floor_n,o.rep||1),normalScale:new THREE.Vector2(.4,.4)});
  else m=new THREE.MeshStandardMaterial({color:col3(o.tint||'#18101f'),metalness:.25,roughness:.1,normalMap:rp(T2.floor_n,o.rep||1),normalScale:new THREE.Vector2(.25,.25),envMapIntensity:1.4});
  const acc=col3(o.acc||'#ffffff'),mix2=kind==='grass'?.8:kind==='ground'?.55:kind==='cobble'?.35:kind==='sand'?.0:0,second=kind==='grass'?(T2.dirt||T2.ground):kind==='cobble'?(T2.dirt||T2.ground):T2.grass;
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,FLOORU);sh.uniforms.uSecond={value:second};sh.uniforms.uCaus={value:T2.caustic};sh.uniforms.uAcc={value:acc};
    sh.vertexShader='varying vec3 vWp;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader='varying vec3 vWp;uniform vec3 uPond[2];uniform float uTime,uWet,uRainR;uniform sampler2D uSecond,uCaus;uniform vec3 uAcc;\n'+GLSL_NOISE+'\n'+GLSL_WET+'\n'+sh.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
${mix2>0?`{float k=smoothstep(.56,.76,r3f(vWp.xz*.16+5.3))*${mix2.toFixed(2)};vec3 s2=texture2D(uSecond,vWp.xz*.33).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,s2*${kind==='grass'?'.9':'1.1'},k);}
diffuseColor.rgb*=.86+.28*r3f(vWp.xz*.5);`:''}
float pondK=0.;for(int i=0;i<2;i++){float pd=length(vWp.xz-uPond[i].xy)-uPond[i].z;float wt=1.-smoothstep(-.1,.45,pd);diffuseColor.rgb*=1.-wt*.45;float iw=1.-smoothstep(-.2,0.,pd);pondK=max(pondK,iw*clamp(-pd/max(uPond[i].z,.1)*1.5+.4,0.,1.));}
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.07,.06),pondK*.85);
float wetK=0.,pud=0.;if(uWet>.001){wetK=uWet*(1.-pondK);pud=wetK*wetPud(vWp.xz,uWet);diffuseColor.rgb*=1.-.33*wetK;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.5,pud);}`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
if(wetK>0.){roughnessFactor=mix(roughnessFactor,.3,wetK*.85);roughnessFactor=mix(roughnessFactor,.04,pud);}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(pud>.01){vec2 g=vec2(0.);if(uRainR>.01)g=(wetRip(vWp.xz*2.2,uTime)+wetRip(vWp.xz*2.9+11.,uTime*1.13+.5))*uRainR;
  vec3 nV=normalize((viewMatrix*vec4(normalize(vec3(-g.x,1.,-g.y)),0.)).xyz);normal=normalize(mix(normal,nV,pud*.92));}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
if(pondK>0.){float c1=texture2D(uCaus,vWp.xz*.35+vec2(uTime*.03,uTime*.02)).r,c2=texture2D(uCaus,vWp.xz*.27-vec2(uTime*.025,-uTime*.018)).r;totalEmissiveRadiance+=vec3(.5,.9,1.)*pow(min(c1,c2),1.5)*pondK*1.4;}
${kind==='tech'?`{vec2 g=abs(fract(vWp.xz)-.5);float ln=smoothstep(.475,.495,max(g.x,g.y));float pl=.5+.5*sin(uTime*2.+floor(vWp.x)*1.7+floor(vWp.z)*.9);float fl=smoothstep(.92,1.,fract(vWp.x*.125+vWp.z*.0625-uTime*.3));totalEmissiveRadiance+=uAcc*ln*(.25+pl*.5+fl*2.);}`:''}
${kind==='obsidian'?`{float c=abs(r3n(vWp.xz*1.3)-.5)+abs(r3n(vWp.xz*2.9+4.)-.5)*.5;float cr=(1.-smoothstep(0.,.022,c))*smoothstep(.3,.55,r3f(vWp.xz*.5));totalEmissiveRadiance+=uAcc*cr*(1.2+.6*sin(uTime*2.+vWp.x*.7));}`:''}
${kind==='marble'?`{float w=r3f(vWp.xz*.45);float vn=(1.-smoothstep(0.,.02,abs(sin(vWp.x*.55+vWp.z*.32+w*5.))))*smoothstep(.35,.6,r3f(vWp.xz*.3+4.));diffuseColor.rgb=mix(diffuseColor.rgb,uAcc*.9,vn*.7);}`:''}`);
  };
  m.customProgramCacheKey=()=>'floor2_'+kind;
  return m;
}
function precompile(){warmScene()}
function trackGeo(g){(R3.disp||(R3.disp=[])).push(g);return g}
function clearLevel(){
  if(R3.lvGroup){SCENE.remove(R3.lvGroup);R3.lvGroup.traverse(o=>{if(o.isMesh&&o.material&&o.material.userData.lv)o.material.dispose()})}
  for(const g of R3.disp||[])g.dispose();R3.disp=[];
  for(const [k,v] of R3.vis)if(v.obj&&v.obj.parent)v.obj.parent.remove(v.obj);R3.vis.clear();
  R3.birds=[];R3.fires=[];R3.door=null;R3.ponds=[];R3.cutGrass=null;
}
function inst(geo,mat,list,opts){
  const n=list.length;if(!n)return opts&&opts.nullable?null:new THREE.Group();const im=new THREE.InstancedMesh(geo,mat,n),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new V3(),S=new V3();
  list.forEach((t,i)=>{P.set(t[0],t[1],t[2]);E.set(t[6]||0,t[7]||0,t[8]||0);Q.setFromEuler(E);S.set(t[3],t[4],t[5]);M.compose(P,Q,S);im.setMatrixAt(i,M);if(t[9])im.setColorAt(i,t[9])});
  im.castShadow=!(opts&&opts.noCast);im.receiveShadow=true;if(opts&&opts.noShadow){im.castShadow=false}
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.computeBoundingSphere();return im;
}
/* instancias por bloques espaciales: así la cámara y las sombras descartan lo que no se ve */
function instC(geo,mat,list,opts,cs){
  cs=cs||16;const g=new THREE.Group(),B=new Map();
  for(const t of list){const k=Math.floor(t[0]/cs)+','+Math.floor(t[2]/cs);let a=B.get(k);if(!a)B.set(k,a=[]);a.push(t)}
  for(const a of B.values()){const m=inst(geo,mat,a,opts);if(m)g.add(m)}
  return g;
}
function rockGeo(seed,det){
  const g=new THREE.IcosahedronGeometry(1,APL?Math.min(det||4,2):(det||4)),p=g.attributes.position;
  for(let i=0;i<p.count;i++){TV.fromBufferAttribute(p,i);const n=TV.clone().normalize();const d=1+(fbm2(n.x*1.6+seed,n.y*1.6+n.z*1.3+seed*.7)-.5)*.7+(vn(n.x*6+seed,n.z*6+n.y*4)-.5)*.12;TV.copy(n).multiplyScalar(d);if(TV.y<-.35)TV.y=-.35+(TV.y+.35)*.2;p.setXYZ(i,TV.x,TV.y,TV.z)}
  g.computeVertexNormals();fixN(g);return trackGeo(g);
}
function logGeo(len,r,seed){
  const g=new THREE.CylinderGeometry(r,r,len,18,Math.max(4,Math.round(len*4)),true),p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),t=y/len+.5,end=Math.min(t,1-t)<.04?.85:1;const k=(1+(vn(t*len*1.6+seed,a*1.3+seed)-.5)*.35+(vn(t*len*.5+seed*2,3)-.5)*.25)*end;p.setXYZ(i,x*k,y,z*k);uv.setXY(i,uv.getX(i)*2,uv.getY(i)*len*.8)}
  g.computeVertexNormals();fixN(g);return trackGeo(g);
}
function wallRuns(){
  const R=[],w=G.w,h=G.h,g=G.grid;
  for(let y=0;y<h;y++){let s=-1;for(let x=0;x<=w;x++){const on=x<w&&g[y][x]===1&&(y===0||y===h-1);if(on&&s<0)s=x;if(!on&&s>=0){if(x-s>=2)R.push({h:1,a:s,b:x,c:y});s=-1}}}
  for(let x=0;x<w;x++){let s=-1;for(let y=0;y<=h;y++){const on=y<h&&g[y][x]===1&&(x===0||x===w-1);if(on&&s<0)s=y;if(!on&&s>=0){if(y-s>=2)R.push({h:0,a:s,b:y,c:x});s=-1}}}
  return R;
}
function buildStatic(){
  if(!GLOK)return;
  const L=G.L,E=setEnv(L.th||'nature');
  if(!R3.ready){R3.pending=true;return}
  R3.pending=false;clearLevel();
  const grp=new THREE.Group();R3.lvGroup=grp;SCENE.add(grp);applySceneEnv(SCENE,E);
  if(L.world){buildWorld(grp,E);return}
  G.torches=[];if(E.wall==='roots')choosePonds();else G.ponds=[];
  const w=G.w,h=G.h,pal=L.pal,R=rng(4242+G.lvl*97),T2=R3.tex;
  /* --- suelo de la arena --- */
  const fk=E.floor,rep={sand:w/3,cobble:w/2.6,grass:w/3.2,ground:w/3,wood:w/2.5,brick:w/2.2,tiles:w/4,marble:w/4,tech:w/4,obsidian:w/4}[fk]||w/3;
  const fm=floorMat(fk,{rep:rep*(w+70)/w,tint:E.floorTint?E.floorTint:fk==='marble'?'#e8dcc4':fk==='obsidian'?mixc(pal.f2,'#000000',.4):(L.th==='market'?'#5a8a8a':L.th==='rooftop'?'#9a9098':'#ffffff'),acc:E.acc});fm.userData.lv=1;
  const fg=trackGeo(new THREE.PlaneGeometry(w+70,h+70,1,1));fg.rotateX(-PI/2);const floor=new THREE.Mesh(fg,fm);floor.position.set(w/2,-.005,h/2);floor.receiveShadow=true;grp.add(floor);
  /* --- muros --- */
  const runs=wallRuns(),stone=[],caps=[],strips=[],logs=[];
  if(E.wall==='roots'){
    for(const r of runs){const len=r.b-r.a,seed=r.a*7+r.c*13+(r.h?0:50);
      const lg=logGeo(len+.3,.46,seed),m=new THREE.Mesh(lg,MT.bark);m.castShadow=m.receiveShadow=true;
      if(r.h){m.rotation.z=PI/2;m.position.set((r.a+r.b)/2,.58,r.c+.5)}else{m.rotation.x=PI/2;m.position.set(r.c+.5,.58,(r.a+r.b)/2)}grp.add(m);
      for(let k=r.a;k<r.b-1;k+=3+((k*7)%2)){const l2=Math.min(2.6,r.b-k-.2),g2=logGeo(l2,.26,seed+k),m2=new THREE.Mesh(g2,MT.bark);m2.castShadow=true;m2.receiveShadow=true;
        if(r.h){m2.rotation.z=PI/2+(hh(k,seed)-.5)*.15;m2.position.set(k+l2/2+.2,1.12,r.c+.5+(hh(seed,k)-.5)*.15)}else{m2.rotation.x=PI/2;m2.rotation.z=(hh(k,seed)-.5)*.15;m2.position.set(r.c+.5+(hh(seed,k)-.5)*.15,1.12,k+l2/2+.2)}grp.add(m2)}
    }
    const moss=[],rocks=[],ivy=[],shroom=[];
    for(let ty=0;ty<h;ty++)for(let tx=0;tx<w;tx++){if(G.grid[ty][tx]!==1)continue;const s=hh(tx*7,ty*13);
      if(s>.4)moss.push([tx+.5+(s-.5)*.5,.98,ty+.5,.42,.12,.42,0,s*6,0]);
      rocks.push([tx+.5,.05,ty+.5,.5+s*.15,.32,.5+s*.1,0,s*6,0]);
      for(let k=0;k<3;k++){const sd=k%2?1:-1,hz=ty===0||ty===h-1,ox=hz?hh(tx,k)*.9+.05:.5+sd*.48,oz=hz?.5+sd*.48:hh(ty,k)*.9+.05;if(hh(tx+k,ty*3)<.55)ivy.push([tx+ox,.62,ty+oz,.5,1.0,.5,0,hz?(sd>0?0:PI):(sd>0?PI/2:-PI/2),0])}
      if(s<.25)for(let k=0;k<3;k++)shroom.push([tx+.3+k*.18,0,ty+(ty===0?1.02:ty===h-1?-.02:.5),.7+hh(k,tx)*.6,.7+hh(k,ty)*.6,.7+hh(k,tx)*.6,0,0,0])}
    const ig=trackGeo(new THREE.SphereGeometry(1,16,10));grp.add(inst(ig,MT.moss,moss));
    grp.add(inst(rockGeo(3,3),MT.rock,rocks));
    const pg=trackGeo(new THREE.PlaneGeometry(1,1));grp.add(inst(pg,MT.leaf,ivy,{noCast:true}));
    const sg=trackGeo(new THREE.CylinderGeometry(.02,.025,.1,6));sg.translate(0,.05,0);const cg=trackGeo(new THREE.SphereGeometry(.07,10,6,0,PI*2,0,PI/2));cg.translate(0,.09,0);
    const cm=new THREE.MeshStandardMaterial({color:0xf0e0c4,roughness:.7}),cm2=new THREE.MeshStandardMaterial({color:0xe08a50,roughness:.55});cm.userData.lv=cm2.userData.lv=1;
    grp.add(inst(sg,cm,shroom,{noCast:true}));grp.add(inst(cg,cm2,shroom,{noCast:true}));
  }else{
    const metal=E.wall==='metal',brick=E.wall==='brick';
    for(let ty=0;ty<h;ty++)for(let tx=0;tx<w;tx++){
      if(G.grid[ty][tx]!==1)continue;const s=hh(tx,ty),hz=ty===0||ty===h-1;
      if(metal){stone.push([tx+.5,.6,ty+.5,.96,1.2,.96,0,0,0]);caps.push([tx+.5,1.24,ty+.5,1.04,.12,1.04,0,0,0]);strips.push([tx+.5,.58,ty+.5,1.01,.05,1.01,0,0,0])}
      else{for(let r=0;r<3;r++){const y0=.06+r*.38,sp=.35+hh(tx*3+r,ty*5)*.3;for(let k=0;k<2;k++){const a=k?sp:0,b=k?1:sp,c=new THREE.Color().setScalar(.82+hh(tx*7+k,ty*11+r)*.3);
          if(hz)stone.push([tx+(a+b)/2,y0+.19,ty+.5,b-a-.03,.36,.9,0,0,0,c]);else stone.push([tx+.5,y0+.19,ty+(a+b)/2,.9,.36,b-a-.03,0,0,0,c])}}
        caps.push([tx+.5,1.22,ty+.5,1.08,.14,1.08,0,0,0]);if((tx+ty)&1)caps.push([tx+.5,1.42,ty+.5,.72,.28,.72,0,0,0])}
    }
    const bg=trackGeo(new THREE.RoundedBoxGeometry(1,1,1,3,.06));
    let wm;if(metal)wm=MT.darkMetal;else if(brick)wm=MT.brick;else{wm=MT.rock.clone();wm.color=col3(E.stoneTint||pal.wall);wm.userData.lv=1}
    grp.add(inst(bg,wm,stone));
    let cm=metal?MT.metal:wm;grp.add(inst(bg,cm,caps));
    if(strips.length){const sm=new THREE.MeshBasicMaterial({color:col3(E.acc).multiplyScalar(2.2),toneMapped:false});sm.userData.lv=1;grp.add(inst(trackGeo(new THREE.BoxGeometry(1,1,1)),sm,strips,{noShadow:true}))}
  }
  buildObstacles(grp,E,L,pal);
  buildTorches(grp,E);
  buildVegetation(grp,E,L);
  buildOutside(grp,E,L,pal,R);
  buildDoor(grp,E,L);
  buildPondMeshes(grp);
  precompile();lodBuild(grp);
  FLOORU.uPond.value.forEach((v,i)=>{const p=G.ponds[i];if(p)v.set(p.x,p.z,p.r);else v.set(-99,-99,0)});
}
function buildObstacles(grp,E,L,pal,lst){
  const list=lst||[];if(!lst)for(let ty=0;ty<G.h;ty++)for(let tx=0;tx<G.w;tx++)if(G.grid[ty][tx]===2)list.push([tx,ty,hh(tx*31,ty*17)]);
  if(!list.length)return;const st=E.obst,bg=trackGeo(new THREE.RoundedBoxGeometry(1,1,1,2,.04));
  if(st==='rock'){const vars=[0,1,2,3].map(k=>({g:rockGeo(k*11+1,4),l:[]}));for(const [x,y,s] of list){const hh2=.7+s*.5;vars[(s*4)|0].l.push([x+.5,hh2*.42,y+.5,.5,hh2*.6,.5,0,s*9,0]);if(s>.5)vars[(s*7|0)%4].l.push([x+.18+s*.2,.12,y+.8,.2,.18,.18,0,s*5,0])}for(const v of vars){const m=inst(v.g,MT.rock,v.l);if(m)grp.add(m)}}
  else if(st==='server'){const b=[],led=[];for(const [x,y] of list){b.push([x+.5,.75,y+.5,.84,1.5,.8,0,0,0]);for(let i=0;i<7;i++)for(const sd of [-1,1])led.push([x+.3+hh(i,x)*.25,.2+i*.18,y+.5+sd*.405,.18+hh(x,i)*.25,.025,.012,0,0,0,hh(x+i,y)<.2?new THREE.Color(3,.4,.6):col3(E.acc).multiplyScalar(2.5)])}grp.add(inst(bg,MT.darkMetal,b));const lm=new THREE.MeshBasicMaterial({toneMapped:false});lm.userData.lv=1;grp.add(inst(trackGeo(new THREE.BoxGeometry(1,1,1)),lm,led,{noShadow:true}))}
  else if(st==='shelf'){const b=[],bk=[];const bc=['#8a2a2a','#2a4a7a','#2a6a3a','#7a6a2a','#5a2a6a','#a85a2a','#d8c8a0'];for(const [x,y] of list){b.push([x+.5,.8,y+.5,.9,1.6,.55,0,0,0]);for(let r=0;r<4;r++){let xx=x+.1;while(xx<x+.88){const bw=.05+hh(xx*50,r+y)*.06,bh=.22+hh(xx*30,r*3+x)*.1;for(const zz of [y+.2,y+.8])bk.push([xx+bw/2,.08+r*.37+bh/2,zz,bw,bh,.14,0,0,0,col3(bc[(hh(xx*70,r)*7)|0])]);xx+=bw+.012}}}grp.add(inst(bg,MT.wood,b));const bm=new THREE.MeshStandardMaterial({roughness:.75});bm.userData.lv=1;grp.add(inst(trackGeo(new THREE.BoxGeometry(1,1,1)),bm,bk))}
  else if(st==='desk'){const top=[],leg=[],mon=[],scr=[];for(const [x,y] of list){top.push([x+.5,.66,y+.5,.88,.06,.76,0,0,0]);for(const p of [[.12,.18],[.88,.18],[.12,.82],[.88,.82]])leg.push([x+p[0],.33,y+p[1],.05,.66,.05,0,0,0]);mon.push([x+.38,.95,y+.5,.05,.34,.58,0,0,0]);scr.push([x+.41,.95,y+.5,.01,.3,.54,0,0,0])}
    grp.add(inst(bg,MT.wood,top));grp.add(inst(bg,MT.metal,leg));grp.add(inst(bg,MT.darkMetal,mon));const sm=new THREE.MeshBasicMaterial({color:col3(E.acc).multiplyScalar(1.6),toneMapped:false});sm.userData.lv=1;grp.add(inst(trackGeo(new THREE.BoxGeometry(1,1,1)),sm,scr,{noShadow:true}))}
  else if(st==='crystal'){const cr=[],base=[];for(const [x,y,s] of list){base.push([x+.5,.06,y+.5,.42,.16,.42,0,s*5,0]);for(let i=0;i<4;i++){const a=hh(x+i,y)*PI*2,d=.12+hh(i,x*y)*.18,hgt=.5+hh(x,i*3)*.8;cr.push([x+.5+Math.cos(a)*d,hgt*.45,y+.5+Math.sin(a)*d,.11,hgt,.11,Math.cos(a)*.3,a,Math.sin(a)*.3])}}
    grp.add(inst(rockGeo(9,3),MT.rock,base));const cm=new THREE.MeshPhysicalMaterial({color:col3(pal.deco),emissive:col3(pal.deco),emissiveIntensity:.6,roughness:.08,metalness:.1,clearcoat:1,transparent:true,opacity:.88});cm.userData.lv=1;const cg=trackGeo(new THREE.OctahedronGeometry(.5,0));cg.scale(1,1,1);grp.add(inst(cg,cm,cr))}
  else if(st==='gold'){const c=[],cr=[];for(const [x,y] of list){cr.push([x+.35,.25,y+.35,.5,.5,.5,0,0,0]);for(let i=0;i<5;i++)c.push([x+.65+(i%2)*.18,.04+Math.floor(i/2)*.09,y+.25+i*.11,.16,.08,.08,0,0,0]);c.push([x+.7,.2,y+.75,.38,.4,.38,0,0,0])}grp.add(inst(bg,MT.wood,cr));grp.add(inst(bg,MT.gold,c))}
  else if(st==='planter'){const b=[],l=[];for(const [x,y] of list){b.push([x+.5,.22,y+.5,.84,.44,.84,0,0,0]);for(let i=0;i<14;i++)l.push([x+.5+(hh(i,x)-.5)*.6,.6+hh(y,i)*.45,y+.5+(hh(x,i*3)-.5)*.6,.55,.55,.55,hh(i,1)*3,hh(i,2)*3,hh(i,3)*3])}const sm=MT.rock.clone();sm.color=col3('#c8b8a8');sm.userData.lv=1;grp.add(inst(bg,sm,b));grp.add(inst(trackGeo(new THREE.PlaneGeometry(1,1)),MT.leaf,l))}
  else{const b=[],m2=[];for(const [x,y,s] of list){b.push([x+.5,.36,y+.5,.86,.72,.86,0,s,0]);if(s>.4)b.push([x+.48,.94,y+.5,.55,.44,.55,0,s*3,0])}grp.add(inst(bg,MT.wood,b))}
}
function buildTorches(grp,E){
  const pos=[];for(let tx=4;tx<G.w-3;tx+=6)for(const z of [1.1,G.h-1.1]){if(G.grid[Math.floor(z)][tx]!==0)continue;pos.push([tx+.5,z])}
  buildTorchesAt(grp,E,pos);
}
function buildTorchesAt(grp,E,pos){
  for(const [x,z] of pos)G.torches.push({x,z,st:E.torch,c:E.flame});
  if(!pos.length)return;const st=E.torch;R3.fires=R3.fires||[];
  const pole=[],head=[];for(const [x,z] of pos){pole.push([x,.45,z,.07,.9,.07,0,0,0]);head.push([x,.95,z,.2,.12,.2,0,0,0])}
  const cg=trackGeo(new THREE.CylinderGeometry(1,1,1,10));
  if(st==='brazier'||st==='candle'){grp.add(inst(cg,MT.darkMetal,pole));const hg=trackGeo(new THREE.CylinderGeometry(1,.6,1,12,1,true));grp.add(inst(hg,MT.darkMetal,head))}
  else if(st==='lamp'){grp.add(inst(cg,MT.darkMetal,pos.map(p=>[p[0],.65,p[1],.06,1.3,.06,0,0,0])));const lm=new THREE.MeshBasicMaterial({color:col3(E.flame).multiplyScalar(2.5),toneMapped:false});lm.userData.lv=1;grp.add(inst(trackGeo(new THREE.SphereGeometry(1,16,10)),lm,pos.map(p=>[p[0],1.38,p[1],.13,.13,.13,0,0,0]),{noShadow:true}))}
  else if(st==='neon'){grp.add(inst(trackGeo(new THREE.BoxGeometry(1,1,1)),MT.darkMetal,pos.map(p=>[p[0],.6,p[1],.14,1.2,.14,0,0,0])));const lm=new THREE.MeshBasicMaterial({color:col3(E.flame).multiplyScalar(3),toneMapped:false});lm.userData.lv=1;grp.add(inst(trackGeo(new THREE.BoxGeometry(1,1,1)),lm,pos.map(p=>[p[0],.65,p[1],.16,1.05,.04,0,0,0]),{noShadow:true}))}
  else{const cm=new THREE.MeshPhysicalMaterial({color:col3(E.flame),emissive:col3(E.flame),emissiveIntensity:1.5,roughness:.05,transparent:true,opacity:.9});cm.userData.lv=1;grp.add(inst(trackGeo(new THREE.OctahedronGeometry(1,0)),cm,pos.map(p=>[p[0],.7,p[1],.16,.3,.16,0,0,0])))}
  if(st==='brazier'||st==='candle'){for(const [x,z] of pos){const sm=new THREE.SpriteMaterial({map:R3.tex.fire,color:0xffffff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false});sm.map=R3.tex.fire.clone();sm.map.repeat.set(1/8,1/8);sm.map.needsUpdate=true;const sp=new THREE.Sprite(sm);sp.scale.set(.55,.8,1);sp.position.set(x,1.25,z);grp.add(sp);R3.fires.push({sp,o:Math.random()*64})}}
}
function buildVegetation(grp,E,L){
  const dens=(E.grass||0)*QL.grass*(G.L&&G.L.world?1:Math.min(1,900/Math.max(1,G.free.length)));
  const cg=trackGeo(new THREE.BufferGeometry());{const P=[],U=[],I=[];for(let k=0;k<3;k++){const a=k*PI/3,c=Math.cos(a)*.3,s=Math.sin(a)*.3,o=P.length/3;P.push(-c,0,-s,c,0,s,c,.42,s,-c,.42,-s);U.push(0,0,1,0,1,1,0,1);I.push(o,o+1,o+2,o,o+2,o+3)}cg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));cg.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));cg.setIndex(I);cg.computeVertexNormals();const n=cg.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0)}
  R3.grassGeo=cg;
  if(dens>0){const l=[];for(const f of G.free){const x=f[0],y=f[1];if(inPond(x+.5,y+.5))continue;const n=Math.round(5*dens+hh(x,y)*3*dens);for(let k=0;k<n;k++){const px=x+hh(x*3+k,y)*1,pz=y+hh(x,y*5+k),s=.6+hh(k,x+y)*.7;l.push([px,0,pz,s,s*(.8+hh(y,k)*.6),s,0,hh(k*7,x)*PI,0])}}
    grp.add(instC(cg,MT.grassBlade,l,{noCast:true,noShadow:true},12))}
  if(E.wall==='roots'||L.th==='campus'){const fr=[];for(const f of G.free){const x=f[0],y=f[1];let adj=null;for(const d of [[1,0],[-1,0],[0,1],[0,-1]])if(G.grid[y+d[1]]&&G.grid[y+d[1]][x+d[0]]===1)adj=d;if(!adj||hh(x*5,y*3)>(E.wall==='roots'?.6:.3))continue;const cx=x+.5+adj[0]*.3,cz=y+.5+adj[1]*.3,s=.7+hh(x,y*7)*.5;for(let k=0;k<7;k++){const a=k/7*PI*2+hh(x,k);fr.push([cx,0,cz,.32*s,.95*s,1,-(.9+hh(k,y)*.3),a,0])}}
    const pg=trackGeo(new THREE.PlaneGeometry(1,1));pg.translate(0,.5,0);grp.add(inst(pg,MT.fern,fr,{noCast:true}))}
  /* hierba cortable (jugable): se ocultan las cortadas cada fotograma */
  if(G.grass&&G.grass.length){const l=G.grass.map(g=>[g.x/T,0,g.y/T,1.3,1.3,1.3,0,g.ph,0]);const m=inst(cg,MT.grassBlade,l,{noCast:true,nullable:true});if(m){m.castShadow=false;grp.add(m);R3.cutGrass={m,cut:G.grass.map(()=>false)}}}
}
function buildTree(trunks,leaves,x,y,z,s,k,leafMat){
  trunks.push([x,y+.9*s,z,.17*s,1.8*s,.17*s,(hh(k,1)-.5)*.1,hh(k,2)*6,(hh(k,3)-.5)*.1]);
  const cy=y+2.2*s;for(let i=0;i<46;i++){const a=hh(k,i)*PI*2,r=Math.sqrt(hh(i,k))*1.1*s,hy=(hh(k*3,i)-.4)*1.3*s;leaves.push([x+Math.cos(a)*r,cy+hy,z+Math.sin(a)*r,1.15*s,1.15*s,1.15*s,hh(i,1)*6,hh(i,2)*6,hh(i,3)*6])}
}
function buildOutside(grp,E,L,pal,R){
  const w=G.w,h=G.h,dOut=(x,z)=>{const dx=Math.max(-x,0,x-w),dz=Math.max(-z,0,z-h);return Math.hypot(dx,dz)};
  if(E.out==='nature'){
    const Hf=(x,z)=>{const d=dOut(x,z);if(d<1.4)return-.02;const n=fbm2(x*.07+3,z*.07+9);return(n-.42)*4.4*clamp((d-1.4)/7,0,1)+clamp((d-4)*.08,0,3)};
    const W2=w+90,H2=h+80,seg=150,g=trackGeo(new THREE.PlaneGeometry(W2,H2,seg,Math.round(seg*H2/W2)));g.rotateX(-PI/2);g.translate(w/2,0,h/2);const p=g.attributes.position;
    const wd=G.L&&G.L.world&&typeof gH==='function';if(wd)TER.force=true;
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),ins=x>=-.2&&x<=w+.2&&z>=-.2&&z<=h+.2;p.setY(i,wd?(ins?-40:Hf(x,z)+gH(x,z)):(ins?-.05:Hf(x,z)))}if(wd)TER.force=false;g.computeVertexNormals();
    const tm=floorMat(E.floor==='ground'?'ground':'grass',{rep:W2/3.2,tint:E.floorTint});tm.userData.lv=1;const ter=new THREE.Mesh(g,tm);ter.receiveShadow=true;grp.add(ter);
    const wg=trackGeo(new THREE.PlaneGeometry(400,400));wg.rotateX(-PI/2);const water=new THREE.Mesh(wg,MT.water);water.position.set(w/2,-.32,h/2);grp.add(water);R3.water=water;
    const tr=[],lv=[],rk=[];let n=0;for(let k=0;k<500&&n<80;k++){const x=-40+R()*(w+80),z=-36+R()*(h+72),d=dOut(x,z),y=Hf(x,z);if(d<8.5||d>34||y<-.1)continue;n++;buildTree(tr,lv,x,y,z,.85+R()*.65,k)}
    for(let k=0;k<60;k++){const x=-30+R()*(w+60),z=-28+R()*(h+56),d=dOut(x,z),y=Hf(x,z);if(d<2||d>28)continue;const s=.5+R()*1.3;rk.push([x,y+s*.25,z,s,s*.7,s*1.1,0,R()*6,0])}
    const tg=trackGeo(new THREE.CylinderGeometry(.7,1,1,10));grp.add(inst(tg,MT.bark,tr));const lp=trackGeo(new THREE.PlaneGeometry(1,1));grp.add(inst(lp,MT[E.leaf||'leaf'],lv));grp.add(inst(rockGeo(17,3),MT.rock,rk));
    const fr=[];for(let k=0;k<160;k++){const x=-6+R()*(w+12),z=-6+R()*(h+12),d=dOut(x,z);if(d<1.2||d>5.5)continue;const s=.8+R()*.8,y=Hf(x,z);for(let j=0;j<7;j++)fr.push([x,y,z,.35*s,1*s,1,-(.9+R()*.3),j/7*PI*2+R(),0])}
    const pg=trackGeo(new THREE.PlaneGeometry(1,1));pg.translate(0,.5,0);grp.add(inst(pg,MT.fern,fr,{noCast:true}));
    if(E.birds)spawnBirds(grp,w,h);
  }else if(E.out==='city'||E.out==='cyber'||E.out==='vault'){
    const fm=floorMat(E.floor==='grass'?'ground':(E.floor==='wood'?'tiles':E.floor),{rep:40,tint:'#5a5a62',acc:E.acc});fm.userData.lv=1;const og=trackGeo(new THREE.PlaneGeometry(220,220));og.rotateX(-PI/2);const of=new THREE.Mesh(og,fm);of.position.set(w/2,-.02,h/2);of.receiveShadow=true;grp.add(of);
    if(E.out==='city'){const mats=[1,2,4].map(r=>{const t=mkWindows(E.night||L.th==='library',E.neon);t.repeat.set(1,r*1.5);const m=new THREE.MeshStandardMaterial({map:t,roughness:.5,metalness:.3,emissiveMap:(E.night||L.th==='library')?t:null,emissive:(E.night||L.th==='library')?new THREE.Color(1,1,1):new THREE.Color(0,0,0),emissiveIntensity:1.4});m.userData.lv=1;return m}),bx=trackGeo(new THREE.BoxGeometry(1,1,1));
      for(let k=0;k<150;k++){const a=R()*PI*2,rad=Math.max(w,h)*.5+12+R()*34,x=w/2+Math.cos(a)*rad*1.1,z=h/2+Math.sin(a)*rad*.8;if(dOut(x,z)<12)continue;const bh=3+R()*(rad>32?18:9),bw=1.6+R()*2.6,b=new THREE.Mesh(bx,mats[bh<7?0:bh<13?1:2]);b.scale.set(bw,bh,bw*(.7+R()*.6));b.position.set(x,bh/2,z);b.castShadow=b.receiveShadow=true;grp.add(b)}}
    else if(E.out==='cyber'){const pl=[],ed=[];for(let k=0;k<100;k++){const a=R()*PI*2,rad=Math.max(w,h)*.5+10+R()*28,x=w/2+Math.cos(a)*rad*1.1,z=h/2+Math.sin(a)*rad*.8;if(dOut(x,z)<10)continue;const bw=.6+R()*1.3,bh=1.5+R()*10;pl.push([x,bh/2,z,bw,bh,bw,0,0,0]);for(const cx of [-1,1])for(const cz of [-1,1])ed.push([x+cx*bw/2,bh/2,z+cz*bw/2,.05,bh,.05,0,0,0])}
      const bx=trackGeo(new THREE.BoxGeometry(1,1,1));grp.add(inst(bx,MT.darkMetal,pl));const em=new THREE.MeshBasicMaterial({color:col3(E.acc).multiplyScalar(2.5),toneMapped:false});em.userData.lv=1;grp.add(inst(bx,em,ed,{noShadow:true}))}
    else{const pl=[];for(let k=0;k<40;k++){const a=k/40*PI*2,rad=Math.max(w,h)*.55+10+(k%3)*4,x=w/2+Math.cos(a)*rad*1.05,z=h/2+Math.sin(a)*rad*.8;pl.push([x,6,z,.8,12,.8,0,0,0])}const sm=MT.rock.clone();sm.color=col3('#e0d0b0');sm.userData.lv=1;grp.add(inst(trackGeo(new THREE.CylinderGeometry(1,1.1,1,16)),sm,pl))}
  }else if(E.out==='void'){
    const bm=MT.rock.clone();bm.color=col3(mixc(pal.rock,'#000000',.3));bm.userData.lv=1;const pg=trackGeo(new THREE.BoxGeometry(w,3,h));const plat=new THREE.Mesh(pg,bm);plat.position.set(w/2,-1.52,h/2);plat.receiveShadow=true;grp.add(plat);
    const fr=[];for(let k=0;k<70;k++){const a=R()*PI*2,rad=Math.max(w,h)*.5+7+R()*32,x=w/2+Math.cos(a)*rad,z=h/2+Math.sin(a)*rad*.8,y=-7+R()*10;if(dOut(x,z)<(y>-1?11:5))continue;const s=.6+R()*2.4;fr.push([x,y,z,s,s*.7,s,R()*3,R()*6,R()*3])}grp.add(inst(rockGeo(23,3),bm,fr));
    const cm=new THREE.MeshPhysicalMaterial({color:col3(pal.deco),emissive:col3(pal.deco),emissiveIntensity:1.2,roughness:.05,transparent:true,opacity:.85});cm.userData.lv=1;grp.add(inst(trackGeo(new THREE.OctahedronGeometry(.5,0)),cm,fr.filter((_,i)=>i%2).map(f=>[f[0],f[1]+f[4]*.8,f[2],.3,1.4,.3,0,f[7],.2])))
  }
}
function buildDoor(grp,E,L){
  if(L.boss||!G.door)return;const d=G.door,dg=new THREE.Group();
  if(d.side==='r'){dg.position.set(G.w-.5,0,d.y)}else if(d.side==='t'){dg.position.set(d.x,0,.5);dg.rotation.y=PI/2}else{dg.position.set(d.x+2,0,G.h-.5);dg.rotation.y=-PI/2}
  const bg=trackGeo(new THREE.RoundedBoxGeometry(.16,1.8,1,2,.03)),band=trackGeo(new THREE.BoxGeometry(.04,.1,1.02));
  const panels=[];for(const s of [0,1]){const piv=new THREE.Group();piv.position.set(0,0,s?2:0);const p=new THREE.Mesh(bg,MT.wood);p.position.set(0,.9,s?-.5:.5);p.castShadow=p.receiveShadow=true;piv.add(p);for(const y of [.35,1.45]){const b=new THREE.Mesh(band,MT.darkMetal);b.position.set(-.09,y,s?-.5:.5);piv.add(b)}dg.add(piv);panels.push(piv)}
  const arch=new THREE.Mesh(trackGeo(new THREE.RoundedBoxGeometry(1.2,.35,2.5,2,.05)),E.wall==='roots'?MT.bark:MT.rock);arch.position.set(0,1.9,1);arch.castShadow=true;dg.add(arch);
  for(const z of [-.2,2.2]){const pl=new THREE.Mesh(trackGeo(new THREE.RoundedBoxGeometry(.5,2.1,.5,2,.04)),E.wall==='roots'?MT.bark:MT.rock);pl.position.set(0,1.05,z);pl.castShadow=pl.receiveShadow=true;dg.add(pl)}
  const glow=new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2,2)),MT.add(col3('#fff2c0').multiplyScalar(2)));glow.material.userData.lv=1;glow.rotation.y=PI/2;glow.position.set(.2,1,1);glow.material.opacity=0;dg.add(glow);
  grp.add(dg);R3.door={panels,glow};
}
function buildPondMeshes(grp){
  R3.ponds=[];for(const p of G.ponds||[]){const g=trackGeo(new THREE.CircleGeometry(p.r,40));g.rotateX(-PI/2);const m=new THREE.Mesh(g,MT.pond);m.position.set(p.x,.04,p.z);m.receiveShadow=true;grp.add(m);R3.ponds.push(m)}
}
function spawnBirds(grp,w,h){
  R3.birds=[];for(const k of ['parrot','stork','parrot','stork','parrot']){const g=R3.gltf[k];if(!g)continue;const o=THREE.SkeletonUtils.clone(g.scene);o.scale.setScalar(.012);o.traverse(c=>{if(c.isMesh){c.castShadow=true}});const mx=new THREE.AnimationMixer(o);if(g.animations[0])mx.clipAction(g.animations[0]).setDuration(1+Math.random()*.4).play();grp.add(o);R3.birds.push({o,mx,r:12+Math.random()*14,y:7+Math.random()*6,s:.12+Math.random()*.1,a:Math.random()*6,cx:w/2,cz:h/2})}
}
/* ============================ PERSONAJES, ENEMIGOS Y EFECTOS ============================ */
const AK={};
function fixN(g){const n=g.attributes.normal;for(let i=0;i<n.count;i++){const x=n.getX(i),y=n.getY(i),z=n.getZ(i),l=Math.hypot(x,y,z);if(!(l>1e-6))n.setXYZ(i,0,1,0)}n.needsUpdate=true;return g}
function buildActorKit(){
  const sold=R3.gltf.soldier;
  if(sold){const b=new THREE.Box3().setFromObject(sold.scene);AK.hsc=1.32/(b.max.y-b.min.y)}
  const rob=R3.gltf.robot;if(rob){const b=new THREE.Box3().setFromObject(rob.scene);AK.rsc=.95/(b.max.y-b.min.y)}
  const sw=R3.gltf.sword;if(sw){const s=sw.scene.clone();const b=new THREE.Box3().setFromObject(s);const L=b.max.y-b.min.y;AK.sword={scene:s,sc:.82/L,grip:.47}}
  /* escudo */
  const sh=new THREE.LatheGeometry([new THREE.Vector2(.001,.06),new THREE.Vector2(.12,.05),new THREE.Vector2(.21,.025),new THREE.Vector2(.24,0)],36);
  AK.shieldGeo=sh;AK.rimGeo=new THREE.TorusGeometry(.24,.022,10,40);AK.rimGeo.rotateX(PI/2);
  /* fantasma (Evasión) */
  const pts=[];for(let i=0;i<=14;i++){const v=i/14;pts.push(new THREE.Vector2(.05+.27*Math.sqrt(v),.42-v*.86))}
  const cl=new THREE.LatheGeometry(pts,32),p=cl.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x);if(y<-.3)p.setY(i,y-.1*Math.abs(Math.sin(a*4.5))*((-.3-y)/.14+.3))}cl.computeVertexNormals();fixN(cl);AK.cloak=cl;
  const hd=new THREE.SphereGeometry(1,24,16),hp=hd.attributes.position;for(let i=0;i<hp.count;i++){let x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i)*.92;if(x<0){const k=Math.max(0,-x)*Math.max(0,y+.3);x*=1+.7*k;y+=.35*k}if(x>.45)x=.45+(x-.45)*.25;hp.setXYZ(i,x,y,z)}hd.computeVertexNormals();fixN(hd);AK.hood=hd;
  /* duda: signo de interrogación */
  const cv=new THREE.CatmullRomCurve3([new V3(0,.05,0),new V3(0,.2,.02),new V3(0,.34,.14),new V3(0,.46,.06),new V3(0,.46,-.1),new V3(0,.34,-.17),new V3(0,.22,-.1)]);AK.qGeo=new THREE.TubeGeometry(cv,40,.055,12,false);
  AK.sph=new THREE.SphereGeometry(1,24,16);AK.cone=new THREE.ConeGeometry(1,1,16);AK.box=new THREE.RoundedBoxGeometry(1,1,1,2,.08);AK.ring=new THREE.RingGeometry(.86,1,56);AK.ring.rotateX(-PI/2);AK.cyl=new THREE.CylinderGeometry(1,1,1,24);AK.beamGeo=new THREE.CylinderGeometry(.18,.18,1,16,1,true);
  AK.mGhost=new THREE.MeshPhysicalMaterial({color:0x38e8ff,emissive:0x16a8c8,emissiveIntensity:.6,roughness:.35,transparent:true,opacity:.86,sheen:1,sheenColor:new THREE.Color(.6,1,1)});
  AK.mHood=new THREE.MeshStandardMaterial({color:0x252050,roughness:.75});AK.mVoid=new THREE.MeshBasicMaterial({color:0x020208});
  AK.mEye=c=>new THREE.MeshBasicMaterial({color:col3(c).multiplyScalar(4),toneMapped:false});
  AK.mCloud=new THREE.MeshStandardMaterial({color:0x3a2040,roughness:.95,emissive:0x400010,emissiveIntensity:.4});
  AK.mDoubt=new THREE.MeshPhysicalMaterial({color:0xc8b8f0,roughness:.12,metalness:.1,iridescence:1,iridescenceIOR:1.6,emissive:0x5a40a0,emissiveIntensity:.5,clearcoat:1});
  AK.mBoss=new THREE.MeshStandardMaterial({color:0x1e1030,roughness:.8,emissive:0x200838,emissiveIntensity:.5});
  AK.mBossCore=new THREE.MeshPhysicalMaterial({color:0xcdb8ff,emissive:0x8a50ff,emissiveIntensity:.55,roughness:.2,transparent:true,opacity:.85});
  AK.mGoldE=new THREE.MeshStandardMaterial({color:0xffd84a,metalness:1,roughness:.2,emissive:0x664400,emissiveIntensity:.6});
  /* partículas */
  const N=320;AK.pGeo=new THREE.BufferGeometry();AK.pPos=new Float32Array(N*3);AK.pCol=new Float32Array(N*3);AK.pSz=new Float32Array(N);
  AK.pGeo.setAttribute('position',new THREE.BufferAttribute(AK.pPos,3));AK.pGeo.setAttribute('color',new THREE.BufferAttribute(AK.pCol,3));AK.pGeo.setAttribute('size',new THREE.BufferAttribute(AK.pSz,1));
  AK.pMat=new THREE.ShaderMaterial({uniforms:{map:{value:R3.tex.glow},scale:{value:300}},vertexShader:'attribute float size;attribute vec3 color;varying vec3 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float z=-mv.z;vC=color*smoothstep(.35,1.6,z);gl_PointSize=min(size*300./max(z,.05),40.);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform sampler2D map;varying vec3 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC*t.a,t.a);}',blending:THREE.AdditiveBlending,depthWrite:false,transparent:true});
  AK.points=new THREE.Points(AK.pGeo,AK.pMat);AK.points.frustumCulled=false;
  /* estela de la espada */
  const tg=new THREE.BufferGeometry();AK.tPos=new Float32Array(24*3*2);AK.tCol=new Float32Array(24*3*2);const idx=[];for(let i=0;i<23;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
  tg.setAttribute('position',new THREE.BufferAttribute(AK.tPos,3));tg.setAttribute('color',new THREE.BufferAttribute(AK.tCol,3));tg.setIndex(idx);
  AK.trail=new THREE.Mesh(tg,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));AK.trail.frustumCulled=false;
  /* indicador de fijado */
  AK.lock=new THREE.Group();const lr=new THREE.Mesh(AK.ring,MT.add(col3('#ffe27a').multiplyScalar(2)));AK.lock.add(lr);const la=new THREE.Mesh(AK.cone,new THREE.MeshBasicMaterial({color:col3('#ffe27a').multiplyScalar(2.5),toneMapped:false}));la.rotation.x=PI;la.scale.set(.13,.26,.13);la.name='arrow';AK.lock.add(la);
  for(const s of [SCENE]){s.add(AK.points,AK.trail,AK.lock)}
  {const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(.45,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);AK.blobTex=new THREE.CanvasTexture(c);
   const bg=new THREE.PlaneGeometry(1,1);bg.rotateX(-PI/2);AK.blobGeo=bg}
  {const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.translate(64,64);const g=x.createLinearGradient(-60,0,60,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.beginPath();x.arc(0,30,70,PI*1.15,PI*1.85);x.arc(0,52,62,PI*1.82,PI*1.18,true);x.closePath();x.fill();AK.slashTex=new THREE.CanvasTexture(c)}
  buildTitleScene();
}
/* ---------------- pools ---------------- */
function poolGet(key,make){const P=R3.pool[key]||(R3.pool[key]={a:[],i:0});let o=P.a[P.i];if(!o){o=make();P.a.push(o);SCENE.add(o)}P.i++;o.visible=true;return o}
function poolsBegin(){for(const k in R3.pool)R3.pool[k].i=0}
/* con detalle reducido, los efectos pequeños lejos de la cámara no se dibujan */
const FX_FAR={smk:1,ring:1,mist:1,slash:1,core:1,blob:1};
function poolsEnd(){const far=QL.det?[0,30,24,20][QL.det]:0,c=G&&G.c3,cx=c?c.x/T:0,cz=c?c.y/T:0,f2=far*far;
  for(const k in R3.pool){const P=R3.pool[k];for(let i=P.i;i<P.a.length;i++)P.a[i].visible=false;
    if(far&&c&&FX_FAR[k])for(let i=0;i<P.i;i++){const o=P.a[i],dx=o.position.x-cx,dz=o.position.z-cz;if(dx*dx+dz*dz>f2)o.visible=false}}}
const mkGlowSprite=()=>{const m=new THREE.SpriteMaterial({map:R3.tex.glow,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false});return new THREE.Sprite(m)};
function glow(x,y,z,s,c,a){const sp=poolGet('glow',mkGlowSprite);sp.position.set(x,y,z);sp.scale.set(s,s,1);sp.material.color.copy(col3(c)).multiplyScalar(a*2);return sp}
function blob(x,z,r,a){const m=poolGet('blob',()=>{const o=new THREE.Mesh(AK.blobGeo,new THREE.MeshBasicMaterial({map:AK.blobTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,toneMapped:false}));o.renderOrder=3;return o});m.position.set(x,.025,z);m.scale.set(r*2,1,r*2);m.material.opacity=a;return m}
function slashFx(x,y,z,s,rot,c,a){const sp=poolGet('slash',()=>new THREE.Sprite(new THREE.SpriteMaterial({map:AK.slashTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false})));sp.position.set(x,y,z);sp.scale.set(s,s,1);sp.material.rotation=rot;sp.material.color.copy(col3(c)).multiplyScalar(a*2.4);return sp}
/* compila de una vez todos los shaders del nivel (con su niebla, luces y sombras reales):
   evita tirones cuando aparece por primera vez el yo del futuro, un enemigo o un efecto */
function warmScene(){
  if(!GLOK||!R3.ready||!SCENE||!G)return;
  trFlash();
  try{
    if(!R3.hero)R3.hero=mkHuman(SKINS[SV.skin]||SKINS.azul);
    setSkin(R3.hero,SKINS[SV.skin]||SKINS.azul);if(R3.hero.sc!==SCENE||!R3.hero.root.parent)humanTo(R3.hero,SCENE);
    const fu=mkHuman(FUTSK);humanTo(fu,SCENE);for(const m of fu.mats){m.transparent=true;m.opacity=.5}
    const tmp=[];
    for(const e of G.enemies||[])if(!e.pvp&&!R3.vis.has(e))R3.vis.set(e,mkEnemyVis(e));
    for(const t of ['ev','ta','es','dd']){const e={type:t,x:0,y:0,r:6,hp:1,max:1,st:'a',t:0,flash:0,vis:1,dead:false};tmp.push(mkEnemyVis(e))}
    const tk=mkTokenModel((G.L&&G.L.tm)||'book');SCENE.add(tk);tmp.push({obj:tk});
    if(G.L&&G.L.foe){R3.foeV=R3.foeV||{};if(!R3.foeV[G.L.foe]){const fv=R3.foeV[G.L.foe]=mkFoeVis(G.L.foe);SCENE.add(fv.g)}R3.foeV[G.L.foe].g.visible=true;R3.foeV[G.L.foe].g.position.set(0,-60,0)}
    poolsBegin();glow(0,-50,0,1,'#fff',.1);ringFx(0,-50,0,1,'#fff',.1);blob(0,0,1,.1);slashFx(0,-50,0,1,0,'#fff',.1);
    rnUpload(SCENE);rnCompile(SCENE,CAM);rnDry(SCENE);
    dropHuman(fu);for(const v of tmp){if(v.h)dropHuman(v.h);if(v.obj&&v.obj.parent)v.obj.parent.remove(v.obj)}
    poolsEnd();
  }catch(e){console.warn('warm',e)}
}
function prewarm(){
  try{const tmp=[],dummy=(t,o)=>Object.assign({type:t,x:0,y:-9999,r:8,hp:9,max:9,st:'a',t:0,flash:0,dead:false,face:0,sw:0,rl:0,inv:0,shield:true,combo:1,swDir:0},o||{});
    for(const e of [dummy('ev'),dummy('ta'),dummy('es'),dummy('dd',{vis:1}),dummy('boss',{r:22}),dummy('boss',{r:22,vpal:'burn'}),dummy('imp'),dummy('imp',{skinK:'PERFSK'})]){e.an=newAn(e);const v=mkEnemyVis(e);v.obj.position.set(0,-60,0);tmp.push(v)}
    const hm=mkHuman(SKINS.azul);hm.root.position.set(0,-60,0);for(const k of ['book','scroll','code','thesis','contract','coin','gear','chart','star','cert','heartT','seed']){const m=mkTokenModel(k);m.position.set(0,-60,0);SCENE.add(m);tmp.push({obj:m})}
    blob(0,0,1,0);slashFx(0,-60,0,1,0,'#fff',0);glow(0,-60,0,1,'#fff',0);ringFx(0,-60,0,1,'#fff',0);
    rnCompile(SCENE,CAM);
    for(const v of tmp){if(v.h)dropHuman(v.h);if(v.obj&&v.obj.parent)v.obj.parent.remove(v.obj);if(v.orbs)v.orbs.forEach(o=>SCENE.remove(o))}dropHuman(hm);poolsBegin();poolsEnd();
  }catch(e){console.warn('prewarm',e)}
}
function ringFx(x,y,z,r,c,a){const m=poolGet('ring',()=>new THREE.Mesh(AK.ring,MT.add(0xffffff)));m.position.set(x,y,z);m.scale.set(r,1,r);m.material.color.copy(col3(c)).multiplyScalar(a*2);return m}
/* ---------------- humanoides con esqueleto ---------------- */
function boneMap(o){const B={};o.traverse(c=>{if(c.isBone)B[c.name.replace('mixamorig','').replace(':','')]=c});return B}
function mkHuman(skin){
  const g=R3.gltf.soldier,root=new THREE.Group(),piv=new THREE.Group(),model=THREE.SkeletonUtils.clone(g.scene);
  model.scale.setScalar(AK.hsc);piv.position.y=.62;model.position.y=-.62;piv.add(model);root.add(piv);
  const mats=[];model.traverse(c=>{if(c.isMesh){c.castShadow=true;c.receiveShadow=true;c.frustumCulled=false;const vis=/visor/i.test(c.name)||/Visor/.test(c.material.name||'');c.material=mkCharMat(c.material,vis);mats.push(c.material)}});
  const mx=new THREE.AnimationMixer(model),A={};for(const cl of g.animations){if(cl.name==='TPose')continue;const a=mx.clipAction(cl);a.play();a.setEffectiveWeight(cl.name==='Idle'?1:0);A[cl.name]=a}
  const h={root,piv,model,mx,A,B:boneMap(model),mats,skinKey:null,capeSw:0};h.rest=[];model.traverse(o=>{if(o.isBone)h.rest.push([o,o.quaternion.clone(),o.position.clone()])});
  if(AK.sword){h.sword=new THREE.Group();const s=AK.sword.scene.clone();s.scale.setScalar(AK.sword.sc);s.rotation.x=PI;s.position.y=AK.sword.grip*AK.sword.sc;s.traverse(c=>{if(c.isMesh)c.castShadow=true});h.sword.add(s);h.swordModel=s;SCENE.add(h.sword)}
  h.shield=new THREE.Group();h.shMesh=new THREE.Mesh(shieldGeo(),MT.metal);h.shMesh.castShadow=true;h.shield.add(h.shMesh);SCENE.add(h.shield);
  h.ballFx=new THREE.Mesh(new THREE.TorusGeometry(1,.06,8,48),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));h.ballFx.visible=false;SCENE.add(h.ballFx);
  setSkin(h,skin);return h;
}
function humanTo(h,sc){h.sc=sc;for(const o of [h.root,h.sword,h.shield,h.cape,h.hat,h.ballFx])if(o){if(o.parent)o.parent.remove(o);sc.add(o)}}
function setSkin(h,skin){
  if(h.skinObj===skin&&h.skinKey)return;h.skinObj=skin;const k=JSON.stringify(skin);if(h.skinKey===k)return;h.skinKey=k;
  applySkinGear(h,skin);
}
const AQ1=new THREE.Quaternion(),AQ2=new THREE.Quaternion(),AV1=new V3(),AV2=new V3(),AV3=new V3();
function aimBone(b,child,dir,w){
  if(!b||!child||w<=0)return;b.getWorldPosition(AV1);child.getWorldPosition(AV2);AV2.sub(AV1).normalize();AV3.copy(dir).normalize();
  AQ1.setFromUnitVectors(AV2,AV3);AQ1.slerp(AQ2.identity(),1-w);b.getWorldQuaternion(TQ);TQ.premultiply(AQ1);b.parent.getWorldQuaternion(AQ2);AQ2.invert();b.quaternion.copy(AQ2.multiply(TQ));b.updateMatrixWorld(true);
}
const MLF=new V3(),MLS=new V3(),MLQ1=new THREE.Quaternion(),MLQ2=new THREE.Quaternion();
const OB=new THREE.Matrix4(),OX=new V3(),OY=new V3(),OZ=new V3(),YAX=new V3(0,1,0),ZAX=new V3(0,0,1);
function orientYZ(obj,up,fw){OZ.copy(fw).normalize();OX.crossVectors(up,OZ).normalize();OY.crossVectors(OZ,OX).normalize();OB.makeBasis(OX,OY,OZ);obj.quaternion.setFromRotationMatrix(OB)}
const bw=(b,v)=>b?b.getWorldPosition(v||new V3()):null;
/* actualiza un humanoide a partir del estado lógico (jugador, ENPC, impostor, yo del futuro) */
let WPST=false;const SBP=new V3(),SBQ=new THREE.Quaternion();
function syncHuman(h,p,dt,o){
  o=o||{};const a=p.an||(p.an=newAn(p)),X=p.x/T,Z=p.y/T,S=o.scale||1,dead=p.dead;
  h.root.position.set(X,a.air||0,Z);h.root.scale.setScalar(S);h.root.rotation.set(0,-PI/2-a.vf,0);
  {const g0=(G&&(p===G.p||p===G.p2))?terBody(p,gH(X,Z),dt):gH(X,Z),sk=p.swimK>.01?p.swimK:0;h.root.position.y+=g0+(-.25-g0)*sk;h.root.userData.g=1;for(const o2 of [h.sword,h.shield,h.cape,h.hat])if(o2)o2.userData.g=1}
  if(p.swimK>.01)h.root.position.y-=p.swimK*(.6+(p.dive>0?.45*Math.sin(clamp(p.dive/.75,0,1)*PI):0))-Math.sin(tt*3.2+X)*.035*p.swimK;
  const spd=a.spd||0,run=clamp((spd-.45)/.35,0,1),walk=clamp(spd*3,0,1)*(1-run);
  const PL0=!!(G&&(p===G.p||p===G.p2))||!!p.net;
  if(!(PL0&&locoDrive(h,p,a,dt))){a.lcOn=false;if(h.A.Idle)h.A.Idle.setEffectiveWeight(1-walk-run);if(h.A.Walk){h.A.Walk.setEffectiveWeight(walk);h.A.Walk.timeScale=.8+spd*.6}if(h.A.Run){h.A.Run.setEffectiveWeight(run);h.A.Run.timeScale=.75+spd*.35}}
  /* el mezclador sólo reescribe los huesos cuyo valor cambió: se restaura la pose
     del clip del fotograma anterior para que las capas (IK, apuntado, giros) no se acumulen */
  if(h.bl)for(let i=0;i<h.bl.length;i++){h.bl[i].quaternion.copy(h.bq[i]);h.bl[i].position.copy(h.bp[i])}
  if(h.eter&&h.eter.hsc&&h.B.Head)h.B.Head.scale.copy(h.eter.hsc);
  h.mx.update(dt);
  if(!h.bl){h.bl=[];h.model.traverse(o=>{if(o.isBone)h.bl.push(o)});h.bq=h.bl.map(b=>b.quaternion.clone());h.bp=h.bl.map(b=>b.position.clone())}
  else for(let i=0;i<h.bl.length;i++){h.bq[i].copy(h.bl[i].quaternion);h.bp[i].copy(h.bl[i].position)}
  h.piv.quaternion.identity();h.piv.position.y=.62;
  /* rodada en bola (estilo garras): se encoge, gira sobre su eje lateral y termina de pie */
  let ball=0,ang=0,axisW=null;
  if(p.rl>0&&!dead){const RT0=p.rlT||.3,k=clamp(1-p.rl/RT0,0,1);ball=k<.16?k/.16:k>.8?(1-k)/.2:1;ball=ball*ball*(3-2*ball);const e=k*k*k*(k*(k*6-15)+10);ang=e*PI*4;axisW=new V3(p.rdy,0,-p.rdx);if(axisW.lengthSq()<1e-4)axisW.set(Math.sin(a.vf),0,-Math.cos(a.vf));h.piv.position.y=.62-.27*ball;h.root.position.y+=Math.sin(k*PI)*.1}
  else if(p.jmp>0&&!dead){const k=1-p.jmp/JMPT,fk=clamp((k-.05)/.6,0,1),e=fk*fk*(3-2*fk);ang=e*PI*2;ball=Math.sin(fk*PI)*.8;axisW=new V3(Math.sin(a.vf),0,-Math.cos(a.vf));h.piv.position.y=.62-.22*ball}
  if(p.spin>0)h.piv.rotation.y=(1-p.spin/SPINT)*2*PI;
  if(dead){const e=a.dt||0,ee=e*e*(3-2*e);h.piv.rotation.x=ee*1.45;h.piv.position.y=.62-ee*.48}
  if(a.hit>0&&!ball)h.piv.rotation.x-=hitEnv(a)*.7;
  if(!ball&&!dead&&!(p.spin>0)){
    TQ.copy(h.root.quaternion).invert();
    const fl=MLF.set(Math.cos(a.vf),0,Math.sin(a.vf)).applyQuaternion(TQ),sl=MLS.set(-Math.sin(a.vf),0,Math.cos(a.vf)).applyQuaternion(TQ);
    const acc=clamp((a.spd-(a.pspd||0))/Math.max(dt,1e-3)*.012,-.12,.12);a.pspd=a.spd;a.acc=(a.acc||0)+(acc-(a.acc||0))*Math.min(1,dt*6);
    const PLr=!!(G&&(p===G.p||p===G.p2)),xl=PLr?runLayer(h,p,a,dt):0;
    a.stK=(a.stK||0)+(((PLr&&a.wd>=1&&a.spd<.25&&!(p.sw>0)&&!(p.spin>0))?1:0)-(a.stK||0))*Math.min(1,dt*7);
    const lean=(a.lean||0)*.9+a.acc+xl+.08*a.stK,bank=-(a.bank||0)*.55;
    MLQ1.setFromAxisAngle(sl,lean);MLQ2.setFromAxisAngle(fl,bank);h.piv.quaternion.multiply(MLQ1).multiply(MLQ2);
    const ld=a.land>0?Math.sin(clamp(a.land/.2,0,1)*PI):0,idle=1-clamp(a.spd*3,0,1);
    h.piv.position.y-=ld*.09-Math.sin(tt*2.1+(p.x||0))*.006*idle;
    if(PLr)h.piv.position.y-=a.stK*(.045+Math.sin(tt*3.1)*.012);
    if(a.hit>0){const hp=hitEnv(a)*.35;h.root.position.x-=Math.cos(a.vf)*hp;h.root.position.z-=Math.sin(a.vf)*hp}
  }
  h.root.updateMatrixWorld(true);
  const B=h.B,f=a.vf,F=new V3(Math.cos(f),0,Math.sin(f)),U=YAX;
  const rs=bw(B.RightShoulder),ls=bw(B.LeftShoulder);
  const side=rs&&ls?rs.clone().sub(ls).setY(0).normalize():new V3(-F.z,0,F.x);
  if(PL0&&a.lcOn&&ball<.01&&!dead)locoPost(h,p,a,dt,F,side,U);
  if(ball>0){const w=ball,D=(x,y,z)=>F.clone().multiplyScalar(x).addScaledVector(U,y).addScaledVector(side,z);
    aimBone(B.Spine,B.Spine1,D(.5,.85,0),w);aimBone(B.Spine1,B.Spine2,D(.85,.55,0),w);aimBone(B.Spine2,B.Neck,D(1,.25,0),w);aimBone(B.Neck,B.Head,D(.9,-.3,0),w);
    aimBone(B.LeftUpLeg,B.LeftLeg,D(.9,.45,-.12),w);aimBone(B.RightUpLeg,B.RightLeg,D(.9,.45,.12),w);
    aimBone(B.LeftLeg,B.LeftFoot,D(-.35,-.85,0),w);aimBone(B.RightLeg,B.RightFoot,D(-.35,-.85,0),w);
    aimBone(B.LeftArm,B.LeftForeArm,D(.7,-.5,-.15),w);aimBone(B.RightArm,B.RightForeArm,D(.7,-.5,.15),w);
    aimBone(B.LeftForeArm,B.LeftHand,D(.25,-.3,.75),w);aimBone(B.RightForeArm,B.RightHand,D(.25,-.3,-.75),w)}
  let rDir=null,lDir=null,swD=null,glowK=0,big=false;WPST=false;
  if(G&&(p===G.p||p===G.p2)&&state!=='title'&&!dead)wdTick(p,a,dt);
  if(ball<.5){
    let SP=null;
    if(p.sw>0&&!dead){SP=swingPose(p,F,side,U);rDir=SP.dir;swD=rDir;big=SP.big;lDir=SP.l;h.root.position.y+=SP.hop}
    else if(p.spin>0){rDir=side.clone().setY(-.05);swD=rDir;glowK=1;big=true}
    else if(p.jmp>0){const k=1-p.jmp/JMPT;rDir=k<.68?new V3(0,1,0).addScaledVector(F,-.3):F.clone().setY(-.6);swD=rDir;glowK=.6}
    else if(p.chg>0){glowK=Math.min(1,p.chg/CHGT);rDir=F.clone().multiplyScalar(-.6).add(side.clone().multiplyScalar(.4)).setY(-.5);swD=rDir}
    else if(p.rech&&!dead&&!p.moving){const q=.5+.5*Math.sin(tt*6);glowK=.6+.4*q;rDir=new V3(0,-.15,0).addScaledVector(F,.9).addScaledVector(side,-.45);lDir=new V3(0,-.1,0).addScaledVector(F,.9).addScaledVector(side,.75);swD=new V3(0,-1,0).addScaledVector(F,.25)}
    else if(a.pose==='victory'){rDir=new V3(0,1,0);swD=rDir;glowK=.4}
    else if(G&&(p===G.p||p===G.p2)&&!dead&&state!=='title'){const wp=wdPose(p,a,F,side,U);if(wp){rDir=wp.r;if(wp.sw)swD=wp.sw;if(wp.l)lDir=wp.l;if(wp.glow)glowK=wp.glow;WPST=wp.stance}}
    if(a.pose==='raise'){rDir=new V3(0,1,0).addScaledVector(side,.25);lDir=new V3(0,1,0).addScaledVector(side,-.25)}
    if(a.sh>.5&&!dead&&a.pose!=='raise')lDir=p.bash>0?F.clone().setY(.05).addScaledVector(side,.05):F.clone().setY(-.2).addScaledVector(side,.22);
    const atk=SP||(WPST&&!p.moving?{twist:-.2,bend:.12}:null)||(p.spin>0?{twist:0,bend:.25}:null)||(p.chg>0?{twist:-.35*Math.min(1,p.chg/CHGT),bend:.3}:null)||(p.rech&&!dead&&!p.moving?{twist:0,bend:.18}:null);
    /* mezcla continua de piernas y torso: nada cambia de golpe al empezar o terminar un ataque */
    {const fast=p.sw>0||p.spin>0;a.legK=(a.legK||0)+((atk?1:0)-(a.legK||0))*Math.min(1,dt*(atk?(fast?22:9):8));
      if(atk){a.atTw=(a.atTw||0)+(atk.twist-(a.atTw||0))*Math.min(1,dt*(fast?30:10));a.atBe=(a.atBe||0)+((atk.bend||0)-(a.atBe||0))*Math.min(1,dt*(fast?30:10))}
      const w=a.legK;
      if(w>.01){if(SP)h.root.updateMatrixWorld(true);const L2=(x,y,z)=>F.clone().multiplyScalar(x).addScaledVector(U,y).addScaledVector(side,z);
        aimBone(B.LeftUpLeg,B.LeftLeg,L2(.2,-1,-.34),w);aimBone(B.RightUpLeg,B.RightLeg,L2(-.24,-1,.34),w);
        const tw=(a.atTw||0)*w;if(B.Spine1){B.Spine1.rotateOnWorldAxis(U,-tw*.5);B.Spine1.updateMatrixWorld(true)}if(B.Spine2){B.Spine2.rotateOnWorldAxis(U,-tw*.5);B.Spine2.updateMatrixWorld(true)}
        if(a.atBe)aimBone(B.Spine,B.Spine1,L2(a.atBe,1,0),.8*w)}}
    /* brazos: la dirección se mezcla desde la pose anterior (o la de la animación base) */
    {const kA=p.sw>0||p.spin>0||p.jmp>0||ball>0?34:(p.counterT||0)>1?26:10;
      const r=armBlend(a,'R',rDir,B.RightArm,B.RightForeArm,dt,kA);if(r){aimBone(B.RightArm,B.RightForeArm,r.d,r.w);aimBone(B.RightForeArm,B.RightHand,r.d,r.w)}
      const l=armBlend(a,'L',lDir,B.LeftArm,B.LeftForeArm,dt,a.sh>.5?20:kA);if(l){aimBone(B.LeftArm,B.LeftForeArm,l.d.clone().addScaledVector(side,-.4),l.w);aimBone(B.LeftForeArm,B.LeftHand,l.d,l.w)}
      swD=swordBlend(a,swD,dt,kA)}
    if(a.hit>0&&B.Spine1)aimBone(B.Spine,B.Spine1,new V3(0,1,0).addScaledVector(F,-.6),hitEnv(a)*2);
    actLayer(h,p,a,B,F,side,U,o,!!(rDir||lDir),dead);
  }
  if(ball>=.5){a.swM=0;a.wR=0;a.wL=0;a.legK=0}
  if(axisW){TQ.copy(h.root.quaternion).invert();const la=axisW.clone().applyQuaternion(TQ).normalize();h.piv.quaternion.setFromAxisAngle(la,ang);h.root.updateMatrixWorld(true)}
  /* marco del torso (sigue a la rodada) */
  const sp=bw(B.Spine)||h.root.position.clone(),nk=bw(B.Neck)||sp.clone().add(U),s2=bw(B.Spine2)||sp.clone();
  const upB=nk.clone().sub(sp).normalize(),sideB=(rs&&ls)?bw(B.RightShoulder).sub(bw(B.LeftShoulder)).normalize():side.clone(),backB=new V3().crossVectors(sideB,upB).normalize();
  const vis=!(p.inv>0&&p.inv<5&&!(p.rl>0)&&!dead&&!o.solid&&state==='play'&&((tt*24)|0)%3===0);
  /* espada en mano o a la espalda */
  {const me=!!(G&&p===G.p);if(h.sword&&(me||p.p2||p.net||h.wpnM))wpnShow(h,me?wpnKey():(p.p2||p.net)?(p.wpn||'espada'):'espada',me&&!!p.axe)}
  if(h.sword){h.sword.visible=!o.noSword&&vis&&(o.alpha==null||o.alpha>.45);
    a.bigK=(a.bigK||0)+((big?1:0)-(a.bigK||0))*Math.min(1,dt*14);
    const hm=a.swM==null?(swD?1:0):a.swM;
    SBP.copy(s2).addScaledVector(backB,(h.body?.115:.17)*S).addScaledVector(sideB,.06*S).addScaledVector(upB,.08*S);SBQ.setFromUnitVectors(YAX,upB.clone().negate().addScaledVector(sideB,.45).addScaledVector(backB,.15).normalize());
    a.swBack=a.swBack||new V3();a.swBack.copy(upB).negate().addScaledVector(sideB,.45).addScaledVector(backB,.15).normalize();
    if(swD&&B.RightHand&&hm>.001){const wr=bw(B.RightHand),kn=bw(B.RightHandMiddle1)||wr.clone().addScaledVector(swD,.08*S),ix=bw(B.RightHandIndex1),pk=bw(B.RightHandPinky1);h.sword.position.copy(wr).lerp(kn,.62);if(ix&&pk)h.sword.position.lerp(ix.clone().add(pk).multiplyScalar(.5),.35);h.sword.quaternion.setFromUnitVectors(YAX,swD.clone().normalize());
      if(hm<.999){h.sword.position.lerp(SBP,1-hm);h.sword.quaternion.slerp(SBQ,1-hm)}h.sword.scale.setScalar(S*(1+.12*a.bigK))}
    else{h.sword.position.copy(SBP);h.sword.quaternion.copy(SBQ);h.sword.scale.setScalar(S)}
    if(glowK>.05&&swD)glow(h.sword.position.x+swD.x*.55*S,h.sword.position.y+swD.y*.55*S,h.sword.position.z+swD.z*.55*S,.9*glowK,glowK>.98?'#fff2a0':'#bff0ff',.6*glowK)}
  /* estela real: guarda base/punta de la hoja en cada fotograma de ataque */
  if(h.sword){const act=(p.sw>0||p.spin>0||(p.jmp>0&&p.jmp<JMPT*.42))&&!dead&&swD&&!(G&&p===G.p&&p.axe);h.tr=h.tr||[];
    if(act){const up=TV.set(0,1,0).applyQuaternion(h.sword.quaternion);h.tr.push([h.sword.position.clone().addScaledVector(up,.13*S),h.sword.position.clone().addScaledVector(up,.66*S*(big?1.12:1)),tt]);if(h.tr.length>18)h.tr.shift()}
    while(h.tr.length&&tt-h.tr[0][2]>(act?.13:.06))h.tr.shift()}
  /* escudo */
  const block=a.sh>.5&&!dead&&a.pose!=='raise'&&ball<.5&&B.LeftHand;
  if(block){B.LeftHand.getWorldPosition(h.shield.position);h.shield.position.addScaledVector(F,(.1+(p.bash>0?Math.sin((1-p.bash/.24)*PI)*.22:0))*S);orientYZ(h.shield,U,F);h.shield.scale.setScalar(.82*S);if(p.shFl>0)glow(h.shield.position.x+F.x*.08,h.shield.position.y,h.shield.position.z+F.z*.08,1.3*p.shFl/.25,p.shPerf?'#fff2a0':'#bfe8ff',.7*p.shFl/.25)}
  else{const s1=bw(B.Spine1)||s2;h.shield.position.copy(s1).lerp(s2,.35).addScaledVector(backB,.17*S).addScaledVector(upB,-.03*S);orientYZ(h.shield,upB,backB);h.shield.scale.setScalar(.64*S)}h.shield.visible=!(h.eter&&!block)&&!o.noShield&&vis;
  /* capa y accesorios */
  if(h.cape){h.cape.position.copy(s2).addScaledVector(backB,.12*S).addScaledVector(upB,.17*S);orientYZ(h.cape,upB,backB);h.cape.scale.setScalar(S);h.capeSw+=(clamp(spd+(p.rl>0?.6:0),0,1.4)-h.capeSw)*Math.min(1,dt*4);h.cape.material.userData&&(h.cape.userData.u.uSwing.value=h.capeSw);h.cape.visible=vis}
  if(h.hat){h.hat.visible=o.alpha==null||o.alpha>.45;const hd=bw(B.Head)||nk;h.hat.position.copy(hd).addScaledVector(upB,(h.skinKey&&h.skinKey.indexOf('"halo"')>=0?.26:.18)*S);orientYZ(h.hat,upB,a.hy?backB.clone().applyAxisAngle(YAX,a.hy*.78):backB);h.hat.scale.setScalar(S);h.hat.visible=h.hat.visible&&vis}
  if(h.eter)eterTick(h,p,a,dt,o);
  /* estela circular de la bola */
  if(ball>.25){h.ballFx.visible=true;h.piv.getWorldPosition(h.ballFx.position);h.ballFx.quaternion.setFromUnitVectors(ZAX,axisW.clone().normalize());h.ballFx.scale.setScalar(.46*S);const c=lc((G&&p===G.p?(SKINS[SV.skin]||SKINS.azul).glow||(SKINS[SV.skin]||SKINS.azul).acc:'#bff0ff'));h.ballFx.material.color.copy(c).multiplyScalar(2.2);h.ballFx.material.opacity=ball*.55}else h.ballFx.visible=false;
  /* visor: se ilumina con la voz al hablar y «parpadea» (se atenúa un instante) cada 2–6 s si brilla */
  a.bkT=(a.bkT==null?2+Math.random()*4:a.bkT)-dt;if(a.bkT<=0){a.bkP=.13;a.bkT=2+Math.random()*4}if(a.bkP>0)a.bkP-=dt;
  const fl2=p.flash>0?Math.min(1,p.flash*3):0,tv=a.talkV||0,bk=a.bkP>0?.3:1;for(const m of h.mats){const u=m.userData.u;if(u){u.uFlash.value=fl2*(G&&p===G.p?.6:1.2);if(u.uTalk){u.uTalk.value=tv;u.uBlink.value=bk}}}
  h.root.visible=vis;
  if(o.alpha!=null){for(const m of h.mats){m.transparent=o.alpha<.99;m.opacity=o.alpha}if(h.cape){h.cape.material.transparent=o.alpha<.99;h.cape.material.opacity=o.alpha}}
  return{F,side,swD,big};
}
function swingPose(p,F,S,U){
  const t=clamp(1-p.sw/.26,0,1),c=p.combo||1,ez=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
  const H=(phi,y)=>F.clone().multiplyScalar(Math.cos(phi)).addScaledVector(S,Math.sin(phi)).setY(y);
  if(c===3){const w=ez(0,.28,t),st=ez(.28,.5,t),be=1+w*1.1-st*2.9;
    return{dir:F.clone().multiplyScalar(Math.cos(be)).addScaledVector(U,Math.sin(be)).addScaledVector(S,.12),twist:-.15*w+.1*st,bend:-.25*w+.75*st,hop:slamHop(t),l:F.clone().multiplyScalar(.6).addScaledVector(S,-.6).setY(-.3),big:true}}
  const s=c===2?-1:1,w=ez(0,.2,t),st=ez(.18,.52,t),ft=ez(.52,1,t),phi=s*(1.25+.65*w-3*st-.25*ft),vy=[0,.3,-.25][p.swV|0]||0;   /* variación: horizontal, ascendente o descendente */
  return{dir:H(phi,(c===2?-.42+.8*st:-.05-.12*st)+vy*(1-1.6*st)),twist:phi*(.42+.06*(p.swV|0)),bend:.18+.25*st,hop:0,l:H(-phi*.5-s*1.2,.05).multiplyScalar(.8),big:false};
}
function dropHuman(h){if(!h)return;for(const o of [h.root,h.sword,h.shield,h.cape,h.hat,h.ballFx])if(o&&o.parent)o.parent.remove(o)}
/* ---------------- enemigos ---------------- */
function mkEnemyVis(e){
  const g=new THREE.Group(),v={obj:g,type:e.type};
  if(e.type==='ev'){const body=new THREE.Group();const cl=new THREE.Mesh(AK.cloak,AK.mGhost.clone());cl.castShadow=true;body.add(cl);const hd=new THREE.Mesh(AK.hood,AK.mHood);hd.scale.setScalar(.26);hd.position.set(-.03,.37,0);hd.castShadow=true;body.add(hd);const fc=new THREE.Mesh(AK.sph,AK.mVoid);fc.scale.set(.1,.13,.14);fc.position.set(.1,.35,0);body.add(fc);
    v.eyes=[];for(const s of [-1,1]){const ey=new THREE.Mesh(AK.sph,AK.mEye('#e8ffff'));ey.scale.set(.022,.036,.028);ey.position.set(.19,.37,s*.065);body.add(ey);v.eyes.push(ey)}
    v.hands=[];for(const s of [-1,1]){const hn=new THREE.Mesh(AK.sph,v.cl=cl.material);hn.scale.set(.055,.075,.05);hn.position.set(.15,.05,s*.3);body.add(hn);v.hands.push(hn)}v.body=body;v.mat=cl.material;g.add(body)}
  else if(e.type==='ta'&&R3.gltf.robot){const r=THREE.SkeletonUtils.clone(R3.gltf.robot.scene);r.scale.setScalar(AK.rsc);r.traverse(c=>{if(c.isMesh){c.castShadow=true;c.receiveShadow=true;c.material=c.material.clone();if(c.material.name==='Main'){c.material.color.set(0xe8b23a);c.material.roughness=.35;c.material.metalness=.4}}});
    const mx=new THREE.AnimationMixer(r),A={};for(const cl of R3.gltf.robot.animations)A[cl.name]=mx.clipAction(cl);A.Walking.play();v.mx=mx;v.A=A;v.cur='Walking';v.model=r;g.add(r)}
  else if(e.type==='es'){v.parts=[];for(const o of [[-.2,0,0,.28],[.18,-.03,.05,.26],[0,.2,-.05,.25],[-.02,-.15,.12,.24],[.05,.05,-.2,.22],[.12,.15,.15,.2]]){const s=new THREE.Mesh(AK.sph,AK.mCloud);s.position.set(o[0],o[1],o[2]);s.scale.setScalar(o[3]);s.castShadow=true;g.add(s);v.parts.push([s,o])}
    const core=new THREE.Mesh(AK.sph,AK.mEye('#ff3b5c'));core.scale.setScalar(.13);g.add(core);v.core=core;
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(18),3));v.bolt=new THREE.Line(lg,new THREE.LineBasicMaterial({color:new THREE.Color(4,.8,1),toneMapped:false}));g.add(v.bolt)}
  else if(e.type==='dd'){const q=new THREE.Mesh(AK.qGeo,AK.mDoubt);q.castShadow=true;g.add(q);const dot=new THREE.Mesh(AK.sph,AK.mDoubt);dot.scale.setScalar(.07);dot.position.y=-.1;g.add(dot);const ey=new THREE.Mesh(AK.sph,AK.mEye('#fff4ff'));ey.scale.setScalar(.05);ey.position.set(.06,.34,.14);g.add(ey);v.q=g}
  else if(e.type==='boss'){const burn=e.vpal==='burn';let mb=AK.mBoss,mc=AK.mBossCore;if(burn){mb=AK.mBoss.clone();mb.color.set(0x2a0e06);mb.emissive.set(0xff3a08);mb.emissiveIntensity=.55;mc=AK.mBossCore.clone();mc.color.set(0xffd0a0);mc.emissive.set(0xff6a1a)}v.coreMat=mc;v.c1=burn?0xff6a1a:0x8a50ff;v.c2=burn?0xffd040:0xff3b8a;v.oc=burn?'#ffa040':'#b58cff';v.gc=burn?'#ff6a1a':'#8a50ff';v.gc2=burn?'#ffd040':'#ff3b8a';const cl=new THREE.Mesh(AK.cloak,mb);cl.castShadow=true;g.add(cl);v.cl=cl;const core=new THREE.Mesh(AK.sph,mc);g.add(core);v.core=core;const hd=new THREE.Mesh(AK.hood,mb);g.add(hd);v.hd=hd;
    v.eyes=[];for(const s of [-1,1]){const ey=new THREE.Mesh(AK.sph,AK.mEye(burn?'#ffe040':'#ff2a55'));g.add(ey);v.eyes.push([ey,s])}
    v.spk=[];for(let k=0;k<7;k++){const c=new THREE.Mesh(AK.cone,MT.darkMetal);c.castShadow=true;g.add(c);v.spk.push(c)}
    v.orbs=[];for(let k=0;k<4;k++){const o2=new THREE.Mesh(AK.sph,AK.mEye('#b58cff'));SCENE.add(o2);v.orbs.push(o2)}
    v.claws=[];for(const s of [-1,1]){const c=new THREE.Mesh(AK.sph,mb);c.castShadow=true;g.add(c);v.claws.push([c,s])}}
  else if(e.type==='imp'){v.h=mkHuman(e.skinK==='PERFSK'?PERFSK:IMPSK);g.add(v.h.root)}
  if(e.elite){const r=new THREE.Mesh(AK.ring,MT.add(col3('#ffd84a').multiplyScalar(1.6)));g.add(r);v.eRing=r}
  SCENE.add(g);return v;
}
function syncEnemy(e,v,dt){
  const g=v.obj,X=e.x/T,Z=e.y/T,hit=e.flash>0,sq=e.sq||0,vf=e.vf!=null?e.vf:0,spn=e.spawnT>0?1-e.spawnT/.9:1,S=(e.elite?1.18:1)*spn;
  if(e.vz||e.air){e.air=(e.air||0)+(e.vz||0)*dt;e.vz=(e.vz||0)-24*dt;if(e.air<=0){if((e.vz||0)<-5){ringFx(X,.05,Z,.6,'#cdbd9a',.6);for(let i=0;i<5;i++)part(e.x+rnd(-5,5),e.y+rnd(-4,4),'#cdbd9a',40)}e.air=0;e.vz=0}}
  g.position.set(X,e.air||0,Z);g.rotation.set(0,0,0);g.scale.setScalar(S);if(e.air>.05)g.rotation.x=-Math.min(.6,e.air*.25);
  if(spn<1){ringFx(X,.04,Z,.75,'#b58cff',1-spn);glow(X,.4,Z,1.6*(1-spn),'#7a40d0',.6)}
  if(hit)glow(X,.6,Z,1.4,'#ffffff',.6);
  if(e.type==='ev'){const b=v.body,tele=e.st==='t',dash=e.st==='d',by=.5+Math.sin(tt*5+e.t)*.06;b.position.set(0,by,0);b.rotation.set(0,-vf,Math.sin(tt*3+e.t)*.07);b.scale.set((dash?1.35:1)*(1+sq*.2),(dash?.85:1)*(1-sq*.25),(dash?.85:1)*(1+sq*.2));
    v.mat.emissive.setHex(tele&&((tt*16)|0)%2?0xff3050:0x16a8c8);for(const ey of v.eyes)ey.material.color.copy(col3(tele?'#ff5470':'#e8ffff')).multiplyScalar(4);v.hands.forEach((hn,i)=>hn.position.x=.15+Math.sin(tt*4+i)*.05);
    if(dash)for(let i=1;i<=3;i++)glow(X-Math.cos(vf)*i*.3,by,Z-Math.sin(vf)*i*.3,.8/i,'#38e8ff',.35/i)}
  else if(e.type==='ta'&&v.mx){const want=e.st==='c'?'Running':e.st==='w'?'Punch':e.st==='s'?'Idle':'Walking';if(want!==v.cur){v.A[v.cur].fadeOut(.15);v.A[want].reset().fadeIn(.15).play();v.cur=want}v.A.Running.timeScale=1.6;v.mx.update(dt);
    v.model.rotation.set(e.st==='s'?.35:(e.st==='c'?.25:0),PI/2-vf,0);if(e.st==='w')v.model.position.x=Math.sin(tt*60)*.02;
    if(e.st==='s')for(let i=0;i<3;i++){const an=tt*6+i*2.1;glow(X+Math.cos(an)*.3,1.05,Z+Math.sin(an)*.3,.25,'#ffffff',.8)}}
  else if(e.type==='es'){const bob=.56+Math.sin(tt*3+e.t)*.08,pul=1+Math.sin(tt*7)*.05;v.parts.forEach(([s,o])=>{s.position.set(o[0],bob+o[1]+Math.sin(tt*2+o[0]*9)*.03,o[2]);s.scale.setScalar(o[3]*pul*(1+sq*.2))});v.core.position.y=bob;
    const P=v.bolt.geometry.attributes.position,fr=(tt*9)|0;for(let i=0;i<6;i++){const k=i/5;P.setXYZ(i,(hh(fr,i)-.5)*.5*k+Math.cos(hh(fr,9)*6)*.35*k,bob+(hh(i,fr)-.5)*.3,(hh(fr*3,i)-.5)*.5*k+Math.sin(hh(fr,9)*6)*.35*k)}P.needsUpdate=true;v.bolt.visible=hh(fr,1)>.4;
    glow(X,bob,Z,2.4,'#ff3b5c',.18+.06*Math.sin(tt*5));ringFx(X,.05,Z,3,'#ff3b5c',.25)}
  else if(e.type==='dd'){const vv=e.vis==null?1:e.vis,cast=e.st==='c',by=.62+Math.sin(tt*2.4+e.t)*.08;g.scale.setScalar(S*Math.max(.01,vv));g.position.y=by-.2;g.rotation.y=-vf+PI/2;AK.mDoubt.emissiveIntensity=cast?1.4:.5;glow(X,by,Z,1.4*vv,'#b9a8e8',cast?.5:.22);
    for(let k=0;k<3;k++){const an=tt*2+k*2.1;glow(X+Math.cos(an)*.42,by+Math.sin(tt*3+k)*.15,Z+Math.sin(an)*.42,.18*vv,'#e8d8ff',.9)}}
  else if(e.type==='boss'){const R=e.r/T,ph=e.max?e.hp/e.max:1,p3=ph<.3,hov=R*1.2+Math.sin(tt*2)*.12,ang=vf;g.scale.setScalar(1);
    v.cl.position.set(0,hov-R*.2,0);v.cl.scale.set(R*3.3,R*2.4,R*3.3);v.cl.rotation.set(0,-ang,Math.sin(tt*1.5)*.05);v.core.position.set(0,hov,0);v.core.scale.setScalar(R*.9);v.coreMat.emissive.setHex(e.flash>0?0xffffff:p3?v.c2:v.c1);
    v.hd.position.set(-Math.cos(ang)*R*.12,hov+R*.38,-Math.sin(ang)*R*.12);v.hd.scale.set(R*.95,R*.85,R*.95);v.hd.rotation.y=-ang;
    v.eyes.forEach(([ey,s])=>{ey.position.set(Math.cos(ang)*R*.85-Math.sin(ang)*s*R*.22,hov+R*.25,Math.sin(ang)*R*.85+Math.cos(ang)*s*R*.22);ey.scale.set(R*.08,R*.12,R*.08)});
    v.spk.forEach((c,k)=>{const a=-PI*.6+k/6*PI*1.2,lx=Math.cos(a)*R*.1-R*.15,lz=Math.sin(a)*R*.62;c.position.set(Math.cos(ang)*lx-Math.sin(ang)*lz,hov+R*1.05,Math.sin(ang)*lx+Math.cos(ang)*lz);c.scale.set(R*.09,R*(.45+(k%2)*.25),R*.09);c.rotation.set(Math.sin(a)*.4,0,-.25)});
    v.claws.forEach(([c,s])=>{c.position.set(Math.cos(ang)*R*.3-Math.sin(ang)*s*R*1.32,hov-R*.05+Math.sin(tt*3+s)*R*.12,Math.sin(ang)*R*.3+Math.cos(ang)*s*R*1.32);c.scale.set(R*.32,R*.26,R*.26)});
    v.orbs.forEach((o2,k)=>{const a=tt*1.4+k*PI/2;o2.position.set(X+Math.cos(a)*R*1.7,hov+Math.sin(tt*2+k)*R*.4,Z+Math.sin(a)*R*1.7);o2.scale.setScalar(R*.14);o2.material.color.copy(col3(p3?v.gc2:v.oc)).multiplyScalar(4);glow(o2.position.x,o2.position.y,o2.position.z,R*1.2,v.oc,.4)});
    glow(X,hov,Z,R*5,p3?v.gc2:v.gc,.1);ringFx(X,.05,Z,R*2.1,v.oc,.35)}
  else if(e.type==='imp'){syncHuman(v.h,e,dt,{scale:1.14,solid:true});g.position.set(0,0,0);g.scale.setScalar(1);
    glow(X,.8,Z,1.8,'#8a5aff',.08+.04*Math.sin(tt*4));if(e.st==='rec'||e.st==='stun')for(let i=0;i<3;i++){const an=tt*6+i*2.1;glow(X+Math.cos(an)*.3,1.75,Z+Math.sin(an)*.3,.25,'#ffffff',.8)}
    if(e.st==='tc'||e.st==='ts')glow(X,1,Z,2.6,'#ff5470',.3+.2*Math.sin(tt*30))}
  if(e.stunT>0){const hy=e.type==='imp'?1.8:e.type==='ta'?1.05:.95;for(let i=0;i<3;i++){const an=tt*7+i*2.1;glow(X+Math.cos(an)*.3,hy,Z+Math.sin(an)*.3,.28,'#fff2a0',.9)}}
  roarPose(e,g,dt);if(rxPose(e,g,dt)){}else if(e.flash>0&&e.ha!=null&&e.type!=='boss'){const k=Math.min(1,e.flash/.12);g.rotation.x+=Math.sin(e.ha)*k*.42;g.rotation.z-=Math.cos(e.ha)*k*.42;g.position.x+=Math.cos(e.ha)*k*.08;g.position.z+=Math.sin(e.ha)*k*.08}
  if(v.eRing){v.eRing.scale.set(e.r/T*1.6/S,1,e.r/T*1.6/S);v.eRing.position.y=.06;v.eRing.material.color.copy(col3('#ffd84a')).multiplyScalar(1.2+.6*Math.sin(tt*6))}
}
/* ---------------- objetos de nivel ---------------- */
function mkTokenModel(k){
  const g=new THREE.Group(),S=(m,mat,sx,sy,sz,x,y,z,rx,ry,rz)=>{const o=new THREE.Mesh(m,mat);o.scale.set(sx,sy,sz);o.position.set(x||0,y||0,z||0);o.rotation.set(rx||0,ry||0,rz||0);o.castShadow=true;g.add(o);return o};
  const pm=c=>new THREE.MeshStandardMaterial({color:col3(c),roughness:.55}),em=(c,i)=>new THREE.MeshStandardMaterial({color:col3(c),emissive:col3(c),emissiveIntensity:i||1,roughness:.3});
  switch(k){
    case 'book':S(AK.box,pm('#a8262a'),.3,.4,.12);S(AK.box,pm('#f4ecd8'),.27,.37,.1,.02);S(AK.box,MT.gold,.12,.12,.02,0,0,.065);break;
    case 'scroll':S(AK.cyl,pm('#f0e2b8'),.11,.42,.11,0,0,0,0,0,PI/2);for(const x of [-.23,.23])S(AK.cyl,MT.wood,.13,.04,.13,x,0,0,0,0,PI/2);S(AK.sph,pm('#c0302a'),.07,.07,.07,0,0,.12);break;
    case 'code':S(AK.box,em('#2cf2a3',1.4),.34,.34,.34);break;
    case 'thesis':['#2a4a7a','#7a2a2a','#2a6a3a'].forEach((c,i)=>S(AK.box,pm(c),.34,.1,.26,0,-.12+i*.12,0,0,i*.25,0));S(AK.cyl,MT.gold,.07,.1,.07,0,.24);break;
    case 'contract':S(AK.box,pm('#ffffff'),.32,.42,.03);S(AK.cyl,em('#c0302a',.6),.05,.02,.05,.05,-.13,.02,PI/2);break;
    case 'coin':S(AK.cyl,MT.gold,.25,.06,.25,0,0,0,PI/2);break;
    case 'gear':S(new THREE.TorusGeometry(.18,.06,10,24),MT.metal,1,1,1);for(let i=0;i<8;i++){const a=i/8*PI*2;S(AK.box,MT.metal,.08,.08,.08,Math.cos(a)*.25,Math.sin(a)*.25,0)}break;
    case 'chart':for(let i=0;i<3;i++)S(AK.box,em('#3fcf9a',.8),.1,.12+i*.1,.1,(i-1)*.14,-.15+(.12+i*.1)/2);S(AK.cone,MT.gold,.06,.12,.06,.15,.22,0,0,0,-.5);break;
    case 'cert':S(AK.cyl,AK.mGoldE,.2,.04,.2,0,.05,0,PI/2);S(AK.cyl,em('#9fd0ff',.8),.13,.05,.13,0,.05,.012,PI/2);S(AK.box,pm('#2a4a9a'),.07,.24,.02,-.07,-.18,-.01,0,0,.3);S(AK.box,pm('#2a4a9a'),.07,.24,.02,.07,-.18,-.01,0,0,-.3);break;
    case 'heartT':for(const sx of [-1,1])S(AK.sph,em('#ff5a7a',.7),.12,.12,.1,sx*.085,.07,0);S(AK.box,em('#ff5a7a',.7),.16,.16,.13,0,-.04,0,0,0,PI/4);break;
    case 'seed':S(AK.cyl,pm('#8a5a3a'),.13,.16,.13,0,-.15,0);S(AK.cyl,pm('#3a2a1a'),.12,.02,.12,0,-.07,0);S(AK.cyl,em('#5ad06a',.4),.02,.22,.02,0,.04,0);S(AK.sph,em('#7aff8a',.8),.09,.03,.05,.07,.13,0,0,0,.5);S(AK.sph,em('#7aff8a',.8),.09,.03,.05,-.07,.1,0,0,0,-.5);break;
    case 'star':for(let i=0;i<5;i++)S(AK.cone,AK.mGoldE,.07,.22,.04,Math.sin(i/5*PI*2)*.12,Math.cos(i/5*PI*2)*.12,0,0,0,-i/5*PI*2);break;
    default:S(AK.sph,em('#ffe27a'),.2,.2,.2);
  }
  return g;
}
const TOKV=new Map();
function syncTokens(){
  const k=G.L.tm||'book';
  for(const t of G.tokens){let v=TOKV.get(t);if(t.got){if(v){SCENE.remove(v.g);TOKV.delete(t)}continue}
    if(!v){const g=new THREE.Group(),m=mkTokenModel(k);g.add(m);const beam=new THREE.Mesh(AK.beamGeo,new THREE.MeshBasicMaterial({map:R3.tex.beam,color:new THREE.Color(1.6,1.5,.9),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));beam.scale.set(1,3.4,1);beam.position.y=1.7;g.add(beam);SCENE.add(g);v={g,m};TOKV.set(t,v)}
    const X=t.x/T,Z=t.y/T,by=.6+Math.sin(tt*3+t.ph)*.08;v.g.position.set(X,0,Z);v.m.position.y=by;v.m.rotation.y=tt*1.8;glow(X,by,Z,1.6,'#fff2a0',.35);ringFx(X,.04,Z,.48+Math.sin(tt*4)*.04,'#ffe27a',.7)}
  for(const [t,v] of TOKV)if(!G.tokens.includes(t)){SCENE.remove(v.g);TOKV.delete(t)}
}
function syncItems(){
  for(const it of G.items){const X=it.x/T,Z=it.y/T,bob=.42+Math.sin(tt*6+it.t*5)*.05;
    if(it.type==='c'){const m=poolGet('coin',()=>{const o=new THREE.Mesh(AK.cyl,MT.gold);o.scale.set(.15,.045,.15);o.castShadow=true;return o});m.position.set(X,bob,Z);m.rotation.set(PI/2,0,tt*4);glow(X,bob,Z,.6,'#ffe27a',.3)}
    else{const m=poolGet('heart',()=>{const g=new THREE.Group(),mt=new THREE.MeshPhysicalMaterial({color:0xff3b5c,emissive:0x801020,roughness:.2,clearcoat:1});for(const s of [-1,1]){const b=new THREE.Mesh(AK.sph,mt);b.scale.setScalar(.1);b.position.set(s*.075,.06,0);g.add(b)}const c=new THREE.Mesh(AK.box,mt);c.scale.set(.14,.14,.12);c.rotation.z=PI/4;c.position.y=-.03;g.add(c);return g});m.position.set(X,bob,Z);m.rotation.y=tt*4;glow(X,bob,Z,.7,'#ff3b5c',.3)}}
}
/* ---------------- luces puntuales dinámicas ---------------- */
function setLights(cx,cz){
  const L=[],E=ENV,dark=E.sunI<2;
  const add=(x,y,z,c,k)=>{const d=Math.hypot(x-cx,z-cz);if(d<16)L.push([x,y,z,c,k,d])};
  if(G&&G.p){
    if(G.torches)for(const t of G.torches){const f=.85+Math.sin(tt*11+t.x*3)*.1+Math.sin(tt*23+t.x)*.05;add(t.x,t.st==='lamp'?1.35:1.15,t.z,t.c||E.flame,(dark?8:3.5)*f)}
    for(const e of G.enemies){if(e.type==='boss')add(e.x/T,1.5,e.y/T,'#a060ff',30);else if(e.type==='es')add(e.x/T,.6,e.y/T,'#ff3b5c',6)}
    for(const t of G.tokens)if(!t.got)add(t.x/T,.8,t.y/T,'#ffe27a',5);
    for(const q of G.projs)add(q.x/T,.5,q.y/T,q.c,3);
    if(G.doorOpen&&G.door){const d=doorInfo();add(d.x-d.nx,1,d.z-d.nz,'#ffe27a',12*DOORK)}
    if(G.ghost)add(G.ghost.x/T,1.4,G.ghost.y/T,'#fff0c0',8*(G.ghost.a||0));
    if(G.pet&&G.pet.px!=null)add(G.pet.px,G.pet.ph,G.pet.pz,'#7df9ff',dark?5:2);
    if(CINE&&CINE.foe){const f=CINE.foe;add(f.x+Math.cos(f.face)*1.2,3.1,f.z+Math.sin(f.face)*1.2,FOE_COL[f.k]||'#a060ff',14*(1-Math.min(1,f.o2||0)));L.push([f.x,1.2,f.z,FOE_COL[f.k]||'#a060ff',8,-1])}
  }
  L.sort((a,b)=>a[5]-b[5]);
  R3.lights.forEach((l,i)=>{const s=L[i];if(s){l.position.set(s[0],s[1],s[2]);l.color.copy(col3(s[3]));l.intensity=s[4];l.visible=true}else{l.intensity=0}});
}
/* ---------------- sincronización por fotograma ---------------- */
let LASTF=0,PASSB=false;
function syncWorld(dt){
  poolsBegin();
  const p=G.p;
  if(!R3.hero)R3.hero=mkHuman(SKINS[SV.skin]||SKINS.azul);
  setSkin(R3.hero,SKINS[SV.skin]||SKINS.azul);
  if(R3.hero.sc!==SCENE||!R3.hero.root.parent)humanTo(R3.hero,SCENE);
  let hlk=null;if(state==='play'&&!p.dead){const e=p.lock&&!p.lock.dead?p.lock:nearest(80);if(e)hlk=[e.x/T,e.y/T]}
  const hs=syncHuman(R3.hero,p,dt,{look:hlk});
  /* objeto levantado en cinemática */
  if(CINE&&CINE.item!=null&&p.an&&p.an.pose==='raise'){if(!R3.held||R3.held.k!==CINE.item){if(R3.held)SCENE.remove(R3.held.g);R3.held={k:CINE.item,g:mkTokenModel(CINE.item)};SCENE.add(R3.held.g)}R3.held.g.position.set(p.x/T,1.72+Math.sin(tt*3)*.05,p.y/T);R3.held.g.rotation.y=tt*1.5;R3.held.g.scale.setScalar(.85);glow(p.x/T,1.72,p.y/T,2.2,'#fff2a0',.45)}
  else if(R3.held){SCENE.remove(R3.held.g);R3.held=null}
  /* actores secundarios */
  const seen=new Set();R3.af=(R3.af||0)+1;
  /* detalle 3: los personajes lejanos (más de 14 casillas) se animan en fotogramas alternos, con el tiempo acumulado */
  const half=(v,x,y)=>QL.det>=3&&hyp(x-G.c3.x,y-G.c3.y)>14*T&&((R3.af+(v.ph||(v.ph=1+(Math.random()*2|0))))&1)===1;
  const human=(key,ent,skin,o)=>{let v=R3.vis.get(key);if(!v){v={h:mkHuman(skin),obj:null};v.obj=v.h.root;humanTo(v.h,SCENE);R3.vis.set(key,v)}seen.add(key);
    if(G.L.world&&hyp(ent.x-G.c3.x,ent.y-G.c3.y)>26*T){for(const o2 of [v.h.root,v.h.sword,v.h.shield,v.h.cape,v.h.hat])if(o2)o2.visible=false;return v}
    v.acc=(v.acc||0)+dt;if(half(v,ent.x,ent.y))return v;
    setSkin(v.h,skin);syncHuman(v.h,ent,v.acc,o);v.acc=0;return v};
  for(const n of G.npcs||[]){human(n,n,n.skin,{solid:true,noSword:true,noShield:true,scale:n.skin.sc||1,look:state==='play'&&hyp(n.x-G.p.x,n.y-G.p.y)<5.5*T?[G.p.x/T,G.p.y/T]:null});if(n.i===0){const b=poolGet('npcMark',()=>{const o=new THREE.Mesh(AK.box,new THREE.MeshBasicMaterial({color:new THREE.Color(3,2.4,.6),toneMapped:false}));return o});b.scale.set(.06,.22,.06);b.position.set(n.x/T,1.75+Math.sin(tt*4)*.06,n.y/T)}}
  const fut=(CINE&&CINE.fut)||G.ghost;
  if(fut){human(fut,fut,FUTSK,{solid:true,scale:1.05,alpha:Math.max(.02,fut.a||0),noShield:true});glow(fut.x/T,.25,fut.y/T,1.4*(fut.a||0),'#fff2c0',.06);for(let k=0;k<6;k++){const an=tt*1.3+k*1.05;glow(fut.x/T+Math.cos(an)*.75,.15+((tt*.5+k*.3)%1.2),fut.y/T+Math.sin(an)*.75,.1,'#ffe9a0',.18*(fut.a||0))}}
  for(const e of G.enemies){if(e.pvp)continue;let v=R3.vis.get(e);if(!v){v=mkEnemyVis(e);R3.vis.set(e,v)}seen.add(e);
    v.acc=(v.acc||0)+dt;if(!e.dead&&e.type!=='boss'&&half(v,e.x,e.y))continue;syncEnemy(e,v,v.acc);v.acc=0}
  R3.visSeen=seen;if(G.L.world)syncWorldObjs(dt);
  for(const [k,v] of R3.vis)if(!seen.has(k)){if(v.h)dropHuman(v.h);if(v.obj&&v.obj.parent)v.obj.parent.remove(v.obj);if(v.g&&v.g.parent)v.g.parent.remove(v.g);if(v.orbs)v.orbs.forEach(o=>SCENE.remove(o));R3.vis.delete(k)}
  syncTokens();syncItems();
  /* hierba cortada */
  if(R3.cutGrass){const cg=R3.cutGrass,M=new THREE.Matrix4();let ch=false;G.grass.forEach((g,i)=>{if(g.cut&&!cg.cut[i]){cg.cut[i]=true;cg.m.getMatrixAt(i,M);M.scale(new V3(0,0,0));cg.m.setMatrixAt(i,M);ch=true}});if(ch)cg.m.instanceMatrix.needsUpdate=true}
  /* puerta */
  if(R3.door){const ea=DOORK*DOORK*(3-2*DOORK);R3.door.panels[0].rotation.y=ea*1.35;R3.door.panels[1].rotation.y=-ea*1.35;R3.door.glow.material.opacity=DOORK*(.6+.2*Math.sin(tt*5))}
  /* proyectiles */
  for(const q of G.projs){const X=q.x/T,Z=q.y/T;glow(X,.52,Z,q.r/T*5,q.c,1);const s=poolGet('core',()=>new THREE.Mesh(AK.sph,new THREE.MeshBasicMaterial({toneMapped:false})));s.position.set(X,.52,Z);s.scale.setScalar(q.r/T*1.2);s.material.color.copy(col3(q.c)).multiplyScalar(3);const sp=Math.hypot(q.vx,q.vy)||1;for(let i=1;i<=3;i++)glow(X-q.vx/sp*i*.14,.52,Z-q.vy/sp*i*.14,q.r/T*(3.2-i*.6),q.c,.5/i)}
  /* fijado */
  const lk=p.lock;AK.lock.visible=!!(lk&&!lk.dead);if(AK.lock.visible){const r=lk.r/T*1.3+.12+Math.sin(tt*8)*.04;AK.lock.position.set(lk.x/T,.06,lk.y/T);AK.lock.children[0].scale.set(r,1,r);const ar=AK.lock.getObjectByName('arrow');ar.position.y=lk.r/T*1.6+1.1+Math.sin(tt*8)*.06;ar.rotation.y=tt*3}
  /* estela de la espada */
  AK.trail.visible=false;
  {const tr=R3.hero.tr;if(tr&&tr.length>2){const b=new THREE.CatmullRomCurve3(tr.map(q=>q[0])),t2=new THREE.CatmullRomCurve3(tr.map(q=>q[1])),sk=SKINS[SV.skin]||SKINS.azul,c=C(p.combo===3||p.spin>0?'#fff2a0':(sk.glow||'#bff0ff'));
    for(let i=0;i<24;i++){const u=i/23,A=b.getPoint(u),Bp=t2.getPoint(u),al=Math.pow(u,1.6);AK.tPos.set([A.x,A.y,A.z,Bp.x,Bp.y,Bp.z],i*6);AK.tCol.set([c[0]*al*.15,c[1]*al*.15,c[2]*al*.15,c[0]*al*1.9,c[1]*al*1.9,c[2]*al*1.9],i*6)}
    AK.trail.geometry.attributes.position.needsUpdate=true;AK.trail.geometry.attributes.color.needsUpdate=true;AK.trail.geometry.computeBoundingSphere();AK.trail.visible=true}}
  /* impactos: destello, tajo luminoso y punzón de cámara */
  for(const q of G.hits||[]){const k=q.t/.28;if(k>=1)continue;const X=q.x/T,Z=q.y/T;glow(X,.62,Z,(q.big?2.6:1.7)*(1-k*.6),'#ffffff',(1-k)*1.1);slashFx(X,.62,Z,(q.big?1.9:1.3)*(.8+k*.6),q.rot,q.big?'#ffe9a0':'#bff0ff',(1-k)*1.2);if(k<.4)ringFx(X,.08,Z,.4+k*1.6,'#ffffff',(1-k/.4)*.6)}
  /* sombras de contacto */
  {const air=p.an?p.an.air||0:0;blob(p.x/T,p.y/T,.5,.6*(1-Math.min(.7,air)))}
  for(const n of G.npcs||[])if(hyp(n.x-G.c3.x,n.y-G.c3.y)<22*T)blob(n.x/T,n.y/T,.48,.5);
  for(const e of G.enemies)if(!e.dead&&!e.pvp&&!(e.spawnT>.6))blob(e.x/T,e.y/T,e.type==='boss'?e.r/T*1.6:e.type==='imp'?.55:e.r/T*1.6,e.type==='dd'?.25*(e.vis==null?1:e.vis):e.type==='es'?.3:.5);
  for(const t of G.tokens)if(!t.got)blob(t.x/T,t.y/T,.35,.35);
  /* polvo al correr */
  if(p.an&&p.an.spd>.85&&!(p.rl>0)&&!(p.jmp>0)&&Math.random()<dt*7&&state==='play')part(p.x-Math.cos(p.an.vf)*4,p.y-Math.sin(p.an.vf)*4+2,'#cdbd9a',22);
  if(CINE&&CINE.foe)syncFoe(CINE.foe,dt);else if(R3.foeV)for(const k in R3.foeV)R3.foeV[k].g.visible=false;
  /* aura dramática de las cinemáticas */
  if(CINE&&CINE.orb){const o=CINE.orb,y=o.y+gH(o.x,o.z),pu=.85+.15*Math.sin(tt*9);glow(o.x,y,o.z,o.s*3.2*pu,'#ffe9a0',.7*o.a);glow(o.x,y,o.z,o.s*1.1,'#ffffff',1.4*o.a);{const m=poolGet('core',()=>new THREE.Mesh(AK.sph,new THREE.MeshBasicMaterial({toneMapped:false})));m.position.set(o.x,y,o.z);m.scale.setScalar(.16*o.a*pu+.001);m.material.color.setRGB(4,3.4,1.8)}for(let k=0;k<4;k++){const an=tt*2+k*1.57;glow(o.x+Math.cos(an)*o.s*.5,y+Math.sin(an*1.3)*.15,o.z+Math.sin(an)*o.s*.5,.12,'#fff2a0',.6*o.a)}}
  if(CINE&&CINE.vfx){const v=CINE.vfx;v.t=(v.t||0)+dt;const k=Math.min(1,v.t*1.5);glow(v.x,.2,v.z,3.6*k,v.c||'#5a1a7a',.2*k);glow(v.x,.15,v.z,1.6*k,'#ff3b5c',.1*k);for(let i=0;i<3;i++)ringFx(v.x,.06+i*.5,v.z,(1.2+i*.4+Math.sin(tt*3+i)*.1)*k,v.c2||'#b58cff',.45*k);if(Math.random()<dt*30)part(v.x*T+rnd(-12,12),v.z*T+rnd(-12,12),v.c2||'#b58cff',40)}
  if(p.spin>0){const k=1-p.spin/SPINT;ringFx(p.x/T,.75,p.y/T,1.15,'#fff2a0',(1-k)*1.2);ringFx(p.x/T,.7,p.y/T,.95,'#bff0ff',(1-k)*.8)}
  if(p.chg>=CHGT&&!p.dead)glow(p.x/T,.7,p.y/T,1.6,'#fff2a0',.35+.2*Math.sin(tt*20));
  if(p.rech&&!p.dead){const u=(tt*1.4)%1,u2=(tt*1.4+.5)%1;glow(p.x/T,.9,p.y/T,2.4,'#7dffa0',.26+.12*Math.sin(tt*10));ringFx(p.x/T,.05+u*1.7,p.y/T,1-u*.45,'#7dffa0',.7*(1-u));ringFx(p.x/T,.05+u2*1.7,p.y/T,1-u2*.45,'#ffe27a',.5*(1-u2));ringFx(p.x/T,.04,p.y/T,1.1+.08*Math.sin(tt*8),'#7dffa0',.5)}
  /* partículas, anillos, restos */
  let n=0;const P=AK.pPos,Cc=AK.pCol,Sz=AK.pSz;
  for(const q of G.parts){if(n>=320)break;const a=clamp(q.l/q.m,0,1),c=C(q.c);P[n*3]=q.x/T;P[n*3+1]=q.h/T+.25+gH(q.x/T,q.y/T);P[n*3+2]=q.y/T;Cc[n*3]=c[0]*a*1.6;Cc[n*3+1]=c[1]*a*1.6;Cc[n*3+2]=c[2]*a*1.6;Sz[n]=(q.s*.05+.06)*(q.emb?1.4:1);n++}
  n=ambientParticles(n);
  for(let i=n;i<320;i++)Sz[i]=0;AK.pGeo.attributes.position.needsUpdate=true;AK.pGeo.attributes.color.needsUpdate=true;AK.pGeo.attributes.size.needsUpdate=true;
  for(const r of G.rings)ringFx(r.x/T,.1,r.y/T,r.r/T,r.c,clamp(1-r.r/r.max,0,1)*.9);
  if(G.corpses)for(const c of G.corpses){const k=c.t/.7;glow(c.x/T,.5+k*.4,c.y/T,c.r*3*(1+k),c.c,.8*(1-k));glow(c.x/T,.5,c.y/T,c.r*5*k,'#ffffff',.4*(1-k))}
  /* fuego animado */
  if(R3.fires)for(const f of R3.fires){const fr=Math.floor(tt*24+f.o)%64;f.sp.material.map.offset.set((fr%8)/8,1-(Math.floor(fr/8)+1)/8);f.sp.scale.set(.5+Math.sin(tt*9+f.o)*.04,.85,1)}
  for(const b of R3.birds||[]){b.a+=dt*b.s;{const bx=b.cx+Math.cos(b.a)*b.r,bz=b.cz+Math.sin(b.a)*b.r*.8;b.o.position.set(bx,b.y+Math.sin(b.a*2)*.6+Math.max(0,gH(bx,bz)),bz)}b.o.rotation.y=-b.a;b.mx.update(dt)}
  if(R3.water&&R3.water.material.normalMap)R3.water.material.normalMap.offset.set(tt*.01,tt*.006);
  if(MT.pond&&MT.pond.normalMap)MT.pond.normalMap.offset.set(-tt*.03,tt*.02);
  poolsEnd();
}
const PTY={leaves:['#4a8a2a','#6fa63a','#c8a03a'],petals:['#ffb0c8','#ffd0e0','#ffffff'],dust:['#fff4d0'],data:null,embers:null,gold:['#ffe27a','#fff2a0'],motes:['#d8e0ff','#b8a8ff']};
function ambientParticles(n){
  const E=ENV,P=AK.pPos,Cc=AK.pCol,Sz=AK.pSz,pal=PTY[E.ptc];if(!E.ptc||!SV.opt.fx)return n;const kx=G.c3.x/T,kz=G.c3.y/T,cnt=Math.round(60*QL.grass+20);
  for(let i=0;i<cnt&&n<320;i++){const s1=hh(i,7),s2=hh(i,13),s3=hh(i,29);let x,y,z,c,a=.8,sz=.06;
    if(E.ptc==='leaves'||E.ptc==='petals'){const fall=(tt*(.25+s3*.2)+s1*4)%4;x=kx+((s1*20+tt*.6+Math.sin(tt*.7+i)*.6)%20)-10;z=kz+s2*16-8;y=3.8-fall;c=pal[i%pal.length];a=.5;sz=.09}
    else if(E.ptc==='data'||E.ptc==='embers'){x=kx+Math.sin(i*12.9+tt*.15)*9;z=kz+Math.cos(i*78.2+tt*.12)*8;y=(tt*(.3+s3*.4)+s1*5)%5;c=E.ptc==='data'?E.acc:(E.k==='void'?'#c080ff':'#ffb060');a=Math.min(1,(5-y)/2);sz=.07}
    else{x=kx+Math.sin(i*12.9+tt*.15)*9;z=kz+Math.cos(i*78.2+tt*.12)*8;y=.4+((i*1.37+tt*.25)%3.4);c=pal[i%pal.length];a=.5+.4*Math.sin(tt*3+i);sz=.045}
    const cc=C(c);P[n*3]=x;P[n*3+1]=y+gH(x,z);P[n*3+2]=z;Cc[n*3]=cc[0]*a;Cc[n*3+1]=cc[1]*a;Cc[n*3+2]=cc[2]*a;Sz[n]=sz;n++}
  return n;
}
/* ---------------- cámara de juego (lógica de seguimiento en camFollow) ---------------- */
function gameCam(){
  const kx=G.c3.x/T,kz=G.c3.y/T,s=(SV.opt.shake?G.shk:0)*.022,z=bosqCam(G.cz||{d:7.4,h:6.2,f:.95});
  const ox=(Math.sin(tt*41)+Math.sin(tt*67)*.6)*s,oy=(Math.sin(tt*53)+Math.sin(tt*29)*.6)*s-(SV.opt.shake?(G.cbob||0):0);G.cbob=Math.max(0,(G.cbob||0)-.0025);
  const ck=1+(G.cck||0)*.75;
  return{e:[kx+Math.sin(CYV)*z.d*ck+ox,z.h*ck+oy,kz+Math.cos(CYV)*z.d*ck],c:[kx,.5+(z.ty||0),kz],fov:z.f-(G.punch||0)*.14+((G.p&&G.p.sprint)||0)*.16};
}
function lerpCam(a,b,k){const L=(u,v)=>[u[0]+(v[0]-u[0])*k,u[1]+(v[1]-u[1])*k,u[2]+(v[2]-u[2])*k];return{e:L(a.e,b.e),c:L(a.c,b.c),fov:a.fov+(b.fov-a.fov)*k}}
function frameDt(){const d=clamp(tt-LASTF,0,.05);LASTF=tt;return d*(state==='cine'&&CINE&&CINE.ts?CINE.ts:1)}
const SLD=new V3(),SRX=new V3(),SRY=new V3(),STG=new V3();
function drawWorld3D(){
  if(!GLOK)return;
  if(!R3.ready){drawLoading2D();return}
  if(R3.pending)buildStatic();
  if(ENV.k!==(G.L.th||'nature')){setEnv(G.L.th||'nature');applySceneEnv(SCENE,ENV)}else if(R3.env[ENV.hdr]&&SCENE.environment!==R3.env[ENV.hdr])applySceneEnv(SCENE,ENV);
  const dt=frameDt(),p=G.p;
  if(G.L.world)applyTOD();
  let cam=state==='photo'&&G.ph?photoCam():(state==='cine'&&CINE&&CINE.cam)?CINE.cam:gameCam();if(state==='play'&&FIN.on)cam=finCam(cam);
  if(state!=='cine'&&G.camFrom&&G.camBlend>0){const k=1-G.camBlend,e=k*k*(3-2*k);cam=lerpCam(G.camFrom,cam,e)}
  if(!G.L.world&&state==='cine'&&cam.e[1]<2.8){cam={e:[clamp(cam.e[0],1.25,G.w-1.25),cam.e[1],clamp(cam.e[2],1.25,G.h-1.25)],c:cam.c,fov:cam.fov}}
  if(state==='cine'&&cam){const br=.022+.01*Math.sin(tt*.31),dd=Math.hypot(cam.e[0]-cam.c[0],cam.e[2]-cam.c[2]),k=clamp(dd/4,.4,1.4)*br;cam={e:[cam.e[0]+Math.sin(tt*.71)*k+Math.sin(tt*1.93)*k*.3,cam.e[1]+Math.sin(tt*1.13+1)*k*.7,cam.e[2]+Math.cos(tt*.59)*k+Math.sin(tt*2.3)*k*.3],c:cam.c,fov:cam.fov}}
  G.lastCam=cam;setCam(cam);
  WINDU.uPush.value.set(p.x/T,p.y/T,p.dead?0:1);
  const sd=ENV.sunD;let tx=cam.c[0]+(cam.c[0]-cam.e[0])*.35,tz=cam.c[2]+(cam.c[2]-cam.e[2])*.35;
  {const ld=SLD.set(sd[0],sd[1],sd[2]).normalize(),rx=SRX.crossVectors(YAX,ld).normalize(),ry=SRY.crossVectors(ld,rx),tg=STG.set(tx,gH(tx,tz),tz),ex=SUN.shadow.camera.right||15,tex=2*ex/SUN.shadow.mapSize.x,u=Math.round(tg.dot(rx)/tex)*tex,v=Math.round(tg.dot(ry)/tex)*tex,w=tg.dot(ld);tg.copy(rx).multiplyScalar(u).addScaledVector(ry,v).addScaledVector(ld,w);tx=tg.x;tz=tg.z;SUN.target.position.copy(tg);SUN.position.copy(tg).addScaledVector(ld,40)}SUN.target.updateMatrixWorld();
  setLights(cam.c[0],cam.c[2]);
  syncWorld(dt);plusSync(dt,cam);
  let shock=null;if(G.shock){const s=proj(G.shock.x/T,.3,G.shock.y/T);if(s){const k=G.shock.t/.55;shock=[s[0]/960,1-s[1]/540,k*.45,(1-k)*G.shock.k]}}
  const dof0=state==='photo'?{focus:Math.hypot(cam.e[0]-cam.c[0],cam.e[1]-cam.c[1],cam.e[2]-cam.c[2]),ap:.0011,max:.01}:state==='cine'?{focus:Math.hypot(cam.e[0]-cam.c[0],cam.e[1]-cam.c[1],cam.e[2]-cam.c[2]),ap:CINE&&CINE.o&&CINE.o.drama?.0009:.0006}:null;
  const dof=dofSmooth(dof0,dt);
  renderFrame(SCENE,{rays:sceneRays(cam),slow:CINE&&CINE.qslow?CINE.qslow:CINE&&CINE.o&&CINE.o.drama?.4:G.p.ult?.55:G.slowT>0?Math.min(1,G.slowT*2):0,shock,ab:G.p.flash>0?G.p.flash*.25:0,bloomK:(CINE&&(CINE.fut||G.ghost)?.55:1)*(G.L.boss?1.2:1),dof});
}
function drawLoading2D(){
  ctx.setTransform(GCS,0,0,GCS,0,0);ctx.fillStyle='#07060f';ctx.fillRect(0,0,960,540);
  txt('LA SENDA DEL INGENIERO',480,230,34,'#ffd84a','center',true,FSER);txt('Cargando el mundo… '+Math.round(R3.prog*100)+'%',480,290,16,'#bcd4ff','center');
  rr(330,315,300,8,4);ctx.fillStyle='rgba(255,255,255,.1)';ctx.fill();rr(330,315,300*R3.prog,8,4);ctx.fillStyle='#ffd84a';ctx.fill();
}
/* ---------------- título y tienda ---------------- */
function buildTitleScene(){
  const s=TSCENE,R=rng(11);
  s.add(new THREE.HemisphereLight(0xffe0c0,0x2a4020,.45));
  const sd=new V3(-.55,.42,-.6).normalize(),sun=new THREE.DirectionalLight(0xffc890,3.4);sun.position.copy(sd).multiplyScalar(40).add(new V3(1.2,0,0));sun.target.position.set(1.2,0,-2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  const sc=sun.shadow.camera;sc.left=-10;sc.right=10;sc.top=10;sc.bottom=-10;sc.far=90;sun.shadow.normalBias=.03;s.add(sun,sun.target);R3.tSun=sun;
  R3.tLight=new THREE.PointLight(0xffd8a0,6,9,1.6);R3.tLight.position.set(-1,2.2,2.5);s.add(R3.tLight);
  /* relieve: meseta del héroe, acantilado y valle con montañas */
  const Hf=(x,z)=>{let v=-15+fbm2(x*.035+3,z*.035+7)*6-3+Math.max(0,Math.hypot(x,z+60)-95)*.32+Math.max(0,fbm2(x*.012,z*.012)-.45)*30*smoothstep2(60,130,Math.hypot(x,z+60));
    const t=smoothstep2(-12,-7.5,z)*(1-smoothstep2(15,26,Math.abs(x-1)));return v*(1-t)+(fbm2(x*.2,z*.2)-.5)*.35*t*smoothstep2(2.5,6,Math.hypot(x-1.2,z))};
  const g=new THREE.PlaneGeometry(340,320,150,140);g.rotateX(-PI/2);g.translate(0,0,-60);const p=g.attributes.position;for(let k=0;k<p.count;k++)p.setY(k,Hf(p.getX(k),p.getZ(k)));g.computeVertexNormals();
  const ter=new THREE.Mesh(g,terrainMat(90));ter.receiveShadow=true;s.add(ter);
  const wg=new THREE.PlaneGeometry(90,70);wg.rotateX(-PI/2);const water=new THREE.Mesh(wg,MT.water);water.position.set(12,-15.2,-52);s.add(water);R3.tWater=water;
  /* árboles */
  const tr=[],lv=[],lvB=[];for(let k=0;k<1400&&tr.length<190;k++){const x=-130+R()*260,z=-170+R()*172,y=Hf(x,z);if(Math.hypot(x-12,(z+52)*1.2)<42)continue;if(z>-12&&Math.abs(x-1)<9)continue;if(y>18)continue;
    const sc2=.9+R()*.9;tr.push([x,y+.9*sc2,z,.17*sc2,1.8*sc2,.17*sc2,0,R()*6,0]);for(let i=0;i<15;i++){const a=R()*PI*2,r=Math.sqrt(R())*1.1*sc2,hy=(R()-.4)*1.2*sc2;(i%3?lv:lvB).push([x+Math.cos(a)*r,y+2.2*sc2+hy,z+Math.sin(a)*r,1.6*sc2,1.6*sc2,1.6*sc2,R()*6,R()*6,R()*6])}}
  const tg=new THREE.CylinderGeometry(.7,1,1,8),lp=new THREE.PlaneGeometry(1,1);s.add(instC(tg,MT.bark,tr,null,40));s.add(instC(lp,MT.leaf,lv,null,40));s.add(instC(lp,MT.leafA,lvB,null,40));
  /* rocas del borde y la meseta */
  const rk=[];for(let k=0;k<70;k++){const a=R()*PI*2,d=5+R()*14,x=1.2+Math.cos(a)*d,z=Math.sin(a)*d*.8-1;if(Math.hypot(x-1.2,z)<4||(z>1&&x<4)||Math.hypot(x+4.6,z+1.2)<3)continue;const s2=.3+R()*1.1;rk.push([x,Hf(x,z)+s2*.3,z,s2,s2*.7,s2,R()*3,R()*6,R()*3])}s.add(instC(rockGeo(31,3),MT.rock,rk,null,20));
  const gc=buildVegetationGeo(),gl=[];for(let k=0;k<1500;k++){const x=1.2+(R()-.5)*30,z=-9+R()*16,y=Hf(x,z);if(Math.hypot(x-1.2,z)<1.2)continue;{const ax=x-1.2,az=z-.6,hh=Math.max(0,Math.min(1,(ax*-5.8+az*-1.6)/(5.8*5.8+1.6*1.6)));if(Math.hypot(ax+5.8*hh,az+1.6*hh)<.95)continue}const sc3=.6+R()*.8;gl.push([x,y,z,sc3,sc3*(.8+R()*.6),sc3,0,R()*PI,0])}s.add(instC(gc,MT.grassBlade,gl,{noCast:true,noShadow:true},10));
  /* portal dorado */
  {const pg=new THREE.Group();pg.position.set(-4.6,Hf(-4.6,-1.2),-1.2);pg.rotation.y=.6;const sm=MT.rock.clone();sm.color=col3('#b8a888');sm.metalnessMap=null;sm.roughnessMap=null;sm.roughness=.85;
   const pgm=new THREE.RoundedBoxGeometry(.7,3.2,.7,2,.08);for(const z of [-1,1]){const pl=new THREE.Mesh(pgm,sm);pl.position.set(z*1.45,1.6,0);pl.castShadow=pl.receiveShadow=true;pg.add(pl)}
   const li=new THREE.Mesh(new THREE.RoundedBoxGeometry(3.8,.55,.95,2,.08),sm);li.position.y=3.42;li.castShadow=true;pg.add(li);
   const pt=new THREE.Mesh(new THREE.PlaneGeometry(2.2,3),portalMat('#ffd84a',1));pt.position.y=1.6;pg.add(pt);s.add(pg)}
  /* haces de los 20 capítulos en el valle */
  R3.tBeams=[];for(let i=0;i<20;i++){const a=-PI*.95+i/19*PI*.9+(R()-.5)*.08,d=45+R()*80,x=1.2+Math.cos(a)*d,z=Math.sin(a)*d*.9-12,y=Hf(x,z);
    const bm=new THREE.Mesh(AK.beamGeo,new THREE.MeshBasicMaterial({map:R3.tex.beam,color:col3(LV[i].pal.deco).multiplyScalar(1.4),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));bm.scale.set(3.4,90,3.4);bm.position.set(x,y+45,z);s.add(bm);R3.tBeams.push(bm)}
  /* islas flotantes con cristales */
  const isl=[],cry=[];for(let k=0;k<9;k++){const x=-90+R()*180,z=-70-R()*90,y=10+R()*22,s2=2+R()*5;isl.push([x,y,z,s2,s2*.8,s2,PI,R()*6,0]);for(let i=0;i<3;i++)cry.push([x+(R()-.5)*s2,y+s2*.3+R()*.8,z+(R()-.5)*s2,.3*s2*.3,1.3*s2*.3,.3*s2*.3,R()*.4,R()*6,R()*.4])}
  s.add(instC(rockGeo(9,3),MT.rock,isl,null,200));const cm=new THREE.MeshPhysicalMaterial({color:0xffe0a0,emissive:0xff9a30,emissiveIntensity:1.1,roughness:.05,transparent:true,opacity:.9,clearcoat:1});s.add(instC(new THREE.OctahedronGeometry(.5,0),cm,cry,null,200));
  /* luciérnagas */
  {const n=180,gq=new THREE.BufferGeometry(),pp=new Float32Array(n*3),cc=new Float32Array(n*3),ss=new Float32Array(n);for(let k=0;k<n;k++){ss[k]=.05+R()*.06;const c=C(R()<.7?'#ffe9a0':'#bff0ff');cc.set(c,k*3)}
   gq.setAttribute('position',new THREE.BufferAttribute(pp,3));gq.setAttribute('color',new THREE.BufferAttribute(cc,3));gq.setAttribute('size',new THREE.BufferAttribute(ss,1));const pts=new THREE.Points(gq,AK.pMat);pts.frustumCulled=false;s.add(pts);R3.tFly={g:gq,p:pp,n,seed:Array.from({length:n},()=>[R()*30-14,R()*3+.3,R()*16-10,R()*6])}}
  /* aves */
  R3.tBirds=[];for(const k of ['parrot','stork','stork','parrot']){const gg=R3.gltf[k];if(!gg)continue;const o=THREE.SkeletonUtils.clone(gg.scene);o.scale.setScalar(.02);const mx=new THREE.AnimationMixer(o);if(gg.animations[0])mx.clipAction(gg.animations[0]).play();s.add(o);R3.tBirds.push({o,mx,r:20+R()*25,y:8+R()*8,s:.08+R()*.06,a:R()*6})}
  /* destello del sol */
  try{const lf=new THREE.Lensflare();lf.addElement(new THREE.LensflareElement(R3.tex.flare0,520,0,new THREE.Color(1,.85,.6)));lf.addElement(new THREE.LensflareElement(R3.tex.flare3,70,.55));lf.addElement(new THREE.LensflareElement(R3.tex.flare3,110,.7));lf.addElement(new THREE.LensflareElement(R3.tex.flare3,60,.95));const fl=new THREE.PointLight(0xffffff,0);fl.position.copy(sd).multiplyScalar(300);fl.add(lf);s.add(fl)}catch(e){}
  /* nubes al atardecer */
  R3.tClouds=[];if(R3.tex.cloud)for(let k=0;k<16;k++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:R3.tex.cloud,color:new THREE.Color().setHSL(.07+R()*.04,.55,.78+R()*.12),transparent:true,depthWrite:false,opacity:.55+R()*.3,fog:false}));
    const a=-PI*.95+R()*PI*.9,d=150+R()*120,sz=50+R()*60;sp.position.set(1.2+Math.cos(a)*d,28+R()*40,Math.sin(a)*d*.9-20);sp.scale.set(sz*1.8,sz,1);sp.material.rotation=(R()-.5)*.3;s.add(sp);R3.tClouds.push([sp,a,d,.004+R()*.006])}
  R3.tHero=mkHuman(SKINS.azul);humanTo(R3.tHero,s);
  /* los hábitos acechan al borde del acantilado */
  R3.tEnem=[];for(const e of [{type:'ev',x:4*T,y:-5*T,r:5,st:'a',t:0,flash:0},{type:'ta',x:6.8*T,y:-3.4*T,r:6,st:'a',t:0,flash:0},{type:'es',x:-1.6*T,y:-7.2*T,r:8,st:'a',t:0,flash:0},{type:'dd',x:-3.4*T,y:-4.6*T,r:6,st:'a',t:0,flash:0,vis:1}]){const v=mkEnemyVis(e);SCENE.remove(v.obj);s.add(v.obj);R3.tEnem.push([e,v])}
  R3.tHf=Hf;
}
function smoothstep2(a,b,x){x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
function terrainMat(rep){
  const T2=R3.tex,m=new THREE.MeshStandardMaterial({map:R3.tex.grass,normalMap:R3.tex.grass_n,roughness:.95});
  const g1=T2.grass.clone();g1.repeat.set(rep,rep);g1.needsUpdate=true;m.map=g1;const n1=T2.grass_n.clone();n1.repeat.set(rep*3,rep*3);n1.needsUpdate=true;m.normalMap=n1;
  m.onBeforeCompile=sh=>{sh.uniforms.uRock={value:T2.rock};sh.uniforms.uDirt={value:T2.dirt||T2.ground};sh.uniforms.uCob={value:T2.cobble||T2.rock};sh.uniforms.uSand={value:T2.sand||T2.dirt||T2.ground};
    sh.vertexShader='varying vec3 vWp;varying vec3 vWn;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;vWn=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader='varying vec3 vWp;varying vec3 vWn;uniform sampler2D uRock,uDirt,uCob,uSand;\n'+GLSL_NOISE+'\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
float sl=1.-smoothstep(.62,.82,vWn.y);vec3 an=abs(vWn);${APL?'vec3 rk=texture2D(uRock,(an.y>.62?vWp.xz:(an.x>an.z?vWp.zy:vWp.xy))*.18).rgb;':'vec3 rk=texture2D(uRock,vWp.zy*.18).rgb*an.x+texture2D(uRock,vWp.xy*.18).rgb*an.z+texture2D(uRock,vWp.xz*.18).rgb*an.y;rk/=an.x+an.y+an.z;'}
float dk=smoothstep(.55,.75,r3f(vWp.xz*.08+3.))*(1.-sl);vec3 dt=texture2D(uDirt,vWp.xz*.25).rgb;
diffuseColor.rgb=mix(diffuseColor.rgb*(.82+.3*r3f(vWp.xz*.05)),dt,dk*.7);
float snd=(1.-smoothstep(-14.7,-13.9,vWp.y))*(1.-sl*.6);diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uSand,vWp.xz*.22).rgb*1.05,snd);
diffuseColor.rgb=mix(diffuseColor.rgb,rk*1.05,sl);
vec2 pab=vec2(-5.8,-1.6);vec2 ppa=vWp.xz-vec2(1.2,.6);float phh=clamp(dot(ppa,pab)/dot(pab,pab),0.,1.);float pdd=length(ppa-pab*phh)+(r3f(vWp.xz*1.7)-.5)*.35;
float pm=(1.-smoothstep(.5,.8,pdd))*step(vWp.y,1.5);vec3 cbt=texture2D(uCob,vWp.xz*.5).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,cbt*vec3(1.,.95,.88),pm);
float rim=smoothstep(.45,.8,pdd)*(1.-smoothstep(.8,1.2,pdd));diffuseColor.rgb=mix(diffuseColor.rgb,dt*.9,rim*.55*step(vWp.y,1.5));`)};
  m.customProgramCacheKey=()=>'terrain';return m;
}
const TITLEH={x:1.2*T,y:0,face:-PI/2,moving:false,inv:0,rl:0,sw:0,shield:false,shT:1,dead:false,combo:1,swDir:0,flash:0};
const SHOPH={x:1.2*T,y:0,face:0,moving:false,inv:0,rl:0,sw:0,shield:false,shT:1,dead:false,combo:1,swDir:0,flash:0};
function titleEnv(){setEnv('title');if(!R3.tEnvOk){applySceneEnv(TSCENE,ENV);TSCENE.fog=new THREE.FogExp2(col3('#e8c8a8'),.0045);if(TSCENE.backgroundRotation){TSCENE.backgroundRotation.y=3.105;TSCENE.environmentRotation.y=3.105}R3.tEnvOk=1}RN.toneMappingExposure=ENV.exp}
function warmTitle(){try{const keep=ENV;titleEnv();ENV=keep;const seen=new Set();
  TSCENE.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];for(const m of ms)for(const k in m){const t=m[k];if(t&&t.isTexture&&!seen.has(t)){seen.add(t);try{RN.initTexture(t)}catch(e){}}}});
  setCam({e:[7,4.2,-12],c:[1.2,1.4,0],fov:.84});rnUploadAll();rnCompile(TSCENE,CAM);rnDry(TSCENE)}catch(e){console.warn('warmTitle',e)}}
function renderTitleLike(cam,heroObj,skinKey,o){
  if(!R3.ready){drawLoading2D();return}
  const keep=ENV;titleEnv();
  const dt=frameDt();setSkin(R3.tHero,SKINS[skinKey]||SKINS.azul);heroObj.an=heroObj.an||newAn(heroObj);
  syncHuman(R3.tHero,heroObj,dt,{solid:true});
  for(const [e,v] of R3.tEnem){e.t=tt;if(e.type==='ev')e.x=4*T+Math.sin(tt*1.2)*10;e.vf=Math.atan2(heroObj.y-e.y,heroObj.x-e.x);syncEnemy(e,v,dt);v.obj.position.y+=R3.tHf(e.x/T,e.y/T)}
  if(R3.tFly){const f=R3.tFly;for(let k=0;k<f.n;k++){const q=f.seed[k];f.p[k*3]=q[0]+Math.sin(tt*.4+q[3])*1.2;f.p[k*3+1]=q[1]+Math.sin(tt*.9+q[3]*2)*.4+R3.tHf(q[0],q[2]);f.p[k*3+2]=q[2]+Math.cos(tt*.35+q[3])*1.2}f.g.attributes.position.needsUpdate=true}
  for(const b of R3.tBirds||[]){b.a+=dt*b.s;b.o.position.set(1.2+Math.cos(b.a)*b.r,b.y+Math.sin(b.a*2)*1.2,-30+Math.sin(b.a)*b.r*.7);b.o.rotation.y=-b.a;b.mx.update(dt)}
  if(R3.tWater&&R3.tWater.material.normalMap)R3.tWater.material.normalMap.offset.set(tt*.01,tt*.006);
  for(const bm of R3.tBeams||[])bm.material.opacity=.45+.25*Math.sin(tt*1.5+bm.position.x);
  for(const [sp,a,d,v] of R3.tClouds||[]){const a2=a+tt*v*.1;sp.position.x=1.2+Math.cos(a2)*d;sp.position.z=Math.sin(a2)*d*.9-20}
  if(!R3.tCloud){R3.tCloud=mkCloudDome();TSCENE.add(R3.tCloud)}cloudSet(R3.tCloud,cam,ENV.sunD,[1.7,1.15,.75],[.62,.42,.46],.6,120);
  WINDU.uTime.value=tt;setCam(cam);renderFrame(TSCENE,Object.assign({bloomK:1},o||{}));ENV=keep;
}
/* intro de la portada: vuelo sobre el valle, primer plano heroico en contrapicado y llegada al menú */
const TC2={e:[-1.7,1.85,4.6],c:[1.9,1.05,-7]};
const TKEY=[[0,-3,30,46,2,-8,-70,.9],[3,7,4.2,-12,1.2,1.4,0,.84],[4.7,3.6,1.45,-3.6,1.2,1.24,0,.62],[5.9,2.15,.92,-1.5,1.2,1.22,0,.5],
  [7,.35,.98,-1.55,1.2,1.25,0,.5],[7.9,-1.6,1.45,.9,1.3,1.18,-.7,.68],[9,-1.7,1.85,4.6,1.9,1.05,-7,.82]];
function splineK(K,t){const n=K.length;if(t<=K[0][0])return K[0].slice(1);if(t>=K[n-1][0])return K[n-1].slice(1);
  let i=0;while(t>K[i+1][0])i++;const t0=K[i][0],t1=K[i+1][0],h=t1-t0,u=(t-t0)/h,u2=u*u,u3=u2*u,a=2*u3-3*u2+1,b=u3-2*u2+u,c=-2*u3+3*u2,d=u3-u2,out=[];
  const tg=(j,f)=>j<=0||j>=n-1?0:(K[j+1][f]-K[j-1][f])/(K[j+1][0]-K[j-1][0]);
  for(let f=1;f<K[0].length;f++)out.push(a*K[i][f]+b*h*tg(i,f)+c*K[i+1][f]+d*h*tg(i+1,f));return out}
function tClk(){return performance.now()/1000}
function drawTitle3D(){
  const now=tClk(),dd=Math.min(.1,now-(UI.tl||now));UI.tl=now;
  if(R3.ready){R3.tFr=(R3.tFr||0)+1;if(R3.tFr>3&&!UI.introDone)UI.tk=(UI.tk||0)+dd}
  const k=UI.introDone?99:(UI.tk||0),ez=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  TITLEH.an=TITLEH.an||newAn(TITLEH);TITLEH.an.vf=-PI/2+Math.sin(tt*.5)*.08;TITLEH.an.pose=k>7.7&&k<9.4?'victory':null;
  let cam,dof=null;
  if(k<9){const v=splineK(TKEY,k);cam={e:[v[0],v[1],v[2]],c:[v[3],v[4],v[5]],fov:v[6]};
    const w=ez((k-4.1)/.6)*(1-ez((k-7.3)/.5));if(w>.01)dof={focus:Math.hypot(v[0]-1.2,v[1]-1.22,v[2]),ap:.0013*w,max:.012}}
  else{const w=ez(k===99?1:k-9);cam={e:[TC2.e[0]+Math.sin(tt*.21)*.45*w,TC2.e[1]+Math.sin(tt*.33)*.08*w,TC2.e[2]+Math.cos(tt*.17)*.2*w],c:TC2.c,fov:.82}}
  renderTitleLike(cam,TITLEH,SV.skin,dof?{dof}:null);
}
function drawShopScene3D(){SHOPH.an=SHOPH.an||newAn(SHOPH);SHOPH.an.vf=tt*.9;SHOPH.an.pose=null;renderTitleLike({e:[-.5,1.25,3.6],c:[-.5,.8,0],fov:.95},SHOPH,UI.prev||SV.skin)}

/* =====================================================================
   ANIMACIONES NUEVAS DEL HÉROE
   - Correr y esprintar: más inclinación con la velocidad, rebote de zancada
     y apoyo hacia la pendiente.
   - Desenvainar y envainar: la mano va a la espalda, toma el arma, la trae
     a la guardia con un giro; al calmarse, la devuelve a la espalda.
     Cambiar de arma repite el gesto con la nueva.
   - Postura de combate: guardia con el arma arriba, piernas abiertas y
     respiración; al correr en combate el arma va baja y hacia atrás.
   - Contraataque: tras una parada perfecta el arma da un giro de muñeca.
   ===================================================================== */
const WD_IN=.46,WD_OUT=.5;
function wdTick(p,a,dt){
  const busy=p.sw>0||p.spin>0||p.chg>0||p.jmp>0||!!p.hv||!!p.ult||p.shield||(p.counterT||0)>0;
  if(busy)a.lastAtk=tt;
  const foes=!!(G.enemies&&G.enemies.some(e=>!e.dead&&hyp(e.x-p.x,e.y-p.y)<8*T));
  const want=(foes||!!p.lock||tt-(a.lastAtk||-99)<3.5)&&!p.swim&&!p.dead;
  const key=p===G.p?wpnKey():(p.wpn||'espada');
  if(a.wKey!=null&&a.wKey!==key&&a.wd>.5&&!busy){a.drawT=WD_IN;a.drawDur=WD_IN;a.drawDir=1;if(!p.net)sfx('select')}
  a.wKey=key;if(a.wd==null)a.wd=0;
  if(busy){a.wd=1;a.drawT=0;return}
  if(want&&a.wd<1&&!(a.drawT>0)){a.drawT=a.drawDur=WD_IN;a.drawDir=1;sfx('select')}
  else if(!want&&a.wd>0&&!(a.drawT>0)){a.drawT=a.drawDur=WD_OUT;a.drawDir=-1}
  if(a.drawT>0){a.drawT-=dt;if(a.drawT<=0){a.drawT=0;a.wd=a.drawDir>0?1:0}}
}
/* devuelve {r,l,sw,stance,glow} para la mano derecha, la izquierda y la hoja, o null */
function wdPose(p,a,F,side,U){
  const D=(x,y,z)=>F.clone().multiplyScalar(x).addScaledVector(U,y).addScaledVector(side,z);
  const GUARD_R=D(.75,-.15,.4),GUARD_B=D(.62,.78,-.05),BACK_R=D(-.35,.88,.18),BACK_B=D(-.3,.95,.1);
  if((p.counterT||0)>1){const k=clamp((1.3-p.counterT)/.3,0,1),an=k*PI*2;return{r:D(.8,.35,.3),sw:D(.55*Math.cos(an),.75,.55*Math.sin(an)),glow:.8*(1-k),stance:true}}
  if(a.drawT>0){const k=1-a.drawT/(a.drawDur||WD_IN),ez=x=>x*x*(3-2*x);
    if(a.drawDir>0){if(k<.45)return{r:BACK_R.clone().lerp(D(.2,-.9,.3),1-ez(k/.45)).normalize()};
      const q=ez((k-.45)/.55),b=BACK_B.clone().lerp(GUARD_B,q).normalize(),spin=Math.sin(q*PI)*.9;b.applyAxisAngle(F,spin);return{r:BACK_R.clone().lerp(GUARD_R,q),sw:b,glow:.5*Math.sin(q*PI),stance:q>.6}}
    if(k<.55){const q=ez(k/.55);return{r:GUARD_R.clone().lerp(BACK_R,q),sw:GUARD_B.clone().lerp(BACK_B,q).normalize()}}
    return{r:BACK_R.clone().lerp(D(.2,-.9,.3),ez((k-.55)/.45)).normalize()}}
  if(a.wd>=1){
    a.carry=a.carry?a.spd>.16:a.spd>.34;
    if(a.carry)return{r:D(.25,-.85,.32),sw:D(-.45,-.62,.35).normalize()};
    return{r:GUARD_R,sw:GUARD_B,l:a.sh>.5?null:D(.55,-.2,-.35),stance:true}}
  return null;
}
/* correr: inclinación extra al esprintar, rebote de zancada y apoyo en la pendiente */
function runLayer(h,p,a,dt){
  const run=clamp((a.spd-.55)/.5,0,1),spr=clamp((a.spd-1)/.5,0,1);
  if(run>0&&!a.lcOn&&!(p.rl>0)&&!(p.jmp>0)&&!p.dead&&!p.swim)h.root.position.y+=Math.abs(Math.sin(a.ph*.5))*.045*run;
  let up=0;if(typeof terOn==='function'&&terOn()&&a.spd>.2){const g=terGrad(p.x/T,p.y/T);up=clamp(g[0]*Math.cos(a.vf)+g[1]*Math.sin(a.vf),-1,1)}
  a.xl=(a.xl||0)+((spr*.16+up*.12)-(a.xl||0))*Math.min(1,dt*6);return a.xl;
}

/* =====================================================================
   MEZCLA DE POSES (corrige los saltos bruscos al atacar)
   Cada brazo y el arma guardan la dirección que mostraron en el fotograma
   anterior y giran hacia la nueva con una constante de tiempo; cuando una
   pose termina, su peso se desvanece hacia la animación base.
   ===================================================================== */
const ABQ=new THREE.Quaternion(),ABQ2=new THREE.Quaternion(),ABV=new V3(),ABV2=new V3();
function turnToward(cur,tg,f){ABV2.copy(tg).normalize();ABQ.setFromUnitVectors(cur,ABV2);ABQ2.identity().slerp(ABQ,f);cur.applyQuaternion(ABQ2).normalize();if(!isFinite(cur.x)||!isFinite(cur.y)||!isFinite(cur.z))cur.copy(ABV2)}
function armBlend(a,K,tg,b0,b1,dt,k){
  const dk='b'+K,wk='w'+K;let w=a[wk]||0;
  if(tg){
    if(!a[dk]||w<.999){
      let cd=null;if(b0&&b1){b0.getWorldPosition(ABV);b1.getWorldPosition(AV2);cd=AV2.sub(ABV).normalize().clone()}
      if(!a[dk])a[dk]=(cd||tg.clone()).normalize();
      else if(cd){cd.lerp(a[dk],w);if(cd.lengthSq()>1e-6)a[dk].copy(cd.normalize())}
      a[wk]=w=1}
    turnToward(a[dk],tg,1-Math.exp(-dt*k));return{d:a[dk],w:1}}
  if(!a[dk]||w<=.001){a[wk]=0;return null}
  a[wk]=w=Math.max(0,w-dt*(K==='L'?7:6));const e=w*w*(3-2*w);return e>.001?{d:a[dk],w:e}:null;
}
function swordBlend(a,tg,dt,k){
  const m=a.swM==null?(tg?1:0):a.swM;a.swM=m+((tg?1:0)-m)*Math.min(1,dt*(tg?15:11));
  if(tg){if(!a.bS||m<.02)a.bS=(a.swBack&&m<.02?a.swBack.clone():tg.clone()).normalize();turnToward(a.bS,tg,1-Math.exp(-dt*k));return a.bS}
  return a.swM>.002&&a.bS?a.bS:null;
}
/* golpe recibido: sube en 60 ms y se desvanece, en vez de saltar al máximo */
function hitEnv(a){const k=clamp((.32-(a.hit||0))/.32,0,1);return .32*Math.sin(Math.min(1,k*5)*PI/2)*(1-k)}
/* tercer golpe (remate desde arriba): sube a puntillas mientras alza el arma
   y se agacha con el impacto; sin saltos (el golpe dura 0,26 s y un salto
   en tan poco tiempo se ve como un tirón) */
function slamHop(t){
  const ez=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
  if(t<.25)return .03*ez(0,.25,t);
  if(t<.45)return .03-.08*ez(.25,.45,t);
  return -.05*(1-ez(.45,.9,t));
}
/* =====================================================================
   BIOMAS DEL VALLE: cada región con identidad propia y vida ambiental
   Pradera: molinos y flores · Bosque: árboles milenarios, raíces, ruinas
   con musgo y rayos de sol · Altos: agujas de roca y cuevas · Llanos:
   templo ancestral · Confín: basalto, lava y brasas · Lagos: islotes,
   nenúfares y juncos · Aves en bandada, mariposas, lluvia y aldeanos.
   ===================================================================== */
function dressGen(w,h,grid,kind,dP,dL,dV,ponds){
  const R=rng(2468),D=[],inP=(x,y,m)=>ponds.some(p=>Math.hypot(x-p.x,y-p.z)<p.r+(m||0));
  const cellsOk=(cx,cy,r,pd,allowForest)=>{for(let y=Math.floor(cy-r);y<=Math.ceil(cy+r);y++)for(let x=Math.floor(cx-r);x<=Math.ceil(cx+r);x++){
      if(x<3||y<3||x>w-4||y>h-4)return false;if(Math.hypot(x+.5-cx,y+.5-cy)>r)continue;
      if(grid[y][x]&&!(allowForest&&(kind[y][x]===1||kind[y][x]===2)))return false;if(dP[y][x]<pd||dL[y][x]<7.5||dV[y][x]<11||inP(x+.5,y+.5,1.5))return false}return true};
  const mark=(cx,cy,r)=>{for(let y=Math.floor(cy-r);y<=Math.ceil(cy+r);y++)for(let x=Math.floor(cx-r);x<=Math.ceil(cx+r);x++)if(Math.hypot(x+.5-cx,y+.5-cy)<=r&&grid[y]&&grid[y][x]!=null){grid[y][x]=2;kind[y][x]=7}};
  const place=(t,ri,n,r,pd,opt)=>{opt=opt||{};n=Math.round(n*Math.min(WSC*1.15,5.5));let k=0;for(let tr=0;tr<900&&k<n;tr++){const x=4+R()*(w-8),y=4+R()*(h-8);if(regionAt(x,y)!==ri)continue;
      if(D.some(d=>Math.hypot(d.x-x,d.y-y)<(opt.gap||r+3)))continue;if(!cellsOk(x,y,r,pd,opt.forest))continue;
      if(!opt.free)mark(x,y,opt.br||r*.7);D.push({t,x,y,s:.85+R()*.4,rot:R()*PI*2,ri});k++}};
  place('temple',3,1,4.8,3.2,{br:3.4,gap:20,forest:true});if(!D.some(d=>d.t==='temple'))for(const ri of [1,2,4]){place('temple',ri,1,4.8,3,{br:3.4,gap:20,forest:true});if(D.some(d=>d.t==='temple'))break}
  place('mill',0,3,1.6,3,{br:1.1,gap:12});
  place('gtree',1,8,1.8,3,{br:1.2,forest:true,gap:8});
  place('ruin',1,4,1.6,2.5,{br:.9});place('ruin',3,3,1.6,2.5,{br:.9});
  place('spire',2,10,1.3,2.5,{br:.9,gap:5,forest:true});place('cave',2,2,2.4,2.5,{br:1.8,gap:16,forest:true});
  place('basalt',4,9,1.4,2.5,{br:1,gap:5,forest:true});place('lava',4,5,1.8,3,{br:1.5,gap:7,forest:true});
  for(let k=0;k<12;k++)place('shaft',1,1,.6,1.5,{free:true,forest:true,gap:5});
  const fl=[];for(let k=0;k<2600&&fl.length<900;k++){const x=4+R()*(w-8),y=4+R()*(h-8),ri=regionAt(x,y);if(ri!==0&&ri!==3)continue;const cx=Math.floor(x),cy=Math.floor(y);
    if(grid[cy][cx]||dP[cy][cx]<1.6||inP(x,y,.5))continue;if(fbm2(x*.09+2,y*.09+7)<.48)continue;fl.push([x,y,R()])}
  D.flowers=fl;
  D.isl=[];for(const p of ponds){if(p.r>3.8)D.isl.push({x:p.x+(R()-.5)*p.r*.6,y:p.z+(R()-.5)*p.r*.6,s:.9+R()*.5})}
  bosqMenhirGen(D,w,h,grid,kind,dP,dL,dV,ponds);
  return D;
}

function buildDress(grp,D){
  if(!D)return;R3.dress={mills:[],shafts:[],lava:[],tor:[]};const R=rng(97);
  const M=(c,r,m)=>{const x=new THREE.MeshStandardMaterial({color:lc(c),roughness:r==null?.85:r,metalness:m||0});x.userData.lv=1;return x};
  const stone=M('#c9c0ae',.9),stoneD=M('#7a7266',.95);stone.map=stoneD.map=R3.tex.rock||null;const plaster=M('#efe6d4',.92),roofM=M('#8a3a26',.7),woodM=MT.wood||M('#6a4a2a'),sail=M('#f2ead8',.9),basM=M('#2a2a30',.85),dark=new THREE.MeshBasicMaterial({color:0x050508});dark.userData.lv=1;
  const add=(geo,m,x,y,z,o)=>{const ms=new THREE.Mesh(trackGeo(geo),m);ms.position.set(x,y,z);ms.castShadow=!(o&&o.noCast);ms.receiveShadow=true;grp.add(ms);return ms};
  const leaves=[],leavesB=[],moss=[],roots=[],trunks=[],spires=[],bas=[],pil=[],caps=[],drums=[],cobs=[];
  const torchPos=[];
  for(const d of D){const x=d.x,z=d.y,s=d.s;
    if(d.t==='mill'){add(new THREE.CylinderGeometry(.85*s,1.2*s,4.6*s,12),plaster,x,2.3*s,z);add(new THREE.ConeGeometry(1.15*s,1.5*s,12),roofM,x,5.35*s,z);
      const dr=add(new THREE.BoxGeometry(.6,1.1,.08),woodM,x+Math.cos(d.rot)*1.16*s,.55,z+Math.sin(d.rot)*1.16*s);dr.rotation.y=-d.rot+PI/2;
      const bl=new THREE.Group();bl.position.set(x+Math.cos(d.rot)*1.05*s,4.3*s,z+Math.sin(d.rot)*1.05*s);bl.rotation.y=-d.rot+PI/2;grp.add(bl);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.3,10),woodM);hub.rotation.x=PI/2;bl.add(hub);
      const rot=new THREE.Group();bl.add(rot);for(let i=0;i<4;i++){const a=new THREE.Group();a.rotation.z=i*PI/2;rot.add(a);const arm=new THREE.Mesh(new THREE.BoxGeometry(.1,2.9*s,.06),woodM);arm.position.y=1.5*s;arm.castShadow=true;a.add(arm);
        const sl=new THREE.Mesh(new THREE.BoxGeometry(.6*s,2.1*s,.02),sail);sl.position.set(.36*s,1.8*s,.03);sl.castShadow=true;a.add(sl)}
      R3.dress.mills.push({rot,sp:.6+R()*.4})}
    else if(d.t==='gtree'){const H=7.5*s;trunks.push([x,H/2,z,s,s*H/7.5,s,0,d.rot,0]);
      for(let i=0;i<7;i++){const a=d.rot+i/7*PI*2+R()*.3,L=1.6+R()*1.2;roots.push([x+Math.cos(a)*(.9*s+L*.35),.22,z+Math.sin(a)*(.9*s+L*.35),.32*s,L,.32*s,0,-a,-(PI/2+.22)])}
      for(let i=0;i<95;i++){const a=R()*PI*2,r=Math.sqrt(R())*3.6*s,hy=H*.82+(R()-.35)*2.6*s;(i%3?leaves:leavesB).push([x+Math.cos(a)*r,hy,z+Math.sin(a)*r,2.8*s,2.8*s,2.8*s,R()*6,R()*6,R()*6])}
      for(let i=0;i<5;i++){const a=R()*PI*2;moss.push([x+Math.cos(a)*1.2*s,.06,z+Math.sin(a)*1.2*s,.6,.14,.6,0,0,0])}}
    else if(d.t==='ruin'){const n=3+((R()*3)|0);for(let i=0;i<n;i++){const a=d.rot+i/n*PI*2,r=1.1,hh2=.8+R()*2.4,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,tl=(R()-.5)*.25;
        pil.push([px,hh2/2,pz,1,hh2,1,tl,R()*3,tl*.5]);if(R()<.5)caps.push([px,hh2+.1,pz,1,1,1,tl,R()*3,0]);moss.push([px,hh2+.02,pz,.42,.12,.42,0,0,0])}
      drums.push([x+Math.cos(d.rot+.6)*.4,.3,z+Math.sin(d.rot+.6)*.4,1,1.3,1,PI/2,d.rot,0]);moss.push([x,.05,z,.9,.1,.9,0,0,0])}
    else if(d.t==='spire'){spires.push([x,2.2*s,z,1.1*s,4.6*s,1.1*s,(R()-.5)*.15,d.rot,(R()-.5)*.15]);spires.push([x+.9,.7,z+.4,.7,1.4,.7,0,d.rot*2,0])}
    else if(d.t==='cave'){const m=add(rockGeo(61,3),stoneD,x,1.2,z);m.scale.set(3.4,2.6,2.8);m.rotation.y=d.rot;
      const ar=add(new THREE.CircleGeometry(1.35,24,0,PI),dark,x+Math.cos(d.rot)*2.75,0,z+Math.sin(d.rot)*2.75,{noCast:true});ar.rotation.y=-d.rot+PI/2;
      R3.dress.tor.push({x:x+Math.cos(d.rot)*2.9,z:z+Math.sin(d.rot)*2.9,c:'#7fb8ff'})}
    else if(d.t==='basalt'){for(let i=0;i<13;i++){const a=R()*PI*2,r=Math.sqrt(R())*1.3,hh2=.6+R()*3.6*(1-r/1.6);bas.push([x+Math.cos(a)*r,hh2/2,z+Math.sin(a)*r,1,hh2,1,0,R()*1,0])}}
    else if(d.t==='lava'){R3.dress.lava.push({x,z,r:1.5*s});for(let i=0;i<9;i++){const a=i/9*PI*2,r=1.6*s;bas.push([x+Math.cos(a)*r,.2,z+Math.sin(a)*r,1.1,.4+R()*.5,1.1,0,R(),0])}}
    else if(d.t==='shaft')R3.dress.shafts.push({x,z,o:R()*6});
    else if(d.t==='temple'){
      add(new THREE.BoxGeometry(10,.45,10),stone,x,.22,z);add(new THREE.BoxGeometry(8.2,.45,8.2),stone,x,.67,z);add(new THREE.BoxGeometry(6.4,.45,6.4),stone,x,1.12,z);
      for(let i=0;i<10;i++){const a=d.rot+i/10*PI*2,px=x+Math.cos(a)*3.9,pz=z+Math.sin(a)*3.9,broken=i%4===3,hh2=broken?1.6+R():4.4;
        add(new THREE.CylinderGeometry(.34,.4,hh2,12),stone,px,1.35+hh2/2,pz);if(!broken){add(new THREE.BoxGeometry(.95,.3,.95),stone,px,1.35+hh2+.15,pz)}else moss.push([px,1.37+hh2,pz,.45,.12,.45,0,0,0])}
      for(let i=0;i<10;i+=2){if(i%4===2)continue;const a1=d.rot+i/10*PI*2,a2=d.rot+(i+1)/10*PI*2,mx=x+(Math.cos(a1)+Math.cos(a2))/2*3.9,mz=z+(Math.sin(a1)+Math.sin(a2))/2*3.9,l=add(new THREE.BoxGeometry(2.6,.36,.7),stone,mx,6.12,mz);l.rotation.y=-(a1+a2)/2+PI/2}
      add(new THREE.BoxGeometry(1.6,1,1),stoneD,x,1.85,z);
      const rm=new THREE.MeshBasicMaterial({color:new THREE.Color(.6,2.4,2.6),toneMapped:false});rm.userData.lv=1;
      const ring=add(new THREE.TorusGeometry(.95,.05,8,48),rm,x,3.4,z,{noCast:true});const ring2=add(new THREE.TorusGeometry(.7,.03,8,40),rm,x,3.4,z,{noCast:true});
      R3.dress.rune={ring,ring2,x,z};
      for(const [ox,oz] of [[-4.6,-4.6],[4.6,-4.6],[-4.6,4.6],[4.6,4.6]])torchPos.push([x+ox,z+oz]);
      for(let i=0;i<14;i++){const a=R()*PI*2,r=5.4+R()*1.8;cobs.push([x+Math.cos(a)*r,.12,z+Math.sin(a)*r,.6+R()*.5,.3+R()*.3,.5+R()*.4,R(),R()*3,R()])}}
  }
  if(trunks.length)grp.add(inst(trackGeo(new THREE.CylinderGeometry(.75,1.35,7.5,14)),bosqMats().bark,trunks));
  if(roots.length)grp.add(inst(trackGeo(new THREE.ConeGeometry(1,1,8)),bosqMats().bark,roots));
  grp.add(instC(trackGeo(new THREE.PlaneGeometry(1,1)),MT.leaf,leaves,null,24));grp.add(instC(trackGeo(new THREE.PlaneGeometry(1,1)),MT.leafA,leavesB,null,24));
  if(moss.length)grp.add(inst(trackGeo(new THREE.SphereGeometry(1,12,8)),MT.moss,moss,{noCast:true}));
  if(pil.length)grp.add(inst(trackGeo(new THREE.CylinderGeometry(.34,.4,1,12)),stone,pil));
  if(caps.length)grp.add(inst(trackGeo(new THREE.BoxGeometry(.85,.26,.85)),stone,caps));
  if(drums.length)grp.add(inst(trackGeo(new THREE.CylinderGeometry(.36,.36,1,12)),stone,drums));
  if(spires.length)grp.add(inst(rockGeo(73,3),stoneD,spires));
  if(bas.length)grp.add(inst(trackGeo(new THREE.CylinderGeometry(.32,.36,1,6)),basM,bas));
  if(cobs.length)grp.add(inst(rockGeo(19,2),stone,cobs));
  if(torchPos.length)buildTorchesAt(grp,ENVS.world,torchPos);
  bosqMenhirBuild(grp,D,stoneD);
  {const ash=new THREE.MeshStandardMaterial({color:0x2a2420,roughness:1,map:R3.tex.dirt||null,alphaMap:discTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});ash.userData.lv=1;
   const rockF=new THREE.MeshStandardMaterial({color:0x8a8478,roughness:1,map:R3.tex.rock||null,alphaMap:discTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});rockF.userData.lv=1;
   const cg=trackGeo(new THREE.CircleGeometry(1,36));cg.rotateX(-PI/2);const A2=[],B2=[];
   for(const d of D){if(d.t==='lava'||d.t==='basalt')A2.push([d.x,.025,d.y,7,1,7,0,d.rot,0]);else if(d.t==='spire'||d.t==='cave')B2.push([d.x,.025,d.y,5,1,5,0,d.rot,0]);else if(d.t==='temple')B2.push([d.x,.022,d.y,8,1,8,0,0,0])}
   if(A2.length)grp.add(inst(cg,ash,A2,{noCast:true}));if(B2.length)grp.add(inst(cg,rockF,B2,{noCast:true}))}
  /* lava animada */
  if(R3.dress.lava.length){const lm=new THREE.ShaderMaterial({uniforms:{uT:WINDU.uTime},vertexShader:'varying vec2 vU;void main(){vU=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform float uT;varying vec2 vU;float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vU*2.2;float n=vn(p+vec2(uT*.3,uT*.17))*.6+vn(p*2.3-vec2(uT*.21,uT*.4))*.4;float cr=smoothstep(.55,.75,n);
 vec3 c=mix(vec3(3.2,1.1,.15),vec3(.08,.03,.02),cr);c+=vec3(1.2,.5,.05)*pow(1.-cr,4.)*(.6+.4*sin(uT*2.+n*6.));gl_FragColor=vec4(c,1.);}`,toneMapped:false});lm.userData.lv=1;
    for(const L of R3.dress.lava){const g=trackGeo(new THREE.CircleGeometry(L.r,28));g.rotateX(-PI/2);const m=new THREE.Mesh(g,lm);m.position.set(L.x,.05,L.z);grp.add(m)}}
  /* flores */
  if(D.flowers&&D.flowers.length){const fl=[],st=[],cols=['#ff8ab0','#ffffff','#ffe27a','#b8a0ff','#ff9a5a','#7fd8ff'].map(c=>col3(c));
    for(const [x,z,r] of D.flowers){const c=cols[(r*cols.length)|0];for(let j=0;j<5;j++){const ox=x+(hh(x*7+j,z)-.5)*.9,oz=z+(hh(x,z*5+j)-.5)*.9,hg=.18+hh(j,x)*.16;fl.push([ox,hg,oz,.055,.04,.055,0,0,0,c]);st.push([ox,hg/2,oz,.012,hg,.012,0,0,0])}}
    const fm=new THREE.MeshStandardMaterial({roughness:.55,emissive:0x111111});fm.userData.lv=1;grp.add(instC(trackGeo(new THREE.IcosahedronGeometry(1,0)),fm,fl,{noShadow:true,noCast:true},16));
    const sm=M('#3a7a2a',.8);grp.add(instC(trackGeo(new THREE.CylinderGeometry(1,1,1,4)),sm,st,{noShadow:true,noCast:true},16))}
  /* lagos: islotes, nenúfares y juncos */
  {const lil=[],reed=[],isl=[];for(const p of G.ponds||[]){for(let i=0;i<Math.round(p.r*5);i++){const a=R()*PI*2,r=Math.sqrt(R())*p.r*.85;lil.push([p.x+Math.cos(a)*r,.06,p.z+Math.sin(a)*r,.22+R()*.14,1,.22+R()*.14,0,R()*6,0])}
      for(let i=0;i<Math.round(p.r*9);i++){const a=R()*PI*2,r=p.r*(.92+R()*.18),hg=.5+R()*.7;reed.push([p.x+Math.cos(a)*r,hg/2,p.z+Math.sin(a)*r,.02,hg,.02,(R()-.5)*.2,0,(R()-.5)*.2])}}
    for(const s of D.isl){isl.push([s.x,.02,s.y,1.1*s.s,.35*s.s,.9*s.s,0,R()*6,0]);for(let i=0;i<10;i++){const a=R()*PI*2,r=R()*.8*s.s;reed.push([s.x+Math.cos(a)*r,.6,s.y+Math.sin(a)*r,.02,.9,.02,0,0,0])}}
    const lg=trackGeo(new THREE.CircleGeometry(1,12,.3,PI*1.8));lg.rotateX(-PI/2);const lm=M('#3f7a34',.6);lm.side=THREE.DoubleSide;if(lil.length)grp.add(inst(lg,lm,lil,{noCast:true}));
    if(reed.length)grp.add(inst(trackGeo(new THREE.CylinderGeometry(1,1,1,5)),M('#6a8a3a',.8),reed,{noCast:true}));
    if(isl.length)grp.add(inst(rockGeo(33,3),MT.moss,isl))}
}

/* ---------------- vida: molinos, rayos de luz, brasas, mariposas, aves, lluvia, aldeanos ---------------- */
function mkButterfly(c){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:lc(c),side:THREE.DoubleSide,transparent:true,opacity:.95});const wg=new THREE.PlaneGeometry(.12,.09);wg.translate(.06,0,0);
  const l=new THREE.Mesh(wg,m),r=new THREE.Mesh(wg,m);r.rotation.y=PI;g.add(l,r);g.userData={l,r};return g}
function mkBird(){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:0x1a1a22,side:THREE.DoubleSide,fog:true});const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.12,0,0,.14,.7,0,0],3));
  const l=new THREE.Mesh(wg,m),r=new THREE.Mesh(wg,m);r.scale.x=-1;const b=new THREE.Mesh(new THREE.ConeGeometry(.06,.4,5),m);b.rotation.x=PI/2;g.add(l,r,b);g.userData={l,r};return g}
function biomeSync(dt,cam){
  const world=!!(G.L&&G.L.world),D=R3.dress;
  const LF=R3.life||(R3.life={bf:[],birds:[],rain:null});
  WETU.uWet.value=world?G.wet||0:0;WETU.uRainR.value=world?G.rain||0:0;
  if(!world){bosqOff();for(const b of LF.bf)b.g.visible=false;for(const b of LF.birds)b.g.visible=false;if(LF.rain)LF.rain.visible=false;return}
  const I=todInfo(),day=1-I.nk,p=G.p,px=p.x/T,pz=p.y/T;
  if(D){for(const m of D.mills)m.rot.rotation.z-=dt*m.sp*(1+(G.rain||0));
    bosqSync(dt,cam,px,pz,day);
    for(const L of D.lava){const dd=Math.hypot(L.x-px,L.z-pz);if(dd>35)continue;glow(L.x,.4,L.z,L.r*3.2,'#ff6a1a',.35+.08*Math.sin(tt*2+L.x));
      for(let i=0;i<3;i++){const k=(tt*.45+i*.33+L.x*.1)%1,a=L.x*3+i*2.1+tt*.3;glow(L.x+Math.cos(a)*L.r*.5,.3+k*4.5,L.z+Math.sin(a)*L.r*.5,.18,'#ffb050',.8*(1-k))}}
    for(const t of D.tor){if(Math.hypot(t.x-px,t.z-pz)<35)glow(t.x,.9,t.z,1.6,t.c,.18+.06*Math.sin(tt*3+t.x))}
    if(D.rune){const r=D.rune;r.ring.rotation.set(PI/2+Math.sin(tt*.5)*.3,tt*.6,0);r.ring2.rotation.set(Math.cos(tt*.4)*.4,tt*-.9,PI/2);if(Math.hypot(r.x-px,r.z-pz)<45)glow(r.x,3.4,r.z,3.2,'#7fe8ff',.35+.1*Math.sin(tt*2))}}
  /* mariposas (de día, en pradera y bosque) */
  if(!LF.bf.length)for(let i=0;i<16;i++){const g=mkButterfly(['#ffd84a','#ff8ab0','#7fd8ff','#ffffff','#ff9a5a','#b8a0ff'][i%6]);SCENE.add(g);LF.bf.push({g,x:0,z:0,y:0,o:i*1.7,ok:false})}
  const reg=G.reg==null?0:G.reg,bfOn=day>.5&&(reg===0||reg===1||reg===3)&&!(G.rain>.3);
  for(const b of LF.bf){if(!bfOn){b.g.visible=false;b.ok=false;continue}
    if(!b.ok||Math.hypot(b.x-px,b.z-pz)>14){const a=Math.random()*PI*2,r=4+Math.random()*9;b.x=px+Math.cos(a)*r;b.z=pz+Math.sin(a)*r;b.ok=true}
    const t=tt+b.o;b.x+=Math.cos(t*.7+b.o)*dt*.9;b.z+=Math.sin(t*.53+b.o*2)*dt*.9;b.y=.5+Math.sin(t*1.3)*.35+.3*Math.sin(t*.37);
    b.g.visible=true;b.g.position.set(b.x,b.y,b.z);b.g.rotation.y=t*.7+b.o;const f=Math.sin(t*22)*1.1;b.g.userData.l.rotation.z=f;b.g.userData.r.rotation.z=-f+PI}
  /* aves en bandada */
  if(!LF.birds.length)for(let f=0;f<2;f++)for(let i=0;i<9;i++){const g=mkBird();SCENE.add(g);LF.birds.push({g,f,i})}
  for(const b of LF.birds){const fa=tt*.045+b.f*PI,cx=px+Math.cos(fa)*32,cz=pz+Math.sin(fa)*26,row=b.i===0?0:Math.ceil(b.i/2),sd=b.i%2?1:-1,dir=fa+PI/2;
    const ox=-Math.cos(dir)*row*1.1+Math.cos(dir+PI/2)*sd*row*.9,oz=-Math.sin(dir)*row*1.1+Math.sin(dir+PI/2)*sd*row*.9;
    b.g.visible=I.nk<.6;b.g.position.set(cx+ox,15+b.f*4+Math.sin(tt*.8+b.i)*.4,cz+oz);b.g.rotation.y=-dir+PI/2;const fl=Math.sin(tt*9+b.i*.7)*.6;b.g.userData.l.rotation.z=fl;b.g.userData.r.rotation.z=-fl;b.g.scale.setScalar(1.6)}
  /* lluvia */
  const rn=G.rain||0;
  if(rn>.01){if(!LF.rain){const n=1400,g=new THREE.BufferGeometry(),pp=new Float32Array(n*6);g.setAttribute('position',new THREE.BufferAttribute(pp,3));const m=new THREE.LineBasicMaterial({color:0xaecbe8,transparent:true,opacity:.45,depthWrite:false,fog:false});
      LF.rain=new THREE.LineSegments(g,m);LF.rain.frustumCulled=false;LF.rain.userData={pp,n,seed:Array.from({length:n},()=>[Math.random()*30-15,Math.random()*14,Math.random()*30-15])};SCENE.add(LF.rain)}
    const R=LF.rain,u=R.userData;R.visible=true;R.material.opacity=.45*rn;const cx=cam.c[0],cz=cam.c[2],fall=(tt*16)%14;
    for(let i=0;i<u.n;i++){const q=u.seed[i],y=((q[1]-fall)%14+14)%14,x=cx+q[0],z=cz+q[2];u.pp.set([x,y,z,x-.05,y+.45,z-.03],i*6)}R.geometry.attributes.position.needsUpdate=true;
    SUN.intensity*=1-.6*rn;if(SCENE.fog)SCENE.fog.density*=1+1.4*rn;RN.toneMappingExposure*=1-.12*rn;ENV.sat=(ENVS.world.sat||1)*(1-.25*rn);
    if(Math.random()<dt*40*rn){const a=Math.random()*PI*2,r=Math.random()*9;part(p.x+Math.cos(a)*r*T,p.y+Math.sin(a)*r*T,'#bfd8f0',10)}}
  else if(LF.rain)LF.rain.visible=false;
}
function biomeTick(dt){
  /* clima: cielos despejados con lluvias de vez en cuando */
  if(G.wxT==null){G.wxT=90+Math.random()*120;G.wxR=0;G.rain=0}
  G.wxT-=dt;if(G.wxT<=0){G.wxR=G.wxR?0:1;G.wxT=G.wxR?60+Math.random()*60:180+Math.random()*200;if(G.wxR){msg('Empieza a llover sobre el Valle…',3);sfx('slow')}else msg('La lluvia se despeja',2.6)}
  G.rain+=((G.wxR||0)-G.rain)*Math.min(1,dt*.25);
  /* el suelo se empapa en unos segundos y tarda casi un minuto en secarse */
  {const tg=G.rain||0,w=G.wet||0;G.wet=w+(tg-w)*Math.min(1,dt*(tg>w?.45:.045))}
  rainAudio();
  /* aldeanos con rutina: pasean cerca de su sitio y se detienen a mirarte */
  for(const n of G.npcs||[]){if(!n.r)n.r=5;if(n.hx==null){n.hx=n.x;n.hy=n.y;n.wt=1+Math.random()*3}
    const dpl=hyp(G.p.x-n.x,G.p.y-n.y);
    if(dpl<4*T){n.face=Math.atan2(G.p.y-n.y,G.p.x-n.x);n.tx=null}
    else{n.wt-=dt;if(n.tx==null&&n.wt<=0){const a=Math.random()*PI*2,r=Math.random()*1.8*T;n.tx=n.hx+Math.cos(a)*r;n.ty=n.hy+Math.sin(a)*r;if(blocked(n.tx,n.ty,5))n.tx=null;n.wt=2+Math.random()*4}
      if(n.tx!=null){const dx=n.tx-n.x,dy=n.ty-n.y,dd=Math.hypot(dx,dy);if(dd<2){n.tx=null}else{const sp=20*dt;n.face=Math.atan2(dy,dx);const ox=n.x,oy=n.y;mv(n,dx/dd*sp,dy/dd*sp);if(hyp(n.x-ox,n.y-oy)<sp*.2)n.tx=null}}}
    heroAnim(n,dt)}
  /* el valle anuncia las regiones nuevas con un plano panorámico */
  if(G.regRev!=null&&state==='play'&&!playerBusy()&&!G.enemies.some(e=>!e.dead&&hyp(e.x-G.p.x,e.y-G.p.y)<140)){const r=G.regRev;G.regRev=null;regionReveal(r)}
}
function rainAudio(){
  const c=A.ctx;if(!c||!A.amb)return;if(!A.rainN){const nl=c.sampleRate*3,nb=c.createBuffer(1,nl,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<nl;i++)d[i]=Math.random()*2-1;
    const s=c.createBufferSource();s.buffer=nb;s.loop=true;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=2600;f.Q.value=.35;const g=c.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(A.amb);s.start();A.rainN=g}
  A.rainN.gain.setTargetAtTime((G&&G.L&&G.L.world&&state!=='title'?G.rain||0:0)*.075,c.currentTime,.6);
}
function regionReveal(ri){
  const D=G.wd&&G.wd.dress;if(!D)return;const p=G.p,px=p.x/T,pz=p.y/T;let best=null,bd=1e9;
  for(const d of D){if(d.ri!==ri||d.t==='shaft')continue;const pr=d.t==='temple'?-30:d.t==='mill'||d.t==='gtree'||d.t==='lava'?-8:0,dd=Math.hypot(d.x-px,d.y-pz)+pr;if(dd<bd){bd=dd;best=d}}
  if(!best||Math.hypot(best.x-px,best.y-pz)>60)return;
  const R=REG[ri],ox=best.x,oz=best.y,ht={temple:4,mill:4,gtree:7,spire:4,cave:2,lava:1,basalt:2,ruin:2}[best.t]||3;
  let dx=ox-px,dz=oz-pz;const dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;const qx=-dz,qz=dx,cam0=G.lastCam||gameCam();
  const A1=CV([px-dx*3+qx*1.5,2.4,pz-dz*3+qz*1.5],[px+dx*4,1.6,pz+dz*4],.8);
  const B1=CV([ox-dx*(9+ht)+qx*7,ht*1.4+3,oz-dz*(9+ht)+qz*7],[ox,ht*.55,oz],.66);
  G.regCard=null;
  cine([{d:1.2,cam:k=>lerpCam(cam0,A1,k)},{d:4.2,title:{a:'REGIÓN DESCUBIERTA',b:R.n,s:R.s,d:4},cam:k=>{const q=k*k*(3-2*k),c=lerpCam(A1,B1,q);c.e[1]+=Math.sin(q*PI)*3;return c},on:()=>sfx('reveal')},
    {d:1.1,cam:k=>lerpCam(B1,gameCam(),k)}],null,{bars:52});
}
/* =====================================================================
   CUERPO DEL PROTAGONISTA: atlético y fibroso (musculoso pero delgado)
   Malla propia con piel sobre el mismo esqueleto del modelo, construida en
   su pose T: hombros anchos, cintura estrecha, pectorales, dorsales,
   abdomen marcado, trapecios y glúteos; brazos con deltoides, bíceps,
   tríceps y antebrazos; piernas largas con cuádriceps, isquios y gemelos;
   manos con dedos (siguen los huesos de los dedos) y botas.
   La ropa de la hoja va sobre la misma malla y se mueve con el cuerpo:
   túnica negra con solapas doradas y banda blanca cruzada, mangas perla
   con puños dorados, pantalón negro y botas oscuras con ribete de oro.
   ===================================================================== */
const BODY={geo:null,mats:null,tex:null};
const bdSm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const bdG=x=>Math.exp(-x*x);
/* interpola una tabla [[t,v1,v2,…],…] (lineal y suavizada) */
function bdTab(T,t,j){if(t<=T[0][0])return T[0][j];for(let i=1;i<T.length;i++)if(t<=T[i][0]){const a=T[i-1],b=T[i],u=(t-a[0])/(b[0]-a[0]),e=u*u*(3-2*u);return a[j]+(b[j]-a[j])*e}return T[T.length-1][j]}
/* acumulador de la malla: un grupo de índices por material */
function bdAcc(){return{p:[],uv:[],c:[],si:[],sw:[],ix:[[],[],[],[]],seams:[]}}
function bdVert(A,P,uv,col,W){
  A.p.push(P.x,P.y,P.z);A.uv.push(uv[0],uv[1]);A.c.push(col[0],col[1],col[2]);
  W.sort((a,b)=>b[1]-a[1]);const w=W.slice(0,4);let s=0;for(const x of w)s+=x[1];
  for(let k=0;k<4;k++){A.si.push(w[k]?w[k][0]:0);A.sw.push(w[k]?w[k][1]/(s||1):0)}
  return A.p.length/3-1;
}
/* tubo con anillos: o.s = lista de parámetros, o.at(s) → {c,e1,e2,ax}, o.sh(s,th) → [u,v] (desplazamiento en e1/e2),
   o.w(s,th,P) → pesos [[hueso,peso]…], o.col(s,th) → color, o.uv(s,th) → [u,v], o.mat, o.capA/o.capB (cerrar extremos) */
function bdTube(A,o){
  const m=o.m,rings=[],P=new V3();
  for(const s of o.s){const F=o.at(s),ring=[];
    for(let j=0;j<=m;j++){const th=j/m*PI*2,d=o.sh(s,th);P.copy(F.c).addScaledVector(F.e1,d[0]).addScaledVector(F.e2,d[1]);
      ring.push(bdVert(A,P,o.uv?o.uv(s,th):[j/m,0],o.col(s,th),o.w(s,th,P)))}
    rings.push(ring)}
  const I=A.ix[o.mat||0],F0=o.at(o.s[0]),sg=new V3().crossVectors(F0.e1,F0.e2).dot(F0.ax)>0?1:-1;
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<m;j++){const a=rings[i][j],b=rings[i][j+1],c=rings[i+1][j],d=rings[i+1][j+1];if(sg>0)I.push(a,b,c,b,d,c);else I.push(a,c,b,b,c,d)}
  const cap=(ri,dir,sgn)=>{const F=o.at(o.s[ri]),ring=rings[ri];let cx=0,cy=0,cz=0;for(let j=0;j<m;j++){cx+=A.p[ring[j]*3];cy+=A.p[ring[j]*3+1];cz+=A.p[ring[j]*3+2]}
    P.set(cx/m,cy/m,cz/m).addScaledVector(F.ax,dir);const s=o.s[ri],c=bdVert(A,P,o.uv?o.uv(s,0):[0,0],o.col(s,0),o.w(s,0,P));
    for(let j=0;j<m;j++){const a=ring[j],b=ring[j+1];if(sgn*sg>0)I.push(a,b,c);else I.push(a,c,b)}};
  if(o.capA)cap(0,-o.capA,-1);if(o.capB)cap(rings.length-1,o.capB,1);
  A.seams.push(rings);
}
/* superelipse: devuelve [u,v] con semiejes a (e1), f/b (e2 positivo/negativo) */
function bdSE(th,a,f,b,p){const c=Math.cos(th),s=Math.sin(th),q=2/p;return[a*Math.sign(c)*Math.pow(Math.abs(c),q),(s>0?f:b)*Math.sign(s)*Math.pow(Math.abs(s),q)]}
/* tela de la túnica: negro con trama fina, solapas doradas y banda blanca cruzada (u = vuelta, v = altura) */
function bdTorsoTex(){
  if(BODY.tex)return BODY.tex;
  const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const X=u=>u*W,Y=v=>(1-v)*H;
  x.fillStyle='#131117';x.fillRect(0,0,W,H);
  for(let i=0;i<W;i+=2){x.fillStyle='rgba(255,255,255,'+(.012+Math.random()*.018)+')';x.fillRect(i,0,1,H)}
  for(let i=0;i<H;i+=3){x.fillStyle='rgba(0,0,0,'+(.05+Math.random()*.05)+')';x.fillRect(0,i,W,1)}
  const poly=(pts,fill,stroke,lw)=>{x.beginPath();pts.forEach((q,i)=>i?x.lineTo(X(q[0]),Y(q[1])):x.moveTo(X(q[0]),Y(q[1])));x.closePath();if(fill){x.fillStyle=fill;x.fill()}if(stroke){x.strokeStyle=stroke;x.lineWidth=lw;x.stroke()}};
  const line=(pts,col,lw)=>{x.beginPath();pts.forEach((q,i)=>i?x.lineTo(X(q[0]),Y(q[1])):x.moveTo(X(q[0]),Y(q[1])));x.strokeStyle=col;x.lineWidth=lw;x.lineCap='round';x.stroke()};
  /* solapas cruzadas de la túnica (delante) y su ribete dorado */
  poly([[.17,.985],[.25,.70],[.33,.985]],'#1b1820');
  line([[.17,.985],[.255,.66]],'#e7b64a',5);line([[.33,.985],[.245,.66]],'#e7b64a',5);
  /* banda blanca: del hombro derecho a la cadera izquierda, delante y detrás */
  const band=(a,b,w)=>{poly([[a[0]-w,a[1]],[a[0]+w,a[1]],[b[0]+w,b[1]],[b[0]-w,b[1]]],'#e4e3ec','#e7b64a',4)};
  band([.14,1.01],[.37,.30],.034);band([.87,1.01],[.64,.30],.034);
  /* ribetes: bajo de la túnica y escote */
  x.fillStyle='#e7b64a';x.fillRect(0,Y(.05),W,4);x.fillRect(0,Y(.985),W,3);
  /* costuras que marcan el torso (sutiles) */
  line([[.25,.62],[.25,.26]],'rgba(0,0,0,.35)',3);line([[.75,.98],[.75,.2]],'rgba(0,0,0,.3)',3);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=THREE.RepeatWrapping;BODY.tex=t;return t;
}
function bdMats(){
  if(BODY.mats)return BODY.mats;
  const sheen={sheen:1,sheenRoughness:.42,sheenColor:new THREE.Color(.34,.3,.44)};
  BODY.mats=[
    new THREE.MeshPhysicalMaterial({map:bdTorsoTex(),roughness:.6,...sheen}),
    new THREE.MeshPhysicalMaterial({color:lc('#131117'),roughness:.62,...sheen}),
    new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.34,metalness:.05,clearcoat:.45,clearcoatRoughness:.2,sheen:.6,sheenRoughness:.35,sheenColor:new THREE.Color(.75,.72,.9)}),
    new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.42,metalness:.15,clearcoat:.35,clearcoatRoughness:.25})];
  return BODY.mats;
}
/* construye la geometría (una sola vez: todos los protagonistas comparten esqueleto) */
function bdGeometry(h,P,bi,toLocal){
  if(BODY.geo)return BODY.geo;
  const NR=n=>Math.max(6,Math.round(n*(APL?APL.bq:1))),A=bdAcc(),X=new V3(1,0,0),Y=new V3(0,1,0),Z=new V3(0,0,1),FR=new V3(0,0,-1);
  const has=n=>bi[n]!=null,B=n=>bi[n];
  const WHITE=[.86,.86,.9],GOLD=[.95,.68,.22],BLK=[.07,.065,.085],BOOT=[.1,.095,.11],GLV=[.13,.125,.15],STEEL=[.5,.5,.56];
  /* ---------- torso ---------- */
  const zSp=y=>{const pts=[[P.Hips.y,P.Hips.z],[P.Spine.y,P.Spine.z],[P.Spine1.y,P.Spine1.z],[P.Spine2.y,P.Spine2.z],[P.Neck.y,P.Neck.z]];if(y<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(y<=pts[i][0]){const u=(y-pts[i-1][0])/(pts[i][0]-pts[i-1][0]);return pts[i-1][1]+(pts[i][1]-pts[i-1][1])*u}return pts[pts.length-1][1]};
  /* altura, semiancho, profundidad delante, detrás, exponente de la superelipse */
  const TT=[[.655,.03,.03,.03,2],[.675,.072,.056,.06,2.2],[.70,.097,.064,.076,2.3],[.745,.104,.066,.08,2.3],[.79,.097,.06,.066,2.2],[.83,.085,.058,.055,2.2],[.87,.088,.062,.056,2.3],[.91,.1,.068,.06,2.5],[.95,.116,.078,.066,2.7],[.99,.124,.084,.07,2.8],[1.03,.128,.079,.074,2.8],[1.06,.128,.066,.072,2.7],[1.085,.104,.052,.062,2.4],[1.105,.062,.043,.05,2.2],[1.125,.047,.038,.044,2]];
  const y0=.655,y1=1.125,tS=[],nT=NR(34);for(let i=0;i<=nT;i++)tS.push(y0+(y1-y0)*i/nT);
  const tCtl=[['Hips',P.Hips.y],['Spine',P.Spine.y],['Spine1',P.Spine1.y],['Spine2',P.Spine2.y],['Neck',P.Neck.y]].filter(q=>has(q[0]));
  const torsoW=(y,Pt)=>{const W=[];let i=0;
    if(y<=tCtl[0][1])W.push([B(tCtl[0][0]),1]);else if(y>=tCtl[tCtl.length-1][1])W.push([B(tCtl[tCtl.length-1][0]),1]);
    else for(i=1;i<tCtl.length;i++)if(y<=tCtl[i][1]){const u=(y-tCtl[i-1][1])/(tCtl[i][1]-tCtl[i-1][1]),e=u*u*(3-2*u);W.push([B(tCtl[i-1][0]),1-e],[B(tCtl[i][0]),e]);break}
    const ax=Math.abs(Pt.x),sd=Pt.x<0?'Left':'Right';
    /* hombros: la parte alta y exterior sigue a la clavícula */
    const ks=bdSm(.075,.125,ax)*bdSm(.98,1.05,y)*.7;if(ks>0&&has(sd+'Shoulder')){for(const w of W)w[1]*=1-ks;W.push([B(sd+'Shoulder'),ks])}
    /* entrepierna y glúteos bajos acompañan al muslo */
    const kl=bdSm(.75,.67,y)*bdSm(.015,.06,ax)*.55;if(kl>0&&has(sd+'UpLeg')){for(const w of W)w[1]*=1-kl;W.push([B(sd+'UpLeg'),kl])}
    return W};
  bdTube(A,{m:NR(40),s:tS,mat:0,capA:.012,
    at:y=>({c:new V3(0,y,zSp(y)),e1:X,e2:FR,ax:Y}),
    sh:(y,th)=>{const a=bdTab(TT,y,1),f=bdTab(TT,y,2),b=bdTab(TT,y,3),pp=bdTab(TT,y,4);const d=bdSE(th,a,f,b,pp);
      const xx=d[0],ax=Math.abs(xx),fr=Math.max(0,Math.sin(th)),bk=Math.max(0,-Math.sin(th)),sdW=Math.abs(Math.cos(th));let n=0;
      /* pectorales con borde inferior marcado y surco del esternón */
      n+=fr*.013*bdG((ax-.054)/.042)*bdG((y-.997)/(y<.997?.02:.04));n-=fr*.004*bdG(xx/.012)*bdSm(.9,.95,y)*bdSm(1.06,1.02,y);
      /* abdomen: seis bloques suaves y línea alba */
      for(const ry of [.848,.882,.916])n+=fr*.0055*bdG((ax-.025)/.015)*bdG((y-ry)/.011);n-=fr*.003*bdG(xx/.007)*bdSm(.8,.84,y)*bdSm(.96,.93,y);
      /* oblicuos en V hacia la cadera */
      n+=fr*sdW*.004*bdG((y-.8)/.025);
      /* dorsales, escápulas, surco de la columna y glúteos */
      n+=sdW*.008*bdG((y-.955)/.04)*(1-.5*fr);n+=bk*.007*bdG((ax-.052)/.03)*bdG((y-1.0)/.04);n-=bk*.005*bdG(xx/.012)*bdSm(.8,.86,y);
      n+=bk*.017*bdG((ax-.046)/.04)*bdG((y-.745)/.035);
      const l=Math.hypot(d[0],d[1])||1;return[d[0]+d[0]/l*n,d[1]+d[1]/l*n]},
    w:(y,th,Pt)=>torsoW(y,Pt),col:()=>BLK,uv:(y,th)=>{let u=th/(PI*2);return[u,(y-y0)/(y1-y0)]}});
  /* ---------- cuello ---------- */
  if(has('Neck')){const n0=P.Neck.clone().setY(1.075),n1=new V3(P.Neck.x,1.205,P.Neck.z);const nS=[];for(let i=0;i<=8;i++)nS.push(i/8);
    bdTube(A,{m:NR(20),s:nS,mat:1,at:s=>({c:n0.clone().lerp(n1,s),e1:X,e2:FR,ax:Y}),
      sh:(s,th)=>{const r=.043-.006*s,d=bdSE(th,r,.04*(1-.1*s)+.004*bdG((Math.abs(Math.cos(th))-.6)/.3),.045,2.1);return d},
      w:(s)=>{const y=n0.y+(n1.y-n0.y)*s,W=[];const k=bdSm(1.11,1.17,y);if(has('Head')&&k>0)W.push([B('Head'),k]);W.push([B('Neck'),(1-k)*(1-bdSm(1.1,1.08,y))]);if(has('Spine2'))W.push([B('Spine2'),bdSm(1.1,1.075,y)]);return W},col:()=>BLK})}
  /* ---------- brazos ---------- */
  for(const sd of ['Left','Right']){
    if(!has(sd+'Arm')||!has(sd+'ForeArm')||!has(sd+'Hand'))continue;
    const a0=P[sd+'Arm'],a1=P[sd+'ForeArm'],a2=P[sd+'Hand'],ax=a1.clone().sub(a0).normalize();
    const up=Y.clone(),fr=FR.clone();
    /* brazo: deltoides, bíceps, tríceps (θ: 0 arriba/fuera, π/2 delante, π abajo/dentro, 3π/2 detrás) */
    const RU=[[-.12,.03],[-.05,.04],[0,.046],[.2,.045],[.45,.041],[.65,.04],[.85,.035],[1,.031],[1.06,.03]];
    const uS=[],nU=NR(22);for(let i=0;i<=nU;i++)uS.push(-.12+1.18*i/nU);
    bdTube(A,{m:NR(24),s:uS,mat:2,at:s=>({c:a0.clone().lerp(a1,s),e1:up,e2:fr,ax}),
      sh:(s,th)=>{let r=bdTab(RU,s,1);const c=Math.cos(th),sn=Math.sin(th);
        r+=.007*bdG((s-.1)/.16)*(.4+.6*Math.max(0,c))*bdSm(-.2,-.05,s);r+=.008*bdG((s-.6)/.18)*bdG((th-PI/2)/.6);r+=.007*bdG((s-.42)/.2)*bdG((th-PI*1.5)/.7);r-=.004*bdG((th-PI)/.5)*bdSm(.0,.3,s);
        return[c*r*(1+.06*bdSm(.3,-.1,s)),sn*r]},
      w:s=>{const wp=(1-bdSm(-.14,.1,s))*.55,wc=bdSm(.86,1.1,s),W=[[B(sd+'Arm'),Math.max(0,1-wp-wc)],[B(sd+'ForeArm'),wc]];if(has(sd+'Shoulder'))W.push([B(sd+'Shoulder'),wp*.8]);if(has('Spine2'))W.push([B('Spine2'),wp*.2]);return W},
      col:s=>s<-.03&&s>-.09?GOLD:WHITE});
    /* antebrazo con puño acampanado y ribete dorado */
    const RF=[[-.08,.031],[0,.033],[.18,.037],[.4,.034],[.7,.027],[.82,.027],[.9,.031],[.98,.034],[1.02,.034]];
    const fS=[],nF=NR(20);for(let i=0;i<=nF;i++)fS.push(-.08+1.1*i/nF);
    bdTube(A,{m:NR(22),s:fS,mat:2,at:s=>({c:a1.clone().lerp(a2,s),e1:up,e2:fr,ax}),
      sh:(s,th)=>{let r=bdTab(RF,s,1);r+=.005*bdG((s-.2)/.15)*bdG((th-.6)/.7);return[Math.cos(th)*r,Math.sin(th)*r*.95]},
      w:s=>{const wp=1-bdSm(-.12,.12,s),wc=bdSm(.92,1.08,s);return[[B(sd+'ForeArm'),Math.max(0,1-wp-wc)],[B(sd+'Arm'),wp],[B(sd+'Hand'),wc]]},
      col:s=>s>.86&&s<.95?GOLD:WHITE});
    /* mano (guante): palma y dedos que siguen sus huesos */
    const mid=P[sd+'HandMiddle1']||a2.clone().addScaledVector(ax,.07),pl=mid.distanceTo(a2),pS=[];for(let i=0;i<=8;i++)pS.push(-.05+1.1*i/8);
    bdTube(A,{m:NR(16),s:pS,mat:3,capB:.006,at:s=>({c:a2.clone().addScaledVector(ax,pl*s),e1:up,e2:fr,ax}),
      sh:(s,th)=>bdSE(th,.012+.002*s,.029+.006*bdSm(0,.6,s),.029+.006*bdSm(0,.6,s),3),
      w:s=>{const wp=1-bdSm(-.1,.1,s);return[[B(sd+'Hand'),1-wp*.5],[B(sd+'ForeArm'),wp*.5]]},col:s=>s<.12?STEEL:GLV});
    for(const f of ['Thumb','Index','Middle','Ring','Pinky']){
      const ch=[1,2,3].map(i=>sd+'Hand'+f+i).filter(has);if(!ch.length)continue;
      const pts=ch.map(n=>P[n].clone());const n=pts.length;const tip=pts[n-1].clone().add(n>1?pts[n-1].clone().sub(pts[n-2]).multiplyScalar(.9):ax.clone().multiplyScalar(.022));pts.push(tip);
      const r0=f==='Thumb'?.0105:f==='Pinky'?.0072:f==='Ring'?.008:.0086;
      for(let k=0;k<pts.length-1;k++){const p0=pts[k],p1=pts[k+1],dir=p1.clone().sub(p0).normalize();
        let e1=new V3().crossVectors(dir,fr);if(e1.lengthSq()<1e-4)e1.crossVectors(dir,up);e1.normalize();const e2=new V3().crossVectors(e1,dir).normalize();
        const last=k===pts.length-2;
        bdTube(A,{m:8,s:[-.15,.5,1.05],mat:3,capB:last?.004:0,capA:k===0?.003:0,at:s=>({c:p0.clone().lerp(p1,s),e1,e2,ax:dir}),
          sh:(s,th)=>{const r=r0*(1-.12*(k+s)/(pts.length-1));return[Math.cos(th)*r,Math.sin(th)*r]},
          w:s=>{const own=B(ch[Math.min(k,ch.length-1)]),par=k?B(ch[k-1]):B(sd+'Hand'),wp=s<.1?.5*(1-bdSm(-.15,.1,s)):0;return[[own,1-wp],[par,wp]]},col:()=>GLV})}
    }
  }
  /* ---------- piernas ---------- */
  for(const sd of ['Left','Right']){
    if(!has(sd+'UpLeg')||!has(sd+'Leg')||!has(sd+'Foot'))continue;
    const l0=P[sd+'UpLeg'],l1=P[sd+'Leg'],l2=P[sd+'Foot'],out=new V3(sd==='Left'?-1:1,0,0),ax=l1.clone().sub(l0).normalize();
    const RT=[[-.22,.066],[0,.074],[.15,.07],[.4,.06],[.7,.05],[.9,.043],[1,.04],[1.06,.04]];
    const tS2=[],nL=NR(22);for(let i=0;i<=nL;i++)tS2.push(-.22+1.28*i/nL);
    /* muslo (θ: 0 fuera, π/2 delante, π dentro, 3π/2 detrás) */
    bdTube(A,{m:NR(26),s:tS2,mat:1,at:s=>({c:l0.clone().lerp(l1,s),e1:out,e2:FR,ax}),
      sh:(s,th)=>{let r=bdTab(RT,s,1);r+=.011*bdG((s-.38)/.25)*bdG((th-PI/2)/.8);r+=.008*bdG((s-.78)/.1)*bdG((th-2.25)/.45);r+=.006*bdG((s-.42)/.25)*bdG((th-PI*1.5)/.7);r+=.004*bdG((s-.35)/.3)*bdG(th/.6);
        return[Math.cos(th)*r,Math.sin(th)*r*1.02]},
      w:s=>{const wp=1-bdSm(-.25,.12,s),wc=bdSm(.86,1.1,s);return[[B(sd+'UpLeg'),Math.max(0,1-wp-wc)],[B('Hips'),wp],[B(sd+'Leg'),wc]]},col:()=>BLK});
    /* pierna con gemelo; de media pierna para abajo, bota */
    const RS=[[-.06,.04],[0,.04],[.15,.041],[.3,.043],[.55,.035],[.62,.034],[.66,.036],[.8,.031],[1,.03],[1.04,.03]];
    const sS=[],nS2=NR(22);for(let i=0;i<=nS2;i++)sS.push(-.06+1.1*i/nS2);
    bdTube(A,{m:NR(24),s:sS,mat:3,at:s=>({c:l1.clone().lerp(l2,s),e1:out,e2:FR,ax:l2.clone().sub(l1).normalize()}),
      sh:(s,th)=>{let r=bdTab(RS,s,1);r+=.012*bdG((s-.27)/.15)*bdG((th-PI*1.55)/.9)*bdSm(.6,.5,s);r+=.003*bdG((s-.3)/.2)*bdG((th-PI/2)/.4);return[Math.cos(th)*r,Math.sin(th)*r]},
      w:s=>{const wp=1-bdSm(-.12,.12,s),wc=bdSm(.9,1.1,s);return[[B(sd+'Leg'),Math.max(0,1-wp-wc)],[B(sd+'UpLeg'),wp],[B(sd+'Foot'),wc]]},
      col:s=>s<.6?BLK:s<.66?GOLD:BOOT});
    /* bota: del talón a la punta, suela plana */
    const tb=P[sd+'ToeBase']||l2.clone().add(new V3(0,-.085,-.11)),zb=l2.z+.05,zt=tb.z-.06,bS=[],nB=NR(14);for(let i=0;i<=nB;i++)bS.push(i/nB);
    const BT=[[0,.045,.044,.027],[.18,.06,.06,.033],[.45,.045,.045,.036],[.72,.027,.026,.037],[.9,.021,.02,.034],[1,.018,.016,.026]];
    bdTube(A,{m:NR(20),s:bS,mat:3,capA:.008,capB:.01,at:s=>{const z=zb+(zt-zb)*s;return{c:new V3(l2.x+(tb.x-l2.x)*bdSm(.3,.8,s),bdTab(BT,s,1),z),e1:out,e2:Y,ax:FR}},
      sh:(s,th)=>bdSE(th,bdTab(BT,s,3),bdTab(BT,s,2),bdTab(BT,s,2),s<.2?2.2:2.8),
      w:s=>{const wt=has(sd+'ToeBase')?bdSm(.62,.82,s):0,wl=bdSm(.3,.12,s)*.3;return[[B(sd+'Foot'),1-wt-wl],[B(sd+'ToeBase')||B(sd+'Foot'),wt],[B(sd+'Leg'),wl]]},
      col:(s,th)=>Math.sin(th)<-.75?STEEL:(s>.15&&s<.2)?GOLD:BOOT});
  }
  /* geometría en el espacio local de la malla */
  const g=new THREE.BufferGeometry(),pos=new Float32Array(A.p.length),V=new V3();
  for(let i=0;i<A.p.length;i+=3){V.set(A.p[i],A.p[i+1],A.p[i+2]).applyMatrix4(toLocal);pos[i]=V.x;pos[i+1]=V.y;pos[i+2]=V.z}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(A.uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(A.c,3));
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(A.si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(A.sw,4));
  const all=[];let st=0;A.ix.forEach((I,k)=>{if(!I.length)return;g.addGroup(st,I.length,k);for(const v of I)all.push(v);st+=I.length});
  g.setIndex(all);g.computeVertexNormals();
  /* costuras de cada tubo: la primera y la última columna comparten normal */
  const N=g.attributes.normal;for(const rings of A.seams)for(const r of rings){const a=r[0],b=r[r.length-1];const nx=N.getX(a)+N.getX(b),ny=N.getY(a)+N.getY(b),nz=N.getZ(a)+N.getZ(b),l=Math.hypot(nx,ny,nz)||1;N.setXYZ(a,nx/l,ny/l,nz/l);N.setXYZ(b,nx/l,ny/l,nz/l)}
  BODY.geo=g;return g;
}
/* pone el cuerpo nuevo (con la pose de reposo ya aplicada y la raíz sin girar) y esconde la malla original */
function bodyBuild(h){
  bodyRemove(h);let sk=null;h.model.traverse(o=>{if(o.isSkinnedMesh&&!sk)sk=o});if(!sk)return null;
  const bones=sk.skeleton.bones,bi={},P={};for(const n in h.B){const k=bones.indexOf(h.B[n]);if(k>=0){bi[n]=k;P[n]=h.B[n].getWorldPosition(new V3())}}
  if(bi.Hips==null||!P.Spine||!P.Spine1||!P.Spine2||!P.Neck)return null;
  const mesh=new THREE.SkinnedMesh(new THREE.BufferGeometry(),bdMats());h.model.add(mesh);h.model.updateMatrixWorld(true);
  const toLocal=mesh.matrixWorld.clone().invert();mesh.geometry=bdGeometry(h,P,bi,toLocal);
  const skel=new THREE.Skeleton(bones.slice());mesh.bind(skel);
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
  const hid=[];h.model.traverse(o=>{if(o.isMesh&&o!==mesh&&o.visible){o.visible=false;hid.push(o)}});
  h.body={mesh,hid};return mesh;
}
function bodyRemove(h){if(!h.body)return;const b=h.body;if(b.mesh.parent)b.mesh.parent.remove(b.mesh);for(const o of b.hid)o.visible=true;h.body=null}
/* =====================================================================
   BOSQUE DE LOS SUSURROS · aspecto cinematográfico
   - Árboles milenarios con la copa alta: el sotobosque queda abierto.
   - Sotobosque de helechos, flores rojas y rocas con musgo.
   - Menhires cubiertos de musgo; algunos con glifos de circuito que se encienden.
   - Haces de luz volumétricos en capas, con polvo dorado en suspensión.
   - Bruma verde, más resplandor y cámara más baja mientras estás en el bosque.
   Todo se escala con la calidad gráfica (QL).
   ===================================================================== */
const BOSQ={ri:1,fk:0,motes:null,mats:null,uPl:{value:new THREE.Vector3(0,-999,0)}};
function bosqIs(x,y){return regionAt(x,y)===BOSQ.ri}
function bosqDens(){return QL&&QL.lvl==='baja'?.55:QL&&QL.lvl==='media'?.8:1}

/* instancias con giro YXZ: primero se inclina la hoja y luego se reparte alrededor (helechos radiales) */
function instYXZ(geo,mat,list,opts){
  const n=list.length;if(!n)return null;const im=new THREE.InstancedMesh(geo,mat,n),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(0,0,0,'YXZ'),P=new V3(),S=new V3();
  list.forEach((t,i)=>{P.set(t[0],t[1],t[2]);E.set(t[6]||0,t[7]||0,t[8]||0,'YXZ');Q.setFromEuler(E);S.set(t[3],t[4],t[5]);M.compose(P,Q,S);im.setMatrixAt(i,M);if(t[9])im.setColorAt(i,t[9])});
  im.castShadow=!(opts&&opts.noCast);im.receiveShadow=true;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.computeBoundingSphere();return im;
}
function bosqMats(){
  if(BOSQ.mats)return BOSQ.mats;
  const leafF=new THREE.MeshStandardMaterial({map:mkLeafCard(108),alphaTest:.45,side:THREE.DoubleSide,roughness:.75,color:new THREE.Color(.92,1.05,.85)});windify(leafF,.3);
  const fern=new THREE.MeshStandardMaterial({map:R3.tex.fern,alphaTest:.42,side:THREE.DoubleSide,roughness:.78,color:new THREE.Color(.95,1.08,.9)});windify(fern,.5);
  /* corteza y helechos se vuelven translúcidos (tramado) cuando tapan a la protagonista o rozan la cámara */
  const bark=bosqSeeThrough(MT.bark.clone(),'bosqBark');bosqSeeThrough(fern,'bosqFern');
  /* glifos de circuito: la magia del juego es conocimiento técnico */
  const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d'),R=rng(1717);
  x.strokeStyle='#fff';x.fillStyle='#fff';x.lineCap='round';x.lineWidth=5;
  for(let k=0;k<7;k++){let px=20+R()*88,py=24+k*30;x.beginPath();x.moveTo(px,py);for(let s=0;s<3;s++){const h=R()<.5;px=clamp(px+(h?(R()-.5)*60:0),14,114);py+=h?0:12+R()*10;x.lineTo(px,py)}x.stroke();x.beginPath();x.arc(px,py,6,0,PI*2);x.fill()}
  x.lineWidth=3;x.strokeRect(40,96,48,48);x.beginPath();x.arc(64,120,10,0,PI*2);x.stroke();
  const rt=new THREE.CanvasTexture(c);rt.colorSpace=THREE.SRGBColorSpace;
  const runeC=new THREE.MeshBasicMaterial({map:rt,color:new THREE.Color(.5,2.2,2.4),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
  const runeA=new THREE.MeshBasicMaterial({map:rt,color:new THREE.Color(2.4,1.3,.35),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
  for(const m of [leafF,fern,runeC,runeA])m.userData.lv=1;
  return BOSQ.mats={leafF,fern,bark,runeC,runeA};
}

function bosqSeeThrough(m,key){
  const prev=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{if(prev)prev.call(m,sh,r);sh.uniforms.uPl=BOSQ.uPl;
    sh.vertexShader='varying vec3 vBW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 bw4=modelMatrix*vec4(transformed,1.);\n#ifdef USE_INSTANCING\nbw4=modelMatrix*instanceMatrix*vec4(transformed,1.);\n#endif\nvBW=bw4.xyz;');
    sh.fragmentShader='uniform vec3 uPl;varying vec3 vBW;\n'+sh.fragmentShader.replace('void main() {',`void main() {
 { vec3 ab=uPl-cameraPosition;float L=length(ab);float n=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
   if(L>.5){vec3 dd=ab/L;float t=dot(vBW-cameraPosition,dd);
     if(t>0.&&t<L-.4){float r=length(vBW-(cameraPosition+dd*t));float k=smoothstep(.6,1.6,r);if(n>k*.88+.12)discard;}}
   if(n>smoothstep(1.1,2.6,distance(vBW,cameraPosition)))discard; }`)};
  m.customProgramCacheKey=()=>key;return m;
}
/* --- árbol milenario (por casilla de bosque, dentro del streaming) --- */
function bosqTree(x,y,gy,s,tr,lv,lvF){
  const sc=.9+hh(x,y*9)*.55,H=(5.2+hh(x*3,y)*2.6)*sc,cy=gy+H+.3;
  tr.push([x+.5,gy+H/2,y+.5,.3*sc,H,.3*sc,0,s*6,0]);
  for(let i=0;i<13;i++){const a=hh(x*7+i,y)*PI*2,r=Math.sqrt(hh(i,x*y+3))*1.8*sc,hy=(hh(x+i*3,y)-.35)*1.6*sc;(i%4?lvF:lv).push([x+.5+Math.cos(a)*r,cy+hy,y+.5+Math.sin(a)*r,2.7*sc,2.7*sc,2.7*sc,hh(i,1)*6,hh(i,x)*6,hh(i,3)*6])}
}
/* --- sotobosque: helechos y alguna roca --- */
function bosqUnder(x,y,gy,fern,rk){
  const n=hh(x*11,y*13);fern.big=1;
  if(n<.18){const hg=.35+n*2;rk.push([x+.5,gy+hg*.3,y+.5,.55,hg*.55,.5,0,n*30,0]);return}
  if(n>.92)return;
  bosqFern(x+.5,y+.5,gy,.95+hh(y,x)*.4,fern);if(n>.62)bosqFern(x+.25+hh(y,x*3)*.5,y+.25+hh(x*3,y)*.5,gy,.7+hh(x,y*5)*.3,fern);
}
function bosqFern(px,pz,gy,s,fern){
  const k=6+((hh(px*9,pz*7)*3)|0);
  for(let i=0;i<k;i++){const a=i/k*PI*2+hh(px*3+i,pz)*.5;fern.push([px,gy,pz,.34*s,(.85+hh(i,px)*.3)*s,1,-(.6+hh(i,pz)*.45),a,0])}
}
/* --- capa de hierba del bosque: flores rojas y helechos pequeños en los claros --- */
const BOSQ_FC=['#ff3a2a','#ff5a32','#ff7a40','#ff4a6a','#ffd2a0'];
function bosqGrass(x,y,fl,fern){
  const d=bosqDens(),n=fbm2(x*.21+11,y*.21+3);
  if(n>.5&&hh(x*19,y*29)<.55*d){const cs=BOSQ_FC.map(c=>col3(c));for(let j=0;j<6;j++){const px=x+hh(j*3,x*2+y),pz=y+hh(y*2+j,j*5),c=cs[(hh(px*7,pz*3)*(cs.length-.01))|0];fl.push([px,gH(px,pz)+.16+hh(j,y)*.1,pz,.045,.035,.045,0,0,0,c])}}
}

/* --- menhires con musgo (se colocan al final de dressGen para no alterar lo demás) --- */
function bosqMenhirGen(D,w,h,grid,kind,dP,dL,dV,ponds){
  const R=rng(9133),n=Math.round(16*Math.min(WSC*1.15,5.5));let k=0;
  for(let tr=0;tr<2400&&k<n;tr++){const x=4+R()*(w-8),y=4+R()*(h-8);if(regionAt(x,y)!==BOSQ.ri)continue;const cx=Math.floor(x),cy=Math.floor(y);
    if(!grid[cy]||grid[cy][cx]||dP[cy][cx]<1.8||dL[cy][cx]<5||dV[cy][cx]<9||ponds.some(p=>Math.hypot(x-p.x,y-p.z)<p.r+1.5))continue;
    if(D.some(d=>Math.hypot(d.x-x,d.y-y)<4))continue;
    grid[cy][cx]=2;kind[cy][cx]=7;D.push({t:'menhir',x,y,s:.8+R()*.6,rot:R()*PI*2,ri:BOSQ.ri,rn:R()<.45?(R()<.6?1:2):0});k++}
}
function bosqMenhirBuild(grp,D,stoneD){
  const M=bosqMats(),st=[],mo=[],ru=[[],[]];R3.dress.runes=[];
  for(const d of D){if(d.t!=='menhir')continue;const s=d.s,x=d.x,z=d.y,gy=0,H=1.7*s,tl=(hh(x,z)-.5)*.16;
    st.push([x,gy+H*.45,z,.5*s,H,.38*s,tl,d.rot,tl*.6]);mo.push([x,gy+H*.92,z,.36*s,.14,.3*s,0,0,0]);mo.push([x,.04,z,.9*s,.12,.9*s,0,0,0]);
    if(d.rn){const fx=Math.cos(-d.rot),fz=Math.sin(-d.rot);/* cara frontal de la piedra */
      ru[d.rn-1].push([x+Math.sin(d.rot)*.4*s,gy+H*.5,z+Math.cos(d.rot)*.4*s,.55*s,1.1*s,1,0,d.rot,0]);R3.dress.runes.push({x,z,c:d.rn===1?'#7fe8ff':'#ffb050',o:hh(x,z)*6,fx,fz})}}
  if(st.length){if(!BOSQ.stone){BOSQ.stone=new THREE.MeshStandardMaterial({color:0xb3b09e,map:R3.tex.rock||null,roughness:.95,emissive:0x3a3d30,emissiveIntensity:.55});BOSQ.stone.userData.lv=1}grp.add(inst(rockGeo(41,3),BOSQ.stone,st))}
  if(mo.length)grp.add(inst(trackGeo(new THREE.SphereGeometry(1,12,8)),MT.moss,mo,{noCast:true}));
  const pg=trackGeo(new THREE.PlaneGeometry(1,1));
  if(ru[0].length)grp.add(inst(pg,M.runeC,ru[0],{noCast:true,noShadow:true}));if(ru[1].length)grp.add(inst(pg,M.runeA,ru[1],{noCast:true,noShadow:true}));
}

/* --- cada fotograma: factor de bosque, haces de luz, polvo y glifos --- */
function bosqSync(dt,cam,px,pz,day){
  const inF=!!(G.L&&G.L.world)&&state!=='title'&&G.reg===BOSQ.ri;BOSQ.uPl.value.set(px,gH(px,pz)+1,pz);
  BOSQ.fk+=((inF?1:0)-BOSQ.fk)*Math.min(1,dt*.9);G.fk=BOSQ.fk;
  const D=R3.dress;if(!D)return;
  const rain=G.rain||0,k=day*(1-rain*.8);
  /* haces de luz: tres láminas por haz, cálidas en el centro y verdosas en el borde */
  for(const s of D.shafts){const dd=Math.hypot(s.x-px,s.z-pz);if(dd>46||day<.2)continue;const dc=Math.hypot(s.x-cam.e[0],s.z-cam.e[2]),fade=clamp((46-dd)/10,0,1)*clamp((dc-3)/7,0,1),br=(.15+.07*Math.sin(tt*.6+s.o))*k*fade*(1+.35*BOSQ.fk);
    for(let j=0;j<3;j++){const sp=poolGet('shaft',()=>new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:R3.tex.beam,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,fog:false})));
      const wd=[3.4,2.1,1.1][j],a=br*[.55,.8,1.1][j],ang=Math.atan2(cam.e[0]-s.x,cam.e[2]-s.z)+(j-1)*.35;
      sp.scale.set(wd,17,1);sp.position.set(s.x+Math.sin(tt*.13+s.o+j)*.15,7.2,s.z);sp.rotation.set(0,ang,.24);
      sp.material.color.setRGB(a*(j===2?6.2:4.2),a*(j===2?5.9:4.8),a*(j===2?3.6:2.4))}}
  /* polvo dorado flotando dentro de la luz */
  bosqMotes(dt,px,pz,k*BOSQ.fk);
  /* glifos de los menhires: se encienden en cadena cuando te acercas */
  if(D.runes)for(const r of D.runes){const dd=Math.hypot(r.x-px,r.z-pz);if(dd>30)continue;const on=clamp((14-dd)/6,0,1),pul=.5+.5*Math.sin(tt*2.2+r.o);
    glow(r.x+r.fx*.1,.9,r.z+r.fz*.1,1.2+on*.8,r.c,(.12+.25*on)*(.6+.4*pul))}
}
function bosqMotes(dt,px,pz,a){
  if(!BOSQ.motes){const n=QL&&QL.lvl==='baja'?140:320,g=new THREE.BufferGeometry(),pp=new Float32Array(n*3),seed=[];for(let i=0;i<n;i++)seed.push([Math.random()*26-13,Math.random()*7,Math.random()*26-13,Math.random()*6]);
    g.setAttribute('position',new THREE.BufferAttribute(pp,3));const m=new THREE.PointsMaterial({map:R3.tex.glow,size:.13,color:new THREE.Color(2.2,1.9,1.1),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
    BOSQ.motes=new THREE.Points(g,m);BOSQ.motes.frustumCulled=false;BOSQ.motes.userData={pp,seed,n};SCENE.add(BOSQ.motes)}
  const P=BOSQ.motes;if(P.parent!==SCENE)SCENE.add(P);P.visible=a>.02;if(!P.visible)return;P.material.opacity=Math.min(1,a)*.85;
  const u=P.userData;for(let i=0;i<u.n;i++){const q=u.seed[i],t=tt*.25+q[3];const x=((q[0]+Math.sin(t)*.6-px)%26+26)%26-13,z=((q[2]+Math.cos(t*.8)*.6-pz)%26+26)%26-13,y=(q[1]+tt*.12+q[3])%7;
    u.pp[i*3]=px+x;u.pp[i*3+1]=gH(px+x,pz+z)+.3+y;u.pp[i*3+2]=pz+z}
  P.geometry.attributes.position.needsUpdate=true;
}
/* --- ambiente: bruma verde, más resplandor --- */
function bosqTOD(E,day){
  const f=BOSQ.fk;if(f<.01||!SCENE.fog||!(G&&G.L&&G.L.world))return;
  SCENE.fog.color.lerp(PC2.set('#8fb27a'),.5*f*day);SCENE.fog.density*=1+.45*f;E.bloom=(E.bloom||0)+.18*f*day;
  E.tH=[E.tH[0]*(1-.02*f),E.tH[1]*(1+.03*f),E.tH[2]*(1-.04*f)];
}
/* --- cámara: más baja y con la mirada algo elevada, bajo las copas --- */
function bosqOff(){BOSQ.fk=0;G.fk=0;if(BOSQ.motes)BOSQ.motes.visible=false}
function bosqCam(z){const f=BOSQ.fk;if(f<.01||!(G&&G.L&&G.L.world))return z;return{d:z.d-1.5*f,h:z.h-2.9*f,f:z.f+.04*f,ty:(z.ty||0)+.55*f}}
/* =====================================================================
   DIRECCIÓN CINEMATOGRÁFICA: luz volumétrica, cielo con nubes, horizonte
   épico, regiones, actuación de personajes, transiciones y sonido
   ===================================================================== */

/* ---------------- luz volumétrica (rayos crepusculares) ---------------- */
const RAY_V=new THREE.Vector3();
function raysFor(dir,cam,k0,col){
  if(!dir||!CAM)return null;RAY_V.set(cam.e[0]+dir[0]*300,cam.e[1]+dir[1]*300,cam.e[2]+dir[2]*300).project(CAM);
  if(RAY_V.z>1||RAY_V.z<-1)return null;const m=Math.max(Math.abs(RAY_V.x),Math.abs(RAY_V.y)),k=k0*(1-sm3(.95,2,m));
  return k>.01?{x:RAY_V.x*.5+.5,y:RAY_V.y*.5+.5,k,c:col}:null;
}
function worldRays(cam){
  const I=todInfo();if(I.night)return raysFor(I.dir,cam,.1*(2*I.nk-1),[.6,.72,1]);
  return raysFor(I.dir,cam,(.16+.14*I.gk)*(1-2*I.nk),I.gk>.3?[1,.72,.42]:[1,.93,.78]);
}
function sceneRays(cam){
  if(!G||!G.L)return null;if(G.L.world)return worldRays(cam);
  return null;
}

/* ---------------- cielo: nubes procedurales con volumen ---------------- */
function mkCloudDome(){
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,toneMapped:false,
    uniforms:{uT:{value:0},uCov:{value:.5},uA:{value:1},uSunC:{value:new THREE.Vector3(2.6,2.5,2.4)},uShC:{value:new THREE.Vector3(1.1,1.2,1.45)},uSun:{value:new THREE.Vector3(.5,.8,.3)},uCam:{value:new THREE.Vector3()}},
    vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`uniform float uT,uCov,uA;uniform vec3 uSunC,uShC,uSun,uCam;varying vec3 vW;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(7.1,3.3);a*=.5;}return s;}
void main(){vec2 q=vW.xz-uCam.xz;float r=length(q);vec2 p=q*.0075+uCam.xz*.002+vec2(uT*.011,uT*.004);
 float d=fbm(p);float dens=smoothstep(uCov,uCov+.26,d);if(dens<.004)discard;
 float d2=fbm(p+normalize(uSun.xz+vec2(.001))*.12);float lit=clamp((d-d2)*3.4+.58,0.,1.);
 float fade=1.-smoothstep(480.,1150.,r);
 vec3 c=mix(uShC,uSunC,lit*lit);c=mix(c,uSunC*1.25,pow(1.-dens,3.)*.6);
 gl_FragColor=vec4(c,dens*fade*uA);}`});
  const g=new THREE.PlaneGeometry(2400,2400);g.rotateX(-PI/2);const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=-4;return o;
}
function mkSkyDome(){
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false,
    uniforms:{uZ:{value:new THREE.Vector3()},uH:{value:new THREE.Vector3()},uSun:{value:new THREE.Vector3(0,1,0)},uSC:{value:new THREE.Vector3()}},
    vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 uZ,uH,uSun,uSC;varying vec3 vD;
void main(){vec3 d=normalize(vD);float t=clamp(d.y,0.,1.);vec3 c=mix(uH,uZ,pow(t,.5));if(d.y<0.)c=mix(uH,uH*.6,clamp(-d.y*4.,0.,1.));
 float s=max(dot(d,normalize(uSun)),0.);c+=uSC*(pow(s,56.)*.9+pow(s,7.)*.2);gl_FragColor=vec4(c,1.);}`});
  const o=new THREE.Mesh(new THREE.SphereGeometry(520,32,16),m);o.frustumCulled=false;o.renderOrder=-10;return o;
}
function cloudSet(o,cam,sunD,sunC,shC,alpha,h){
  const u=o.material.uniforms;o.position.set(cam.e[0],cam.e[1]+(h||85),cam.e[2]);u.uCam.value.set(cam.e[0],0,cam.e[2]);u.uT.value=tt;u.uCov.value=.47+.07*Math.sin(tt*.021);
  u.uSun.value.set(sunD[0],sunD[1],sunD[2]);u.uSunC.value.set(sunC[0],sunC[1],sunC[2]);u.uShC.value.set(shC[0],shC[1],shC[2]);u.uA.value=alpha;
}
function cineSync(dt,cam){
  const world=!!(G.L&&G.L.world);
  if(!world){if(R3.cloud){R3.cloud.visible=false;R3.skyD.visible=false}if(R3.sunSp)R3.sunSp.visible=false;if(R3.hz)hzSync(false);return}
  if(!R3.cloud){R3.cloud=mkCloudDome();SCENE.add(R3.cloud);R3.skyD=mkSkyDome();SCENE.add(R3.skyD);
    R3.sunSp=new THREE.Sprite(new THREE.SpriteMaterial({map:R3.tex.glow,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false,fog:false}));R3.sunSp.scale.setScalar(64);SCENE.add(R3.sunSp)}
  const I=todInfo(),nk=I.nk,gk=I.gk,day=1-nk;
  const sc=mixA(mixA([1.55,1.5,1.45],[2.2,1.3,.75],gk),[.12,.15,.26],nk),sh=mixA(mixA([.5,.58,.74],[.6,.4,.46],gk),[.02,.027,.05],nk);
  R3.cloud.visible=true;cloudSet(R3.cloud,cam,I.dir,sc,sh,.92);
  {const D=R3.skyD,u=D.material.uniforms,fc=SCENE.fog?SCENE.fog.color:PC1.set('#b4cbd8'),z=mixA(mixA([.13,.32,.88],[.16,.2,.6],gk),[.002,.004,.016],nk),s2=I.night?[.1,.13,.22]:mixA([1.1,1,.85],[2.6,1.3,.45],gk);
   D.visible=true;D.position.set(cam.e[0],cam.e[1],cam.e[2]);u.uH.value.set(fc.r*1.2,fc.g*1.2,fc.b*1.2);u.uZ.value.set(z[0],z[1],z[2]);u.uSun.value.set(I.dir[0],I.dir[1],I.dir[2]);u.uSC.value.set(s2[0],s2[1],s2[2])}
  const v=clamp(1-2*nk,0,1);R3.sunSp.visible=v>.02;R3.sunSp.position.set(cam.e[0]+I.dir[0]*380,cam.e[1]+I.dir[1]*380,cam.e[2]+I.dir[2]*380);
  R3.sunSp.material.color.setRGB(9*v,(7.6-2.6*gk)*v,(5.6-3.6*gk)*v);
  hzSync(true,I);
}

/* ---------------- horizonte épico: montañas, ciudadela y cascada ---------------- */
function buildHorizon(grp){
  const w=G.w,h=G.h,R=rng(909),P=[],Cc=[];
  const peak=(px,pz,rad,ht,seed)=>{const g=new THREE.ConeGeometry(rad,ht,11,6,true).toNonIndexed(),p=g.attributes.position,tmp=[];
    for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const yr=(y+ht/2)/ht,a=Math.atan2(z,x),n=fbm2(Math.cos(a)*1.7+seed,Math.sin(a)*1.7+yr*3.2+seed),k=1+(n-.5)*.9*(1-yr*.6);
      x*=k;z*=k;y+=(fbm2(a*2+seed,yr*5)-.5)*ht*.08*(1-yr);tmp.push([x+px,y+ht/2-5,z+pz,yr,n])}
    for(let i=0;i<tmp.length;i+=3){const t=[tmp[i],tmp[i+1],tmp[i+2]],yr=(t[0][3]+t[1][3]+t[2][3])/3,n=(t[0][4]+t[1][4]+t[2][4])/3;let c;
      if(yr>.7+(n-.5)*.34)c=[.62+n*.2,.66+n*.2,.76+n*.2];else if(yr<.22+(n-.5)*.16)c=[.045+n*.03,.085+n*.05,.05];else{const q=.07+n*.12;c=[q*.95,q*.98,q*1.22]}
      for(const v of t){P.push(v[0],v[1],v[2]);Cc.push(c[0],c[1],c[2])}}
    g.dispose()};
  const cx=w/2,cz=h/2;
  for(let i=0;i<30;i++){const a=i/30*PI*2+R()*.12,rx=w/2+72+R()*34,rz=h/2+68+R()*34;peak(cx+Math.cos(a)*rx,cz+Math.sin(a)*rz,26+R()*20,44+R()*52,i*3.7)}
  for(let i=0;i<20;i++){const a=i/20*PI*2+R()*.2,rx=w/2+150+R()*50,rz=h/2+140+R()*50;peak(cx+Math.cos(a)*rx,cz+Math.sin(a)*rz,48+R()*30,100+R()*70,50+i*2.3)}
  const mg=trackGeo(new THREE.BufferGeometry());mg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));mg.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));mg.computeVertexNormals();
  const farFog=m=>{m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>','#ifdef USE_FOG\n float ff=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*.13);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,ff*.8);\n#endif')};m.customProgramCacheKey=()=>'farfog';m.userData.lv=1;return m};
  const mm=farFog(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,flatShading:true}));const mts=new THREE.Mesh(mg,mm);mts.frustumCulled=false;grp.add(mts);
  /* ciudadela lejana con faro dorado */
  {const CS=Math.max(1,Math.min(1.8,w/600)),g=new THREE.Group(),X=w*.56,Z=-66*CS;g.position.set(X,0,Z);g.scale.setScalar(CS);
   const st=farFog(new THREE.MeshStandardMaterial({color:lc('#4f5466'),roughness:.9})),rf=farFog(new THREE.MeshStandardMaterial({color:lc('#16224e'),roughness:.6,metalness:.2})),mdm=farFog(new THREE.MeshStandardMaterial({color:lc('#26282c'),roughness:1,flatShading:true}));
   const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(trackGeo(geo),m);o.position.set(x,y,z);g.add(o);return o};
   const mound=add(rockGeo(77,3),mdm,0,4,0);mound.scale.set(34,14,26);
   add(new THREE.BoxGeometry(46,16,6),st,0,18,12);add(new THREE.BoxGeometry(20,34,18),st,0,28,-2);
   for(const [tx,tz,th,tr] of [[-23,12,34,4.4],[23,12,34,4.4],[-12,-6,46,4],[12,-6,46,4],[0,-4,74,5.4]]){add(new THREE.CylinderGeometry(tr*.92,tr*1.12,th,10),st,tx,10+th/2,tz);add(new THREE.ConeGeometry(tr*1.5,th*.3,10),rf,tx,10+th+th*.15,tz)}
   const wl=[];for(const [tx,tz,th] of [[-23,12,34],[23,12,34],[-12,-6,46],[12,-6,46],[0,-4,74]])for(let k=0;k<4;k++)wl.push([tx,14+th*(.3+k*.18),tz+5.2,1.1,2.2,.5,0,0,0]);
   for(let k=-3;k<=3;k++)wl.push([k*5.5,20,15.2,1.2,2.4,.5,0,0,0]);
   const wm=new THREE.MeshBasicMaterial({color:new THREE.Color(3,2.2,1),toneMapped:false,fog:false});wm.userData.lv=1;g.add(inst(trackGeo(new THREE.BoxGeometry(1,1,1)),wm,wl,{noShadow:true}));
   const bm=new THREE.MeshBasicMaterial({map:R3.tex.beam,color:new THREE.Color(1.6,1.25,.5),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,fog:false});bm.userData.lv=1;
   const beam=new THREE.Mesh(AK.beamGeo,bm);beam.scale.set(7,170,7);beam.position.set(0,190,-4);g.add(beam);
   g.traverse(o=>{if(o.isMesh)o.frustumCulled=false});grp.add(g);R3.hz={beam,cx:X,cz:Z-4*CS,top:108*CS,fall:null,X,Z,CS}}
  /* cascada sobre la laguna mayor */
  const pd=(G.ponds||[]).slice().sort((a,b)=>b.r-a.r)[0];
  if(pd){const fx=pd.x,fz=pd.z-pd.r-1.1,ht=11;
    const sp=new THREE.Mesh(trackGeo(rockGeo(41,3)),MT.rock);sp.scale.set(3.4,ht*.62,2.3);sp.position.set(fx,ht*.48,fz-.9);sp.castShadow=sp.receiveShadow=true;grp.add(sp);
    for(const s of [-1,1]){const r2=new THREE.Mesh(trackGeo(rockGeo(43+s,2)),MT.rock);r2.scale.set(1.5,ht*.3,1.4);r2.position.set(fx+s*2.9,ht*.2,fz-.3);r2.rotation.y=s*.6;r2.castShadow=true;grp.add(r2)}
    const wm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:WINDU.uTime,uC:{value:new THREE.Vector3(1,1,1)}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.z+=sin(uv.y*3.14159)*.5+(1.-uv.y)*.9;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader:`uniform float uT;uniform vec3 uC;varying vec2 vUv;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
void main(){float s=vn(vec2(vUv.x*14.,vUv.y*3.+uT*2.6))*.6+vn(vec2(vUv.x*31.,vUv.y*7.+uT*4.2))*.4;
 float e=smoothstep(0.,.2,vUv.x)*smoothstep(1.,.8,vUv.x);float a=(.66+.34*s)*e*smoothstep(1.,.93,vUv.y);
 vec3 c=mix(vec3(.3,.58,.85),vec3(1.35),smoothstep(.4,.85,s)+pow(1.-vUv.y,3.)*.8);gl_FragColor=vec4(c*uC,min(1.,a*1.1));}`});
    wm.userData.lv=1;const fall=new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.3,ht*.9,1,12)),wm);fall.position.set(fx,ht*.45,fz+.45);grp.add(fall);
    if(R3.hz){R3.hz.fall={x:fx,z:fz+1.2,m:wm};}
    G.fall={x:fx,z:fz};
    for(let dy=-2;dy<=0;dy++)for(let dx=-2;dx<=2;dx++){const gx=Math.floor(fx)+dx,gy=Math.floor(fz-.9)+dy;if(G.grid[gy]&&G.grid[gy][gx]===0&&Math.hypot(gx+.5-fx,gy+.5-(fz-.9))<2.3)G.grid[gy][gx]=3}
    G.free=G.free.filter(f=>!G.grid[f[1]][f[0]]);
  }else G.fall=null;
}
function hzSync(on,I){
  const H=R3.hz;if(!H||!H.beam.parent)return;if(!on)return;
  H.beam.material.opacity=.3+.14*Math.sin(tt*1.3)+.3*I.nk;glow(H.cx,H.top,H.cz,26+4*Math.sin(tt*2),'#ffd070',.5+.4*I.nk);
  if(H.fall){const f=H.fall,d=1-.82*I.nk;f.m.uniforms.uC.value.set(d,d,d*1.05+.1*I.nk);
    for(let i=0;i<5;i++){const s=poolGet('mist',()=>new THREE.Sprite(new THREE.SpriteMaterial({map:R3.tex.smoke,color:0xdfeeff,transparent:true,depthWrite:false})));const a=tt*.5+i*1.26,k=(tt*.35+i*.2)%1;
      s.position.set(f.x+Math.cos(a)*1.1,.35+k*1.5,f.z+.3+Math.sin(a)*.6);s.scale.setScalar(1.7+k*1.7);s.material.opacity=.4*(1-k)*d;s.material.rotation=a}}
}

/* ---------------- regiones del valle ---------------- */
const REG=[
 {n:'Pradera del Comienzo',s:'Donde todo empieza',c:[24*WSC,92*WSC],tH:[1.04,1.02,.94],m:[1,.95,.6]},
 {n:'Bosque de los Susurros',s:'Las dudas se esconden entre los árboles',c:[27*WSC,32*WSC],tH:[.93,1.05,.98],m:[.6,1,.7]},
 {n:'Altos del Esfuerzo',s:'Cada paso cuesta, cada paso cuenta',c:[84*WSC,16*WSC],tH:[.95,1,1.08],m:[.9,.95,1.1]},
 {n:'Llanos de las Ideas',s:'Aquí nacen los proyectos',c:[70*WSC,65*WSC],tH:[1.07,1.02,.9],m:[1.1,.9,.45]},
 {n:'Confín del Mañana',s:'Lo que aún no has vivido',c:[130*WSC,70*WSC],tH:[1.12,.93,.84],m:[1.3,.6,.3]}
];
function regionAt(x,y){let b=0,bd=1e9;REG.forEach((r,i)=>{const d=Math.hypot((x-r.c[0])*.85,y-r.c[1]);if(d<bd){bd=d;b=i}});return b}
function regionTick(dt){
  const p=G.p,r=regionAt(p.x/T,p.y/T);G.regSeen=G.regSeen||{};
  if(G.reg==null){G.reg=r;G.regSeen[r]=1;G.regT=0}
  if(r!==G.reg){G.regT=(G.regT||0)+dt;if(G.regT>1.2){G.reg=r;G.regT=0;const nw=!G.regSeen[r];G.regSeen[r]=1;G.regCard={i:r,t:0,nw};sfx(nw?'reveal':'select');if(nw){G.regRev=r;earn(40);fl(p.x,p.y-24,'+40 oro · región descubierta','#ffe27a')}}}else G.regT=0;
  if(G.regCard){G.regCard.t+=dt;if(G.regCard.t>4.2)G.regCard=null}
  const R=REG[G.reg],k=Math.min(1,dt*.8);G.regTH=G.regTH||R.tH.slice();G.regC=G.regC||R.m.slice();for(let i=0;i<3;i++){G.regTH[i]+=(R.tH[i]-G.regTH[i])*k;G.regC[i]+=(R.m[i]-G.regC[i])*k}
}
function drawRegionCard(){
  const c=G.regCard;if(!c||state!=='play')return;const R=REG[c.i],t=c.t,a=Math.min(1,t*1.6,(4.2-t)*1.2);if(a<=0)return;
  ctx.save();ctx.globalAlpha=a*a*(3-2*a);const y=218,wl=150*Math.min(1,t*1.2);
  const g=ctx.createLinearGradient(240,0,720,0);g.addColorStop(0,'rgba(8,6,24,0)');g.addColorStop(.5,'rgba(8,6,24,.55)');g.addColorStop(1,'rgba(8,6,24,0)');ctx.fillStyle=g;ctx.fillRect(240,y-34,480,72);
  if(c.nw)txt('REGIÓN DESCUBIERTA',480,y-22,10,'#ffd84a','center',false);
  txt(R.n,480,y,30,'#ffffff','center',true,FSER);
  ctx.strokeStyle='rgba(255,216,74,.85)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(480-wl,y+20);ctx.lineTo(480+wl,y+20);ctx.stroke();
  txt(R.s,480,y+32,12,'#dfe6ff','center',false);ctx.restore();
}

/* ---------------- actuación: gestos al hablar, escucha y emociones ---------------- */
/* «voz» de quien habla: abre y cierra al ritmo de su frase (unas 14 letras por segundo: vocal = abierto, consonante = a
   medias, espacio o signo = cerrado). Si la voz sintetizada sigue hablando después, sigue latiendo. Lo usan el visor y el
   engranaje del casco (se iluminan con la voz) y la mandíbula de los enemigos. */
function talkLevel(c){
  const s=c&&c.full||'',k=(c&&c.sT||0)*14|0;
  if(k<s.length){const ch=s[k].toLowerCase();return /[aeiouáéíóúü]/.test(ch)?1:/[a-zñ]/.test(ch)?.45:.05}
  if(typeof voxSpeaking==='function'&&voxSpeaking()){const t=c.sT;return .3+.7*Math.max(0,Math.sin(t*13+Math.sin(t*3.1)*2.2))}
  return 0;
}
function actTick(c,b,dt){
  if(!G||!G.p)return;const sp=b.say?(b.who==='N'?G.p:b.who==='F'?c.fut:b.ent||null):null,L=[G.p,c.fut];if(c.o&&c.o.ents)for(const e of c.o.ents)L.push(e);
  if(c.tkB!==b){c.tkB=b;c.sT=0}c.sT=(c.sT||0)+dt;const tv=sp?talkLevel(c):0;
  for(const e of L){if(!e||!e.an)continue;const a=e.an,tg=e===sp?'talk':(b.v&&e===G.p?'tense':'listen');
    {const v=e===sp?tv:0,w=a.talkV||0;a.talkV=w+(v-w)*Math.min(1,dt*(v>w?22:14))}
    if(a.act!==tg){a.act=tg;a.actT=0}a.actT+=dt;a.actK=Math.min(1,(a.actK||0)+dt*2.6);a.typing=e===sp&&c.n<c.full.length;
    if(a.emo){a.emoT+=dt;if(a.emoT>a.emoD)a.emo=null}}
}
function actEmo(e,kind,d){if(e&&e.an){e.an.emo=kind;e.an.emoT=0;e.an.emoD=d||1.8}}
function actClear(c){const L=[G&&G.p,c&&c.fut];if(c&&c.o&&c.o.ents)for(const e of c.o.ents)L.push(e);for(const e of L)if(e&&e.an){e.an.act=null;e.an.actK=0;e.an.emo=null;e.an.talkV=0}}
function actPose(a,B,F,side,U){
  const w0=a.actK||0,t=a.actT||0,D=(x,y,z)=>F.clone().multiplyScalar(x).addScaledVector(U,y).addScaledVector(side,z);
  let ek=0;if(a.emo){const k=a.emoT/a.emoD;ek=Math.min(1,a.emoT*5)*(1-sm3(.7,1,k))}
  if(ek>.01&&a.emo==='shock'){
    aimBone(B.Spine,B.Spine1,D(-.22,1,0),ek*.8);aimBone(B.RightArm,B.RightForeArm,D(.15,-.55,.75),ek);aimBone(B.RightForeArm,B.RightHand,D(.55,.65,.25),ek);
    aimBone(B.LeftArm,B.LeftForeArm,D(.15,-.55,-.75),ek);aimBone(B.LeftForeArm,B.LeftHand,D(.55,.65,-.25),ek);aimBone(B.Neck,B.Head,D(-.18,1,0),ek)}
  else if(ek>.01&&a.emo==='resolve'){
    const pump=Math.sin(Math.min(1,a.emoT*2.2)*PI)*.25;
    aimBone(B.Spine1,B.Spine2,D(.08,1,0),ek*.7);aimBone(B.RightArm,B.RightForeArm,D(.35,-.25,.6),ek);aimBone(B.RightForeArm,B.RightHand,D(.2,1+pump,-.2),ek);
    aimBone(B.LeftArm,B.LeftForeArm,D(.05,-.9,-.35),ek*.7);aimBone(B.Neck,B.Head,D(.12-pump*.5,1,0),ek)}
  const w=w0*(1-ek);if(w<.01)return;
  if(a.act==='talk'){
    const live=a.typing?1:.3,g=Math.sin(t*3.3)*live,g2=Math.sin(t*2.1+1.3)*live,beat=Math.max(0,Math.sin(t*1.25+.4));
    aimBone(B.RightArm,B.RightForeArm,D(.4+.1*g,-.86,.3),w*.9);aimBone(B.RightForeArm,B.RightHand,D(.8,.2+.34*g*beat+.18*beat,-.12+.24*g2),w);
    const lw=w*(.3+.7*Math.max(0,Math.sin(t*.7+2)));
    aimBone(B.LeftArm,B.LeftForeArm,D(.28,-.9,-.3),lw*.8);aimBone(B.LeftForeArm,B.LeftHand,D(.75,.02+.22*g2,.18-.2*g),lw);
    aimBone(B.Spine1,B.Spine2,D(.07+.05*g,1,.03*g2),w*.6);aimBone(B.Neck,B.Head,D(.08+.1*g*live,1,.06*g2),w)}
  else if(a.act==='tense'){
    const tr=Math.sin(t*23)*.012;
    aimBone(B.Spine,B.Spine1,D(.2,1,0),w*.7);aimBone(B.RightArm,B.RightForeArm,D(.1,-.82,.5+tr),w);aimBone(B.RightForeArm,B.RightHand,D(.62,-.45,.15),w);
    aimBone(B.LeftArm,B.LeftForeArm,D(.1,-.82,-.5-tr),w);aimBone(B.LeftForeArm,B.LeftHand,D(.62,-.45,-.15),w);aimBone(B.Neck,B.Head,D(.16,1,0),w)}
  else{const nod=Math.pow(Math.max(0,Math.sin(t*1.15+1)),10)*.2;aimBone(B.Neck,B.Head,D(.03+nod,1,.03*Math.sin(t*.6)),w)}
}
function actLayer(h,p,a,B,F,side,U,o,busy,dead){
  if(dead)return;
  if((a.act||a.emo)&&!busy&&state==='cine')actPose(a,B,F,side,U);
  movePose(p,a,B,F,side,U,h);
  let ty=0;if(o.look){ty=clamp(angD(a.vf,Math.atan2(o.look[1]-p.y/T,o.look[0]-p.x/T)),-1.15,1.15)}
  a.hy=(a.hy||0)+(ty-(a.hy||0))*.07;
  if(Math.abs(a.hy)>.01&&B.Head){if(B.Spine2){B.Spine2.rotateOnWorldAxis(U,a.hy*.22);B.Spine2.updateMatrixWorld(true)}B.Head.rotateOnWorldAxis(U,a.hy*.78);B.Head.updateMatrixWorld(true)}
}

/* ---------------- siluetas propias para cada personaje del valle ---------------- */
const NPC_LOOK={
 'Bibliotecaria Rosa':{hat:'bun',hatC:'#3a2418',cape:'#7a3a5a',ctrim:'#f0d080',sc:.94},
 'Guardabosques Leo':{hat:'ala',hatC:'#4a3a20',cape:'#2a4a2a',ctrim:'#e0d080',sc:1.07},
 'Vecina Carmen':{hat:'flor',sc:.92},
 'Mateo, su hijo':{hat:'gorro',hatC:'#d04a3a',sc:.72},
 'Minera Inés':{hat:'miner',hatC:'#e0b020',sc:.98},
 'Ada, mentora':{hat:'boina',hatC:'#6a2a8a',cape:'#3a2a6a',ctrim:'#7dffea',sc:1.02},
 'Abuelo Tomás':{hat:'copa',hatC:'#2a2a30',sc:.9},
 'Doctora Vega':{hat:'bun',hatC:'#c8c8d0',cape:'#eef0f4',ctrim:'#58c8d8',sc:1},
 'Tu equipo':{hat:'gorro',hatC:'#2a6ad0',sc:1},
 'Nuevo cliente':{hat:'copa',hatC:'#5a3a20',sc:1.08},
 'Poeta del valle':{hat:'capucha',hatC:'#4a3a6a',cape:'#4a3a6a',ctrim:'#c8b0ff',sc:1}
};
function mkHatX(kind,s,g){
  const M=(c,r)=>new THREE.MeshStandardMaterial({color:lc(c),roughness:r==null?.8:r}),hc=s.hatC||'#5a4a2a',ac=s.acc||'#e0d080';
  const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);o.castShadow=true;g.add(o);return o};
  if(kind==='ala'){add(new THREE.CylinderGeometry(.215,.225,.014,24),M(hc),0,.01,0);add(new THREE.CylinderGeometry(.115,.14,.12,18),M(hc),0,.07,0);add(new THREE.CylinderGeometry(.143,.143,.03,18),M(ac),0,.03,0);
    const f=add(new THREE.ConeGeometry(.018,.24,6),M('#d84a3a',.6),.13,.14,.02);f.rotation.z=-.5}
  else if(kind==='copa'){add(new THREE.CylinderGeometry(.2,.2,.014,24),M(hc,.5),0,.01,0);add(new THREE.CylinderGeometry(.118,.125,.21,18),M(hc,.5),0,.115,0);add(new THREE.CylinderGeometry(.128,.128,.035,18),M(ac),0,.035,0)}
  else if(kind==='miner'){const d=add(new THREE.SphereGeometry(.155,18,10,0,PI*2,0,PI/2),M(hc,.45),0,-.03,0);d.scale.set(1,.9,1.08);add(new THREE.CylinderGeometry(.17,.17,.014,20),M(hc,.45),0,-.03,-.02);
    const l=add(new THREE.CylinderGeometry(.035,.035,.03,12),new THREE.MeshBasicMaterial({color:new THREE.Color(3,2.6,1.4),toneMapped:false}),0,.03,-.16);l.rotation.x=PI/2}
  else if(kind==='bun'){add(new THREE.SphereGeometry(.142,16,10,0,PI*2,0,PI*.62),M(hc,.7),0,-.07,.012).scale.set(1,1,1.05);add(new THREE.SphereGeometry(.07,12,10),M(hc,.7),0,.06,.1);add(new THREE.TorusGeometry(.045,.008,6,16),M(ac,.4),0,.03,.085).rotation.x=.9}
  else if(kind==='boina'){const b=add(new THREE.SphereGeometry(.17,18,10),M(hc,.85),.02,.0,0);b.scale.set(1,.34,1);b.rotation.z=-.22;add(new THREE.CylinderGeometry(.008,.008,.035,6),M(hc),.02,.065,0)}
  else if(kind==='gorro'){add(new THREE.SphereGeometry(.15,18,10,0,PI*2,0,PI/2),M(hc,.95),0,-.045,0).scale.set(1,1.15,1.03);add(new THREE.CylinderGeometry(.152,.152,.04,18),M(ac,.95),0,-.03,0);add(new THREE.SphereGeometry(.04,10,8),M('#ffffff',1),0,.14,0)}
  else if(kind==='capucha'){const m=M(hc,.9);m.side=THREE.DoubleSide;const o=add(new THREE.SphereGeometry(.185,18,14,PI*1.5+.75,PI*2-1.5),m,0,-.1,.015);o.scale.set(1,1.12,1.12)}
  else if(kind==='flor'){add(new THREE.TorusGeometry(.135,.014,6,24),M('#3a7a3a'),0,-.01,0).rotation.x=PI/2;const cs=['#ff8ab0','#ffe27a','#ffffff','#b8a0ff','#ff9a5a','#ff8ab0','#ffe27a'];
    cs.forEach((c,i)=>{const a=i/cs.length*PI*2;add(new THREE.IcosahedronGeometry(.026,0),M(c,.5),Math.cos(a)*.135,.005,Math.sin(a)*.135)})}
  if(kind==='ala'||kind==='copa'||kind==='boina'||kind==='flor')for(const o of g.children)o.position.y-=.06;
  return g;
}

/* ---------------- transiciones y enfoque progresivo ---------------- */
const FADE={a:0,v:0,fn:null,t:0};
function fadeIn(d){FADE.a=1;FADE.v=-1/(d||.8);FADE.fn=null}
function fadeTo(fn){if(FADE.fn||state!=='play')return;FADE.v=1/.34;FADE.fn=fn;state='fade'}
function fadeDraw(){
  const now=performance.now()/1000,dt=Math.min(.2,now-(FADE.t||now));FADE.t=now;
  if(FADE.v){FADE.a=clamp(FADE.a+FADE.v*dt,0,1);
    if(FADE.v>0&&FADE.a>=1){const f=FADE.fn;FADE.fn=null;FADE.v=-1/.8;if(state==='fade')state='play';if(f)f()}
    else if(FADE.v<0&&FADE.a<=0)FADE.v=0}
  if(FADE.a>.003){ctx.setTransform(GCS,0,0,GCS,0,0);ctx.fillStyle='rgba(0,0,0,'+FADE.a.toFixed(3)+')';ctx.fillRect(0,0,960,540)}
}
function dofSmooth(d,dt){
  const k=1-Math.exp(-dt*3.6),ta=d?d.ap:0;R3.fa=(R3.fa||0)+(ta-(R3.fa||0))*(1-Math.exp(-dt*(d?3:7)));
  if(d){R3.fz=R3.fz==null||R3.fa<.00006?d.focus:R3.fz+(d.focus-R3.fz)*k;R3.fm=d.max}
  if(R3.fa<.00005||R3.fz==null)return null;return{focus:R3.fz,ap:R3.fa,max:R3.fm};
}

/* ---------------- música orquestal y ambiente sonoro ---------------- */
const INS={
 str:{osc:[['sawtooth',-7,1,.5],['sawtooth',7,1,.5],['sawtooth',0,.5,.22]],lp:1250,a:.32,r:.8,s:.9},
 flute:{osc:[['sine',0,1,.9],['triangle',0,2,.1]],lp:3200,a:.05,r:.2,vib:9,s:.85},
 harp:{osc:[['triangle',0,1,.8],['sine',0,2,.22]],lp:3000,a:.004,r:.7,s:.2},
 horn:{osc:[['sawtooth',0,1,.6],['square',0,1,.16]],lp:950,a:.06,r:.28,s:.8},
 cello:{osc:[['sawtooth',0,1,.55],['triangle',0,1,.5]],lp:520,a:.07,r:.5,s:.85}
};
function oTone(f,t,d,o,v){
  const c=A.ctx,g=c.createGain(),fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=o.lp;fl.Q.value=.5;
  const a=o.a,r=o.r,end=t+d+r;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v*o.s,t+Math.max(a+.01,d));g.gain.exponentialRampToValueAtTime(.0001,end);
  for(const q of o.osc){const os=c.createOscillator(),og=c.createGain();os.type=q[0];os.frequency.value=f*q[2];os.detune.value=q[1];og.gain.value=q[3];
    if(o.vib&&d>.25){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=5.2;lg.gain.value=o.vib;l.connect(lg);lg.connect(os.detune);l.start(t+.12);l.stop(end+.05)}
    os.connect(og);og.connect(fl);os.start(t);os.stop(end+.05)}
  fl.connect(g);g.connect(A.mus);
}
function playStepO(tr,s,t,sp){
  const L=tr.scale.length,bar=s>>3,pos=s&7,sh=tr.shift[bar],epic=tr.lead==='sawtooth',calm=!tr.hat;
  const note=i=>tr.root+12*Math.floor(i/L)+tr.scale[((i%L)+L)%L];
  const m=tr.motif[bar===3?7-pos:pos];
  if(m!=null)oTone(mtof(note(m+sh)+12),t,sp*(calm?1.5:.9),epic?INS.horn:INS.flute,tr.lv*(epic?1.7:1.3));
  if(pos===0){for(const dg of [0,2,4])oTone(mtof(note(sh+dg)),t,sp*7.4,INS.str,.032);oTone(mtof(note(sh)-12),t,sp*7.2,INS.cello,.1);
    tone(82,t,.5,'sine',epic?.32:.16,A.mus,44);nz(t,.2,epic?.14:.05,A.mus,220,90)}
  if(calm?(pos%2===1):(pos!==0)){const ar=[0,2,4,7,4,2,7,4][(pos+bar*3)%8];oTone(mtof(note(sh+ar)+(calm?12:0)),t,sp*.8,INS.harp,calm?.07:.04)}
  if(epic&&(pos===3||pos===4||pos===6)){tone(72,t,.28,'sine',.24,A.mus,40);nz(t,.1,.1,A.mus,300,120)}
  if(!calm&&!epic&&pos===4){tone(96,t,.3,'sine',.14,A.mus,52)}
  if(calm)avCombatLayer(tr,pos,bar,t,sp,note,sh);else chapCombatLayer(tr,pos,bar,t,sp,note,sh,false);
}
function worldTrack(){return isNight()?TRK.night:TRK.world}
function audioFx(){
  const c=A.ctx;if(!c||A.rev)return;
  const len=(c.sampleRate*2.8)|0,ib=c.createBuffer(2,len,c.sampleRate);for(let ch=0;ch<2;ch++){const d=ib.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.8)}
  A.rev=c.createConvolver();A.rev.buffer=ib;A.revG=c.createGain();A.revG.gain.value=.55;A.rev.connect(A.revG);A.revG.connect(A.m);
  A.musS=c.createGain();A.musS.gain.value=.5;A.mus.connect(A.musS);A.musS.connect(A.rev);
  A.sfxS=c.createGain();A.sfxS.gain.value=.1;A.sfx.connect(A.sfxS);A.sfxS.connect(A.rev);
  A.amb=c.createGain();A.amb.gain.value=0;A.amb.connect(A.m);A.ambS=c.createGain();A.ambS.gain.value=.25;A.amb.connect(A.ambS);A.ambS.connect(A.rev);
  const nl=c.sampleRate*4,nb=c.createBuffer(1,nl,c.sampleRate),nd=nb.getChannelData(0);let b0=0;for(let i=0;i<nl;i++){const wn=Math.random()*2-1;b0=.985*b0+.015*wn;nd[i]=wn*.35+b0*6}
  const mkN=(type,f,q)=>{const s=c.createBufferSource();s.buffer=nb;s.loop=true;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);s.start(0,Math.random()*3);return{fl,g}};
  A.wind=mkN('lowpass',420,.3);A.wind.g.connect(A.amb);
  A.water=mkN('bandpass',1700,.5);A.pan=c.createStereoPanner?c.createStereoPanner():null;if(A.pan){A.water.g.connect(A.pan);A.pan.connect(A.amb)}else A.water.g.connect(A.amb);
  A.birdT=A.crkT=A.owlT=0;
}
function ambTick(){
  const c=A.ctx;audioFx();if(!A.amb)return;const t=c.currentTime,inG=!!G&&!!G.L&&!!G.p&&state!=='title'&&state!=='victory';
  const world=inG&&!!G.L.world,out=inG&&(world||(typeof ENV!=='undefined'&&ENV&&ENV.out==='nature')),night=world&&isNight(),vol=SV.opt.sfx;
  A.amb.gain.setTargetAtTime((inG?1:.6)*vol,t,.5);
  A.sfxS.gain.setTargetAtTime(inG&&!out?.32:.1,t,.5);
  const wv=(out||!inG)?.05+.022*Math.sin(tt*.23)+.016*Math.sin(tt*.71+1):.012;A.wind.g.gain.setTargetAtTime(wv*(night?.75:1),t,.6);A.wind.fl.frequency.setTargetAtTime(400+170*Math.sin(tt*.17),t,.8);
  let wg=0,pan=0;
  if(out){let bd=1e9,bx=0,bz=0;const px=G.p.x/T,pz=G.p.y/T;for(const q of G.ponds||[]){const d=Math.hypot(q.x-px,q.z-pz)-q.r;if(d<bd){bd=d;bx=q.x;bz=q.z}}
    if(G.fall&&world){const d=Math.hypot(G.fall.x-px,G.fall.z-pz)*.55;if(d<bd){bd=d;bx=G.fall.x;bz=G.fall.z}}
    if(bd<13){const k=clamp(1-bd/13,0,1);wg=.11*k*k;const cm=G.lastCam;if(cm){let fx=cm.c[0]-cm.e[0],fz=cm.c[2]-cm.e[2];const l=Math.hypot(fx,fz)||1;fx/=l;fz/=l;const dx=bx-px,dz=bz-pz,dl=Math.hypot(dx,dz)||1;pan=clamp((dx*-fz+dz*fx)/dl,-.85,.85)}}}
  A.water.g.gain.setTargetAtTime(wg,t,.4);if(A.pan)A.pan.pan.setTargetAtTime(pan,t,.3);
  if(!A.on||c.state!=='running')return;
  if(out&&!night&&t>A.birdT){A.birdT=t+1.2+Math.random()*5;const f0=2300+Math.random()*1900,n=2+((Math.random()*4)|0),v=.022+Math.random()*.02;for(let i=0;i<n;i++)tone(f0*(1+(Math.random()-.5)*.25),t+i*(.07+Math.random()*.05),.06,'sine',v,A.amb,f0*(1.15+Math.random()*.3))}
  if(night&&t>A.crkT){A.crkT=t+.55+Math.random()*1.3;const f=4100+Math.random()*500;for(let i=0;i<5;i++)tone(f,t+i*.045,.022,'sine',.012,A.amb)}
  if(night&&t>A.owlT){A.owlT=t+9+Math.random()*14;tone(392,t,.34,'sine',.03,A.amb,350);tone(392,t+.5,.6,'sine',.035,A.amb,330)}
}

/* el yo del futuro nunca aparece dentro de un muro u obstáculo */
function futSpot(F,hx,hz){
  const bad=(x,z)=>{for(const [ox,oz] of [[0,0],[.45,0],[-.45,0],[0,.45],[0,-.45]])if(solid(Math.floor(x+ox),Math.floor(z+oz)))return true;
    for(let k=1;k<5;k++){const t=k/5;if(solid(Math.floor(hx+(x-hx)*t),Math.floor(hz+(z-hz)*t)))return true}return false};
  if(!G||!G.grid||!bad(F[0],F[1]))return F;
  const r=Math.hypot(F[0]-hx,F[1]-hz)||1.8,a0=Math.atan2(F[1]-hz,F[0]-hx);
  for(const rr of [r,r*.8,r*1.2])for(let k=1;k<=12;k++){const a=a0+(k%2?1:-1)*Math.ceil(k/2)*.52,x=hx+Math.cos(a)*rr,z=hz+Math.sin(a)*rr;if(!bad(x,z))return[x,z]}
  return F;
}
/* =====================================================================
   COMBATE ÉPICO: arsenal seleccionable, ataque pesado, aturdimiento y
   remates, hacha arrojadiza con retorno, ataques señalizados y
   escenarios de bordes orgánicos
   ===================================================================== */
const WPN={
 espada:{n:'Espada del Ingeniero',d:'Equilibrada: combos rápidos y fiables.',reach:1,arc:1.3,dmg:1,spd:1,stn:1,c:'#bff0ff'},
 hacha:{n:'Hacha de Escarcha',d:'T: lánzala y vuelve a pulsar T para que regrese. Congela.',reach:.95,arc:1.45,dmg:1.3,spd:.84,stn:1.3,c:'#7fd8ff',thr:true},
 lanza:{n:'Lanza del Alba',d:'Mucho alcance y estocadas veloces. Pesado: embestida.',reach:1.55,arc:.75,dmg:.9,spd:1.18,stn:.9,c:'#ffe27a'},
 martillo:{n:'Martillo Rúnico',d:'Lento y devastador. Su tercer golpe sacude el suelo.',reach:1.08,arc:1.75,dmg:1.8,spd:.66,stn:1.9,c:'#ff9a5a'}
};
const WPK=['espada','hacha','lanza','martillo'];
function W(){return WPN[(SV&&SV.wpn)||'espada']||WPN.espada}
function wpnKey(){return WPN[SV.wpn]?SV.wpn:'espada'}
function wpnSet(k){if(!WPN[k]||SV.wpn===k)return;const p=G&&G.p;if(p&&p.axe)axeCatch(true);SV.wpn=k;saveSV();sfx('select');if(p){fl(p.x,p.y-24,WPN[k].n,WPN[k].c);ring(p.x,p.y,26,WPN[k].c)}}

/* ---------------- modelos de las armas (mango en +Y, empuñadura en el origen) ---------------- */
function mkWpnModel(k){
  const g=new THREE.Group(),steel=new THREE.MeshPhysicalMaterial({color:0xd8dee8,metalness:1,roughness:.2,clearcoat:1,clearcoatRoughness:.1}),
    wood=new THREE.MeshStandardMaterial({color:0x4a2c18,roughness:.75,map:R3.tex.wood_d||null}),gold=MT.gold,
    rune=c=>new THREE.MeshBasicMaterial({color:lc(c).multiplyScalar(2.4),toneMapped:false}),add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);o.castShadow=true;g.add(o);return o};
  if(k==='hacha'){add(new THREE.CylinderGeometry(.022,.027,.78,10),wood,0,.25,0);add(new THREE.CylinderGeometry(.03,.03,.06,10),gold,0,-.13,0);add(new THREE.CylinderGeometry(.029,.029,.04,10),gold,0,.55,0);
    const s=new THREE.Shape();s.moveTo(0,-.07);s.quadraticCurveTo(.12,-.16,.25,-.2);s.quadraticCurveTo(.3,0,.25,.2);s.quadraticCurveTo(.12,.15,0,.08);s.lineTo(0,-.07);
    const bg=new THREE.ExtrudeGeometry(s,{depth:.026,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2,curveSegments:10});bg.translate(0,0,-.013);
    const b=add(bg,steel,.02,.55,0);const bk=add(new THREE.BoxGeometry(.09,.1,.05),steel,-.04,.55,0);bk.rotation.z=.2;
    const r1=add(new THREE.BoxGeometry(.12,.012,.03),rune('#7fd8ff'),.11,.55,0);r1.rotation.z=.15;const r2=add(new THREE.BoxGeometry(.006,.16,.03),rune('#7fd8ff'),.19,.55,0)}
  else if(k==='lanza'){add(new THREE.CylinderGeometry(.018,.022,1.45,10),wood,0,.35,0);add(new THREE.CylinderGeometry(.028,.028,.05,10),gold,0,1.06,0);add(new THREE.CylinderGeometry(.026,.02,.06,10),gold,0,-.37,0);
    const tip=add(new THREE.OctahedronGeometry(.07,0),steel,0,1.2,0);tip.scale.set(.75,2.6,.32);add(new THREE.BoxGeometry(.012,.22,.034),rune('#ffe27a'),0,1.2,0);
    for(const s of [-1,1]){const f=add(new THREE.ConeGeometry(.024,.12,6),gold,s*.05,1.07,0);f.rotation.z=-s*.9}}
  else if(k==='martillo'){add(new THREE.CylinderGeometry(.026,.03,.68,10),wood,0,.2,0);add(new THREE.CylinderGeometry(.034,.034,.05,10),gold,0,-.13,0);
    const hd=add(new RoundedBoxGeometry2(.36,.2,.2),steel,0,.6,0);add(new THREE.BoxGeometry(.37,.028,.21),gold,0,.67,0);add(new THREE.BoxGeometry(.37,.028,.21),gold,0,.53,0);
    for(const s of [-1,1]){add(new THREE.BoxGeometry(.006,.1,.12),rune('#ff9a5a'),s*.184,.6,0)}add(new THREE.BoxGeometry(.2,.012,.205),rune('#ff9a5a'),0,.6,0)}
  return g;
}
function RoundedBoxGeometry2(x,y,z){return THREE.RoundedBoxGeometry?new THREE.RoundedBoxGeometry(x,y,z,2,.025):new THREE.BoxGeometry(x,y,z)}
function wpnShow(h,k,thrown){
  if(!h.sword)return;h.wpnM=h.wpnM||{};
  if(k!=='espada'&&!h.wpnM[k]){const m=mkWpnModel(k);h.sword.add(m);h.wpnM[k]=m}
  if(h.swordModel)h.swordModel.visible=k==='espada';for(const q in h.wpnM)h.wpnM[q].visible=q===k&&!thrown;
}

/* ---------------- ataque pesado (I) y remates ---------------- */
function heavyStart(){
  const p=G.p;if(p.hv||p.sw>0||p.rl>0||p.jmp>0||p.spin>0)return;
  p.hv={t:0,w:.4/W().spd*.9+.08};p.chg=0;if(p.an)p.an.pose='raise';sfx('charge');
}
function heavyTick(dt){
  const p=G.p,h=p.hv;h.t+=dt;p.moving=false;
  if(Math.random()<dt*40)part(p.x+rnd(-8,8),p.y+rnd(-8,8),W().c,30);
  if(h.t<h.w)return;
  if(p.an)p.an.pose=null;p.hv=null;
  const k=wpnKey(),thrown=!!p.axe,w=W(),dir=p.lock&&!p.lock.dead?Math.atan2(p.lock.y-p.y,p.lock.x-p.x):p.face;p.face=dir;if(p.an)p.an.vf=dir;
  p.combo=3;p.sw=.26;p.swHit=true;p.swDir=dir;p.comboT=0;
  if(k==='lanza'&&!thrown){p.kx+=Math.cos(dir)*320;p.ky+=Math.sin(dir)*320;sfx('dash')}
  const reach=(thrown?20:30*w.reach)*(k==='martillo'?1.15:1),F=1+.25*upLv('filo'),dmg=(thrown?1.6:3.2*w.dmg)*F,arc=k==='martillo'?PI:1.7;
  let ex=null;
  for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;const d=hyp(e.x-p.x,e.y-p.y),a=Math.atan2(e.y-p.y,e.x-p.x);
    if(d<reach+e.r+(k==='martillo'?12:0)&&(Math.abs(angD(a,dir))<arc||d<e.r+8)){
      if(e.stunned&&e.type!=='boss'&&e.type!=='imp'){ex=e;break}
      hurtEnemy(e,dmg,a,300,true,2.6)}}
  if(ex)execute(ex);
  const fx=p.x+Math.cos(dir)*18,fy=p.y+Math.sin(dir)*18;shockAt(fx,fy,k==='martillo'?1.4:.9);ring(fx,fy,k==='martillo'?60:34,w.c);ring(fx,fy,18,'#ffffff');
  for(let i=0;i<14;i++)part(fx,fy,i%2?'#cdbd9a':w.c,120);G.shk=Math.max(G.shk,k==='martillo'?10:7);G.hitstop=Math.max(G.hitstop,.09);G.punch=Math.min(.35,(G.punch||0)+.22);sfx('land');
  if(k==='martillo')for(const e of G.enemies){if(e.dead)continue;const d=hyp(e.x-fx,e.y-fy);if(d<60&&d>reach){hurtEnemy(e,1.5*F,Math.atan2(e.y-fy,e.x-fx),200,true,1.5)}}
}
function execute(e){
  const p=G.p,a=Math.atan2(e.y-p.y,e.x-p.x);e.stunned=false;e.stunT=0;
  hurtEnemy(e,e.hp+99,a,420,true);G.slow2=.7;G.hitstop=.22;G.shk=12;G.punch=.35;G.endX=e.x;G.endY=e.y;
  banner('¡REMATE!','#ffb347',1.2);p.hp=Math.min(G.maxhp,p.hp+2);p.inv=Math.max(p.inv,.8);furyAdd(25);stat('remates');
  for(let i=0;i<30;i++)part(e.x,e.y,i%3?'#ffb347':'#ffffff',180);ring(e.x,e.y,70,'#ffb347');shockAt(e.x,e.y,1.6);sfxAt('nova',e.x,e.y);sfxAt('kill',e.x,e.y);
  finStart(e);
}
function stunAdd(e,v){
  if(e.dead||e.type==='boss'||e.stunned)return;e.stunBy=CO.hitBy||CO.tk;e.stnM=e.stnM||(e.max*1.6+3)*(e.type==='imp'?3:1);e.stn=(e.stn||0)+v;
  if(e.stn>=e.stnM){e.stn=0;e.stunned=true;e.stunT=e.type==='imp'?1.6:2.6;if(e.type==='imp'){e.st='stun';e.t2=1.6;e.shield=false}
    fl(e.x,e.y-e.r-12,'¡ATURDIDO!  I: remate','#ffe27a');ring(e.x,e.y,30,'#ffe27a');sfx('parry')}
}

/* ---------------- hacha arrojadiza ---------------- */
function axeThrow(){
  const p=G.p;if(p.axe||p.sw>0||p.rl>0||p.hv)return;
  const a=p.lock&&!p.lock.dead?Math.atan2(p.lock.y-p.y,p.lock.x-p.x):p.face;p.face=a;if(p.an)p.an.vf=a;
  p.axe={st:'fly',x:p.x+Math.cos(a)*8,y:p.y+Math.sin(a)*8,vx:Math.cos(a)*330,vy:Math.sin(a)*330,t:0,hit:new Set(),stick:null,h:1};
  p.combo=1;p.sw=.2;p.swHit=true;p.swDir=a;sfx('spin');
}
function axeRecall(){const p=G.p;if(!p.axe||p.axe.st==='back')return;p.axe.st='back';p.axe.stick=null;p.axe.hit=new Set();p.axe.t=0;sfx('slow')}
function axeCatch(silent){const p=G.p;p.axe=null;if(silent)return;sfx('block');G.punch=Math.min(.35,(G.punch||0)+.18);G.shk=Math.max(G.shk,4);ring(p.x,p.y,22,'#7fd8ff');furyAdd(4);for(let i=0;i<10;i++)part(p.x,p.y,'#bff0ff',80)}
function axeTick(dt){
  const p=G.p,x=p.axe;if(!x)return;x.t+=dt;const F=1+.25*upLv('filo');
  const hitE=(dmg,frz)=>{for(const e of G.enemies){if(e.dead||x.hit.has(e)||e.spawnT>0)continue;if(hyp(e.x-x.x,e.y-x.y)<e.r+7){x.hit.add(e);const a=Math.atan2(e.y-x.y,e.x-x.x);hurtEnemy(e,dmg*F,a,120,true,1.6);
      if(frz&&!e.dead&&e.type!=='boss'){e.stunT=Math.max(e.stunT||0,1.4);e.frz=1.4;for(let i=0;i<8;i++)part(e.x,e.y,'#bff0ff',70)}return e}}return null};
  if(x.st==='fly'){const nx=x.x+x.vx*dt,ny=x.y+x.vy*dt;
    if(solid(Math.floor(nx/T),Math.floor(ny/T))||x.t>.8){x.st='stuck';x.vx=x.vy=0;sfx('bump');for(let i=0;i<6;i++)part(x.x,x.y,'#cdbd9a',50);return}
    x.x=nx;x.y=ny;const e=hitE(2.4,true);if(e){x.st='stuck';x.stick=e;sfxAt('hit',e.x,e.y)}}
  else if(x.st==='stuck'){if(x.stick){if(x.stick.dead)x.stick=null;else{x.x=x.stick.x;x.y=x.stick.y}}}
  else{const dx=p.x-x.x,dy=p.y-x.y,d=hyp(dx,dy)||1,sp=Math.min(520,180+x.t*900);x.x+=dx/d*sp*dt;x.y+=dy/d*sp*dt;hitE(1.8,false);if(d<12)axeCatch()}
}

/* ---------------- enemios: turnos de ataque y señales ---------------- */
function attackers(){let n=0;for(const e of G.enemies)if(!e.dead&&((e.type==='ev'&&(e.st==='t'||e.st==='d'))||(e.type==='ta'&&(e.st==='w'||e.st==='c'))))n++;return n}
function maxAtk(){return IMPOSIBLE?3:2}
function teleStart(e){e.unbl=!!e.elite&&Math.random()<.6;sfx(e.unbl?'roar':'blip')}

/* ---------------- bordes orgánicos del escenario ---------------- */
function organicEdges(grid,w,h,keep,onlyBorder){
  const S=Math.random()*50;
  if(onlyBorder){for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(grid[y][x]===1)grid[y][x]=5;return}
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    if(grid[y][x])continue;if(keep.some(([kx,ky,r])=>Math.hypot(x-kx,y-ky)<r))continue;
    const u=Math.abs(x-(w-1)/2)/((w-1)/2),v=Math.abs(y-(h-1)/2)/((h-1)/2),r=Math.pow(Math.pow(u,5)+Math.pow(v,5),.2),ed=(1-r)*Math.min(w,h)/2;
    const n=fbm2(x*.21+S,y*.21+S*.7),cor=Math.min(u,v);
    if(ed<.2+n*2.6+(cor>.6?(cor-.6)*7:0))grid[y][x]=5;
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(grid[y][x]===1)grid[y][x]=5;
}

/* ---------------- HUD y 3D ---------------- */
function combatHUD(){
  const p=G.p,k=wpnKey(),w=WPN[k],x=16+5*66,y=486;
  for(const e of G.enemies){if(e.dead||!e.stn||e.type==='boss'||e.stunned)continue;const sp=proj(e.x/T,1.25,e.y/T);if(!sp)continue;const f=clamp(e.stn/(e.stnM||1),0,1);ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(sp[0]-14,sp[1]-3,28,4);ctx.fillStyle='#ffe27a';ctx.fillRect(sp[0]-14,sp[1]-3,28*f,4)}
  if(p.hv){const k2=clamp(p.hv.t/p.hv.w,0,1);bar(430,300,100,6,k2,'#fff2a0',W().c)}
}
function combatSync(dt){
  const p=G.p;
  for(const e of G.enemies){if(e.dead)continue;
    if(e.stunned){if(!(e.stunT>0))e.stunned=false;else{const q=tt*5;for(let i=0;i<3;i++)glow(e.x/T+Math.cos(q+i*2.1)*.32,1.35,e.y/T+Math.sin(q+i*2.1)*.32,.3,'#ffe27a',.7);ringFx(e.x/T,.05,e.y/T,.7,'#ffe27a',.6)}}
    const tl=(e.type==='ev'&&e.st==='t')||(e.type==='ta'&&e.st==='w');
    if(tl){const c=e.unbl?'#ff2a3a':'#ffd84a',pu=.6+.4*Math.sin(tt*30);glow(e.x/T,1.45,e.y/T,.9*pu,c,.9);ringFx(e.x/T,.06,e.y/T,.75+.2*pu,c,.8)}
    if(e.frz>0){e.frz-=dt;glow(e.x/T,.6,e.y/T,1.2,'#9fe0ff',.35)}}
  const x=p.axe;
  if(x){const m=R3.axeFly||(R3.axeFly=(()=>{const g=mkWpnModel('hacha');SCENE.add(g);return g})());m.visible=true;
    m.position.set(x.x/T,x.st==='stuck'?(x.stick?1:.35):.9,x.y/T);if(x.st!=='stuck'){m.rotation.set(PI/2,0,tt*22)}else m.rotation.set(PI/2+.5,0,.6);
    if(x.st!=='stuck')glow(x.x/T,.9,x.y/T,.8,'#7fd8ff',.45);if(x.st==='back')ringFx(x.x/T,.9,x.y/T,.35,'#bff0ff',.6)}
  else if(R3.axeFly)R3.axeFly.visible=false;
}
function drawArsenal(){
  dim();panel(180,60,600,420);txt('ARSENAL',480,92,26,'#ffd84a','center',true,FSER);txt('Elige tu arma · también puedes cambiarla en combate con 1, 2, 3 y 4',480,118,11,'#cfd8ff','center',false);
  WPK.forEach((k,i)=>{const w=WPN[k],y=136+i*68,on=wpnKey()===k;
    uiBtn('',214,y,532,60,()=>wpnSet(k),{draw:(bx,by,bw,bh,sel)=>{txt((i+1)+'',bx+22,by+30,22,w.c,'center');txt(w.n+(on?'   ✓ EQUIPADA':''),bx+46,by+20,16,on?'#ffe27a':'#fff');txt(w.d,bx+46,by+40,11,sel?'#fff':'#a9b4e8')}})});
  uiBtn('VOLVER  [ESC]',380,420,200,36,uiBack,{sz:12});
}
/* =====================================================================
   MANDO DE XBOX + COOPERATIVO LOCAL (pantalla compartida)
   - Sin cooperativo: el mando controla al jugador 1 (igual que el teclado).
   - Con cooperativo: teclado = Jugador 1, mando (de cualquier tipo) = Jugador 2.
   La cámara encuadra a los dos y se aleja si se separan.
   ===================================================================== */
const PAD={on:false,v:{},prevV:{},raw:{},prevR:{},ax:[0,0,0,0],n:0};
const PAD1={v:{},prevV:{},raw:{},prevR:{},ax:[0,0,0,0]};
const BTN_N=['A','B','X','Y','LB','RB','LT','RT','View','Menú','L3','R3','↑ Cruceta','↓ Cruceta','← Cruceta','→ Cruceta'];
const RAWK={A:0,B:1,X:2,Y:3,LB:4,RB:5,LT:6,RT:7,VIEW:8,MENU:9,L3:10,R3:11,UP:12,DOWN:13,LEFT:14,RIGHT:15};
const ACTS=[['attack','Ataque ligero',5,'KeyJ'],['heavy','Ataque pesado / remate',7,'KeyI'],['shield','Escudo',4,'KeyK'],['roll','Rodar en bola',1,'ShiftLeft'],
 ['jump','Salto de ataque',2,'KeyF'],['throw','Lanzar / recuperar hacha',3,'KeyT'],['lock','Fijar objetivo',6,'KeyZ'],['interact','Hablar / entrar / avanzar',0,'Enter'],
 ['ultimate','Golpe Maestro',11,'KeyG'],['recharge','Recargar energía',10,'KeyH'],['power1','Inteligencia',12,'KeyQ'],['power2','Creatividad',14,'KeyE'],
 ['power3','Innovación',15,'KeyR'],['weapon','Cambiar de arma',13,null],['map','Mapa',8,'Tab'],['pause','Pausa',9,'KeyP'],['item','Usar objeto rápido',null,'KeyX'],['inv','Inventario',null,'KeyU']];
function padMap(){SV.padMap=SV.padMap||{};for(const a of ACTS)if(SV.padMap[a[0]]==null)SV.padMap[a[0]]=a[2];return SV.padMap}
function padReset(){SV.padMap={};padMap();saveSV()}
addEventListener('gamepadconnected',e=>{try{uiToast('Mando conectado ('+padList().length+')',2.6)}catch(x){}});
addEventListener('gamepaddisconnected',()=>{try{uiToast('Mando desconectado',2.4)}catch(x){}});
function padList(){const ps=navigator.getGamepads?navigator.getGamepads():[],o=[];for(const g of ps)if(g&&g.connected)o.push(g);return o}
/* =====================================================================
   MANDOS DE CUALQUIER TIPO (USB-C, Bluetooth): Xbox, PlayStation, Switch,
   8BitDo y genéricos. Todo mando se traduce a una disposición estándar
   virtual de 16 botones y 4 ejes:
   - mapping 'standard' → se usa tal cual;
   - con perfil guardado (asistente CONFIGURAR MANDO) → botones, gatillos
     analógicos, cruceta como ejes o como "hat" y sticks según el perfil;
   - sin perfil → suposición razonable (detecta la cruceta tipo hat).
   ===================================================================== */
const PADHAT={};
/* tipos de mando elegibles por jugador (Automático los reconoce por su nombre) */
const PTYPES=[['auto','Automático'],['xbox','Xbox Series / One'],['x360','Xbox 360'],['ps5','PS5 · DualSense'],['ps4','PS4 · DualShock 4'],['switch','Switch Pro'],['gen','Genérico']];
const DPL=['↑ Cruceta','↓ Cruceta','← Cruceta','→ Cruceta'];
const PLAB={xbox:['A','B','X','Y','LB','RB','LT','RT','Vista','Menú','L3','R3'],x360:['A','B','X','Y','LB','RB','LT','RT','Back','Start','L3','R3'],
 ps5:['✕','○','□','△','L1','R1','L2','R2','Create','Options','L3','R3'],ps4:['✕','○','□','△','L1','R1','L2','R2','Share','Options','L3','R3'],
 switch:['B','A','Y','X','L','R','ZL','ZR','−','+','L3','R3']};
function padAutoType(g){const id=(g&&g.id||'').toLowerCase();if(/dualsense|0ce6|0df2|ps5/.test(id))return 'ps5';if(/054c|dualshock|wireless controller|05c4|09cc|ps4|playstation|sony/.test(id))return 'ps4';
  if(/057e|pro controller|nintendo|switch/.test(id))return 'switch';if(/360|028e|02a1|0719/.test(id))return 'x360';if(/xbox|xinput|045e|microsoft/.test(id))return 'xbox';return 'gen'}
function padTypeOf(g,pl){const t=(SV.padType||{})[pl||'p1']||'auto';return t==='auto'?padAutoType(g):t}
function padLabels(g,pl){return (PLAB[padTypeOf(g,pl)]||PLAB.xbox).concat(DPL)}
function ptypeName(pl){const t=(SV.padType||{})[pl]||'auto';return (PTYPES.find(x=>x[0]===t)||PTYPES[0])[1]}
function ptypeNext(pl){SV.padType=SV.padType||{};const i=PTYPES.findIndex(x=>x[0]===((SV.padType[pl])||'auto'));SV.padType[pl]=PTYPES[(i+1)%PTYPES.length][0];saveSV();sfx('select')}
/* disposiciones en bruto conocidas cuando el navegador no las da como estándar */
const PB=i=>({t:'b',i}),PA=(i,s,r,span)=>({t:'a',i,s,r,span});
const PRESET={ps:{b:[PB(1),PB(2),PB(0),PB(3),PB(4),PB(5),PB(6),PB(7),PB(8),PB(9),PB(10),PB(11),'H0','H4','H6','H2'],ax:[{i:0,s:1},{i:1,s:1},{i:2,s:1},{i:5,s:1}]},
 xin:{b:[PB(0),PB(1),PB(2),PB(3),PB(4),PB(5),PA(2,1,-1,2),PA(5,1,-1,2),PB(6),PB(7),PB(9),PB(10),PA(7,-1,0,1),PA(7,1,0,1),PA(6,-1,0,1),PA(6,1,0,1)],ax:[{i:0,s:1},{i:1,s:1},{i:3,s:1},{i:4,s:1}]},
 sw:{b:[PB(0),PB(1),PB(2),PB(3),PB(4),PB(5),PB(6),PB(7),PB(8),PB(9),PB(10),PB(11),'H0','H4','H6','H2'],ax:[{i:0,s:1},{i:1,s:1},{i:2,s:1},{i:3,s:1}]}};
function hatDir(v){return Math.abs(v)>1.05?-1:((Math.round((v+1)*3.5))%8+8)%8}
function hatHit(v,d){const h=hatDir(v);return h>=0&&(h===d||(h+1)%8===d||(h+7)%8===d)}
function padKind(g){if(!g)return '';const p=(SV.padProf||{})[g.id];if(p)return 'configurado';if(g.mapping==='standard')return 'estándar';const t=padTypeOf(g,'p1');return t==='gen'?'sin configurar':'perfil '+(PTYPES.find(x=>x[0]===t)||['',''])[1]}
function padName(g){const s=(g&&g.id||'Mando').replace(/\(.*?\)/g,'').replace(/Vendor:.*$/i,'').replace(/[0-9a-f]{4}-[0-9a-f]{4}-/i,'').trim();return (s||'Mando').slice(0,30)}
function padStd(g,pl){
  const hk=g.id+'#'+g.index;for(let i=0;i<g.axes.length;i++)if(Math.abs(g.axes[i]||0)>1.05)PADHAT[hk]=i;
  const ty=padTypeOf(g,pl),std=g.mapping==='standard'||!g.mapping&&g.buttons.length>=17&&g.axes.length===4;
  let P=(SV.padProf||{})[g.id];if(!P&&!std){const k=ty==='ps4'||ty==='ps5'?'ps':ty==='xbox'||ty==='x360'?'xin':ty==='switch'?'sw':null;if(k){const hi=PADHAT[hk]!=null?PADHAT[hk]:(g.axes.length>9?9:g.axes.length-1);P={b:PRESET[k].b.map(m=>typeof m==='string'?{t:'h',i:hi,d:+m[1]}:m),ax:PRESET[k].ax}}}
  const B=new Array(16).fill(0),btn=i=>{const q=g.buttons[i];return q?Math.max(q.pressed?1:0,q.value||0):0};
  let ax;
  if(P){for(let k=0;k<16;k++){const m=P.b[k];if(!m)continue;const a=g.axes[m.i]||0;B[k]=m.t==='b'?btn(m.i):m.t==='h'?(hatHit(a,m.d)?1:0):clamp((a-m.r)*m.s/Math.max(.4,m.span||1),0,1)}
    ax=[0,1,2,3].map(k=>{const m=P.ax[k];return m?(g.axes[m.i]||0)*m.s:(g.axes[k]||0)})}
  else if(std){for(let k=0;k<16;k++)B[k]=btn(k);ax=[g.axes[0]||0,g.axes[1]||0,g.axes[2]||0,g.axes[3]||0]}
  else{for(let k=0;k<12;k++)B[k]=btn(k);
    const hi=PADHAT[hk]==null?-1:PADHAT[hk];
    if(hi>=0){const a=g.axes[hi]||0;B[12]=hatHit(a,0)?1:0;B[15]=hatHit(a,2)?1:0;B[13]=hatHit(a,4)?1:0;B[14]=hatHit(a,6)?1:0}else for(let k=12;k<16;k++)B[k]=btn(k);
    const six=g.axes.length>=6,ri=six&&hi!==5?5:3,rx=hi===2?3:2;ax=[g.axes[0]||0,g.axes[1]||0,hi===rx?0:(g.axes[rx]||0),hi===ri?0:(g.axes[ri]||0)]}
  return{B,ax};
}
function padFill(g,st,pl){
  st.prevV=st.v;st.prevR=st.raw;st.v={};st.raw={};if(!g){st.ax=[0,0,0,0];return}
  const S=padStd(g,pl),b=i=>i!=null&&S.B[i]>.5,M=padMap();st.name=padName(g);st.kind=padKind(g);
  const act=g.buttons.some(q=>q&&(q.pressed||q.value>.5))||S.ax.some(v=>Math.abs(v)>.3);if(act)PAD.lastT=performance.now();
  if(M.pause!=null){st.pauseBtn=padLabels(g,pl)[M.pause]}
  for(const k in RAWK)st.raw[k]=b(RAWK[k]);for(const a of ACTS)st.v[a[0]]=b(M[a[0]]);st.btn=S.B.map((q,i)=>b(i));
  const dz=v=>Math.abs(v)<.22?0:(v-Math.sign(v)*.22)/.78;st.ax=S.ax.map(v=>dz(clamp(v,-1,1)));
}
/* asistente: pide cada botón y cada stick, y guarda un perfil por modelo de mando */
const CALS=[['Botón inferior · A en Xbox · ✕ en PlayStation · B en Nintendo',0],['Botón derecho · B · ○ · A en Nintendo',1],['Botón izquierdo · X · □ · Y en Nintendo',2],['Botón superior · Y · △ · X en Nintendo',3],
 ['Gatillo superior izquierdo · LB · L1 · L',4],['Gatillo superior derecho · RB · R1 · R',5],['Gatillo inferior izquierdo · LT · L2 · ZL',6],['Gatillo inferior derecho · RT · R2 · ZR',7],
 ['Botón Vista · Select · Share · −',8],['Botón Menú · Start · Options · +',9],['Pulsa el stick izquierdo (L3)',10],['Pulsa el stick derecho (R3)',11],
 ['Cruceta ↑',12],['Cruceta ↓',13],['Cruceta ←',14],['Cruceta →',15],['Mueve el stick izquierdo a la DERECHA','lx'],['Mueve el stick izquierdo hacia ABAJO','ly'],['Mueve el stick derecho a la DERECHA','rx'],['Mueve el stick derecho hacia ABAJO','ry']];
function calStart(){const L=padList();if(!L.length){uiToast('Conecta el mando y pulsa uno de sus botones',2.6);return}UI.cal={k:0,g:null,b:new Array(16).fill(null),ax:[null,null,null,null],base:null,wait:true};sfx('select')}
function calSnap(g){return{b:g.buttons.map(q=>!!q&&(q.pressed||q.value>.5)),a:g.axes.map(v=>v||0)}}
function calTick(){
  const C=UI.cal,L=padList();if(!C)return;
  let g=C.g?L.find(x=>x.id===C.gid&&x.index===C.gi):null;
  if(!g){for(const x of L){const s=calSnap(x);if(s.b.some(v=>v)){g=x;break}}if(!g){if(L.length===1)g=L[0];else return}C.g=1;C.gid=g.id;C.gi=g.index}
  const s=calSnap(g);
  if(C.wait){/* espera a que todo esté suelto para fijar la referencia */
    const idle=!s.b.some(v=>v)&&(!C.rest||s.a.every((v,i)=>Math.abs(v-C.rest[i])<.35));
    if(idle){C.idleT=(C.idleT||0)+1;if(C.idleT>6){if(!C.rest)C.rest=s.a.slice();C.base=s;C.wait=false;C.idleT=0}}else C.idleT=0;return}
  const step=CALS[C.k],tgt=step[1],stick=typeof tgt==='string';let got=null;
  if(!stick)for(let i=0;i<s.b.length;i++)if(s.b[i]&&!C.base.b[i]){got={t:'b',i};break}
  if(!got)for(let i=0;i<s.a.length;i++){const r=C.rest[i],v=s.a[i];
    if(Math.abs(r)>1.05){if(!stick&&Math.abs(v)<=1.05){const d=hatDir(v);got={t:'h',i,d:Math.round(d/2)*2%8};break}continue}
    const dd=v-r;if(Math.abs(dd)>.6){got=stick?{i,s:Math.sign(dd)}:{t:'a',i,s:Math.sign(dd),r,span:Math.min(2,Math.max(.5,Math.abs(dd)*1.15))};break}}
  if(!got)return;
  if(stick){const k=['lx','ly','rx','ry'].indexOf(tgt);C.ax[k]={i:got.i,s:got.s}}else C.b[tgt]=got;
  sfx('get');calNext()}
function calNext(){const C=UI.cal;C.k++;C.wait=true;C.idleT=0;if(C.k>=CALS.length)calSave()}
function calSave(){const C=UI.cal;if(C.gid){SV.padProf=SV.padProf||{};SV.padProf[C.gid]={b:C.b,ax:C.ax};saveSV();uiToast('Mando configurado: '+padName({id:C.gid}),2.8)}UI.cal=null}
function calForget(){const L=padList();let n=0;if(SV.padProf)for(const g of L)if(SV.padProf[g.id]){delete SV.padProf[g.id];n++}saveSV();uiToast(n?'Configuración del mando borrada':'Este mando usa la configuración automática',2.4)}
function drawCal(){
  const C=UI.cal,step=CALS[Math.min(C.k,CALS.length-1)];
  rr(150,96,660,350,12);ctx.fillStyle='rgba(8,12,30,.92)';ctx.fill();ctx.strokeStyle='#ffd84a';ctx.lineWidth=1.5;ctx.stroke();
  txt('CONFIGURAR MANDO  ·  paso '+(C.k+1)+' de '+CALS.length,480,124,14,'#ffd84a','center',false);
  ctx.fillStyle='rgba(255,216,74,.2)';ctx.fillRect(200,138,560,4);ctx.fillStyle='#ffd84a';ctx.fillRect(200,138,560*C.k/CALS.length,4);
  txt(C.gid?padName({id:C.gid}):'Pulsa cualquier botón del mando que quieras configurar',480,166,12,'#9fd8ff','center',false);
  const pulse=.7+.3*Math.sin(tt*5);ctx.globalAlpha=pulse;txt(C.wait?'Suelta todos los botones…':step[0],480,236,C.wait?16:20,'#ffffff','center',true,FSER);ctx.globalAlpha=1;
  txt(typeof step[1]==='string'?'Mueve el stick hasta el tope y suéltalo':'Pulsa el botón y suéltalo',480,276,12,'#cfd8ff','center',false);
  txt('Si tu mando no tiene ese botón, toca OMITIR',480,298,11,'#9fb4c8','center',false);
  uiBtn('OMITIR',230,380,150,34,()=>{sfx('select');calNext()},{sz:13});
  uiBtn('GUARDAR YA',405,380,150,34,()=>{sfx('select');calSave()},{sz:13});
  uiBtn('CANCELAR',580,380,150,34,()=>{UI.cal=null;sfx('select')},{sz:13});
}
addEventListener('gamepadconnected',e=>{try{const g=e.gamepad;if(g&&g.mapping!=='standard'&&!(SV.padProf||{})[g.id]&&padAutoType(g)==='gen')setTimeout(()=>uiToast('Mando «'+padName(g)+'»: si algún botón no responde, configúralo en Mando y cooperativo',4.2),2700)}catch(x){}});
const padHit=k=>PAD.v[k]&&!(PAD.prevV&&PAD.prevV[k]);
/* Teclado + Teclado: el Jugador 2 usa las flechas y el bloque derecho (o el teclado numérico) */
const K2={attack:['Period','Numpad1'],shield:['Slash','Numpad2'],roll:['Comma','Numpad3'],jump:['Semicolon','Numpad4'],heavy:['Quote','Numpad5'],throw:['BracketLeft','Numpad6'],
 weapon:['BracketRight','NumpadDecimal'],lock:['Digit0','Numpad0'],power1:['Digit5','Numpad7'],power2:['Digit6','Numpad8'],power3:['Digit7','Numpad9'],recharge:['Digit8','NumpadSubtract'],ultimate:['Digit9','NumpadAdd'],interact:['Backslash','NumpadEnter']};
function kbP2Fill(st){st.prevV=st.v;st.prevR=st.raw;st.v={};st.raw={};for(const a in K2)st.v[a]=K2[a].some(c=>keys[c]);
  st.ax=[(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0),0,0];st.raw.A=st.v.attack;st.name='Teclado';st.kind='teclado'}
const K2N={attack:'.',shield:'- (/ en EE. UU.)',roll:',',jump:'Ñ (; en EE. UU.)',heavy:'tecla a la derecha de Ñ',throw:'tecla a la derecha de P',weapon:'tecla siguiente a la anterior',lock:'0',power1:'5',power2:'6',power3:'7',recharge:'8',ultimate:'9',interact:'tecla junto a Enter'};
function kkOn(){return coopMode()==='kk'&&coopOn()}
function coopMode(){return SV.coop===true?'kb':SV.coop||''}
function coopOn(){const m=coopMode(),n=PAD.n;return !!(m&&(m==='kk'?true:m==='kb'?n>=1:n>=2)&&G&&G.p&&!G.p.dead)}
const PADK={};
function padKeys(map){
  const want={};for(const k in map)if(map[k])want[k]=1;
  for(const c in want)if(!PADK[c]){keys[c]=true;press[c]=true;PADK[c]=1}
  for(const c in PADK)if(!want[c]){keys[c]=false;delete PADK[c]}
}
function padPoll(dt){
  const L=padList();PAD.n=L.length;PAD.on=L.length>0;
  const m=coopMode(),co=!!m&&(m==='kk'||(m==='kb'?L.length>=1:L.length>=2))&&G&&G.p&&!G.p.dead;
  const p1g=co?(m==='pp'||m==='kk'?L[0]:null):L[0],p2g=co?(m==='pp'?L[1]:m==='kk'?null:L[0]):null;
  padFill(p1g,PAD1,'p1');if(co&&m==='kk')kbP2Fill(PAD);else padFill(p2g,PAD,'p2');
  if(UI.cal){calTick();padKeys({});return}
  if(UI.remap){for(const g of L)padStd(g,'p1').B.forEach((q,i)=>{if(q>.5&&!UI.remapHeld){const M=padMap(),old=M[UI.remap];for(const a in M)if(M[a]===i)M[a]=old;M[UI.remap]=i;saveSV();sfx('get');uiToast(ACTS.find(a=>a[0]===UI.remap)[1]+' → '+padLabels(g,'p1')[i],2);UI.remap=null;UI.remapHeld=true}});
    if(!L.some(g=>g.buttons.some(q=>q.pressed||q.value>.5)))UI.remapHeld=false;padKeys({});return}
  if(UI.remapHeld){if(!L.some(g=>g.buttons.some(q=>q.pressed||q.value>.5)))UI.remapHeld=false;padKeys({});return}
  const P=PAD1,v=P.v,r=P.raw,ax=P.ax,play=state==='play';
  const up=r.UP||ax[1]<-.45,dn2=r.DOWN||ax[1]>.45,lf=r.LEFT||ax[0]<-.45,rt=r.RIGHT||ax[0]>.45;
  if(co&&m==='kb'){padKeys({KeyP:PAD.v.pause&&play});return}
  if(!p1g){padKeys({});return}
  if(!play&&state!=='photo'){padKeys({ArrowUp:up,ArrowDown:dn2,ArrowLeft:lf,ArrowRight:rt,Enter:r.A||(state==='cine'&&v.interact),Escape:r.B,KeyP:(r.MENU||v.pause)&&state==='pause',Tab:(r.VIEW||v.map)&&state==='map'});if(co&&PAD.v.pause&&!(PAD.prevV&&PAD.prevV.pause)&&state==='pause'){keys.KeyP=true;press.KeyP=true}return}
  if(state==='photo'){padKeys({KeyW:ax[3]<-.4,KeyS:ax[3]>.4,KeyA:ax[2]<-.4,KeyD:ax[2]>.4,KeyQ:r.RB,KeyE:r.LB,KeyZ:r.RT,KeyX:r.LT,KeyJ:r.A,Escape:r.B});return}
  const want={KeyW:ax[1]<-.45,KeyS:ax[1]>.45,KeyA:ax[0]<-.45,KeyD:ax[0]>.45};
  for(const a of ACTS)if(a[3])want[a[3]]=(want[a[3]]||false)||v[a[0]];
  if(co&&PAD.v.pause)want.KeyP=true;
  padKeys(want);
  if(v.weapon&&!(P.prevV&&P.prevV.weapon)&&G&&G.p)G.p.bufW=WPK[(WPK.indexOf(wpnKey())+1)%WPK.length];
  if(ax[2])CY-=ax[2]*2.4*dt*(SV.opt.cam||1);
}

/* ---------------- Jugador 2 ---------------- */
function p2Skin(){const ks=Object.keys(SKINS).filter(k=>k!==SV.skin);return SKINS[ks.indexOf('rojo')>=0?'rojo':ks[0]]}
function p2New(){
  const p=G.p,a=p.face+PI*.75;let x=p.x+Math.cos(a)*22,y=p.y+Math.sin(a)*22;if(blocked(x,y,5)){x=p.x;y=p.y}
  const q={wpn:'espada',fury:0,ecd:0,rcd:0,tcd:0,jcd:0,x,y,r:5,face:p.face,hp:12,max:12,en:100,sw:0,swHit:true,swDir:0,combo:0,comboT:0,shield:false,shT:0,rl:0,rlT:RLT,rdx:1,rdy:0,rollCD:0,inv:1,flash:0,kx:0,ky:0,moving:false,dead:false,spin:0,jmp:0,chg:0,hv:null,down:0,p2:true};
  q.an=newAn(q);return q;
}
function p2Tick(dt){
  if(!coopOn()){if(G.p2&&!SV.coop)G.p2=null;return}
  const p1=G.p;if(!G.p2||G.p2P!==p1){G.p2=p2New();G.p2P=p1;ring(G.p2.x,G.p2.y,26,'#ff8a5a')}
  const q=G.p2,v=PAD.v,rw=PAD.raw,ax=PAD.ax;
  q.inv=Math.max(0,q.inv-dt);q.flash=Math.max(0,q.flash-dt);q.sw=Math.max(0,q.sw-dt);q.comboT-=dt;q.rollCD-=dt;if(q.rl>0)q.rl-=dt;q.en=Math.min(100,q.en+9*dt);
  if(q.dead){const near=hyp(p1.x-q.x,p1.y-q.y)<34;q.down-=dt*(near?3:1);if(near&&Math.random()<dt*20)part(q.x,q.y,'#7dffb0',40);
    if(q.down<=0){if(hyp(p1.x-q.x,p1.y-q.y)>140){const a=p1.face+PI*.75;q.x=p1.x+Math.cos(a)*20;q.y=p1.y+Math.sin(a)*20;if(blocked(q.x,q.y,5)){q.x=p1.x;q.y=p1.y}if(q.an){q.an.px=q.x;q.an.py=q.y}}   /* reaparece junto al jugador 1 */
      q.dead=false;q.hp=6;q.inv=2;q.an.dt=0;fl(q.x,q.y-20,'¡JUGADOR 2 DE VUELTA!','#7dffb0');sfx('heart');ring(q.x,q.y,30,'#7dffb0')}heroAnim(q,dt);return}
  /* correa elástica: desde 190 px el jugador 2 es atraído hacia el 1 (más fuerte cuanto más lejos); más allá de 360 px reaparece a su lado.
     Y separación: si se pisan, se apartan suavemente */
  {const dx=p1.x-q.x,dy=p1.y-q.y,d=Math.hypot(dx,dy);q.teth=0;
   if(d>360){const a=p1.face+PI;q.x=p1.x+Math.cos(a)*18;q.y=p1.y+Math.sin(a)*18;if(blocked(q.x,q.y,5)){q.x=p1.x;q.y=p1.y}ring(q.x,q.y,24,'#ff8a5a');sfx('appear')}
   else if(d>190){const pull=Math.min(d-190,(d-190)*2.4*dt+40*dt);mv(q,dx/d*pull,dy/d*pull);q.teth=Math.min(1,(d-190)/170)}
   else if(d<12){const s=(12-d)*.6,ux=d>.5?dx/d:1,uy=d>.5?dy/d:0;mv(q,-ux*s,-uy*s)}}
  let mx=ax[0],my=ax[1];
  const l=Math.hypot(mx,my);q.moving=l>.1;if(l>1){mx/=l;my/=l}
  if(q.moving){const cc=Math.cos(CY),ss=Math.sin(CY),a2=mx*cc+my*ss,b2=-mx*ss+my*cc;mx=a2;my=b2}
  q.shield=v.shield&&q.rl<=0&&q.sw<=.02&&!q.hv;q.shT=q.shield?q.shT+dt:0;
  if(q.emo&&(q.moving||q.shield||padHit('attack')||padHit('roll')||padHit('heavy')))emoStop(q);
  if(padHit('roll')&&q.rollCD<=0&&q.rl<=0){q.rl=RLT;q.rlT=RLT;q.rollCD=.62;q.inv=Math.max(q.inv,IM.rollInv||.36);if(q.moving){q.rdx=mx;q.rdy=my;q.face=Math.atan2(my,mx)}else{q.rdx=-Math.cos(q.face);q.rdy=-Math.sin(q.face)}sfx('roll')}
  if(q.hv){q.hv-=dt;q.moving=false;if(Math.random()<dt*30)part(q.x+rnd(-8,8),q.y+rnd(-8,8),'#ffb08a',30);if(q.hv<=0){q.hv=null;if(q.an)q.an.pose=null;q.combo=3;q.sw=.26;q.swHit=true;q.swDir=q.face;p2Hit(3.2,32,1.7,300,2.6);shockAt(q.x+Math.cos(q.face)*18,q.y+Math.sin(q.face)*18,.9);G.shk=Math.max(G.shk,6);sfx('land')}}
  else if(padHit('heavy')&&q.sw<=0&&q.rl<=0&&!q.shield){q.hv=.42;if(q.an)q.an.pose='raise';sfx('charge')}
  else if(padHit('attack')&&q.sw<=.08&&q.rl<=0&&!q.shield){q.combo=q.comboT>0?(q.combo%3)+1:1;q.comboT=.6;q.sw=.26;q.swHit=false;
    const e=nearestTo(q,46);if(e){const a=Math.atan2(e.y-q.y,e.x-q.x);if(Math.abs(angD(a,q.face))<1.4)q.face=a}q.swDir=q.face;sfx('slash');q.kx+=Math.cos(q.face)*60;q.ky+=Math.sin(q.face)*60}
  p2Extra(q,dt,mx,my);
  if(q.sw>0&&!q.swHit&&q.sw<=.17){q.swHit=true;p2Hit(q.combo===3?2:1,q.combo===3?28:25,1.3,q.combo===3?230:140,1)}
  if(q.jmp>0){q.jmp-=dt;mv(q,q.jvx*dt,q.jvy*dt);if(q.jmp<=0){q.jmp=0;p2Land()}}
  else if(q.rl>0){const k=1-q.rl/(q.rlT||RLT),sp=k<.78?238:238*(1-(k-.78)/.22*.8);mv(q,q.rdx*sp*dt,q.rdy*sp*dt)}
  else if(!q.hv){let sp=82*Math.min(1,l);if(q.shield)sp*=.42;if(q.sw>0)sp*=.55;mv(q,mx*sp*dt,my*sp*dt);if(q.moving&&q.sw<=0&&!q.shield)q.face=Math.atan2(my,mx);else if(q.moving&&q.shield)q.face+=angD(Math.atan2(my,mx),q.face)*Math.min(1,dt*14)}
  mv(q,q.kx*dt,q.ky*dt);const kk=Math.exp(-11*dt);q.kx*=kk;q.ky*=kk;
  for(const pr2 of G.projs)if(pr2.from==='e'&&!pr2.dead&&hyp(pr2.x-q.x,pr2.y-q.y)<q.r+pr2.r+1){if(hurtP2(pr2.dmg,pr2.x,pr2.y,null))pr2.dead=true}
  for(const it of G.items){const d=hyp(q.x-it.x,q.y-it.y);if(d<16&&it.t>.2){it.x+=(q.x-it.x)*.5;it.y+=(q.y-it.y)*.5;if(it.type==='h'){it.dead=true;q.hp=Math.min(q.max,q.hp+it.v);sfx('heart');fl(it.x,it.y-6,'+♥ J2','#ff8a5a')}}}
  heroAnim(q,dt);
}
function nearestTo(q,r){let b=null,bd=r;for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;const d=hyp(e.x-q.x,e.y-q.y);if(d<bd){bd=d;b=e}}return b}
function p2Hit(dm,reach,arc,kb,stm){
  const q=G.p2,w=WPN[q.wpn]||WPN.espada,F=(1+.25*upLv('filo'))*w.dmg;reach*=w.reach;arc=Math.max(arc,w.arc);let ex=null;
  for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;const d=hyp(e.x-q.x,e.y-q.y),a=Math.atan2(e.y-q.y,e.x-q.x);
    if(d<reach+e.r&&(Math.abs(angD(a,q.swDir))<arc||d<e.r+7)){if(stm>2&&e.stunned&&e.type!=='boss'&&e.type!=='imp'){ex=e;break}hurtEnemy(e,dm*F,a,kb,false,stm);q.fury=Math.min(100,(q.fury||0)+(stm>2?10:5));if(q.fury>=100&&!q.furyN){q.furyN=1;fl(q.x,q.y-28,'¡FURIA J2 LLENA! (R3)','#ffb347');sfx('charge')}if(q.fury<100)q.furyN=0}}
  if(ex)execute(ex);
  for(const pr2 of G.projs)if(pr2.from==='e'&&hyp(pr2.x-q.x,pr2.y-q.y)<reach+4)pr2.dead=true;
}
function hurtP2(n,sx,sy,src){
  const q=G.p2;if(!q||q.dead||q.inv>0||q.rl>0)return false;const a=Math.atan2(sy-q.y,sx-q.x);
  if(q.shield&&Math.abs(angD(a,q.face))<1.35&&!(src&&src.unbl&&(src.st==='d'||src.st==='c'))){q.inv=.15;sfx('block');q.kx-=Math.cos(a)*70;q.ky-=Math.sin(a)*70;for(let i=0;i<5;i++)part(q.x+Math.cos(a)*8,q.y+Math.sin(a)*8,'#bfe8ff',60);return 'block'}
  q.hp-=Math.max(1,Math.round(n*IM.dmg));q.inv=1.1;q.flash=.3;q.kx=-Math.cos(a)*130;q.ky=-Math.sin(a)*130;sfx('hurt');fl(q.x,q.y-14,'-'+(n/2)+' ♥ J2','#ff8a5a');G.shk=Math.max(G.shk,4);
  if(q.hp<=0){q.hp=0;q.dead=true;q.down=8;q.an.dt=0;fl(q.x,q.y-22,'JUGADOR 2 CAÍDO · acércate para reanimarlo','#ff8a5a');sfx('over')}
  return true;
}
/* los enemigos comunes persiguen al jugador más cercano */
function coopTgt(e){let b=G.p,bd=G.p.dead?1e9:hyp(G.p.x-e.x,G.p.y-e.y);const q=G.p2;if(q&&!q.dead&&coopOn()&&(e.type==='ev'||e.type==='ta'||e.type==='es')){const d=hyp(q.x-e.x,q.y-e.y);if(d<bd){bd=d;b=q}}
  if(e.type!=='imp'){const L=coTargets();if(L.length){let bc=tcTgtCost(b,bd);for(const o of L){const d=hyp(o.x-e.x,o.y-e.y),c=tcTgtCost(o,d);if(c<bc){bc=c;b=o}}tcTgtAdd(b)}}return b}
/* zoom suavizado (lo lleva camFollow) para que la cámara no dé saltos cuando el jugador 2 rueda o reaparece */
function coopCamS(dt){const t=coopCam();G.cck=(G.cck||0)+(t-(G.cck||0))*Math.min(1,dt*2.5);return G.cck}
function coopCam(){const q=G.p2;if(!q||!coopOn()||state!=='play')return 0;return clamp((hyp(q.x-G.p.x,q.y-G.p.y)-50)/200,0,1)}

/* ---------------- 3D y HUD ---------------- */
function coopSync(dt){
  const q=G.p2,on=!!q&&coopOn();
  if(!on){if(R3.p2h)for(const o of [R3.p2h.root,R3.p2h.sword,R3.p2h.shield,R3.p2h.cape,R3.p2h.hat,R3.p2h.ballFx])if(o)o.visible=false;return}
  if(!R3.p2h){R3.p2h=mkHuman(p2Skin());humanTo(R3.p2h,SCENE)}
  setSkin(R3.p2h,p2Skin());
  if(state==='cine'&&!q.cinePos){const a=G.p.face+PI*.8;q.x=G.p.x+Math.cos(a)*20;q.y=G.p.y+Math.sin(a)*20;if(blocked(q.x,q.y,5)){q.x=G.p.x-16;q.y=G.p.y}q.face=G.p.face;q.cinePos=1;q.sw=0;q.hv=null;if(q.an){q.an.pose=null;q.an.px=q.x;q.an.py=q.y}}
  if(state!=='cine')q.cinePos=0;if(state==='cine')heroAnim(q,dt);
  syncHuman(R3.p2h,q,dt,{});
  if(q.rech&&!q.dead){const u=(tt*1.4)%1;glow(q.x/T,.9,q.y/T,2.2,'#7dffa0',.25);ringFx(q.x/T,.05+u*1.6,q.y/T,1-u*.45,'#7dffa0',.7*(1-u))}
  if(state==='play'&&q.teth>0&&!q.dead){const n=7;for(let i=1;i<n;i++){const u=i/n,x=q.x+(G.p.x-q.x)*u,y=q.y+(G.p.y-q.y)*u;glow(x/T,.5+Math.sin(u*PI)*.25,y/T,.5,'#ffb070',.12+.25*q.teth)}}   /* la correa se ve al tensarse */
  if(state==='play'){ringFx(q.x/T,.04,q.y/T,.42,'#ff8a5a',.6);ringFx(G.p.x/T,.04,G.p.y/T,.42,'#7db8ff',.6);if(q.dead)glow(q.x/T,.5,q.y/T,1.2,'#7dffb0',.25+.15*Math.sin(tt*6))}
}
function coopHUD(){
  const q=G.p2;if(!q||!coopOn())return;const y=152;
  rr(10,y-14,184,44,8);ctx.fillStyle='rgba(40,14,10,.7)';ctx.fill();ctx.strokeStyle='#ff8a5a';ctx.lineWidth=1.5;ctx.stroke();
  txt('J2',20,y,12,'#ff8a5a');for(let i=0;i<q.max/2;i++)heart(40+i*24,y-10,clamp((q.hp-i*2)/2,0,1));
  ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(110,y+15,78,4);ctx.fillStyle='#7dffa0';ctx.fillRect(110,y+15,78*q.en/100,4);ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(110,y+21,78,3);ctx.fillStyle=(q.fury||0)>=100?'#fff2a0':'#ffb347';ctx.fillRect(110,y+21,78*(q.fury||0)/100,3);
  txt(q.dead?'Caído · '+Math.ceil(q.down)+' s':q.rech?'Recargando…':coopMode()==='kk'?'Teclado':'Mando',20,y+20,9,q.dead?'#ff8a5a':q.rech?'#7dffa0':'#cfd8ff');
}
function coopLabel(){const m=coopMode();return m==='kb'?'Teclado + Mando':m==='pp'?'Mando + Mando':m==='kk'?'Teclado + Teclado':'Desactivado'}
function drawCoopInfo(){return 'MANDO Y COOPERATIVO'}
function drawMando(){
  dim();panel(110,28,740,488);txt('MANDO Y COOPERATIVO',480,52,22,'#ffd84a','center',true,FSER);
  const m=coopMode(),need=m==='kb'?1:m==='pp'?2:0,n=PAD.n;
  if(UI.cal){drawCal();return}
  const LS=padList();txt(n?'Mandos: '+LS.map((g,i)=>(i+1)+'. '+padName(g)+' ('+padKind(g)+')').join('   '):'Ningún mando detectado  ·  conéctalo (USB-C o Bluetooth) y pulsa uno de sus botones',480,72,11,n?'#7dffb0':'#ffb08a','center',false);
  if(LS[0]){const g=LS[0],on=[];g.buttons.forEach((q,i)=>{if(q&&(q.pressed||q.value>.5))on.push('botón '+i)});g.axes.forEach((v,i)=>{if(Math.abs(v||0)>.35&&Math.abs(v)<=1.05)on.push('eje '+i+(v>0?' +':' −'))});
    txt('Prueba del mando 1 · '+(on.length?on.join(' · '):'sin entrada')+'  ·  formato '+(g.mapping||'no estándar'),480,500,10,on.length?'#ffd84a':'#8090a8','center',false)}
  /* modos, siempre visibles */
  [['','UN JUGADOR'],['kb','TECLADO + MANDO'],['pp','MANDO + MANDO'],['kk','TECLADO + TECLADO']].forEach(([k,l],i)=>{const on=(m||'')===k;
    uiBtn('',130+i*176,84,170,28,()=>{SV.coop=k||false;saveSV();if(!SV.coop&&G)G.p2=null;sfx('select')},{draw:(bx,by,bw,bh,sel)=>{rr(bx,by,bw,bh,7);ctx.fillStyle=on?'rgba(255,216,74,.28)':sel?'rgba(255,255,255,.14)':'rgba(255,255,255,.06)';ctx.fill();ctx.strokeStyle=on?'#ffd84a':'rgba(200,220,255,.35)';ctx.lineWidth=on?1.6:1;ctx.stroke();txt(l,bx+bw/2,by+15,11,on?'#ffd84a':'#dfe6ff','center',false)}})});
  /* tipo de mando de cada jugador */
  const p2kb=m==='kk',p2pad=m==='kb'||m==='pp';
  uiBtn('',130,118,345,26,()=>ptypeNext('p1'),{draw:(bx,by,bw,bh,sel)=>{rr(bx,by,bw,bh,7);ctx.fillStyle=sel?'rgba(255,255,255,.14)':'rgba(255,255,255,.06)';ctx.fill();txt('Mando J1',bx+12,by+14,11,'#9fd8ff');txt('◂ '+ptypeName('p1')+' ▸',bx+bw-12,by+14,12,'#ffd84a','right',false)}});
  uiBtn('',485,118,345,26,()=>{if(p2pad)ptypeNext('p2')},{off:!p2pad,draw:(bx,by,bw,bh,sel)=>{rr(bx,by,bw,bh,7);ctx.fillStyle=sel&&p2pad?'rgba(255,255,255,.14)':'rgba(255,255,255,.06)';ctx.fill();txt('Mando J2',bx+12,by+14,11,p2pad?'#ffb08a':'#66708a');txt(p2pad?'◂ '+ptypeName('p2')+' ▸':p2kb?'usa el teclado':'—',bx+bw-12,by+14,12,p2pad?'#ffd84a':'#66708a','right',false)}});
  txt(m==='kb'?'Jugador 1: teclado  ·  Jugador 2: mando':m==='pp'?'Jugador 1: mando 1  ·  Jugador 2: mando 2':m==='kk'?'Jugador 1: WASD y sus teclas  ·  Jugador 2: flechas y el bloque derecho del teclado':'Un jugador: puedes usar teclado o mando',480,156,11,'#cfd8ff','center',false);
  if(need&&n<need)txt('Conecta '+(need-n)+' mando(s) más para activarlo',480,170,11,'#ffb08a','center',false);
  if(m==='kk'){drawKKLegend();}
  else{
    txt(UI.remap?'Pulsa en el mando el botón para «'+ACTS.find(a=>a[0]===UI.remap)[1]+'»  ·  ESC cancela':'Toca una acción y luego pulsa el botón del mando que quieras asignarle',480,184,11,UI.remap?'#ffe27a':'#9fb4c8','center',false);
    const M=padMap(),LB=padLabels(LS[0],'p1');
    ACTS.forEach((a,i)=>{const col=i%2,row=(i/2)|0,x=130+col*354,y=194+row*29,on=UI.remap===a[0];
      uiBtn('',x,y,346,26,()=>{UI.remap=a[0];UI.remapHeld=true;sfx('select')},{draw:(bx,by,bw,bh,sel)=>{txt(a[1],bx+12,by+14,12,on?'#ffe27a':sel?'#fff':'#dfe6ff');rr(bx+bw-104,by+3,96,21,6);ctx.fillStyle=on?'rgba(255,216,74,.35)':'rgba(255,255,255,.1)';ctx.fill();txt(on?'…':(M[a[0]]==null?'—':LB[M[a[0]]]||'?'),bx+bw-56,by+14,12,on?'#ffe27a':'#ffd84a','center',false)}})})}
  uiBtn('RESTABLECER',130,464,150,30,()=>{padReset();calForget();UI.remap=null;uiToast('Botones restablecidos',2)},{sz:12});
  uiBtn('CONFIGURAR MANDO',290,464,210,30,calStart,{sz:12});
  const apOn=!(SV.opt&&SV.opt.autoPause===false);
  uiBtn('PAUSA AUTO: '+(apOn?'SÍ':'NO'),510,464,170,30,()=>{SV.opt.autoPause=!apOn?true:false;saveSV();uiToast(apOn?'El juego ya no se pausará solo':'Se pausará solo al salir de la pestaña (sin mando)',2.6)},{sz:12});
  uiBtn('VOLVER  [ESC]',690,464,140,30,()=>{UI.remap=null;uiBack()},{sz:12});
}
function kkKey(c){try{if(KLM&&KLM.get(c))return KLM.get(c).toUpperCase()}catch(e){}return null}
let KLM=null;try{navigator.keyboard&&navigator.keyboard.getLayoutMap&&navigator.keyboard.getLayoutMap().then(m=>{KLM=m}).catch(()=>{})}catch(e){}
function drawKKLegend(){
  const P1=[['Mover','WASD'],['Ataque','J'],['Escudo','K'],['Rodar','L / Shift izq.'],['Salto de ataque','F'],['Pesado','I'],['Fijar','Z'],['Lanzar hacha','T'],['Poderes','Q · E · R'],['Golpe Maestro','G'],['Recargar','H'],['Armas','1 – 4']];
  const n2={attack:'Ataque',shield:'Escudo',roll:'Rodar',jump:'Salto de ataque',heavy:'Pesado',lock:'Fijar',throw:'Lanzar',weapon:'Cambiar arma',power1:'Inteligencia',power2:'Creatividad',power3:'Innovación',ultimate:'Golpe Maestro',recharge:'Recargar',interact:'Hablar'};
  rr(130,178,345,280,8);ctx.fillStyle='rgba(60,110,200,.12)';ctx.fill();rr(485,178,345,280,8);ctx.fillStyle='rgba(200,90,60,.12)';ctx.fill();
  txt('JUGADOR 1',302,192,12,'#7db8ff','center',false);txt('JUGADOR 2',657,192,12,'#ff8a5a','center',false);
  P1.forEach((r,i)=>{txt(r[0],144,212+i*19,11,'#dfe6ff');txt(r[1],462,212+i*19,11,'#ffd84a','right',false)});
  const rows=[['Mover','Flechas']].concat(Object.keys(K2).map(k=>[n2[k],(kkKey(K2[k][0])||K2N[k])+'  ·  Num '+K2[k][1].replace('Numpad','').replace('Subtract','−').replace('Add','+').replace('Decimal','.').replace('Enter','Intro')]));
  rows.forEach((r,i)=>{txt(r[0],499,210+i*16.6,10,'#dfe6ff');txt(r[1],818,210+i*16.6,10,'#ffd84a','right',false)});
  txt('Algunos teclados no registran muchas teclas a la vez: si una no responde, suelta las demás.',480,452,10,'#9fb4c8','center',false);
}
/* acciones completas del Jugador 2 (mando) */
function p2Extra(q,dt,mx,my){
  q.ecd-=dt;q.rcd-=dt;q.tcd-=dt;q.jcd-=dt;
  const free=q.sw<=0&&q.rl<=0&&!q.hv&&!(q.jmp>0),tg=nearestTo(q,190);
  if(PAD.v.lock&&tg){q.face=Math.atan2(tg.y-q.y,tg.x-q.x);if(Math.random()<dt*10)glow(tg.x/T,1.5,tg.y/T,.5,'#ff8a5a',.8)}
  if(padHit('weapon')){const ks=WPK;q.wpn=ks[(ks.indexOf(q.wpn)+1)%ks.length];sfx('select');fl(q.x,q.y-24,'J2: '+WPN[q.wpn].n,WPN[q.wpn].c)}
  if(padHit('jump')&&free&&q.jcd<=0&&q.en>=JMPC){q.en-=JMPC;q.jmp=JMPT;q.jcd=JMPCD;q.inv=Math.max(q.inv,IM.jmpInv||.32);
    let a=q.face,d=60;if(tg){a=Math.atan2(tg.y-q.y,tg.x-q.x);d=Math.min(70,hyp(tg.x-q.x,tg.y-q.y))}q.face=a;q.jvx=Math.cos(a)*d/JMPT;q.jvy=Math.sin(a)*d/JMPT;sfx('jump')}
  if(padHit('throw')&&q.tcd<=0&&q.en>=12){q.en-=12;q.tcd=.9;const a=tg?Math.atan2(tg.y-q.y,tg.x-q.x):q.face;q.face=a;
    G.projs.push({from:'p',x:q.x+Math.cos(a)*8,y:q.y+Math.sin(a)*8,vx:Math.cos(a)*300,vy:Math.sin(a)*300,r:5,dmg:2.5,l:.9,c:'#7fd8ff',kind:'idea',dead:false,frz:1});q.combo=1;q.sw=.2;q.swHit=true;q.swDir=a;sfx('spin')}
  if(padHit('power1')&&q.en>=35&&G.slowT<=0){q.en-=35;G.slowT=4;sfx('slow');fl(q.x,q.y-18,'INTELIGENCIA J2','#7db8ff');ring(q.x,q.y,60,'#7db8ff')}
  if(padHit('power2')&&q.en>=10&&q.ecd<=0){q.en-=10;q.ecd=.28;sfx('idea');const a=tg?Math.atan2(tg.y-q.y,tg.x-q.x):q.face;G.projs.push({from:'p',x:q.x+Math.cos(a)*8,y:q.y+Math.sin(a)*8,vx:Math.cos(a)*230,vy:Math.sin(a)*230,r:4,dmg:2,l:1.3,c:'#ffb08a',kind:'idea',dead:false})}
  if(padHit('power3')&&q.en>=54&&q.rcd<=0){q.en-=54;q.rcd=1;sfx('nova');shockAt(q.x,q.y,1.1);ring(q.x,q.y,80,'#ffb08a');G.shk=6;fl(q.x,q.y-18,'INNOVACIÓN J2','#ffe27a');
    for(const e of G.enemies)if(!e.dead&&hyp(e.x-q.x,e.y-q.y)<80+e.r)hurtEnemy(e,3,Math.atan2(e.y-q.y,e.x-q.x),260)}
  if(padHit('ultimate')){const p=G.p,own=(q.fury||0)>=100;if(own||(p.fury||0)>=100){if(own)q.fury=0;else p.fury=0;q.inv=Math.max(q.inv,1);sfx('nova');banner('¡GOLPE MAESTRO J2!','#ff8a5a',1.4);shockAt(q.x,q.y,1.8);G.shk=10;G.hitstop=.14;
      for(let i=0;i<3;i++)ring(q.x,q.y,40+i*28,i%2?'#ffb08a':'#ffffff');for(const e of G.enemies)if(!e.dead&&hyp(e.x-q.x,e.y-q.y)<110+e.r)hurtEnemy(e,7*(1+.25*upLv('filo')),Math.atan2(e.y-q.y,e.x-q.x),320,true,2)}
    else fl(q.x,q.y-22,'Furia J2: '+Math.floor(q.fury||0)+'%','#ff8a5a')}
  q.rech=canRech()&&PAD.v.recharge&&q.sw<=0&&!q.shield&&!q.hv&&!(q.jmp>0)&&q.rl<=0&&q.en<100;
  if(q.rech){q.en=Math.min(100,q.en+36*(q.moving?.75:1)*dt);q.rechT=(q.rechT||0)+dt;if(q.en>=100){q.rech=false;sfx('get');fl(q.x,q.y-22,'¡ENERGÍA J2 AL MÁXIMO!','#7dffa0')}if(Math.random()<dt*25)part(q.x+rnd(-9,9),q.y+rnd(-6,6),'#7dffa0',35)}
  if(padHit('interact')&&state==='play'){keys.Enter=true;press.Enter=true;setTimeout(()=>{keys.Enter=false},60)}
  if(padHit('map')&&state==='play'&&G.L.world){state='map';sfx('select')}
}
function p2Land(){
  const q=G.p2,w=WPN[q.wpn]||WPN.espada,dmg=3*w.dmg*(1+.25*upLv('filo'));
  for(const e of G.enemies){if(e.dead)continue;if(hyp(e.x-q.x,e.y-q.y)<28+e.r)hurtEnemy(e,dmg,Math.atan2(e.y-q.y,e.x-q.x),200,true)}
  sfx('land');ring(q.x,q.y,32,'#ffb08a');shockAt(q.x,q.y,.9);G.shk=Math.max(G.shk,6);for(let i=0;i<10;i++)part(q.x,q.y,'#cdbd9a',80);
}
/* =====================================================================
   CINEMÁTICAS DRAMÁTICAS POR CAPÍTULO
   mid: a mitad del capítulo el hábito toma la palabra (cámara baja, cámara lenta, aura oscura)
   end: al abrirse la puerta, momento de reflexión antes de cruzar
   boss: cambio de fase de los jefes (al 50% de vida)
   ===================================================================== */
const DRAMA=[
 {foe:'LA EVASIÓN',mid:[['E','¿Para qué estudiar? Afuera hay cosas más divertidas... ven conmigo.'],['N','Siempre que algo me cuesta, apareces tú.'],['F','Y siempre que la enfrentaste, ganaste. Mírala a los ojos.']],end:[['N','Lo terminé. Y nadie creía que lo haría...'],['F','Yo sí. Esa puerta es solo la primera de muchas.']]},
 {foe:'LAS TAREAS INÚTILES',mid:[['E','¡Llena este formulario! ¡Ahora este otro! ¡Urgente, urgente!'],['N','Mucho movimiento... y ningún avance.'],['F','Aprende a distinguir lo urgente de lo importante. Eso vale más que cualquier crédito.']],end:[['N','Admitido. Mi nombre está en la lista.'],['F','Guarda ese papel. Algún día lo vas a mirar con orgullo.']]},
 {foe:'EL ESTRÉS',mid:[['E','Nada compila. Nada funciona. Todos se van a dar cuenta.'],['N','Respira. Un error a la vez.'],['F','El estrés grita, pero el código no miente: sigue depurando.']],end:[['N','Funcionó... ¡funcionó!'],['F','Ese grito de alegría lo vas a repetir mil veces más.']]},
 {foe:'LA DUDA',mid:[['E','¿De verdad crees que tu tesis importa? Otros lo hicieron mejor.'],['N','Puede ser. Pero esta es la mía.'],['F','Esa respuesta la debilitó más que cualquier espada.']],end:[['N','Tesis aprobada... lo logré.'],['F','Y lo lograste desde la primera vez que no te rendiste.']]},
 {foe:'LAS TAREAS INÚTILES',mid:[['E','¡Reunión de una hora para decidir otra reunión!'],['N','Vine a construir, no a llenar calendarios.'],['F','Defiende tu tiempo. Es tu herramienta más valiosa.']],end:[['N','Tres contratos. Ya no soy la persona nueva.'],['F','Pronto alguien te va a mirar como tú me miras a mí.']]},
 {boss:[['E','Mírate... tiemblas. Sabes que no mereces nada de esto.'],['N','Tiemblo, sí. Pero sigo aquí.'],['F','¡Eso es! El valor no es no temer: es avanzar temblando.']]},
 {foe:'LA EVASIÓN',mid:[['E','Gástalo todo hoy. El futuro puede esperar.'],['N','El futuro soy yo... y no quiero hacerlo esperar.'],['F','Cada moneda guardada es un regalo para mí. Gracias.']],end:[['N','Mi primer capital. Pequeño, pero mío.'],['F','Lo pequeño, constante, se vuelve enorme. Ya lo verás.']]},
 {foe:'EL ESTRÉS',mid:[['E','Si el proyecto falla, será tu culpa. Solo tuya.'],['N','No estoy en esto sin nadie. Tengo un equipo.'],['F','Un equipo que confía en ti vale más que cualquier plan perfecto.']],end:[['N','Lo entregamos. Juntos.'],['F','Así se lidera: celebrando con los demás.']]},
 {foe:'LA DUDA',mid:[['E','El mercado se cae. Vende todo, ¡ya!'],['N','No. Esperé por esto. Sé lo que estoy haciendo.'],['F','La paciencia también es una forma de valentía.']],end:[['N','Mi dinero trabaja mientras duermo.'],['F','Ahora úsalo para construir algo que te represente.']]},
 {foe:'EL MIEDO',mid:[['E','Deja lo seguro y lo perderás todo.'],['N','O lo gano todo. Prefiero intentarlo.'],['F','Ese salto fue el más importante de nuestra vida.']],end:[['N','Cinco clientes. Esto ya es una empresa.'],['F','Y apenas empieza. El valle sigue creciendo.']]},
 {foe:'LA DUDA',mid:[['E','Años de experiencia y aun así vas a reprobar.'],['N','La experiencia no se evapora frente a un examen.'],['F','Ya sabías todo esto. Solo faltaba ponerle sello.']],end:[['N','Aprobado. Las cuatro.'],['F','Ahora nadie puede discutir lo que sabes.']]},
 {foe:'LAS TAREAS INÚTILES',mid:[['E','¡Diez mil registros duplicados! ¡Nunca vas a terminar!'],['N','Uno por uno. Con método. Como siempre.'],['F','Así se migra un sistema... y así se transforma una vida.']],end:[['N','Todo migrado. Ni un dato perdido.'],['F','Te mereces un descanso. Aunque sé que no lo vas a tomar.']]},
 {boss:[['E','¿Cansancio? Eso es para los débiles. Sigue, sigue, sigue...'],['N','No. Esta vez voy a parar a tiempo.'],['F','Descansar no es rendirse: es recargar para ganar.']]},
 {foe:'LA DUDA',mid:[['E','Hazlo tú. Ellos lo van a arruinar.'],['N','Si lo hago todo yo, nadie crece.'],['F','Enseñar es multiplicarte. Confía.']],end:[['N','Ya no me necesitan para todo...'],['F','Ese es el mejor halago que puede recibir quien lidera.']]},
 {foe:'EL ESTRÉS',mid:[['E','Cada decisión puede hundir a la empresa entera.'],['N','O puede llevarla más lejos que nunca.'],['F','Decide con datos, con calma... y con el corazón.']],end:[['N','La visión está clara. Y el equipo la entiende.'],['F','Ahora tu voz guía a muchos. Úsala bien.']]},
 {foe:'LA DUDA',mid:[['E','Es demasiado grande para ti. Van a elegir a otro.'],['N','Prepararé cada detalle. Que elijan con hechos.'],['F','Las grandes oportunidades se ganan en las noches que nadie ve.']],end:[['N','¡Firmado! El contrato más grande de nuestra historia.'],['F','Respira. Disfrútalo. Te lo ganaste.']]},
 {boss:[['E','Otra vez. Desde cero. Todavía no es suficiente.'],['N','Es suficiente. Y está bien hecho.'],['F','Lo perfecto es enemigo de lo hecho. ¡Termina esto!']]},
 {foe:'LA EVASIÓN',mid:[['E','Revisa el correo. Solo un minuto. Nadie lo va a notar.'],['N','Ellos sí lo notan. Siempre lo notan.'],['F','Este momento no vuelve. Quédate aquí.']],end:[['N','Gracias por esperarme...'],['F','El éxito sin ellos no habría tenido sentido.']]},
 {foe:'EL MIEDO',mid:[['E','Cuando te vayas, nadie te recordará.'],['N','No busco que me recuerden. Busco que sigan creciendo.'],['F','Eso, exactamente eso, es un legado.']],end:[['N','Las semillas están plantadas.'],['F','Solo falta él. Tu mayor miedo te espera.']]},
 {boss:[['E','Todo lo que construiste... puedo hacerlo desaparecer.'],['N','Lo construí paso a paso. Y paso a paso te voy a vencer.'],['F','¡No postergues ni un segundo más! ¡Ahora!']]}
];
DRAMA.forEach((d,i)=>{const L=LV[i];if(!L)return;if(d.foe)L.foe=d.foe;if(d.mid||d.end)L.drama={mid:d.mid,end:d.end};if(d.boss&&L.bcfg)L.bcfg.mid=d.boss});
/* ---- utilidades de encuadre ---- */
function heroLow(hx,hz,f,k){return CV([hx+Math.cos(f)*1.35+Math.cos(f+PI/2)*.55,.42+k*.08,hz+Math.sin(f)*1.35+Math.sin(f+PI/2)*.55],[hx,1.12,hz],.62)}
const pickC=(c,i)=>Array.isArray(c)?c[i%c.length]:c;
function faceCam(x,z,hy,toA,d,side,low,fov){return k=>{const dd=d-k*.2,a2=toA+PI/2;return CV([x+Math.cos(toA)*dd+Math.cos(a2)*side,hy-low+k*.05,z+Math.sin(toA)*dd+Math.sin(a2)*side],[x,hy,z],fov)}}
function dLines(lines,foe,cams,fut){
  let ie=0,in2=0,if2=0;
  return lines.map(([w,say],li)=>w==='E'?{who:foe,say,v:1,cam:pickC(cams.E,ie++),on:()=>{G.shk=Math.max(G.shk,6);sfx('roar')}}:w==='N'?{who:'N',say,cam:pickC(cams.N,in2++),on:()=>{if(li>0&&lines[li-1][0]==='E')actEmo(G.p,'resolve',2)}}:{who:'F',say,cam:pickC(cams.F,if2++),on:c=>{if(fut&&!c.fut){c.fut=fut();sfx('appear')}},tick:(dt,c)=>{if(c.fut)c.fut.a=Math.min(1,c.fut.a+dt*1.4)}});
}
function dramaMid(L,after){
  if(whenIdle(()=>dramaMid(L,after)))return;
  const p=G.p,hx=p.x/T,hz=p.y/T,f=p.an?p.an.vf:p.face;
  let da=f;const e=G.enemies.find(o=>!o.dead);if(e)da=Math.atan2(e.y/T-hz,e.x/T-hx);
  let vx=hx+Math.cos(da)*4.6,vz=hz+Math.sin(da)*4.6;
  if(vx<2||vx>G.w-2||vz<2||vz>G.h-2){da=Math.atan2(G.h/2-hz,G.w/2-hx);vx=hx+Math.cos(da)*4.6;vz=hz+Math.sin(da)*4.6}
  vx=clamp(vx,2,G.w-2);vz=clamp(vz,2,G.h-2);
  const fa=Math.atan2(vz-hz,vx-hx),F=futSpot([hx+Math.cos(fa+2.2)*1.9,hz+Math.sin(fa+2.2)*1.9],hx,hz),H=[hx,hz];
  p.faceOv=fa;
  const tF=Math.atan2(hz-F[1],hx-F[0]);
  const cams={E:[faceCam(vx,vz,3.05,fa+PI,3.7,1.15,.95,.44),k=>CV([hx-Math.cos(fa)*1.6+Math.cos(fa+PI/2)*.8,1.25,hz-Math.sin(fa)*1.6+Math.sin(fa+PI/2)*.8],[vx,2.05-k*.1,vz],.64-k*.05),faceCam(vx,vz,3.15,fa+PI,3.2,-1.2,.6,.4)],
    N:[k=>heroLow(hx,hz,fa,k),faceCam(hx,hz,1.2,fa,1.35,-.4,.22,.55)],F:[faceCam(F[0],F[1],1.22,tF,1.45,.35,.2,.55),twoShot(H,F,'F')]};
  const beats=[
    {d:2.2,on:c=>{actEmo(G.p,'shock',1.9);c.vfx={x:vx,z:vz,c:FOE_COL[L.foe]||'#5a1a7a'};c.foe={x:vx,z:vz,face:Math.atan2(hz-vz,hx-vx),k:L.foe,t:0,out:0};sfx('grow');G.shk=5},cam:k=>CV([hx+Math.cos(fa+PI*.75)*(6.5-k*3),4.2-k*3,hz+Math.sin(fa+PI*.75)*(6.5-k*3)],[vx,1+k*1.1,vz],.8)},
    {d:1.8,banner:{a:L.foe||'UN HÁBITO',b:'quiere detenerte',n:''},cam:k=>CV([vx+Math.cos(fa+PI)*(4.2-k*.5)+Math.cos(fa+PI/2)*1.2,1.05+k*.15,vz+Math.sin(fa+PI)*(4.2-k*.5)+Math.sin(fa+PI/2)*1.2],[vx,2.15,vz],.72),on:()=>{sfx('roar');G.shk=8}},
    {d:.1,banner:null}
  ].concat(dLines(L.drama.mid,L.foe||'EL HÁBITO',cams,()=>{const fu=futAt(F[0]*T,F[1]*T,Math.atan2(hz-F[1],hx-F[0]));fu.a=0;return fu}));
  beats.push({d:1.4,tick:(dt,c)=>{if(c.fut)c.fut.a=Math.max(0,c.fut.a-dt*1.5)},cam:k=>CV([vx+Math.cos(fa+PI)*5,2.2,vz+Math.sin(fa+PI)*5],[vx,1.6-k,vz],.8),on:c=>{if(c.foe)c.foe.out=1;sfx('spawn');G.shk=6}});
  beats.push({d:.9,cam:(k,prev)=>lerpCam(prev,gameCam(),k*k*(3-2*k))});
  cine(beats,()=>{G.ghost=null;after&&after()},{bars:58,drama:1});
}
function dramaEnd(L,doorBeats){
  const p=G.p,hx=p.x/T,hz=p.y/T,d=doorInfo(),fa=Math.atan2(d.z-hz,d.x-hx),F=futSpot([hx+Math.cos(fa-1.2)*1.8,hz+Math.sin(fa-1.2)*1.8],hx,hz),H=[hx,hz];
  p.faceOv=fa;
  const tF=Math.atan2(hz-F[1],hx-F[0]),tH=Math.atan2(F[1]-hz,F[0]-hx);
  const cams={N:[faceCam(hx,hz,1.2,tH,1.35,.4,.22,.55),twoShot(H,F,'N'),k=>heroLow(hx,hz,tH,k)],F:[faceCam(F[0],F[1],1.22,tF,1.45,-.35,.2,.55),twoShot(H,F,'F')],E:twoShot(H,F,'F')};
  const beats=[{d:2.4,on:()=>{p.an.pose='victory';sfx('reveal')},cam:orbitCam(hx,hz,3.4,1.2,fa+PI*.85,fa+PI*1.35,1,.78)},
    {d:1.2,on:c=>{p.an.pose=null;c.fut=futAt(F[0]*T,F[1]*T,Math.atan2(hz-F[1],hx-F[0]));c.fut.a=0;sfx('appear')},tick:(dt,c)=>{c.fut.a=Math.min(1,c.fut.a+dt)},cam:k=>CV([hx+Math.cos(fa+PI)*3.2,1.6,hz+Math.sin(fa+PI)*3.2],[(hx+F[0])/2,1,(hz+F[1])/2],.76)}]
   .concat(dLines(L.drama.end,'',cams,null));
  beats.push({d:1,tick:(dt,c)=>{if(c.fut)c.fut.a=Math.max(0,c.fut.a-dt*1.3)},cam:k=>CV([hx+Math.cos(fa+PI)*3.2,1.6+k*.8,hz+Math.sin(fa+PI)*3.2],[d.x,1,d.z],.78),on:()=>sfx('door')});
  cine(beats.concat(doorBeats),()=>{msg('¡La salida está abierta! Cruza hacia tu siguiente etapa',3.2)},{bars:52});
}
function bossDrama(e){
  const p=G.p,hx=p.x/T,hz=p.y/T,X=e.x/T,Z=e.y/T,R=e.type==='boss'?e.r/T:.5,fa=Math.atan2(Z-hz,X-hx),F=futSpot([hx-Math.cos(fa)*1.6+Math.cos(fa+PI/2)*1.4,hz-Math.sin(fa)*1.6+Math.sin(fa+PI/2)*1.4],hx,hz),H=[hx,hz];
  p.faceOv=fa;G.projs=[];
  const bh=e.type==='boss'?R*1.4:1.1;
  const tF=Math.atan2(hz-F[1],hx-F[0]);
  const cams={E:[k=>faceCam(e.x/T,e.y/T,bh+.25,fa+PI,e.type==='boss'?R*2.2+1.6:1.9,.6,bh*.5,.58)(k),k=>CV([X-Math.cos(fa)*(R*3+1.4)+Math.cos(fa+PI/2)*.8,.35+k*.15,Z-Math.sin(fa)*(R*3+1.4)+Math.sin(fa+PI/2)*.8],[X,bh+.2,Z],.7-k*.06)],
    N:[k=>heroLow(hx,hz,fa,k),faceCam(hx,hz,1.2,fa,1.35,-.4,.22,.55)],F:[faceCam(F[0],F[1],1.22,tF,1.45,.35,.2,.55),twoShot(H,F,'F')]};
  const beats=[{d:1.4,on:c=>{actEmo(G.p,'shock',1.5);c.vfx={x:X,z:Z,c:'#7a1a3a',c2:'#ff5470'};sfx('roar');G.shk=9;shockAt(e.x,e.y,1.2)},cam:k=>CV([X-Math.cos(fa)*(R*4+3)*(1-k*.3),1+k*.5,Z-Math.sin(fa)*(R*4+3)*(1-k*.3)],[X,bh,Z],.82)},
    {d:1.6,banner:{a:e.name,b:'¡Se enfurece!',n:''},cam:k=>CV([X-Math.cos(fa)*(R*3+2),.4,Z-Math.sin(fa)*(R*3+2)],[X,bh+.3,Z],.7),on:()=>sfx('grow')},{d:.1,banner:null}]
   .concat(dLines(G.L.bcfg.mid,e.name,cams,()=>{const fu=futAt(F[0]*T,F[1]*T,Math.atan2(hz-F[1],hx-F[0]));fu.a=0;return fu}));
  beats.push({d:1,tick:(dt,c)=>{if(c.fut)c.fut.a=Math.max(0,c.fut.a-dt*1.5)},cam:(k,prev)=>lerpCam(prev,gameCam(),k*k*(3-2*k)),on:()=>{sfx('roar');G.shk=8}});
  cine(beats,()=>{e.flash=.2;msg('¡'+e.name+' se enfurece! ¡No le des tregua!',2.8)},{bars:58,drama:1});
}
/* ---------------- encarnación dramática del hábito ---------------- */
const FOE_COL={'LA EVASIÓN':'#38e8ff','LAS TAREAS INÚTILES':'#ffd84a','EL ESTRÉS':'#ff3b5c','LA DUDA':'#b9a8e8','EL MIEDO':'#a060ff'};
/* tela del espectro: pliegues, tejido, runas brillantes y bordes rasgados */
let FOE_TEX=null;
function foeTex(){
  if(FOE_TEX)return FOE_TEX;const N=512,mk=()=>{const c=document.createElement('canvas');c.width=c.height=N;return c};
  const cm=mk(),x=cm.getContext('2d'),ch=mk(),h=ch.getContext('2d'),ce=mk(),e=ce.getContext('2d'),ca=mk(),a=ca.getContext('2d');
  const id=x.createImageData(N,N),ih=h.createImageData(N,N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=i/N,v=j/N,fold=.5+.5*Math.sin(u*PI*2*14+Math.sin(v*9+u*20)*1.4),weave=((i>>1)+(j>>1))%2?.04:0,n=fbm2(u*24,v*24);
    const hv=fold*.7+weave+n*.25,c=10+fold*16+n*14+weave*60,o=(j*N+i)*4;id.data[o]=c*.8;id.data[o+1]=c*.62;id.data[o+2]=c*1.05;id.data[o+3]=255;ih.data[o]=ih.data[o+1]=ih.data[o+2]=hv*255;ih.data[o+3]=255}
  x.putImageData(id,0,0);h.putImageData(ih,0,0);
  e.fillStyle='#000';e.fillRect(0,0,N,N);
  const R=rng(77);const glyph=(ctx,cx,cy,sz,w)=>{ctx.lineWidth=w;ctx.beginPath();const n=3+((R()*3)|0);let px=cx+(R()-.5)*sz,py=cy+(R()-.5)*sz;ctx.moveTo(px,py);for(let k=0;k<n;k++){px=cx+(R()-.5)*sz;py=cy+(R()-.5)*sz;ctx.lineTo(px,py)}ctx.stroke();if(R()<.5){ctx.beginPath();ctx.arc(cx,cy,sz*.22,0,PI*2);ctx.stroke()}};
  for(const [ctx,col,w] of [[e,'#fff',4],[h,'#000',5],[x,'rgba(150,120,200,.35)',3]]){ctx.strokeStyle=col;ctx.lineCap='round';const R0=rng(77);for(let k=0;k<16;k++){const cx=16+k*32,cy=N*(1-.56);const r=R;glyph(ctx,cx,cy+(k%2?8:-8),22,w)}
    ctx.beginPath();ctx.moveTo(0,N*(1-.5));ctx.lineTo(N,N*(1-.5));ctx.moveTo(0,N*(1-.62));ctx.lineTo(N,N*(1-.62));ctx.lineWidth=w*.6;ctx.stroke()}
  e.strokeStyle='rgba(255,255,255,.55)';e.lineWidth=2;for(let k=0;k<26;k++){let px=R()*N,py=N*(1-.25-R()*.6);e.beginPath();e.moveTo(px,py);for(let s=0;s<6;s++){px+=(R()-.5)*30;py+=R()*22;e.lineTo(px,py)}e.stroke()}
  a.fillStyle='#fff';a.fillRect(0,0,N,N);a.fillStyle='#000';for(let i=0;i<N;i+=10){const d=18+R()*70;a.beginPath();a.moveTo(i,0);a.lineTo(i+5,d);a.lineTo(i+10,0);a.fill();if(R()<.25){a.beginPath();a.ellipse(i+5,d+20+R()*40,3+R()*6,5+R()*10,0,0,PI*2);a.fill()}}
  const T0=c=>{const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;return t};
  const map=T0(cm);map.colorSpace=THREE.SRGBColorSpace;
  FOE_TEX={map,normal:T0(cvNormal(ch,5)),emis:T0(ce),alpha:T0(ca)};return FOE_TEX;
}
function mkFoeVis(kind){
  const col=FOE_COL[kind]||'#a060ff',g=new THREE.Group(),body=new THREE.Group();g.add(body);const FT=foeTex();
  const u={uTime:WINDU.uTime,uSp:{value:0}};
  const mCloak=new THREE.MeshPhysicalMaterial({map:FT.map,normalMap:FT.normal,normalScale:new THREE.Vector2(1.4,1.4),emissiveMap:FT.emis,emissive:lc(col),emissiveIntensity:1.6,alphaMap:FT.alpha,alphaTest:.5,side:THREE.DoubleSide,roughness:.82,sheen:1,sheenRoughness:.35,sheenColor:lc(col).multiplyScalar(.35),transparent:false});
  mCloak.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);sh.vertexShader='uniform float uTime,uSp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat fv=clamp(.42-position.y,0.,1.);transformed.xz*=1.+fv*fv*(.18+.08*sin(uTime*2.3+position.x*4.))*(1.+uSp);transformed.y+=sin(uTime*3.+atan(position.z,position.x)*5.)*.03*fv;')};
  mCloak.customProgramCacheKey=()=>'foeCloak';
  const mHood=new THREE.MeshPhysicalMaterial({map:FT.map,normalMap:FT.normal,roughness:.85,sheen:1,sheenColor:lc(col).multiplyScalar(.3),emissiveMap:FT.emis,emissive:lc(col),emissiveIntensity:.6,side:THREE.DoubleSide});
  const mMetal=new THREE.MeshPhysicalMaterial({color:0x14121a,metalness:.95,roughness:.28,clearcoat:1,clearcoatRoughness:.15,emissive:lc(col),emissiveIntensity:.08});
  const mEye=new THREE.MeshBasicMaterial({color:lc(col).multiplyScalar(3.2),toneMapped:false,transparent:true});
  const cl=new THREE.Mesh(AK.cloak,mCloak);cl.scale.set(3.1,3.4,3.1);cl.position.y=1.6;cl.castShadow=true;body.add(cl);
  const cl2=new THREE.Mesh(AK.cloak,mCloak);cl2.scale.set(2.4,2.2,2.4);cl2.position.y=2.35;cl2.rotation.y=.4;body.add(cl2);
  const head=new THREE.Group();head.position.set(-.08,3.2,0);body.add(head);
  const hd=new THREE.Mesh(AK.hood,mHood);hd.scale.setScalar(.68);hd.castShadow=true;head.add(hd);
  const fc=new THREE.Mesh(AK.sph,AK.mVoid);fc.scale.set(.3,.42,.43);fc.position.set(.36,-.04,0);head.add(fc);
  const eyes=[];for(const s of [-1,1]){const e=new THREE.Mesh(AK.sph,mEye);e.scale.set(.045,.05,.17);e.position.set(.62,.04,s*.15);e.rotation.x=-s*.6;head.add(e);eyes.push(e)}
  const jaw=new THREE.Group();jaw.position.set(.6,-.2,0);head.add(jaw);for(let i=0;i<5;i++){const t=new THREE.Mesh(AK.cone,mEye);t.scale.set(.028,.1+(i%2)*.05,.028);t.rotation.z=PI;t.position.set(0,0,-.14+i*.07);jaw.add(t)}
  for(const s of [-1,1]){const hn=new THREE.Mesh(AK.cone,mMetal);hn.scale.set(.09,.6,.09);hn.position.set(-.05,.45,s*.3);hn.rotation.set(s*.55,0,-.35);hn.castShadow=true;head.add(hn)}
  for(let i=0;i<7;i++){const a=-PI*.75+i/6*PI*1.5,c=new THREE.Mesh(AK.cone,mMetal);c.scale.set(.05,.28+(i%2)*.14,.05);c.position.set(Math.cos(a)*.38-.15,.55,Math.sin(a)*.42);c.rotation.set(Math.sin(a)*.4,0,-Math.cos(a)*.4);head.add(c)}
  for(const s of [-1,1])for(let k=0;k<3;k++){const sp=new THREE.Mesh(AK.cone,mMetal);sp.scale.set(.1,.5-k*.1,.1);sp.position.set(-.1+k*.15,2.75+k*.05,s*(.95-k*.12));sp.rotation.set(s*(.6+k*.15),0,-.2+k*.2);sp.castShadow=true;body.add(sp)}
  const core=new THREE.Mesh(AK.sph,new THREE.MeshBasicMaterial({color:lc(col).multiplyScalar(2.4),toneMapped:false}));core.scale.setScalar(.2);core.position.set(.62,2.35,0);body.add(core);
  const arms=[];for(const s of [-1,1]){const a=new THREE.Group();a.position.set(.25,2.5,s*.95);
    const up=new THREE.Mesh(AK.cyl,mHood);up.scale.set(.16,1.1,.16);up.rotation.z=-PI/2;up.position.x=.55;a.add(up);
    const el=new THREE.Group();el.position.x=1.1;a.add(el);const fo=new THREE.Mesh(AK.cyl,mMetal);fo.scale.set(.11,.8,.11);fo.rotation.z=-PI/2;fo.position.x=.4;el.add(fo);
    for(let k=-1;k<=1;k++){const f=new THREE.Mesh(AK.cone,mMetal);f.scale.set(.05,.45,.05);f.position.set(.95,0,k*.1);f.rotation.set(k*.35,0,-PI/2-.45);el.add(f)}
    const gl=new THREE.Mesh(AK.sph,mEye);gl.scale.setScalar(.06);gl.position.set(.8,0,0);el.add(gl);body.add(a);arms.push([a,s,el])}
  const shreds=[];const sg=new THREE.PlaneGeometry(.32,1.5,1,6);sg.translate(0,-.75,0);for(let i=0;i<12;i++){const a=i/12*PI*2,m=new THREE.Mesh(sg,mCloak);m.position.set(Math.cos(a)*1.05,.95,Math.sin(a)*1.05);m.rotation.y=-a;body.add(m);shreds.push([m,a])}
  const orb=[];const mo=new THREE.MeshPhysicalMaterial({color:lc(col),emissive:lc(col),emissiveIntensity:1.4,roughness:.15,clearcoat:1,transparent:true});
  for(let i=0;i<6;i++){let o;
    if(kind==='LA DUDA'){o=new THREE.Mesh(AK.qGeo,AK.mDoubt);o.scale.setScalar(1.3)}
    else if(kind==='LAS TAREAS INÚTILES'){o=new THREE.Mesh(AK.box,new THREE.MeshStandardMaterial({color:0xf4f0e6,roughness:.8,emissive:0x332a10,transparent:true}));o.scale.set(.32,.42,.012)}
    else if(kind==='LA EVASIÓN'){o=new THREE.Group();const b=new THREE.Mesh(AK.box,MT.darkMetal);b.scale.set(.2,.36,.03);o.add(b);const sc=new THREE.Mesh(AK.box,mEye);sc.scale.set(.17,.3,.005);sc.position.z=.02;o.add(sc)}
    else if(kind==='EL ESTRÉS'){o=new THREE.Mesh(new THREE.OctahedronGeometry(.18,0),mo);o.scale.set(1,2.2,1)}
    else{o=new THREE.Mesh(AK.cone,mo);o.scale.set(.1,.55,.1)}
    g.add(o);orb.push(o)}
  g.traverse(o=>{if(o.isMesh&&o.material!==mEye)o.castShadow=true});
  return{g,body,head,jaw,eyes,arms,shreds,orb,mats:[mCloak,mHood,mMetal,mEye,mo],col,u,core};
}
function syncFoe(f,dt){
  R3.foeV=R3.foeV||{};let v=R3.foeV[f.k];if(!v){v=R3.foeV[f.k]=mkFoeVis(f.k);SCENE.add(v.g)}
  for(const k in R3.foeV)R3.foeV[k].g.visible=k===f.k;
  f.t+=dt;if(f.out)f.o2=(f.o2||0)+dt;
  const b=CINE&&CINE.b[CINE.i],sp=b&&b.v?1:0;f.sp=(f.sp||0)+(sp-(f.sp||0))*Math.min(1,dt*5);v.u.uSp.value=f.sp;
  const r=clamp(f.t/1.3,0,1),re=1-Math.pow(1-r,3),o2=clamp(f.o2||0,0,1),al=1-o2,S=(.45+.55*re)*(1-o2*.5);
  v.g.position.set(f.x,-3.4*(1-re)-o2*2.5+Math.sin(tt*1.7)*.12,f.z);v.g.rotation.y=-f.face;v.g.scale.setScalar(S);
  for(const m of v.mats){if(m.transparent)m.opacity=al}
  v.body.rotation.z=Math.sin(tt*1.3)*.05-f.sp*.12;v.body.scale.y=1+Math.sin(tt*2.2)*.015;
  v.head.rotation.set(Math.sin(tt*.9)*.08,0,-.1-f.sp*(.12+Math.sin(tt*9)*.05));v.jaw.position.y=-.2-f.sp*(.2+.8*(CINE?talkLevel(CINE):Math.abs(Math.sin(tt*11))))*.05;
  f.bkT=(f.bkT==null?1.5+Math.random()*3:f.bkT)-dt;if(f.bkT<=0){f.bkP=.14;f.bkT=2+Math.random()*4}if(f.bkP>0)f.bkP-=dt;
  v.eyes.forEach(e=>e.scale.y=.05*(f.bkP>0?.2:1));v.core.scale.setScalar(.2+Math.sin(tt*4)*.03);
  v.arms.forEach(([a,s,el],i)=>{a.rotation.set(s*(.35+Math.sin(tt*2+i)*.2-f.sp*.25),s*(.95+Math.sin(tt*1.4+i)*.2),.25+Math.sin(tt*2.2+i)*.15+f.sp*.7);el.rotation.z=-.4-f.sp*.5+Math.sin(tt*3+i)*.15});
  v.shreds.forEach(([m,a],i)=>{m.rotation.x=Math.sin(tt*3+i)*.25;m.rotation.z=Math.cos(tt*2.4+i*1.3)*.2});
  v.orb.forEach((o,i)=>{const a=tt*1.2+i/v.orb.length*PI*2;o.position.set(Math.cos(a)*2.1,1.6+Math.sin(tt*2+i)*.5+i%2*.6,Math.sin(a)*2.1);o.rotation.set(tt+i,tt*1.3+i,0)});
  if(al>.05){v.g.updateMatrixWorld(true);const ep=v.head.localToWorld(TV.set(.62,.04,0));glow(ep.x,ep.y,ep.z,.6*S,v.col,.3*al);const cp=v.body.localToWorld(TV.set(.62,2.35,0));glow(cp.x,cp.y,cp.z,.8*S,v.col,.22*al);
    glow(f.x,2.6*S,f.z,5*S,v.col,.08*al);
    for(let i=0;i<4;i++){const s2=poolGet('smk',()=>new THREE.Sprite(new THREE.SpriteMaterial({map:R3.tex.smoke,color:0x150c1e,transparent:true,depthWrite:false})));const a=tt*.6+i*1.6;s2.position.set(f.x+Math.cos(a)*1.4*S,.6+((tt*.4+i*.25)%1)*1.8*S,f.z+Math.sin(a)*1.4*S);s2.scale.setScalar(2.6*S);s2.material.opacity=.55*al;s2.material.rotation=a}
    if(state==='cine'&&Math.random()<dt*14)part(f.x*T+rnd(-14,14),f.z*T+rnd(-14,14),v.col,25)}
}
/* ================= gestos: rueda con Y · 12 gestos animados y 2 de equipo =================
   Se cancelan al moverse, atacar, rodar, cubrirse, saltar o recibir daño. No se pueden usar en combate
   (enemigo a menos de 7 casillas o daño en los últimos 2 s). En línea se ven en los demás (presencia 'm');
   los de equipo se unen solos los compañeros cercanos que estén libres. */
const EMO=[
  {id:'hola',n:'Saludar',d:2.2},{id:'reverencia',n:'Reverencia',d:2.4},{id:'aplaudir',n:'Aplaudir',d:2.4},
  {id:'pulgar',n:'¡Bien!',d:2},{id:'senalar',n:'Señalar',d:2},{id:'reir',n:'Reír',d:2.6},{id:'hombros',n:'Ni idea',d:1.8},
  {id:'pensar',n:'Pensar',loop:true},{id:'sentarse',n:'Sentarse',loop:true},
  {id:'bailar',n:'Bailar',loop:true,lock:{st:'remates',n:5,t:'Haz 5 remates'}},
  {id:'fuerza',n:'Fuerza',d:2.2,lock:{st:'parry',n:10,t:'Haz 10 paradas perfectas'}},
  {id:'celebrar',n:'Celebrar',d:2.4,lock:{prog:1,t:'Completa 1 capítulo'}},
  {id:'cinco',n:'¡Choca esos cinco!',d:1.8,team:true},
  {id:'equipo',n:'¡Juntos!',d:2.6,team:true,lock:{st:'combos',n:1,t:'Haz 1 combo de equipo'}}];
const EMO_BY={};for(const E of EMO)EMO_BY[E.id]=E;
/* gesto → frase de OL_EMO ('¡Hola!','¡Por aquí!','¡Ayuda!','¡Bien hecho!','¡Vamos!','¡Gracias!') */
const EMO_TXT={hola:0,senalar:1,pulgar:3,aplaudir:3,equipo:4,celebrar:4,reverencia:5};
const EMW={open:false,sel:0,cd:0,seq:0,msg:'',msgT:0,mx:-1,my:-1};

function emoUnlocked(E){const L=E&&E.lock;if(!L)return true;if(L.st)return((SV.st&&SV.st[L.st])||0)>=L.n;if(L.prog)return Math.max(G&&G.prog||0,0)>=L.prog;return true}
function emoFight(p){if(G.time-(p.hurtAt==null?-99:p.hurtAt)<2)return true;for(const e of G.enemies){if(e.dead||e.pvp||e.spawnT>0)continue;if(hyp(e.x-p.x,e.y-p.y)<7*T)return true}return false}
/* compañeros a menos de 3 casillas: jugador 2 local y jugadores en línea visibles en tu zona */
function emoMates(p){const L=[];if(G.p2&&!G.p2.dead&&hyp(G.p2.x-p.x,G.p2.y-p.y)<3*T)L.push(G.p2);
  if(typeof OL!=='undefined')for(const R of OL.peers.values())if(R.vis&&R.q&&!R.q.dead&&hyp(R.q.x-p.x,R.q.y-p.y)<3*T)L.push(R.q);return L}
/* '' si se puede; si no, el motivo */
function emoCan(p,E,noCd){
  if(!E)return'Gesto desconocido';if(!emoUnlocked(E))return'Bloqueado · '+E.lock.t;
  if(state!=='play'||p.dead||p.downT>0||p.ult||p.hv||p.swim||p.jmp>0||p.rl>0||p.stag>0||p.sw>0||p.shield)return'Ahora no';
  if(emoFight(p))return'No en pleno combate';if(E.team&&!emoMates(p).length)return'Necesitas un compañero cerca';
  if(!noCd&&EMW.cd>0)return'Espera un momento';return''}
function emoStart(p,id,face){
  const E=EMO_BY[id];if(!E)return false;p.emo=id;p.emoT=0;p.idleV=null;p.idle=0;if(face)p.face=Math.atan2(face.y-p.y,face.x-p.x);
  if(p===G.p){EMW.cd=1;if(typeof OL!=='undefined'){OL.emo=[++EMW.seq,id];OL.wantAct=true;
      /* en una sala, los gestos con frase envían también el saludo de texto de siempre al chat */
      const tx=EMO_TXT[id];if(tx!=null&&OL.sala&&typeof olEmote==='function')olEmote(tx)}
    if(E.team&&G.p2&&!G.p2.dead&&!G.p2.emo&&hyp(G.p2.x-p.x,G.p2.y-p.y)<3*T){G.p2.emo=id;G.p2.emoT=0;G.p2.face=Math.atan2(p.y-G.p2.y,p.x-G.p2.x)}}
  return true}
function emoStop(p){if(!p.emo)return;p.emo=null;p.emoT=0;if(p===G.p&&typeof OL!=='undefined'){OL.emo=null;OL.wantAct=true}}
/* cada fotograma del jugador local: avanza, termina o se cancela con cualquier acción */
function emoTick(p,dt){
  EMW.cd=Math.max(0,EMW.cd-dt);EMW.msgT=Math.max(0,EMW.msgT-dt);
  for(const q of [p,G.p2])if(q&&q.emo){q.emoT+=dt;const E=EMO_BY[q.emo];if(!E||(!E.loop&&q.emoT>=E.d))emoStop(q)}
  if(!p.emo)return;
  const act=dn('KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyK')||pr('KeyJ','Space','KeyL','ShiftLeft','ShiftRight','KeyF','KeyI','KeyQ','KeyE','KeyR','KeyG','KeyT')||p.bufJ>0||p.bufL>0;
  const ax=typeof PAD1!=='undefined'&&PAD1.ax,pad=ax&&Math.hypot(ax[0],ax[1])>.3;
  if(act||pad||emoFight(p)&&!EMO_BY[p.emo].team)emoStop(p);
}
/* rueda: Y abre; A/D o flechas (o el ratón) eligen; J/Espacio/Enter confirman; Y/Esc/K cierran.
   Mientras está abierta el jugador se queda quieto. Devuelve true si consume la entrada. */
function emoWheel(p){
  if(!EMW.open){if(pr('KeyY')&&state==='play'&&!(p.rl>0||p.sw>0||p.jmp>0||p.spin>0||p.hv||p.ult)){const why=emoFight(p)?'No en pleno combate':'';if(why){EMW.msg=why;EMW.msgT=1.6;return false}
      EMW.open=true;EMW.sel=0;EMW.mx=UI.mx;EMW.my=UI.my;sfx('select')}return false}   /* abre con «Saludar» elegido: Y y luego J = el saludo rápido de antes */
  if(pr('KeyY','Escape','KeyK')||emoFight(p)||state!=='play'){EMW.open=false;return true}
  const n=EMO.length;
  if(pr('KeyA','ArrowLeft'))EMW.sel=(EMW.sel+n-1)%n;if(pr('KeyD','ArrowRight'))EMW.sel=(EMW.sel+1)%n;
  if(UI.mx>=0&&(UI.mx!==EMW.mx||UI.my!==EMW.my)){const dx=UI.mx-480,dy=UI.my-286;if(Math.hypot(dx,dy)>40){let a=Math.atan2(dy,dx)+PI/2;if(a<0)a+=2*PI;EMW.sel=Math.round(a/(2*PI)*n)%n}EMW.mx=UI.mx;EMW.my=UI.my}
  if(pr('KeyJ','Space','Enter')){const E=EMO[EMW.sel],why=emoCan(p,E);
    if(why){EMW.msg=why;EMW.msgT=1.6;sfx('block')}else{EMW.open=false;const m=E.team?emoMates(p)[0]:null;emoStart(p,E.id,m);sfx('select')}
    p.bufJ=0}
  p.moving=false;return true}
/* un compañero en línea hizo un gesto de equipo cerca: me uno si estoy libre */
function emoJoin(R,id){const E=EMO_BY[id],p=G&&G.p;if(!E||!E.team||!p||p.emo||EMW.open)return;
  if(!R.q||hyp(R.q.x-p.x,R.q.y-p.y)>=3*T)return;if(p.moving||emoCan(p,{...E,team:false,lock:null},true))return;emoStart(p,id,R.q)}

/* ---- dibujo de la rueda ---- */
function emoDraw(){
  if(EMW.msgT>0&&!EMW.open)txt(EMW.msg,480,300,13,'#ffd0a0','center',true);
  if(!EMW.open||!G||!G.p)return;
  const n=EMO.length,cx=480,cy=286,R=134;
  ctx.save();ctx.fillStyle='rgba(8,6,24,.62)';ctx.beginPath();ctx.arc(cx,cy,R+40,0,2*PI);ctx.fill();
  ctx.strokeStyle='rgba(255,216,74,.5)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,R+40,0,2*PI);ctx.stroke();
  for(let i=0;i<n;i++){const E=EMO[i],a=i/n*2*PI-PI/2,x=cx+Math.cos(a)*R,y=cy+Math.sin(a)*R,on=i===EMW.sel,ok=emoUnlocked(E);
    ctx.fillStyle=on?'rgba(255,216,74,.9)':E.team?'rgba(90,140,255,.45)':'rgba(255,255,255,.12)';ctx.beginPath();ctx.arc(x,y,on?30:25,0,2*PI);ctx.fill();
    txt(ok?E.n:'🔒 '+E.n,x,y+4,on?11:9.5,on?'#1a1030':ok?'#ffffff':'#9a95b8','center',false)}
  const E=EMO[EMW.sel],why=emoCan(G.p,E);
  txt(E.n,cx,cy-8,17,'#ffd84a','center',true);txt(E.team?'Gesto de equipo':E.loop?'Se mantiene hasta que te muevas':'Gesto',cx,cy+12,10,'#cfd6ff','center',false);
  txt(why||'J / Enter: usar',cx,cy+30,10.5,why?'#ffb08a':'#9fffc0','center',false);
  txt('A/D o ratón: elegir · Y/Esc: cerrar',cx,cy+R+56,10,'#dfe6ff','center',false);
  if(EMW.msgT>0)txt(EMW.msg,cx,cy+48,11,'#ffd0a0','center',true);
  ctx.restore();
}

/* ---- poses (mismo vocabulario que la actuación: aimBone y direcciones del personaje) ---- */
function emoPose(p,h,B,D){
  const E=EMO_BY[p.emo];if(!E)return;const t=p.emoT||0,k=Math.min(1,t*5)*(E.loop?1:1-sm3(E.d-.35,E.d,t)),s=Math.sin,R=h&&h.root;
  const arms=(r1,r2,l1,l2,w)=>{if(r1)aimBone(B.RightArm,B.RightForeArm,r1,w);if(r2)aimBone(B.RightForeArm,B.RightHand,r2,w);if(l1)aimBone(B.LeftArm,B.LeftForeArm,l1,w);if(l2)aimBone(B.LeftForeArm,B.LeftHand,l2,w)};
  switch(p.emo){
    case'hola':arms(D(.1,.75,.65),D(0,1,.35*s(t*9)),null,null,k);aimBone(B.Neck,B.Head,D(.4,1,.15),k*.6);break;
    case'reverencia':aimBone(B.Spine,B.Spine1,D(.8*sm3(0,.6,t)*(1-sm3(1.6,2.2,t)),1,0),k);arms(D(.55,-.65,-.15),D(-.1,.3,-.9),D(-.45,-.85,-.2),null,k);break;
    case'aplaudir':{const c=Math.abs(s(t*10));arms(D(.85,-.25,.25),D(.6,.15,-.8+.35*c),D(.85,-.25,-.25),D(.6,.15,.8-.35*c),k);break}
    case'pulgar':arms(D(.8,-.1,.4),D(.2,1,0),null,null,k);aimBone(B.Neck,B.Head,D(.3+.15*Math.max(0,s(t*6)),1,0),k);break;
    case'senalar':arms(D(1,.15,.1),D(1,.15,0),null,null,k);aimBone(B.Neck,B.Head,D(1,.2,0),k*.7);break;
    case'reir':{const b=s(t*14)*.07;aimBone(B.Spine1,B.Spine2,D(-.25,1,b),k);arms(D(.3,-.9,.3),D(.7,.2,-.6),D(.3,-.9,-.3),D(.7,.2,.6),k);aimBone(B.Neck,B.Head,D(-.35+b,1,0),k);break}
    case'hombros':arms(D(.25,-.7,.7),D(.6,.35,.55),D(.25,-.7,-.7),D(.6,.35,-.55),k);aimBone(B.Neck,B.Head,D(.2,1,.3),k);break;
    case'pensar':arms(D(.45,-.75,.35),D(.25,.9,-.45),D(.35,-.9,-.2),D(.55,.1,.75),k);aimBone(B.Neck,B.Head,D(.25,1,.18+.06*s(t*.8)),k);break;
    case'sentarse':{const w=Math.min(1,t*3);if(R)R.position.y-=.5*w;aimBone(B.LeftUpLeg,B.LeftLeg,D(1,-.05,-.14),w);aimBone(B.RightUpLeg,B.RightLeg,D(1,-.05,.14),w);
      aimBone(B.LeftLeg,B.LeftFoot,D(1,.05,-.1),w);aimBone(B.RightLeg,B.RightFoot,D(1,.05,.1),w);arms(D(-.3,-.9,.3),null,D(-.3,-.9,-.3),null,w*.8);break}
    case'bailar':{const a=s(t*6);arms(D(0,a*.9,.8),D(0,1,0),D(0,-a*.9,-.8),D(0,1,0),k);aimBone(B.Spine,B.Spine1,D(0,1,.25*s(t*3)),k);if(R)R.position.y+=Math.abs(s(t*6))*.08*k;break}
    case'fuerza':arms(D(0,.1,1),D(0,1,.1),D(0,.1,-1),D(0,1,-.1),k);aimBone(B.Spine1,B.Spine2,D(-.12,1,0),k);break;
    case'celebrar':arms(D(.1,1,.5),D(.05,1,.25),D(.1,1,-.5),D(.05,1,-.25),k);if(R)R.position.y+=Math.abs(s(t*7))*.25*k;break;
    case'cinco':{const up=sm3(0,.6,t);arms(D(.55,.4+.4*up,.25),D(.35,1,0),null,null,k);if(t>.7&&!p.emoHit){p.emoHit=true;sfx('hit');}if(t<.3)p.emoHit=false;break}
    case'equipo':{const pump=Math.max(0,s(t*5))*.35;arms(D(.2,1,.2),D(.1,1+pump,0),D(.6,-.2,-.35),D(-.2,.4,.85),k);aimBone(B.Neck,B.Head,D(.35,1,0),k);break}
  }
}
/* =====================================================================
   EL PROTAGONISTA: guardián del tiempo (diseño de la hoja de personaje)
   - Casco blanco perla con el rostro oscuro y un engranaje dorado luminoso.
   - Túnica negra con banda blanca cruzada, cinturón y ribetes dorados.
   - Faldones largos partidos (negro, forro blanco, filo dorado) que se mueven al andar.
   - Fragmentos de energía dorada en la espalda con un anillo, y suelas que brillan.
   Las piezas cuelgan de los huesos del esqueleto: siguen cualquier animación,
   también en el online. Paleta: oro, blanco perla, negro y un toque violeta.
   ===================================================================== */
const ETER={tex:{},mat:null},ETER_HK=.2;
function eterGlowMat(k){
  const key='g'+k;if(ETER.tex[key])return ETER.tex[key];
  const m=new THREE.MeshBasicMaterial({color:new THREE.Color(2.4*k,1.7*k,.55*k),toneMapped:false,side:THREE.DoubleSide});ETER.tex[key]=m;return m;
}
function eterGearTex(){
  if(ETER.tex.gear)return ETER.tex.gear;
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.translate(128,128);
  x.strokeStyle='#fff';x.fillStyle='#fff';x.lineCap='round';
  x.lineWidth=14;x.beginPath();x.arc(0,0,92,0,PI*2);x.stroke();
  for(let i=0;i<8;i++){x.save();x.rotate(i*PI/4);x.fillRect(-11,-116,22,26);x.restore()}
  x.lineWidth=10;x.beginPath();x.arc(0,0,58,0,PI*2);x.stroke();
  for(let i=0;i<8;i++){x.save();x.rotate(i*PI/4+PI/8);x.fillRect(-4,-86,8,30);x.restore()}
  x.lineWidth=12;x.beginPath();x.arc(0,0,26,0,PI*2);x.stroke();x.beginPath();x.arc(0,0,8,0,PI*2);x.fill();
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;ETER.tex.gear=t;return t;
}
/* cabeza humana a partir de una esfera unitaria (x derecha, y arriba, z delante) */
function eterHeadGeo(front){
  const key='head'+(front?1:0);if(ETER.tex[key])return ETER.tex[key];
  /* la mitad delantera lleva mucha más malla para que se vean nariz, labios y párpados */
  const HR=APL?APL.head:[120,110,24],g=front?new THREE.SphereGeometry(1,HR[0],HR[1],0,PI):new THREE.SphereGeometry(1,HR[2],HR[1],PI,PI),CL=new Float32Array(g.attributes.position.count*3),P0=g.attributes.position,UV=g.attributes.uv,sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)},ga=(u,v)=>Math.exp(-u*u-v*v);
  for(let i=0;i<P0.count;i++){const x=P0.getX(i),y=P0.getY(i),z=P0.getZ(i),ax=Math.abs(x);
    /* proporciones de una cabeza: cráneo amplio detrás, rostro plano delante, sienes,
       mandíbula angulosa y mentón estrecho; la frente se inclina hacia atrás */
    let X=x*.74,Y=y>0?y*.84:y,Z=z>0?z*.74:z*1.04;
    if(z<0)Z*=1+.06*sm(-.45,-.25,y);                                   /* occipital */
    X*=1-.08*ga(0,(y-.32)/.18)*sm(.1,.7,z);                   /* sienes */
    const jw=sm(.0,-.95,y);X*=1-.44*sm(-.42,-.98,y)-.08*jw;                       /* mandíbula hacia el mentón */
    if(z<0)Z*=1-.62*jw;else Z*=1-.1*jw;
    Z-=.14*sm(.35,1,y)*sm(0,.3,z);                                /* frente inclinada */
    if(y<-.5)Y=-.5+(y+.5)*.85;
    const fr=sm(.0,.55,z);let d=0;
    d+=.07*Math.exp(-Math.pow(x/.5,4))*ga(0,(y-.31)/.07);     /* arco de las cejas */
    d-=.11*ga((ax-.27)/.12,(y-.13)/.09);                      /* cuencas de los ojos */
    {const t=clamp((.22-y)/.42,0,1),cut=1-sm(-.2,-.27,y),wx=.06+.04*t;
     d+=(.03+.23*t*t)*Math.exp(-Math.pow(x/wx,2))*(y<.24?1:0)*cut} /* tabique y punta de la nariz */
    d+=.05*ga((ax-.11)/.045,(y+.2)/.05);                      /* aletas */
    d+=.06*ga((ax-.4)/.12,(y+.02)/.12);                       /* pómulos */
    d-=.045*ga((ax-.34)/.12,(y+.36)/.13);                     /* mejillas hundidas */
    d+=.05*Math.exp(-Math.pow(x/.17,2))*ga(0,(y+.37)/.04);    /* labio superior */
    d-=.04*Math.exp(-Math.pow(x/.2,2))*ga(0,(y+.425)/.016);   /* boca */
    d+=.05*Math.exp(-Math.pow(x/.15,2))*ga(0,(y+.47)/.04);    /* labio inferior */
    d-=.03*Math.exp(-Math.pow(x/.2,2))*ga(0,(y+.56)/.04);     /* surco bajo el labio */
    d+=.09*ga(x/.24,(y+.7)/.1);                               /* mentón */
    d*=1.3;Z+=d*fr;P0.setXYZ(i,X,Y,Z);
    /* oclusión pintada: cuencas, boca y bajo la mandíbula algo más oscuros para que el rostro se lea */
    const ao=clamp(1+2.6*Math.min(d,0)*fr-.22*sm(-.55,-.95,y)-.12*ga((ax-.12)/.08,(y+.27)/.05)*fr,.55,1);CL[i*3]=CL[i*3+1]=CL[i*3+2]=ao;
    /* proyección frontal para pintar el visor; la nuca usa el color perla del borde */
    if(z>-.05)UV.setXY(i,(x+1)/2,(y+1)/2);else UV.setXY(i,.02,.02)}
  g.setAttribute('color',new THREE.BufferAttribute(CL,3));g.computeVertexNormals();ETER.tex[key]=g;
  /* une las normales de la costura entre la mitad delantera y la trasera (sin raya visible) */
  if(ETER.tex.head1&&ETER.tex.head0&&!ETER.seam){ETER.seam=1;const a=ETER.tex.head1,b=ETER.tex.head0,NA=a.attributes.normal,NB=b.attributes.normal,HR=APL?APL.head:[120,110,24],ca=HR[0]+1,cb=HR[2]+1;
    for(let r=0;r<=HR[1];r++)for(const [ia,ib] of [[r*ca,r*cb+cb-1],[r*ca+ca-1,r*cb]]){const nx=NA.getX(ia)+NB.getX(ib),ny=NA.getY(ia)+NB.getY(ib),nz=NA.getZ(ia)+NB.getZ(ib),l=Math.hypot(nx,ny,nz)||1;NA.setXYZ(ia,nx/l,ny/l,nz/l);NB.setXYZ(ib,nx/l,ny/l,nz/l)}
    NA.needsUpdate=NB.needsUpdate=true}
  return g;
}
/* textura del rostro: 0 = color (perla, visor negro, ribete), 1 = brillo (engranaje y ribete dorados) */
function eterFaceTex(em){
  const key='face'+em;if(ETER.tex[key])return ETER.tex[key];
  const N=APL?APL.face:1024,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');
  const px=u=>(u+1)/2*N,py=v=>(1-(v+1)/2)*N;
  x.fillStyle=em?'#000':'#c4c4ce';x.fillRect(0,0,N,N);
  if(!em){const gr=x.createLinearGradient(0,0,0,N);gr.addColorStop(0,'rgba(255,255,255,.25)');gr.addColorStop(1,'rgba(120,110,150,.18)');x.fillStyle=gr;x.fillRect(0,0,N,N)}
  /* visor: óvalo desde la frente hasta bajo la nariz, más ancho arriba */
  /* el visor es la máscara del rostro: de la frente al mentón */
  const visor=()=>{x.beginPath();x.moveTo(px(0),py(.56));x.bezierCurveTo(px(.4),py(.56),px(.55),py(.3),px(.54),py(.02));
    x.bezierCurveTo(px(.53),py(-.4),px(.3),py(-.8),px(0),py(-.84));x.bezierCurveTo(px(-.3),py(-.8),px(-.53),py(-.4),px(-.54),py(.02));
    x.bezierCurveTo(px(-.55),py(.3),px(-.4),py(.56),px(0),py(.56));x.closePath()};
  if(!em){x.fillStyle='#16141d';visor();x.fill();
    const rg=x.createRadialGradient(px(-.15),py(.3),10,px(0),py(.1),N*.3);rg.addColorStop(0,'rgba(120,100,170,.35)');rg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=rg;visor();x.fill()}
  x.lineWidth=N*.018;x.strokeStyle=em?'#8a5a10':'#ffc84a';visor();x.stroke();
  /* engranaje en el centro del visor */
  x.save();x.translate(px(0),py(.14));const s=.3*N/2/116;x.scale(s,s);
  const gc=em?'#ffb636':'#ffd47a';x.strokeStyle=gc;x.fillStyle=gc;
  if(em){x.shadowColor='#ff9a1a';x.shadowBlur=30}
  x.lineWidth=14;x.beginPath();x.arc(0,0,92,0,PI*2);x.stroke();
  for(let i=0;i<8;i++){x.save();x.rotate(i*PI/4);x.fillRect(-11,-116,22,26);x.restore()}
  x.lineWidth=10;x.beginPath();x.arc(0,0,58,0,PI*2);x.stroke();
  for(let i=0;i<8;i++){x.save();x.rotate(i*PI/4+PI/8);x.fillRect(-4,-86,8,30);x.restore()}
  x.lineWidth=12;x.beginPath();x.arc(0,0,26,0,PI*2);x.stroke();x.beginPath();x.arc(0,0,8,0,PI*2);x.fill();x.restore();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;ETER.tex[key]=t;return t;
}
function eterTailTex(inner){
  const key='tail'+(inner?1:0);if(ETER.tex[key])return ETER.tex[key];
  const c=document.createElement('canvas');c.width=128;c.height=512;const x=c.getContext('2d');
  x.fillStyle='#0e0d13';x.fillRect(0,0,128,512);
  for(let i=0;i<512;i+=4){x.fillStyle='rgba(255,255,255,'+(.015+Math.random()*.02)+')';x.fillRect(0,i,128,1)}
  if(inner){x.fillStyle='#dcdce6';x.beginPath();x.moveTo(70,0);x.lineTo(128,0);x.lineTo(128,512);x.lineTo(40,512);x.closePath();x.fill()}
  x.fillStyle='#e8b84a';x.fillRect(0,0,6,512);x.fillRect(122,0,6,512);
  x.strokeStyle='#ffd06a';x.lineWidth=3;
  for(let k=0;k<3;k++){x.beginPath();let px=20+Math.random()*80,py=40+k*150;x.moveTo(px,py);for(let s=0;s<5;s++){px+=rnd(-14,14);py+=18+Math.random()*12;x.lineTo(px,py)}x.stroke()}
  /* borde inferior en picos */
  x.globalCompositeOperation='destination-out';x.beginPath();x.moveTo(0,512);[[0,470],[26,500],[46,440],[70,505],[92,455],[128,498],[128,512]].forEach(q=>x.lineTo(q[0],q[1]));x.closePath();x.fill();
  x.globalCompositeOperation='source-over';
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;ETER.tex[key]=t;return t;
}
function eterBladeGeo(len){
  const key='blade'+len;if(ETER.tex[key])return ETER.tex[key];
  const s=new THREE.Shape(),w=len*.11;
  s.moveTo(0,0);s.lineTo(w*.9,len*.28);s.lineTo(w*.35,len*.3);s.lineTo(w*1.1,len*.66);s.lineTo(w*.25,len*.62);s.lineTo(w*.55,len);s.lineTo(-w*.35,len*.55);s.lineTo(w*.15,len*.52);s.lineTo(-w*.55,len*.22);s.lineTo(-w*.1,len*.2);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:len*.02,bevelEnabled:true,bevelThickness:len*.008,bevelSize:len*.008,bevelSegments:1});g.translate(0,0,-len*.01);ETER.tex[key]=g;return g;
}
/* esquirla: hoja dentada que se afila hacia la punta (como un relámpago tallado en oro) */
function eterShardGeo(len,v){
  const key='shard'+len.toFixed(3)+'_'+v;if(ETER.tex[key])return ETER.tex[key];
  const w=len*.06,K=[[0,0,1],[.22,.035,.82],[.3,-.01,.62],[.48,.045,.6],[.56,-.02,.42],[.74,.03,.34],[.82,-.01,.2],[1,.012,0]],sh=new THREE.Shape(),sg=v%2?-1:1;
  const pt=(k,side)=>[sg*k[1]*len+side*w*k[2]*(side>0?1:.8),k[0]*len];
  sh.moveTo(...pt(K[0],1));for(let i=1;i<K.length;i++)sh.lineTo(...pt(K[i],1));for(let i=K.length-2;i>=0;i--)sh.lineTo(...pt(K[i],-1));
  const g=new THREE.ExtrudeGeometry(sh,{depth:len*.014,bevelEnabled:true,bevelThickness:len*.01,bevelSize:len*.006,bevelSegments:2,steps:1});g.translate(0,0,-len*.007);g.computeVertexNormals();ETER.tex[key]=g;return g;
}
function eterAuraTex(){
  if(ETER.tex.aura)return ETER.tex.aura;const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');
  const g=x.createRadialGradient(32,150,2,32,150,120);g.addColorStop(0,'rgba(255,240,200,.9)');g.addColorStop(.25,'rgba(255,190,80,.45)');g.addColorStop(1,'rgba(255,150,40,0)');
  x.save();x.scale(.5,1);x.translate(32,0);x.fillStyle=g;x.fillRect(-32,0,128,256);x.restore();
  const t=new THREE.CanvasTexture(c);ETER.tex.aura=t;return t;
}
function eterRuneTex(){
  if(ETER.tex.rune)return ETER.tex.rune;const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.translate(N/2,N/2);
  x.strokeStyle='#fff';x.fillStyle='#fff';x.lineWidth=2;
  for(let i=0;i<24;i++){x.save();x.rotate(i/24*PI*2);x.globalAlpha=.55+.45*((i*7)%3)/2;const k=i%4;
    if(k===0)x.fillRect(-2,-N*.49,4,N*.06);else if(k===1){x.beginPath();x.arc(0,-N*.46,3,0,PI*2);x.fill()}else if(k===2){x.beginPath();x.moveTo(-5,-N*.43);x.lineTo(0,-N*.49);x.lineTo(5,-N*.43);x.stroke()}else x.fillRect(-1,-N*.48,2,N*.05);x.restore()}
  const t=new THREE.CanvasTexture(c);ETER.tex.rune=t;return t;
}
function eterStarTex(){
  if(ETER.tex.star)return ETER.tex.star;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.15,'rgba(255,230,160,.8)');g.addColorStop(1,'rgba(255,180,60,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  x.globalCompositeOperation='lighter';x.fillStyle='rgba(255,240,200,.9)';x.fillRect(31,4,2,56);x.fillRect(4,31,56,2);
  const t=new THREE.CanvasTexture(c);ETER.tex.star=t;return t;
}
function eterRemove(h){bodyRemove(h);if(!h.eter)return;if(h.eter.hsc&&h.B.Head)h.B.Head.scale.copy(h.eter.hsc);for(const o of h.eter.parts)if(o.parent)o.parent.remove(o);h.eter=null}
/* construye las piezas con el esqueleto en su pose de reposo */
function eterBuild(h){
  eterRemove(h);const B=h.B;if(!B.Head||!B.Spine2||!B.Hips||!B.LeftUpLeg)return;
  const save=[],bones=[];h.model.traverse(o=>{if(o.isBone){bones.push(o);save.push([o.quaternion.clone(),o.position.clone()])}});
  const rs=[h.root.position.clone(),h.root.quaternion.clone(),h.root.scale.clone(),h.piv.position.clone(),h.piv.quaternion.clone()];
  h.root.position.set(0,0,0);h.root.quaternion.identity();h.root.scale.setScalar(1);h.piv.position.y=.62;h.piv.quaternion.identity();
  if(h.rest)h.rest.forEach(([b,q,p])=>{b.quaternion.copy(q);b.position.copy(p)});
  h.root.updateMatrixWorld(true);
  const P=b=>b.getWorldPosition(new V3());
  /* cuerpo atlético propio (esconde la malla del soldado) */
  const body=bodyBuild(h);
  /* con la raíz sin girar, el personaje mira hacia -Z (rotación de la raíz = -π/2 - rumbo) */
  const F=new V3(0,0,-1);
  const U=new V3(0,1,0),R=new V3().crossVectors(U,F).normalize(),Q0=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(R,U,F));
  const parts=[],pv=[];
  const put=(bone,obj,pos,rx,ry,rz)=>{obj.position.copy(pos);obj.quaternion.copy(Q0).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)));obj.updateMatrixWorld(true);bone.attach(obj);obj.traverse(c=>{if(c.isMesh){c.castShadow=true;c.frustumCulled=false}});parts.push(obj);return obj};
  const hd=P(B.Head),top=B.HeadTop_End?P(B.HeadTop_End):hd.clone().addScaledVector(U,.17),hh=top.y-hd.y,rH=clamp(hh*.6,.07,.14)*(body?.84:1),Rt=R.clone().negate();
  const sw=B.LeftArm&&B.RightArm?P(B.LeftArm).distanceTo(P(B.RightArm)):.3,dep=sw*.34;
  const pearl=new THREE.MeshPhysicalMaterial({color:lc('#e9e9f0'),roughness:.22,metalness:.08,clearcoat:1,clearcoatRoughness:.08,sheen:.4,sheenColor:new THREE.Color(.7,.7,.9)});
  const black=new THREE.MeshPhysicalMaterial({color:lc('#121118'),roughness:.55,sheen:1,sheenRoughness:.4,sheenColor:new THREE.Color(.25,.2,.35)});
  const gold=new THREE.MeshStandardMaterial({color:lc('#ffc84a'),metalness:1,roughness:.25,emissive:lc('#ff9a1a'),emissiveIntensity:.25});
  /* casco con forma de cabeza humana: cráneo, mandíbula, mentón, nariz, pómulos y labios
     esculpidos; visor oscuro con el engranaje dorado y ribete de oro (hoja de personaje) */
  const helm=new THREE.Group(),hc=hd.clone().lerp(top,.72).addScaledVector(F,rH*.04);
  const hm=new THREE.MeshPhysicalMaterial({map:eterFaceTex(0),emissiveMap:eterFaceTex(1),emissive:new THREE.Color(1,1,1),emissiveIntensity:1.1,vertexColors:true,
    roughness:.38,metalness:.05,clearcoat:.55,clearcoatRoughness:.2,sheen:.1,sheenColor:new THREE.Color(.7,.68,.9)});
  for(const fr of [1,0]){const head=new THREE.Mesh(eterHeadGeo(fr),hm);head.scale.set(rH*(body?.9:.98),rH*1.28,rH*1.08);helm.add(head)}
  put(B.Head,helm,hc);
  /* capucha y cuello */
  const nk=B.Neck?P(B.Neck):hd.clone().addScaledVector(U,-.05);
  const hood=new THREE.Mesh(new THREE.CylinderGeometry(rH*1.05,rH*1.55,rH*1.1,24,1,true,-PI*.78,PI*1.56),black);hood.material.side=THREE.DoubleSide;
  put(B.Spine2,hood,nk.clone().addScaledVector(U,rH*(body?.05:.15)).addScaledVector(F,-rH*(body?.35:.25)),0,PI,0);
  /* banda blanca cruzada y cinturón dorado */
  const s1=B.Spine1?P(B.Spine1):P(B.Spine2),s0=B.Spine?P(B.Spine):P(B.Hips);
  /* túnica y banda: con el cuerpo nuevo van pintadas sobre la malla; si no, piezas sueltas */
  if(!body){const y0=P(B.Hips).y-sw*.05;
   for(const [t0,bn,dz,tp] of [[-1.25,B.Spine1||B.Spine2,1.12,.22],[PI-1.25,B.Spine1||B.Spine2,.9,.04]]){const hgt=P(B.Spine2).y+sw*tp-y0,g=new THREE.CylinderGeometry(1,1.08,hgt,24,4,true,t0,2.5);const m=new THREE.Mesh(g,black);m.material.side=THREE.DoubleSide;m.scale.set(sw*.5,1,dep*dz);
     put(bn,m,new V3(P(B.Hips).x,y0+hgt/2,P(B.Hips).z).addScaledVector(F,dep*.02))}
   const sash=new THREE.Mesh(new THREE.BoxGeometry(sw*.2,sw*.95,.012),pearl),sashT=new THREE.Mesh(new THREE.BoxGeometry(sw*.024,sw*.95,.016),gold);
   const sg=new THREE.Group();sg.add(sash);const t1=sashT.clone();t1.position.x=sw*.1;const t2=sashT.clone();t2.position.x=-sw*.1;sg.add(t1,t2);
   const sgb=sg.clone();const tb=B.Spine1||B.Spine2,mid=s1.clone().lerp(P(B.Spine2),.3);mid.x=P(B.Hips).x;mid.z=P(B.Hips).z;put(tb,sg,mid.clone().addScaledVector(F,dep*1.2),0,0,.62);
   put(tb,sgb,mid.clone().addScaledVector(F,-dep*1.2),0,0,-.62)}
  /* cinturón dorado ceñido a la cintura, con hebilla */
  {const by=body?.805:s0.clone().lerp(P(B.Hips),.35).y,bc=body?new V3(P(B.Hips).x,by,P(B.Hips).z+.004):s0.clone().lerp(P(B.Hips),.35);
   const belt=new THREE.Mesh(new THREE.TorusGeometry(1,body?.09:.045,8,48),gold);belt.scale.set(body?.099:sw*.53,body?.069:dep*1.18,body?.12:1);
   put(B.Spine||B.Hips,belt,bc,PI/2,0,0);
   if(body){const bu=new THREE.Mesh(new THREE.BoxGeometry(.034,.026,.008),gold);put(B.Spine||B.Hips,bu,bc.clone().addScaledVector(F,.066));
     const gem=new THREE.Mesh(new THREE.CircleGeometry(.007,16),eterGlowMat(1.1));put(B.Spine||B.Hips,gem,bc.clone().addScaledVector(F,.0705))}}
  /* faldones partidos */
  const hp=P(B.Hips),kn=B.LeftLeg?P(B.LeftLeg):hp.clone().addScaledVector(U,-.3),ft=P(B.LeftFoot),len=(hp.y-ft.y)*.92;
  const tailGeo=(w)=>{const g=new THREE.PlaneGeometry(w,len,1,6);g.translate(0,-len/2,0);return g};
  const tm=(inner)=>new THREE.MeshPhysicalMaterial({map:eterTailTex(inner),side:THREE.DoubleSide,alphaTest:.5,roughness:.6,sheen:1,sheenRoughness:.45,sheenColor:new THREE.Color(.3,.25,.4)});
  const mkTail=(bone,pos,w,ry,inner,kind)=>{const pvt=new THREE.Group(),m=new THREE.Mesh(tailGeo(w),tm(inner));pvt.add(m);put(bone,pvt,pos,0,ry,0);pv.push({o:pvt,q:pvt.quaternion.clone(),kind,ph:Math.random()*6});return pvt};
  const top0=hp.clone().addScaledVector(U,body?.035:sw*.05);
  const TD=body?{b:.088,bw:.2,s:.108,sw:.1,f:.072,fx:.05,fw:.078}:{b:dep*.95,bw:sw*.95,s:sw*.36,sw:sw*.42,f:dep*.92,fx:sw*.2,fw:sw*.34};
  mkTail(B.Hips,top0.clone().addScaledVector(F,-TD.b),TD.bw,0,false,'b');
  for(const sd of [1,-1]){const up=sd>0?B.RightUpLeg:B.LeftUpLeg;if(!up)continue;
    mkTail(up,top0.clone().addScaledVector(Rt,sd*TD.s).addScaledVector(F,-.01),TD.sw,-sd*PI/2,true,'s');
    mkTail(up,top0.clone().addScaledVector(Rt,sd*TD.fx).addScaledVector(F,TD.f),TD.fw,0,true,'f')}
  /* fragmentos de energía en la espalda y anillo */
  /* esquirlas de energía: hojas de oro con filo dentado que brillan desde dentro, aura suave,
     anillo de runas que gira, chispas que suben y pequeños arcos eléctricos entre ellas */
  const bk=new THREE.Group(),gm=eterGlowMat(1),shards=[];
  const bm=new THREE.MeshStandardMaterial({color:lc('#b9852a'),metalness:1,roughness:.28,emissive:lc('#ff9a1a'),emissiveIntensity:.3});
  const cm=new THREE.MeshBasicMaterial({color:new THREE.Color(1.9,1.35,.55),toneMapped:false});
  const am=new THREE.MeshBasicMaterial({map:eterAuraTex(),color:new THREE.Color(1.15,.8,.32),transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,side:THREE.DoubleSide});
  const SL=sw*2.3;
  [[.62,-.1,0],[.5,.32,.05],[.4,.68,.1],[.33,-.52,.04],[.24,1.02,.13]].forEach(([l,a,z],i)=>{const L=l*SL,g=new THREE.Group();g.rotation.z=-a;g.position.z=-z*sw;
    g.add(new THREE.Mesh(eterShardGeo(L,i),bm));const core=new THREE.Mesh(eterShardGeo(L,i),cm);core.scale.set(.32,.96,1.9);core.position.y=L*.015;g.add(core);const au=new THREE.Mesh(new THREE.PlaneGeometry(L*.5,L*1.15),am);au.position.set(0,L*.5,-.004);g.add(au);bk.add(g);shards.push({g,L,a,ph:i*1.7})});
  const ring=new THREE.Mesh(new THREE.RingGeometry(sw*.15,sw*.185,64),new THREE.MeshBasicMaterial({map:eterRuneTex(),color:new THREE.Color(1.6,1.15,.45),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,side:THREE.DoubleSide}));
  ring.position.set(-sw*.18,sw*1.45,-sw*.05);ring.rotation.y=PI/2.4;bk.add(ring);
  const ring2=new THREE.Mesh(new THREE.TorusGeometry(sw*.19,sw*.006,6,64),gm);ring2.position.copy(ring.position);ring2.rotation.copy(ring.rotation);bk.add(ring2);
  /* chispas que flotan alrededor de las esquirlas */
  const NM=18,mp=new Float32Array(NM*3),mc=new Float32Array(NM*3),mo=[];for(let i=0;i<NM;i++){mo.push({x:rnd(-1,1)*SL*.45,y:Math.random()*SL*.9,z:rnd(-.06,.04),v:.03+Math.random()*.06,p:Math.random()*6})}
  const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(mp,3));mg.setAttribute('color',new THREE.BufferAttribute(mc,3));
  const motes=new THREE.Points(mg,new THREE.PointsMaterial({map:eterStarTex(),size:sw*.085,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));motes.frustumCulled=false;bk.add(motes);
  /* arcos eléctricos */
  const NA=3,NS=7,ap=new Float32Array(NA*NS*2*3),ag=new THREE.BufferGeometry();ag.setAttribute('position',new THREE.BufferAttribute(ap,3));
  const arcs=new THREE.LineSegments(ag,new THREE.LineBasicMaterial({color:new THREE.Color(2.2,1.8,1),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));arcs.frustumCulled=false;bk.add(arcs);
  put(B.Spine2,bk,P(B.Spine2).addScaledVector(F,body?-.11:-dep*1.35).addScaledVector(R,-sw*.1).addScaledVector(U,sw*.12),-.3,0,0);
  /* suelas y tobilleras luminosas */
  for(const fb of [B.LeftFoot,B.RightFoot]){if(!fb)continue;const fp=P(fb),sole=new THREE.Mesh(new THREE.BoxGeometry(body?.07:sw*.26,.01,body?.2:sw*.62),eterGlowMat(.8));
    put(fb,sole,new V3(fp.x,body?.004:.012,fp.z).addScaledVector(F,body?.062:sw*.12));
    if(!body){const cuff=new THREE.Mesh(new THREE.TorusGeometry(sw*.15,sw*.025,6,24),gold);put(fb,cuff,fp.clone().addScaledVector(U,sw*.08),PI/2,0,0)}}
  /* restaurar la pose */
  bones.forEach((b,i)=>{b.quaternion.copy(save[i][0]);b.position.copy(save[i][1])});
  h.root.position.copy(rs[0]);h.root.quaternion.copy(rs[1]);h.root.scale.copy(rs[2]);h.piv.position.copy(rs[3]);h.piv.quaternion.copy(rs[4]);h.root.updateMatrixWorld(true);
  h.eter={parts,pv,bk,bkq:bk.quaternion.clone(),gm,hm,bm,am,cm,shards,ring,motes,mo,arcs,arT:0,SL,helm,helmS:helm.scale.clone(),hsc:null,mats:[pearl,black,gold,hm].concat(body?bdMats():[]),t:Math.random()*9,fl:0};
}
/* cada fotograma: faldones que se abren con la velocidad, energía que late */
const EQ=new THREE.Quaternion(),EE=new THREE.Euler();
function eterTick(h,p,a,dt,o){
  const E=h.eter;if(!E)return;E.t+=dt;
  /* la cabeza original del modelo se encoge dentro del casco (el casco compensa la escala) */
  {const hb=h.B.Head;if(hb){if(!E.hset||!hb.scale.equals(E.hset))E.hsc=(E.hsc||new V3()).copy(hb.scale);hb.scale.copy(E.hsc).multiplyScalar(ETER_HK);E.hset=(E.hset||new V3()).copy(hb.scale);E.helm.scale.copy(E.helmS).multiplyScalar(1/ETER_HK)}}const spd=clamp(a.spd||0,0,1.6),run=(a.sprW||0),sw=p.sw>0||p.spin>0?1:0;
  E.fl+=((spd*.35+run*.45+sw*.25)-E.fl)*Math.min(1,dt*5);
  for(const t of E.pv){const wav=Math.sin(E.t*(4+spd*6)+t.ph)*(.04+.08*spd),f=E.fl+wav;EE.set(t.kind==='b'?f:t.kind==='s'?-.45*f:-.25*f,0,0);t.o.quaternion.copy(t.q).multiply(EQ.setFromEuler(EE))}
  EE.set(Math.sin(E.t*1.3)*.05-run*.18,0,Math.sin(E.t*.9)*.04);E.bk.quaternion.copy(E.bkq).multiply(EQ.setFromEuler(EE));
  const pw=(p.ult>0||(p.fury||0)>=100?1:0),k=.85+.2*Math.sin(E.t*3.2)+.35*pw;E.gm.color.setRGB(1.9*k,1.35*k,.45*k);if(E.hm)E.hm.emissiveIntensity=1.1*k*(1+1.5*(a.talkV||0));
  if(E.shards){
    /* las esquirlas respiran: brillo que recorre cada una, leve aleteo y aura que late */
    const ck=.85+.25*Math.sin(E.t*2.1)+.5*pw;E.cm.color.setRGB(1.9*ck,1.35*ck,.55*ck);E.bm.emissiveIntensity=.25+.15*pw;E.am.opacity=.3+.1*Math.sin(E.t*3.3+1)+.2*pw;
    for(const s of E.shards){s.g.rotation.z=-s.a+Math.sin(E.t*1.6+s.ph)*.035+run*.08}
    E.ring.rotation.z+=dt*.6;
    const mp=E.motes.geometry.attributes.position,mc=E.motes.geometry.attributes.color;
    for(let i=0;i<E.mo.length;i++){const m=E.mo[i];m.y+=m.v*dt*(1+run*2);if(m.y>E.SL*.95){m.y=0;m.x=rnd(-1,1)*E.SL*.45}
      const tw=Math.max(0,Math.sin(E.t*4+m.p))*(1-m.y/(E.SL*.95))*(.7+.5*pw);mp.setXYZ(i,m.x+Math.sin(E.t+m.p)*.01,m.y,m.z);mc.setXYZ(i,tw,tw*.8,tw*.45)}
    mp.needsUpdate=mc.needsUpdate=true;
    /* arcos: aparecen a ratos entre dos esquirlas, con un trazo quebrado */
    E.arT-=dt;if(E.arT<=0){E.arT=.05+Math.random()*.08;const ap=E.arcs.geometry.attributes.position,NS=7;let o=0;
      for(let a=0;a<3;a++){const on=Math.random()<.35+.4*pw,s1=E.shards[(Math.random()*E.shards.length)|0],s2=E.shards[(Math.random()*E.shards.length)|0];
        const p1=new V3(0,s1.L*rnd(.3,.85),0).applyEuler(s1.g.rotation).add(s1.g.position),p2=new V3(0,s2.L*rnd(.3,.85),0).applyEuler(s2.g.rotation).add(s2.g.position);
        let pr=p1.clone();for(let j=1;j<=NS;j++){const q=p1.clone().lerp(p2,j/NS);if(j<NS)q.add(new V3(rnd(-1,1),rnd(-1,1),rnd(-.4,.4)).multiplyScalar(E.SL*.035));
          if(!on){q.copy(p1);pr.copy(p1)}ap.setXYZ(o++,pr.x,pr.y,pr.z);ap.setXYZ(o++,q.x,q.y,q.z);pr=q}}
      ap.needsUpdate=true}
  }
  const vis=o.alpha==null||o.alpha>.3;for(const x of E.parts)x.visible=vis;
  if(o.alpha!=null)for(const m of E.mats){m.transparent=o.alpha<.99;m.opacity=o.alpha}
  if(G&&p===G.p&&state==='play'&&spd>.9&&Math.random()<dt*5)part(p.x+rnd(-3,3),p.y+rnd(-2,2),'#ffd06a',18);
}
/* ================= cinemáticas de combate: remates, victoria y presentación de élites =================
   Son planos de cámara sobre el juego en marcha (no detienen la partida). En línea solo se mueve tu cámara:
   no hay cámara lenta que afecte a los demás. */
const FIN={on:false,t:0,t0:0,d:1.25,v:-1,last:-1,x:0,z:0,hx:0,hz:0,a:0,n:0,eliT:0};
const finOnline=()=>!!((typeof OL!=='undefined'&&OL.sala)||(typeof coGroupN==='function'&&coGroupN()>0));

/* remate: 4 planos que nunca repiten el último */
function finStart(e){
  const p=G.p;if(!p||!e)return;
  const v=FIN.last<0?(Math.random()*4|0):(FIN.last+1+(Math.random()*3|0))%4;
  finShot(v,1.25,e.x,e.y,p.x,p.y);FIN.last=v;FIN.n++;
  if(finOnline())G.slow2=0;   /* en línea: el mundo sigue a su ritmo para todos */
}
function finShot(v,d,ex,ey,hx,hy){Object.assign(FIN,{on:true,t:0,t0:performance.now(),d,v,x:ex/T,z:ey/T,hx:hx/T,hz:hy/T,a:Math.atan2(ey-hy,ex-hx)})}

/* cámara del plano mezclada con la del juego (entra y sale suave) */
function finCam(base){
  if(!FIN.on)return base;
  FIN.t=(performance.now()-FIN.t0)/1000;if(FIN.t>=FIN.d){FIN.on=false;return base}
  const u=FIN.t/FIN.d,k=Math.min(sm3(0,.18,u),1-sm3(.78,1,u));
  const mx=(FIN.x+FIN.hx)/2,mz=(FIN.z+FIN.hz)/2,fx=Math.cos(FIN.a),fz=Math.sin(FIN.a),sx=-fz,sz=fx;
  let e,c,fov;
  switch(FIN.v){
    case 0:{const an=Math.atan2(sz,sx)+(u-.5)*1.2;e=[mx+Math.cos(an)*3.6,1.6,mz+Math.sin(an)*3.6];c=[mx,.9,mz];fov=.72;break}       /* órbita lateral */
    case 1:{e=[mx-fx*1.2,6.6-u*1.6,mz-fz*1.2];c=[mx,.6,mz];fov=.8;break}                                                          /* picado */
    case 2:{e=[FIN.hx-fx*2.6+sx*1.1,.5,FIN.hz-fz*2.6+sz*1.1];c=[FIN.x,1.4,FIN.z];fov=.75;break}                                   /* contrapicado tras el héroe */
    case 3:{const s=1.5-u*.5;e=[mx+sx*3.2*s-fx*.5,1.2,mz+sz*3.2*s-fz*.5];c=[mx+fx*.3*u,.9,mz+fz*.3*u];fov=.62;break}              /* lateral que se acerca */
    default:{e=[FIN.hx-fx*2.2+sx*1.5,1.7,FIN.hz-fz*2.2+sz*1.5];c=[FIN.x,1.05,FIN.z];fov=.68}                                       /* presentación de élite */
  }
  return lerpCam(base,{e,c,fov},k);
}

/* victoria: espada en alto unos segundos */
function vicTick(p,dt){if(p.vic!=null){p.vic+=dt;if(p.vic>3.2)p.vic=null}}

/* presentación de élite: la primera vez que una élite se acerca (8 casillas) — como mucho una cada 6 s */
function eliteTick(){
  const p=G.p;if(!p||state!=='play'||!G.enemies)return;
  for(const e of G.enemies){
    if(!e.elite||e.introd||e.dead||e.spawnT>0||e.pvp)continue;
    if(hyp(e.x-p.x,e.y-p.y)>8*T)continue;
    e.introd=true;const now=performance.now();
    if(now-FIN.eliT<6000||FIN.on)continue;
    FIN.eliT=now;e.roar=.8;finShot(4,1.1,e.x,e.y,p.x,p.y);
    banner('ÉLITE · '+String(e.name||'Enemigo').toUpperCase(),'#ff9a3c',1.6);sfxAt('roar',e.x,e.y);G.shk=Math.max(G.shk,4);
  }
}
/* rugido de la élite: pulso de tamaño */
function roarPose(e,g,dt){if(!(e.roar>0))return;e.roar=Math.max(0,e.roar-dt);g.scale.multiplyScalar(1+.18*Math.sin((1-e.roar/.8)*PI))}
/* =====================================================================
   PERSONAJES Y EQUIPO: armadura recoloreada por regiones (PBR), capa con tela,
   corona/aureola, escudo heráldico con relieve y espada con runas emisivas.
   ===================================================================== */
const lc=c=>{const a=C(c);return new THREE.Color().setRGB(a[0],a[1],a[2],THREE.SRGBColorSpace)};
const BODY_FRAG=`#include <map_fragment>
vec3 bc=diffuseColor.rgb;vec3 sg=pow(max(bc,vec3(0.)),vec3(.4545));
float ls=dot(sg,vec3(.299,.587,.114)),mxc=max(sg.r,max(sg.g,sg.b)),mnc=min(sg.r,min(sg.g,sg.b)),sat=(mxc-mnc)/(mxc+.001);
float wR=smoothstep(.55,.68,sat)*smoothstep(.12,.22,sg.r-sg.g)*smoothstep(.08,.14,mxc);
float wD=(1.-smoothstep(.13,.22,ls))*(1.-wR);
float wC=smoothstep(-.03,.02,sg.g-sg.r)*smoothstep(.02,.06,sg.g-sg.b)*(1.-wD)*(1.-wR);
float wM=smoothstep(-.02,.03,sg.b-sg.r)*(1.-smoothstep(.22,.32,sat))*(1.-wD)*(1.-wC)*(1.-wR);
float wA=clamp(1.-wD-wR-wC-wM,0.,1.)*smoothstep(.3,.45,ls);
float ll=dot(bc,vec3(.2126,.7152,.0722));
diffuseColor.rgb=bc*clamp(1.-wA-wC-wR-wD-wM,0.,1.)+uArm*clamp(ll/.334,.3,1.45)*wA+uCloth*clamp(ll/.038,.35,1.7)*wC+uAcc*clamp(ll/.043,.45,1.6)*wR+uDark*clamp(ll/.006,.5,2.2)*wD+uMetal*clamp(ll/.072,.35,1.6)*wM;`;
function mkCharMat(src,visor){
  const u={uArm:{value:new THREE.Color()},uCloth:{value:new THREE.Color()},uAcc:{value:new THREE.Color()},uDark:{value:new THREE.Color()},uMetal:{value:new THREE.Color()},uVisor:{value:new THREE.Color()},uGlow:{value:new THREE.Color()},uEm:{value:0},uGloss:{value:.12},uFlash:{value:0},uTalk:{value:0},uBlink:{value:1},uTime:WINDU.uTime};
  const m=new THREE.MeshPhysicalMaterial({map:src.map,normalMap:src.normalMap,roughness:visor?.06:.6,metalness:visor?.25:0,clearcoat:visor?1:.6,clearcoatRoughness:visor?.04:.28,sheen:visor?0:1,sheenRoughness:.5,sheenColor:new THREE.Color(.55,.55,.55),envMapIntensity:1.15});
  if(m.map)m.map.anisotropy=8;
  m.userData.u=u;m.userData.visor=visor;m.customProgramCacheKey=()=>visor?'charV2':'charB';
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);let f='uniform vec3 uArm,uCloth,uAcc,uDark,uMetal,uVisor,uGlow;uniform float uEm,uGloss,uFlash,uTalk,uBlink,uTime;\n'+sh.fragmentShader;
    if(visor)f=f.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=uVisor;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uGlow*(uEm*1.8*uBlink+uTalk*.4)+vec3(uFlash);');
    else f=f.replace('#include <map_fragment>',BODY_FRAG)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,wA);roughnessFactor=mix(roughnessFactor,.86,wC);roughnessFactor=mix(roughnessFactor,.22,wM);roughnessFactor=mix(roughnessFactor,.55,wD);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.92,wM);metalnessFactor=mix(metalnessFactor,uGloss,wA);')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uGlow*uEm*(wR*1.7+wM*.2)*(.85+.3*sin(uTime*3.))+vec3(uFlash);')
      .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=clamp(wA+wM*.8+wR*.6,0.,1.);\n#endif\n#ifdef USE_SHEEN\nmaterial.sheenColor*=(wC+wD*.5);\n#endif\n');
    sh.fragmentShader=f};
  return m;
}
function skinPal(s){const tun=s.arm||s.tun||'#2f6fdb';return{arm:lc(tun),cloth:lc(s.cloth||s.pants||mixc(tun,'#141418',.6)),acc:lc(s.acc||'#ffd84a'),dark:lc(s.dark||'#191a22'),metal:lc(s.metal||'#9aa4b4'),visor:lc(s.visor||s.eye||'#0c1018'),glow:lc(s.glow||s.acc||'#ffd84a'),em:s.em||0,gloss:s.gloss!=null?s.gloss:.12}}
/* ---------------- capa ---------------- */
let CAPE_GEO=null;const CAPE_TEX={};
function capeGeo(){if(CAPE_GEO)return CAPE_GEO;const g=new THREE.PlaneGeometry(.5,.82,8,14);g.translate(0,-.41,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const k=-p.getY(i)/.82;p.setX(i,p.getX(i)*(.8+k*.42))}g.computeVertexNormals();CAPE_GEO=g;return g}
function capeTex(s){
  const key=s.cape+'|'+(s.ctrim||'')+'|'+(s.acc||'');if(CAPE_TEX[key])return CAPE_TEX[key];
  const c=document.createElement('canvas');c.width=256;c.height=512;const x=c.getContext('2d');
  if(s.cape==='galaxy'){const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#1a0a40');g.addColorStop(.6,'#2a1470');g.addColorStop(1,'#0a2050');x.fillStyle=g;x.fillRect(0,0,256,512);for(let i=0;i<260;i++){x.fillStyle='rgba(255,255,255,'+(.3+Math.random()*.7)+')';const r=Math.random()<.08?2:1;x.fillRect(Math.random()*256,Math.random()*512,r,r)}
    for(let i=0;i<5;i++){const g2=x.createRadialGradient(Math.random()*256,Math.random()*512,0,Math.random()*256,Math.random()*512,90);g2.addColorStop(0,'rgba(125,255,234,.25)');g2.addColorStop(1,'rgba(125,255,234,0)');x.fillStyle=g2;x.fillRect(0,0,256,512)}}
  else if(s.cape==='aurora'){const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#bff8ff');g.addColorStop(.5,'#7affd8');g.addColorStop(1,'#5a7aff');x.fillStyle=g;x.fillRect(0,0,256,512)}
  else{x.fillStyle=s.cape;x.fillRect(0,0,256,512);for(let i=0;i<512;i+=3){x.fillStyle='rgba(0,0,0,'+(.04+Math.random()*.05)+')';x.fillRect(0,i,256,1)}const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'rgba(0,0,0,.25)');g.addColorStop(.25,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.18)');x.fillStyle=g;x.fillRect(0,0,256,512)}
  x.fillStyle=s.ctrim||'#ffd84a';x.fillRect(0,0,14,512);x.fillRect(242,0,14,512);x.fillRect(0,478,256,34);
  x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,470,256,4);x.fillRect(14,0,3,478);x.fillRect(239,0,3,478);
  for(let i=8;i<256;i+=24){x.beginPath();x.moveTo(i,478);x.lineTo(i+12,500);x.lineTo(i+24,478);x.fillStyle=s.ctrim||'#ffd84a';x.fill()}
  x.save();x.translate(128,120);x.globalAlpha=.9;x.strokeStyle=s.ctrim||'#ffd84a';x.lineWidth=8;x.beginPath();x.arc(0,0,46,0,PI*2);x.stroke();x.fillStyle=s.ctrim||'#ffd84a';emblem(x,(s.sh&&s.sh.em)||'gear',0,0,34,s.ctrim||'#ffd84a');x.restore();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;CAPE_TEX[key]=t;return t;
}
function mkCape(s){
  const u={uSwing:{value:0},uTime:WINDU.uTime};
  const m=new THREE.MeshPhysicalMaterial({map:capeTex(s),side:THREE.DoubleSide,roughness:.82,sheen:1,sheenRoughness:.4,sheenColor:lc(s.ctrim||'#ffffff').multiplyScalar(.45)});
  if(s.cape==='galaxy'||s.cape==='aurora'){m.emissiveMap=m.map;m.emissive=new THREE.Color(1,1,1);m.emissiveIntensity=.5}
  m.customProgramCacheKey=()=>'cape';
  m.onBeforeCompile=sh=>{sh.uniforms.uSwing=u.uSwing;sh.uniforms.uTime=u.uTime;sh.vertexShader='uniform float uSwing,uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat ck=clamp(-position.y/.82,0.,1.);transformed.z+=ck*ck*(uSwing*.55+.05)+sin(uTime*7.+ck*6.+position.x*5.)*.035*ck*(.35+uSwing);transformed.y+=ck*ck*uSwing*.16;transformed.x+=sin(uTime*4.3+ck*4.)*.02*ck*uSwing;')};
  const mesh=new THREE.Mesh(capeGeo(),m);mesh.castShadow=true;mesh.frustumCulled=false;mesh.userData.u=u;return mesh;
}
/* ---------------- accesorios de cabeza ---------------- */
function mkHat(kind,s){
  const g=new THREE.Group();
  if(kind==='crown'){const ring=new THREE.Mesh(new THREE.CylinderGeometry(.135,.145,.07,24,1,true),MT.gold);ring.material.side=THREE.DoubleSide;g.add(ring);
    const gm=new THREE.MeshPhysicalMaterial({color:lc(s.acc||'#7a3ad0'),emissive:lc(s.acc||'#7a3ad0'),emissiveIntensity:.6,roughness:.05,clearcoat:1});
    for(let i=0;i<6;i++){const a=i/6*PI*2,c=new THREE.Mesh(AK.cone,MT.gold);c.scale.set(.028,.09,.028);c.position.set(Math.cos(a)*.135,.07,Math.sin(a)*.135);g.add(c);const gem=new THREE.Mesh(AK.sph,gm);gem.scale.setScalar(.018);gem.position.set(Math.cos(a)*.142,0,Math.sin(a)*.142);g.add(gem)}
    g.traverse(o=>{if(o.isMesh)o.castShadow=true})}
  else if(kind==='halo'){const t=new THREE.Mesh(new THREE.TorusGeometry(.16,.014,10,48),new THREE.MeshBasicMaterial({color:lc(s.glow||s.acc||'#fff2a0').multiplyScalar(1.4),toneMapped:false}));t.rotation.x=PI/2;g.add(t)}
  else mkHatX(kind,s,g);
  return g;
}
/* ---------------- escudo heráldico ---------------- */
let SH_GEO=null,SH_BB=null;const SH_MAT={};
function shieldShape(){const W=.25,H=.32,s=new THREE.Shape();s.moveTo(-W,H*.78);s.quadraticCurveTo(-W,H,-W*.78,H);s.lineTo(W*.78,H);s.quadraticCurveTo(W,H,W,H*.78);s.lineTo(W,0);s.quadraticCurveTo(W*.96,-H*.62,0,-H*1.08);s.quadraticCurveTo(-W*.96,-H*.62,-W,0);s.closePath();return s}
function shieldGeo(){
  if(SH_GEO)return SH_GEO;
  const g=new THREE.ExtrudeGeometry(shieldShape(),{depth:.035,bevelEnabled:true,bevelThickness:.014,bevelSize:.016,bevelSegments:3,curveSegments:20});
  g.computeBoundingBox();const bb=g.boundingBox,p=g.attributes.position,uv=g.attributes.uv,dx=bb.max.x-bb.min.x,dy=bb.max.y-bb.min.y;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);uv.setXY(i,(x-bb.min.x)/dx,(y-bb.min.y)/dy);p.setZ(i,p.getZ(i)-.0175-x*x*1.25)}
  SH_BB=bb.clone();
  const g0=g.groups[0],g1=g.groups[1],half=g0.count/2;g.clearGroups();g.addGroup(g0.start,half,2);g.addGroup(g0.start+half,half,0);g.addGroup(g1.start,g1.count,1);
  g.computeVertexNormals();SH_GEO=g;return g;
}
function shieldPath(x,S){const bb=SH_BB,dx=bb.max.x-bb.min.x,dy=bb.max.y-bb.min.y,P=(px,py)=>[(px-bb.min.x)/dx*S,(1-(py-bb.min.y)/dy)*S];
  const W=.25,H=.32;x.beginPath();let q=P(-W,H*.78);x.moveTo(q[0],q[1]);
  const qc=(cx,cy,ex,ey)=>{const a=P(cx,cy),b=P(ex,ey);x.quadraticCurveTo(a[0],a[1],b[0],b[1])};
  qc(-W,H,-W*.78,H);q=P(W*.78,H);x.lineTo(q[0],q[1]);qc(W,H,W,H*.78);q=P(W,0);x.lineTo(q[0],q[1]);qc(W*.96,-H*.62,0,-H*1.08);qc(-W*.96,-H*.62,-W,0);x.closePath()}
function emblem(x,k,cx,cy,R,col){
  x.save();x.translate(cx,cy);x.fillStyle=col;x.strokeStyle=col;x.lineCap='round';x.lineJoin='round';
  if(k==='gear'){x.beginPath();for(let i=0;i<20;i++){const a=i/20*PI*2,r=i%2?R*.78:R;x.lineTo(Math.cos(a-.08)*r,Math.sin(a-.08)*r);x.lineTo(Math.cos(a+.08)*r,Math.sin(a+.08)*r)}x.closePath();x.fill();x.globalCompositeOperation='destination-out';x.beginPath();x.arc(0,0,R*.38,0,PI*2);x.fill();x.globalCompositeOperation='source-over';x.lineWidth=R*.1;x.beginPath();x.moveTo(-R*.2,R*.2);x.lineTo(0,-R*.25);x.lineTo(R*.2,R*.2);x.stroke()}
  else if(k==='flame'){x.beginPath();x.moveTo(0,R);x.bezierCurveTo(-R*.9,R*.7,-R*.7,-R*.1,-R*.15,-R);x.bezierCurveTo(-R*.1,-R*.4,R*.2,-R*.3,R*.25,-R*.7);x.bezierCurveTo(R*.8,-R*.2,R*.9,R*.6,0,R);x.fill()}
  else if(k==='leaf'){x.beginPath();x.moveTo(0,-R);x.bezierCurveTo(R*.9,-R*.4,R*.7,R*.6,0,R);x.bezierCurveTo(-R*.7,R*.6,-R*.9,-R*.4,0,-R);x.fill();x.globalCompositeOperation='destination-out';x.lineWidth=R*.09;x.beginPath();x.moveTo(0,-R*.8);x.lineTo(0,R*.9);for(let i=-2;i<=2;i++){x.moveTo(0,i*R*.25);x.lineTo(R*.4,i*R*.25-R*.2);x.moveTo(0,i*R*.25);x.lineTo(-R*.4,i*R*.25-R*.2)}x.stroke();x.globalCompositeOperation='source-over'}
  else if(k==='moon'){x.beginPath();x.arc(0,0,R,0,PI*2);x.fill();x.globalCompositeOperation='destination-out';x.beginPath();x.arc(R*.38,-R*.2,R*.85,0,PI*2);x.fill();x.globalCompositeOperation='source-over'}
  else if(k==='circuit'||k==='code'){x.lineWidth=R*.12;if(k==='code'){x.beginPath();x.moveTo(-R*.4,-R*.6);x.lineTo(-R,0);x.lineTo(-R*.4,R*.6);x.moveTo(R*.4,-R*.6);x.lineTo(R,0);x.lineTo(R*.4,R*.6);x.moveTo(R*.2,-R*.8);x.lineTo(-R*.2,R*.8);x.stroke()}
    else{for(const [a,b,c2] of [[-R,-R*.5,R*.2],[-R,R*.5,-R*.2],[-R*.2,-R,-R*.4]]){x.beginPath();x.moveTo(a,b);x.lineTo(c2,b);x.lineTo(c2+R*.4,b*.3);x.lineTo(R,b*.3);x.stroke();x.beginPath();x.arc(a,b,R*.12,0,PI*2);x.fill()}x.beginPath();x.arc(R*.1,R*.1,R*.3,0,PI*2);x.fill()}}
  else if(k==='coin'){x.lineWidth=R*.14;x.beginPath();x.arc(0,0,R,0,PI*2);x.stroke();x.font='bold '+(R*1.3|0)+'px Georgia';x.textAlign='center';x.textBaseline='middle';x.fillText('$',0,R*.08)}
  else if(k==='star'){x.beginPath();for(let i=0;i<10;i++){const a=i/10*PI*2-PI/2,r=i%2?R*.42:R;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.closePath();x.fill()}
  else if(k==='wave'){x.lineWidth=R*.16;for(let j=-1;j<=1;j++){x.beginPath();for(let i=0;i<=24;i++){const t=i/24*2-1;x.lineTo(t*R,j*R*.45+Math.sin(t*PI*2)*R*.18)}x.stroke()}}
  else if(k==='sun'){x.beginPath();x.arc(0,0,R*.5,0,PI*2);x.fill();x.lineWidth=R*.12;for(let i=0;i<12;i++){const a=i/12*PI*2;x.beginPath();x.moveTo(Math.cos(a)*R*.66,Math.sin(a)*R*.66);x.lineTo(Math.cos(a)*R,Math.sin(a)*R);x.stroke()}}
  x.restore();
}
function cvNormal(hc,str){const n=hc.width,x=hc.getContext('2d'),d=x.getImageData(0,0,n,n).data,o=document.createElement('canvas');o.width=o.height=n;const ox=o.getContext('2d'),im=ox.createImageData(n,n);
  const H=(i,j)=>d[((Math.min(n-1,Math.max(0,j)))*n+Math.min(n-1,Math.max(0,i)))*4]/255;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const nx=(H(i-1,j)-H(i+1,j))*str,ny=(H(i,j-1)-H(i,j+1))*str,k=Math.hypot(nx,ny,1),q=(j*n+i)*4;im.data[q]=(nx/k*.5+.5)*255;im.data[q+1]=(ny/k*.5+.5)*255;im.data[q+2]=(1/k*.5+.5)*255;im.data[q+3]=255}
  ox.putImageData(im,0,0);return o}
function shieldMats(sh){
  const key=JSON.stringify(sh);if(SH_MAT[key])return SH_MAT[key];shieldGeo();
  const S=512,mk2=()=>{const c=document.createElement('canvas');c.width=c.height=S;return c};
  const cc=mk2(),x=cc.getContext('2d'),hc=mk2(),hx=hc.getContext('2d'),oc=mk2(),ox=oc.getContext('2d');
  x.fillStyle=sh.f1;x.fillRect(0,0,S,S);x.save();shieldPath(x,S);x.clip();
  x.fillStyle=sh.f2;x.beginPath();x.moveTo(S/2,S*.18);x.lineTo(S,S*.62);x.lineTo(S,S);x.lineTo(S/2,S);x.closePath();x.fill();x.beginPath();x.moveTo(S/2,S*.18);x.lineTo(0,S*.62);x.lineTo(0,S);x.lineTo(S/2,S);x.globalAlpha=.0;x.fill();x.globalAlpha=1;
  for(let i=0;i<4000;i++){x.fillStyle='rgba('+(Math.random()<.5?'0,0,0':'255,255,255')+','+(Math.random()*.05)+')';x.fillRect(Math.random()*S,Math.random()*S,2,2)}
  x.restore();
  hx.fillStyle='#303030';hx.fillRect(0,0,S,S);for(let i=0;i<3000;i++){hx.fillStyle='rgba(255,255,255,'+(Math.random()*.06)+')';hx.fillRect(Math.random()*S,Math.random()*S,3,3)}
  ox.fillStyle='rgb(255,150,0)';ox.fillRect(0,0,S,S);
  const trim=(ctx2,col,w)=>{ctx2.save();ctx2.lineWidth=w;ctx2.strokeStyle=col;ctx2.translate(S/2,S/2);ctx2.scale(.9,.9);ctx2.translate(-S/2,-S/2);shieldPath(ctx2,S);ctx2.stroke();ctx2.restore()};
  trim(x,sh.trim,30);trim(hx,'#e0e0e0',30);trim(ox,'rgb(255,70,255)',30);
  x.save();shieldPath(x,S);x.lineWidth=18;x.strokeStyle=sh.trim;x.stroke();x.restore();
  const ex=S/2,ey=S*.44,R=S*.2;
  x.save();x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=10;x.shadowOffsetY=4;emblem(x,sh.em,ex,ey,R,sh.ec);x.restore();
  emblem(hx,sh.em,ex,ey,R,'#c8c8c8');emblem(ox,sh.em,ex,ey,R,sh.ec===sh.trim||/^#f|^#e|^#d/.test(sh.ec)?'rgb(255,80,255)':'rgb(255,110,40)');
  for(let i=0;i<14;i++){const t=i/14;const pts=[[.12+t*.76,.08]];for(const [u,v] of pts){x.fillStyle=sh.trim;x.beginPath();x.arc(u*S,v*S,6,0,PI*2);x.fill();hx.fillStyle='#fff';hx.beginPath();hx.arc(u*S,v*S,6,0,PI*2);hx.fill()}}
  const T0=c=>{const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t};
  const map=T0(cc);map.colorSpace=THREE.SRGBColorSpace;const nrm=T0(cvNormal(hc,6)),orm=T0(oc);
  const front=new THREE.MeshPhysicalMaterial({map,normalMap:nrm,roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1,clearcoat:.5,clearcoatRoughness:.3,envMapIntensity:1.2});
  const rim=new THREE.MeshStandardMaterial({color:lc(sh.trim),metalness:1,roughness:.25});
  const back=new THREE.MeshStandardMaterial({map:R3.tex.wood,color:0x6a4a30,roughness:.8});
  return SH_MAT[key]=[front,rim,back];
}
/* ---------------- espada ---------------- */
const SWV={steel:{c:'#e2e7ef',m:1,r:.16,rune:'#7ad0ff',ri:.55,edge:.15,hilt:'#3a2418',guard:'#b8c2d0'},gold:{c:'#ffd27a',m:1,r:.2,rune:'#fff2a0',ri:.8,edge:.2,hilt:'#5a1a20',guard:'#ffd84a'},obsidian:{c:'#16161c',m:.9,r:.1,rune:'#ff2a4a',ri:1.5,edge:.5,hilt:'#141418',guard:'#3a3a46'},
  neon:{c:'#1c2a32',m:.9,r:.18,rune:'#2cf2a3',ri:2.1,edge:1.3,hilt:'#0a1412',guard:'#2a3a40'},crystal:{c:'#cfe8ff',m:.15,r:.04,rune:'#7dffea',ri:1.3,edge:.9,hilt:'#1a1040',guard:'#c8c0ff'}};
const SW_MAT={};
function swordMats(kind,runeCol){
  const v=SWV[kind]||SWV.steel,rc=runeCol||v.rune,key=kind+rc;if(SW_MAT[key])return SW_MAT[key];
  const u={uRune:{value:lc(rc)},uRI:{value:v.ri},uEdge:{value:v.edge},uBB:{value:new THREE.Vector4(0,1,0,.05)},uAx:{value:0},uTime:WINDU.uTime};
  const blade=new THREE.MeshPhysicalMaterial({color:lc(v.c),metalness:v.m,roughness:v.r,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.6,transparent:kind==='crystal',opacity:kind==='crystal'?.82:1,iridescence:kind==='crystal'?1:0});
  blade.userData.u=u;blade.customProgramCacheKey=()=>'blade';
  blade.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
    sh.vertexShader='varying vec3 vOP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');
    sh.fragmentShader='varying vec3 vOP;uniform vec3 uRune;uniform float uRI,uEdge,uAx,uTime;uniform vec4 uBB;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
float bt=clamp((uBB.y-vOP.y)/(uBB.y-uBB.x),0.,1.);float bw=(uAx<.5?vOP.x:vOP.z)-uBB.z;float aw=abs(bw)/uBB.w;
float cel=floor(bt*28.);float gl=step(.42,fract(sin(cel*91.7+floor(bw/uBB.w*3.)*13.1)*43758.5));float rowm=step(.18,fract(bt*28.))*step(fract(bt*28.),.82);
float rune=(1.-smoothstep(.16,.28,aw))*gl*rowm*step(.2,bt)*step(bt,.9);float edg=smoothstep(.7,1.,aw)*step(.18,bt);
totalEmissiveRadiance+=uRune*(rune*uRI*(.7+.4*sin(uTime*2.6-bt*14.))+edg*uEdge);`)};
  const hilt=new THREE.MeshStandardMaterial({color:lc(v.hilt),roughness:.7,metalness:.1});
  const guard=new THREE.MeshStandardMaterial({color:lc(v.guard),roughness:.25,metalness:1});
  const gem=new THREE.MeshPhysicalMaterial({color:lc(rc),emissive:lc(rc),emissiveIntensity:1.6,roughness:.05,clearcoat:1});
  return SW_MAT[key]={blade,hilt,guard,gem,u};
}
function applySword(h,s){
  if(!h.swordModel)return;const M=swordMats(s.sw||'steel',s.swc);
  h.swordModel.traverse(o=>{if(!o.isMesh)return;const n=o.name||'';
    if(n.indexOf('Blade')>=0){if(!o.userData.bb){o.geometry.computeBoundingBox();const b=o.geometry.boundingBox,ex=b.max.x-b.min.x,ez=b.max.z-b.min.z;o.userData.bb=ex>=ez?[b.min.y,b.max.y,(b.max.x+b.min.x)/2,ex/2,0]:[b.min.y,b.max.y,(b.max.z+b.min.z)/2,ez/2,1]}
      const bb=o.userData.bb;M.u.uBB.value.set(bb[0],bb[1],bb[2],bb[3]);M.u.uAx.value=bb[4];o.material=M.blade}
    else if(n.indexOf('Hilt')>=0)o.material=M.hilt;else if(n.indexOf('Gem')>=0)o.material=M.gem;else o.material=M.guard});
}
/* ---------------- aplicar skin completa ---------------- */
const DEF_SH={f1:'#3a4a6a',f2:'#d8d0b8',trim:'#b8a060',em:'gear',ec:'#ffffff'};
function applySkinGear(h,s){
  const P=skinPal(s);
  for(const m of h.mats){const u=m.userData.u;if(!u)continue;u.uArm.value.copy(P.arm);u.uCloth.value.copy(P.cloth);u.uAcc.value.copy(P.acc);u.uDark.value.copy(P.dark);u.uMetal.value.copy(P.metal);u.uVisor.value.copy(P.visor);u.uGlow.value.copy(P.glow);u.uEm.value=P.em;u.uGloss.value=P.gloss}
  applySword(h,s);
  const sh=s.sh||DEF_SH;
  h.shMesh.material=shieldMats(sh);
  if(h.cape){h.cape.parent&&h.cape.parent.remove(h.cape);h.cape=null}
  if(s.cape){h.cape=mkCape(s);SCENE_OF(h).add(h.cape)}
  if(h.hat){h.hat.parent&&h.hat.parent.remove(h.hat);h.hat=null}
  if(s.hat&&s.hat!=='visor'){h.hat=mkHat(s.hat,s);SCENE_OF(h).add(h.hat)}
  if(s.eter)eterBuild(h);else eterRemove(h);
}
const SCENE_OF=h=>(h.root.parent&&h.root.parent.isScene?h.root.parent:(h.sc||SCENE));
/* ================= detección de hardware: punto de partida del modo AUTOMÁTICO =================
   Lee el nombre real de la GPU (si el navegador lo da), la memoria y los núcleos, y elige el preset con el
   que empieza el juego. Después la calidad se sigue ajustando sola con los fotogramas reales: esto solo evita
   empezar demasiado alto en un portátil modesto o demasiado bajo en un equipo para juegos.
   En iPad/iPhone manda el perfil propio de Apple (APL), que ya existía. */
const HW={gpu:'',tier:'',why:''};
const HW_ORD=['baja','media','alta','ultra'];
/* devuelve [preset, motivo] */
function gpuTier(r,mem,cores,mobile){
  const s=String(r||'').toLowerCase();let t,why;
  if(/swiftshader|llvmpipe|softpipe|software|basic render/.test(s)){t='baja';why='sin aceleración gráfica'}
  else if(/rtx\s*(30[7-9]0|40[7-9]0|50[7-9]0)|rx\s*(68|69|78|79|90)\d0/.test(s)){t='ultra';why='GPU dedicada de gama alta'}
  else if(/adreno[^0-9]*([1-5]\d\d|6[0-3]\d)\b|mali-(t|4)|mali-g(3|5)\d\b|powervr|sgx/.test(s)){t='baja';why='GPU de móvil básica'}
  else if(/adreno[^0-9]*(6[4-9]\d|7\d\d|8\d\d)\b|mali-g(7\d|[6-9]\d\d)\b|xclipse|immortalis/.test(s)){t='media';why='GPU de móvil potente'}
  else if(/geforce|nvidia|quadro|rtx|gtx|radeon\s*(rx|pro)|\brx\s*\d{3,4}|intel.*arc|apple m\d/.test(s)){t='alta';why='GPU dedicada'}
  else if(/intel|radeon(\(tm\))?\s*(graphics|vega)|vega\s*\d+\s*graphics/.test(s)){t='media';why='GPU integrada'}
  else{t='alta';why='GPU no identificada (el navegador la oculta)'}
  const cap=i=>{const j=HW_ORD.indexOf(t);if(j>i)t=HW_ORD[i]};
  if(mem&&mem<=2){cap(0);why+=' · poca memoria'}else if(mem&&mem<=4){cap(1);why+=' · memoria justa'}
  if(cores&&cores<=2){cap(1);why+=' · pocos núcleos'}
  if(mobile){cap(1);why+=' · móvil'}
  return[t,why];
}
function hwApply(){
  try{const gl=RN.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');HW.gpu=String(ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)||'')}catch(e){HW.gpu=''}
  const mobile=!APL&&/android|mobile/i.test(navigator.userAgent||'');
  const r=gpuTier(HW.gpu,navigator.deviceMemory,navigator.hardwareConcurrency,mobile);HW.tier=r[0];HW.why=r[1];
  if(!APL&&(SV.opt.q||'auto')==='auto')QL.lvl=HW.tier;
}
/* =====================================================================
   CINEMÁTICAS INTERACTIVAS
   - Pulsaciones a tiempo (QTE): pulsar, machacar o mantener un botón, con cámara lenta.
   - Decisiones en los diálogos con consecuencias (bendición del capítulo, tu sueño).
   - Caminar y hablar: tu yo del futuro camina contigo mientras tú controlas al héroe.
   - Saltar escenas manteniendo pulsado (ya no se salta sin querer) y avance automático.
   Funciona con teclado, mando y controles táctiles. Fallar nunca te mata: solo cambia
   lo que pasa después.
   ===================================================================== */
const IC_KEYS={attack:['KeyJ','Space'],shield:['KeyK'],roll:['ShiftLeft','ShiftRight','KeyL'],jump:['KeyF'],interact:['Enter'],heavy:['KeyI']};
const IC_KB={attack:'J',shield:'K',roll:'SHIFT',jump:'F',interact:'ENTER',heavy:'I'};
const IC_NAME={attack:'ATACAR',shield:'ESCUDO',roll:'RODAR',jump:'SALTAR',interact:'ACCIÓN',heavy:'GOLPE'};
const IC={tp:{},th:{}};
function icDev(){const k=(KLAST&&KLAST.t)||-1e9,pd=PAD.on?(PAD.lastT||0):-1e9,tc=(typeof TCH!=='undefined'&&TCH.last)||-1e9;if(tc>k&&tc>=pd)return 'touch';if(pd>k)return 'pad';return 'kb'}
function icPadLab(act){try{const g=padList()[0];if(!g)return null;const i=padMap()[act];return i==null?null:padLabels(g,'p1')[i]}catch(e){return null}}
function icGlyph(act){const d=icDev();if(d==='pad')return icPadLab(act)||'Ⓐ';if(d==='touch')return IC_NAME[act]||'TOCA';return IC_KB[act]||'ENTER'}
function icHit(act){return (IC_KEYS[act]||[]).some(k=>press[k])||!!(PAD1.v&&PAD1.v[act]&&!(PAD1.prevV&&PAD1.prevV[act]))||!!IC.tp[act]}
function icHeld(act){return (IC_KEYS[act]||[]).some(k=>keys[k])||!!(PAD1.v&&PAD1.v[act])||!!IC.th[act]}
function icDifK(){return {facil:1.45,normal:1,dificil:.85,imposible:.72}[DIF]||1}
function icInsert(c,beats){if(beats&&beats.length)c.b.splice(c.i+1,0,...beats)}
function icSpeaking(){try{return !!(window.speechSynthesis&&speechSynthesis.speaking)}catch(e){return false}}

/* ---------------- motor: se llama desde cineUpdate ---------------- */
function icBeat(c,b,rdt){
  if(b.qte)return icQte(c,b,rdt);
  if(b.choice)return icChoice(c,b,rdt);
  return false;
}
function icQte(c,b,rdt){
  const q=b.qte;if(!c.q||c.q.b!==b)c.q={b,t:0,n:0,h:0,res:null,rt:0,flash:0};const Q=c.q;
  Q.flash=Math.max(0,Q.flash-rdt*4);
  if(Q.res){Q.rt+=rdt;c.ts=Math.min(1,(c.ts||1)+rdt*2.5);c.qslow=Math.max(0,(c.qslow||0)-rdt*2);if(Q.rt>=(q.after||.55)){c.q=null;cineNext()}IC.tp={};return true}
  Q.t+=rdt;c.ts=q.slow||.3;c.qslow=.55;
  const win=(q.win||1.2)*(q.kind==='mash'?Math.sqrt(icDifK()):icDifK()),kind=q.kind||'tap';Q.win=win;
  let ok=false;
  if(kind==='tap')ok=icHit(q.act);
  else if(kind==='mash'){if(icHit(q.act)){Q.n++;Q.flash=1;sfx('select');if(q.onHit)q.onHit(c,Q.n)}ok=Q.n>=(q.need||8)}
  else if(kind==='hold'){if(icHeld(q.act))Q.h+=rdt;else Q.h=Math.max(0,Q.h-rdt*.6);ok=Q.h>=(q.need||1.2)}
  if(q.tick)q.tick(rdt,c,Q);
  if(ok||Q.t>=win){Q.res=ok?'ok':'fail';Q.rt=0;c.ts=1;c.qslow=0;sfx(ok?'parry':'deny');if(SV.opt.shake)G.shk=Math.max(G.shk,ok?5:8);
    const nb=ok?(q.ok&&q.ok(c)):(q.fail&&q.fail(c));icInsert(c,nb);G.icStat=G.icStat||{ok:0,n:0};G.icStat.n++;if(ok)G.icStat.ok++}
  IC.tp={};return true;
}
function icChoice(c,b,rdt){
  const C=b.choice;if(!c.ch||c.ch.b!==b)c.ch={b,sel:C.def||0,t:0,done:false};const S=c.ch;S.t+=rdt;
  if(S.done)return true;
  const n=C.opts.length,ready=!c.full||c.n>=c.full.length;
  if(!ready){if(pr('Enter','Space','KeyJ'))c.n=c.full.length;return true}
  if(pr('ArrowUp','KeyW')){S.sel=(S.sel+n-1)%n;sfx('select')}
  if(pr('ArrowDown','KeyS')){S.sel=(S.sel+1)%n;sfx('select')}
  for(let i=0;i<n;i++)if(pr('Digit'+(i+1),'Numpad'+(i+1))){icPick(c,i);return true}
  if(S.t>.35&&pr('Enter','Space','KeyJ'))icPick(c,S.sel);
  return true;
}
function icPick(c,i){
  const S=c&&c.ch;if(!S||S.done||!CINE||CINE!==c)return;const b=S.b,o=b.choice.opts[i];if(!o)return;
  S.done=true;S.sel=i;sfx('get');if(o.on)o.on(c,false);icInsert(c,o.beats);cineNext();
}
/* saltar la escena: hay que mantener ESC / Ⓑ / el botón SALTAR */
function icSkipTick(c,rdt){
  if(!c.skip)return false;
  const tch=typeof TCH!=='undefined'?TCH:{},held=!!keys.Escape||!!tch.skipHeld;
  if(pr('Escape')||tch.skipTap){c.skipHint=2.6;tch.skipTap=false}
  c.skipHint=Math.max(0,(c.skipHint||0)-rdt);
  const now=performance.now();if(held){if(!c.skip0)c.skip0=now;c.skipH=(now-c.skip0)/1000}else{c.skip0=0;c.skipH=Math.max(0,(c.skipH||0)-rdt*3)}
  return c.skipH>=.65;
}
/* al saltar: las decisiones pendientes toman su opción por defecto (sin diálogo) */
function icSkip(c){
  for(let i=Math.max(0,c.i);i<c.b.length;i++){const b=c.b[i];if(!b.choice)continue;if(c.ch&&c.ch.b===b&&c.ch.done)continue;const o=b.choice.opts[b.choice.def||0];if(o&&o.on)o.on(c,true)}
}
function icAuto(c,rdt){
  if(!SV.opt.autoAv||!c.full||c.n<c.full.length)return false;
  c.wait=(c.wait||0)+rdt;return c.wait>Math.max(1.7,c.full.length*.052)&&!icSpeaking()&&!STU.rec;
}

/* ---------------- dibujo ---------------- */
function icRing(x,y,r,k,col,w){ctx.strokeStyle=col;ctx.lineWidth=w||4;ctx.beginPath();ctx.arc(x,y,r,-PI/2,-PI/2+PI*2*clamp(k,0,1));ctx.stroke()}
function icDraw(c){
  ctx.setTransform(GCS,0,0,GCS,0,0);
  const b=c.b[c.i];if(!b)return;
  if(b.qte&&c.q&&c.q.b===b){
    const q=b.qte,Q=c.q,X=480,Y=q.y||388,kind=q.kind||'tap',dev=icDev(),gl=icGlyph(q.act),R=dev==='touch'?54:42;
    if(Q.res){const a=clamp(1-(Q.rt-.25)/.3,0,1);ctx.globalAlpha=a;txt(Q.res==='ok'?(q.okTxt||'¡PERFECTO!'):(q.failTxt||'¡FALLASTE!'),X,Y,34,Q.res==='ok'?'#fff2a0':'#ff8aa0','center',true,FSER);ctx.globalAlpha=1;return}
    const pulse=1+.06*Math.sin(tt*14)+Q.flash*.12,left=1-Q.t/Q.win;
    ctx.save();ctx.translate(X,Y);ctx.scale(pulse,pulse);
    ctx.fillStyle='rgba(8,10,30,.78)';ctx.beginPath();ctx.arc(0,0,R,0,PI*2);ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.25)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,R+8,0,PI*2);ctx.stroke();
    icRing(0,0,R+8,left,left<.3?'#ff7a7a':'#ffe27a',5);
    if(kind==='mash')icRing(0,0,R-6,Q.n/(q.need||8),'#7dffb0',6);
    if(kind==='hold')icRing(0,0,R-6,Q.h/(q.need||1.2),'#7dffb0',6);
    txt(gl,0,1,gl.length>3?(gl.length>6?13:17):30,'#ffffff','center',true,FNT);
    ctx.restore();
    txt(q.txt||'¡AHORA!',X,Y-R-30,24,'#ffe9a0','center',true,FSER);
    txt(kind==='mash'?(dev==='touch'?'Toca muchas veces':'¡Pulsa '+gl+' muchas veces!'):kind==='hold'?(dev==='touch'?'Mantén el dedo en el círculo':'Mantén '+gl):(dev==='touch'?'Toca el círculo':'Pulsa '+gl),X,Y+R+26,13,'#dfe6ff','center',false);
    IC.btn={x:X,y:Y,r:R+14,act:q.act,kind};return;
  }
  IC.btn=null;
  if(b.choice&&c.ch&&c.ch.b===b&&!c.ch.done&&(!c.full||c.n>=c.full.length)){
    const C=b.choice,n=C.opts.length,h=n>2?44:48,y0=c.full?Math.min(300,(474-Math.max(0,G.bars-40)*.4)-(wrap(c.full,700,19).length-1)*25-96-n*(h+8)):250,base=UI.btns.length;
    UI.sel=base+c.ch.sel;
    C.opts.forEach((o,i)=>uiBtn('',270,y0+i*(h+8),420,h,()=>icPick(c,i),{draw:(x,y,w,hh,sel)=>{
      txt((i+1)+'',x+20,y+hh/2+1,13,'#9fb4ff','center',false);
      txt(o.t,x+40,y+(o.d?hh/2-7:hh/2+1),16,sel?'#ffffff':'#dfe6ff','left',true);
      if(o.d)txt(o.d,x+40,y+hh/2+11,11,sel?'#ffe9a0':'#9fb4ff','left',false)}}));
    const dev=icDev();txt(dev==='touch'?'Toca una opción':dev==='pad'?'Stick para elegir · '+(icPadLab('interact')||'Ⓐ')+' para confirmar':'↑ ↓ o 1-'+n+' para elegir · ENTER para confirmar',480,y0-14,11,'rgba(255,255,255,.7)','center',false);
  }
}
/* indicaciones de la esquina: avanzar / mantener para saltar (según el dispositivo) */
function icHint(c){
  if(!c.skip){IC.skipBtn=null;return}const dev=icDev(),b=c.b[c.i]||{},ba=clamp((G.bars-20)/12,0,1);
  const adv=b.qte||b.choice?'':dev==='touch'?'Toca para avanzar':dev==='pad'?(icPadLab('interact')||'Ⓐ')+': avanzar':'ENTER: avanzar';
  const sk=dev==='touch'?'':dev==='pad'?'mantén Ⓑ: saltar':'mantén ESC: saltar';
  const s=[adv,sk].filter(Boolean).join('   ·   ');if(s&&ba>0)txt(s,dev==='touch'?836:944,31,11,'rgba(255,255,255,'+((c.skipHint>0?.95:.55)*ba).toFixed(2)+')','right',false);
  if(dev==='touch'){const x=892,y=16,w=60,h=28;rr(x,y,w,h,8);ctx.fillStyle='rgba(8,10,30,.6)';ctx.fill();ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=1;ctx.stroke();txt('SALTAR',x+w/2,y+h/2+1,11,'#fff','center',false);IC.skipBtn={x,y,w,h}}else IC.skipBtn=null;
  if(c.skipH>0){const x=dev==='touch'?868:(944-ctx.measureText(s).width-18),y=31;icRing(x,y,8,c.skipH/.65,'#ffe27a',3)}
  if(c.skipHint>0&&c.skipH<=0)txt(dev==='touch'?'Mantén SALTAR para saltar la escena':'Mantén pulsado para saltar la escena',944,48,11,'#ffe9a0','right',false);
}

/* ---------------- 1) PARADA DEL JEFE (en la presentación de cada jefe) ---------------- */
function icBossParry(beats,e){
  const imp=e.type==='imp',hx=G.p.x/T,hz=G.p.y/T,X=e.x/T,Z=e.y/T,ta=Math.atan2(Z-hz,X-hx),bh=imp?1:Math.max(1,(e.r/T)*1.4);
  const side=icClearAt(hx-Math.cos(ta)*2+Math.cos(ta+PI/2)*1.1,hz-Math.sin(ta)*2+Math.sin(ta+PI/2)*1.1,hx,hz)?1:-1,sx=Math.cos(ta+PI/2)*side,sz=Math.sin(ta+PI/2)*side;
  const st={x0:e.x,y0:e.y};
  /* cámara sobre el hombro del héroe que sigue al jefe mientras embiste */
  const shoulder=(back,up,fov)=>k=>{const bx=e.x/T,bz=e.y/T;return CV([hx-Math.cos(ta)*back+sx*.75,up,hz-Math.sin(ta)*back+sz*.75],[hx+(bx-hx)*.7,bh*.65,hz+(bz-hz)*.7],fov-k*.05)};
  beats.push({d:.85,on:()=>{st.x0=e.x;st.y0=e.y;sfx(imp?'dash':'roar');actEmo(G.p,'shock',1)},
    tick:(dt,c)=>{const k=Math.min(1,c.t/.85),p=G.p;e.x=st.x0+(p.x-st.x0)*.3*k*k;e.y=st.y0+(p.y-st.y0)*.3*k*k;e.face=Math.atan2(p.y-e.y,p.x-e.x)},
    cam:shoulder(2.4,1.5,.72)});
  beats.push({d:1.8,qte:{act:'shield',kind:'tap',win:1.05,slow:.22,txt:'¡BLOQUEA!',okTxt:'¡PARADA PERFECTA!',failTxt:'¡TE ALCANZÓ!',
      tick:(dt,c,Q)=>{const p=G.p,k=.3+.38*Math.min(1,Q.t/Q.win);e.x=st.x0+(p.x-st.x0)*k;e.y=st.y0+(p.y-st.y0)*k},
      ok:c=>{const p=G.p,a=Math.atan2(e.y-p.y,e.x-p.x);p.shield=true;p.shT=0;p.face=a;if(p.an)p.an.sh=1;
        e.x=st.x0;e.y=st.y0;e.kx=Math.cos(a)*120;e.ky=Math.sin(a)*120;e.daze=2.8;e.flash=.25;e.hp=Math.max(1,e.hp-Math.round(e.max*.05));
        shockAt(p.x+Math.cos(a)*10,p.y+Math.sin(a)*10,1.2);ring(p.x,p.y,46,'#fff2a0');for(let i=0;i<16;i++)part(p.x+Math.cos(a)*9,p.y+Math.sin(a)*9,'#fff2a0',140);furyAdd(30);try{ach('parada')}catch(x){}
        return [{d:1.6,banner:{a:'¡PARADA PERFECTA!',b:e.name+' queda aturdido: ¡ataca ya!',n:'+30 de furia'},on:()=>{G.p.shield=false},cam:k=>CV([hx+sx*2.8-Math.cos(ta)*1.4,1.3+k*.2,hz+sz*2.8-Math.sin(ta)*1.4],[(hx+X)/2,1,(hz+Z)/2],.74)},{d:.1,banner:null}]},
      fail:c=>{const p=G.p,a=Math.atan2(p.y-e.y,p.x-e.x);p.hp=Math.max(1,p.hp-2);p.flash=.35;actEmo(p,'shock',1.2);
        const nx=p.x+Math.cos(a)*16,ny=p.y+Math.sin(a)*16;if(!blocked(nx,ny,5)){p.x=nx;p.y=ny}e.x=st.x0;e.y=st.y0;sfx('hurt');fl(p.x,p.y-20,'-1 ♥','#ff5470');
        return [{d:1,cam:k=>CV([hx+sx*2.6,1.25,hz+sz*2.6],[hx,1,hz],.72)}]}},
    cam:shoulder(1.9,1.2,.66)});
}

/* ---------------- 2) BENDICIÓN DEL CAPÍTULO (decisión con tu yo del futuro) ---------------- */
const BLESS=[
 {k:'valor',t:'EL VALOR',d:'+20 % de daño durante este capítulo',r:'El valor no es no tener miedo: es avanzar con él. Ve.'},
 {k:'calma',t:'LA CALMA',d:'La energía se recupera un 35 % más rápido',r:'Con calma se piensa mejor... y se golpea mejor.'},
 {k:'curio',t:'LA CURIOSIDAD',d:'+50 % de oro durante este capítulo',r:'La curiosidad siempre encuentra tesoros. Busca bien.'}];
const BLESS_Q=['Antes de cruzar, {N}: ¿qué te llevas contigo a este capítulo?','Respira. ¿Con qué vas a enfrentar lo que viene?','Elige bien: ¿qué fuerza te acompaña esta vez?','Una última cosa antes de empezar: ¿qué necesitas hoy?'];
function blessK(k){return !!(G&&G.bless&&G.bless.k===k&&G.L&&!G.L.world)}
function icBless(beats,H,F){
  const set=(o,quiet)=>{G.bless={k:o.k,t:o.t,d:o.d};if(!quiet){sfx('get');ring(G.p.x,G.p.y,40,'#ffe27a')}};
  beats.push({who:'F',say:BLESS_Q[(G.lvl|0)%BLESS_Q.length],cam:twoShot(H,F,'F'),
    choice:{def:0,opts:BLESS.map(o=>({t:o.t,d:o.d,on:(c,quiet)=>set(o,quiet),beats:[{who:'F',say:o.r,cam:twoShot(H,F,'F'),on:()=>actEmo(G.p,'resolve',1.8)}]}))}});
}

/* ---------------- 3) EVENTOS DEL VALLE (una vez por partida, al recorrer cada región) ---------------- */
function icCalm(){
  const p=G.p;if(!p||p.dead||state!=='play'||CINE||UI.panel||FADE.fn||G.wt||G.regCard||(p.swimK||0)>.05||playerBusy())return false;
  return !G.enemies.some(e=>!e.dead&&hyp(e.x-p.x,e.y-p.y)<10*T);
}
function icWorldTick(dt){
  if(!G||!G.L||!G.L.world||!G.p)return;
  if(G.wt)wtTick(dt);
  if(state!=='play'||CINE)return;
  G.ev=G.ev||{};
  if((G.prog|0)>=1&&!G.ev.wt1&&icCalm()){G.icT=(G.icT||0)+dt;if(G.icT>1.5){G.icT=0;G.ev.wt1=1;wtCompanion()}return}
  const r=G.reg;
  if(r>=1&&r<=4&&!G.ev['r'+r]){G.regIn=(G.regIn||0)+dt;if(G.regIn>5&&icCalm()){G.regIn=0;G.ev['r'+r]=1;[icWhispers,icBoulder,icIdea,icDream][r-1]()}}
  else G.regIn=0;
}
function icClearAt(x,z,hx,hz){if(!G.grid)return true;for(let t=0;t<=1.0001;t+=.2){const px=x+(hx-x)*t*.85,pz=z+(hz-z)*t*.85;for(const [ox,oz] of [[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35]])if(solid(Math.floor(px+ox),Math.floor(pz+oz)))return false}return true}
function icAng(hx,hz,r,angs){for(const a of angs)if(icClearAt(hx+Math.cos(a)*r,hz+Math.sin(a)*r,hx,hz))return a;return angs[0]}
const icBack=(d)=>({d:d||1,cam:(k,prev)=>lerpCam(prev,gameCam(),k*k*(3-2*k))});
function icHeroCams(){const p=G.p,hx=p.x/T,hz=p.y/T,f=p.an?p.an.vf:p.face,fa=icAng(hx,hz,2.4,[f+.25,f-.25,f+.8,f-.8,f+PI*.5,f-PI*.5]),oa=icAng(hx,hz,3.3,[f+PI*.75,f+PI*1.25,f+PI*.45,f-PI*.45,f,f+PI]);return{hx,hz,f,
  front:k=>CV([hx+Math.cos(fa)*2.4+Math.cos(fa+PI/2)*.5,1.35+k*.1,hz+Math.sin(fa)*2.4+Math.sin(fa+PI/2)*.5],[hx,1.05,hz],.62),
  orbit:(r,y,a0,a1)=>k=>{const a=oa+(a0+(a1-a0)*k)*.35;return CV([hx+Math.cos(a)*r,y,hz+Math.sin(a)*r],[hx,1,hz],.72)}}}
/* Bosque de los Susurros: las dudas rodean al héroe → machacar ATAQUE */
function icWhispers(){
  const p=G.p,C=icHeroCams(),hx=C.hx,hz=C.hz,swing=dt=>{p.sw=Math.max(0,(p.sw||0)-dt)};
  cine([
    {d:1.5,on:c=>{actEmo(p,'shock',1.6);c.vfx={x:hx,z:hz,c:'#1a0f3a',c2:'#9a7aff'};sfx('spawn');G.shk=4},cam:C.orbit(3.4,1.1,PI*.75,PI*1.05),title:{a:'BOSQUE DE LOS SUSURROS',b:'Las voces de la duda',d:2.6}},
    {who:'VOCES DEL BOSQUE',say:'Nunca vas a ser suficiente... ¿para qué intentarlo siquiera?',v:1,cam:C.orbit(2.6,.7,PI*1.05,PI*1.25)},
    {who:'N',say:'Otra vez ustedes. Ya sé cómo callarlas.',cam:C.front},
    {d:3.6,tick:(dt)=>swing(dt),qte:{act:'attack',kind:'mash',need:Math.round(10*Math.min(1.2,1/icDifK()+.1)),win:3.4,slow:.75,txt:'¡SACÚDETE LAS DUDAS!',okTxt:'¡SILENCIO!',failTxt:'TE AGOTARON...',
      onHit:(c,n)=>{p.combo=(n%3)+1;p.sw=.26;p.swDir=p.face+n*1.3;p.face=p.swDir;ring(p.x,p.y,22+n*3,'#ffe27a');for(let i=0;i<5;i++)part(p.x,p.y,'#c8b0ff',110)},
      ok:c=>{c.vfx=null;shockAt(p.x,p.y,1.3);sfx('nova');earn(60);furyAdd(35);ring(p.x,p.y,80,'#fff2a0');
        return [{who:'N',say:'No. Hoy no me van a detener.',cam:C.front,on:()=>actEmo(p,'resolve',2)},{d:2.2,banner:{a:'¡DUDAS SILENCIADAS!',b:'Las voces se apagan entre los árboles',n:'+60 oro · +35 furia'},cam:C.orbit(3.2,1.6,0,.4)},{d:.1,banner:null}]},
      fail:c=>{c.vfx.c2='#4a3a7a';p.en=0;sfx('hurt');
        return [{who:'N',say:'Me dejaron agotado... pero sigo de pie. Eso también cuenta.',cam:C.front,on:()=>{c.vfx=null}}]}},
      cam:C.orbit(2.9,1.25,PI*.2,PI*.9)},
    icBack(1.1)
  ],()=>{p.sw=0;msg('Explora el Bosque de los Susurros',2.6)},{bars:54,drama:1});
}

/* Altos del Esfuerzo: una roca rueda colina abajo → RODAR a tiempo */
function icBoulder(){
  const p=G.p,C=icHeroCams(),hx=C.hx,hz=C.hz,f=C.f,a=f+PI*.5,dx=Math.cos(a),dz=Math.sin(a);
  const S=[hx+dx*15,hz+dz*15],E=[hx-dx*12,hz-dz*12],side=[Math.cos(f),Math.sin(f)];
  let R=null,u=0,smash=false;
  const put=()=>{if(!R)return;const x=S[0]+(E[0]-S[0])*u,z=S[1]+(E[1]-S[1])*u;R.position.set(x,gH(x,z)+1.1,z);R.rotation.x-=.09;R.rotation.z+=.05};
  const mk=()=>{if(R||typeof SCENE==='undefined'||!SCENE)return;R=new THREE.Mesh(rockGeo(55,3),MT.rock);R.scale.setScalar(1.25);R.castShadow=true;SCENE.add(R);put()};
  const kill=()=>{if(R){SCENE.remove(R);R.geometry.dispose();R=null}};
  const dodge=[p.x,p.y],ca=icAng(hx,hz,4.4,[f-.55,f+.55,f-1,f+1,f-1.4,f+PI]),cb=icAng(hx,hz,2.8,[f-.95,f-.6,f-1.3,f+.95,f+PI*.8]);
  cine([
    {d:1.4,on:()=>{mk();sfx('land');G.shk=7;actEmo(p,'shock',1.4)},tick:dt=>{u=Math.min(.22,u+dt*.15);put();if(SV.opt.shake)G.shk=Math.max(G.shk,3)},
      cam:k=>CV([hx+Math.cos(ca)*4.4,1.8,hz+Math.sin(ca)*4.4],[hx+dx*(3.5-k),1.2,hz+dz*(3.5-k)],.74),title:{a:'ALTOS DEL ESFUERZO',b:'¡Cuidado arriba!',d:1.6}},
    {d:1.6,qte:{act:'roll',kind:'tap',win:1.15,slow:.28,txt:'¡RUEDA!',okTxt:'¡ESQUIVADO!',failTxt:'¡AY!',
      tick:(dt,c,Q)=>{u=.22+.32*Math.min(1,Q.t/Q.win);put()},
      ok:c=>{p.rl=RLT;p.rlT=RLT;p.rdx=side[0];p.rdy=side[1];p.face=Math.atan2(side[1],side[0]);sfx('roll');earn(80);
        const nx=p.x+side[0]*2.2*T,ny=p.y+side[1]*2.2*T;if(!blocked(nx,ny,5)){dodge[0]=nx;dodge[1]=ny}
        return [{d:1.5,tick:dt=>{u=Math.min(1,u+dt*.5);put();p.rl=Math.max(0,p.rl-dt);p.x+=(dodge[0]-p.x)*Math.min(1,dt*6);p.y+=(dodge[1]-p.y)*Math.min(1,dt*6)},cam:k=>CV([hx+Math.cos(ca)*4.4,1.6,hz+Math.sin(ca)*4.4],[hx-dx*k*4,1,hz-dz*k*4],.74)},
          {who:'N',say:'¡Por poco! Subir también es saber cuándo apartarse.',cam:C.front,on:()=>actEmo(p,'resolve',1.8)},
          {d:2,banner:{a:'¡REFLEJOS DE ACERO!',b:'La roca siguió su camino... y tú el tuyo',n:'+80 oro'},cam:C.orbit(3.4,1.7,.2,.6)},{d:.1,banner:null}]},
      fail:c=>{smash=true;p.hp=Math.max(1,p.hp-2);p.flash=.35;G.shk=10;sfx('hurt');fl(p.x,p.y-20,'-1 ♥','#ff5470');
        const nx=p.x-side[0]*1.4*T,ny=p.y-side[1]*1.4*T;if(!blocked(nx,ny,5)){p.x=nx;p.y=ny}
        for(let i=0;i<30;i++)part(p.x+dx*12,p.y+dz*12,'#9a8a7a',160);kill();shockAt(p.x,p.y,.8);
        return [{who:'N',say:'Auch... Cada paso cuesta, ¿no? Pues sigo subiendo.',cam:C.front}]}},
      cam:k=>CV([hx+Math.cos(cb)*2.8,1.05,hz+Math.sin(cb)*2.8],[hx+dx*2.2,1.05,hz+dz*2.2],.66-k*.04)},
    icBack(1)
  ],()=>{kill();msg('Explora los Altos del Esfuerzo',2.6)},{bars:52,cleanup:kill});
}

/* Llanos de las Ideas: una idea luminosa se escapa → MANTÉN ACCIÓN para atraparla */
function icIdea(){
  const p=G.p,C=icHeroCams(),hx=C.hx,hz=C.hz,f=C.f,O={x:hx+Math.cos(f)*2.6,y:1.7,z:hz+Math.sin(f)*2.6,s:0,a:0,vx:Math.cos(f+.7),vz:Math.sin(f+.7)};
  const mx=hx+Math.cos(f)*1.3,mz=hz+Math.sin(f)*1.3,sa=icAng(mx,mz,3.2,[f+PI/2,f-PI/2,f+PI*.7,f-PI*.7,f+PI*.3,f-PI*.3]);
  const oc=k=>CV([mx+Math.cos(sa)*3.2,1.55,mz+Math.sin(sa)*3.2],[(hx+O.x)/2,1.25,(hz+O.z)/2],.66-k*.03);
  cine([
    {d:1.7,on:c=>{c.orb=O;sfx('idea')},tick:dt=>{O.s=Math.min(.9,O.s+dt*.8);O.a=Math.min(1,O.a+dt);O.y=1.7+Math.sin(tt*2)*.12},cam:oc,title:{a:'LLANOS DE LAS IDEAS',b:'Una idea brillante',d:2.2}},
    {who:'N',say:'Una idea... ¡y se me está escapando!',cam:oc,tick:()=>{O.y=1.7+Math.sin(tt*2)*.12}},
    {d:4.6,qte:{act:'interact',kind:'hold',need:1.3,win:4.2,slow:.85,txt:'¡ATRÁPALA!',okTxt:'¡LA TENGO!',failTxt:'SE FUE...',
      tick:(dt,c,Q)=>{const held=icHeld('interact');if(held){O.x+=(p.x/T-O.x)*dt*.9;O.z+=(p.y/T-O.z)*dt*.9;O.s=.9+Q.h*.2;if(Math.random()<dt*14)part(O.x*T,O.z*T,'#fff2a0',40)}else{O.x+=O.vx*dt*.7;O.z+=O.vz*dt*.7}O.y=1.6+Math.sin(tt*3)*.1},
      ok:c=>{p.en=100;earn(70);furyAdd(15);
        return [{d:.9,tick:dt=>{O.x+=(p.x/T-O.x)*dt*6;O.z+=(p.y/T-O.z)*dt*6;O.y+=(1.2-O.y)*dt*6;O.s=Math.max(0,O.s-dt*.6)},on:()=>sfx('get'),cam:C.front},
          {d:.1,on:c2=>{c2.orb=null;ring(p.x,p.y,60,'#fff2a0');shockAt(p.x,p.y,.7)}},
          {who:'N',say:'¡La tengo! Ahora sí: a construirla antes de que se enfríe.',cam:C.front,on:()=>actEmo(p,'resolve',1.8)},
          {d:2,banner:{a:'¡IDEA ATRAPADA!',b:'Energía al máximo',n:'+70 oro · +15 furia'},cam:C.orbit(3.2,1.6,.1,.5)},{d:.1,banner:null}]},
      fail:c=>[{d:1.2,tick:dt=>{O.y+=dt*3;O.a=Math.max(0,O.a-dt)},cam:k=>CV([hx,1.2,hz],[O.x,O.y,O.z],.7)},{d:.1,on:c2=>{c2.orb=null}},
          {who:'N',say:'Se fue... La próxima vez la anoto en cuanto llegue.',cam:C.front}]},
      cam:oc},
    icBack(1)
  ],()=>msg('Explora los Llanos de las Ideas',2.6),{bars:50,cleanup:c=>{if(c)c.orb=null}});
}

/* Confín del Mañana: ¿qué quieres construir? (decisión que recuerda el epílogo) */
const DREAM=[
 {k:'familia',t:'UNA FAMILIA FELIZ',r:'Entonces cada logro tendrá con quién celebrarse. Esa es la riqueza que no se devalúa.',e:'una familia feliz'},
 {k:'empresa',t:'UNA EMPRESA QUE DEJE HUELLA',r:'Entonces construye equipos, no solo productos. Las empresas, al final, son personas.',e:'una empresa que deja huella'},
 {k:'legado',t:'UN LEGADO QUE ENSEÑE A OTROS',r:'Entonces enseña todo lo que sabes. Lo que se comparte no se pierde: se multiplica.',e:'un legado que enseña a otros'}];
function icDream(){
  const p=G.p,hx=p.x/T,hz=p.y/T,f=p.an?p.an.vf:p.face,F=futSpot([hx+Math.cos(f+.9)*1.9,hz+Math.sin(f+.9)*1.9],hx,hz),H=[hx,hz],fa=Math.atan2(H[1]-F[1],H[0]-F[0]),ha=Math.atan2(F[1]-H[1],F[0]-H[0]);
  cine([
    {d:2.4,cam:k=>CV([hx-Math.cos(f)*3+k*.4,2.6+k*1.2,hz-Math.sin(f)*3],[hx+Math.cos(f)*30,3,hz+Math.sin(f)*30],.82),title:{a:'CONFÍN DEL MAÑANA',b:'Lo que aún no has vivido',d:2.4},on:()=>sfx('reveal')},
    {d:1.3,on:c=>{c.fut=futAt(F[0]*T,F[1]*T,fa);p.faceOv=ha;sfx('appear')},tick:(dt,c)=>{c.fut.a=Math.min(1,c.fut.a+dt*1.1)},cam:k=>CV([hx+.9,1.8,hz+3.6],[hx+1,1,hz-.6],.78)},
    {who:'F',say:'Desde aquí se ve todo lo que todavía no has vivido, {N}.',cam:twoShot(H,F,'F')},
    {who:'N',say:'Es enorme... ¿Qué hay allá?',cam:twoShot(H,F,'N')},
    {who:'F',say:'Eso depende de ti. Dime: ¿qué quieres construir?',cam:twoShot(H,F,'F'),
      choice:{def:0,opts:DREAM.map(o=>({t:o.t,on:()=>{G.ev=G.ev||{};G.ev.sueno=o.k},beats:[{who:'F',say:o.r,cam:twoShot(H,F,'F'),on:()=>actEmo(p,'resolve',1.8)}]}))}},
    {who:'N',say:'Gracias por mostrármelo. Ya sé hacia dónde camino.',cam:twoShot(H,F,'N'),on:()=>{earn(100)}},
    {d:2,banner:{a:'TU SUEÑO QUEDÓ GUARDADO',b:'El final del camino lo recordará',n:'+100 oro'},tick:(dt,c)=>{if(c.fut)c.fut.a=Math.max(0,c.fut.a-dt*.8)},cam:k=>CV([hx+.9,1.7+k*.6,hz+3.6+k*.5],[hx+1,.9,hz-.6],.78)},
    {d:.1,banner:null,on:c=>{c.fut=null}},
    icBack(1)
  ],()=>{p.faceOv=null;msg('Explora el Confín del Mañana',2.6)},{bars:56});
}
function dreamLine(){const s=G&&G.ev&&G.ev.sueno,o=DREAM.find(d=>d.k===s);return o?'Y aquel sueño que me contaste en el Confín del Mañana, '+o.e+'... ya lo estás construyendo.':null}

/* ---------------- 4) CAMINAR Y HABLAR: tu yo del futuro te acompaña ---------------- */
const WT1=[['F','Camina conmigo un rato, {N}. Quiero enseñarte algo del camino.'],['N','¿Otra lección? Acabo de terminar un capítulo entero.'],
 ['F','Justo por eso. Lo que acabas de vivir ya forma parte del valle: mira cómo cambió.'],['F','Cada portal que cruzas no te aleja de casa. Te acerca a quien vas a ser.'],
 ['N','Y si me pierdo... ¿me vas a esperar?'],['F','Siempre. Por eso camino un paso delante de ti, nunca diez.'],['F','El siguiente portal está cerca. Desde aquí, el camino es tuyo.']];
function wtCompanion(){
  const i=Math.min(G.prog|0,LMK.length-1),l=LMK[i];if(!l)return;
  const p=G.p,q=futAt(p.x+18,p.y-14,p.face);q.keep=true;q.a=0;q.t=0;G.ghost=q;
  G.wt={q,lines:WT1,i:-1,t:0,tx:l.x*T,ty:l.y*T,end:0,stuck:0,call:0};sfx('appear');wtNext();
}
function wtNext(){const W=G.wt;W.i++;W.t=0;if(W.i<W.lines.length){const [who,say]=W.lines[W.i];W.who=who;W.say=fmtS(say);try{lineSpeak({who,say},W.say)}catch(e){}}else{W.say='';W.end=.001}}
function wtTick(dt){
  const W=G.wt,p=G.p;if(!W||!p)return;const q=W.q;
  if(G.ghost!==q){G.wt=null;return}
  if(state!=='play'&&state!=='cine'){return}
  if(state==='cine'){heroAnim(q,0);return}
  const dP=hyp(q.x-p.x,q.y-p.y)/T,dT=hyp(W.tx-q.x,W.ty-q.y)/T,danger=G.enemies.some(e=>!e.dead&&hyp(e.x-p.x,e.y-p.y)<5*T);
  if(W.end){W.end+=dt;q.a=Math.max(0,1-W.end/1.2);q.moving=false;heroAnim(q,dt);if(W.end>1.3){G.ghost=null;G.wt=null;msg('Sigue la senda hasta el portal que brilla',2.8)}return}
  q.a=Math.min(.95,(q.a||0)+dt*1.2);
  const go=dP<4.2&&dT>3&&!danger;
  if(go){const sp=(dP<1.6?3.6:2.7)*T,ux=(W.tx-q.x)/(dT*T),uy=(W.ty-q.y)/(dT*T);let ang=Math.atan2(uy,ux),moved=false;
    for(const da of [0,.6,-.6,1.2,-1.2]){const a=ang+da,nx=q.x+Math.cos(a)*sp*dt,ny=q.y+Math.sin(a)*sp*dt;if(!blocked(nx,ny,4)){q.x=nx;q.y=ny;q.face=a;moved=true;break}}
    if(!moved){W.stuck+=dt;if(W.stuck>1.2){q.x+=ux*sp*dt;q.y+=uy*sp*dt;q.face=ang}}else W.stuck=0;q.moving=true}
  else{q.moving=false;q.face=Math.atan2(p.y-q.y,p.x-q.x)}
  heroAnim(q,dt);
  if(dP>9){W.call-=dt;if(W.call<=0){W.call=6;bubble(q,fmtS('¡Por aquí, {N}!'),2.2,{name:'TU YO DEL FUTURO',col:'#ffe9a0',h:1.9})}}
  if(dP<7)W.t+=dt*(danger?.4:1);
  if(W.t>Math.max(3.6,W.say.length*.064))wtNext();
  if(dT<3.2&&W.i>=W.lines.length-2&&W.t>2.5)wtNext();
}
function wtDraw(){
  const W=G.wt;if(!W||!W.say||state!=='play')return;
  ctx.setTransform(GCS,0,0,GCS,0,0);
  const L=wrap(W.say,680,17),y0=500-(L.length-1)*22,g=ctx.createLinearGradient(0,y0-44,0,540);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');ctx.fillStyle=g;ctx.fillRect(0,y0-44,960,600-y0);
  txt(W.who==='F'?'TU YO DEL FUTURO':NAME,480,y0-24,12,W.who==='F'?'#ffe9a0':'#9fd0ff','center',true,FSER);
  L.forEach((l,i)=>txt(l,480,y0+i*22,17,'#ffffff','center',true));
}
/* =====================================================================
   LOCOMOCIÓN DEL HÉROE (caminar, trotar y correr)
   - Marcha generada (ver más abajo): la pose de piernas, cadera, torso,
     cabeza y brazos la calcula el juego en cada fotograma, no los clips.
   - Una sola fase para caminar y correr (0 = talón izquierdo, 0,5 = talón
     derecho), así la mezcla nunca cruza los pies.
   - Cadencia según la velocidad real y la geometría de la pierna: el pie
     apoyado no patina, y además se fija al suelo durante el apoyo.
   - IK de dos huesos: cada pie se apoya a la altura de su propio terreno.
   - Pasos con polvo y sonido en el instante del apoyo, frenada con apoyo,
     pasitos al girar en el sitio y respiración agitada tras correr.
   - Con mando o táctil, la inclinación del stick decide caminar o correr.
   ===================================================================== */
const LOCO={ok:false,tried:false};
const locoSm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
function locoMeasure(){
  LOCO.tried=true;
  const g=R3.gltf&&R3.gltf.soldier;if(!g||!THREE.SkeletonUtils)return false;
  const m=THREE.SkeletonUtils.clone(g.scene);m.scale.setScalar(AK.hsc);m.updateMatrixWorld(true);
  const bm=boneMap(m),mx=new THREE.AnimationMixer(m),N=48;
  if(!bm.LeftFoot||!bm.RightFoot||!bm.LeftUpLeg||!bm.LeftLeg)return false;
  const one=name=>{const cl=g.animations.find(c=>c.name===name);if(!cl)return null;mx.stopAllAction();const ac=mx.clipAction(cl);ac.reset().play();ac.setEffectiveWeight(1);
    const L=[],R=[];for(let i=0;i<N;i++){mx.setTime(cl.duration*i/N);m.updateMatrixWorld(true);L.push(bm.LeftFoot.getWorldPosition(new V3()));R.push(bm.RightFoot.getWorldPosition(new V3()))}
    let zmin=0,ymin=9;for(let i=0;i<N;i++){if(L[i].z<L[zmin].z)zmin=i;ymin=Math.min(ymin,L[i].y,R[i].y)}
    let dist=0,tm=0;const thr=ymin+.035;
    for(const P of [L,R])for(let i=0;i<N;i++){const j=(i+1)%N;if(P[i].y<thr&&P[j].y<thr){dist+=Math.abs(P[j].z-P[i].z);tm+=cl.duration/N}}
    mx.stopAllAction();return{dur:cl.duration,v:tm>.05?dist/tm:1.4,off:zmin/N,fy:ymin}};
  LOCO.W=one('Walk');LOCO.R=one('Run');
  LOCO.ok=!!(LOCO.W&&LOCO.R&&LOCO.W.v>.2&&LOCO.R.v>.2&&LOCO.W.v<6&&LOCO.R.v<9);
  return LOCO.ok;
}
/* pesos, fase y velocidad de los clips; devuelve false si no puede encargarse */
function locoDrive(h,p,a,dt){
  if(!LOCO.ok){if(LOCO.tried||!locoMeasure())return false}
  const A=h.A;if(!A||!A.Walk||!A.Run||!A.Idle)return false;
  const Wc=LOCO.W,Rc=LOCO.R,busy=p.rl>0||p.jmp>0||p.dead;
  const v=busy?0:Math.hypot(a.vx||0,a.vy||0)/T;
  a.lv=(a.lv||0)+(v-(a.lv||0))*Math.min(1,dt*9);const lv=a.lv;
  /* giro en el sitio: pasitos cortos */
  const dvf=a.pvf==null?0:angD(a.vf,a.pvf);a.pvf=a.vf;const om=Math.abs(dvf)/Math.max(dt,1e-3);
  a.tip=(a.tip||0)+((lv<.6&&!busy?clamp((om-.8)*.3,0,.5):0)-(a.tip||0))*Math.min(1,dt*10);
  const moveW=Math.max(locoSm(.05,.75,lv),a.tip),runW=locoSm(1.7,3.4,lv);
  /* cadencia de la marcha generada: la distancia por ciclo sale de la propia
     geometría de la pierna, así el pie apoyado avanza a la velocidad del cuerpo */
  const GR=gaitRest(h),gk=gaitK(lv,runW);a.gk=(a.gk||gk)+(gk-(a.gk||gk))*Math.min(1,dt*5);a.strS=1;
  const Dc=GR?gaitDist(GR,runW,a.gk):1.1;
  let dph=lv>.05?Math.min(dt*lv/Dc,dt*3.2):0;if(a.tip>.05&&lv<.6)dph=Math.max(dph,Math.abs(dvf)*.2);
  const ph0=a.lph||0,ph1=ph0+dph;a.lph=LOCO.ph!=null?LOCO.ph:ph1%1;
  if(dph>0&&moveW>.28&&state!=='title'&&state!=='photo'){if(ph0<.5&&ph1>=.5)locoStep(h,p,a,'R',lv);if(ph1>=1)locoStep(h,p,a,'L',lv)}
  A.Walk.timeScale=0;A.Run.timeScale=0;
  A.Walk.time=((a.lph+Wc.off)%1)*Wc.dur;A.Run.time=((a.lph+Rc.off)%1)*Rc.dur;
  /* fatiga: tras esprintar respira agitado */
  const spr=locoSm(5.6,7.6,lv);a.fat=clamp((a.fat||0)+(spr>.4?dt*.2:-dt*(lv<.5?.1:.035)),0,1);
  A.Idle.timeScale=1+a.fat*.9;
  A.Idle.setEffectiveWeight(1-moveW);A.Walk.setEffectiveWeight(moveW*(1-runW));A.Run.setEffectiveWeight(moveW*runW);
  /* frenada brusca: apoyo con polvo */
  a.vmax=Math.max((a.vmax||0)*Math.exp(-dt*2.2),lv);
  if(a.vmax>3.8&&lv<1.4&&!p.moving&&!busy&&!(a.stopT>0)&&state==='play'){a.stopT=.36;a.vmax=0;
    const fx=p.x+Math.cos(a.vf)*5,fy=p.y+Math.sin(a.vf)*5;for(let i=0;i<7;i++)part(fx+rnd(-5,5),fy+rnd(-3,3)+3,'#cdbd9a',45);if(p===G.p||p===G.p2)sfx('step')}
  if(a.stopT>0)a.stopT=Math.max(0,a.stopT-dt);
  a.moveW=moveW;a.runW=runW;a.spr=spr;a.lcOn=true;return true;
}
function locoStep(h,p,a,sd,lv){
  const fb=h.B&&(sd==='L'?h.B.LeftFoot:h.B.RightFoot);let fx=p.x,fy=p.y;
  if(fb){fb.getWorldPosition(LKV[0]);fx=LKV[0].x*T;fy=LKV[0].z*T}
  const me=G&&(p===G.p||p===G.p2);if(me&&lv>.4&&!(p.swimK>.05))sfx('step');
  if(lv>3.2&&!(p.swimK>.05)){const n=lv>5.5?3:1;for(let i=0;i<n;i++)part(fx+rnd(-2,2),fy+rnd(-2,2)+2,'#d8c8a8',lv>5.5?34:22)}
  if(p===G.p&&lv>5.5)G.cbob=Math.max(G.cbob||0,.022);
}
const LKV=[new V3(),new V3(),new V3(),new V3(),new V3(),new V3(),new V3()],LKQ=new THREE.Quaternion(),LKQ2=new THREE.Quaternion(),LKQ3=new THREE.Quaternion();
/* IK de dos huesos: lleva el pie de la pierna (up→leg→foot) a T conservando el plano de la rodilla */
function locoLegIK(up,lg,ft,Tg,w,F,tilt,axis){
  if(!up||!lg||!ft||w<=.001)return;
  const H=up.getWorldPosition(LKV[1]),K=lg.getWorldPosition(LKV[2]),P=ft.getWorldPosition(LKV[3]);
  ft.getWorldQuaternion(LKQ);
  const Tw=LKV[4].copy(P).lerp(Tg,w);
  if(Tw.distanceToSquared(P)<1e-8&&!tilt)return;
  const l1=H.distanceTo(K),l2=K.distanceTo(P),D=LKV[5].copy(Tw).sub(H);let d=D.length();
  if(d<1e-4||l1<1e-4||l2<1e-4)return;
  const u=D.multiplyScalar(1/d);d=clamp(d,Math.abs(l1-l2)+1e-3,(l1+l2)*.998);
  const pv=LKV[6].copy(K).sub(H);pv.addScaledVector(u,-pv.dot(u));if(pv.lengthSq()<1e-8)pv.copy(F);pv.normalize();
  const a1=(l1*l1-l2*l2+d*d)/(2*d),hh=Math.sqrt(Math.max(0,l1*l1-a1*a1));
  const Kn=LKV[2].copy(H).addScaledVector(u,a1).addScaledVector(pv,hh),Tn=LKV[4].copy(H).addScaledVector(u,d);
  aimBone(up,lg,LKV[5].copy(Kn).sub(H),1);
  aimBone(lg,ft,LKV[5].copy(Tn).sub(Kn),1);
  if(tilt&&axis){LKQ3.setFromAxisAngle(axis,tilt);LKQ.premultiply(LKQ3)}
  ft.parent.getWorldQuaternion(LKQ2);LKQ2.invert();ft.quaternion.copy(LKQ2.multiply(LKQ));ft.updateMatrixWorld(true);
}

/* =====================================================================
   MARCHA GENERADA (caminar y correr propios, sin los clips del modelo)
   Cada hueso se orienta de forma absoluta respecto al marco del personaje
   partiendo de la pose de reposo (T). No hereda giros de los clips, así que
   rodillas, pies y codos siempre miran a donde deben: nada sale torcido.
   - Caminar: porte erguido, pecho abierto, hombros bajos, zancada larga y
     medida (talón → planta → punta), brazos algo separados con balanceo
     contenido, cadera y hombros que giran en sentidos opuestos.
   - Correr: tronco inclinado, rodilla alta, talón hacia el glúteo, pierna
     de atrás que empuja estirada, fase de vuelo y brazos a ~90° que bombean.
   - La cadera se apoya en el pie de apoyo (ni flota ni se hunde) y el pie
     apoyado queda fijo en el suelo mientras dura el apoyo (no patina).
   Fase 0 = talón izquierdo, 0,5 = talón derecho (la misma de locoDrive).
   ===================================================================== */
const GAIT={
  walk:{st:.6,ad:2.2,toe:6,
    /* t, muslo (+ adelante), rodilla (flexión), pie y dedos (+ punta arriba) — grados respecto al suelo */
    leg:[[0,24,3,15,15],[.08,19,14,2,2],[.25,3,6,0,0],[.45,-13,8,-3,0],[.55,-18,22,-20,0],[.63,-12,40,-32,-12],[.73,4,60,-16,-14],[.83,20,40,0,-4],[.93,27,10,11,9]],
    arm:{sw:15,bias:2,el:10,elF:8,abd:10,fin:3,lag:.04},pel:{yaw:5,roll:2.6,tilt:0,sway:.011},thx:{yaw:6,lean:2,chest:5,head:-1}},
  run:{st:.3,ad:1.4,toe:3,
    leg:[[0,30,16,6,6],[.07,24,34,0,0],[.18,2,26,-4,0],[.3,-30,16,-34,-6],[.4,-30,48,-38,-24],[.5,-14,100,-28,-28],[.6,16,122,-12,-16],[.72,52,96,0,-6],[.84,58,44,8,6],[.94,40,18,8,8]],
    arm:{sw:32,bias:-2,el:66,elF:8,abd:13,fin:12,lag:.03},pel:{yaw:9,roll:3.5,tilt:6,sway:.005},thx:{yaw:12,lean:13,chest:3,head:-3}}
};
const D2R=PI/180,GA=[0,0,0,0],GA1=[0,0,0,0],GA2=[0,0,0,0],GF0=[0,0,0,0],GF1=[0,0,0,0];
function gaitKey(K,ph,out){
  ph=((ph%1)+1)%1;const n=K.length;let i=n-1;for(let k=0;k<n;k++){if(K[k][0]>ph){i=k-1;break}}if(i<0)i=n-1;
  const k0=K[(i-1+n)%n],k1=K[i],k2=K[(i+1)%n],k3=K[(i+2)%n];
  const t0=k1[0],t1=k2[0]+(k2[0]<=t0?1:0),u=(ph+(ph<t0?1:0)-t0)/Math.max(1e-4,t1-t0);
  for(let j=1;j<k1.length;j++){const A=k0[j],Bq=k1[j],C=k2[j],Dq=k3[j];out[j-1]=.5*((2*Bq)+(-A+C)*u+(2*A-5*Bq+4*C-Dq)*u*u+(-A+3*Bq-3*C+Dq)*u*u*u)}
  return out;
}
/* ángulos de la pierna (muslo, rodilla, pie, dedos) mezclando caminar y correr y con la amplitud k */
function legAng(t,rw,k,out){
  gaitKey(GAIT.walk.leg,t,GA1);gaitKey(GAIT.run.leg,t,out);
  for(let j=0;j<4;j++)out[j]=GA1[j]+(out[j]-GA1[j])*rw;
  out[0]*=k;out[1]*=.7+.3*k;out[2]*=k;out[3]*=k;return out;
}
/* amplitud de la zancada según la velocidad (m/s) */
function gaitK(lv,rw){const kw=clamp(.7+.3*lv,.75,1.25),kr=clamp(.75+.06*lv,.85,1.12);return kw+(kr-kw)*rw}
/* pie en 2D (adelante, arriba) respecto a la cadera: [x talón, y talón, x punta, y punta] */
function gaitFoot2D(R,g,o){
  const t=g[0]*D2R,sh=(g[0]-g[1])*D2R,f=g[2]*D2R,q=g[3]*D2R,ax=R.l1*Math.sin(t)+R.l2*Math.sin(sh),ay=-R.l1*Math.cos(t)-R.l2*Math.cos(sh);
  const cf=Math.cos(f),sf=Math.sin(f),cq=Math.cos(q),sq=Math.sin(q);
  o[0]=ax+(-.035*cf+R.ah*sf);o[1]=ay+(-.035*sf-R.ah*cf);
  o[2]=ax+(R.tf*cf+R.td*sf)+(.05*cq+R.ty*sq);o[3]=ay+(R.tf*sf-R.td*cf)+(.05*sq-R.ty*cq);return o;
}
/* distancia que avanza el cuerpo en un ciclo completo */
function gaitDist(R,rw,k){
  const st=GAIT.walk.st+(GAIT.run.st-GAIT.walk.st)*rw;
  gaitFoot2D(R,legAng(0,rw,k,GA2),GF0);gaitFoot2D(R,legAng(st,rw,k,GA2),GF1);
  return Math.max(.08,R.fl+GF0[0]-GF1[2])/st;
}
const GBN=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase'];
/* pose de reposo (T) del esqueleto, medida una vez por personaje con la raíz sin girar */
function gaitRest(h){
  if(h.gR!==undefined)return h.gR;const B=h.B;
  if(!B.Hips||!h.rest||!B.LeftUpLeg||!B.LeftLeg||!B.LeftFoot){h.gR=null;return null}
  const sv=[];h.model.traverse(o=>{if(o.isBone)sv.push([o,o.quaternion.clone(),o.position.clone()])});
  const rs=[h.root.position.clone(),h.root.quaternion.clone(),h.root.scale.clone(),h.piv.position.clone(),h.piv.quaternion.clone()];
  h.root.position.set(0,0,0);h.root.quaternion.identity();h.root.scale.setScalar(1);h.piv.position.set(0,.62,0);h.piv.quaternion.identity();
  h.rest.forEach(([b,q,p])=>{b.quaternion.copy(q);b.position.copy(p)});h.root.updateMatrixWorld(true);
  const W={},P={};for(const n of GBN){const b=B[n];if(!b)continue;W[n]=b.getWorldQuaternion(new THREE.Quaternion());P[n]=b.getWorldPosition(new V3())}
  const tb=P.LeftToeBase||P.LeftFoot.clone().add(new V3(0,-.085,-.11));
  const R={W,l1:P.LeftUpLeg.distanceTo(P.LeftLeg),l2:P.LeftLeg.distanceTo(P.LeftFoot),ah:Math.max(.03,P.LeftFoot.y),
    tf:Math.max(.04,P.LeftFoot.z-tb.z),td:Math.max(.02,P.LeftFoot.y-tb.y),ty:Math.max(.003,tb.y),hip0:B.Hips.position.clone()};
  R.fl=.035+R.tf+.05;
  sv.forEach(([b,q,p])=>{b.quaternion.copy(q);b.position.copy(p)});
  h.root.position.copy(rs[0]);h.root.quaternion.copy(rs[1]);h.root.scale.copy(rs[2]);h.piv.position.copy(rs[3]);h.piv.quaternion.copy(rs[4]);h.root.updateMatrixWorld(true);
  h.gR=R;return R;
}
const GQC=new THREE.Quaternion(),GQT=new THREE.Quaternion(),GQ1=new THREE.Quaternion(),GQ2=new THREE.Quaternion(),GQ3=new THREE.Quaternion(),GQP=new THREE.Quaternion(),GS=new THREE.Quaternion(),GEu=new THREE.Euler(),GFW=new V3(0,0,-1);
const GV=[new V3(),new V3(),new V3(),new V3()];
function gS(x,y,z,ord){GEu.set(x*D2R,y*D2R,z*D2R,ord);return GS.setFromEuler(GEu)}
/* pone el hueso b para que en el mundo quede Cq·S·W0 (mezclado con su pose actual por w); devuelve su orientación de mundo en out */
function gSet(b,PW,S,W0,w,Cq,out){
  GQ1.copy(Cq).multiply(S).multiply(W0);GQ2.copy(PW).invert().multiply(GQ1);
  if(w>=.999)b.quaternion.copy(GQ2);else b.quaternion.slerp(GQ2,w);
  return out.copy(PW).multiply(b.quaternion);
}
function gaitPose(h,p,a,dt){
  const B=h.B,R=gaitRest(h);if(!R)return 0;
  const off=p.swimK>.2||p.rl>0||p.jmp>0||p.dead;
  const w=clamp(a.moveW||0,0,1)*(off?0:1);a.gw=w;a.sprW=w*(a.runW||0);
  if(w<.01){h.piv.position.x=0;a.gc0=a.gc1=0;return 0}
  const rw=a.runW||0,spr=a.spr||0,k=a.gk||1,ph=a.lph||0,S=h.root.scale.x||1,L=(x,y)=>x+(y-x)*rw,Wk=GAIT.walk,Rk=GAIT.run;
  /* marco del personaje: rumbo de la raíz y un poco de inclinación hacia dentro en las curvas */
  const Cq=GQC.copy(h.root.quaternion);GQT.setFromAxisAngle(GFW,-(a.bank||0)*.45);Cq.multiply(GQT);
  const c2=Math.cos(ph*2*PI),s2=Math.sin(ph*2*PI);
  const yawP=-L(Wk.pel.yaw,Rk.pel.yaw)*k*c2,rollP=-L(Wk.pel.roll,Rk.pel.roll)*s2,tilt=L(Wk.pel.tilt,Rk.pel.tilt);
  const yawT=L(Wk.thx.yaw,Rk.thx.yaw)*k*c2,lean=L(Wk.thx.lean,Rk.thx.lean)+4*spr+clamp(((a.acc||0)+(a.xl||0)*.6)/D2R,-6,10),chest=L(Wk.thx.chest,Rk.thx.chest),hp=L(Wk.thx.head,Rk.thx.head);
  const Q=h.gq||(h.gq={}),q=n=>Q[n]||(Q[n]=new THREE.Quaternion());
  /* cadera en su sitio (el clip la mueve) y vaivén lateral hacia el pie de apoyo */
  B.Hips.position.lerp(R.hip0,w);h.piv.position.x=-L(Wk.pel.sway,Rk.pel.sway)*s2*w/S;
  B.Hips.parent.updateWorldMatrix(true,false);B.Hips.parent.getWorldQuaternion(GQP);
  gSet(B.Hips,GQP,gS(-tilt,yawP,rollP,'YZX'),R.W.Hips,w,Cq,q('Hips'));
  if(B.Spine)gSet(B.Spine,q('Hips'),gS(-lean*.35,yawP*.45+yawT*.1,-rollP*.4,'YZX'),R.W.Spine,w,Cq,q('Spine'));else q('Spine').copy(q('Hips'));
  if(B.Spine1)gSet(B.Spine1,q('Spine'),gS(-lean*.7+chest*.3,yawT*.55,-rollP*.6,'YZX'),R.W.Spine1,w,Cq,q('Spine1'));else q('Spine1').copy(q('Spine'));
  gSet(B.Spine2,q('Spine1'),gS(-lean+chest,yawT,-rollP*.5,'YZX'),R.W.Spine2,w,Cq,q('Spine2'));
  if(B.Neck){gSet(B.Neck,q('Spine2'),gS(-lean*.45,yawT*.35,0,'YZX'),R.W.Neck,w,Cq,q('Neck'));
    if(B.Head)gSet(B.Head,q('Neck'),gS(hp,0,0,'YZX'),R.W.Head,w,Cq,q('Head'))}
  /* brazos: cuelgan con el peso (absolutos respecto al suelo), separados del cuerpo y opuestos a las piernas */
  const busyA=p.sw>0||p.spin>0||p.shield||!!p.hv||p.chg>0||a.drawT>0||a.wdT>0;
  a.gArm=(a.gArm==null?1:a.gArm);a.gArm+=((busyA?0:1)-a.gArm)*Math.min(1,dt*(busyA?30:8));
  const wA=w*a.gArm,AW=Wk.arm,AR=Rk.arm;
  if(wA>.01){
    const asw=L(AW.sw,AR.sw)*(.6+.4*k)*(1+.12*spr),abias=L(AW.bias,AR.bias)+lean*.4,ael=L(AW.el,AR.el),aelF=L(AW.elF,AR.elF),aab=L(AW.abd,AR.abd),afin=L(AW.fin,AR.fin),alag=L(AW.lag,AR.lag);
    for(const sd of [0,1]){
      const pre=sd?'Right':'Left',sg=sd?-1:1,sh=B[pre+'Shoulder'],ar=B[pre+'Arm'],fa=B[pre+'ForeArm'],hd=B[pre+'Hand'];if(!ar||!fa)continue;
      const cc=Math.cos((ph+(sd?.5:0)-alag)*2*PI),sw=abias-asw*cc,fw=.5-.5*cc,el=ael+aelF*fw;
      let PWs=q('Spine2');
      if(sh){/* clavícula: hombros bajos y un leve avance con el brazo que va delante */
        GQ3.copy(gS(-lean+chest,yawT,-rollP*.5,'YZX')).multiply(gS(0,-sg*(fw-.5)*5*k,sg*3,'YXZ'));
        gSet(sh,PWs,GQ3,R.W[pre+'Shoulder'],wA,Cq,q(pre+'Shoulder'));PWs=q(pre+'Shoulder')}
      gSet(ar,PWs,gS(sw,yawT*.5,sg*(90-aab),'YXZ'),R.W[pre+'Arm'],wA,Cq,q(pre+'Arm'));
      gSet(fa,q(pre+'Arm'),gS(sw+el,yawT*.5,sg*(90-aab+afin),'YXZ'),R.W[pre+'ForeArm'],wA,Cq,q(pre+'ForeArm'));
      if(hd)gSet(hd,q(pre+'ForeArm'),gS(sw+el+4,yawT*.5,sg*(90-aab+afin),'YXZ'),R.W[pre+'Hand'],wA,Cq,q(pre+'Hand'));
    }
  }
  /* piernas */
  const ad=L(Wk.ad,Rk.ad),toeO=L(Wk.toe,Rk.toe);
  for(const sd of [0,1]){
    const pre=sd?'Right':'Left',sg=sd?-1:1,up=B[pre+'UpLeg'],lg=B[pre+'Leg'],ft=B[pre+'Foot'],tb=B[pre+'ToeBase'];if(!up||!lg||!ft)continue;
    legAng(ph+(sd?.5:0),rw,k,GA);
    gSet(up,q('Hips'),gS(GA[0],0,sg*ad,'ZXY'),R.W[pre+'UpLeg'],w,Cq,q(pre+'UpLeg'));
    gSet(lg,q(pre+'UpLeg'),gS(GA[0]-GA[1],0,sg*ad,'ZXY'),R.W[pre+'Leg'],w,Cq,q(pre+'Leg'));
    gSet(ft,q(pre+'Leg'),gS(GA[2],sg*toeO,sg*ad*.5,'ZYX'),R.W[pre+'Foot'],w,Cq,q(pre+'Foot'));
    if(tb)gSet(tb,q(pre+'Foot'),gS(GA[3],sg*toeO,0,'ZYX'),R.W[pre+'ToeBase'],w,Cq,q(pre+'ToeBase'));
  }
  h.root.updateMatrixWorld(true);
  /* apoyo: la planta del pie que pisa queda justo sobre el suelo */
  const st=L(Wk.st,Rk.st);let sum=0,acc=0;
  for(const sd of [0,1]){
    const pre=sd?'Right':'Left',t=(((ph+(sd?.5:0))%1)+1)%1,u=t>.85?t-1:t,c=locoSm(-.05,.01,u)*(1-locoSm(st-.08,st+.01,u));a['gc'+sd]=c;
    if(c<.01)continue;
    const ft=B[pre+'Foot'],tb=B[pre+'ToeBase'],A0=ft.getWorldPosition(GV[0]);
    GQ3.copy(R.W[pre+'Foot']).invert().premultiply(q(pre+'Foot'));
    const he=GV[1].set(0,-R.ah,.035).applyQuaternion(GQ3).multiplyScalar(S).add(A0);let low=he.y;
    if(tb){const T0=tb.getWorldPosition(GV[2]);GQ3.copy(R.W[pre+'ToeBase']).invert().premultiply(q(pre+'ToeBase'));
      const tt=GV[3].set(0,-R.ty,-.05).applyQuaternion(GQ3).multiplyScalar(S).add(T0);low=Math.min(low,tt.y,T0.y-R.ty*S)}
    acc+=c*(low-gH(A0.x,A0.z));sum+=c;
  }
  let tg=a.gYt||0;if(sum>.05){tg=acc/sum;a.gYt=tg}
  else{const hc=((ph*2)%1),f0=Math.min(.95,st*2);tg-=.03*rw*(hc>f0?Math.sin((hc-f0)/(1-f0)*PI):0)}
  {const g0=isFinite(a.gY)?a.gY:tg;a.gY=g0+(tg-g0)*Math.min(1,dt*(sum>.05?30:12))}
  h.piv.position.y-=a.gY*w/S;h.root.updateMatrixWorld(true);
  return w;
}
/* capas sobre la pose (sólo jugadores, después de colocar la raíz) */
function locoPost(h,p,a,dt,F,side,U){
  const B=h.B;if(!LOCO.ok||!a.lcOn||!B.LeftUpLeg||!B.RightFoot)return;
  const X=p.x/T,Z=p.y/T,gR=gH(X,Z),mw=a.moveW||0;
  const air=(terOn()&&p.gy!=null&&p.gy-gR>.04)||(p.swimK||0)>.2||p.rl>0||p.jmp>0||p.dead||a.air>.02;
  let dy=0;if(a.stopT>0)dy-=.065*Math.sin((1-a.stopT/.36)*PI);
  const fy=LOCO.R.fy,wIK=air?0:1-clamp(a.legK||0,0,1);
  h.root.updateMatrixWorld(true);
  /* parado en pendiente: la cadera baja si un pie queda más abajo (sólo el pie apoyado manda) */
  let need=0;for(const fb of [B.LeftFoot,B.RightFoot]){const P=fb.getWorldPosition(new V3()),hc=P.y+(a.pdrop||0)-h.root.position.y-fy,cw=1-locoSm(.05,.2,hc);need=Math.max(need,-(gH(P.x,P.z)-gR)*cw)}
  const drop=wIK*clamp(need,0,.26)*(1-mw);
  a.pdrop=(a.pdrop||0)+(drop-(a.pdrop||0))*Math.min(1,dt*12);
  h.piv.position.y+=dy-a.pdrop;h.root.updateMatrixWorld(true);
  /* marcha generada */
  const gw=air?0:gaitPose(h,p,a,dt);if(air){h.piv.position.x=0;a.gc0=a.gc1=0}
  if(wIK>.001){
    const ry=h.root.position.y,axis=new V3().crossVectors(F,U).normalize(),S=h.root.scale.x||1,LK=a.gL||(a.gL=[null,null]);
    const leg=(sd,up,lg,ft)=>{const P=ft.getWorldPosition(new V3()),hc=P.y+a.pdrop-ry-fy,cw=1-locoSm(.05,.2,hc),Tg=P.clone();let tilt=0;
      if(gw>.01){
        /* el pie apoyado se queda clavado en el suelo hasta que despega */
        const c=a['gc'+sd]||0;
        if(c>.6&&!LK[sd])LK[sd]=P.clone();else if(c<.25)LK[sd]=null;
        if(LK[sd]){if(LK[sd].distanceToSquared(P)>.0144*S*S)LK[sd].copy(P);Tg.x+=(LK[sd].x-P.x)*c*gw;Tg.z+=(LK[sd].z-P.z)*c*gw}
        const gF=gH(Tg.x,Tg.z);Tg.y=Math.max(Tg.y,gF+fy*.75);
        if(c>.3&&terOn()){const s=(gH(Tg.x+F.x*.25,Tg.z+F.z*.25)-gH(Tg.x-F.x*.25,Tg.z-F.z*.25))/.5;tilt=Math.atan(clamp(s,-1.2,1.2))*c*.7}
      }else{LK[sd]=null;
        const gF=gH(Tg.x,Tg.z),dG=gF-gR;
        Tg.y=P.y+a.pdrop+(dG>0?dG*(.7+.3*cw):cw*dG);Tg.y=Math.max(Tg.y,gF+fy*.7+Math.max(0,ry-gR));
        if(cw>.3&&terOn()){const s=(gH(Tg.x+F.x*.25,Tg.z+F.z*.25)-gH(Tg.x-F.x*.25,Tg.z-F.z*.25))/.5;tilt=Math.atan(clamp(s,-1.2,1.2))*cw*.8}}
      locoLegIK(up,lg,ft,Tg,wIK,F,tilt,axis)};
    leg(0,B.LeftUpLeg,B.LeftLeg,B.LeftFoot);leg(1,B.RightUpLeg,B.RightLeg,B.RightFoot);
  }
  /* respiración agitada tras correr */
  if(a.fat>.05&&mw<.6&&B.Spine1){const ax=new V3().crossVectors(F,U).normalize();B.Spine1.rotateOnWorldAxis(ax,Math.sin(tt*(3+3*a.fat))*.05*a.fat*(1-mw));B.Spine1.updateMatrixWorld(true)}
}
/* =====================================================================
   MAPA 3D DEL VALLE (TAB)
   Maqueta en relieve del mundo: montañas en los bordes y en los Altos del
   Esfuerzo, colinas en los bosques, lagos hundidos, cinco biomas con su
   color, árboles, aldea, templos y molinos. Encima, alfileres con todo lo
   que se puede buscar: capítulos, misiones (!, ?, ✉), objetos de misión,
   cofres, santuarios y recuerdos (con la brújula).
   Cámara orbital: WASD/flechas mover · Q/E girar · Z/X acercar · arrastrar
   para girar · pellizcar o rueda para acercar · tocar un alfiler para
   elegirlo · C/V siguiente/anterior · ENTER marca destino.
   ===================================================================== */
const MAP3={scene:null,cam:null,key:null,pins:[],sel:-1,tx:0,tz:0,yaw:.6,pitch:.95,dist:70,tYaw:.6,tPitch:.95,tDist:70,open:false,ptr:new Map(),drag:null,flyT:0};
const BIOC=['#86c25e','#3f8a46','#8c96a6','#d2b65c','#a85a3c'];
function map3dOk(){return GLOK&&R3.ready&&!!RN&&!(SV.opt&&SV.opt.map2d)}
function mapH(x,z){
  let h=mapH0(x,z);const Lo=typeof avLayout==='function'&&G.L&&G.L.world?avLayout():null;
  if(Lo)for(const s of Lo.shr){const dx=x-s.x,dz=z-s.y;if(dx>9||dx<-9||dz>9||dz<-9)continue;const d=Math.hypot(dx,dz);if(d<9){const b=s.hb!=null?s.hb:(s.hb=mapH0(s.x,s.y));h=b+(h-b)*(d<4.5?0:(d-4.5)/4.5)}}
  for(const p of G.ponds||[]){const dx=x-p.x,dz=z-p.z,R=p.r+1.5;if(dx>R||dx<-R||dz>R||dz<-R)continue;const d=Math.hypot(dx,dz);if(d<R){const k=clamp((d-p.r)/1.5,0,1),deep=-1.1-Math.min(1.6,p.r*.12)*clamp(1-d/p.r,0,1);h=Math.min(h,deep*(1-k)+h*k)}}
  return h;
}
function mapH0(x,z){
  const W=G.wd;if(!W)return 0;const xi=clamp(Math.floor(x),0,WWD-1),zi=clamp(Math.floor(z),0,WHD-1);
  const edge=Math.min(x,WWD-x,z,WHD-z),RW=Math.max(24,Math.min(WWD,WHD)*.05),rim=Math.pow(clamp(1-edge/RW,0,1),1.8)*(16+fbm2(x*.05,z*.05)*14);
  const ri=regionAt(x,z),alt=ri===2?Math.pow(fbm2(x*.05+3,z*.05+9),1.3)*15:ri===4?Math.pow(fbm2(x*.045+7,z*.045+1),1.6)*10:ri===1?fbm2(x*.07+5,z*.07+2)*3:0,hills=(fbm2(x*.04+11,z*.04+4)-.35)*6,forest=W.kind[zi][xi]===1?.7:W.kind[zi][xi]===2?.9:0;
  const sm=v=>v*v*(3-2*v),flat=sm(Math.min(clamp((W.dP[zi][xi]-1.2)/4.5,0,1),clamp((W.dL[zi][xi]-4)/5.5,0,1),clamp((W.dV[zi][xi]-8)/7,0,1)));
  const big=W.dB?bigMount(x,z,W.dB[zi][xi]):0;
  return (Math.max(0,hills)+alt+forest)*flat+big+rim;
}
function map3dBuild(){
  const S=new THREE.Scene();S.background=new THREE.Color('#9ec8e6');S.fog=new THREE.Fog(new THREE.Color('#b8d6ea'),Math.max(WWD,WHD)*.45,Math.max(WWD,WHD)*1.6);
  S.add(new THREE.HemisphereLight(0xdfefff,0x4a5a3a,1.25));const sun=new THREE.DirectionalLight(0xfff2dc,2.1);sun.position.set(60,120,30);S.add(sun);
  const W=G.wd,MS=Math.max(1,Math.round(WWD/320)),nx=Math.round(WWD/MS),nz=Math.round(WHD/MS),g=new THREE.PlaneGeometry(WWD,WHD,nx,nz);g.rotateX(-PI/2);g.translate(WWD/2,0,WHD/2);
  const P=g.attributes.position,col=new Float32Array(P.count*3),c=new THREE.Color(),tmp=new THREE.Color();
  for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),h=gH(x,z);P.setY(i,h);
    const xi=clamp(Math.floor(x),0,WWD-1),zi=clamp(Math.floor(z),0,WHD-1),ri=regionAt(x,z),k=W.kind[zi][xi];
    c.set(BIOC[ri]);if(k===1)c.multiplyScalar(.62);if(k===2)c.lerp(tmp.set('#8a8a86'),.6);
    if(W.dP[zi][xi]<1.3)c.set('#d8c79a');if(W.dV[zi][xi]<9)c.lerp(tmp.set('#d9cfb4'),.35);
    if(h>4)c.lerp(tmp.set('#7d7a74'),clamp((h-4)/5,0,1));if(h>21)c.lerp(tmp.set('#ffffff'),clamp((h-21)/5,0,1));if(h<-.2)c.set('#c9b98a');
    const n=(fbm2(x*.6,z*.6)-.5)*.12;col[i*3]=clamp(c.r+n,0,1);col[i*3+1]=clamp(c.g+n,0,1);col[i*3+2]=clamp(c.b+n,0,1)}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
  S.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,flatShading:true})));
  /* agua */
  const wm=new THREE.MeshStandardMaterial({color:0x3a8ad0,roughness:.15,metalness:.1,transparent:true,opacity:.85,emissive:0x0a2a50});
  for(const p of G.ponds||[]){const m=new THREE.Mesh(new THREE.CircleGeometry(p.r+.9,32),wm);m.rotation.x=-PI/2;m.position.set(p.x,-.35,p.z);S.add(m)}
  /* árboles, rocas y lugares */
  const tr=[],rk=[],M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),SC=new THREE.Vector3();
  for(let z=1;z<WHD-1;z+=MS)for(let x=1;x<WWD-1;x+=MS){const k=W.kind[z][x];if(k===1&&hh(x,z)<.55)tr.push([x+.5,z+.5]);else if(k===2&&hh(x*3,z)<.4)rk.push([x+.5,z+.5])}
  const im=(geo,mat,L,sy,f)=>{const m=new THREE.InstancedMesh(geo,mat,L.length);L.forEach((p,i)=>{const s=f?f(p,i):1;V.set(p[0],gH(p[0],p[1])+sy*s*(geo.type==='ConeGeometry'?MS:1)/2,p[1]);SC.set(s,s,s);Q.setFromAxisAngle(V.clone().set(0,1,0),hh(i,7)*6);M4.compose(V,Q,SC);m.setMatrixAt(i,M4)});S.add(m)};
  if(tr.length)im(new THREE.ConeGeometry(.55*MS,1.9*MS,6),new THREE.MeshStandardMaterial({color:0x2f6a34,roughness:.9,flatShading:true}),tr,1.9,(p,i)=>.8+hh(i,3)*.6);
  if(rk.length)im(new THREE.DodecahedronGeometry(.45,0),new THREE.MeshStandardMaterial({color:0x8a8780,roughness:.95,flatShading:true}),rk,.6,(p,i)=>.7+hh(i,5)*.7);
  const add=(geo,c2,x,z,y,ry)=>{const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:new THREE.Color(c2),roughness:.8,flatShading:true}));m.position.set(x,gH(x,z)+(y||0),z);if(ry)m.rotation.y=ry;S.add(m);return m};
  for(const H of G.houses||[]){add(new THREE.BoxGeometry(2.4,1.4,2.4),'#efe6d4',H.x+1.5,H.y+1.5,.7);add(new THREE.ConeGeometry(2,1.2,4),'#a8442a',H.x+1.5,H.y+1.5,2,PI/4)}
  for(const d of W.dress||[]){if(d.t==='temple'){add(new THREE.BoxGeometry(8,1,8),'#cfc6b2',d.x,d.y,.5);add(new THREE.BoxGeometry(5,4,5),'#e2dacb',d.x,d.y,2.5)}
    else if(d.t==='mill'){add(new THREE.CylinderGeometry(.8,1,3.6,10),'#efe6d4',d.x,d.y,1.8);add(new THREE.ConeGeometry(1.1,1.2,10),'#8a3a26',d.x,d.y,4.2)}
    else if(d.t==='spire')add(new THREE.ConeGeometry(.9,4.2,5),'#6a6660',d.x,d.y,2.1);
    else if(d.t==='cave')add(new THREE.DodecahedronGeometry(2.2,0),'#5c5852',d.x,d.y,.9);
    else if(d.t==='lava'){const m=add(new THREE.CylinderGeometry(1.8,1.8,.1,18),'#ff5a1a',d.x,d.y,.1);m.material.emissive=new THREE.Color('#ff4a10')}
    else if(d.t==='gtree'){add(new THREE.CylinderGeometry(.4,.6,3,8),'#5a3a24',d.x,d.y,1.5);add(new THREE.SphereGeometry(2.2,8,6),'#3f8a46',d.x,d.y,4)}}
  const cam=new THREE.PerspectiveCamera(42,16/9,.5,Math.max(800,Math.max(WWD,WHD)*2.6));
  MAP3.scene=S;MAP3.cam=cam;MAP3.key=G.wd;MAP3.pinG=new THREE.Group();S.add(MAP3.pinG);
}
/* alfileres: todo lo que se puede buscar */
function map3dPins(){
  const L=[],p=G.p,a=typeof AVS==='function'?AVS():null,Lo=typeof avLayout==='function'?avLayout():null;
  for(let i=0;i<=unl();i++){const l=LMK[i];L.push({ft:1,li:i,x:l.x,z:l.y,c:G.done[i]?'#c9a640':'#ffd84a',t:'cap',lab:(LV[i].boss?(LV[i].boss==='final'?'JEFE FINAL':'MINI-JEFE'):'CAPÍTULO '+(i+1)),d:LV[i].n+(G.done[i]?' · completado ✓':' · '+(LV[i].desc||'')),big:!G.done[i]})}
  for(const n of G.npcs||[]){const m=npcMark(n);if(!m)continue;const q=n.q,st=qS(q.id);L.push({x:n.x/T,z:n.y/T,c:m[1],t:'npc',lab:m[0]+' '+n.name,d:(m[0]==='!'?'Misión nueva: ':m[0]==='?'?'Recompensa lista: ':'')+q.n+(st&&st.st==='active'?' · '+q.d:''),big:m[0]!=='…'})}
  for(const it of G.qitems||[])if(!it.got)L.push({x:it.x,z:it.y,c:'#ffe27a',t:'item',lab:'Objeto de misión',d:it.q.n});
  for(const ch of G.chests||[])if(!ch.open)L.push({x:ch.x,z:ch.y,c:'#ffb347',t:'chest',lab:'Cofre',d:ch.q.n+' · '+ch.q.d});
  if(Lo){for(const s of Lo.shr){const st=shrState(s.id);L.push({ft:!!st.seen,x:s.x,z:s.y,c:st.seen?s.c:'#9aa4b8',t:'shr',lab:st.seen?s.n:'Santuario sin descubrir',d:st.done?'Superado ✓':st.seen?s.h:'Explora '+REG[s.i].n+' para encontrarlo.',big:!st.done})}
    if(a&&hasItem('brujula'))for(const m of Lo.mem)if(!a.mem.includes(m.id))L.push({x:m.x,z:m.y,c:'#bfe8ff',t:'mem',lab:'Recuerdo',d:'Un recuerdo escondido en '+REG[m.ri].n})}
  L.push({ft:1,x:VILLAGE.x+.5,z:VILLAGE.y+.5,c:'#f2e6c8',t:'vil',lab:'Aldea',d:'El corazón del valle'});
  return L;
}
function map3dOpen(){
  if(MAP3.key!==G.wd||!MAP3.scene)map3dBuild();
  const g=MAP3.pinG;while(g.children.length)g.remove(g.children[0]);
  MAP3.pins=map3dPins();const PS=MAP3.ps=Math.max(1,Math.max(WWD,WHD)/300),stem=new THREE.CylinderGeometry(.08*PS,.08*PS,1,6),head=new THREE.OctahedronGeometry(.7*PS,0);
  for(const q of MAP3.pins){const h=gH(q.x,q.z),len=(q.big?7:5)*Math.max(1,MAP3.ps||1),c=new THREE.Color(q.c);
    const s=new THREE.Mesh(stem,new THREE.MeshBasicMaterial({color:c}));s.scale.y=len;s.position.set(q.x,h+len/2,q.z);g.add(s);
    const hd=new THREE.Mesh(head,new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.7}));hd.position.set(q.x,h+len+.6,q.z);hd.scale.setScalar(q.big?1.25:.9);g.add(hd);q.m=hd;q.y=h+len+.6}
  const pg=new THREE.Group(),ar=new THREE.Mesh(new THREE.ConeGeometry(1.1,2.6,3),new THREE.MeshBasicMaterial({color:0x5ad8ff}));ar.rotation.x=PI/2;pg.add(ar);
  const bm=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,40,8,1,true),new THREE.MeshBasicMaterial({color:0x5ad8ff,transparent:true,opacity:.25,depthWrite:false}));bm.position.y=20;pg.add(bm);g.add(pg);MAP3.me=pg;
  if(G.wpt){const wb=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,60,10,1,true),new THREE.MeshBasicMaterial({color:0x7dffd8,transparent:true,opacity:.35,depthWrite:false}));wb.position.set(G.wpt.x/T,30,G.wpt.y/T);g.add(wb)}
  const px=G.p.x/T,pz=G.p.y/T;MAP3.maxD=Math.max(190,Math.max(WWD,WHD)*.85);MAP3.ps=Math.max(1,Math.max(WWD,WHD)/300);MAP3.tx=px;MAP3.tz=pz;MAP3.tDist=Math.min(MAP3.maxD,90*MAP3.ps);MAP3.dist=24;MAP3.tPitch=.95;MAP3.pitch=1.25;MAP3.yaw=MAP3.tYaw=-CY+PI/2;MAP3.flyT=0;
  if(MAP3.sel<0||MAP3.sel>=MAP3.pins.length){const o=worldObj();MAP3.sel=0;if(o){let bd=1e9;MAP3.pins.forEach((q,i)=>{const d=Math.hypot(q.x-o.x/T,q.z-o.y/T);if(d<bd){bd=d;MAP3.sel=i}})}}
  MAP3.open=true;sfx('select');
}
function map3dTick(dt){
  if(!MAP3.open)map3dOpen();
  if(pr('Tab','Escape','KeyN','KeyP')){MAP3.open=false;state='play';sfx('select');return}
  const sp=MAP3.dist*.9*dt,cy=Math.cos(MAP3.yaw),sy=Math.sin(MAP3.yaw);let mx=0,mz=0;
  if(dn('KeyW','ArrowUp'))mz-=1;if(dn('KeyS','ArrowDown'))mz+=1;if(dn('KeyA','ArrowLeft'))mx-=1;if(dn('KeyD','ArrowRight'))mx+=1;
  if(mx||mz){MAP3.tx+=(mx*cy+mz*sy)*sp;MAP3.tz+=(-mx*sy+mz*cy)*sp;MAP3.follow=false}
  MAP3.tx=clamp(MAP3.tx,0,WWD);MAP3.tz=clamp(MAP3.tz,0,WHD);
  if(dn('KeyQ'))MAP3.tYaw+=1.6*dt;if(dn('KeyE'))MAP3.tYaw-=1.6*dt;if(dn('KeyZ'))MAP3.tDist*=1-dt*1.2;if(dn('KeyX'))MAP3.tDist*=1+dt*1.2;
  if(dn('KeyR'))MAP3.tPitch=clamp(MAP3.tPitch+dt,.35,1.45);if(dn('KeyF'))MAP3.tPitch=clamp(MAP3.tPitch-dt,.35,1.45);
  MAP3.tDist=clamp(MAP3.tDist,14,MAP3.maxD||190);
  if(pr('KeyC','KeyV')&&MAP3.pins.length){MAP3.sel=(MAP3.sel+(pr('KeyC')?1:-1)+MAP3.pins.length)%MAP3.pins.length;map3dFocus();sfx('select')}
  if(pr('Enter','Space'))map3dMark();
  if(pr('KeyT')){map3dTravel();return}
  MAP3.flyT=Math.min(1,MAP3.flyT+dt*.9);const k=1-Math.exp(-dt*6);
  MAP3.yaw+=(MAP3.tYaw-MAP3.yaw)*k;MAP3.pitch+=(MAP3.tPitch-MAP3.pitch)*k*.7;MAP3.dist+=(MAP3.tDist-MAP3.dist)*k*(MAP3.flyT<1?.5:1);
  if(MAP3.focus){MAP3.tx+=(MAP3.focus[0]-MAP3.tx)*k;MAP3.tz+=(MAP3.focus[1]-MAP3.tz)*k;if(Math.hypot(MAP3.focus[0]-MAP3.tx,MAP3.focus[1]-MAP3.tz)<.3)MAP3.focus=null}
}
function map3dFocus(){const q=MAP3.pins[MAP3.sel];if(q){MAP3.focus=[q.x,q.z];MAP3.tDist=Math.min(MAP3.tDist,60)}}
/* viaje rápido a portales, aldea y santuarios descubiertos */
function map3dTravel(){
  const q=MAP3.pins[MAP3.sel];if(!q||!q.ft){uiToast('Solo puedes viajar a la aldea, a portales abiertos y a santuarios descubiertos',3);sfx('deny');return}
  if(G.enemies.some(e=>!e.dead&&hyp(e.x-G.p.x,e.y-G.p.y)<9*T)){uiToast('No puedes viajar con hábitos cerca',2.4);sfx('deny');return}
  MAP3.open=false;state='play';sfx('reveal');
  fadeTo(()=>{const lm=q.li!=null&&G.lmk?G.lmk[Math.min(q.li,G.lmk.length-1)]:null,f=lm?freeNear(q.x-lm.ux*4.5,q.z-lm.uz*4.5):freeNear(q.x+3,q.z+3.5),p=G.p;p.x=f[0]*T;p.y=f[1]*T;
    {const dx=f[0]-q.x,dz=f[1]-q.z,dl=Math.hypot(dx,dz)||1;CY=CYV=Math.atan2(dx/dl,dz/dl);p.face=Math.atan2(-dz,-dx);if(p.an)p.an.vf=p.face}p.vmx=p.vmy=p.kx=p.ky=0;p.gy=null;G.c3={x:p.x,y:p.y,vx:0,vy:0};G.lastCam=null;G.camBlend=0;
    G.enemies.forEach(e=>e.dead=true);if(typeof strWarm==='function')strWarm();msg('Viaje rápido · '+q.lab,2.6);ach('viajero')});
}
function map3dMark(){const q=MAP3.pins[MAP3.sel];if(!q)return;if(G.wpt&&Math.abs(G.wpt.x-q.x*T)<1&&Math.abs(G.wpt.y-q.z*T)<1){G.wpt=null;uiToast('Destino quitado',1.8)}else{G.wpt={x:q.x*T,y:q.z*T,txt:q.lab};uiToast('Destino marcado: '+q.lab+' · sigue la flecha',2.6)}sfx('get');map3dOpen()}
function drawMap3D(){
  if(!MAP3.open)map3dOpen();resizeRender();const C=MAP3.cam,ty=gH(MAP3.tx,MAP3.tz),cp=Math.cos(MAP3.pitch),sp=Math.sin(MAP3.pitch);
  C.position.set(MAP3.tx+Math.sin(MAP3.yaw)*cp*MAP3.dist,ty+sp*MAP3.dist,MAP3.tz+Math.cos(MAP3.yaw)*cp*MAP3.dist);C.lookAt(MAP3.tx,ty,MAP3.tz);
  C.aspect=16/9;C.updateProjectionMatrix();
  const p=G.p;if(MAP3.me){const h=gH(p.x/T,p.y/T);MAP3.me.position.set(p.x/T,h+2+Math.sin(tt*4)*.3,p.y/T);MAP3.me.rotation.y=-(p.an?p.an.vf:p.face)+PI/2}
  MAP3.pins.forEach((q,i)=>{if(!q.m)return;q.m.rotation.y=tt*1.5+i;const s=(q.big?1.25:.9)*(i===MAP3.sel?1.5+.15*Math.sin(tt*6):1);q.m.scale.setScalar(s)});
  const tm=RN.toneMapping;RN.setRenderTarget(null);RN.render(MAP3.scene,C);RN.toneMapping=tm;
}
function mapProj(x,y,z){const v=new THREE.Vector3(x,y,z).project(MAP3.cam);if(v.z>1)return null;return[(v.x*.5+.5)*960,(1-(v.y*.5+.5))*540]}
function drawMap3DUI(){
  if(!MAP3.cam)return;
  /* etiquetas de alfileres cercanos al centro y el elegido */
  MAP3.pins.forEach((q,i)=>{const s=mapProj(q.x,q.y+1.4,q.z);q.sp=s;if(!s)return;const sel=i===MAP3.sel;if(!sel&&!q.big&&MAP3.dist>90)return;
    if(sel||MAP3.dist<75||q.big){ctx.font='bold '+(sel?13:10)+'px '+FNT;const w=ctx.measureText(q.lab).width+14;ctx.globalAlpha=sel?1:.85;rr(s[0]-w/2,s[1]-22,w,18,6);ctx.fillStyle=sel?'rgba(10,20,40,.92)':'rgba(10,12,26,.7)';ctx.fill();ctx.strokeStyle=q.c;ctx.lineWidth=sel?2:1;ctx.stroke();txt(q.lab,s[0],s[1]-13,sel?13:10,sel?'#fff':q.c,'center',false);ctx.globalAlpha=1}});
  const me=mapProj(G.p.x/T,gH(G.p.x/T,G.p.y/T)+4.5,G.p.y/T);if(me)txt('TÚ',me[0],me[1]-10,12,'#5ad8ff','center',true);
  /* cabecera */
  chPath(16,14,400,44,12);ctx.fillStyle='rgba(6,10,24,.82)';ctx.fill();ctx.strokeStyle='rgba(90,216,255,.8)';ctx.lineWidth=1.5;ctx.stroke();
  txt('MAPA 3D · EL VALLE DE LA SENDA',30,31,15,'#ffd84a','left',true,FSER);txt('Capítulos '+(G.prog||0)+'/20 · Misiones '+qDone()+'/'+SQ.length+(typeof AVS==='function'?' · Recuerdos '+AVS().mem.length+'/15':''),30,48,11,'#cfe8ff','left',false);
  /* ficha del alfiler elegido */
  const q=MAP3.pins[MAP3.sel];
  if(q){panel(664,14,280,196);txt(q.lab,680,42,15,q.c,'left',true);const d=Math.hypot(q.x-G.p.x/T,q.z-G.p.y/T);txt('A '+Math.round(d*2)+' m de ti · '+REG[regionAt(q.x,q.z)].n,680,62,10,'#9fb4c8','left',false);
    wrap(q.d||'',250,11).slice(0,5).forEach((l,i)=>txt(l,680,84+i*15,11,'#e8eeff','left',false));
    const on=G.wpt&&Math.abs(G.wpt.x-q.x*T)<1&&Math.abs(G.wpt.y-q.z*T)<1;
    if(q.ft){uiBtn(on?'QUITAR DESTINO':'MARCAR DESTINO',680,164,122,30,map3dMark,{sz:11});uiBtn('VIAJAR  [T]',808,164,120,30,map3dTravel,{sz:11})}
    else uiBtn(on?'QUITAR DESTINO  [ENTER]':'MARCAR DESTINO  [ENTER]',680,164,248,30,map3dMark,{sz:12})}
  uiBtn('◀',664,218,40,28,()=>{MAP3.sel=(MAP3.sel-1+MAP3.pins.length)%MAP3.pins.length;map3dFocus()},{sz:12});uiBtn('▶',904,218,40,28,()=>{MAP3.sel=(MAP3.sel+1)%MAP3.pins.length;map3dFocus()},{sz:12});
  txt((MAP3.sel+1)+' / '+MAP3.pins.length+'  ·  C / V',804,233,11,'#cfe8ff','center',false);
  uiBtn('VISTA 2D',780,500,80,26,()=>{SV.opt.map2d=true;saveSV()},{sz:10});uiBtn('CERRAR',866,500,78,26,()=>{MAP3.open=false;state='play'},{sz:10});
  /* leyenda y ayuda */
  const lg=[['#ffd84a','Capítulo'],['#ffd84a','! Misión'],['#7dffb0','? Recompensa'],['#ffb347','Cofre'],['#9fd8ff','Santuario'],['#bfe8ff','Recuerdo']];
  chPath(16,456,410,70,12);ctx.fillStyle='rgba(6,10,24,.78)';ctx.fill();ctx.strokeStyle='rgba(90,216,255,.5)';ctx.lineWidth=1;ctx.stroke();
  lg.forEach((l,i)=>{const x=30+(i%3)*132,y=472+((i/3)|0)*16;ctx.fillStyle=l[0];ctx.beginPath();ctx.arc(x,y,4,0,PI*2);ctx.fill();txt(l[1],x+10,y,10,'#dfe6ff','left',false)});
  txt('WASD mover · Q/E girar · Z/X zoom · R/F inclinar · T viajar · TAB cerrar',30,512,10,'#9fb4c8','left',false);
}
/* toque y ratón sobre el mapa */
(function(){
  const st=document.getElementById('stage');if(!st)return;
  const pos=e=>{const r=st.getBoundingClientRect();return[(e.clientX-r.left)/r.width*960,(e.clientY-r.top)/r.height*540]};
  st.addEventListener('pointerdown',e=>{if(state!=='map'||!MAP3.open)return;MAP3.ptr.set(e.pointerId,pos(e));MAP3.drag={p:pos(e),moved:0,d0:null}});
  st.addEventListener('pointermove',e=>{if(state!=='map'||!MAP3.ptr.has(e.pointerId))return;const q=pos(e),o=MAP3.ptr.get(e.pointerId);MAP3.ptr.set(e.pointerId,q);
    if(MAP3.ptr.size>=2){const [a,b]=[...MAP3.ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(MAP3.drag.d0){MAP3.tDist=clamp(MAP3.tDist*MAP3.drag.d0/d,14,MAP3.maxD||190)}MAP3.drag.d0=d;MAP3.drag.moved=99;return}
    const dx=q[0]-o[0],dy=q[1]-o[1];MAP3.drag.moved+=Math.abs(dx)+Math.abs(dy);if(e.shiftKey||e.buttons===2){const cy=Math.cos(MAP3.yaw),sy=Math.sin(MAP3.yaw),k=MAP3.dist/400;MAP3.tx-=(dx*cy+dy*sy)*k;MAP3.tz-=(-dx*sy+dy*cy)*k}
    else{MAP3.tYaw-=dx*.008;MAP3.tPitch=clamp(MAP3.tPitch+dy*.006,.35,1.45)}});
  const up=e=>{if(!MAP3.ptr.has(e.pointerId))return;MAP3.ptr.delete(e.pointerId);if(state!=='map'||!MAP3.drag)return;
    if(MAP3.drag.moved<8&&MAP3.ptr.size===0){const p=MAP3.drag.p;if(p[0]>660&&p[1]<250||p[1]>495)return;let bi=-1,bd=40;MAP3.pins.forEach((q,i)=>{if(!q.sp)return;const d=Math.hypot(q.sp[0]-p[0],q.sp[1]+8-p[1]);if(d<bd){bd=d;bi=i}});if(bi>=0){MAP3.sel=bi;sfx('select')}}
    if(MAP3.ptr.size===0)MAP3.drag=null};
  st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
  st.addEventListener('wheel',e=>{if(state!=='map')return;e.preventDefault();MAP3.tDist=clamp(MAP3.tDist*(1+Math.sign(e.deltaY)*.12),14,MAP3.maxD||190)},{passive:false});
})();
/* ================= desenfoque de movimiento de cámara (configurable, apagado por defecto) =================
   Usa la profundidad de la escena que ya queda en una textura: con ella reconstruye dónde estaba cada píxel en el
   fotograma anterior y difumina a lo largo de ese recorrido (8 muestras). Solo cuenta el movimiento de la cámara,
   no el de cada personaje. Se salta cuando la cámara no se mueve (no cuesta nada) y en los cortes de plano.
   Va justo después de dibujar la escena y antes de la oclusión: así nunca lee la profundidad del búfer en el que
   escribe. Opciones: NO / SUAVE / FUERTE. */
const MB={pass:null,prev:new THREE.Matrix4(),cur:new THREE.Matrix4(),inv:new THREE.Matrix4(),pp:new THREE.Vector3(),pq:new THREE.Quaternion(),has:false,on:false,cut:false,amt:0};
function mbEnsure(){
  if(MB.pass||!COMP||!COMP.renderTarget1.depthTexture)return MB.pass;
  MB.pass=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null},tDepth:{value:null},uInv:{value:new THREE.Matrix4()},uPrev:{value:new THREE.Matrix4()},uAmt:{value:0}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:[
      'uniform sampler2D tDiffuse;uniform sampler2D tDepth;uniform mat4 uInv;uniform mat4 uPrev;uniform float uAmt;varying vec2 vUv;',
      'void main(){',
      ' float z=texture2D(tDepth,vUv).x;',
      ' vec4 w=uInv*vec4(vUv*2.0-1.0,z*2.0-1.0,1.0);w/=w.w;',
      ' vec4 p=uPrev*w;p/=p.w;',
      ' vec2 v=(vUv-(p.xy*0.5+0.5))*uAmt;float l=length(v);if(l>0.035)v*=0.035/l;',
      ' vec4 c=texture2D(tDiffuse,vUv);',
      ' for(int i=1;i<8;i++){c+=texture2D(tDiffuse,vUv+v*(float(i)/7.0-0.5));}',
      ' gl_FragColor=c/8.0;',
      '}'].join('\n')});
  MB.pass.enabled=false;COMP.insertPass(MB.pass,1);   /* justo tras dibujar la escena */
  return MB.pass;
}
/* antes de cada fotograma del compositor: decide si hace falta y prepara las matrices */
function mbPre(){
  const t=performance.now(),dt=MB.t?(t-MB.t)/1000:1/60;MB.t=t;
  const lv=(SV.opt&&SV.opt.mb)|0;
  if(!lv||!CAM){if(MB.pass)MB.pass.enabled=false;MB.has=false;MB.on=false;return}
  const P=mbEnsure();if(!P){MB.on=false;return}
  CAM.updateMatrixWorld();MB.cur.multiplyMatrices(CAM.projectionMatrix,CAM.matrixWorldInverse);
  /* corte de plano: salto grande de posición o de giro, o vuelta tras una pausa/menú (hueco de más de 0,25 s) → no se difumina ese fotograma */
  const dp=MB.has?MB.pp.distanceTo(CAM.position):0,dq=MB.has?2*Math.acos(Math.min(1,Math.abs(MB.pq.dot(CAM.quaternion)))):0;
  MB.cut=MB.has&&(dp>3||dq>.6||dt>.25);
  let moved=false;if(MB.has&&!MB.cut){const a=MB.cur.elements,b=MB.prev.elements;for(let i=0;i<16;i++)if(Math.abs(a[i]-b[i])>1e-5){moved=true;break}}
  MB.on=moved;P.enabled=moved;
  if(moved){
    const k=(lv===2?.9:.5)*clamp((1/60)/Math.max(1e-3,dt||1/60),.25,1);MB.amt=k;
    P.uniforms.uAmt.value=k;P.uniforms.uInv.value.copy(MB.inv.copy(MB.cur).invert());P.uniforms.uPrev.value.copy(MB.prev);
    P.uniforms.tDepth.value=COMP.readBuffer.depthTexture;
  }
  MB.prev.copy(MB.cur);MB.pp.copy(CAM.position);MB.pq.copy(CAM.quaternion);MB.has=true;
}
/* ================= combate AAA: reacciones, equilibrio, acercamiento al objetivo y variaciones =================
   Todo es aditivo: los golpes, el aturdimiento y el remate existentes siguen igual. */

/* ---- reacción del enemigo según el impacto: ligera, pesada o derribo (el aturdido ya existía: stunT) ---- */
const RX_T={ligera:.18,pesada:.34,derribo:1.05};
function hitReact(e,d,a,kb){
  if(!e||e.type==='boss')return;
  const rk=e.type!=='imp'&&kb>=400?'derribo':(d>=2||kb>=200)?'pesada':'ligera';
  if(e.rk==='derribo'&&e.rt>.3&&rk!=='derribo')return;   /* un golpe flojo no interrumpe la caída */
  e.rk=rk;e.rt=e.rt0=RX_T[rk];e.ha=a;
  if(rk==='derribo'&&!e.mir)e.kd=Math.max(e.kd||0,.85);    /* en el suelo no ataca (lo decide quien manda en los enemigos) */
}
/* pose de la reacción sobre el objeto 3D del enemigo (g); devuelve true si la aplicó */
function rxPose(e,g,dt){
  if(!(e.rt>0)||e.ha==null||e.type==='boss')return false;
  e.rt=Math.max(0,e.rt-dt);const u=1-e.rt/e.rt0;let k;
  if(e.rk==='derribo')k=u<.22?sm3(0,.22,u)*1.45:u<.72?1.45:1.45*(1-sm3(.72,1,u));   /* cae, queda tendido y se levanta */
  else k=Math.sin(Math.min(1,u*1.15)*PI)*(e.rk==='pesada'?.75:.42);
  g.rotation.x+=Math.sin(e.ha)*k;g.rotation.z-=Math.cos(e.ha)*k;
  const pu=(e.rk==='derribo'?.2:.1)*Math.min(1,k);g.position.x+=Math.cos(e.ha)*pu;g.position.z+=Math.sin(e.ha)*pu;
  if(e.rk==='pesada')g.scale.y*=1-.12*Math.sin(u*PI);
  return true;
}

/* ---- equilibrio del jugador: varios golpes seguidos lo hacen tambalearse; rodar lo recupera ---- */
const STAG_T=.5;
function poiseHit(p,src){
  if(p.hp<=0)return;
  p.poise=(p.poise==null?100:p.poise)-(src&&(src.type==='boss'||src.elite)?55:34);p.poiseT=1.4;
  if(p.poise<=0){p.poise=100;p.stag=p.stag0=STAG_T;p.sw=0;p.chg=0;fl(p.x,p.y-26,'¡TAMBALEO!','#ffb08a')}
}
function poiseTick(p,dt){p.poiseT=(p.poiseT||0)-dt;if(p.poiseT<=0&&(p.poise==null||p.poise<100))p.poise=Math.min(100,(p.poise==null?100:p.poise)+40*dt)}
/* devuelve true mientras el tambaleo bloquea al jugador */
function stagTick(p,dt){
  if(!(p.stag>0))return false;
  p.stag-=dt;p.sw=0;p.chg=0;p.moving=false;
  if((pr('KeyL','ShiftLeft','ShiftRight')||p.bufL>0)&&p.stag0-p.stag>=.12){p.stag=0;p.rollCD=0;p.bufL=.15;fl(p.x,p.y-26,'¡RECUPERADO!','#9fe0ff');return false}
  if(p.stag<=0)p.stag=0;
  mv(p,p.kx*dt,p.ky*dt);const k=Math.exp(-6*dt);p.kx*=k;p.ky*=k;
  return p.stag>0;
}

/* ---- acercamiento al objetivo (motion warping) con límite: ≤78 px y ±1,3 rad, como mucho 46 px de avance ---- */
function warpStart(p){
  let t=p.lock&&!p.lock.dead?p.lock:null;
  if(!t){const e=nearest(78);if(e&&Math.abs(angD(Math.atan2(e.y-p.y,e.x-p.x),p.face))<1.3)t=e}
  if(!t||hyp(t.x-p.x,t.y-p.y)>78+t.r){p.wpT=0;return false}
  p.face=Math.atan2(t.y-p.y,t.x-p.x);
  const w=clamp(hyp(t.x-p.x,t.y-p.y)-(t.r||6)-(p.r||6)-6,-6,46);
  p.wpx=Math.cos(p.face)*w;p.wpy=Math.sin(p.face)*w;p.wpT=.08;return true;
}
function warpTick(p,dt){if(!(p.wpT>0))return;const s=Math.min(dt,p.wpT)/.08;mv(p,p.wpx*s,p.wpy*s);p.wpT-=dt}

/* ---- variación de golpe: nunca la misma dos veces seguidas ---- */
function swingVar(p){p.swV=(((p.swV==null?0:p.swV)+1+(Math.random()*2|0))%3)}

/* ---- variaciones de reposo: tras 6 s quieto, mira alrededor, se estira o revisa la espada ---- */
const IDLE_D=2.6;
function idleTick(p,dt){
  const quiet=state==='play'&&!p.moving&&!(p.sw>0)&&!p.shield&&!(p.rl>0)&&!(p.chg>0)&&!(p.jmp>0)&&!(p.spin>0)&&!(p.stag>0)&&!p.hv&&!p.emo&&p.vic==null&&!p.dead;
  if(!quiet){p.idle=0;p.idleV=null;return}
  p.idle=(p.idle||0)+dt;
  if(p.idleV!=null){p.idleT2+=dt;if(p.idleT2>=IDLE_D){p.idleV=null;p.idle=0}}
  else if(p.idle>6){p.idleV=((p.idleL==null?0:p.idleL)+1+(Math.random()*2|0))%3;p.idleL=p.idleV;p.idleT2=0}
}

/* ---- capa de pose para jugabilidad (tambaleo, reposo; luego emotes y victoria) ----
   mismo vocabulario que la actuación de las cinemáticas: aimBone y direcciones en el espacio del personaje */
function movePose(p,a,B,F,side,U,h){
  if(!B||!B.Spine)return;
  const D=(x,y,z)=>F.clone().multiplyScalar(x).addScaledVector(U,y).addScaledVector(side,z);
  if(p.stag>0){
    const k=Math.min(1,(p.stag0-p.stag)*9)*Math.min(1,p.stag*6),wob=Math.sin((p.stag0-p.stag)*16)*.16;
    aimBone(B.Spine,B.Spine1,D(-.38,1,wob),k*.85);aimBone(B.Neck,B.Head,D(-.32,1,-wob),k);
    aimBone(B.RightArm,B.RightForeArm,D(-.3,.5+wob,.8),k*.8);aimBone(B.LeftArm,B.LeftForeArm,D(-.15,-.6,-.75),k*.8);return}   /* un brazo arriba y otro abajo: desequilibrio */
  if(p.vic!=null){   /* victoria: espada en alto y puño del otro brazo */
    const k=Math.min(1,p.vic*4)*(1-sm3(2.6,3.2,p.vic)),pump=Math.sin(Math.min(1,p.vic*1.6)*PI)*.3;
    aimBone(B.RightArm,B.RightForeArm,D(.15,1,.25),k);aimBone(B.RightForeArm,B.RightHand,D(.05,1,.05),k);aimBone(B.LeftArm,B.LeftForeArm,D(.2,-.4,-.7),k*.8);
    aimBone(B.LeftForeArm,B.LeftHand,D(.6,.5+pump,-.2),k*.8);aimBone(B.Spine1,B.Spine2,D(-.1,1,0),k*.5);aimBone(B.Neck,B.Head,D(.25,1,0),k);return}
  if(p.emo){emoPose(p,h,B,D);return}
  if(p.idleV!=null&&p.idleT2!=null){
    const u=clamp(p.idleT2/IDLE_D,0,1),k=Math.sin(u*PI)*Math.min(1,p.idleT2*4),t=p.idleT2;
    if(p.idleV===0)aimBone(B.Neck,B.Head,D(.55,.08,Math.sin(t*2.2)*.85),k);
    else if(p.idleV===1){aimBone(B.RightArm,B.RightForeArm,D(-.05,1,.28),k);aimBone(B.RightForeArm,B.RightHand,D(0,1,.05),k);
      aimBone(B.LeftArm,B.LeftForeArm,D(-.05,1,-.28),k);aimBone(B.LeftForeArm,B.LeftHand,D(0,1,-.05),k);aimBone(B.Spine1,B.Spine2,D(-.16,1,0),k*.6)}
    else{aimBone(B.RightArm,B.RightForeArm,D(.7,-.3,.35),k);aimBone(B.RightForeArm,B.RightHand,D(.55,.55,-.35),k);aimBone(B.Neck,B.Head,D(.6,-.55,.22),k)}}
}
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
/* =====================================================================
   TRANSPORTE ONLINE POR WEBSOCKET (protocolo v1)
   Imita la interfaz del «room» de Claude que usa el modo online (OL):
   presence, peers, onPeers, onConnection, connected, join(nombre) → sala
   con las mismas llamadas y leave(). Así OL funciona igual dentro de Claude
   (room) y fuera de Claude (este servidor).
   - Latido cada 5 s; sin noticias en 15 s se reconecta.
   - Reconexión con espera creciente: 1, 2, 4, 8 y 15 s (con algo de azar).
   - Al reconectar vuelve a entrar a sus salas y reenvía su presencia.
   - Todo lo recibido se trata como no confiable (lo valida OL).
   ===================================================================== */
const WSR_DEF='wss://senda-salas.onrender.com/ws',WSR_PROTO=1,WSR_RE=/^[a-z0-9][a-z0-9_.-]{0,47}$/;
function wsrUrl(){
  try{const q=new URLSearchParams(location.search).get('srv');if(q&&/^wss?:\/\/[^\s]+$/.test(q))return q}catch(e){}
  if(typeof window.SENDA_WS==='string'&&/^wss?:\/\//.test(window.SENDA_WS))return window.SENDA_WS;
  /* en tu computadora o tu red local: el servidor que va con el juego; en la web publicada: el servidor de salas de Render */
  const h=location.hostname;if(/^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[?::1\]?)$/.test(h)||location.protocol!=='https:')return (location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws';
  return WSR_DEF;
}
function wsrCreate(){
  const S={ws:null,id:null,conn:false,dead:false,why:'',tries:0,retryAt:0,timer:null,lastRx:0,rq:0,wait:new Map(),rooms:new Map(),connL:[],ever:false,ping:null};
  const lag=()=>Math.max(0,+(window.NETLAG||0));
  const later=(f)=>{const d=lag();if(d)setTimeout(f,d);else f()};
  /* prueba: NETJIT añade a lo recibido un retraso aleatorio de 0..NETJIT ms sin desordenar (como una conexión irregular) */
  let jitAt=0;const laterIn=(f)=>{const j=Math.max(0,+(window.NETJIT||0));if(!j){later(f);return}const now=performance.now(),at=Math.max(jitAt,now+lag()+Math.random()*j);jitAt=at;setTimeout(f,at-now)};
  function raw(o){const s=JSON.stringify(o);NETST.bo+=s.length;NETST.mo++;later(()=>{if(S.ws&&S.ws.readyState===1)try{S.ws.send(s)}catch(e){}})}
  const sentOf=o=>{const js={};for(const k in o)js[k]=JSON.stringify(o[k]);return js};
  /* ---- una sala (el vestíbulo es la sala '') ---- */
  function mkRoom(name){
    const R={name,pres:new Map(),cache:new Map(),mine:{},peerL:[],connL:[],errL:[],snap:Object.freeze([]),dirty:true,queued:false,left:false,joined:name===''};
    R.build=()=>{const out=[];for(const [peer,p] of R.pres){const me=peer===S.id;let o=R.cache.get(peer);if(!o||o.presence!==p||o.isMe!==me){o=Object.freeze({peer,by:null,isMe:me,sameTab:me,kind:'viewer',guest:false,presence:p,updatedAt:Date.now()});R.cache.set(peer,o)}out.push(o)}
      for(const k of [...R.cache.keys()])if(!R.pres.has(k))R.cache.delete(k);R.snap=Object.freeze(out);R.dirty=false};
    R.fire=()=>{R.dirty=true;if(R.queued)return;R.queued=true;queueMicrotask(()=>{R.queued=false;if(R.left)return;R.build();const ch={peers:R.snap,joined:[],left:[],updated:[]};for(const f of R.peerL.slice())try{f(ch)}catch(e){console.warn('online',e)}})};
    R.api=Object.freeze({
      name,
      presence(patch){
        if(R.left)return Promise.reject({code:'invalid_argument',message:'Ya saliste de esta sala'});
        if(!patch||typeof patch!=='object')return Promise.reject({code:'invalid_argument',message:'Presencia no válida'});
        const cur=Object.assign({},R.mine);for(const k in patch){if(patch[k]===null)delete cur[k];else cur[k]=patch[k]}
        const js=sentOf(cur);let n=2;for(const k in js)n+=k.length+js[k].length+4;
        if(n>1365&&new TextEncoder().encode(JSON.stringify(cur)).length>4096)return Promise.reject({code:'invalid_argument',message:'Presencia de más de 4 KiB'});
        R.mine=Object.freeze(cur);if(S.id)R.pres.set(S.id,R.mine);R.fire();
        if(S.conn&&R.joined){
          /* con un servidor que entiende parches se envían solo las claves que cambiaron */
          if(S.pp&&R.sent){const ch={},del=[];let c=0;for(const k in js)if(R.sent[k]!==js[k]){ch[k]=cur[k];c++}for(const k in R.sent)if(!(k in js))del.push(k);
            if(c||del.length)raw(del.length?{t:'pp',room:name,p:ch,d:del}:{t:'pp',room:name,p:ch})}
          else raw({t:'pres',room:name,p:R.mine});
          R.sent=js}
        return Promise.resolve();
      },
      peers(){if(R.dirty)R.build();return R.snap},
      onPeers(fn,onErr){if(typeof fn!=='function')throw new TypeError('onPeers');R.peerL.push(fn);if(onErr)R.errL.push(onErr);
        queueMicrotask(()=>{if(R.dirty)R.build();try{fn({peers:R.snap,joined:R.snap,left:[],updated:[]})}catch(e){}});return()=>{R.peerL=R.peerL.filter(f=>f!==fn)}},
      onConnection(fn,onErr){if(typeof fn!=='function')throw new TypeError('onConnection');R.connL.push(fn);if(onErr)R.errL.push(onErr);queueMicrotask(()=>{try{fn(S.conn)}catch(e){}});return()=>{R.connL=R.connL.filter(f=>f!==fn)}},
      connected(){return S.conn},
      emit(){return Promise.reject({code:'not_permitted',message:'Solo presencia'})},
      on(){return()=>{}},
      join:name===''?(n=>wsrJoin(n)):undefined,
      leave:name===''?undefined:(()=>{if(R.left)return Promise.resolve();R.left=true;S.rooms.delete(name);if(S.conn)raw({t:'leave',room:name});return Promise.resolve()}),
      drop(){try{if(S.ws)S.ws.close()}catch(e){}},   /* pruebas: corta la conexión como si se cayera la red (se reconecta sola) */
      status(){return{conn:S.conn,ever:S.ever,dead:S.dead,why:S.why,retryIn:S.conn?0:Math.max(0,Math.ceil((S.retryAt-Date.now())/1000)),url:wsrUrl()}}
    });
    return R;
  }
  const lobby=mkRoom('');S.rooms.set('',lobby);
  /* secreto de esta pestaña: el servidor lo usa para reconocerla al reconectar (nadie más lo ve) */
  S.sid=(()=>{const b=new Uint8Array(16);try{crypto.getRandomValues(b)}catch(e){for(let i=0;i<16;i++)b[i]=Math.random()*256|0}return [...b].map(x=>x.toString(16).padStart(2,'0')).join('')})();
  /* al cerrar la pestaña se avisa para salir al momento (sin plazo de espera) */
  try{addEventListener('pagehide',()=>{if(S.ws&&S.ws.readyState===1)try{S.ws.send(JSON.stringify({t:'bye'}))}catch(e){}})}catch(e){}
  function wsrJoin(n){
    if(typeof n!=='string'||!WSR_RE.test(n))return Promise.reject({code:'invalid_argument',message:'Código de sala no válido'});
    if(S.dead)return Promise.reject({code:'not_granted',message:S.why});
    const ex=S.rooms.get(n);if(ex&&ex.joined)return Promise.resolve(ex.api);
    const R=ex||mkRoom(n);S.rooms.set(n,R);
    /* el plazo de 15 s corre desde que la petición sale de verdad (si no hay conexión, espera a reconectar) */
    return new Promise((ok,ko)=>{const rq=++S.rq,w={room:n,t:null};
      w.arm=()=>{clearTimeout(w.t);w.t=setTimeout(()=>{if(!S.wait.has(rq))return;S.wait.delete(rq);if(!R.joined){S.rooms.delete(n);if(S.conn)raw({t:'leave',room:n});ko({code:'upstream_error',message:'El servidor no respondió'})}},15000)};
      w.ok=()=>{clearTimeout(w.t);ok(R.api)};w.ko=e=>{clearTimeout(w.t);S.rooms.delete(n);ko(e)};
      S.wait.set(rq,w);R.rq=rq;if(S.conn){raw({t:'join',room:n,rq});w.arm()}});
  }
  function setConn(c){if(S.conn===c)return;S.conn=c;for(const R of S.rooms.values())for(const f of R.connL.slice())try{f(c)}catch(e){}}
  function fatal(code,msg){S.dead=true;S.why=msg;setConn(false);for(const R of S.rooms.values())for(const f of R.errL.slice())try{f({code,message:msg})}catch(e){}
    for(const w of S.wait.values())w.ko({code,message:msg});S.wait.clear();try{S.ws&&S.ws.close()}catch(e){}}
  function onMsg(m){
    S.lastRx=Date.now();if(!m||typeof m!=='object')return;
    if(m.t==='welcome'){S.id=String(m.id||'');S.tries=0;S.ever=true;S.why='';S.pp=!window.NOPP&&!!(m.caps&&m.caps.pp);
      for(const R of S.rooms.values()){R.pres.clear();if(R.name===''){R.joined=true}else if(R.joined||R.rq){R.joined=false;raw({t:'join',room:R.name,rq:R.rq||(R.rq=++S.rq)});const w=S.wait.get(R.rq);if(w)w.arm()}}
      setConn(true);lobby.sent=null;if(Object.keys(lobby.mine).length){raw({t:'pres',room:'',p:lobby.mine});lobby.sent=sentOf(lobby.mine)}return}
    if(m.t==='pong'){const r=Date.now()-(+m.n||0);if(r>=0&&r<60000){NETST.rtt.push(r);if(NETST.rtt.length>30)NETST.rtt.shift();if(NETST.lastRtt!=null)NETST.jit+=(Math.abs(r-NETST.lastRtt)-NETST.jit)/16;NETST.lastRtt=r}return}
    const R=typeof m.room==='string'?S.rooms.get(m.room):null;
    if((m.t==='joined'||m.t==='peers')&&!R&&typeof m.room==='string'&&m.room){raw({t:'leave',room:m.room});return}  /* respuesta tardía de una sala ya abandonada */
    if(m.t==='joined'){const w=S.wait.get(m.rq);if(R){R.joined=true;R.sent=null;if(Object.keys(R.mine).length){raw({t:'pres',room:R.name,p:R.mine});R.sent=sentOf(R.mine)}}if(w){S.wait.delete(m.rq);w.ok()}return}
    if(m.t==='peers'&&R&&Array.isArray(m.peers)){R.pres.clear();for(const x of m.peers.slice(0,64))if(x&&typeof x.peer==='string'&&x.peer.length<=32)R.pres.set(x.peer,x.peer===S.id?R.mine:(x.presence&&typeof x.presence==='object'?Object.freeze(x.presence):{}));if(S.id)R.pres.set(S.id,R.mine);R.fire();return}
    if(m.t==='pp'&&R&&typeof m.peer==='string'&&m.peer.length<=32){if(m.peer===S.id)return;const cur=Object.assign({},R.pres.get(m.peer)||{});
      if(m.p&&typeof m.p==='object'&&!Array.isArray(m.p))for(const k of Object.keys(m.p).slice(0,64))cur[k]=m.p[k];if(Array.isArray(m.d))for(const k of m.d.slice(0,64))if(typeof k==='string')delete cur[k];
      R.pres.set(m.peer,Object.freeze(cur));R.fire();return}
    if(m.t==='pres'&&R&&typeof m.peer==='string'&&m.peer.length<=32){if(m.peer===S.id)return;R.pres.set(m.peer,m.p&&typeof m.p==='object'&&!Array.isArray(m.p)?Object.freeze(m.p):{});R.fire();return}
    if(m.t==='left'&&R&&typeof m.peer==='string'){if(R.pres.delete(m.peer))R.fire();return}
    if(m.t==='err'){
      if(m.code==='version')return fatal('version',String(m.msg||'Versión distinta del servidor: recarga la página.').slice(0,160));
      const w=m.rq!=null?S.wait.get(m.rq):null;const code=['room_full','limit_reached','invalid_argument','not_member'].includes(m.code)?m.code:'upstream_error';
      if(w){S.wait.delete(m.rq);w.ko({code,message:String(m.msg||'').slice(0,160)})}
      else if(code==='not_member'&&R&&R.name){R.joined=false;raw({t:'join',room:R.name,rq:R.rq||(R.rq=++S.rq)})}
    }
  }
  function connect(){
    if(S.dead)return;clearTimeout(S.timer);S.timer=null;
    let ws;try{ws=new WebSocket(wsrUrl())}catch(e){S.why='Dirección del servidor no válida';return retry()}
    S.ws=ws;S.lastRx=Date.now();
    ws.onopen=()=>{if(S.ws!==ws)return;raw(window.NOPP?{t:'hello',v:WSR_PROTO,sid:S.sid}:{t:'hello',v:WSR_PROTO,sid:S.sid,caps:{pp:1}})};
    ws.onmessage=e=>{if(S.ws!==ws)return;NETST.bi+=typeof e.data==='string'?e.data.length:0;NETST.mi++;let m;try{m=JSON.parse(e.data)}catch(x){return}laterIn(()=>{if(S.ws===ws)onMsg(m)})};
    ws.onclose=()=>{if(S.ws!==ws)return;S.ws=null;setConn(false);if(!S.dead)retry()};
    ws.onerror=()=>{};
  }
  function retry(){if(S.dead||S.timer)return;const d=Math.min(15,Math.pow(2,S.tries++))*1000*(0.8+Math.random()*.4);S.retryAt=Date.now()+d;if(!S.ever)S.why=S.tries>1?'No se pudo conectar con el servidor de salas':'';S.timer=setTimeout(()=>{S.timer=null;connect()},d)}
  S.ping=setInterval(()=>{if(!S.ws)return;if(S.ws.readyState===1){raw({t:'ping',n:Date.now()});if(Date.now()-S.lastRx>15000){try{S.ws.close()}catch(e){}}}},2000);
  /* al volver a la pestaña, reconectar de inmediato */
  try{document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!S.conn&&!S.dead&&S.timer){clearTimeout(S.timer);S.timer=null;S.tries=Math.max(0,S.tries-1);connect()}});addEventListener('online',()=>{if(!S.conn&&!S.dead){clearTimeout(S.timer);S.timer=null;connect()}})}catch(e){}
  /* ganchos para pruebas automáticas */
  window.NETCUT=()=>{try{S.ws&&S.ws.close()}catch(e){}};
  window.NETSTAT=()=>({conn:S.conn,id:S.id,tries:S.tries,rooms:[...S.rooms.keys()]});
  connect();
  return lobby.api;
}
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
/* =====================================================================
   JUGAR JUNTOS · LA HISTORIA EN GRUPO (modo online)
   - En una sala, alguien crea el grupo y es su anfitrión: elige la partida
     (nueva, una de sus PARTIDAS ONLINE o una copia de su partida en solitario)
     y la dificultad. Los demás pulsan LISTO y todos empiezan a la vez.
   - Una sola historia: el anfitrión es la autoridad. Emite eventos numerados
     (empezar, portal, puerta, continuar, repetir, misiones…) y una foto de la
     historia; los demás le envían peticiones. Todo viaja como presencia («pt»).
   - Las partidas de grupo se guardan en PARTIDAS ONLINE, nunca en la partida
     en solitario.
   Lo que llega de otros jugadores se valida y se acota.
   ===================================================================== */
const PT={stage:'off',id:'',lead:0,lname:'',rdy:false,dif:'normal',src:'new',osi:-1,gid:'',sn:0,evs:[],req:[],rq:0,seen:{},
  h:null,lh:null,hT:0,go:null,paid:{},mates:[],gate:0,gateT0:0,gok:0,cr:0,nClear:0,leadMiss:0,pend:null,delT:0,delI:-1};
const PT_MAX=5,PT_TYPES=['go','ch','cl','nx','rt','vw','end','qa','qp','qx','qd','sd','vv'];
const PT_SRC={new:'Partida nueva',oslot:'Partida online guardada',solo:'Copia de tu partida en solitario'};

function ptOn(){return PT.stage==='juego'}
function ptLead(){return PT.stage!=='off'&&PT.lead===CO.tk}
function ptMembers(){const L=[];if(PT.stage==='off')return L;for(const R of OL.peers.values())if(R.P&&R.tk&&R.pt&&R.pt.i===PT.id&&R.pt.s)L.push(R);return L}
function ptLeadR(){for(const R of OL.peers.values())if(R.P&&R.tk===PT.lead&&R.pt&&R.pt.i===PT.id)return R;return null}
function ptInvites(){const L=[];if(PT.stage!=='off')return L;for(const R of OL.peers.values())if(R.P&&R.tk&&R.pt&&R.pt.s==='l'&&R.pt.L===R.tk)L.push(R);return L}
function ptRunning(){const L=[];if(PT.stage!=='off')return L;for(const R of OL.peers.values())if(R.P&&R.tk&&R.pt&&R.pt.s==='j'&&R.pt.L===R.tk)L.push(R);return L}
function ptReset(){Object.assign(PT,{vvGo:null,late:false,leadAt:0,hAt:0,adT:0,adCD:0,stage:'off',id:'',lead:0,lname:'',rdy:false,src:'new',osi:-1,gid:'',sn:0,evs:[],req:[],rq:0,seen:{},h:null,lh:null,go:null,paid:{},mates:[],gate:0,gok:0,cr:0,pend:null})}
function ptNames(){return ptMembers().map(R=>R.name)}

/* ---------------- presencia ---------------- */
function ptState(){
  if(PT.stage==='off')return null;
  const o={i:PT.id,L:PT.lead,s:PT.stage==='juego'?'j':'l',r:PT.rdy?1:0};
  if(PT.gok)o.g=PT.gok;if(PT.cr)o.c=PT.cr;
  if(ptLead()){o.d=PT.dif;o.o=PT.src;if(PT.gid)o.gid=PT.gid;if(PT.evs.length)o.e=PT.evs;if(PT.h)o.h=PT.h}
  else if(PT.req.length)o.q=PT.req;
  return o;
}
function ptStr(v,n){return typeof v==='string'?v.replace(/[^a-z0-9-]/g,'').slice(0,n):''}
function ptRecv(R,pr){
  const t=pr&&pr.pt;if(!t||typeof t!=='object'){R.pt=null;return}
  const L=(a,n,m)=>Array.isArray(a)?a.filter(x=>Array.isArray(x)&&x.length>=n&&coN(x[0],1,1e9)!=null&&PT_TYPES.includes(x[1])).slice(-m):[];
  R.pt={i:ptStr(t.i,12),L:coN(t.L,1,4e9)||0,s:t.s==='j'?'j':t.s==='l'?'l':'',r:t.r?1:0,g:coN(t.g,0,1e9)||0,c:coN(t.c,0,1e9)||0,
    d:typeof t.d==='string'&&DIFS[t.d]?t.d:'normal',o:PT_SRC[t.o]?t.o:'new',gid:ptStr(t.gid,24),e:L(t.e,2,8),q:L(t.q,2,6),h:ptCleanH(t.h)};
  if(PT.stage==='off'||R.pt.i!==PT.id)return;
  if(R.tk===PT.lead&&!ptLead())ptFromLead(R);
  else if(ptLead())ptFromMem(R);
}
/* foto de la historia que manda el anfitrión */
function ptCleanH(h){
  if(!h||typeof h!=='object')return null;const n=(v,a,b)=>coN(v,a,b);
  const o={p:clamp(n(h.p,0,99)|0,0,LV.length),dn:n(h.dn,0,2**30)|0,hc:clamp(n(h.hc,0,40)|0,0,40),tod:n(h.tod,0,1),w:null,qs:{},sh:[]};
  if(Array.isArray(h.w)&&n(h.w[0],0,1e4)!=null&&n(h.w[1],0,1e4)!=null)o.w=[h.w[0],h.w[1]];
  if(h.qs&&typeof h.qs==='object')for(const q of SQ){const a=h.qs[q.id];if(Array.isArray(a))o.qs[q.id]=[clamp(n(a[0],0,3)|0,0,3),clamp(n(a[1],0,99)|0,0,99),n(a[2],0,2**20)|0]}
  if(Array.isArray(h.sh)&&typeof SHR!=='undefined')o.sh=h.sh.filter(id=>typeof id==='string'&&SHR.some(s=>s.id===id)).slice(0,12);
  return o;
}
function ptBits(a){return (a||[]).reduce((m,v,i)=>v&&i<30?m|(1<<i):m,0)}
function ptUnbits(m,n){return Array.from({length:n},(_,i)=>!!(m>>i&1))}
function ptQs(qs){const o={},C={active:1,ready:2,done:3};for(const q of SQ){const s=qs&&qs[q.id];if(s&&C[s.st])o[q.id]=[C[s.st],s.n|0,ptBits((s.p||[]).reduce((a,k)=>{a[k]=1;return a},[]))]}return o}
function ptStoryOf(s){
  const sh=s&&s.av&&s.av.shr?Object.keys(s.av.shr).filter(k=>s.av.shr[k]&&s.av.shr[k].done):[];
  return {p:s.prog|0,dn:ptBits(s.done),hc:s.hc|0,tod:Math.round((s.tod==null?.1:s.tod)*100)/100,w:s.wpos?[Math.round(s.wpos.x*10)/10,Math.round(s.wpos.y*10)/10]:null,qs:ptQs(s.qs),sh};
}
function ptStory(){
  if(!G||!G.p)return PT.h;
  const sh=G.av&&G.av.shr?Object.keys(G.av.shr).filter(k=>G.av.shr[k]&&G.av.shr[k].done):[];
  const w=G.L&&G.L.world?{x:G.p.x/T,y:G.p.y/T}:G.wpos;
  return {p:G.prog|0,dn:ptBits(G.done),hc:G.hc|0,tod:Math.round((G.tod==null?.1:G.tod)*100)/100,w:w?[Math.round(w.x*10)/10,Math.round(w.y*10)/10]:null,qs:ptQs(G.qs),sh};
}

/* ---------------- eventos y peticiones ---------------- */
function ptEmit(type,arg){
  if(!ptLead())return;const ev=[++PT.sn,type,arg==null?0:arg];
  PT.evs.push(ev);if(PT.evs.length>8)PT.evs.shift();
  if(ptOn()||type==='go')PT.h=ptOn()?ptStory():PT.h;
  ptApply(ev);
}
function ptReq(type,arg){
  if(PT.stage==='off')return;
  if(ptLead()){ptOnReq(null,type,arg);return}
  PT.req.push([++PT.rq,type,arg==null?0:arg]);if(PT.req.length>6)PT.req.shift();OL.wantAct=true;
}
function ptFromLead(R){
  const P=R.pt;PT.lname=R.name;
  if(P.h){PT.lh=P.h;if(ptOn())ptAdopt(P.h)}
  PT.dif=P.d;PT.src=P.o;if(P.gid)PT.gid=P.gid;
  const evs=P.e.slice().sort((a,b)=>a[0]-b[0]);
  for(const ev of evs){if(ev[0]<=PT.sn)continue;PT.sn=ev[0];ptApply(ev)}
}
function ptFromMem(R){
  const P=R.pt,k=R.tk,last=PT.seen[k];
  if(last==null){PT.seen[k]=P.q.reduce((m,x)=>Math.max(m,x[0]),0);return}   /* lo anterior a unirse no se aplica */
  for(const x of P.q.slice().sort((a,b)=>a[0]-b[0])){if(x[0]<=PT.seen[k])continue;PT.seen[k]=x[0];ptOnReq(R,x[1],x[2])}
  if(!PT.mates.includes(R.name))PT.mates.push(R.name);
}
/* el anfitrión valida cada petición y la convierte en evento */
function ptOnReq(R,type,arg){
  const PTR=typeof PT_REQ!=='undefined'?PT_REQ[type]:null;
  if(PTR)PTR(R,arg);
}
const PT_REQ={};
const PT_APPLY={};
function ptApply(ev){const f=PT_APPLY[ev[1]];if(f)try{f(ev[2],ev[0])}catch(e){console.warn('grupo',ev[1],e)}}

/* ---------------- vestíbulo ---------------- */
function ptCreate(){
  if(!OL.sala){uiToast('Entra primero a una sala',2.4);return}
  ptReset();PT.stage='lobby';PT.id=olRand()+olRand();PT.lead=CO.tk;PT.lname=olNick();PT.rdy=true;PT.dif=DIF||'normal';PT.src='new';PT.osi=-1;
  OL.wantAct=true;
}
function ptPropose(src,dif,osi){
  if(!ptLead()||PT.stage!=='lobby')return;
  if(!PT_SRC[src])src='new';if(src==='solo'&&!SV.slot)src='new';
  const L=SV.oslots||[];if(src==='oslot'&&!L[osi])src='new';
  PT.src=src;PT.osi=src==='oslot'?osi:-1;PT.dif=src==='oslot'?(DIFS[L[osi].dif]?L[osi].dif:'normal'):src==='solo'?(DIFS[SV.slot.dif]?SV.slot.dif:'normal'):(DIFS[dif]?dif:'normal');
}
function ptJoin(R){
  if(!R||!R.pt||!R.tk)return;
  ptReset();PT.stage=R.pt.s==='j'?'juego':'lobby';PT.id=R.pt.i;PT.lead=R.tk;PT.lname=R.name;PT.rdy=false;PT.dif=R.pt.d;PT.src=R.pt.o;PT.gid=R.pt.gid;
  PT.sn=R.pt.e.reduce((m,x)=>Math.max(m,x[0]),0);   /* no se repite lo que ya pasó */
  if(PT.stage==='juego'&&typeof ptLateJoin==='function')ptLateJoin(R);
  OL.wantAct=true;
}
function ptSetReady(b){if(PT.stage==='lobby'&&!ptLead()){PT.rdy=!!b;OL.wantAct=true}}
function ptLeave(){
  if(PT.stage==='off')return;const was=ptOn();
  if(was&&G&&G.p)ptSave();
  if(ptLead()&&PT.stage==='lobby'){ptReset();return}
  ptReset();OL.wantAct=true;
  if(was){if(CINE)cineEnd();toTitle();uiToast('Saliste del grupo: tu partida online quedó guardada',3.2)}
}
function ptCanStart(){const M=ptMembers();return ptLead()&&PT.stage==='lobby'&&M.some(R=>R.pt.s==='l'&&R.pt.r)}
function ptStart(){
  if(!ptCanStart()){uiToast('Espera a que al menos un compañero esté LISTO',2.6);return}
  const L=SV.oslots||[];let s=null;
  if(PT.src==='oslot'&&L[PT.osi]){s=L[PT.osi];PT.gid=s.gid;PT.paid=Object.assign({},s.paid||{});PT.mates=(s.mates||[]).slice(0,8)}
  else{PT.gid=PT.id+'-'+Date.now().toString(36);if(PT.src==='solo'&&SV.slot)s=JSON.parse(JSON.stringify(SV.slot))}
  PT.base=s;PT.h=s?ptStoryOf(s):null;
  for(const n of ptNames())if(!PT.mates.includes(n))PT.mates.push(n);
  ptEmit('go',{d:PT.dif,s:PT.src,gid:PT.gid,t:3});
}
PT_APPLY.go=(a,sn)=>{PT.goSn=sn;
  if(!a||typeof a!=='object')return;
  PT.dif=DIFS[a.d]?a.d:'normal';PT.src=PT_SRC[a.s]?a.s:'new';if(typeof a.gid==='string'&&a.gid)PT.gid=ptStr(a.gid,24);
  if(PT.stage==='lobby'&&!ptLead()&&!PT.rdy){ptReset();OL.wantAct=true;uiToast('El grupo empezó sin ti: puedes unirte cuando quieras desde JUGAR JUNTOS',3.4);return}   /* quien no estaba listo se queda fuera */
  PT.go={at:performance.now()+clamp(coN(a.t,0,5)||3,0,5)*1000};sfx('select');
};
function ptTick(dt){
  if(PT.stage==='off')return;
  if(!OL.sala){if(ptOn()){if(G&&G.p)ptSave();uiToast('Sin conexión con la sala: tu partida online quedó guardada',3.4)}ptReset();return}
  if(PT.go&&performance.now()>=PT.go.at){PT.go=null;uiGo(ptBegin,'PREPARANDO LA AVENTURA EN GRUPO')}
  const now=performance.now();
  if(ptLead()&&ptOn()&&now-(PT.hAt||0)>1000){PT.hAt=now;PT.h=ptStory()}
  if(!ptLead()){
    if(ptLeadR()||!PT.leadAt)PT.leadAt=now;else if(PT.stage==='lobby'&&now-PT.leadAt>4000){ptReset();uiToast('El anfitrión cerró el grupo',2.8)}
    if(ptOn())ptRelay(dt);
  }
  if(typeof ptGateTick==='function')ptGateTick(dt);
  if(typeof ptAllDownTick==='function')ptAllDownTick(dt);
  if(PT.delT>0){PT.delT-=dt;if(PT.delT<=0)PT.delI=-1}
}
/* empieza la partida del grupo en este equipo */
function ptBegin(){
  if(CINE)cineEnd();
  if(PT.stage!=='juego'&&G&&G.p&&G.L&&state!=='title'&&state!=='victory'&&!G.pvp)saveGame();   /* tu partida en solitario, como siempre */
  setDif(PT.dif);PT.stage='juego';PT.rdy=true;UI.panel=null;state='play';
  const own=(SV.oslots||[]).find(o=>o.gid===PT.gid)||null;if(own&&!ptLead())PT.paid=Object.assign({},own.paid||{});
  if(PT.src==='new'&&!PT.late)newGame();
  else{
    let s;
    if(ptLead()&&PT.base)s=JSON.parse(JSON.stringify(PT.base));
    else{const h=PT.lh||{p:0,dn:0,hc:0,tod:.1,w:null,qs:{},sh:[]};
      s=Object.assign({score:0,capital:0,hp:99,av:null,reg:{},ev:{}},own?JSON.parse(JSON.stringify(own)):{});
      Object.assign(s,{dif:PT.dif,lvl:0,name:NAME,world:true,prog:h.p,done:ptUnbits(h.dn,LV.length),hc:h.hc,tod:h.tod,qs:ptUnQs(h.qs,s.qs),wpos:h.w?{x:h.w[0]+1.6,y:h.w[1]+.8}:null,wsc:WSC,wv:3});
      s.av=s.av||null;if(h.sh.length){s.av=s.av||{inv:{pocion:2,cafe:1},mem:[],shr:{},quick:'pocion',seen:{}};s.av.shr=s.av.shr||{};for(const id of h.sh)s.av.shr[id]=Object.assign(s.av.shr[id]||{},{done:1})}}
    gFromSlot(s);enterWorld(s.wpos?{}:{at:Math.min(G.prog,LV.length-1)});
  }
  PT.inCh=0;PT.clSn=0;PT.cr=0;ptGateOpen(PT.goSn||PT.sn);
  PT.late=false;G.grp=PT.gid;ptSave();OL.wantAct=true;
  banner('¡JUGANDO EN GRUPO!','#7dffb0',2.2);
}
/* estado de misiones a partir de la foto (sin perder lo propio que no viene en ella) */
function ptUnQs(qs,base){
  const o=JSON.parse(JSON.stringify(base||{})),N=['','active','ready','done'];
  for(const id in qs){const a=qs[id],q=SQ.find(x=>x.id===id);if(!q)continue;const p=[];for(let k=0;k<20;k++)if(a[2]>>k&1)p.push(k);o[id]=Object.assign(o[id]||{},{st:N[a[0]]||'active',n:a[1],p})}
  return o;
}
/* el invitado adopta la historia del anfitrión */
function ptAdopt(h){
  if(!G||!G.p||!h)return;
  if(h.p>(G.prog|0))G.prog=h.p;
  const dn=ptUnbits(h.dn,LV.length);G.done=G.done||[];for(let i=0;i<dn.length;i++)if(dn[i])G.done[i]=true;
  if((h.hc|0)>(G.hc|0)){const d=(h.hc|0)-(G.hc|0);G.hc=h.hc|0;G.maxhp+=2*d;G.hp=G.maxhp;G.p.hp=Math.min(G.maxhp,G.p.hp+2*d)}
  if(h.tod!=null&&G.tod!=null&&Math.abs(h.tod-G.tod)>.03&&Math.abs(h.tod-G.tod)<.97)G.tod=h.tod;
  if(typeof ptAdoptQuests==='function')ptAdoptQuests(h);
}

/* ---------------- PARTIDAS ONLINE ---------------- */
function ptSave(){
  /* fuera del grupo (por ejemplo, tras salir de la sala) la partida sigue siendo online: se guarda en su entrada */
  const gid=ptOn()?PT.gid:G&&G.grp;if(!G||!G.p||!gid)return false;
  const L=SV.oslots||(SV.oslots=[]),old=L.find(o=>o.gid===gid)||{},s=slotData();s.gid=gid;s.t=Date.now();
  if(ptOn()){s.lead=PT.lname||olNick();s.mates=PT.mates.concat(ptNames().filter(n=>!PT.mates.includes(n))).slice(0,8);s.paid=PT.paid}
  else{s.lead=old.lead||olNick();s.mates=old.mates||[];s.paid=old.paid||{}}
  const i=L.findIndex(o=>o.gid===gid);
  if(i>=0)L[i]=s;else{if(L.length>=PT_MAX){let o=0;L.forEach((x,k)=>{if((x.t||0)<(L[o].t||0))o=k});L.splice(o,1)}L.push(s)}
  saveSV();return true;
}
function ptSlotLine(s){
  const who=(s.mates&&s.mates.length?'Con '+s.mates.slice(0,3).join(', '):'Grupo de '+(s.lead||'?'));
  const d=new Date(s.t||0),f=('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);
  return [who,'Capítulo '+Math.min((s.prog|0)+1,LV.length)+' · '+((DIFS[s.dif]||DIFS.normal).n)+' · '+f];
}
function ptDelSlot(i){
  if(PT.delI!==i){PT.delI=i;PT.delT=3;uiToast('Pulsa otra vez BORRAR para confirmar',2.6);return}
  const L=SV.oslots||[];if(!L[i])return;if(ptOn()&&L[i].gid===PT.gid){uiToast('No puedes borrar la partida que estás jugando',2.6);return}
  L.splice(i,1);PT.delI=-1;saveSV();sfx('select');uiToast('Partida online borrada',2);
}
function drawOSlots(){
  dim();panel(170,36,620,470);txt('PARTIDAS ONLINE',480,68,24,'#ffd84a','center',true,FSER);
  txt('Solo se juegan en grupo, desde JUGAR JUNTOS. Tu partida en solitario no cambia.',480,96,11,'#9fb4ff','center',false);
  const L=SV.oslots||[];
  if(!L.length)txt('Todavía no tienes partidas online.',480,200,14,'#cfd8ff','center');
  L.forEach((s,i)=>{const [a,b]=ptSlotLine(s),y=118+i*62;
    uiBtn('',200,y,430,54,()=>{},{draw:(bx,by,bw,bh)=>{txt(a,bx+16,by+18,14,'#fff','left');txt(b,bx+16,by+38,11,'#9fb4ff','left',false)}});
    uiBtn(PT.delI===i?'¿SEGURO?':'BORRAR',640,y+10,120,34,()=>ptDelSlot(i),{sz:12})});
  uiBtn('VOLVER  [ESC]',380,462,200,32,()=>uiOpen('online'),{sz:12});
}

/* ---------------- panel JUGAR JUNTOS ---------------- */
function ptOpen(){uiOpen('party')}
function drawParty(){
  dim();panel(150,30,660,480);txt('JUGAR JUNTOS',480,62,24,'#ffd84a','center',true,FSER);
  const back=()=>uiBtn('VOLVER  [ESC]',380,466,200,30,()=>uiOpen('online'),{sz:12});
  if(!OL.sala){txt('Entra primero a una sala desde MODO ONLINE.',480,200,14,'#cfd8ff','center');back();return}
  if(PT.go){txt('¡Empezamos en '+Math.max(1,Math.ceil((PT.go.at-performance.now())/1000))+'!',480,240,34,'#7dffb0','center',true,FSER);return}
  if(PT.stage==='off'){
    txt('Toda la historia juntos: misma dificultad, mismos enemigos, misiones y capítulos a la vez.',480,90,11,'#9fb4ff','center',false);
    const inv=ptInvites(),run=ptRunning();let y=116;
    inv.slice(0,3).forEach(R=>{uiBtn('',190,y,580,40,()=>ptJoin(R),{draw:(bx,by,bw,bh)=>{txt(R.name+' te invita · '+(DIFS[R.pt.d]||DIFS.normal).n+' · '+PT_SRC[R.pt.o],bx+16,by+bh/2,13,'#fff','left');txt('UNIRME',bx+bw-16,by+bh/2,13,'#7dffb0','right')}});y+=46});
    run.slice(0,2).forEach(R=>{uiBtn('',190,y,580,40,()=>ptJoin(R),{draw:(bx,by,bw,bh)=>{txt('Grupo de '+R.name+' en marcha',bx+16,by+bh/2,13,'#fff','left');txt('UNIRSE AL GRUPO',bx+bw-16,by+bh/2,13,'#7dffb0','right')}});y+=46});
    if(!inv.length&&!run.length)txt('Nadie te ha invitado todavía.',480,140,12,'#8890a8','center',false);
    uiBtn('CREAR GRUPO (SERÁS EL ANFITRIÓN)',290,Math.max(y+10,200),380,40,ptCreate,{sz:14});
    uiBtn('PARTIDAS ONLINE',380,Math.max(y+60,250),200,32,()=>uiOpen('oslots'),{sz:12});
    back();return;
  }
  const M=ptMembers();
  if(PT.stage==='lobby'&&ptLead()){
    txt('PARTIDA',480,92,12,'#ffd84a','center');
    const L=SV.oslots||[];
    const opt=(x,y,w,lab,src,osi,off)=>{const on=PT.src===src&&(src!=='oslot'||PT.osi===osi);uiBtn('',x,y,w,30,()=>ptPropose(src,PT.dif,osi),{off,draw:(bx,by,bw,bh)=>txt((on?'● ':'')+lab,bx+bw/2,by+bh/2,11,on?'#7dffb0':off?'#777':'#dfe6ff','center')})};
    opt(190,102,140,'NUEVA','new',-1,false);opt(338,102,282,'COPIAR MI PARTIDA EN SOLITARIO','solo',-1,!SV.slot);
    L.slice(0,PT_MAX).forEach((o,i)=>opt(190+i*118,138,112,'CAP. '+Math.min((o.prog|0)+1,LV.length)+' · '+String((o.mates&&o.mates[0])||o.lead||'?').slice(0,8),'oslot',i,false));
    if(!L.length)txt('Sin partidas online guardadas',480,153,10,'#8890a8','center',false);
    if(PT.src!=='oslot'&&L.length>=PT_MAX)txt('PARTIDAS ONLINE está llena: se sustituirá la más antigua (puedes borrar una antes).',480,180,10,'#ffb08a','center',false);
    txt('DIFICULTAD'+(PT.src!=='new'?' (la de la partida elegida)':''),480,200,12,'#ffd84a','center');
    DIFK.forEach((k,i)=>{const d=DIFS[k],on=PT.dif===k;uiBtn('',190+i*148,212,140,30,()=>ptPropose(PT.src,k,PT.osi),{off:PT.src!=='new',draw:(bx,by,bw,bh)=>txt((on?'● ':'')+d.n,bx+bw/2,by+bh/2,12,on?d.c:PT.src!=='new'?'#777':'#dfe6ff','center')})});
    txt('COMPAÑEROS',480,264,12,'#ffd84a','center');
    if(!M.length)txt('Esperando a que alguien de la sala se una…',480,288,12,'#8890a8','center',false);
    M.slice(0,4).forEach((R,i)=>{const y2=288+i*20;txt(R.name,330,y2,13,'#fff','left');txt(R.pt.s==='l'&&R.pt.r?'LISTO':'esperando…',630,y2,12,R.pt.r?'#7dffb0':'#ffb08a','right',false)});
    uiBtn('EMPEZAR',300,380,170,38,ptStart,{off:!ptCanStart(),sz:16});
    uiBtn('CANCELAR GRUPO',490,380,170,38,ptLeave,{sz:12});
    back();return;
  }
  const lead=ptLead()?olNick():PT.lname||'…';
  txt((ptOn()?'GRUPO EN MARCHA':'GRUPO DE '+lead.toUpperCase()),480,100,18,'#7dffb0','center',true);
  txt('Anfitrión: '+lead+' · '+(DIFS[PT.dif]||DIFS.normal).n+' · '+PT_SRC[PT.src],480,126,12,'#cfd8ff','center',false);
  const rows=[['Tú',ptOn()?olZoneName(olZone()):PT.rdy?'LISTO':'sin confirmar']];for(const R of M)rows.push([R.name,R.pt.s==='j'?olZoneName(R.P.z):R.pt.r?'LISTO':'esperando…']);
  rows.slice(0,5).forEach((r,i)=>{const y2=170+i*20;txt(r[0],330,y2,13,'#fff','left');txt(r[1],630,y2,12,'#9fb4ff','right',false)});
  if(PT.stage==='lobby'&&!ptLead()){
    txt('Espera a que '+lead+' pulse EMPEZAR. Todos entraréis a la vez.',480,290,12,'#9fb4ff','center',false);
    uiBtn(PT.rdy?'NO ESTOY LISTO':'¡LISTO!',300,330,170,40,()=>ptSetReady(!PT.rdy),{sz:16});
  }
  uiBtn('SALIR DEL GRUPO',490,330,170,40,ptLeave,{sz:12});
  back();
}
/* aviso de cuenta atrás y de espera, encima de todo */
function ptDraw(){
  if(PT.go&&UI.panel!=='party'){const n=Math.max(1,Math.ceil((PT.go.at-performance.now())/1000));ctx.fillStyle='rgba(4,6,18,.55)';ctx.fillRect(0,200,960,110);txt('¡JUGAR JUNTOS! Empezamos en '+n,480,255,30,'#7dffb0','center',true,FSER)}
  if(typeof ptGateDraw==='function')ptGateDraw();
  if(typeof tcHUD==='function'){tcHUD();tcDraw()}
  if(typeof emoDraw==='function')emoDraw();if(typeof perfDraw==='function')perfDraw();
}

/* ---------------- la historia juntos: portales, puerta, continuar ---------------- */
function ptMeReady(){return !CINE&&state!=='cine'&&state!=='fade'&&state!=='title'&&!(typeof FADE!=='undefined'&&FADE.fn)&&!PT.chGo}
function ptGateOpen(sn){PT.gate=sn|0;PT.gateT0=performance.now();PT.gok=0}
function ptWaitingFor(){
  if(!ptOn()||!PT.gate||PT.gok<PT.gate||performance.now()-PT.gateT0>30000)return [];
  return ptMembers().filter(R=>R.pt.s==='j'&&R.pt.g<PT.gate).map(R=>R.name);
}
function ptFrozen(){return state==='play'&&ptWaitingFor().length>0}
function ptGateTick(dt){
  if(!ptOn())return;
  if(PT.gate&&PT.gok<PT.gate&&ptMeReady()){PT.gok=PT.gate;OL.wantAct=true}
  if(PT.chGo&&performance.now()>=PT.chGo.at){const c=PT.chGo;PT.chGo=null;ptGoChapter(c.li,c.sn)}
  if(PT.vvGo&&performance.now()>=PT.vvGo.at){const v=PT.vvGo;PT.vvGo=null;ptGoValley(v.sn)}
  /* pantalla de capítulo completado: el anfitrión continúa cuando todos están listos (o a los 30 s) */
  if(ptLead()&&PT.clSn&&PT.nxFor!==PT.clSn){
    const M=ptMembers().filter(R=>R.pt.s==='j'),me=PT.cr>=PT.clSn,ready=M.filter(R=>R.pt.c>=PT.clSn).length+(me?1:0);
    if(ready>0&&!PT.nxT0)PT.nxT0=performance.now();
    if((me&&ready===M.length+1)||(PT.nxT0&&performance.now()-PT.nxT0>30000)){PT.nxFor=PT.clSn;ptEmit('nx',PT.clSn)}
  }
}
function ptGoChapter(li,sn){
  if(!G||!G.p)return;
  if(CINE)cineEnd();UI.panel=null;if(state!=='play'){state='play';FADE.fn=null}
  const go=()=>{G.wpos={x:LMK[li].x,y:LMK[li].y+2.6};startLevel(li);PT.inCh=sn;PT.nClear=0;PT.clSn=0;PT.cr=0;PT.nxT0=0;ptGateOpen(sn)};
  sfx('reveal');if(typeof fadeTo==='function'&&!FADE.fn&&state==='play')fadeTo(go);else go();
}
PT_REQ.ch=(R,a)=>{
  const li=coN(a,0,LV.length-1);if(li==null||!G||!G.L||!G.L.world||PT.chGo)return;
  if((li|0)>Math.min(G.prog|0,LV.length-1))return;
  ptEmit('ch',{n:li|0,by:R?R.name:olNick()});
};
PT_APPLY.ch=(a,sn)=>{
  const li=coN(a&&a.n,0,LV.length-1);if(li==null)return;const by=a&&typeof a.by==='string'?olClean(a.by):'';
  PT.chGo={li:li|0,sn,at:performance.now()+5000,by};
  banner((by?by+' entra':'Entráis')+' al capítulo '+((li|0)+1),'#7dffb0',2.4);sfx('select');
};
function ptClear(){   /* llamado desde levelClear */
  if(!ptOn())return;PT.nClear=(PT.nClear|0)+1;ptReq('cl',G.lvl|0);
}
PT_REQ.cl=(R,a)=>{if(!G||!G.L||G.L.world)return;const key=PT.inCh||-1;if(PT.clFor===key)return;PT.clFor=key;ptEmit('cl',G.lvl|0)};
PT_APPLY.cl=(a,sn)=>{
  PT.clSn=sn;PT.nxT0=0;
  if(!G||!G.L||G.L.world||state==='clear'||state==='victory')return;
  if(CINE)cineEnd();UI.panel=null;if(G.p.downT>0)G.p.downT=0;G.p.dead=false;state='play';levelClear();
};
function ptClearReady(){if(!ptOn()||state!=='clear')return;PT.cr=PT.clSn||PT.cr||1;OL.wantAct=true;sfx('select')}
function ptContinue(){if(ptOn())ptClearReady();else uiGo(nextLevel,'SIGUIENTE CAPÍTULO')}
PT_APPLY.nx=(a,sn)=>{
  PT.clSn=0;PT.cr=0;PT.nxT0=0;
  if(!G||!G.L||G.L.world)return;
  if(state!=='clear'){if(CINE)cineEnd();levelClear()}
  UI.panel=null;uiGo(()=>{nextLevel();ptGateOpen(sn)},'SIGUIENTE CAPÍTULO');
};
function ptGateDraw(){
  if(!ptOn())return;
  if(PT.vvGo){const n=Math.max(1,Math.ceil((PT.vvGo.at-performance.now())/1000));txt('Volvéis al valle con el grupo · '+n,480,120,18,'#ffe9a0','center',true,FSER)}
  if(PT.chGo){const n=Math.max(1,Math.ceil((PT.chGo.at-performance.now())/1000));txt((PT.chGo.by?PT.chGo.by+' entra':'Entráis')+' al capítulo '+(PT.chGo.li+1)+' · '+n,480,120,18,'#7dffb0','center',true,FSER)}
  const W=ptWaitingFor();
  if(W.length&&state==='play'){const left=Math.max(0,Math.ceil(30-(performance.now()-PT.gateT0)/1000));ctx.fillStyle='rgba(4,6,18,.55)';ctx.fillRect(0,236,960,64);
    txt('Esperando a '+W.slice(0,3).join(', ')+'…',480,262,20,'#ffe9a0','center',true,FSER);txt('El grupo sigue en '+left+' s',480,286,11,'#cfd8ff','center',false)}
  if(state==='clear'&&PT.cr){const M=ptMembers().filter(R=>R.pt.s==='j'&&!(R.pt.c>=PT.cr)).map(R=>R.name);
    ctx.fillStyle='rgba(4,6,18,.6)';ctx.fillRect(0,466,960,40);txt(M.length?'Esperando a '+M.slice(0,3).join(', ')+' para continuar…':'¡Continuamos!',480,486,15,'#7dffb0','center',true)}
}

/* ---------------- caen todos: el grupo reaparece junto ---------------- */
function ptAllDownTick(dt){
  if(!ptLead()||!ptOn()||!G||!G.p||!G.L)return;
  const now=performance.now();if(now<(PT.adCD||0))return;
  const M=coPeers();
  if(G.p.downT>0&&M.length&&M.every(R=>R.dw>0)){if(!PT.adT)PT.adT=now;if(now-PT.adT>1000){PT.adT=0;PT.adCD=now+6000;ptEmit(G.L.world?'vw':'rt',G.L.world?0:G.lvl|0)}}
  else PT.adT=0;
}
PT_APPLY.vw=()=>{
  PT.vwN=(PT.vwN|0)+1;if(!G||!G.p||!G.L||!G.L.world)return;
  const p=G.p,k=ptLead()?0:1+((CO.tk>>3)%3);const [x,y]=freeNear(VILLAGE.x+4.5+k*1.2,VILLAGE.y+.5+(k&1)*1.2);
  p.x=x*T;p.y=y*T;p.dead=false;p.downT=0;p.hp=G.maxhp;p.inv=2;p.kx=p.ky=0;G.c3={x:p.x,y:p.y,vx:0,vy:0};if(p.an){p.an.px=p.x;p.an.py=p.y}
  for(const e of G.enemies)if(e.loc)e.dead=true;
  ring(p.x,p.y,40,'#7dffb0');sfx('heart');banner('EL GRUPO VUELVE A LA ALDEA','#7dffb0',2.4);
};
PT_APPLY.rt=(a,sn)=>{
  if(!G||!G.p||!G.L||G.L.world||(G.lvl|0)!==(coN(a,0,99)|0))return;
  if(CINE)cineEnd();UI.panel=null;G.p.downT=0;G.p.dead=false;state='play';
  PT.inCh=sn;PT.nClear=0;PT.clSn=0;PT.cr=0;retry();ptGateOpen(sn);banner('EL GRUPO REPITE EL CAPÍTULO','#ffe9a0',2.4);
};

/* ---------------- misiones secundarias y santuarios del grupo ---------------- */
function ptQ(id){return typeof id==='string'?SQ.find(q=>q.id===id):null}
function ptMine(by){return !by||by===olNick()}
PT_REQ.qa=(R,id)=>{const q=ptQ(id);if(!q||(G.prog|0)<q.u)return;ptEmit('qa',{id,by:R?R.name:olNick()})};
PT_REQ.qp=(R,a)=>{if(!Array.isArray(a))return;const q=ptQ(a[0]),k=coN(a[1],0,19);if(!q||k==null)return;ptEmit('qp',[q.id,k|0,R?R.name:olNick()])};
PT_REQ.qd=(R,id)=>{const q=ptQ(id);if(!q)return;ptEmit('qd',{id,by:R?R.name:olNick()})};
PT_REQ.sd=(R,id)=>{if(typeof SHR==='undefined'||!SHR.some(s=>s.id===id))return;ptEmit('sd',{id,by:R?R.name:olNick()})};
function ptWorld(){return G&&G.p&&G.L}
PT_APPLY.qa=(a)=>{
  const q=ptQ(a&&a.id);if(!q||!ptWorld())return;const by=a.by?olClean(a.by):'';
  if(!qS(q.id)&&G.npcs){questActivate(q);banner('NUEVA MISIÓN: '+q.n.toUpperCase(),'#9fd8ff',2.4);if(!ptMine(by))msg(by+' aceptó la misión: '+q.d,4)}
};
PT_APPLY.qp=(a)=>{
  if(!Array.isArray(a)||!ptWorld())return;const q=ptQ(a[0]),k=coN(a[1],0,19)|0,by=typeof a[2]==='string'?olClean(a[2]):'';if(!q)return;
  let s=qS(q.id);if(!s){if(!G.npcs)return;s=questActivate(q)}if(s.st!=='active')return;
  s.p=s.p||[];if(!s.p.includes(k)){s.p.push(k);s.n=s.p.length;for(const it of G.qitems||[])if(it.q===q&&it.k===k)it.got=true;G.qitems=(G.qitems||[]).filter(it=>!it.got);
    if(!ptMine(by))fl(G.p.x,G.p.y-30,by+': '+q.n+' '+s.n+'/'+q.k,'#ffe27a');
    if(s.n>=q.k){s.st='ready';banner('¡Vuelve con '+q.g.n+'!','#7dffb0',2.4)}}
};
function ptQuestDone(q,by){
  let s=qS(q.id);if(!s){if(!G.npcs)return;s=questActivate(q)}
  if(!PT.paid[q.id]){PT.applying=1;let t='';try{t=completeQuest(q)}finally{PT.applying=0}PT.paid[q.id]=1;banner('¡MISIÓN COMPLETADA!','#ffe27a',2.4);msg(q.n+(t?' · '+t:''),3.4)}
  else{s.st='done';G.npcs=G.npcs.filter(n=>!(n.q===q&&n.role==='target'));G.qitems=G.qitems.filter(i=>i.q!==q)}
  for(const c of G.chests||[])if(c.q===q&&!c.open){c.open=true;c.t=0}
}
PT_APPLY.qd=(a)=>{const q=ptQ(a&&a.id);if(q&&ptWorld())ptQuestDone(q,a.by)};
function ptShrineDone(id,by){
  const s=typeof SHR!=='undefined'?SHR.find(x=>x.id===id):null;if(!s)return;const st=shrState(id);
  if(!PT.paid['s:'+id]){PT.applying=1;try{shrReward(s)}finally{PT.applying=0}PT.paid['s:'+id]=1;banner('¡SANTUARIO SUPERADO!','#ffe27a',2.4);msg(s.n+(by&&!ptMine(by)?' · lo superó '+by:'')+' · '+s.rw,3.4)}
  else{st.done=1;rtOf(s).st='done'}
}
PT_APPLY.sd=(a)=>{if(a&&ptWorld())ptShrineDone(a.id,a.by?olClean(a.by):'')};
/* la foto del anfitrión corrige cualquier diferencia (eventos perdidos, reconexiones) */
function ptAdoptQuests(h){
  if(!h||!ptWorld()||!G.L.world||ptLead())return;
  for(const id in h.qs){const q=ptQ(id),a=h.qs[id];if(!q)continue;let s=qS(id);
    if(!s){if(!G.npcs||(G.prog|0)<q.u)continue;s=questActivate(q)}
    if(a[0]===3){if(s.st!=='done')ptQuestDone(q,'');continue}
    if(q.t==='collect'){for(let k=0;k<20;k++)if(a[2]>>k&1&&!(s.p||[]).includes(k)){(s.p=s.p||[]).push(k);for(const it of G.qitems)if(it.q===q&&it.k===k)it.got=true}G.qitems=G.qitems.filter(it=>!it.got);s.n=s.p.length}
    else s.n=Math.max(s.n|0,a[1]|0);
    if(a[0]===2&&s.st==='active')s.st='ready';
  }
  for(const id of h.sh||[])if(!shrState(id).done||!PT.paid['s:'+id])ptShrineDone(id,'');
}

/* ---------------- unirse tarde, relevo del anfitrión ---------------- */
function ptLateJoin(R){
  /* entra con la historia del grupo y aparece donde está el anfitrión */
  PT.stage='lobby';PT.rdy=true;PT.lh=R.pt.h;PT.late=true;PT.goSn=PT.sn;
  const z=R.P&&R.P.z||'valle';
  uiGo(()=>{ptBegin();const n=/^c\d+$/.test(z)?+z.slice(1):-1;if(n>=0&&n<LV.length&&G&&G.p){PT.inCh=PT.sn;startLevel(n);ptGateOpen(PT.sn)}
    else if(G&&G.p&&R.q){const [x,y]=freeNear(R.q.x/T+1.4,R.q.y/T+.8);G.p.x=x*T;G.p.y=y*T;G.c3={x:G.p.x,y:G.p.y,vx:0,vy:0}}},'UNIÉNDOTE AL GRUPO');
}
function ptRelay(dt){
  const now=performance.now();if(ptLeadR()||!PT.leadAt){PT.leadAt=now;return}
  if(now-PT.leadAt<3000)return;
  /* el anfitrión se fue: lo sustituye quien tenga el número de jugador más bajo */
  const M=ptMembers().filter(R=>R.pt.s==='j'),nl=Math.min(CO.tk,...M.map(R=>R.tk));
  const was=PT.lname;PT.lead=nl;PT.leadAt=now;
  if(nl===CO.tk){PT.lname=olNick();PT.evs=[];PT.req=[];PT.seen={};PT.h=ptStory();PT.hT=0;banner('AHORA ERES EL ANFITRIÓN DEL GRUPO','#7dffb0',2.6)}
  else{const R=M.find(x=>x.tk===nl);PT.lname=R?R.name:'…';PT.req=[]}
  msg((was?was+' salió del grupo. ':'')+'Anfitrión: '+PT.lname,3);OL.wantAct=true;
}

/* ---------------- el anfitrión vuelve al valle con todo el grupo ---------------- */
function ptCanReturn(){return ptOn()&&ptLead()&&!!(G&&G.L&&!G.L.world)&&state!=='clear'&&state!=='victory'&&!PT.vvGo}
PT_REQ.vv=(R)=>{if(R||!ptCanReturn())return;ptEmit('vv',G.lvl|0)};
PT_APPLY.vv=(a,sn)=>{
  if(!G||!G.L||G.L.world||state==='clear'||state==='victory')return;
  PT.vvGo={at:performance.now()+5000,sn};banner('EL ANFITRIÓN VUELVE AL VALLE CON EL GRUPO','#ffe9a0',2.6);sfx('select');
};
function ptGoValley(sn){
  if(!G||!G.L||G.L.world||state==='clear'||state==='victory')return;
  if(CINE)cineEnd();UI.panel=null;if(state!=='play'){state='play';FADE.fn=null}
  const go=()=>{G.score=G.lvScore;G.capital=G.lvCap;G.hp=Math.max(G.hp,G.p.hp);G.p.dead=false;G.p.downT=0;enterWorld({at:G.lvl});PT.inCh=0;PT.clSn=0;PT.cr=0;ptGateOpen(sn)};
  if(!FADE.fn&&state==='play')fadeTo(go);else go();
}
/* =====================================================================
   PANEL DE RENDIMIENTO (F8) E INFORME (F9)
   Mide de verdad, en este equipo: fps medio y 1 % bajo, tiempo por
   fotograma, ms de lógica y de dibujo, llamadas de dibujo y triángulos,
   memoria JS, red (KB/s y mensajes/s), ida y vuelta con el servidor,
   jitter y regularidad de llegada de los compañeros.
   No toca el juego: solo cuenta. El informe se guarda como JSON.
   ===================================================================== */
const PERF={show:false,fr:[],lg:[],rd:[],dc:[],tr:[],nt:[],t1:0,rate:{kbo:0,kbi:0,mo:0,mi:0},n0:null};
const NETST={bo:0,bi:0,mo:0,mi:0,rtt:[],jit:0,lastRtt:null};
function perfPush(a,v){a.push(v);if(a.length>600)a.shift()}
/* llamado desde el bucle principal, una vez por fotograma */
function perfFrame(ms,lg,rd,drew,keysOnly){
  if(keysOnly){if(pr('F8')){PERF.show=!PERF.show;sfx('select')}if(pr('F9'))perfExport();return}
  perfPush(PERF.fr,ms);perfPush(PERF.lg,lg);if(drew){perfPush(PERF.rd,rd);if(RN&&RN.info&&RN.info.render.calls>0){perfPush(PERF.dc,RN.info.render.calls);perfPush(PERF.tr,RN.info.render.triangles)}}
  const now=performance.now();if(!PERF.n0)PERF.n0={t:now,bo:NETST.bo,bi:NETST.bi,mo:NETST.mo,mi:NETST.mi};
  if(now-PERF.n0.t>=1000){const s=(now-PERF.n0.t)/1000,o=PERF.n0;PERF.rate={kbo:(NETST.bo-o.bo)/1024/s,kbi:(NETST.bi-o.bi)/1024/s,mo:(NETST.mo-o.mo)/s,mi:(NETST.mi-o.mi)/s};
    perfPush(PERF.nt,PERF.rate);PERF.n0={t:now,bo:NETST.bo,bi:NETST.bi,mo:NETST.mo,mi:NETST.mi}}
}
function perfStats(a){
  if(!a.length)return {n:0,avg:0,p50:0,p95:0,max:0};const s=a.slice().sort((x,y)=>x-y),r=v=>Math.round(v*100)/100;
  return {n:a.length,avg:r(a.reduce((x,y)=>x+y,0)/a.length),p50:r(s[s.length>>1]),p95:r(s[Math.floor(s.length*.95)]),max:r(s[s.length-1])};
}
function perfReport(){
  const f=perfStats(PERF.fr),s=PERF.fr.slice().sort((a,b)=>a-b),p99=s.length?s[Math.floor(s.length*.99)]:0,nt=PERF.nt.slice(-10),av=k=>nt.length?Math.round(nt.reduce((x,o)=>x+o[k],0)/nt.length*100)/100:0;
  let ia=0,iaj=0,np=0;if(typeof OL!=='undefined')for(const R of OL.peers.values())if(R.P&&R.ia){ia+=R.ia;iaj+=R.iaj||0;np++}
  return {fps:f.avg?Math.round(1000/f.avg*10)/10:0,low1:p99?Math.round(1000/p99*10)/10:0,frame:f,logic:perfStats(PERF.lg),render:perfStats(PERF.rd),calls:perfStats(PERF.dc),tris:perfStats(PERF.tr),
    memMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,
    net:{kbOut:av('kbo'),kbIn:av('kbi'),msgOut:av('mo'),msgIn:av('mi')},rtt:perfStats(NETST.rtt),jitter:Math.round(NETST.jit*10)/10,
    arrival:{ms:np?Math.round(ia/np):0,dev:np?Math.round(iaj/np):0},
    role:typeof CO!=='undefined'?CO.role:'solo',players:typeof olCount==='function'?olCount()+1:1,enemies:G&&G.enemies?G.enemies.filter(e=>!e.dead).length:0,
    quality:typeof QL!=='undefined'?QL.lvl:'',rs:typeof QL!=='undefined'?Math.round(QL.rs*100):100,det:typeof QL!=='undefined'?(QL.det|0):0,
    device:{ua:navigator.userAgent.slice(0,140),cores:navigator.hardwareConcurrency||0,apple:typeof APL!=='undefined'&&APL?APL.kind:''},version:typeof SIGN!=='undefined'&&SIGN.man?SIGN.man.game.version:''};
}
function perfExport(){
  const d=new Date(),z=n=>('0'+n).slice(-2),name='senda_rendimiento_'+d.getFullYear()+z(d.getMonth()+1)+z(d.getDate())+'_'+z(d.getHours())+z(d.getMinutes())+'.json';
  try{const b=new Blob([JSON.stringify(perfReport(),null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;
    if(!navigator.webdriver)a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);uiToast('Informe de rendimiento guardado: '+name,3)}catch(e){console.warn('informe',e)}
  return name;
}
function perfDraw(){
  if(!PERF.show)return;const r=perfReport(),x=12,y=356,w=330,h=176;
  ctx.fillStyle='rgba(4,8,20,.78)';ctx.fillRect(x,y,w,h);ctx.strokeStyle='rgba(125,184,255,.6)';ctx.strokeRect(x+.5,y+.5,w,h);
  const L=[['RENDIMIENTO · F8 ocultar · F9 guardar informe','#7db8ff'],
    ['FPS '+r.fps+' · 1 % bajo '+r.low1+' · fotograma '+r.frame.p50+' ms (p95 '+r.frame.p95+')',r.fps>=55?'#7dffb0':r.fps>=28?'#ffe27a':'#ff8a7a'],
    ['Lógica '+r.logic.avg+' ms · Dibujo '+r.render.avg+' ms','#dfe6ff'],
    ['Llamadas '+Math.round(r.calls.avg)+' · Triángulos '+(r.tris.avg/1e6).toFixed(2)+' M','#dfe6ff'],
    ['Memoria JS '+(r.memMB==null?'n/d':r.memMB+' MB')+' · Calidad '+String(r.quality).toUpperCase()+' '+r.rs+' % · detalle '+r.det,'#dfe6ff'],
    ['Red ↑ '+r.net.kbOut+' KB/s ('+r.net.msgOut+'/s)  ↓ '+r.net.kbIn+' KB/s ('+r.net.msgIn+'/s)','#dfe6ff'],
    ['Ida y vuelta '+(r.rtt.n?r.rtt.avg+' ms (p95 '+r.rtt.p95+')':'—')+' · jitter '+r.jitter+' ms','#dfe6ff'],
    ['Llegada de compañeros cada '+r.arrival.ms+' ms (±'+r.arrival.dev+')','#dfe6ff'],
    ['Rol: '+({host:'anfitrión',guest:'invitado',solo:'solo'}[r.role]||r.role)+' · '+r.players+' jugador'+(r.players>1?'es':'')+' · '+r.enemies+' enemigos','#ffe9a0']];
  L.forEach((l,i)=>txt(l[0],x+10,y+16+i*18,i?11:10,l[1],'left',false));
}
/* =====================================================================
   FÍSICAS DE COLISIÓN DEL VALLE
   Colisionadores circulares (en casillas) para todo lo que se ve sólido y
   no estaba en la rejilla: templos, molinos, árboles gigantes, agujas de
   roca, cuevas, basalto, lava, ruinas, antorchas, santuarios, cofres y
   aldeanos. Se consultan con una tabla espacial, así que no cuestan nada.
   ===================================================================== */
const PHYS={cols:[],h:new Map(),cs:4,key:null};
function physAdd(x,y,r){PHYS.cols.push({x,y,r})}
function physBuild(){
  PHYS.cols=[];PHYS.h=new Map();if(!G||!G.L||!G.L.world)return;const D=(G.wd&&G.wd.dress)||[];
  for(const d of D){const s=d.s||1,x=d.x,y=d.y;
    if(d.t==='temple'){physAdd(x,y,5.3);for(const [ox,oz] of [[-4.6,-4.6],[4.6,-4.6],[-4.6,4.6],[4.6,4.6]])physAdd(x+ox,y+oz,.35)}
    else if(d.t==='mill'){physAdd(x,y,1.25*s)}
    else if(d.t==='gtree'){physAdd(x,y,1.25*s)}
    else if(d.t==='spire'){physAdd(x,y,.95*s);physAdd(x+.9,y+.4,.55)}
    else if(d.t==='cave'){physAdd(x,y,2.5);physAdd(x-Math.cos(d.rot)*1.2,y-Math.sin(d.rot)*1.2,2.2)}
    else if(d.t==='basalt'){physAdd(x,y,1.6)}
    else if(d.t==='lava'){physAdd(x,y,2.05*s)}
    else if(d.t==='ruin'){physAdd(x,y,1.45)}}
  for(const t of G.torches||[])physAdd(t.x,t.z,.28);
  for(const l of G.lmk||[])for(const t of l.torch||[])physAdd(t[0],t[1],.28);
  const Lo=typeof avLayout==='function'?avLayout():null;
  if(Lo)for(const s of Lo.shr){for(let k=0;k<6;k++){const a=k/6*PI*2;physAdd(s.x+Math.cos(a)*3,s.y+Math.sin(a)*3,.34)}
    if(s.id==='sellado'){physAdd(s.x-1,s.y,.42);physAdd(s.x+1,s.y,.42);s.gate=[physCount(),3];for(const ox of [-.5,0,.5])physAdd(s.x+ox,s.y,.32)}
    else physAdd(s.x,s.y,.62);
    if(s.id==='memoria')for(const f of s.ex)physAdd(f[0],f[1],.32);
    if(s.id==='llamas')for(const f of s.ex)physAdd(f[0],f[1],.36)}
  for(let i=0;i<PHYS.cols.length;i++){const c=PHYS.cols[i],cs=PHYS.cs,x0=Math.floor((c.x-c.r)/cs),x1=Math.floor((c.x+c.r)/cs),y0=Math.floor((c.y-c.r)/cs),y1=Math.floor((c.y+c.r)/cs);
    for(let gy=y0;gy<=y1;gy++)for(let gx=x0;gx<=x1;gx++){const k=gx+','+gy;let a=PHYS.h.get(k);if(!a)PHYS.h.set(k,a=[]);a.push(c)}}
  PHYS.key=G.wd;physGate();
}
function physCount(){return PHYS.cols.length}
/* ¿choca un círculo (en píxeles de juego) con algún colisionador? */
function physHit(x,y,r,ent){
  if(!G||!G.L||!G.L.world)return false;if(PHYS.key!==G.wd)physBuild();
  const tx=x/T,ty=y/T,tr=r/T,cs=PHYS.cs,a=PHYS.h.get(Math.floor(tx/cs)+','+Math.floor(ty/cs));
  if(a)for(const c of a){if(c.off)continue;const dx=tx-c.x,dy=ty-c.y,rr=c.r+tr;if(dx*dx+dy*dy<rr*rr)return true}
  /* puerta del santuario sellado: deja de bloquear al abrirse */
  /* cofres y aldeanos: solo para jugadores */
  if(ent&&(ent===G.p||ent===G.p2)){for(const c of G.chests||[]){const dx=tx-c.x,dy=ty-c.y;if(dx*dx+dy*dy<Math.pow(.42+tr,2))return true}
    for(const n of G.npcs||[]){const dx=x-n.x,dy=y-n.y;if(dx*dx+dy*dy<Math.pow(5.5+r,2))return true}}
  return false;
}
/* si algo quedó encima de un colisionador (al cargar o aparecer), lo empuja fuera */
function physUnstick(e){if(!physHit(e.x,e.y,e.r||5,e))return;for(let k=1;k<=24;k++)for(let a=0;a<8;a++){const an=a/8*PI*2,x=e.x+Math.cos(an)*k*4,y=e.y+Math.sin(an)*k*4;if(!blocked(x,y,e.r||5)&&!physHit(x,y,e.r||5,e)){e.x=x;e.y=y;return}}}
function physGate(){const Lo=typeof avLayout==='function'?avLayout():null;if(!Lo)return;for(const s of Lo.shr)if(s.gate&&shrState(s.id).done)for(let i=0;i<s.gate[1];i++){const c=PHYS.cols[s.gate[0]+i];if(c)c.off=true}}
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
/* =====================================================================
   CARGA POR ZONAS DEL VALLE GRANDE (≈1,2 km² de mapa)
   - Terreno en trozos de 64×64 m con tres niveles de detalle (1, 2 y 4 m)
     y faldones para que no se vean grietas entre niveles.
   - Bosques, rocas, hierba y flores en trozos de 32×32 m que se crean
     alrededor del jugador y se liberan al alejarse.
   - Todo se construye poco a poco (unos pocos trozos por cuadro) para
     que no haya tirones; al empezar o al viajar se precargan los cercanos.
   ===================================================================== */
const STR={grp:null,cs:64,vs:32,ter:new Map(),veg:new Map(),gr:new Map(),q:[],pk:null,geo:null,mat:null,R1:108,R2:58,stats:{built:0}};
function strRect(px,pz,x0,z0,w,h){const dx=Math.max(x0-px,0,px-(x0+w)),dz=Math.max(z0-pz,0,pz-(z0+h));return Math.hypot(dx,dz)}
function strDisposeAll(){
  for(const m of [STR.ter,STR.veg,STR.gr])for(const v of m.values())strFree(v);
  STR.ter.clear();STR.veg.clear();STR.gr.clear();STR.q.length=0;STR.pk=null;if(STR.wk)for(const [id,j] of STR.wk.pend)if(!j.res)STR.wk.pend.delete(id);
}
function strFree(v){if(!v)return;if(v.mesh){if(v.mesh.parent)v.mesh.parent.remove(v.mesh);v.mesh.geometry.dispose()}
  if(v.g){if(v.g.parent)v.g.parent.remove(v.g);v.g.traverse(o=>{if(o.isInstancedMesh)o.dispose()})}}
function strShared(){
  if(STR.geo&&STR.geo.ok)return;
  const tg=new THREE.CylinderGeometry(.7,1,1,8),lp=new THREE.PlaneGeometry(1,1);
  STR.geo={ok:1,trunk:tg,leaf:lp,rock:[rockGeo(2,1),rockGeo(15,1),rockGeo(28,1)],grass:buildVegetationGeo(),flower:new THREE.OctahedronGeometry(1,0)};
}
/* malla de un trozo de terreno con faldón y normales analíticas (sin costuras).
   terGeoData es una función pura (solo usa los datos de C): la misma se ejecuta en el hilo principal y, copiada como texto,
   dentro del trabajador del terreno, así las dos mallas son idénticas bit a bit. */
function tgH(C,x,z){const r=C.res,fx=clamp(x*r,0,C.w-1.001),fz=clamp(z*r,0,C.h-1.001),i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,w=C.w,g=C.g,k=j*w+i;
  return (g[k]*(1-tx)+g[k+1]*tx)*(1-tz)+(g[k+w]*(1-tx)+g[k+w+1]*tx)*tz}
function terGeoData(C,x0,z0,cw,ch,step){
  const nx=Math.max(1,Math.round(cw/step)),nz=Math.max(1,Math.round(ch/step)),NX=nx+3,NZ=nz+3,n=NX*NZ;
  const P=new Float32Array(n*3),N=new Float32Array(n*3),UV=new Float32Array(n*2),SP=new Float32Array(n*4),TI=new Float32Array(n*3);
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const ci=clamp(i-1,0,nx),cj=clamp(j-1,0,nz),x=x0+cw*ci/nx,z=z0+ch*cj/nz,ring=i===0||j===0||i===NX-1||j===NZ-1,k=j*NX+i;
    P[k*3]=x;P[k*3+1]=tgH(C,x,z)-(ring?2.5:0);P[k*3+2]=z;const e=.5,g0=(tgH(C,x+e,z)-tgH(C,x-e,z))/(2*e),g1=(tgH(C,x,z+e)-tgH(C,x,z-e))/(2*e),l=Math.hypot(g0,1,g1);
    N[k*3]=-g0/l;N[k*3+1]=1/l;N[k*3+2]=-g1/l;UV[k*2]=x/C.WWD;UV[k*2+1]=1-z/C.WHD}
  const I=(n>65535?new Uint32Array((NX-1)*(NZ-1)*6):new Uint16Array((NX-1)*(NZ-1)*6));let o=0;
  for(let j=0;j<NZ-1;j++)for(let i=0;i<NX-1;i++){const a=j*NX+i,b=a+1,c=a+NX,d=c+1;I[o++]=a;I[o++]=c;I[o++]=b;I[o++]=b;I[o++]=c;I[o++]=d}
  /* mezcla de suelos (roca, tierra, nieve, arena) y tinte por región, por vértice */
  for(let i=0;i<n;i++){const x=P[i*3],z=P[i*3+2],h=P[i*3+1],e=.6,gx=(tgH(C,x+e,z)-tgH(C,x-e,z))/(2*e),gz=(tgH(C,x,z+e)-tgH(C,x,z-e))/(2*e),sl=Math.hypot(gx,gz);
    const xi=clamp(Math.floor(x),0,C.WWD-1),zi=clamp(Math.floor(z),0,C.WHD-1);let ri=0,bd=1e9;for(let q=0;q<C.reg.length;q++){const d=Math.hypot((x-C.reg[q][0])*.85,z-C.reg[q][1]);if(d<bd){bd=d;ri=q}}
    const kd=C.kind[zi][xi];
    let rock=clamp((sl-.45)/.6,0,1)+clamp((h-9)/6,0,1)*.6+(ri===4?.25:0)+(kd===2?.35:0);
    let snow=clamp((h-21-fbm2(x*.08,z*.08)*5)/5,0,1)*(1-clamp((sl-1.4)/.6,0,1)*.6);
    let dirt=clamp(1-(C.dP[zi][xi]-.6)/1.4,0,1)*.95+clamp(1-(C.dV[zi][xi]-4)/4,0,1)*.5;
    let sand=0;for(const p of C.ponds){const d=Math.hypot(x-p.x,z-p.z);sand=Math.max(sand,clamp(1-(d-p.r)/1.8,0,1))}
    SP[i*4]=clamp(rock,0,1);SP[i*4+1]=clamp(dirt,0,1);SP[i*4+2]=snow;SP[i*4+3]=sand;
    let cr=C.tint[ri][0],cg=C.tint[ri][1],cb=C.tint[ri][2];if(kd===1){cr*=.8;cg*=.8;cb*=.8}
    cr+=(C.wht[0]-cr)*.15;cg+=(C.wht[1]-cg)*.15;cb+=(C.wht[2]-cb)*.15;TI[i*3]=cr;TI[i*3+1]=cg;TI[i*3+2]=cb}
  return{P,N,UV,I,SP,TI};
}
/* datos del relieve que necesita terGeoData (se guardan mientras no cambie el valle) */
function terCtx(){
  if(TER.key!==G.wd)terGrid();
  if(STR.ctx&&STR.ctx.g===TER.g)return STR.ctx;
  const W=G.wd,TINT=['#ffffff','#c9e0b4','#d8d6c8','#fff0b8','#e8c0a0'],w=new THREE.Color('#ffffff');
  return STR.ctx={g:TER.g,w:TER.w,h:TER.h,res:TER.res,WWD,WHD,kind:W.kind,dP:W.dP,dV:W.dV,ponds:(G.ponds||[]).map(p=>({x:p.x,z:p.z,r:p.r})),
    reg:REG.map(r=>[r.c[0],r.c[1]]),tint:TINT.map(h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]}),wht:[w.r,w.g,w.b]};
}
function terGeoFromData(D){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(D.P,3));g.setAttribute('normal',new THREE.BufferAttribute(D.N,3));
  g.setAttribute('uv',new THREE.BufferAttribute(D.UV,2));g.setIndex(new THREE.BufferAttribute(D.I,1));
  g.setAttribute('splat',new THREE.BufferAttribute(D.SP,4));g.setAttribute('tint',new THREE.BufferAttribute(D.TI,3));g.computeBoundingSphere();return g;
}
function strTerGeo(x0,z0,cw,ch,step){return terGeoFromData(terGeoData(terCtx(),x0,z0,cw,ch,step))}
/* ---- trabajador del terreno: calcula las mallas de detalle fuera del hilo principal (sin tirones al caminar).
   Si el navegador no lo permite o falla, todo se hace como antes en el hilo principal. ---- */
function strWkInit(){
  if(STR.wk&&STR.wk.g===TER.g&&!STR.wk.fail)return;
  if(STR.wk&&STR.wk.w)try{STR.wk.w.terminate()}catch(e){}
  STR.wk=null;if(typeof Worker==='undefined'||!TER.g)return;
  try{
    const src='"use strict";const clamp=(v,a,b)=>v<a?a:v>b?b:v;\n'+[hh,vn,fbm2,tgH,terGeoData].map(f=>f.toString()).join('\n')+
      '\nlet C=null;onmessage=e=>{const m=e.data;if(m.init){C=m.init;postMessage({ready:1});return}const D=terGeoData(C,m.x0,m.z0,m.cw,m.ch,m.step);postMessage({id:m.id,D},[D.P.buffer,D.N.buffer,D.UV.buffer,D.I.buffer,D.SP.buffer,D.TI.buffer])};';
    const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'})),w=new Worker(url);URL.revokeObjectURL(url);
    const K=STR.wk={w,g:TER.g,ready:false,fail:false,id:0,pend:new Map(),ms:0};
    w.onmessage=e=>{const m=e.data;if(m.ready){K.ready=true;return}const job=K.pend.get(m.id);if(!job)return;K.pend.delete(m.id);
      if(job.res){job.res(m.D);return}const t=performance.now();const v=STR.ter.get(job.key);
      if(v&&v.pend===job.step&&STR.wk===K&&TER.g===K.g){const old=v.mesh.geometry;v.mesh.geometry=terGeoFromData(m.D);old.dispose();v.step=job.step;v.pend=null}
      K.ms+=performance.now()-t};
    w.onerror=e=>{e&&e.preventDefault&&e.preventDefault();strWkFail(K)};
    w.postMessage({init:terCtx()});
  }catch(e){console.warn('terreno: sin trabajador',e);STR.wk=null}
}
/* si el trabajador falla, lo pendiente se hace en el hilo principal */
function strWkFail(K){if(!K||K.fail)return;K.fail=true;try{K.w.terminate()}catch(e){}
  for(const job of K.pend.values()){if(job.rej){job.rej(new Error('trabajador'));continue}const v=STR.ter.get(job.key);if(v&&v.pend===job.step){TER.force=true;try{strTerSync(job.key,v.cx,v.cz,job.step)}finally{TER.force=false}}}
  K.pend.clear()}
function strWkOk(){const K=STR.wk;return!!(K&&K.ready&&!K.fail&&!STR.wkOff&&!STR.sync&&K.g===TER.g)}
/* pide una malla al trabajador (para pruebas y usos puntuales) */
function strWkReq(x0,z0,cw,ch,step){return new Promise((res,rej)=>{const K=STR.wk;if(!K||K.fail){rej(new Error('sin trabajador'));return}const id=++K.id;K.pend.set(id,{res,rej});K.w.postMessage({id,x0,z0,cw,ch,step})})}
function strTer(key,cx,cz,step){
  const v=STR.ter.get(key);
  if(v&&strWkOk()){if(v.pend===step)return;const K=STR.wk,cs=STR.cs,x0=cx*cs,z0=cz*cs,id=++K.id;v.pend=step;K.pend.set(id,{key,step});
    K.w.postMessage({id,x0,z0,cw:Math.min(cs,WWD-x0),ch:Math.min(cs,WHD-z0),step});return}
  strTerSync(key,cx,cz,step);
}
function strTerSync(key,cx,cz,step){
  const cs=STR.cs,x0=cx*cs,z0=cz*cs,cw=Math.min(cs,WWD-x0),ch=Math.min(cs,WHD-z0),geo=strTerGeo(x0,z0,cw,ch,step);let v=STR.ter.get(key);
  if(!v){const m=new THREE.Mesh(geo,STR.mat);m.receiveShadow=true;m.userData.terr=1;m.userData.str=1;STR.grp.add(m);v={mesh:m,step,cx,cz,pend:null};STR.ter.set(key,v)}
  else{const old=v.mesh.geometry;v.mesh.geometry=geo;old.dispose();v.step=step;v.pend=null}
}
/* árboles, arbustos y rocas de un trozo */
function strVeg(key,cx,cz){
  strShared();const vs=STR.vs,x0=cx*vs,z0=cz*vs,x1=Math.min(WWD-1,x0+vs),z1=Math.min(WHD-1,z0+vs);
  const tr=[],lv=[],lvB=[],rk=[[],[],[]],lvF=[],fern=[],trF=[];
  for(let y=Math.max(1,z0);y<z1;y++){const kr=G.wk[y];for(let x=Math.max(1,x0);x<x1;x++){const k=kr[x];if(k!==1&&k!==2)continue;const gy=gH(x+.5,y+.5);
    if(k===1&&bosqIs(x+.5,y+.5)){const s=hh(x*5,y*3);if(s<.34)bosqTree(x,y,gy,s,trF,lv,lvF);else bosqUnder(x,y,gy,fern,rk[(s*5|0)%3]);continue}
    if(k===1){const s=hh(x*5,y*3);if(s<.5){const sc=.85+hh(x,y*9)*.6;tr.push([x+.5,gy+.9*sc,y+.5,.17*sc,1.8*sc,.17*sc,0,s*6,0]);const cy=gy+2.2*sc;
        for(let i=0;i<10;i++){const a=hh(x*7+i,y)*PI*2,r=Math.sqrt(hh(i,x*y+3))*1.05*sc,hy=(hh(x+i*3,y)-.4)*1.2*sc;(i%3?lv:lvB).push([x+.5+Math.cos(a)*r,cy+hy,y+.5+Math.sin(a)*r,2.05*sc,2.05*sc,2.05*sc,hh(i,1)*6,hh(i,x)*6,hh(i,3)*6])}}
      else{for(let i=0;i<6;i++){const a=hh(x+i,y*3)*PI*2,r=hh(i,y+x)*.45;lvB.push([x+.5+Math.cos(a)*r,gy+.35+hh(i,x)*.5,y+.5+Math.sin(a)*r,1.45,1.45,1.45,hh(i,2)*6,hh(i,4)*6,0])}}}
    else{const s=hh(x*31,y*17),hg=.6+s*.8;rk[(s*3)|0].push([x+.5,gy+hg*.4,y+.5,.62,hg*.6,.6,0,s*9,0])}}}
  const g=new THREE.Group();g.userData.str=1;
  if(tr.length)g.add(inst(STR.geo.trunk,MT.bark,tr));if(lv.length)g.add(inst(STR.geo.leaf,MT.leaf,lv));if(lvB.length)g.add(inst(STR.geo.leaf,MT.leafA,lvB));
  rk.forEach((l,k)=>{if(l.length)g.add(inst(STR.geo.rock[k],MT.rock,l))});
  if(lvF.length||fern.length||trF.length){const BM=bosqMats();if(trF.length)g.add(inst(STR.geo.trunk,BM.bark,trF));if(lvF.length)g.add(inst(STR.geo.leaf,BM.leafF,lvF));const fm=instYXZ(STR.geo.fern||(STR.geo.fern=new THREE.PlaneGeometry(1,1).translate(0,.5,0)),BM.fern,fern,{noCast:true});if(fm)g.add(fm)}
  STR.grp.add(g);STR.veg.set(key,{g,cx,cz});
}
/* hierba y flores de un trozo (solo cerca del jugador) */
function strGrass(key,cx,cz){
  strShared();const vs=STR.vs,x0=cx*vs,z0=cz*vs,x1=Math.min(WWD-1,x0+vs),z1=Math.min(WHD-1,z0+vs),W=G.wd,F=G.free,dens=Math.min(1.2,QL.grass||1);
  const l=[],fl=[],fern=[],FC=[col3('#ffd0e0'),col3('#ffffff'),col3('#ffe27a'),col3('#b8a0ff')];
  for(let y=Math.max(1,z0);y<z1;y++)for(let x=Math.max(1,x0);x<x1;x++){if(!F.has(x,y))continue;if(W.dP[y][x]<1.3||W.dL[y][x]<4.8)continue;
    const n=fbm2(x*.12+7,y*.12),r0=hh(x*13,y*7);if(r0>n*1.4*dens)continue;if(inPond(x+.5,y+.5))continue;const g2=terGrad(x+.5,y+.5);if(Math.hypot(g2[0],g2[1])>.75)continue;
    for(let j=0;j<3;j++){const ox=hh(x*3+j,y),oz=hh(x,y*5+j),s=.6+hh(j,x+y)*.7,px=x+ox,pz=y+oz;l.push([px,gH(px,pz),pz,s,s*(.8+hh(y,j)*.6),s,0,hh(j*7,x)*PI,0])}
    if(bosqIs(x+.5,y+.5))bosqGrass(x,y,fl,fern);
    else if(hh(x*17,y*23)<.12){const c=FC[(hh(x,y*3)*4)|0];for(let j=0;j<4;j++){const px=x+hh(j,x*2),pz=y+hh(y*2,j);fl.push([px,gH(px,pz)+.22+hh(j,y)*.12,pz,.05,.05,.05,0,0,0,c])}}}
  const g=new THREE.Group();g.userData.str=1;
  if(l.length){const m=inst(STR.geo.grass,MT.grassBlade,l,{noCast:true,noShadow:true});m.castShadow=false;g.add(m)}
  if(fl.length){if(!STR.fm){STR.fm=new THREE.MeshStandardMaterial({roughness:.6,emissive:0x111111})}g.add(inst(STR.geo.flower,STR.fm,fl,{noShadow:true,noCast:true}))}
  if(fern.length){const fm=instYXZ(STR.geo.fern||(STR.geo.fern=new THREE.PlaneGeometry(1,1).translate(0,.5,0)),bosqMats().fern,fern,{noCast:true});if(fm)g.add(fm)}
  STR.grp.add(g);STR.gr.set(key,{g,cx,cz});
}
function strInit(grp){
  strDisposeAll();STR.grp=grp;if(!G||!G.L||!G.L.world)return;
  TER.force=true;STR.sync=true;
  try{STR.mat=terMat();strShared();
    const cs=STR.cs;for(let cz=0;cz*cs<WHD;cz++)for(let cx=0;cx*cs<WWD;cx++)strTer(cx+','+cz,cx,cz,4);
    strPlan(true);strRun(1e9)}finally{TER.force=false;STR.sync=false}
  strWkInit();
}
/* qué debería existir alrededor del jugador */
function strPlan(force){
  const p=G.p,px=p.x/T,pz=p.y/T,pk=Math.floor(px/6)+','+Math.floor(pz/6);if(!force&&pk===STR.pk)return;STR.pk=pk;
  const q=[],cs=STR.cs,vs=STR.vs,ql=(typeof QL!=='undefined'&&QL.lvl)||'alta',f={baja:.7,media:.85,alta:1,ultra:1.25}[ql]||1,R1=STR.R1*f,R2=STR.R2*f;
  for(const [k,v] of STR.ter){const d=strRect(px,pz,v.cx*cs,v.cz*cs,cs,cs),want=d<70*f?1:d<190*f?2:4;if(v.step!==want&&v.pend!==want)q.push({t:'ter',k,cx:v.cx,cz:v.cz,s:want,d})}
  const gx0=Math.max(0,Math.floor((px-R1)/vs)),gx1=Math.floor((px+R1)/vs),gz0=Math.max(0,Math.floor((pz-R1)/vs)),gz1=Math.floor((pz+R1)/vs);
  for(let cz=gz0;cz<=gz1;cz++)for(let cx=gx0;cx<=gx1;cx++){if(cx*vs>=WWD||cz*vs>=WHD)continue;const k=cx+','+cz,d=strRect(px,pz,cx*vs,cz*vs,vs,vs);
    if(d<R1&&!STR.veg.has(k))q.push({t:'veg',k,cx,cz,d});if(d<R2&&!STR.gr.has(k))q.push({t:'gr',k,cx,cz,d})}
  for(const [k,v] of STR.veg)if(strRect(px,pz,v.cx*vs,v.cz*vs,vs,vs)>R1+24){strFree(v);STR.veg.delete(k)}
  for(const [k,v] of STR.gr)if(strRect(px,pz,v.cx*vs,v.cz*vs,vs,vs)>R2+18){strFree(v);STR.gr.delete(k)}
  q.sort((a,b)=>a.d-b.d);STR.q=q;
}
function strRun(budgetMs){
  const t0=performance.now();let n=0;
  while(STR.q.length&&(n<1||performance.now()-t0<budgetMs)){const j=STR.q.shift();n++;
    if(j.t==='ter'){const v=STR.ter.get(j.k);if(v&&v.step!==j.s&&v.pend!==j.s)strTer(j.k,j.cx,j.cz,j.s)}
    else if(j.t==='veg'){if(!STR.veg.has(j.k))strVeg(j.k,j.cx,j.cz)}
    else if(!STR.gr.has(j.k))strGrass(j.k,j.cx,j.cz);STR.stats.built++}
}
function strTick(dt){
  if(!STR.grp||STR.grp!==R3.lvGroup||!G||!G.L||!G.L.world||!G.p)return;
  if(!STR.wk||STR.wk.g!==TER.g)strWkInit();
  strPlan(false);if(STR.q.length)strRun(5);
}
/* tras un viaje rápido: precarga lo cercano para no ver huecos */
function strWarm(){if(!STR.grp)return;STR.sync=true;try{strPlan(true);const keep=STR.q;STR.q=keep.filter(j=>j.d<60||j.t==='ter'&&j.d<120);strRun(1e9);strPlan(true)}finally{STR.sync=false}}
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
/* =====================================================================
   TERRENO 3D DEL VALLE
   El mismo relieve del mapa 3D (mapH) se vuelve el suelo real: colinas,
   montañas en los Altos del Esfuerzo y en los bordes, y lagos hundidos.
   - gH(x,z): altura en casillas, muestreada de una rejilla precalculada.
   - El suelo y todo lo estático se hornean una vez al construir el valle.
   - Lo que se mueve se eleva en cada cuadro justo antes de dibujar y se
     restaura después, así la lógica del juego sigue en 2D sin cambios.
   ===================================================================== */
const TER={key:null,g:null,res:1,w:0,h:0,on:true,pre:[]};
function terOn(){return TER.on&&!!G&&!!G.L&&!!G.L.world&&!!G.wd&&(TER.force||state!=='title'&&!(UI.panel==='shop'&&state!=='play'&&state!=='cine'))}
function terGrid(){
  /* campos de baja frecuencia en una rejilla gruesa (cada 4 m) y detalle por casilla: ~20× más rápido que evaluar mapH en cada punto */
  TER.res=WWD>400?1:2;const r=TER.res,w=WWD*r+1,h=WHD*r+1,g=new Float32Array(w*h),W=G.wd;
  const C=4,cw=Math.ceil(WWD/C)+2,ch=Math.ceil(WHD/C)+2,A=new Float32Array(cw*ch),M=new Float32Array(cw*ch),RF=new Float32Array(cw*ch);
  for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){const x=i*C,z=j*C,k=j*cw+i,ri=regionAt(x,z);
    const alt=ri===2?Math.pow(fbm2(x*.05+3,z*.05+9),1.3)*15:ri===4?Math.pow(fbm2(x*.045+7,z*.045+1),1.6)*10:ri===1?fbm2(x*.07+5,z*.07+2)*3:0;
    A[k]=Math.max(0,(fbm2(x*.04+11,z*.04+4)-.35)*6)+alt;
    const v=clamp((fbm2(x*.0105+21,z*.0105+7)-.44)*2.4,0,1),rd=1-Math.abs(vn(x*.028+5,z*.028+9)*2-1);M[k]=Math.pow(v,1.35)*27+Math.pow(rd,3)*v*11;
    RF[k]=16+fbm2(x*.05,z*.05)*14}
  const bil=(F,x,z)=>{const fx=x/C,fz=z/C,i=Math.min(cw-2,fx|0),j=Math.min(ch-2,fz|0),tx=fx-i,tz=fz-j,k=j*cw+i;return(F[k]*(1-tx)+F[k+1]*tx)*(1-tz)+(F[k+cw]*(1-tx)+F[k+cw+1]*tx)*tz};
  const RW=Math.max(24,Math.min(WWD,WHD)*.05),sm=v=>v*v*(3-2*v);
  for(let j=0;j<h;j++){const z=j/r,zi=Math.min(WHD-1,z|0),kr=W.kind[zi],pr=W.dP[zi],lr=W.dL[zi],vr=W.dV[zi],br=W.dB?W.dB[zi]:null;
    for(let i=0;i<w;i++){const x=i/r,xi=Math.min(WWD-1,x|0),k=kr[xi],forest=k===1?.7:k===2?.9:0;
      const flat=sm(Math.min(clamp((pr[xi]-1.2)/4.5,0,1),clamp((lr[xi]-4)/5.5,0,1),clamp((vr[xi]-8)/7,0,1)));
      const op=br?clamp((br[xi]-5)/32,0,1):1,o=op*op*(3-2*op),edge=Math.min(x,WWD-x,z,WHD-z),rim=Math.pow(clamp(1-edge/RW,0,1),1.8)*bil(RF,x,z);
      g[j*w+i]=(bil(A,x,z)+forest)*flat+bil(M,x,z)*o+rim}}
  /* santuarios nivelados y lagos hundidos (se estampan, no se buscan en cada punto) */
  const at=(x,z)=>g[clamp(Math.round(z*r),0,h-1)*w+clamp(Math.round(x*r),0,w-1)];
  const Lo=typeof avLayout==='function'?avLayout():null;
  if(Lo)for(const s of Lo.shr){const b=s.hb=at(s.x,s.y);for(let j=Math.max(0,Math.floor((s.y-9)*r));j<=Math.min(h-1,Math.ceil((s.y+9)*r));j++)for(let i=Math.max(0,Math.floor((s.x-9)*r));i<=Math.min(w-1,Math.ceil((s.x+9)*r));i++){const d=Math.hypot(i/r-s.x,j/r-s.y);if(d<9){const k=j*w+i;g[k]=b+(g[k]-b)*(d<4.5?0:(d-4.5)/4.5)}}}
  for(const p of G.ponds||[]){const R=p.r+1.5;for(let j=Math.max(0,Math.floor((p.z-R)*r));j<=Math.min(h-1,Math.ceil((p.z+R)*r));j++)for(let i=Math.max(0,Math.floor((p.x-R)*r));i<=Math.min(w-1,Math.ceil((p.x+R)*r));i++){const d=Math.hypot(i/r-p.x,j/r-p.z);if(d<R){const k=j*w+i,kk=clamp((d-p.r)/1.5,0,1),deep=-1.1-Math.min(1.6,p.r*.12)*clamp(1-d/p.r,0,1);g[k]=Math.min(g[k],deep*(1-kk)+g[k]*kk)}}}
  /* suavizado ligero para pendientes caminables */
  let a=g,o=g;for(let pass=0;pass<3;pass++){o=new Float32Array(a);for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){const k=j*w+i;o[k]=(a[k]*4+a[k-1]+a[k+1]+a[k-w]+a[k+w])/8}a=o}
  TER.g=o;TER.w=w;TER.h=h;TER.key=G.wd;
}
function gH(x,z){
  if(!terOn())return 0;if(TER.key!==G.wd)terGrid();
  const r=TER.res,fx=clamp(x*r,0,TER.w-1.001),fz=clamp(z*r,0,TER.h-1.001),i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,w=TER.w,g=TER.g,k=j*w+i;
  return (g[k]*(1-tx)+g[k+1]*tx)*(1-tz)+(g[k+w]*(1-tx)+g[k+w+1]*tx)*tz;
}
/* hornea el relieve en todo lo estático del valle */
function terBake(grp){
  TER.force=true;try{terBake0(grp)}finally{TER.force=false}
}
function terBake0(grp){
  if(!terOn()||!grp)return;terGrid();
  const M=new THREE.Matrix4(),P=new V3(),Q=new THREE.Quaternion(),S=new V3();
  const skip=o=>o.material&&(o.material===MT.pond||o.material===MT.water);
  const fixInst=im=>{const gb=im.material===MT.grassBlade;for(let i=0;i<im.count;i++){im.getMatrixAt(i,M);M.decompose(P,Q,S);P.y+=gH(P.x,P.z);if(gb){const g=terGrad(P.x,P.z),sl=Math.hypot(g[0],g[1]);if(sl>.7)S.multiplyScalar(Math.max(0,1-(sl-.7)/.4))}M.compose(P,Q,S);im.setMatrixAt(i,M)}im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();im.userData.terr=1};
  const fixVerts=m=>{const g=m.geometry,pa=g.attributes.position;if(!pa)return;m.updateMatrixWorld(true);const mw=m.matrixWorld,inv=new THREE.Matrix4().copy(mw).invert(),v=new V3();
    for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(mw);v.y+=gH(v.x,v.z);v.applyMatrix4(inv);pa.setXYZ(i,v.x,v.y,v.z)}pa.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()};
  const walk=(node)=>{for(const o of node.children.slice()){
    if(o.userData.terr||skip(o))continue;
    if(o.isInstancedMesh){fixInst(o);continue}
    const atO=Math.abs(o.position.x)+Math.abs(o.position.z)<.01;
    if(o.isMesh&&atO){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();const bs=o.geometry.boundingSphere;
      if(o.geometry.type==='PlaneGeometry'&&bs.radius>40){/* el suelo: se cambia por una malla con relieve */continue}
      if(bs.radius>400)continue;fixVerts(o);o.userData.terr=1;continue}
    if((o.isGroup||o.type==='Object3D')&&atO){walk(o);continue}
    o.position.y+=gH(o.position.x,o.position.z);o.userData.terr=1}};
  walk(grp);
}
/* la bruma se aclara cuando la cámara sube (planos aéreos y cumbres) */
function fogAltK(){if(!terOn()||!CAM)return 1;const a=CAM.position.y-gH(CAM.position.x,CAM.position.z);return clamp(1.15-a/70,.32,1)}
/* elevación temporal de lo que se mueve (actores, efectos, luces) */
function terPre(scene){
  TER.pre.length=0;if(!terOn()||scene!==SCENE)return;
  for(const o of scene.children){
    if(o===R3.lvGroup||o.isDirectionalLight||o.isHemisphereLight||o.isPoints||o.type==='Object3D'||o.userData.g||o.userData.sky)continue;
    if(o.geometry){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();if(o.geometry.boundingSphere.radius>30)continue}
    if(Math.abs(o.position.x)+Math.abs(o.position.z)<.01)continue;
    const y=o.position.y;o.position.y=y+gH(o.position.x,o.position.z);TER.pre.push(o,y)}
}
function terPost(){for(let i=0;i<TER.pre.length;i+=2)TER.pre[i].position.y=TER.pre[i+1];TER.pre.length=0}

/* ---------------- material del terreno: mezcla de hierba, tierra, arena, roca y nieve ----------------
   Pesos por vértice calculados con la pendiente, la altura, los caminos y los lagos.
   La roca se proyecta en tres ejes para que las laderas no se estiren. */
function terMat(){
  const T2=R3.tex,m=new THREE.MeshStandardMaterial({roughness:.93,normalMap:T2.grass_n||null,normalScale:new THREE.Vector2(.7,.7)});
  if(m.normalMap){m.normalMap=m.normalMap.clone();m.normalMap.repeat.set(WWD/3.2*4,WHD/3.2*4);m.normalMap.needsUpdate=true}
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{tG:{value:T2.grass},tR:{value:T2.rock||T2.ground},tD:{value:T2.dirt||T2.ground},tS:{value:T2.sand||T2.ground},uWet:WETU.uWet,uRainR:WETU.uRainR,uTime:WINDU.uTime});
    sh.vertexShader='attribute vec4 splat;attribute vec3 tint;varying vec4 vSp;varying vec3 vTi;varying vec3 vWp2;varying vec3 vWn2;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWp2=(modelMatrix*vec4(transformed,1.)).xyz;vWn2=normalize(mat3(modelMatrix)*objectNormal);vSp=splat;vTi=tint;');
    sh.fragmentShader='uniform sampler2D tG,tR,tD,tS;uniform float uWet,uRainR,uTime;varying vec4 vSp;varying vec3 vTi;varying vec3 vWp2;varying vec3 vWn2;\n'+GLSL_NOISE+'\n'+GLSL_WET+'\n'+sh.fragmentShader.replace('#include <map_fragment>',`
${APL?`
  vec2 u=vWp2.xz;float n=r3f(u*.9);
  vec3 g=texture2D(tG,u*.3).rgb*vTi;g*=.84+.32*n;
  vec3 d=texture2D(tD,u*.32).rgb,s=texture2D(tS,u*.24).rgb;
  vec3 an=abs(vWn2);vec2 ru=an.y>.62?u:(an.x>an.z?vWp2.zy:vWp2.xy);
  vec3 r=texture2D(tR,ru*.06).rgb;r=mix(r,vec3(dot(r,vec3(.33))),.35)*(.8+.4*n);
  r*=mix(vec3(.95,.92,.88),vTi*.9,.25);`:`
  vec2 u=vWp2.xz;
  vec3 g=mix(texture2D(tG,u*.3).rgb,texture2D(tG,u*.057+.31).rgb,.45)*vTi;
  float mv=r3f(u*.045);g*=.82+.36*mv;
  vec3 d=texture2D(tD,u*.32).rgb,s=texture2D(tS,u*.24).rgb;
  vec3 bw=pow(max(abs(vWn2)-.2,0.),vec3(6.))+1e-4;bw/=bw.x+bw.y+bw.z;
  vec3 r=texture2D(tR,vWp2.zy*.06).rgb*bw.x+texture2D(tR,u*.06).rgb*bw.y+texture2D(tR,vWp2.xy*.06).rgb*bw.z;r=mix(r,vec3(dot(r,vec3(.33))),.35)*(.8+.4*r3f(u*.3));
  r*=mix(vec3(.95,.92,.88),vTi*.9,.25);
  float n=r3f(u*.9);`}
  vec3 c=g;
  c=mix(c,d*.95,clamp(vSp.y+(n-.5)*.3,0.,1.));
  c=mix(c,s*vec3(.95,.9,.8),clamp(vSp.w+(n-.5)*.25,0.,1.));
  c=mix(c,r,smoothstep(.25,.75,vSp.x+(n-.5)*.35));
  c=mix(c,vec3(.9,.93,.98)*(.88+.12*r.r),smoothstep(.3,.7,vSp.z+(n-.5)*.3));
  /* mojado: la hierba se oscurece y brilla poco; tierra, arena y roca brillan más; los charcos solo en tierra o arena llanas */
  float wetK=0.,pud=0.,wetR=.6;
  if(uWet>.001){float bare=clamp(max(vSp.y,vSp.w)*1.5,0.,1.),rk=smoothstep(.25,.75,vSp.x);
    wetK=uWet*(1.-smoothstep(.3,.7,vSp.z));wetR=mix(.62,.3,max(bare,rk));
    pud=wetK*smoothstep(.9,.97,normalize(vWn2).y)*smoothstep(.35,.75,max(vSp.y,vSp.w))*wetPud(u,uWet);
    c*=1.-wetK*mix(mix(.3,.42,bare),.2,rk);c=mix(c,c*.5,pud);}
  diffuseColor.rgb=c;`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.55,vSp.z*.8);
if(wetK>0.){roughnessFactor=mix(roughnessFactor,wetR,wetK*.85);roughnessFactor=mix(roughnessFactor,.04,pud);}`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(pud>.01){vec2 g=vec2(0.);if(uRainR>.01)g=(wetRip(vWp2.xz*2.2,uTime)+wetRip(vWp2.xz*2.9+11.,uTime*1.13+.5))*uRainR;
  vec3 nV=normalize((viewMatrix*vec4(normalize(vec3(-g.x,1.,-g.y)),0.)).xyz);normal=normalize(mix(normal,nV,pud*.92));}`);
  };
  m.customProgramCacheKey=()=>'terrain2';m.userData.lv=1;return m;
}
function terSplat(geo){
  const pa=geo.attributes.position,n=pa.count,sp=new Float32Array(n*4),ti=new Float32Array(n*3),W=G.wd,c=new THREE.Color(),t2=new THREE.Color();
  const TINT=['#ffffff','#c9e0b4','#d8d6c8','#fff0b8','#e8c0a0'];
  for(let i=0;i<n;i++){const x=pa.getX(i),z=pa.getZ(i),h=pa.getY(i),e=.6,gx=(gH(x+e,z)-gH(x-e,z))/(2*e),gz=(gH(x,z+e)-gH(x,z-e))/(2*e),sl=Math.hypot(gx,gz);
    const xi=clamp(Math.floor(x),0,WWD-1),zi=clamp(Math.floor(z),0,WHD-1),ri=regionAt(x,z);
    let rock=clamp((sl-.45)/.6,0,1)+clamp((h-9)/6,0,1)*.6+(ri===4?.25:0)+(W.kind[zi][xi]===2?.35:0);
    let snow=clamp((h-21-fbm2(x*.08,z*.08)*5)/5,0,1)*(1-clamp((sl-1.4)/.6,0,1)*.6);
    let dirt=clamp(1-(W.dP[zi][xi]-.6)/1.4,0,1)*.95+clamp(1-(W.dV[zi][xi]-4)/4,0,1)*.5;
    let sand=0;for(const p of G.ponds||[]){const d=Math.hypot(x-p.x,z-p.z);sand=Math.max(sand,clamp(1-(d-p.r)/1.8,0,1))}
    sp[i*4]=clamp(rock,0,1);sp[i*4+1]=clamp(dirt,0,1);sp[i*4+2]=snow;sp[i*4+3]=sand;
    c.set(TINT[ri]);if(W.kind[zi][xi]===1)c.multiplyScalar(.8);t2.set('#ffffff');c.lerp(t2,.15);ti[i*3]=c.r;ti[i*3+1]=c.g;ti[i*3+2]=c.b}
  geo.setAttribute('splat',new THREE.BufferAttribute(sp,4));geo.setAttribute('tint',new THREE.BufferAttribute(ti,3));
}
/* ---------------- física sobre el terreno ---------------- */
function terGrad(x,z){const e=.5;return[(gH(x+e,z)-gH(x-e,z))/(2*e),(gH(x,z+e)-gH(x,z-e))/(2*e)]}
/* ¿puede subir este paso? (pendiente máxima ~58°) */
function terStepOk(x0,y0,x1,y1){if(!terOn())return true;const d=Math.hypot(x1-x0,y1-y0)/T;if(d<1e-4)return true;const dh=gH(x1/T,y1/T)-gH(x0/T,y0/T);return dh/d<1.6}
/* velocidad según la pendiente: cuesta arriba más lento, cuesta abajo algo más rápido */
function terSlopeK(p,mx,my){if(!terOn()||!(mx||my))return 1;const g=terGrad(p.x/T,p.y/T),gr=g[0]*mx+g[1]*my;return clamp(1-gr*.38,.5,1.22)}
/* resbalar en laderas muy empinadas y caer al pasar una cresta */
function terPhys(p,dt){
  if(!terOn()||p.dead)return;const g=terGrad(p.x/T,p.y/T),sl=Math.hypot(g[0],g[1]);
  if(sl>1.05&&!(p.jmp>0)&&!p.swim){const k=(sl-1.05)*70*dt;p.kx-=g[0]/sl*k*14;p.ky-=g[1]/sl*k*14;if(Math.random()<dt*14)part(p.x+rnd(-4,4),p.y+rnd(-3,3),'#b8a888',35)}
}
/* altura visual del jugador con gravedad: sube pegado al suelo y cae con arco al bajar de golpe */
function terBody(p,g0,dt){
  if(!terOn()||p.gy==null||Math.abs(p.gy-g0)>6){p.gy=g0;p.gv=0;return g0}
  if(g0>=p.gy){p.gy+=(g0-p.gy)*Math.min(1,dt*22);p.gv=0}
  else{p.gv=(p.gv||0)-26*dt;p.gy+=p.gv*dt;if(p.gy<=g0){if(p.gv<-5.5){for(let i=0;i<10;i++)part(p.x+rnd(-6,6),p.y+rnd(-4,4),'#cdbd9a',60);sfx('step');if(p===G.p)G.shk=Math.max(G.shk,2.5)}p.gy=g0;p.gv=0}}
  return p.gy;
}
/* =====================================================================
   PORTADA: intro cinematográfica y menú sobre el valle al atardecer
   ===================================================================== */
function titleK(){return UI.introDone?99:(UI.tk||0)}
function drawTitle(){
  ctx.setTransform(GCS,0,0,GCS,0,0);
  if(!GLOK){ctx.fillStyle='#0a0620';ctx.fillRect(0,0,960,540)}
  const k=titleK(),ez=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  if(k>=9.8&&!UI.introDone)UI.introDone=true;
  let g=ctx.createLinearGradient(0,0,560,0);g.addColorStop(0,'rgba(8,5,22,'+(.72*ez((k-8.3)/1))+')');g.addColorStop(1,'rgba(8,5,22,0)');ctx.fillStyle=g;ctx.fillRect(0,0,560,540);
  g=ctx.createLinearGradient(0,380,0,540);g.addColorStop(0,'rgba(5,3,20,0)');g.addColorStop(1,'rgba(5,3,20,.75)');ctx.fillStyle=g;ctx.fillRect(0,380,960,160);
  const bars=70*(1-ez((k-7.8)/1.3));if(bars>1){ctx.fillStyle='#000';ctx.fillRect(0,0,960,bars);ctx.fillRect(0,540-bars,960,bars)}
  const T1='LA SENDA',T2='DEL INGENIERO',t0=7.2;
  ctx.save();ctx.textBaseline='middle';ctx.textAlign='left';
  const drawWord=(w,x,y,sz,col,start,step,ff)=>{ctx.font='bold '+sz+'px '+ff;let cx=x;for(let i=0;i<w.length;i++){const ch=w[i],cw=ctx.measureText(ch).width,a=ez((k-start-i*step)/.35);if(a>0){ctx.globalAlpha=a;const yy=y+(1-a)*-18;ctx.shadowColor='rgba(255,190,80,'+(.6*a)+')';ctx.shadowBlur=22*(2-a);ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillText(ch,cx+2,yy+3);ctx.fillStyle=col;ctx.fillText(ch,cx,yy)}cx+=cw}return cx};
  const e1=drawWord(T1,60,96,70,'#ffd84a',t0,.07,FSER);
  drawWord(T2,64,154,34,'#dfe8ff',t0+.6,.045,FSER);
  ctx.restore();ctx.globalAlpha=1;
  if(k>t0+1.3&&k<t0+2.6){const sx=40+(k-t0-1.3)/1.3*560;ctx.save();ctx.font='bold 70px '+FSER;ctx.globalCompositeOperation='lighter';const sg=ctx.createLinearGradient(sx-60,0,sx+60,0);sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(255,250,220,.75)');sg.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=sg;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(T1,60,96);ctx.restore()}
  const la=ez((k-t0-1)/.8);if(la>0){ctx.globalAlpha=la;const lw=(e1-60)*la;ctx.strokeStyle='rgba(255,216,74,.8)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(62,182);ctx.lineTo(62+lw,182);ctx.stroke();ctx.fillStyle='#ffd84a';ctx.beginPath();ctx.moveTo(62+lw,176);ctx.lineTo(68+lw,182);ctx.lineTo(62+lw,188);ctx.lineTo(56+lw,182);ctx.fill();ctx.globalAlpha=1}
  const sub='Una aventura hecha con tus metas, tus hábitos y tus fortalezas',n=Math.floor(clamp((k-t0-1.4)*38,0,sub.length));if(n>0)txt(sub.slice(0,n),62,206,14,'#e8ecff','left');
  const fa=ez((k-9)/.8);if(fa>0){ctx.globalAlpha=fa;
    txt('WASD: mover  J: espada  K: escudo (K+J: golpe)  Shift: rodar  Z: fijar  F: salto  I: pesado  1-4: armas  G: Maestro',480,494,12,'#cfd8ff','center');
    txt('Q/E/R: superpoderes  C/V o ratón: cámara  P: pausa  TAB: mapa  O: modo foto  ENTER: hablar  M: sonido',480,512,12,'#cfd8ff','center');
    txt('Mejor puntuación: '+best,944,530,11,'#ffd84a','right');ctx.globalAlpha=1}
  if(!UI.introDone&&k<9.8&&((tt*2)|0)%2)txt('Pulsa cualquier tecla para saltar la intro',944,522,11,'rgba(255,255,255,.65)','right',false);
  const fb=1-ez(k/1.4);if(fb>0){ctx.fillStyle='rgba(0,0,0,'+fb+')';ctx.fillRect(0,0,960,540)}
}
function drawTitleMenu(){
  const k=titleK(),ez=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  if(!UI.introDone){uiBtn('',0,0,960,540,()=>{UI.introDone=true;sfx('select')},{hidden:true});return}
  const s=SV.slot,sl=(1-ez((k-8.9)/.9))*-340,x=64+sl,w=270;
  const pg=ctx.createLinearGradient(0,226,0,470);pg.addColorStop(0,'rgba(20,16,48,.55)');pg.addColorStop(1,'rgba(8,6,24,.7)');rr(x-14,224,w+28,262,16);ctx.fillStyle=pg;ctx.fill();ctx.strokeStyle='rgba(255,216,74,.35)';ctx.lineWidth=1;ctx.stroke();
  uiBtn('NUEVA PARTIDA',x,232,w,32,()=>uiOpen('name'));
  uiBtn('',x,268,w,32,()=>uiGo(loadAndStart,'CARGANDO PARTIDA'),{off:!s,draw:(bx,by,bw,bh)=>{
    txt('CARGAR PARTIDA',bx+bw/2,by+(s?10:16),16,s?'#dfe6ff':'#888','center');
    if(s)txt((s.world?'Capítulos '+(s.prog||0)+'/20':'Nivel '+(s.lvl+1))+' · '+s.score+' pts · '+s.name,bx+bw/2,by+24,9,'#9fb4ff','center');
  }});
  uiBtn('TIENDA Y CASILLERO',x,304,w,32,()=>uiOpen('shop'));
  uiBtn('LOGROS  '+achN()+' / '+ACH.length,x,340,w,32,()=>uiOpen('ach'));
  uiBtn('MANDO Y COOPERATIVO',x,376,w,32,()=>uiOpen('mando'));
  uiBtn('CONFIGURACIÓN',x,412,w,32,()=>uiOpen('settings'));
  uiBtn('MODO ONLINE'+(OL.sala?'  · '+(OL.sala===OL_PUB?'PLAZA':OL.sala.toUpperCase()):''),x,448,w,32,olOpen);
  txt('ORO  '+SV.gold,944,26,18,'#ffe27a','right');
}
/* =====================================================================
   CONTROLES TÁCTILES (opcionales)
   - Solo aparecen si el jugador los acepta y no hay teclado ni mando en uso:
     al tocar la pantalla jugando sin mando ni teclado, el juego pregunta una vez.
   - Si se conecta un mando o se pulsa una tecla, se ocultan solos; vuelven al tocar.
   - Joystick flotante a la izquierda, botones de acción a la derecha y arrastre
     en el lado derecho para girar la cámara. Se cambian en Configuración.
   - En las cinemáticas: tocar avanza, el círculo responde a las pulsaciones a tiempo
     y SALTAR se mantiene pulsado.
   ===================================================================== */
const TCH={cap:('ontouchstart' in window)||(navigator.maxTouchPoints||0)>0,last:-1e9,ptr:new Map(),ax:0,ay:0,m:0,held:{},stick:null,skipHeld:false,skipTap:false,asked:false,askT:0,hintT:7};
const TB=[
 {c:'KeyJ',x:868,y:446,r:46,l:'ATACAR'},
 {c:'KeyK',x:772,y:494,r:30,l:'ESCUDO'},
 {c:'KeyF',x:780,y:400,r:29,l:'SALTO'},
 {c:'ShiftLeft',x:928,y:372,r:26,l:'RODAR'},
 {c:'KeyI',x:690,y:452,r:26,l:'PESADO'},
 {c:'KeyZ',x:680,y:512,r:21,l:'FIJAR'},
 {c:'KeyQ',x:612,y:404,r:20,l:'INTEL.',pw:1},
 {c:'KeyE',x:650,y:370,r:20,l:'CREAT.',pw:1},
 {c:'KeyR',x:696,y:348,r:20,l:'INNOV.',pw:1},
 {c:'KeyB',x:916,y:296,r:26,l:'EQUIPO',show:()=>typeof tcCanPress==='function'&&tcCanPress(),col:'#7dffb0'},
 {c:'KeyG',x:764,y:318,r:27,l:'MAESTRO',show:()=>G.p&&(G.p.fury||0)>=100,col:'#ffb347'},
 {c:'KeyH',x:600,y:462,r:21,l:'RECARGA',show:()=>typeof canRech==='function'&&canRech(),col:'#7dffa0'},
 {c:'Enter',x:840,y:344,r:28,l:'',show:()=>!!G.near||!!CO.rvR,ctx:1,col:'#7dffb0'},
 {c:'wpn',x:600,y:514,r:20,l:'ARMA',fn:()=>{if(G.p&&typeof WPK!=='undefined')G.p.bufW=WPK[(WPK.indexOf(wpnKey())+1)%WPK.length]}},
 {c:'KeyP',x:32,y:100,r:16,l:'II',top:1},
 {c:'Tab',x:74,y:100,r:16,l:'MAPA',top:1},
 {c:'KeyU',x:116,y:100,r:16,l:'INV.',top:1}
];
function tchMode(){const v=SV&&SV.opt&&SV.opt.touch;return v==='on'||v==='off'?v:'ask'}
function tchKbUsed(){return !!(KLAST&&KLAST.t>TCH.last)}
function tchVisible(){return TCH.cap&&tchMode()==='on'&&!padOn()&&!tchKbUsed()}
function tchShown(b){return !b.show||b.show()}
function tchBtnAt(P){for(const b of TB){if(!tchShown(b))continue;if(Math.hypot(P.x-b.x,P.y-b.y)<=b.r+8)return b}return null}
function tchPress(b){
  if(b.fn){b.fn();sfx('select');return}
  keys[b.c]=true;press[b.c]=true;TCH.held[b.c]=(TCH.held[b.c]||0)+1;
}
function tchRelease(b){if(!b||b.fn)return;const n=(TCH.held[b.c]||1)-1;if(n<=0){delete TCH.held[b.c];keys[b.c]=false}else TCH.held[b.c]=n}
function tchReleaseAll(){for(const c in TCH.held)keys[c]=false;TCH.held={};TCH.ptr.clear();TCH.stick=null;TCH.ax=TCH.ay=TCH.m=0;TCH.skipHeld=false;IC.th={}}
function tchCapture(){return (state==='play'&&tchVisible())||state==='cine'}
function tchDown(id,P){
  if(state==='cine'){
    UI.mx=P.x;UI.my=P.y;const i=uiHit();if(i>=0){const b=UI.btns[i];UI.sel=i;if(b.fn)b.fn();return}
    const s=IC.skipBtn;if(s&&P.x>=s.x-8&&P.x<=s.x+s.w+8&&P.y>=s.y-8&&P.y<=s.y+s.h+8){TCH.ptr.set(id,{k:'skip'});TCH.skipHeld=true;TCH.skipTap=true;return}
    if(IC.btn){const a=IC.btn.act;TCH.ptr.set(id,{k:'qte',act:a});IC.tp[a]=true;IC.th[a]=true;return}
    keys.Enter=false;press.Enter=true;return;
  }
  if(state!=='play')return;
  if(!tchVisible()){
    if(tchMode()==='ask'&&TCH.cap&&!padOn()&&!TCH.asked&&!(KLAST&&KLAST.t>performance.now()-8000)&&G&&G.p&&!G.p.dead){
      TCH.asked=true;TCH.askT=performance.now();for(const k in keys)keys[k]=false;state='pause';UI.panel='touchask';UI.sel=0;G.autoP=false;PAUSEWHY='';sfx('select')}
    return;
  }
  const b=tchBtnAt(P);if(b){TCH.ptr.set(id,{k:'btn',b});tchPress(b);return}
  if(P.x<440&&P.y>170){TCH.ptr.set(id,{k:'stick'});TCH.stick={id,x0:clamp(P.x,70,370),y0:clamp(P.y,230,470),x:P.x,y:P.y};tchMove(id,P);return}
  TCH.ptr.set(id,{k:'cam',x:P.x,y:P.y});
}
function tchMove(id,P){
  const r=TCH.ptr.get(id);if(!r)return;
  if(r.k==='stick'&&TCH.stick){const S=TCH.stick,R=58;let dx=P.x-S.x0,dy=P.y-S.y0;const l=Math.hypot(dx,dy);
    if(l>R*1.6){S.x0+=dx*(1-R*1.6/l);S.y0+=dy*(1-R*1.6/l);dx=P.x-S.x0;dy=P.y-S.y0}
    S.x=P.x;S.y=P.y;const m=Math.min(1,Math.hypot(dx,dy)/R);const a=Math.atan2(dy,dx);TCH.m=m;TCH.ax=Math.cos(a)*m;TCH.ay=Math.sin(a)*m}
  else if(r.k==='cam'&&state==='play'){CY+=(P.x-r.x)*.0085*(SV.opt.cam||1);r.x=P.x;r.y=P.y;TCH.hintT=0}
}
function tchUp(id){
  const r=TCH.ptr.get(id);if(!r)return;TCH.ptr.delete(id);
  if(r.k==='btn')tchRelease(r.b);
  else if(r.k==='stick'){TCH.stick=null;TCH.ax=TCH.ay=TCH.m=0}
  else if(r.k==='skip')TCH.skipHeld=false;
  else if(r.k==='qte')IC.th[r.act]=false;
}
function tchTick(dt){
  if(TCH.hintT>0&&state==='play'&&tchVisible())TCH.hintT-=dt;
  if(state==='play'&&!tchVisible()&&(TCH.ptr.size||Object.keys(TCH.held).length))tchReleaseAll();
  if(state!=='play'&&state!=='cine'&&(TCH.stick||Object.keys(TCH.held).length))tchReleaseAll();
}
(function(){
  const st=document.getElementById('stage');if(!st)return;
  const pos=e=>{const r=st.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*960,y:(e.clientY-r.top)/r.height*540}};
  const tp=e=>{TCH.last=performance.now();if(tchCapture()&&e.cancelable)e.preventDefault()};
  st.addEventListener('touchstart',tp,{passive:false});st.addEventListener('touchmove',e=>{if(tchCapture()&&e.cancelable)e.preventDefault()},{passive:false});
  st.addEventListener('touchend',e=>{if(tchCapture()&&e.cancelable)e.preventDefault()},{passive:false});
  st.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;TCH.last=performance.now();try{initAudio()}catch(x){}tchDown(e.pointerId,pos(e))});
  st.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')return;tchMove(e.pointerId,pos(e))});
  const up=e=>{if(e.pointerType!=='touch')return;tchUp(e.pointerId)};
  st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
})();

/* ---------------- dibujo ---------------- */
function tchDraw(){
  if(state!=='play'||!tchVisible())return;
  ctx.setTransform(GCS,0,0,GCS,0,0);ctx.save();
  const S=TCH.stick,bx=S?S.x0:150,by=S?S.y0:420;
  ctx.globalAlpha=S?.55:.28;ctx.fillStyle='rgba(10,14,36,.55)';ctx.beginPath();ctx.arc(bx,by,58,0,PI*2);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=2;ctx.stroke();
  ctx.globalAlpha=S?.85:.4;ctx.fillStyle='rgba(220,232,255,.85)';ctx.beginPath();ctx.arc(bx+TCH.ax*58,by+TCH.ay*58,24,0,PI*2);ctx.fill();
  ctx.globalAlpha=1;
  for(const b of TB){if(!tchShown(b))continue;const held=b.fn?false:!!TCH.held[b.c];
    ctx.globalAlpha=held?.85:(b.ctx||b.c==='KeyG'?.75:.45);ctx.fillStyle=held?'rgba(255,226,122,.55)':'rgba(10,14,36,.6)';ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,PI*2);ctx.fill();
    ctx.strokeStyle=b.col||(b.pw?'rgba(160,200,255,.8)':'rgba(255,255,255,.75)');ctx.lineWidth=b.r>40?2.5:1.6;ctx.stroke();
    let l=b.l;if(b.ctx&&G.near){const k=G.near.k;l=k==='lmk'?'ENTRAR':k==='npc'?'HABLAR':k==='chest'?'ABRIR':'USAR'}
    if(b.c==='wpn')l=(typeof wpnKey==='function'?wpnKey().toUpperCase().slice(0,6):'ARMA');
    ctx.globalAlpha=held?1:.9;txt(l,b.x,b.y+1,b.r>40?13:b.r>25?10:8,'#ffffff','center',false)}
  ctx.globalAlpha=1;
  if(TCH.hintT>0){ctx.globalAlpha=clamp(TCH.hintT,0,1)*.8;txt('Izquierda: moverte · derecha: arrastra para girar la cámara',480,214,12,'#dfe6ff','center',false);ctx.globalAlpha=1}
  ctx.restore();
}
function drawTouchAsk(){
  dim();panel(220,130,520,280);
  txt('¿USAR CONTROLES TÁCTILES?',480,168,22,'#ffd84a','center',true,FSER);
  ['No hay teclado ni mando en uso. Puedes jugar tocando la pantalla:','joystick a la izquierda, botones a la derecha y arrastre para la cámara.','Se ocultan solos si conectas un mando o usas el teclado.'].forEach((s,i)=>txt(s,480,206+i*20,12,'#cfd8ff','center',false));
  const ok=fn=>()=>{if(performance.now()-TCH.askT<450)return;fn();saveSV();UI.panel=null;state='play'};
  uiBtn('SÍ, USAR CONTROLES TÁCTILES',270,282,420,42,ok(()=>{SV.opt.touch='on';TCH.last=performance.now();TCH.hintT=7}));
  uiBtn('NO, JUEGO CON TECLADO O MANDO',270,334,420,42,ok(()=>{SV.opt.touch='off'}));
  txt('Puedes cambiarlo cuando quieras en Configuración',480,394,11,'#8890a8','center',false);
}
function tchName(){return {on:'ACTIVADOS',off:'DESACTIVADOS',ask:'PREGUNTAR'}[tchMode()]}
function tchCycle(d){const L=['ask','on','off'],i=L.indexOf(tchMode());SV.opt.touch=L[(i+(d||1)+3)%3];if(SV.opt.touch==='on')TCH.last=performance.now();saveSV()}
/* =====================================================================
   TRANSICIONES FLUIDAS Y TEXTO EN CACHÉ
   - Las esperas largas (empezar partida, cargar, siguiente capítulo) quedan
     tapadas por una cortina con animación CSS. Esa animación la mueve el
     compositor del navegador, así que sigue girando aunque el juego esté
     construyendo el mundo o compilando efectos; al terminar se funde.
   - Tras montar un nivel en mitad del juego: corte a negro y fundido.
   - Texto del interfaz: lo que se repite se dibuja una vez en una imagen y
     luego se copia (dibujar letras es de lo más caro del lienzo 2D en iOS).
   ===================================================================== */
const TR={on:false,el:null,force:false};
const trAuto=()=>!!(navigator.webdriver&&!TR.force);   /* en pruebas automáticas todo va directo */
function trEl(){if(TR.el)return TR.el;const st=document.getElementById('stage');if(!st)return null;
  const d=document.createElement('div');d.id='trf';d.innerHTML='<div class="tg"><i></i><i></i><b></b></div><div class="tt"></div>';st.appendChild(d);TR.el=d;return d}
function trOut(frames){let n=0;const w=()=>{if(++n<frames){requestAnimationFrame(w);return}const d=trEl();if(d)d.classList.remove('fast','on');TR.on=false};requestAnimationFrame(w)}
/* tapa la pantalla, espera a que la cortina esté pintada y entonces hace el trabajo pesado */
function uiGo(fn,msg){
  if(TR.on)return;if(trAuto()){fn();return}
  const d=trEl();if(!d){fn();return}
  TR.on=true;d.querySelector('.tt').textContent=msg||'PREPARANDO…';d.classList.remove('fast');d.classList.add('on');
  setTimeout(()=>requestAnimationFrame(()=>{try{fn()}catch(e){console.error(e)}trOut(4)}),250);
}
/* corte a negro y fundido de entrada (después de montar un nivel desde el propio juego) */
function trFlash(){if(trAuto()||TR.on)return;const d=trEl();if(!d)return;d.querySelector('.tt').textContent='';d.classList.add('fast','on');void d.offsetWidth;TR.on=true;trOut(4)}
/* pantalla de carga: se funde cuando el título ya está dibujando */
function loadReveal(){const el=document.getElementById('load');if(!el)return;let n=0;const w=()=>{if(++n<4){requestAnimationFrame(w);return}el.classList.add('out');setTimeout(()=>{el.style.display='none'},600)};requestAnimationFrame(w)}
function loadPhase(t){const el=document.getElementById('lt');if(el&&el.textContent!==t)el.textContent=t}
/* ---------- texto en caché ---------- */
const TXC=new Map(),TXS=new Map();
function txCached(s,font,c,sh,sz){
  const key=font+'|'+c+'|'+(sh?1:0)+'|'+s;let e=TXC.get(key);if(e)return e;
  /* sólo se guarda lo que se ha pedido al menos dos veces (contadores que cambian cada fotograma no) */
  const n=(TXS.get(key)||0)+1;if(n<2){TXS.set(key,n);if(TXS.size>900)TXS.clear();return null}TXS.delete(key);
  const K=GCS,pad=Math.ceil(sz*.25)+2,cv=document.createElement('canvas'),x=cv.getContext('2d');x.font=font;
  const w=Math.ceil(x.measureText(s).width),h=Math.ceil(sz*1.6)+4;cv.width=Math.max(1,Math.ceil((w+pad*2+2)*K));cv.height=Math.max(1,Math.ceil((h+2)*K));
  x.scale(K,K);x.font=font;x.textBaseline='middle';x.textAlign='left';
  if(sh){x.fillStyle='rgba(0,0,0,.6)';x.fillText(s,pad+1.5,h/2+2)}x.fillStyle=c;x.fillText(s,pad,h/2);
  e={c:cv,w,h,pad,dw:cv.width/K,dh:cv.height/K,K};TXC.set(key,e);
  if(TXC.size>220){const k0=TXC.keys().next().value;TXC.delete(k0)}
  return e;
}
function txtFast(s,x,y,sz,c,al,sh,ff){
  const font='bold '+sz+'px '+(ff||FNT);
  ctx.font=font;ctx.textAlign=al||'left';ctx.textBaseline='middle';
  if(typeof c==='string'&&sz<=40){const str=''+s;if(str.length&&str.length<=48){const e=txCached(str,font,c,sh!==false,sz);
    if(e&&e.K===GCS){const a=al||'left',dx=a==='center'?-e.w/2:a==='right'?-e.w:0;ctx.drawImage(e.c,x+dx-e.pad,y-e.h/2,e.dw,e.dh);ctx.fillStyle=c;return}}}
  if(sh!==false){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillText(s,x+1.5,y+2)}
  ctx.fillStyle=c;ctx.fillText(s,x,y);
}
/* =====================================================================
   VOCES DE LAS ESCENAS (motor de voz del dispositivo)
   - Usa las voces de alta calidad del sistema (en iPad: «Mejorada» o
     «Premium»), con un timbre, ritmo y pausas distintos por personaje.
   - Divide cada frase en pausas naturales para que no suene de corrido.
   ===================================================================== */
const VOX={ok:typeof speechSynthesis!=='undefined',voices:[],ready:false,unlocked:false,cur:null,q:[]};
function voxLoad(){
  if(!VOX.ok)return;const all=speechSynthesis.getVoices()||[];const es=all.filter(v=>/^es/i.test(v.lang));
  const score=v=>{const n=(v.name+' '+v.voiceURI).toLowerCase();let s=0;
    if(/premium/.test(n))s+=60;if(/enhanced|mejorada|natural|neural/.test(n))s+=40;if(/siri/.test(n))s+=30;if(/compact|eloquence|espeak|robot/.test(n))s-=50;
    if(/es[-_](mx|us|419|ec|co)/i.test(v.lang))s+=12;if(v.localService)s+=4;return s};
  VOX.voices=es.sort((a,b)=>score(b)-score(a));VOX.ready=VOX.voices.length>0;
}
if(VOX.ok){voxLoad();speechSynthesis.onvoiceschanged=voxLoad}
/* iOS solo permite hablar después de un toque o tecla: se desbloquea con la primera interacción */
function voxUnlock(){if(!VOX.ok||VOX.unlocked)return;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u);VOX.unlocked=true}catch(e){}}
addEventListener('keydown',voxUnlock,{once:false});addEventListener('pointerdown',voxUnlock,{once:false});
const isFem=n=>/(a|rosa|carmen|inés|ines|vega|marta|ada|madre|mamá|abuela)$/i.test((n||'').trim().split(/[ ,]/)[0]);
/* perfil de cada personaje: voz, tono y ritmo */
function voxProfile(who,b){
  const V=VOX.voices,pick=i=>V.length?V[Math.min(V.length-1,i)]:null;
  const fem=V.filter(v=>/(paulina|m[oó]nica|marisol|soledad|ang[eé]lica|isabela|francisca|female|mujer|helena|elvira)/i.test(v.name)),
        mal=V.filter(v=>/(jorge|juan|diego|carlos|enrique|pablo|male|hombre|reed|eddy|rocko|grandpa)/i.test(v.name));
  const hero=(SV.vozHeroe==='f'?fem[0]:SV.vozHeroe==='m'?mal[0]:null)||pick(0);
  if(who==='N')return{v:hero,p:1,r:.98};
  if(who==='F')return{v:hero,p:.86,r:.9};
  if(b&&b.v)return{v:mal[0]||pick(1)||pick(0),p:.55,r:.84};
  if(who==='CHISPA')return{v:fem[0]||pick(1)||pick(0),p:1.45,r:1.08};
  const f=isFem(who);return{v:(f?fem[1]||fem[0]:mal[1]||mal[0])||pick(2)||pick(0),p:f?1.06:.92,r:1};
}
function voxStop(){if(!VOX.ok)return;VOX.q=[];try{speechSynthesis.cancel()}catch(e){}VOX.cur=null}
function voxOn(){return VOX.ok&&SV.opt.voz!==false&&A.on}
function voxSay(text,who,b){
  voxStop();if(!voxOn()||!text)return;
  const P=voxProfile(who,b),parts=(text.replace(/\s+/g,' ').match(/[^.!?…,;:]+[.!?…,;:]*/g)||[text]).map(s=>s.trim()).filter(s=>s);
  VOX.cur={who,t:0};
  for(const s of parts){const u=new SpeechSynthesisUtterance(s);if(P.v){u.voice=P.v;u.lang=P.v.lang}else u.lang='es-MX';
    const q=/[?¿]/.test(s),ex=/[!¡]/.test(s);u.pitch=clamp(P.p*(q?1.05:1)*(ex?1.04:1)*(.98+Math.random()*.04),0,2);u.rate=clamp(P.r*(ex?1.04:1)*(.97+Math.random()*.06),.5,1.6);
    u.volume=clamp((SV.opt.sfx==null?.9:SV.opt.sfx)*1.05,0,1);try{speechSynthesis.speak(u)}catch(e){}}
}
function voxSpeaking(){return VOX.ok&&speechSynthesis.speaking}
/* =====================================================================
   MUNDO ABIERTO · EL VALLE DE LA SENDA
   Los capítulos aparecen en el mapa uno a uno (1 → 20). Misiones secundarias,
   aldea inicial, enemigos errantes, mapa (TAB) y minimapa.
   ===================================================================== */
const WWD=Math.round(151*WSC),WHD=Math.round(113*WSC),VILLAGE={x:Math.round(16*WSC),y:Math.round(97*WSC)};
const LW={n:'El Valle de la Senda',sub:'Mundo abierto · El Valle de la Senda',world:true,th:'world',tok:'',tn:0,w:WWD,h:WHD,obs:0,grass:0,par:99999,trk:'l1',meta:99999,tv:0,diff:0,
  pal:{f1:'#4a8a3a',f2:'#448236',wall:'#7b7d8e',wl:'#a0a2b4',wd:'#55576a',rock:'#8a8678',deco:'#ffe27a'},start:{},waves:[]};
let LMK=null;
function worldLayout(){
  if(LMK)return LMK;
  /* cada capítulo aparece en una zona distinta del valle (nunca junto al anterior) */
  const P=[[36.3,86.0],[73.4,31.6],[22.0,36.7],[68.0,54.8],[91.7,13.5],[120.3,80.9],[55.6,101.2],[45.0,58.1],[36.9,12.6],[24.0,63.0],[91.0,85.3],[135.4,99.8],[135.8,54.0],[62.5,80.5],[92.6,56.8],[136.5,17.0],[109.1,42.4],[44.6,36.6],[12.6,13.9],[59.7,14.9]];
  const out=P.map((q,i)=>({x:q[0]*WSC,y:q[1]*WSC,i}));
  LMK=out;return out;
}
const unl=()=>Math.min(G.prog||0,LV.length-1);
/* ---------------- misiones secundarias ---------------- */
const SQ=[
 {id:'apuntes',u:1,g:{n:'Bibliotecaria Rosa',skin:{tun:'#7a3a5a',acc:'#f0d080',pants:'#3a2a3a'},at:'v',ox:-3,oy:-2},t:'collect',k:5,item:'book',area:0,
  n:'Los apuntes perdidos',d:'Recupera 5 páginas de apuntes que el viento dispersó cerca del primer portal.',
  say:['El viento se llevó mis apuntes de la biblioteca... ¡cinco páginas!','Deben estar cerca del primer portal, el del Patio de las Sombras. ¿Me ayudas?'],thanks:'¡Mis apuntes! Toma, te lo has ganado.',rw:{gold:250}},
 {id:'habitos',u:1,g:{n:'Guardabosques Leo',skin:{tun:'#3a6a3a',acc:'#e0d080',pants:'#2a3a2a'},at:'v',ox:5,oy:-3},t:'hunt',k:6,et:'ev',
  n:'Hábitos sueltos',d:'Vence 6 Evasiones que rondan el valle.',say:['Las Evasiones andan sueltas por el valle y distraen a todo el mundo.','Vence a seis y el bosque volverá a estar en paz.'],thanks:'¡El bosque respira otra vez! Gracias.',rw:{gold:300,heart:1}},
 {id:'carta',u:2,g:{n:'Vecina Carmen',skin:{tun:'#a85a3a',acc:'#ffe0a0',pants:'#3a2a20'},at:'v',ox:-4,oy:4},t:'deliver',to:{n:'Mateo, su hijo',skin:{tun:'#4a7aa8',acc:'#ffd84a',pants:'#2a3040'},at:1,ox:4,oy:3},
  n:'Carta para casa',d:'Lleva la carta de Carmen a su hijo Mateo, junto al Campus Antiguo.',say:['Mi hijo Mateo estudia cerca del Campus Antiguo y no contesta el teléfono.','¿Le llevas esta carta? Dile que lo extrañamos mucho.'],thanks:'¡Una carta de mi mamá! Dile que la llamo esta noche.',rw:{gold:200,cap:500}},
 {id:'cofre1',u:3,g:{n:'Minera Inés',skin:{tun:'#6a5a4a',acc:'#ffcf40',pants:'#3a3028'},at:2,ox:-5,oy:3},t:'chest',chest:{at:3,ox:7,oy:-6},
  n:'El cofre del primer sueldo',d:'Busca el cofre escondido al noreste de la Biblioteca de la Tesis.',say:['Cuentan que alguien enterró su primer sueldo cerca de la Biblioteca de la Tesis.','Busca entre los árboles, al noreste. Un cofre así no se encuentra dos veces.'],thanks:'',rw:{gold:600}},
 {id:'bugs',u:4,g:{n:'Ada, mentora',skin:{tun:'#1a3a3a',acc:'#2cf2a3',pants:'#102020'},at:2,ox:5,oy:-3},t:'hunt',k:5,et:'ta',
  n:'Bugs en el bosque',d:'Vence 5 Tareas Inútiles en el valle.',say:['Las Tareas Inútiles se escaparon del servidor y llenan el valle de ruido.','Elimina cinco y te daré algo que guardé para alguien especial.'],thanks:'Te lo ganaste: la armadura de Hacker Ético.',rw:{gold:300,skin:'hacker'}},
 {id:'semillas',u:7,g:{n:'Abuelo Tomás',skin:{tun:'#8a6a4a',acc:'#ffd84a',pants:'#3a2a1a'},at:6,ox:-5,oy:-3},t:'collect',k:6,item:'coin',area:7,
  n:'Monedas de constancia',d:'Reúne 6 monedas antiguas cerca de la Plaza de los Entregables.',say:['De joven escondí monedas por todo el valle. Una cada mes, sin fallar.','Junta seis, cerca de la plaza. Te enseñarán lo que vale la constancia.'],thanks:'¿Ves? Poco a poco se vuelve mucho. Son tuyas.',rw:{gold:400,cap:3000}},
 {id:'estres',u:9,g:{n:'Doctora Vega',skin:{tun:'#e8e8f0',acc:'#ff5a7a',pants:'#3a4050'},at:8,ox:5,oy:3},t:'hunt',k:4,et:'es',
  n:'Respira hondo',d:'Vence 4 Estrés que rondan el valle.',say:['Mucha gente llega a mi consulta agotada por el ESTRÉS.','Vence a cuatro y el valle estará más tranquilo.'],thanks:'Gracias. Y recuerda: tú también necesitas descansar.',rw:{gold:350,heart:1}},
 {id:'equipo',u:12,g:{n:'Tu equipo',skin:{tun:'#3a5a8a',acc:'#ff9a6a',pants:'#2a2a3a'},at:11,ox:-5,oy:3},t:'deliver',to:{n:'Nuevo cliente',skin:{tun:'#5a2a4a',acc:'#ffb060',pants:'#2a1a2a'},at:14,ox:5,oy:-3},
  n:'Entrega a tiempo',d:'Lleva el informe del equipo al nuevo cliente, junto a la Torre de Control.',say:['¡Terminamos el informe! Pero el cliente espera lejos, junto a la Torre de Control.','¿Se lo llevas? Confiamos en ti.'],thanks:'Puntual y completo. Así da gusto trabajar.',rw:{gold:600,cap:5000}},
 {id:'duda',u:15,g:{n:'Poeta del valle',skin:{tun:'#6a4a8a',acc:'#c8b8f0',pants:'#2a1a3a'},at:15,ox:-5,oy:-3},t:'hunt',k:4,et:'dd',
  n:'Silenciar la duda',d:'Vence 4 Dudas que susurran en el valle.',say:['Las Dudas susurran tan fuerte que ya no puedo escribir.','Si vences a cuatro, te daré la armadura Aurora.'],thanks:'Silencio... por fin. La Aurora es tuya.',rw:{gold:500,skin:'aurora'}},
 {id:'legado',u:18,g:{n:'TU YO DEL FUTURO',skin:FUTSK,at:18,ox:5,oy:3},t:'chest',chest:{at:19,ox:-7,oy:6},
  n:'El cofre del legado',d:'Encuentra el cofre escondido cerca del último portal.',say:['Dejé algo para ti cerca del último portal, antes de enfrentar al Fantasma.','Es lo que yo habría querido encontrar cuando empecé.'],thanks:'',rw:{gold:1200,skin:'leyenda'}}
];
const qS=id=>(G.qs||(G.qs={}))[id];
const qDone=()=>SQ.filter(q=>qS(q.id)&&qS(q.id).st==='done').length;
/* ---------------- generación del valle ---------------- */
/* ---------------- generación del valle (2.11: ~1,2 km² de mapa, ~0,66 km² jugables) ----------------
   Se guarda en caché por progreso: volver de un capítulo no regenera nada. */
const WG={key:null,W:null};
class FreeSet{
  constructor(w,h,grid,reach){this.w=w;this.h=h;this.grid=grid;this.reach=reach;let n=0;for(let y=1;y<h-1;y++){const g=grid[y],r=reach[y];for(let x=1;x<w-1;x++)if(r[x]&&!g[x])n++}this.length=n}
  has(x,y){return x>0&&y>0&&x<this.w-1&&y<this.h-1&&!!this.reach[y][x]&&!this.grid[y][x]}
  *[Symbol.iterator](){for(let y=1;y<this.h-1;y++){const g=this.grid[y],r=this.reach[y];for(let x=1;x<this.w-1;x++)if(r[x]&&!g[x])yield[x,y]}}
  filter(){return this}
  rand(R){R=R||Math.random;for(let t=0;t<400;t++){const x=1+((R()*(this.w-2))|0),y=1+((R()*(this.h-2))|0);if(this.has(x,y))return[x,y]}return[VILLAGE.x,VILLAGE.y+3]}
}
function worldFlood(grid,w,h,sx,sy){
  const r=[];for(let y=0;y<h;y++)r.push(new Uint8Array(w));const st=new Int32Array(w*h);let n=0;st[n++]=sy*w+sx;r[sy][sx]=1;
  while(n){const c=st[--n],x=c%w,y=(c/w)|0;
    if(x>0&&!r[y][x-1]&&!grid[y][x-1]){r[y][x-1]=1;st[n++]=c-1}if(x<w-1&&!r[y][x+1]&&!grid[y][x+1]){r[y][x+1]=1;st[n++]=c+1}
    if(y>0&&!r[y-1][x]&&!grid[y-1][x]){r[y-1][x]=1;st[n++]=c-w}if(y<h-1&&!r[y+1][x]&&!grid[y+1][x]){r[y+1][x]=1;st[n++]=c+w}}
  return r;
}
function worldGen(){
  const key=unl()+'|'+WWD+'x'+WHD;if(WG.key===key&&WG.W)return WG.W;
  const w=WWD,h=WHD,grid=[],kind=[],dP=[],dL=[],dV=[],dB=[];
  for(let y=0;y<h;y++){grid.push(new Uint8Array(w));kind.push(new Uint8Array(w));dP.push(new Float32Array(w).fill(99));dL.push(new Float32Array(w).fill(99));dV.push(new Float32Array(w).fill(99));dB.push(new Float32Array(w).fill(99))}
  for(let x=0;x<w;x++){grid[0][x]=grid[h-1][x]=1}for(let y=0;y<h;y++){grid[y][0]=grid[y][w-1]=1}
  const L=worldLayout(),pts=[[VILLAGE.x+.5,VILLAGE.y+.5]].concat(L.map(l=>[l.x,l.y]));
  const path=[];
  for(let i=0;i<pts.length-1;i++){const p1=pts[i],p2=pts[i+1],dx=p2[0]-p1[0],dz=p2[1]-p1[1],L2=Math.hypot(dx,dz),n=Math.ceil(L2*2),nx=-dz/L2,nz=dx/L2,amp=Math.min(26,L2*.07);
    for(let k=0;k<n;k++){const t=k/n,o=Math.sin(t*PI)*(Math.sin(t*PI*2+i)*amp*.6+(fbm2(i*3.1+t*L2*.012,i)-.5)*amp*1.6);path.push([p1[0]+dx*t+nx*o,p1[1]+dz*t+nz*o,i])}}
  path.push([pts[pts.length-1][0],pts[pts.length-1][1],pts.length-2]);
  const stamp=(D,cx,cy,R)=>{const y0=Math.max(0,Math.floor(cy-R)),y1=Math.min(h-1,Math.ceil(cy+R)),x0=Math.max(0,Math.floor(cx-R)),x1=Math.min(w-1,Math.ceil(cx+R));for(let y=y0;y<=y1;y++){const row=D[y],dy=y+.5-cy;for(let x=x0;x<=x1;x++){const dx=x+.5-cx,d=Math.sqrt(dx*dx+dy*dy);if(d<row[x])row[x]=d}}};
  for(const p of path)stamp(dP,p[0],p[1],6);
  /* distancia amplia a caminos, portales y aldea: abre valles entre las montañas */
  for(let i=0;i<path.length;i+=4)stamp(dB,path[i][0],path[i][1],26);
  for(const l of L){stamp(dL,l.x,l.y,10);stamp(dB,l.x,l.y,30)}
  stamp(dV,VILLAGE.x+.5,VILLAGE.y+.5,13);stamp(dB,VILLAGE.x+.5,VILLAGE.y+.5,36);
  const U=unl();
  /* bosques y rocas */
  for(let y=1;y<h-1;y++){const gr=grid[y],kr=kind[y],pr=dP[y],lr=dL[y],vr=dV[y];for(let x=1;x<w-1;x++){
    if(pr[x]<2.4||lr[x]<7.5||vr[x]<10)continue;
    const n=fbm2(x*.085+11,y*.085+5);
    if(n>.6||hh(x*3,y*7)>.975){gr[x]=2;kr[x]=(fbm2(x*.21+3,y*.21+8)>.47||n>.66)?1:2;const rg=regionAt(x,y);if(kr[x]===1&&(rg===4&&hh(x,y*3)<.85||rg===2&&hh(x*2,y)<.55))kr[x]=2}
  }}
  /* aldea */
  const houses=[[-6,-6],[2,-7],[-7,2],[-3,8]].map(([ox,oy],k)=>({x:VILLAGE.x+ox,y:VILLAGE.y+oy,k}));
  for(const H of houses)for(let a=0;a<3;a++)for(let b=0;b<3;b++){grid[H.y+b][H.x+a]=2;kind[H.y+b][H.x+a]=3}
  grid[VILLAGE.y][VILLAGE.x]=2;kind[VILLAGE.y][VILLAGE.x]=6;
  /* lagos: muchos más y más grandes, fuera de las cordilleras */
  const R=rng(31337),ponds=[],NP=Math.round(5*WSC*WSC/1.96*.42);
  for(let t=0;t<4000&&ponds.length<NP;t++){const x=12+R()*(w-24),y=12+R()*(h-24),r=4+R()*R()*10;const cx=Math.floor(x),cy=Math.floor(y);
    if(dP[cy][cx]<r+3.5||dL[cy][cx]<r+5||dV[cy][cx]<r+6)continue;if(bigMount(x,y,dB[cy][cx])>2)continue;if(ponds.some(p=>Math.hypot(p.x-x,p.z-y)<p.r+r+26))continue;ponds.push({x,z:y,r})}
  for(const p of ponds)for(let y=Math.floor(p.z-p.r-1);y<=p.z+p.r+1;y++)for(let x=Math.floor(p.x-p.r-1);x<=p.x+p.r+1;x++)if(grid[y]&&grid[y][x]===2&&Math.hypot(x+.5-p.x,y+.5-p.z)<p.r+1.2){grid[y][x]=0;kind[y][x]=0}
  /* hitos (solo los desbloqueados) */
  const lmk=[];
  for(let i=0;i<=U;i++){const l=L[i],nx=pts[Math.min(pts.length-1,i+2)],pv=pts[i],dx=nx[0]-pv[0],dz=nx[1]-pv[1],dl=Math.hypot(dx,dz)||1,ux=dx/dl,uz=dz/dl,px=-uz,pz=ux;
    const info={i,x:l.x,y:l.y,ux,uz,px,pz,rot:Math.atan2(-ux,-uz),props:[],torch:[]};
    for(const s2 of [-1,1]){const cx=Math.floor(l.x+px*1.45*s2),cy=Math.floor(l.y+pz*1.45*s2);if(dP[cy][cx]>.9){grid[cy][cx]=2;kind[cy][cx]=5}}
    for(const a of [.95,2.2,-.95,-2.2]){const ang=Math.atan2(uz,ux)+a,cx=Math.floor(l.x+Math.cos(ang)*5.6),cy=Math.floor(l.y+Math.sin(ang)*5.6);if(cx<2||cy<2||cx>w-3||cy>h-3||dP[cy][cx]<1.6)continue;grid[cy][cx]=2;kind[cy][cx]=4;info.props.push([cx,cy,hh(cx,cy)])}
    for(const s2 of [-1,1])info.torch.push([l.x+px*2.5*s2+ux*1.1,l.y+pz*2.5*s2+uz*1.1]);
    lmk.push(info)}
  const dress=dressGen(w,h,grid,kind,dP,dL,dV,ponds);
  /* alcanzabilidad */
  let reach=worldFlood(grid,w,h,VILLAGE.x,VILLAGE.y+3);
  for(const l of lmk){const cx=Math.floor(l.x),cy=Math.floor(l.y);if(!reach[cy][cx]){for(let y=Math.max(1,cy-4);y<Math.min(h-1,cy+5);y++)for(let x=Math.max(1,cx-4);x<Math.min(w-1,cx+5);x++)if(kind[y][x]===5&&Math.hypot(x+.5-l.x,y+.5-l.y)<2.5){grid[y][x]=0;kind[y][x]=0}reach=worldFlood(grid,w,h,VILLAGE.x,VILLAGE.y+3)}}
  const free=new FreeSet(w,h,grid,reach);
  const grass=[];const RG=rng(99);for(let k=0;k<6000&&grass.length<220;k++){const p=path[(RG()*path.length)|0],a=RG()*PI*2,r=1.5+RG()*3,fx=Math.floor(p[0]+Math.cos(a)*r),fy=Math.floor(p[1]+Math.sin(a)*r);if(!free.has(fx,fy)||dP[fy][fx]<1.4||dL[fy][fx]<4.8)continue;grass.push({x:fx*T+RG()*10+3,y:fy*T+RG()*10+4,cut:false,ph:RG()*6})}
  const W={grid,kind,dP,dL,dV,dB,path,free,reach,ponds,houses,lmk,grass,dress};WG.key=key;WG.W=W;return W;
}
/* cordilleras: se abren valles a lo largo de caminos, portales y aldea */
function bigMount(x,z,db){
  const v=clamp((fbm2(x*.0105+21,z*.0105+7)-.44)*2.4,0,1),r=1-Math.abs(vn(x*.028+5,z*.028+9)*2-1);
  const open=clamp(((db==null?99:db)-5)/32,0,1),o=open*open*(3-2*open);
  return(Math.pow(v,1.35)*27+Math.pow(r,3)*v*11)*o;
}
function mkP(x,y){return{x,y,r:5,hp:G.hp,en:100,face:0,sw:0,swHit:true,swDir:0,combo:0,comboT:0,shield:false,shT:0,rl:0,rdx:1,rdy:0,rollCD:0,ecd:0,rcd:0,inv:0.6,flash:0,kx:0,ky:0,lock:null,moving:false,dead:false,spin:0,spinDir:1,spinHit:true,chg:0,jmp:0,jcd:0,jvx:0,jvy:0,jhit:true,faceOv:null}}
function freeNear(x,y){
  const F=G.free;if(!(F instanceof FreeSet)){let b=null,bd=1e9;for(const f of F){const d=Math.hypot(f[0]+.5-x,f[1]+.5-y);if(d<bd){bd=d;b=f}}return b?[b[0]+.5,b[1]+.5]:[x,y]}
  const cx=Math.floor(x),cy=Math.floor(y);let best=null,bd=1e9;
  const chk=(X,Y)=>{if(F.has(X,Y)){const d=Math.hypot(X+.5-x,Y+.5-y);if(d<bd){bd=d;best=[X,Y]}}};
  for(let r=0;r<160;r++){if(r===0)chk(cx,cy);else{for(let i=-r;i<=r;i++){chk(cx+i,cy-r);chk(cx+i,cy+r)}for(let j=-r+1;j<r;j++){chk(cx-r,cy+j);chk(cx+r,cy+j)}}if(best&&bd<=r)break}
  return best?[best[0]+.5,best[1]+.5]:[x,y];
}
function enterWorld(o){
  o=o||{};
  if(SV.opt.camMode!=='clasica')CY=-PI/2;
  G.done=G.done||[];G.prog=G.prog||0;G.qs=G.qs||{};G.ev=G.ev||{};G.bless=null;G.wt=null;G.pvp=null;
  LW.diff=Math.min(1.6,G.prog*.085);
  const W=worldGen();
  G.L=LW;G.w=WWD;G.h=WHD;G.grid=W.grid;G.wk=W.kind;G.wd=W;G.path=W.path;G.free=W.free;G.ponds=W.ponds;G.houses=W.houses;G.lmk=W.lmk;G.doorY=-99;G.doorOpen=false;G.door=null;G.hits=[];G.punch=0;G.pendDrama=null;
  G.maxhp=12+2*(G.hc||0)+2*upLv('vida');if(o.respawn)G.hp=G.maxhp;G.hp=Math.min(G.hp,G.maxhp);
  let sx=VILLAGE.x+4.5,sy=VILLAGE.y+.5;
  if(o.at!=null){const l=LMK[o.at];[sx,sy]=freeNear(l.x-W.lmk[Math.min(o.at,W.lmk.length-1)].ux*2.6,l.y-W.lmk[Math.min(o.at,W.lmk.length-1)].uz*2.6)}
  else if(G.wpos&&!o.respawn&&!o.first)[sx,sy]=freeNear(G.wpos.x,G.wpos.y);
  G.p=mkP(sx*T,sy*T);
  G.enemies=[];G.projs=[];G.parts=[];G.floats=[];G.rings=[];G.items=[];G.tokens=[];G.corpses=[];G.shock=null;G.camBlend=0;G.camFrom=null;G.lastCam=null;G.endT=0;G.endFn=null;G.endX=null;
  G.grass=W.grass;G.cz={d:7.4,h:6.2,f:.95,ty:0};CYV=CY;
  G.time=0;G.slowT=0;G.streak=0;G.streakT=0;G.got=0;G.tn=0;G.hitstop=0;G.shk=0;G.bars=0;G.msg=null;G.metaDone=true;G.introT=0;G.flashT=0;G.wspT=3;G.lvScore=G.score;G.lvCap=G.capital;
  G.c3={x:G.p.x,y:G.p.y,vx:0,vy:0};
  buildStatic();
  setupStory();
  worldPopulate();
  setTrack(worldTrack());fadeIn(1);
  state='play';
  if(o.first)worldIntroCine();
  else if(o.reveal!=null)revealCine(o.reveal);
}
function worldNPC(spec,q,role){
  const at=spec.at==='v'?{x:VILLAGE.x+.5,y:VILLAGE.y+.5}:LMK[spec.at];const [x,y]=freeNear(at.x+spec.ox,at.y+spec.oy);
  const n={x:x*T,y:y*T,face:PI/2,moving:false,inv:0,rl:0,sw:0,shield:false,dead:false,combo:1,swDir:0,flash:0,skin:Object.assign({},spec.skin,NPC_LOOK[spec.n]||{}),name:spec.n,lines:null,i:1,near:false,q,role};
  n.an=newAn(n);G.npcs.push(n);return n;
}
function worldPopulate(){
  G.npcs=G.npcs||[];G.qitems=[];G.chests=[];const P=G.prog;
  for(const q of SQ){
    const s=qS(q.id),gat=q.g.at;
    if(P<q.u||(gat!=='v'&&gat>unl()))continue;
    worldNPC(q.g,q,'giver');
    if(!s||s.st==='done')continue;
    if(q.t==='deliver'&&s.st==='active'&&(q.to.at==='v'||q.to.at<=unl()))worldNPC(q.to,q,'target');
    if(q.t==='collect'&&s.st==='active')spawnQItems(q,s);
    if(q.t==='chest'&&s.st==='active'){const c=q.chest,l=LMK[c.at],[x,y]=freeNear(l.x+c.ox,l.y+c.oy);G.chests.push({x,y,q,open:false,t:0})}
  }
}
function spawnQItems(q,s){
  const l=LMK[q.area],R=rng(500+q.id.length*31);s.p=s.p||[];
  for(let k=0;k<q.k;k++){let x=l.x,y=l.y;for(let t=0;t<60;t++){const a=R()*PI*2,d=4+R()*8;const [fx,fy]=freeNear(l.x+Math.cos(a)*d,l.y+Math.sin(a)*d);x=fx;y=fy;if(!G.qitems.some(o=>Math.hypot(o.x-x,o.y-y)<2.5))break}
    if(!s.p.includes(k))G.qitems.push({x,y,q,k,kind:q.item,got:false,ph:R()*6})}
}
/* ---------------- lógica del valle ---------------- */
let WSPI=0;
function worldSpawn(){
  if(CO.role==='guest')return;
  /* en el grupo, el anfitrión hace aparecer enemigos alrededor de cada jugador, por turnos */
  const pts=ptOn()?[G.p,...coPeers().filter(R=>R.vis&&!R.P.d).map(R=>R.q)]:[G.p];WSPI=(WSPI+1)%pts.length;
  const p=pts[WSPI],P=G.prog,cap=Math.round((4+Math.min(8,P*.6))*(IM.cnt||1)),alive=G.enemies.filter(e=>!e.dead&&!e.loc&&hyp(e.x-p.x,e.y-p.y)<30*T).length;
  if(alive>=cap||G.enemies.length>=cap*pts.length+4)return;
  const types=['ev'];if(P>=1)types.push('ta');if(P>=2)types.push('es');if(P>=3)types.push('dd');
  for(const q of SQ){const s=qS(q.id);if(s&&s.st==='active'&&q.t==='hunt')types.push(q.et,q.et,q.et)}
  for(let tries=0;tries<30;tries++){
    const ang=Math.random()*PI*2,rr=13+Math.random()*11,fx=Math.floor(p.x/T+Math.cos(ang)*rr),fy=Math.floor(p.y/T+Math.sin(ang)*rr);if(!G.free.has||!G.free.has(fx,fy))continue;const x=fx+.5,y=fy+.5,d=Math.hypot(x-p.x/T,y-p.y/T);
    if(d<13||d>24||Math.hypot(x-VILLAGE.x,y-VILLAGE.y)<14||LMK.some(l=>Math.hypot(l.x-x,l.y-y)<6))continue;
    const n=1+((Math.random()*Math.min(3,1+P/4))|0);
    for(let i=0;i<n;i++){const t=types[(Math.random()*types.length)|0];let ex=x+rnd(-1.4,1.4),ey=y+rnd(-1.4,1.4);if(G.grid[Math.floor(ey)][Math.floor(ex)]){ex=x;ey=y}const e=mk(t,ex*T,ey*T);e.spawnT=.9;e.wa=Math.random()*6;if(isNight())nightify(e);G.enemies.push(e)}
    break;
  }
}
function worldTick(dt){
  const p=G.p;plusWorldTick(dt);regionTick(dt);biomeTick(dt);avWorldTick(dt);
  G.wspT-=dt;if(G.wspT<=0){G.wspT=4.5;worldSpawn()}
  if(CO.role!=='guest'){const pts=ptOn()?[p,...coPeers().map(R=>R.q)]:[p];for(const e of G.enemies)if(!e.dead&&pts.every(q=>hyp(e.x-q.x,e.y-q.y)>34*T))e.dead=true}
  else for(const e of G.enemies)if(e.loc&&!e.dead&&hyp(e.x-p.x,e.y-p.y)>34*T)e.dead=true;
  for(const it of G.qitems)if(!it.got&&hyp(it.x*T-p.x,it.y*T-p.y)<14){it.got=true;questCollect(it)}
  for(const c of G.chests)if(c.open)c.t+=dt;
  G.near=null;let bd=1e9;
  if(!p.dead){
    for(const n of G.npcs){if(!n.q)continue;const d=hyp(n.x-p.x,n.y-p.y)/T;if(d<2.3&&d<bd){bd=d;G.near={k:'npc',o:n}}}
    for(const c of G.chests)if(!c.open){const d=hyp(c.x*T-p.x,c.y*T-p.y)/T;if(d<1.9&&d<bd){bd=d;G.near={k:'chest',o:c}}}
    for(let i=0;i<=unl();i++){const l=LMK[i],d=hyp(l.x*T-p.x,l.y*T-p.y)/T;if(d<2.7&&d<bd){bd=d;G.near={k:'lmk',i}}}
    const an=avNear(Math.min(bd,2.4));if(an)G.near=an;
  }
  G.wpos={x:p.x/T,y:p.y/T};
  if(G.near&&pr('Enter')){const n=G.near;G.near=null;
    if(n.k==='lmk'&&ptOn()){ptReq('ch',n.i);if(!ptLead())msg('Avisando al grupo…',1.6);return}
    if(n.k==='lmk'){sfx('reveal');const li=n.i;fadeTo(()=>{G.wpos={x:LMK[li].x,y:LMK[li].y+2.6};startLevel(li)});return}
    if(n.k==='npc'){talkNPC(n.o);return}
    if(n.k==='chest'){openChest(n.o);return}
    if(n.k==='av'){n.fn();return}}
  if(pr('Tab','KeyN')){state='map';sfx('select')}
}
/* activar una misión (al aceptarla o cuando la acepta alguien del grupo) */
function questActivate(q){
  G.qs[q.id]={st:'active',n:0,p:[]};
  if(q.t==='deliver')worldNPC(q.to,q,'target');if(q.t==='collect')spawnQItems(q,G.qs[q.id]);
  if(q.t==='chest'){const c=q.chest,l=LMK[Math.min(c.at,LMK.length-1)],[x,y]=freeNear(l.x+c.ox,l.y+c.oy);G.chests.push({x,y,q,open:false,t:0})}
  return G.qs[q.id];
}
function questKill(e){
  for(const q of SQ){const s=qS(q.id);if(!s||s.st!=='active'||q.t!=='hunt'||q.et!==e.type)continue;
    s.n=(s.n||0)+1;fl(e.x,e.y-22,q.n+' '+Math.min(s.n,q.k)+'/'+q.k,'#9fd8ff');
    if(s.n>=q.k){s.st='ready';banner('¡Vuelve con '+q.g.n+'!','#7dffb0',2.4);sfx('heart')}}
}
function questCollect(it){
  const q=it.q,s=qS(q.id);if(!s||s.st!=='active')return;
  s.p=s.p||[];if(s.p.includes(it.k))return;s.p.push(it.k);if(ptOn())ptReq('qp',[q.id,it.k]);s.n=s.p.length;sfx('get');ring(it.x*T,it.y*T,30,'#ffe27a');fl(it.x*T,it.y*T-14,q.n+' '+s.n+'/'+q.k,'#ffe27a');
  if(s.n>=q.k){s.st='ready';banner('¡Vuelve con '+q.g.n+'!','#7dffb0',2.4)}
}
function rewardTxt(rw){const a=[];if(rw.gold)a.push('+'+rw.gold+' oro');if(rw.cap)a.push('+$'+rw.cap+' capital');if(rw.heart)a.push('+1 corazón');if(rw.skin&&SKINS[rw.skin])a.push('Skin: '+SKINS[rw.skin].n);return a.join(' · ')}
function completeQuest(q){
  const s=qS(q.id)||(G.qs[q.id]={});s.st='done';plusQuest();const rw=q.rw;
  if(rw.gold)earn(rw.gold);if(rw.cap)G.capital+=rw.cap;
  if(rw.heart){G.hc=(G.hc||0)+1;G.maxhp+=2;G.p.hp=G.hp=G.maxhp}
  if(rw.skin&&SKINS[rw.skin]&&!SV.skins.includes(rw.skin)){SV.skins.push(rw.skin);uiToast('¡Nueva skin desbloqueada: '+SKINS[rw.skin].n+'! (Tienda → Casillero)',3.4)}
  saveSV();sfx('clear');G.shk=4;ring(G.p.x,G.p.y,70,'#ffe27a');
  G.npcs=G.npcs.filter(n=>!(n.q===q&&n.role==='target'));G.qitems=G.qitems.filter(i=>i.q!==q);
  if(ptOn()){PT.paid[q.id]=1;if(!PT.applying)ptReq('qd',q.id)}
  return rewardTxt(rw);
}
function npcCine(n,lines,after,ban){
  const p=G.p,H=[p.x/T,p.y/T],F=[n.x/T,n.y/T];n.face=Math.atan2(p.y-n.y,p.x-n.x);p.faceOv=Math.atan2(n.y-p.y,n.x-p.x);
  const mx=(H[0]+F[0])/2,mz=(H[1]+F[1])/2,dx=F[0]-H[0],dz=F[1]-H[1],dl=Math.hypot(dx,dz)||1,px=-dz/dl,pz=dx/dl,sd=hh(n.x|0,n.y|0)<.5?1:-1;
  const cm=k=>CV([mx+px*3.1*sd-dx/dl*.5,1.45+k*.1,mz+pz*3.1*sd-dz/dl*.5],[mx+dx/dl*.15,1.02,mz+dz/dl*.15],.66);
  const cf=faceCam(F[0],F[1],1.22,Math.atan2(H[1]-F[1],H[0]-F[0]),1.45,.36*sd,.2,.55);
  const beats=lines.map((s,i)=>({who:n.name,ent:n,say:s,cam:i%2?cm:cf}));
  if(ban)beats.push({d:2.4,banner:ban,cam:cm},{d:.1,banner:null});
  cine(beats,after,{bars:46,ents:[n]});
}
function talkNPC(n){
  const q=n.q,s=qS(q.id);
  if(n.role==='target'){if(s&&s.st==='active'){const t=completeQuest(q);npcCine(n,[q.thanks],()=>{saveGame()},{a:'¡MISIÓN COMPLETADA!',b:q.n,n:t})}else npcCine(n,['¡Gracias otra vez!'])}
  else if(!s){npcCine(n,q.say,()=>{if(!qS(q.id))questActivate(q);
      sfx('reveal');banner('NUEVA MISIÓN: '+q.n.toUpperCase(),'#9fd8ff',2.6);msg(q.d,4.2);if(ptOn())ptReq('qa',q.id)},null)}
  else if(s.st==='active'){const rest=q.t==='hunt'||q.t==='collect'?' ('+(s.n||0)+'/'+q.k+')':'';npcCine(n,[q.d+rest])}
  else if(s.st==='ready'){const t=completeQuest(q);npcCine(n,[q.thanks],()=>{saveGame()},{a:'¡MISIÓN COMPLETADA!',b:q.n,n:t})}
  else npcCine(n,['Gracias otra vez, {N}. El valle es otro gracias a ti.'])
}
function openChest(c){
  c.open=true;c.t=0;sfx('door');const t=completeQuest(c.q);const p=G.p,hx=p.x/T,hz=p.y/T,cam0=G.lastCam||gameCam(),cd=Math.hypot(hx-c.x,hz-c.y)||1,C0=CV([hx+(hx-c.x)/cd*1.4+.4,1.9,hz+(hz-c.y)/cd*1.4+.4],[c.x,.45,c.y],.8);
  p.faceOv=Math.atan2(c.y*T-p.y,c.x*T-p.x);
  cine([{d:.8,cam:k=>lerpCam(cam0,C0,k)},{d:1.2,cam:k=>CV([C0.e[0]-k*.3,C0.e[1],C0.e[2]],C0.c,.8),on:()=>{sfx('get');G.shk=3}},{d:2.4,banner:{a:'¡COFRE ENCONTRADO!',b:c.q.n,n:t},cam:k=>CV([C0.e[0]-.3,C0.e[1]+k*.2,C0.e[2]],C0.c,.8)},{d:.6,banner:null,cam:k=>lerpCam(C0,gameCam(),k)}],()=>saveGame(),{bars:40});
}
/* ---------------- cinemáticas del valle ---------------- */
/* prólogo: la ciudadela al amanecer, la grúa que revela el valle y el vuelo por el camino hasta la aldea */
function castleIntroBeats(){
  const H=R3.hz||{},CX=H.X!=null?H.X:WWD*.56,CZ=H.Z!=null?H.Z:-66,CS=H.CS||1,ez=k=>k*k*(3-2*k),VX=WWD*.47,VZ=WHD*.55;
  const P=(G.path||[]).filter(q=>q[2]===0),n0=Math.max(2,P.length-1),pt=u=>{const i=clamp(u,0,n0),a=P[Math.floor(i)]||[VILLAGE.x,VILLAGE.y],b=P[Math.min(n0,Math.floor(i)+1)]||a,t=i-Math.floor(i);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
  return[
    {d:5,lin:1,on:()=>{G.tod=.984;sfx('reveal');G.bars=60},cam:k=>{const e=ez(k),a=.9-e*.55,r=(150-e*55)*CS;return CV([CX+Math.cos(a)*r,(26+e*18)*CS,CZ+Math.sin(a)*r],[CX,(62-e*14)*CS,CZ],.62)},
      title:{a:'PRÓLOGO',b:'La ciudadela del amanecer',s:'Allí arriba se guardan los sueños de quien se atreve a caminar',d:4.6}},
    {d:5.2,lin:1,cam:k=>{const e=ez(k);return CV([CX-30*CS-e*150,40*CS+e*95,CZ+80*CS+e*240],[CX+(VX-CX)*e,(52*CS)*(1-e),CZ+(VZ-CZ)*e],.7+e*.12)},on:()=>{for(let i=0;i<3;i++)setTimeout(()=>sfx('slow'),i*500)}},
    {d:5.4,lin:1,cam:k=>{const e=ez(k),u=n0*(1-e*.96),q=pt(u),q2=pt(u-40-e*30),dx=q2[0]-q[0],dz=q2[1]-q[1],dl=Math.hypot(dx,dz)||1;return CV([q[0]-dz/dl*5,13-e*5,q[1]+dx/dl*5],[q2[0],2,q2[1]],.86)},
      title:{a:'REGIÓN',b:REG[0].n,s:REG[0].s,d:3.2}}
  ];
}
function worldIntroCine(){
  const p=G.p,hx=p.x/T,hz=p.y/T,l=LMK[0],dl=Math.hypot(l.x-hx,l.y-hz)||1,F=[hx+(l.x-hx)/dl*1.9+(l.y-hz)/dl*.6,hz+(l.y-hz)/dl*1.9-(l.x-hx)/dl*.6],H=[hx,hz],fa=Math.atan2(H[1]-F[1],H[0]-F[0]),ha=Math.atan2(F[1]-H[1],F[0]-H[0]);
  const top=CV([VILLAGE.x+18,22,VILLAGE.y+16],[VILLAGE.x+8,0,VILLAGE.y-4],.9);
  const beats=[
    ...castleIntroBeats(),
    {d:3.4,cam:k=>CV([VILLAGE.x+30-k*12,26-k*4,VILLAGE.y+20-k*4],[VILLAGE.x+14-k*6,0,VILLAGE.y-6],.92),title:{a:'MUNDO ABIERTO',b:'El Valle de la Senda',s:'Toda tu vida, en un solo mapa',d:3.6},on:()=>sfx('reveal')},
    {d:1.8,cam:k=>lerpCam(top,CV([hx+2.9,1.55,hz+2.5],[hx+.3,1,hz],.78),k)},
    {d:1.4,on:c=>{c.fut=futAt(F[0]*T,F[1]*T,fa);p.faceOv=ha;sfx('appear')},tick:(dt,c)=>{c.fut.a=Math.min(1,c.fut.a+dt*1.1)},cam:k=>CV([hx+.9,1.8,hz+3.6],[hx+1,1,hz-.6],.78)},
    {who:'N',say:'¿Dónde… estoy? Este lugar se siente como un recuerdo.',cam:twoShot(H,F,'N')},
    {who:'F',say:'Porque lo es, {N}. Este es el Valle de la Senda: cada colina, cada portal, es un momento de tu vida.',cam:twoShot(H,F,'F')},
    {who:'N',say:'Y tú te pareces demasiado a mí.',cam:twoShot(H,F,'N')},
    {who:'F',say:'Soy lo que llegarás a ser si no te rindes. Vine a recordarte que el camino vale la pena.',cam:twoShot(H,F,'F')},
    {who:'F',say:'Los portales se abren uno a uno: camina hasta el que brilla y pulsa ENTER. Con TAB verás el mapa completo.',cam:twoShot(H,F,'F')},
    {who:'F',say:'Quien lleve un «!» necesita tu ayuda. Y el valle guarda santuarios y recuerdos escondidos: U abre tu inventario.',cam:twoShot(H,F,'F')},
    {who:'N',say:'¿Y si me caigo en el intento?',cam:twoShot(H,F,'N')},
    {who:'F',say:'Rueda con SHIFT y levántate de pie. Así se aprende aquí: cayendo y volviendo a empezar.',cam:twoShot(H,F,'F')},
    {who:'F',say:'Y no irás sin compañía: esta es Chispa, tu curiosidad. Recoge monedas, lanza rayos y, cuando más lo necesites, te salvará de caer.',cam:k=>{const c=G.pet;return c&&c.px!=null?CV([c.px+1.7-k*.2,c.ph+.25,c.pz+1.9],[c.px-.15,c.ph-.12,c.pz],.6):CV([hx+.9,1.8,hz+3.6],[hx+1,1,hz-.6],.78)},on:()=>sfx('get')},
    {who:'CHISPA',say:'¡Bip! ¡Hola, {N}! Yo te cubro la espalda.',cam:k=>{const c=G.pet;return c&&c.px!=null?CV([c.px+1.05,c.ph+.1+k*.05,c.pz+1.2],[c.px,c.ph,c.pz],.5):CV([hx+.9,1.8,hz+3.6],[hx+1,1,hz-.6],.78)}},
    {who:'F',say:'Cuando tu furia se llene, G desata el Golpe Maestro. Y de noche los hábitos se hacen fuertes… pero también valen el doble.',cam:twoShot(H,F,'F')},
    {who:'N',say:'Entonces no hay tiempo que perder. Vamos, Chispa.',cam:twoShot(H,F,'N')},
    {d:1,tick:(dt,c)=>{c.fut.a=Math.max(0,c.fut.a-dt*1.2)},on:()=>sfx('appear'),cam:k=>CV([hx+.9,1.7+k*.6,hz+3.6+k*.5],[hx+1,.9,hz-.6],.78)},
    {d:.1,on:c=>{c.fut=null}}
  ];
  revealBeats(beats,0);
  cine(beats,()=>msg('Ve al primer portal: Capítulo 1 · '+LV[0].n,3.4));
}
function revealBeats(beats,i){
  const l=LMK[i],Lv=LV[i],L2=G.lmk[i]||{ux:1,uz:0};const A=CV([l.x-L2.ux*9+6,7.5,l.y-L2.uz*9+7],[l.x,1.4,l.y],.86);
  beats.push({d:1.4,cam:(k,prev)=>lerpCam(prev,A,k),on:()=>{const g=R3.lmkG&&R3.lmkG[i];if(g){g.userData.rise=0}}});
  beats.push({d:3,cam:k=>{const a=k*.6;return CV([l.x+Math.cos(a+.8)*8.5,5.5-k*1.2,l.y+Math.sin(a+.8)*8.5],[l.x,1.6,l.y],.84)},
    banner:{a:Lv.boss?(Lv.boss==='final'?'¡EL JEFE FINAL TE ESPERA!':'¡UN MINI-JEFE APARECIÓ EN EL MAPA!'):'¡NUEVO CAPÍTULO EN EL MAPA!',b:(Lv.boss==='final'?'Capítulo 20':'Capítulo '+(i+1))+' · '+Lv.n,n:(Lv.sub.split('·')[1]||'').trim()},
    on:()=>{sfx('get');G.shk=5},tick:(dt)=>{const g=R3.lmkG&&R3.lmkG[i];if(g)g.userData.rise=Math.min(1,(g.userData.rise||0)+dt*.55)}});
  beats.push({d:1.2,banner:null,cam:(k,prev)=>lerpCam(prev,gameCam(),k),on:()=>{const g=R3.lmkG&&R3.lmkG[i];if(g)g.userData.rise=1}});
}
function revealCine(i){
  const beats=[{d:1.2,cam:k=>{const c=gameCam();return CV([c.e[0],c.e[1]+k*4,c.e[2]+k*3],c.c,c.fov)}}];
  revealBeats(beats,i);
  cine(beats,()=>msg('Nuevo destino: Capítulo '+(i+1)+' · '+LV[i].n,3.2),{bars:44});
}
/* ---------------- objetivo guía ---------------- */
function worldObj(){
  const p=G.p;
  if(G.wpt){if(hyp(G.wpt.x-p.x,G.wpt.y-p.y)<2.5*T){banner('¡DESTINO ALCANZADO!','#7dffd8',1.8);sfx('get');G.wpt=null}else return{x:G.wpt.x,y:G.wpt.y,txt:'Destino: '+G.wpt.txt,c:'#7dffd8'}}
  for(const q of SQ){const s=qS(q.id);if(s&&s.st==='ready'){const n=G.npcs.find(n=>n.q===q&&n.role==='giver');if(n)return{x:n.x,y:n.y,txt:'Vuelve con '+q.g.n+' · '+q.n,c:'#7dffb0'}}}
  const i=unl();if(!G.done[i]){const l=LMK[i];return{x:l.x*T,y:l.y*T,txt:'Ve al Capítulo '+(i+1)+' · '+LV[i].n,c:'#ffe27a'}}
  return null;
}
/* ---------------- mapa 2D (pantalla y minimapa) ---------------- */
function buildWorldMap2D(){
  const W=G.wd,s=WWD>400?1:4,cv2=document.createElement('canvas');cv2.width=WWD*s;cv2.height=WHD*s;const c=cv2.getContext('2d');
  {/* relieve sombreado: se pinta píxel a píxel con la altura real del terreno */
   const tc=document.createElement('canvas');tc.width=WWD;tc.height=WHD;const tx=tc.getContext('2d'),im=tx.createImageData(WWD,WHD),D=im.data;TER.force=true;
   try{for(let y=0;y<WHD;y++)for(let x=0;x<WWD;x++){const k=G.wk[y][x],g=G.grid[y][x],n=fbm2(x*.15,y*.15),hgt=gH(x+.5,y+.5),sh=clamp(.82+(gH(x+.5,y+.5)-gH(x+1.5,y+1.5))*.45,.45,1.25);
     let r,gg,b;if(k===1){r=44;gg=90;b=42}else if(k===2){r=122;gg=122;b=116}else if(k===3){r=154;gg=106;b=74}else if(k===5||k===4){r=200;gg=188;b=160}else if(g===1){r=58;gg=58;b=62}else{const v=110+n*50;r=v*.42;gg=v;b=v*.32}
     if(hgt>5){const m=clamp((hgt-5)/10,0,1);r+=(130-r)*m;gg+=(126-gg)*m;b+=(118-b)*m}if(hgt>21){const m=clamp((hgt-21)/6,0,1);r+=(240-r)*m;gg+=(244-gg)*m;b+=(250-b)*m}
     const o=(y*WWD+x)*4;D[o]=clamp(r*sh,0,255);D[o+1]=clamp(gg*sh,0,255);D[o+2]=clamp(b*sh,0,255);D[o+3]=255}}finally{TER.force=false}
   tx.putImageData(im,0,0);c.imageSmoothingEnabled=true;c.drawImage(tc,0,0,WWD*s,WHD*s)}
  for(const pd of W.ponds){c.fillStyle='#3a7ab8';c.beginPath();c.arc(pd.x*s,pd.z*s,pd.r*s,0,PI*2);c.fill()}
  c.strokeStyle='#d8c08a';c.lineWidth=s*1.6;c.lineCap='round';c.beginPath();let st=false;for(const p of W.path){if(p[2]>unl())break;if(!st){c.moveTo(p[0]*s,p[1]*s);st=true}else c.lineTo(p[0]*s,p[1]*s)}c.stroke();
  for(const l of W.lmk){const E2=ENVS[LV[l.i].th]||ENVS.nature;c.fillStyle=LV[l.i].pal.f1;c.globalAlpha=.85;c.beginPath();c.arc(l.x*s,l.y*s,4.4*s,0,PI*2);c.fill();c.globalAlpha=1}
  G.mapCv=cv2;
}
function lmkIcon(x,y,i,r){
  const done=G.done[i],cur=i===unl()&&!done,Lv=LV[i];
  ctx.beginPath();ctx.arc(x,y,r+(cur?Math.sin(tt*5)*1.5:0),0,PI*2);ctx.fillStyle=done?'#ffd84a':Lv.boss?'#b070ff':'#2a2460';ctx.fill();
  ctx.lineWidth=2;ctx.strokeStyle=cur?'#7dffea':'#fff';ctx.stroke();txt(String(i+1),x,y+1,r>8?11:8,done?'#1a1030':'#fff','center',false);
}
function drawMiniMap(){
  if(!G.mapCv)return;const cx=884,cy=196,R=58,s=4*1.15,p=G.p;
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,PI*2);ctx.fillStyle='rgba(10,8,30,.8)';ctx.fill();ctx.clip();
  ctx.translate(cx,cy);ctx.rotate(CYV);ctx.drawImage(G.mapCv,-p.x/T*s,-p.y/T*s,WWD*s,WHD*s);
  for(let i=0;i<=unl();i++){const l=LMK[i],x=(l.x-p.x/T)*s,y=(l.y-p.y/T)*s;ctx.save();ctx.translate(x,y);ctx.rotate(-CYV);lmkIcon(0,0,i,7);ctx.restore()}
  for(const n of G.npcs){if(!n.q)continue;const m=npcMark(n);if(!m)continue;const x=(n.x-p.x)/T*s,y=(n.y-p.y)/T*s;ctx.save();ctx.translate(x,y);ctx.rotate(-CYV);txt(m[0],0,0,12,m[1],'center',true);ctx.restore()}
  ctx.restore();
  ctx.beginPath();ctx.arc(cx,cy,R,0,PI*2);ctx.strokeStyle='rgba(255,216,74,.9)';ctx.lineWidth=2;ctx.stroke();
  ctx.save();ctx.translate(cx,cy);ctx.rotate(CYV+(p.an?p.an.vf:p.face)+PI/2);ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,5);ctx.lineTo(0,2);ctx.lineTo(-5,5);ctx.closePath();ctx.fillStyle='#fff';ctx.fill();ctx.restore();
  txt('N',cx+Math.sin(-CYV)*(R-8)*-1,cy-Math.cos(CYV)*(R-8),10,'#ffd84a','center');
  txt('TAB: MAPA',cx,cy+R+12,10,'#bcd4ff','center');
}
function npcMark(n){
  const q=n.q;if(!q)return null;const s=qS(q.id);
  if(n.role==='target')return s&&s.st==='active'?['✉','#9fd8ff']:null;
  if(!s)return['!','#ffd84a'];if(s.st==='ready')return['?','#7dffb0'];if(s.st==='active')return['…','#bcd4ff'];return null;
}
function drawWorldHUD(){
  drawMiniMap();
  for(const n of G.npcs){const m=npcMark(n);const sp=proj(n.x/T,2.15,n.y/T);if(!sp||hyp(n.x-G.p.x,n.y-G.p.y)>14*T)continue;
    if(m){const b=Math.sin(tt*4)*3;txt(m[0],sp[0],sp[1]-8+b,26,m[1],'center',true)}
    if(hyp(n.x-G.p.x,n.y-G.p.y)<6*T)txt(n.name,sp[0],sp[1]+12,11,'#ffe9a0','center',true)}
  for(let i=0;i<=unl();i++){const l=LMK[i],d=hyp(l.x*T-G.p.x,l.y*T-G.p.y)/T;if(d>16)continue;const sp=proj(l.x,4.6,l.y);if(!sp)continue;
    txt((LV[i].boss?(LV[i].boss==='final'?'JEFE FINAL':'MINI-JEFE'):'CAPÍTULO '+(i+1))+(G.done[i]?' ✓':''),sp[0],sp[1]-12,12,G.done[i]?'#ffd84a':'#bfefff','center',true);txt(LV[i].n,sp[0],sp[1]+4,13,'#fff','center',true,FSER)}
  const N=G.near;if(N&&state==='play'){let s='';
    if(N.k==='lmk')s=(G.done[N.i]?'ENTER · Repetir ':'ENTER · Entrar al ')+(LV[N.i].boss==='final'?'Capítulo final':'Capítulo '+(N.i+1))+': '+LV[N.i].n;
    else if(N.k==='npc')s='ENTER · Hablar con '+N.o.name;else if(N.k==='av')s=N.s;else s='ENTER · Abrir el cofre';
    const w=Math.min(700,wrapW(s)+50);rr(480-w/2,420,w,34,10);ctx.fillStyle='rgba(10,8,30,.86)';ctx.fill();ctx.strokeStyle='rgba(125,255,234,.9)';ctx.lineWidth=1.5;ctx.stroke();txt(s,480,437,14,'#ffffff','center',false)}
}
function drawMapScreen(){
  ctx.setTransform(GCS,0,0,GCS,0,0);ctx.fillStyle='rgba(5,3,20,.86)';ctx.fillRect(0,0,960,540);
  const s=Math.min(594/WWD,445/WHD),ox=22,oy=44,p=G.p;
  panel(ox-12,oy-34,WWD*s+24,WHD*s+46);
  txt('MAPA · EL VALLE DE LA SENDA',ox+WWD*s/2,oy-15,15,'#ffd84a','center',true,FSER);
  if(G.mapCv)ctx.drawImage(G.mapCv,ox,oy,WWD*s,WHD*s);
  ctx.fillStyle='#e8dcc4';ctx.fillRect(ox+(VILLAGE.x-1)*s,oy+(VILLAGE.y-1)*s,s*3,s*3);txt('Aldea',ox+VILLAGE.x*s,oy+(VILLAGE.y+4)*s,11,'#fff','center',true);
  for(let i=0;i<=unl();i++){const l=LMK[i];lmkIcon(ox+l.x*s,oy+l.y*s,i,11)}
  for(let i=unl()+1;i<LV.length;i++){const l=LMK[i];ctx.fillStyle='rgba(255,255,255,.12)';ctx.beginPath();ctx.arc(ox+l.x*s,oy+l.y*s,6,0,PI*2);ctx.fill();txt('?',ox+l.x*s,oy+l.y*s+1,10,'rgba(255,255,255,.4)','center',false)}
  for(const n of G.npcs){const m=npcMark(n);if(m)txt(m[0],ox+n.x/T*s,oy+n.y/T*s-6,16,m[1],'center',true)}
  for(const it of G.qitems)if(!it.got){ctx.fillStyle='#ffe27a';ctx.beginPath();ctx.arc(ox+it.x*s,oy+it.y*s,3,0,PI*2);ctx.fill()}
  avMap(ox,oy,s);if(GLOK)uiBtn('VISTA 3D',ox+WWD*s-86,oy-30,80,22,()=>{SV.opt.map2d=false;saveSV()},{sz:10});
  for(const c of G.chests)if(!c.open){ctx.setLineDash([4,4]);ctx.strokeStyle='#ffd84a';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(ox+(c.x+hh(c.x|0,3)*4-2)*s,oy+(c.y+hh(c.y|0,5)*4-2)*s,5*s,0,PI*2);ctx.stroke();ctx.setLineDash([])}
  ctx.save();ctx.translate(ox+p.x/T*s,oy+p.y/T*s);ctx.rotate((p.an?p.an.vf:p.face)+PI/2);ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(6,6);ctx.lineTo(0,2);ctx.lineTo(-6,6);ctx.closePath();ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#000';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
  const x0=WWD*s+50;panel(x0,10,960-x0-10,520);
  txt('PROGRESO',x0+18,36,14,'#ffd84a');
  txt('Capítulos: '+(G.prog||0)+' / '+LV.length,x0+18,58,12,'#fff');txt('Misiones: '+qDone()+' / '+SQ.length,x0+18,76,12,'#fff');
  txt('MISIONES',x0+18,104,14,'#ffd84a');
  let y=126;
  for(const q of SQ){const st=qS(q.id);if(!st&&G.prog<q.u)continue;if(y>470)break;
    const tag=!st?'DISPONIBLE':st.st==='active'?'EN CURSO'+((q.t==='hunt'||q.t==='collect')?' '+(st.n||0)+'/'+q.k:''):st.st==='ready'?'¡ENTREGAR!':'HECHA ✓';
    const c=!st?'#ffd84a':st.st==='done'?'#7a8098':st.st==='ready'?'#7dffb0':'#9fd8ff';
    txt(q.n,x0+18,y,12,c);txt(tag,x0+18,y+15,10,c);
    if(st&&st.st==='active'){wrap(q.d,960-x0-50,10).slice(0,2).forEach((l,k)=>txt(l,x0+18,y+30+k*13,10,'#bcc6e8'));y+=26}
    y+=36}
  txt('TAB / ESC: cerrar',x0+(960-x0-10)/2,512,11,'#9bb','center');
}
/* ---------------- render 3D del valle ---------------- */
function buildWorld(grp,E){
  const w=G.w,h=G.h,W=G.wd,R=rng(777);G.torches=[];R3.fires=[];R3.lmkG={};
  /* el suelo, los bosques, las rocas y la hierba se cargan por zonas (x_stream.js) */
  /* camino de tierra */
  {const pts=W.path.filter(p=>p[2]<=unl()),P=[],U=[],I=[];let v=0;
   for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,wd=1.05+fbm2(i*.07,3)*.5;
     if(i>0)v+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])/2.2;
     P.push(pts[i][0]+nx*wd,.018,pts[i][1]+nz*wd,pts[i][0]-nx*wd,.018,pts[i][1]-nz*wd);U.push(0,v,1,v);if(i>0){const o=(i-1)*2;I.push(o,o+1,o+2,o+1,o+3,o+2)}}
   if(pts.length>1){const g=trackGeo(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
     const ac=document.createElement('canvas');ac.width=64;ac.height=4;const c2=ac.getContext('2d'),gr=c2.createLinearGradient(0,0,64,0);gr.addColorStop(0,'#000');gr.addColorStop(.28,'#fff');gr.addColorStop(.72,'#fff');gr.addColorStop(1,'#000');c2.fillStyle=gr;c2.fillRect(0,0,64,4);
     const at=new THREE.CanvasTexture(ac);const pm=new THREE.MeshStandardMaterial({map:R3.tex.dirt||R3.tex.ground,normalMap:R3.tex.ground_n,color:0xe0d0b8,roughness:.95,alphaMap:at,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});pm.userData.lv=1;
     const pmesh=new THREE.Mesh(g,pm);pmesh.receiveShadow=true;pmesh.renderOrder=1;grp.add(pmesh)}}
  /* borde: crestas rocosas */
  const br=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(G.grid[y][x]!==1)continue;if((x+y)%2)continue;const s=hh(x,y);br.push([x+.5,.3,y+.5,1.1+s*.9,1+s*1.4,1.1+s*.8,0,s*6,0])}
  /* aldea */
  {const wallP=new THREE.MeshStandardMaterial({color:lc('#efe6d6'),roughness:.92,normalMap:R3.tex.ground_n,normalScale:new THREE.Vector2(.35,.35)});wallP.userData.lv=1;const roofM=new THREE.MeshStandardMaterial({color:0xa8482a,roughness:.72});roofM.userData.lv=1;
   const winM=new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,1.6,.8),toneMapped:false});winM.userData.lv=1;
   const bx=trackGeo(new THREE.RoundedBoxGeometry(1,1,1,2,.05)),rf=trackGeo(new THREE.ConeGeometry(1,1,4));rf.rotateY(PI/4);
   const walls=[[],[]],roofs=[],doors=[],wins=[],chim=[];
   for(const H of G.houses){const cx=H.x+1.5,cz=H.y+1.5;walls[H.k%2].push([cx,.95,cz,2.7,1.9,2.6,0,0,0]);roofs.push([cx,2.5,cz,2.35,1.3,2.25,0,0,0]);doors.push([cx,.6,cz+1.31,.62,1.15,.06,0,0,0]);for(const s of [-1,1])wins.push([cx+s*.82,1.15,cz+1.31,.42,.36,.04,0,0,0],[cx+1.36,1.15,cz+s*.6,.04,.36,.42,0,0,0]);chim.push([cx+.7,2.8,cz-.4,.32,.9,.32,0,0,0])}
   grp.add(inst(bx,MT.brick,walls[0]));grp.add(inst(bx,wallP,walls[1]));grp.add(inst(rf,roofM,roofs));grp.add(inst(bx,MT.wood,doors));grp.add(inst(bx,winM,wins,{noShadow:true}));grp.add(inst(bx,MT.brick,chim));
   const vp=[[VILLAGE.x+.5-2.4,VILLAGE.y+.5+1.2],[VILLAGE.x+.5+2.4,VILLAGE.y+.5-1.2]];buildTorchesAt(grp,ENVS.world,vp);
   {const cm=floorMat('cobble',{rep:4});cm.alphaMap=discTex();cm.transparent=true;cm.depthWrite=false;cm.polygonOffset=true;cm.polygonOffsetFactor=-3;cm.userData.lv=1;const cgm=trackGeo(new THREE.CircleGeometry(6.5,48));cgm.rotateX(-PI/2);const pz=new THREE.Mesh(cgm,cm);pz.position.set(VILLAGE.x+.5,.03,VILLAGE.y+.5);pz.receiveShadow=true;pz.renderOrder=2;grp.add(pz)}
   const fg2=trackGeo(new THREE.CylinderGeometry(.9,1,.7,20));const well=new THREE.Mesh(fg2,MT.rock);well.position.set(VILLAGE.x+.5,.35,VILLAGE.y+.5);well.castShadow=well.receiveShadow=true;grp.add(well);
   const wt=new THREE.Mesh(trackGeo(new THREE.CircleGeometry(.78,24)).rotateX(-PI/2),MT.pond);wt.position.set(VILLAGE.x+.5,.62,VILLAGE.y+.5);grp.add(wt);
   G.grid[VILLAGE.y][VILLAGE.x]=G.grid[VILLAGE.y][VILLAGE.x]||0}
  /* hitos de capítulo */
  for(const l of G.lmk)buildLandmark(grp,l);
  buildVegetation(grp,Object.assign({},E,{grass:0,wall:'none'}),{th:'world'});
  buildOutside(grp,E,G.L,G.L.pal,R);
  buildPondMeshes(grp);FLOORU.uPond.value.forEach((v,i)=>{const p=G.ponds[i];if(p)v.set(p.x,p.z,p.r);else v.set(-99,-99,0)});
  buildDress(grp,W.dress);
  buildHorizon(grp);
  buildWorldMap2D();terBake(grp);strInit(grp);precompile();lodBuild(grp);
}
function buildVegetationGeo(){
  if(R3.grassGeo&&R3.grassGeo.attributes&&R3.grassGeo.attributes.position)return R3.grassGeo;
  const cg=trackGeo(new THREE.BufferGeometry()),P=[],U=[],I=[];for(let k=0;k<3;k++){const a=k*PI/3,c=Math.cos(a)*.3,s=Math.sin(a)*.3,o=P.length/3;P.push(-c,0,-s,c,0,s,c,.42,s,-c,.42,-s);U.push(0,0,1,0,1,1,0,1);I.push(o,o+1,o+2,o,o+2,o+3)}
  cg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));cg.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));cg.setIndex(I);cg.computeVertexNormals();const n=cg.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);R3.grassGeo=cg;return cg;
}
let DISC_TEX=null,PORTAL_SH=null;
function discTex(){if(DISC_TEX)return DISC_TEX;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.72,'#fff');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,128,128);DISC_TEX=new THREE.CanvasTexture(c);return DISC_TEX}
function numSprite(txt2,col){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.beginPath();x.arc(64,64,54,0,PI*2);x.fillStyle='rgba(14,10,40,.85)';x.fill();x.lineWidth=7;x.strokeStyle=col;x.stroke();x.fillStyle='#fff';x.font='bold 58px Georgia';x.textAlign='center';x.textBaseline='middle';x.fillText(txt2,64,68);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.SpriteMaterial({map:t,depthWrite:false});m.userData.lv=1;return new THREE.Sprite(m)}
function portalMat(col,a){
  const m=new THREE.ShaderMaterial({uniforms:{uTime:WINDU.uTime,uCol:{value:col3(col)},uA:{value:a}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv;uniform float uTime,uA;uniform vec3 uCol;void main(){vec2 p=vUv*2.-1.;p.x*=.78;float r=length(p),a=atan(p.y,p.x);float sw=sin(a*5.+r*10.-uTime*3.)*.5+.5;float edge=smoothstep(1.,.72,r);float core=exp(-r*r*3.5);vec3 c=uCol*(sw*.9+.35)*edge+vec3(1.)*core*.7;float al=(edge*(.3+.5*sw)+core*.5)*uA;gl_FragColor=vec4(c*al*1.8,al);}'});
  m.userData.lv=1;return m;
}
function buildLandmark(grp,l){
  const i=l.i,Lv=LV[i],E2=ENVS[Lv.th]||ENVS.nature,pal=Lv.pal,done=!!G.done[i],cur=i===unl()&&!done;
  const g=new THREE.Group();g.position.set(l.x,0,l.y);g.userData.rise=1;R3.lmkG[i]=g;
  const fk=E2.floor==='grass'?'cobble':E2.floor;const dm=floorMat(fk,{rep:2.6,tint:E2.floorTint||(fk==='marble'?'#e8dcc4':fk==='obsidian'?pal.f2:'#ffffff'),acc:E2.acc});
  dm.alphaMap=discTex();dm.transparent=true;dm.depthWrite=false;dm.polygonOffset=true;dm.polygonOffsetFactor=-3;dm.userData.lv=1;
  const dg=trackGeo(new THREE.CircleGeometry(4.6,48));dg.rotateX(-PI/2);const disk=new THREE.Mesh(dg,dm);disk.position.y=.03;disk.receiveShadow=true;disk.renderOrder=2;grp.add(disk);disk.position.set(l.x,.03,l.y);
  const metal=E2.wall==='metal';let sm;if(metal)sm=MT.darkMetal;else if(E2.wall==='brick')sm=MT.brick;else{sm=MT.rock.clone();sm.color=col3(E2.stoneTint||pal.wall);sm.metalnessMap=null;sm.roughnessMap=null;sm.metalness=0;sm.roughness=.85;sm.userData.lv=1}
  const inner=new THREE.Group();inner.rotation.y=l.rot;g.add(inner);
  const pg=trackGeo(new THREE.RoundedBoxGeometry(.7,3.2,.7,2,.08));
  for(const s of [-1,1]){const pl=new THREE.Mesh(pg,sm);pl.position.set(s*1.45,1.6,0);pl.castShadow=pl.receiveShadow=true;inner.add(pl);
    const rm=new THREE.MeshBasicMaterial({color:col3(pal.deco).multiplyScalar(done?1.4:2.4),toneMapped:false});rm.userData.lv=1;for(const z of [-.36,.36]){const st=new THREE.Mesh(trackGeo(new THREE.BoxGeometry(.08,2.3,.02)),rm);st.position.set(s*1.45,1.55,z);inner.add(st)}}
  const li=new THREE.Mesh(trackGeo(new THREE.RoundedBoxGeometry(3.8,.55,.95,2,.08)),sm);li.position.y=3.42;li.castShadow=true;inner.add(li);
  const cap=new THREE.Mesh(trackGeo(new THREE.RoundedBoxGeometry(2.4,.3,.7,2,.06)),done?MT.gold:sm);cap.position.y=3.85;cap.castShadow=true;inner.add(cap);
  const pt=new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.2,3.0)),portalMat(done?'#ffd84a':pal.deco,done?.45:1));pt.position.y=1.6;inner.add(pt);
  const ns=numSprite(Lv.boss==='final'?'★':String(i+1),done?'#ffd84a':pal.deco);ns.position.y=4.75;ns.scale.setScalar(1.05);g.add(ns);
  if(cur){const bm=new THREE.Mesh(AK.beamGeo,new THREE.MeshBasicMaterial({map:R3.tex.beam,color:col3(pal.deco).multiplyScalar(1.6),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));bm.material.userData.lv=1;bm.scale.set(4,40,4);bm.position.y=20;g.add(bm);g.userData.beam=bm}
  if(done){const pole=new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(.04,.05,2.8,8)),MT.darkMetal);pole.position.set(l.px*2.9,1.4,l.pz*2.9);pole.castShadow=true;g.add(pole);
    const fm2=new THREE.MeshStandardMaterial({color:0xffd84a,emissive:0x664400,roughness:.5,side:THREE.DoubleSide});fm2.userData.lv=1;const fl2=new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(.9,.55,6,1)),fm2);fl2.position.set(l.px*2.9+.45,2.5,l.pz*2.9);fl2.castShadow=true;g.add(fl2);g.userData.flag=fl2}
  grp.add(g);
  if(l.props.length)buildObstacles(grp,E2,Lv,pal,l.props);
  buildTorchesAt(grp,E2,l.torch);
}
function syncWorldObjs(dt){
  if(R3.lmkG)for(const k in R3.lmkG){const g=R3.lmkG[k],r=g.userData.rise==null?1:g.userData.rise,e=1-Math.pow(1-r,3);g.position.y=-4.5*(1-e)+gH(LMK[k].x,LMK[k].y);if(g.userData.beam)g.userData.beam.material.opacity=.55+.25*Math.sin(tt*2.5);if(g.userData.flag)g.userData.flag.rotation.y=Math.sin(tt*2+Number(k))*.25;
    if(r<1&&Math.random()<.5){const l=LMK[k];glow(l.x+rnd(-2,2),.2,l.y+rnd(-2,2),1.2,'#fff2c0',.5)}}
  for(const it of G.qitems||[]){let v=R3.vis.get(it);if(it.got){if(v){SCENE.remove(v.g);R3.vis.delete(it)}continue}
    if(!v){const g=new THREE.Group(),m=mkTokenModel(it.kind);m.scale.setScalar(.8);g.add(m);const beam=new THREE.Mesh(AK.beamGeo,new THREE.MeshBasicMaterial({map:R3.tex.beam,color:new THREE.Color(1.4,1.3,.7),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));beam.scale.set(.7,2.6,.7);beam.position.y=1.3;g.add(beam);SCENE.add(g);v={g,m,obj:g,qi:true};R3.vis.set(it,v)}
    R3.visSeen&&R3.visSeen.add(it);v.g.position.set(it.x,0,it.y);v.m.position.y=.55+Math.sin(tt*3+it.ph)*.07;v.m.rotation.y=tt*1.6;glow(it.x,.55,it.y,1.2,'#fff2a0',.28)}
  for(const c of G.chests||[]){let v=R3.vis.get(c);
    if(!v){const g=new THREE.Group(),b=new THREE.Mesh(AK.box,MT.wood);b.scale.set(.8,.45,.52);b.position.y=.23;b.castShadow=true;g.add(b);for(const x of [-.28,.28]){const s2=new THREE.Mesh(AK.box,MT.gold);s2.scale.set(.07,.47,.54);s2.position.set(x,.23,0);g.add(s2)}
      const lid=new THREE.Group();lid.position.set(0,.46,-.26);const lm=new THREE.Mesh(AK.box,MT.wood);lm.scale.set(.82,.16,.54);lm.position.set(0,.06,.26);lm.castShadow=true;lid.add(lm);const lk=new THREE.Mesh(AK.box,MT.gold);lk.scale.set(.12,.14,.04);lk.position.set(0,0,.54);lid.add(lk);g.add(lid);
      g.rotation.y=hh(c.x|0,c.y|0)*6;SCENE.add(g);v={g,lid,obj:g};R3.vis.set(c,v)}
    R3.visSeen&&R3.visSeen.add(c);v.g.position.set(c.x,0,c.y);const k=c.open?Math.min(1,c.t*1.6):0;v.lid.rotation.x=-k*1.9;
    if(c.open&&c.t<3){glow(c.x,.7,c.y,2.4*(1-c.t/3),'#fff2a0',.6)}else if(!c.open&&hyp(c.x*T-G.p.x,c.y*T-G.p.y)<5*T)glow(c.x,.5,c.y,.9,'#ffe27a',.15+.1*Math.sin(tt*4))}
}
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
(function(){
  const st=document.getElementById('stage');let on=false,lx=0;
  st.addEventListener('mousedown',e=>{on=state==='play';lx=e.clientX;initAudio()});
  addEventListener('mouseup',()=>{on=false});
  addEventListener('mousemove',e=>{if(on){CY+=(e.clientX-lx)*0.008*SV.opt.cam;lx=e.clientX}});
})();
function fmtT(s){s=Math.floor(s);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
let VIG=null;
function vignette(){
  if(!VIG){VIG=document.createElement('canvas');VIG.width=480;VIG.height=270;const c=VIG.getContext('2d'),g=c.createRadialGradient(240,135,80,240,135,300);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=g;c.fillRect(0,0,480,270)}
  ctx.drawImage(VIG,0,0,960,540);
}
function drawFloats2D(){
  ctx.setTransform(GCS,0,0,GCS,0,0);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 16px '+FNT;
  for(const e of G.enemies){
    if(e.dead||e.type==='boss'||e.type==='imp')continue;
    if(!(e.hp<e.max||G.p.lock===e))continue;
    const s=proj(e.x/T,1.3,e.y/T);if(!s)continue;
    rr(s[0]-20,s[1]-4,40,8,4);ctx.fillStyle='rgba(0,0,0,.75)';ctx.fill();
    rr(s[0]-18,s[1]-2,36*Math.max(0,e.hp/e.max),4,2);ctx.fillStyle=e.elite?'#ffd84a':'#ff4466';ctx.fill();
  }
  for(const f of G.floats){
    const s=proj(f.x/T,1.3,f.y/T);if(!s)continue;
    const y=s[1]-f.t*45,k=Math.min(1,f.t*8);ctx.globalAlpha=clamp(1.4-f.t,0,1);
    ctx.font='bold '+Math.round(14+4*(1-k)+2)+'px '+FNT;
    ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillText(f.s,s[0]+1.5,y+2);ctx.fillStyle=f.c;ctx.fillText(f.s,s[0],y);
  }
  ctx.globalAlpha=1;
}
function drawScreenFx(){
  ctx.setTransform(GCS,0,0,GCS,0,0);
  const pp=QL.post&&RT&&RT.ok;
  if(SV.opt.fx&&!pp)vignette();
  if(G.slowT>0){ctx.fillStyle='rgba(70,110,255,'+(pp?.07:.14)+')';ctx.fillRect(0,0,960,540)}
  if(G.p.flash>0){ctx.fillStyle='rgba(255,40,70,'+G.p.flash*0.45+')';ctx.fillRect(0,0,960,540)}
  const b=Math.round(G.bars);
  if(b>0){ctx.fillStyle='#000';ctx.fillRect(0,0,960,b);ctx.fillRect(0,540-b,960,b)}
}
function bar(x,y,w,h,f,c1,c2,bg){rr(x-2,y-2,w+4,h+4,(h+4)/2);ctx.fillStyle='rgba(0,0,0,.7)';ctx.fill();rr(x,y,w,h,h/2);ctx.fillStyle=bg||'rgba(255,255,255,.08)';ctx.fill();if(f>0){const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,c1);g.addColorStop(1,c2);rr(x,y,Math.max(h,w*f),h,h/2);ctx.fillStyle=g;ctx.fill()}}
function drawHUD(){
  const p=G.p,L=G.L;
  ctx.setTransform(GCS,0,0,GCS,0,0);
  hudHearts(p);
  txt('ENERGÍA',16,50,11,'#9fe8b0');
  UI.enD=UI.enD==null?p.en:UI.enD+(p.en-UI.enD)*Math.min(1,(UI.dt||.016)*9);bar(16,59,160,9,UI.enD/100,p.en<35?'#ffe27a':'#7dffa0',p.en<35?'#c9a23a':'#2fb85a');
  if(canRech()&&!p.dead){if(p.rech){ctx.globalAlpha=.65+.35*Math.sin(tt*10);txt('RECARGANDO… te expones',184,64,11,'#7dffa0');ctx.globalAlpha=1}else if(p.rechCD>0&&p.rechHit)txt('H bloqueada',184,64,10,'#ff8aa0');else if(p.en<99.5)txt('Mantén H: recargar',184,64,10,p.en<35?'#ffe27a':'#9fb4c8')}
  plusHUD();avHUD();
  const top=L.world?'EL VALLE DE LA SENDA':L.boss?(L.boss==='final'?'JEFE FINAL':'MINI-JEFE'):('CAPÍTULO '+(G.lvl+1));
  txt(G.pvp?'ARENA PvP · TODOS CONTRA TODOS':top+(L.world?'':' · '+L.n.toUpperCase()),480,28,15,G.pvp?'#ff8aa0':'#ffd84a','center');
  if(L.world)txt('CAPÍTULOS '+(G.prog||0)+' / '+LV.length+'   ·   MISIONES '+qDone()+' / '+SQ.length,480,49,13,'#fff','center');
  else if(!L.boss)txt(L.tok.toUpperCase()+' '+G.got+'/'+G.tn+(G.doorOpen?'  →  ¡SALIDA ABIERTA!':''),480,49,13,G.doorOpen?'#7dffb0':'#fff','center');
  txt('PUNTOS '+String(Math.round(G.dispScore)).padStart(7,'0'),944,24,18,'#fff','right');
  const m=mult();
  if(G.streak>=2)txt('RACHA '+G.streak+(m>1?'  x'+m.toFixed(1):''),944,46,13,m>1?'#ffd84a':'#cde','right');
  txt('CAPITAL $'+G.capital+(!L.boss&&!L.world?' / $'+L.meta:''),944,66,12,'#ffd84a','right');
  if(!L.boss&&!L.world)bar(765,75,178,5,clamp(G.capital/L.meta,0,1),'#ffe27a','#c9961a');
  txt('RELOJ '+fmtT(G.time),944,96,12,'#9bb','right');
  const ab=[['Q','INTELIG.',35,G.slowT>0?G.slowT/4:0],['E','CREATIV.',10,p.ecd>0?p.ecd/0.28:0],['R','INNOVAC.',60-6*upLv('innov'),p.rcd>0?p.rcd:0],['F','SALTO',JMPC,p.jcd>0?p.jcd/JMPCD:0]];
  if(false)ab.forEach((a,i)=>{
    const x=16+i*66,y=486,ok=p.en>=a[2];
    rr(x,y,60,44,8);ctx.fillStyle=ok?'rgba(20,28,70,.88)':'rgba(30,20,24,.88)';ctx.fill();ctx.strokeStyle=ok?'rgba(255,216,74,.9)':'#555';ctx.lineWidth=2;ctx.stroke();
    txt(a[0],x+8,y+13,15,ok?'#fff':'#777');txt(a[1],x+6,y+30,9,ok?'#ffe27a':'#777');
    ctx.fillStyle='#3fd86a';ctx.fillRect(x+5,y+38,50*(a[2]/100),2);
    if(a[3]>0){ctx.save();rr(x,y,60,44,8);ctx.clip();ctx.fillStyle='rgba(120,160,255,.45)';ctx.fillRect(x,y,60*clamp(a[3],0,1),44);ctx.restore()}
  });
  if(p.chg>0){const k=clamp(p.chg/CHGT,0,1);bar(430,300,100,6,k,k>=1?'#fff2a0':'#bff0ff',k>=1?'#ffd84a':'#5ab0ff');if(k>=1)txt('¡SUELTA!',480,288,12,'#ffe27a','center')}
  const boss=G.enemies.find(e=>(e.type==='boss'||e.type==='imp')&&!e.dead);
  if(boss&&state==='play'){
    txt(boss.name,480,458,15,'#d8b8ff','center',true,FSER);
    bar(282,472,396,12,boss.hp/boss.max,'#d080ff','#7a2ad6','rgba(60,20,90,.6)');
    if(boss.type==='boss'){
      const w=clamp(boss.noHit/5.5,0,1);txt(boss.meter||'POSTERGACIÓN',480,500,11,w>0.6?'#ff7a9a':'#a99','center');
      bar(381,510,198,6,w,w>0.6?'#ff7a9a':'#a58ac8',w>0.6?'#ff3b5c':'#7a5a9a');
    }
  }
  if(state==='play'){drawObjective();drawBanner()}
  if(G.msg&&G.msg.t>0&&state==='play'&&!EMW.open&&!(G.bubbles&&G.bubbles.length)){const age=(G.msg.d0||G.msg.t)-G.msg.t,ki=Math.min(1,age*5),e=1-Math.pow(1-ki,3),a=Math.min(e,G.msg.t*3),w=Math.min(720,wrapW(G.msg.s)+44)*(.92+.08*e);ctx.save();ctx.globalAlpha=a;ctx.translate(0,(1-e)*-10);rr(480-w/2,106,w,32,10);ctx.fillStyle='rgba(10,8,30,.82)';ctx.fill();ctx.strokeStyle='rgba(255,216,74,.85)';ctx.lineWidth=1.5;ctx.stroke();txt(G.msg.s,480,122,15,'#fff','center');ctx.restore()}
  if(state==='play')drawBubbles();
  if(L.world&&(state==='play'||state==='map'))drawWorldHUD();
  if(G.lvl===0&&G.time<20&&state==='play'&&!tchVisible()&&!padOn()&&!EMW.open){
    const l=['WASD: mover · Shift/L: rodar en bola (quieto = atrás)','J/Espacio: espada (combo x3) · mantén J: carga giratoria','K: escudo (gira con WASD) · K+J: golpe de escudo','Z (mantén): fijar objetivo · F: salto de ataque','Q: Inteligencia · E: Creatividad · R: Innovación','I: ataque pesado · 1-4: armas · T: lanzar/recuperar hacha','G: Golpe Maestro (con la furia llena) · O: modo foto','C/V o ratón: cámara · TAB: mapa · ENTER: hablar/entrar','U: inventario · X: objeto rápido · Y: gestos · nada en lagos',...(OL.sala?['B: combo de equipo (online, con la SINCRONÍA llena)']:[])];
    rr(552,352,392,176,10);ctx.fillStyle='rgba(10,8,30,.55)';ctx.fill();
    l.forEach((s,i)=>txt(s,564,368+i*18,11.5,'#dfe6ff'));
  }
}
function wrapW(s){ctx.font='bold 15px '+FNT;return ctx.measureText(s).width}
function drawClear(){
  const L=G.L,nx=LV[G.lvl+1];G.clearT=(G.clearT||0)+1/60;
  ctx.setTransform(GCS,0,0,GCS,0,0);ctx.fillStyle='rgba(5,3,20,.72)';ctx.fillRect(0,0,960,540);
  panel(70,54,820,438);
  txt('LA SENDA DE '+NAME,480,86,15,'#bcd4ff','center',true,FSER);
  txt(L.boss?'¡MINI-JEFE DERROTADO!':'¡CAPÍTULO '+(G.lvl+1)+' COMPLETADO!',480,116,28,'#ffd84a','center',true,FSER);
  drawStoryMap(96,136,768,120,G.lvl,Math.max(0,G.clearT-.6)/1.6);
  const lines=wrap('"'+L.done+'"',640,17,FSER);lines.forEach((l,i)=>txt(l,480,282+i*22,17,'#ffe9a0','center',true,FSER));
  if(nx)txt('Siguiente: '+nx.sub+' — '+nx.n,480,282+lines.length*22+6,13,'#9fd8ff','center');
  txt('Tiempo '+fmtT(G.time)+' (+'+G.clearBonus+')   ·   Puntos '+G.score+'   ·   Capital $'+G.capital,480,362,14,'#dfe6ff','center');
  if(L.heart)txt('+1 CORAZÓN CONTENEDOR · vida completa',480,386,14,'#ff7a9a','center');
  uiBtn(ptOn()&&PT.cr?'ESPERANDO…':'CONTINUAR  [ENTER]',250,420,230,40,ptContinue);uiBtn('TIENDA  [B]',490,420,220,40,()=>uiOpen('shop'));
}
function drawOver(){
  const h=HAB[G.overKind]||HAB.evasion,a=clamp((G.overT-.6)/1.2,0,1);
  ctx.setTransform(GCS,0,0,GCS,0,0);ctx.fillStyle='rgba(40,0,10,'+0.82*a+')';ctx.fillRect(0,0,960,540);
  if(a<1)return;
  txt('GAME OVER',480,92,56,'#ff3b5c','center',true,FSER);
  panel(120,148,720,292,'rgba(26,6,14,.93)');
  txt('TE DERROTÓ: '+h.t,480,188,21,'#ffd84a','center');
  wrap(h.d,640,16).forEach((s,i)=>txt(s,480,232+i*22,16,'#fff','center'));
  wrap(h.a,640,14).forEach((s,i)=>txt(s,480,322+i*20,14,'#9fe8b0','center'));
  txt((G.L.world?'Caíste en: El Valle de la Senda':'Caíste en: Capítulo '+(G.lvl+1)+' · '+G.L.n)+' · Puntos '+G.score,480,410,12,'#bbb','center');
  uiBtn('REINTENTAR  [ENTER]',130,452,260,40,retry);uiBtn('MENÚ  [T]',400,452,170,40,toTitle);uiBtn('TIENDA  [B]',580,452,250,40,()=>uiOpen('shop'));
}
function drawVictory(){
  ctx.setTransform(GCS,0,0,GCS,0,0);
  const g=ctx.createLinearGradient(0,0,0,540);g.addColorStop(0,'#140c46');g.addColorStop(.6,'#8a3a7a');g.addColorStop(1,'#ffb060');
  ctx.fillStyle=g;ctx.fillRect(0,0,960,540);
  const sg=ctx.createRadialGradient(480,470,10,480,470,260);sg.addColorStop(0,'rgba(255,240,180,.9)');sg.addColorStop(.3,'rgba(255,200,120,.35)');sg.addColorStop(1,'rgba(255,160,90,0)');ctx.fillStyle=sg;ctx.fillRect(0,200,960,340);
  ctx.fillStyle='#ffe9a0';ctx.beginPath();ctx.arc(480,470,66+Math.sin(tt)*3,0,PI*2);ctx.fill();
  ctx.fillStyle='#2a1440';ctx.beginPath();ctx.moveTo(0,540);ctx.lineTo(0,470);ctx.bezierCurveTo(80,430,140,420,220,450);ctx.bezierCurveTo(300,480,380,420,480,432);ctx.bezierCurveTo(580,444,640,500,720,470);ctx.bezierCurveTo(800,440,880,430,960,470);ctx.lineTo(960,540);ctx.fill();
  for(let b=0;b<6;b++){
    const per=2.4,tm=tt+b*0.9,ph=(tm%per)/per,seed=Math.floor(tm/per)*7+b;
    const cx=(Math.sin(seed*12.9)*.5+.5)*820+70,cy=(Math.sin(seed*78.2)*.5+.5)*160+40;
    for(let k=0;k<22;k++){const an=k/22*PI*2,r=ph*95;ctx.globalAlpha=1-ph;ctx.fillStyle=k%2?'#ffd84a':'#ff7ac8';ctx.beginPath();ctx.arc(cx+Math.cos(an)*r,cy+Math.sin(an)*r+ph*ph*30,2,0,PI*2);ctx.fill()}
  }
  ctx.globalAlpha=1;
  txt('¡LO LOGRASTE, '+NAME+'!',480,58,36,'#fff','center',true,FSER);
  txt('Ingeniero en sistemas · Líder · Emprendedor · Inversor · Dueño de tu futuro',480,98,15,'#ffe9a0','center');
  txt('Esto es lo que realmente quieres vivir:',480,146,16,'#fff','center');
  const n=clamp(Math.floor((G.vt-1)/0.9)+1,0,WIN.length);
  for(let i=0;i<n;i++)txt('★ '+WIN[i],480,186+i*32,i===WIN.length-1?19:21,i===WIN.length-1?'#ffd84a':'#fff','center');
  if(G.vt>6.5){
    txt('Puntos: '+G.score+'   ·   Capital final: $'+G.capital+'   ·   Mejor: '+best,480,398,15,'#fff','center');
    txt('Cada hábito que venciste fue un paso. Sigue avanzando: el miedo se hace pequeño cuando actúas.',480,428,13,'#ffe9a0','center');
    txt('ENTER: volver al título',480,468,16,'#7dffb0','center');
  }
}
function titlePanel(){
  if(UI.panel==='name')drawName();
  else if(UI.panel==='dif')drawDif();
  else if(UI.panel==='settings')drawSettings();
  else if(UI.panel==='ach'){dim();drawAch()}
  else if(UI.panel==='firma')drawFirma();
  else if(UI.panel==='mando')drawMando();
  else if(UI.panel==='online')drawOnline();
  else if(UI.panel==='party')drawParty();
  else if(UI.panel==='oslots')drawOSlots();
  else if(UI.panel==='studio')drawStudio();
  else{drawTitleMenu();if(UI.introDone)drawSignBadge()}
}
/* ---------- transiciones de interfaz: cada pantalla entra con fundido y escala, y sale con fundido cruzado ---------- */
const OV={a:null,ax:null,p:null,px:null,key:null,t:0,pt:-1,soft:false,pIn:false};
function ovCanvas(){
  if(!OV.a){OV.a=document.createElement('canvas');OV.ax=OV.a.getContext('2d');OV.p=document.createElement('canvas');OV.px=OV.p.getContext('2d')}
  for(const c of [OV.a,OV.p])if(c.width!==cv.width||c.height!==cv.height){c.width=cv.width;c.height=cv.height}
}
function ovRun(fn,key){
  const now=UI.lastNow||performance.now()/1000;if(!fn)key=null;
  if(key!==OV.key){
    ovCanvas();const base=k=>k?k.split('#')[0]:null;
    OV.soft=!!(OV.key&&key&&base(OV.key)===base(key));
    if(OV.key&&!OV.soft){OV.px.setTransform(1,0,0,1,0,0);OV.px.clearRect(0,0,OV.p.width,OV.p.height);OV.px.drawImage(OV.a,0,0);OV.pt=now;OV.pIn=!!key}else if(!OV.soft)OV.pt=-1;
    OV.key=key;OV.t=now;UI.sk=[];
  }
  const inK=key?Math.min(1,(now-OV.t)/(OV.soft?.2:.32)):0,outK=OV.pt>=0?Math.min(1,(now-OV.pt)/(OV.pIn?.26:.24)):1;
  if(!key&&outK>=1)return;
  ovCanvas();
  if(key){const X=OV.ax;X.setTransform(GCS,0,0,GCS,0,0);X.clearRect(0,0,960,540);X.globalAlpha=1;ctx=X;try{fn()}finally{ctx=MAINCTX}}
  const W=cv.width,H=cv.height,M=MAINCTX;M.save();M.setTransform(1,0,0,1,0,0);
  if(OV.pt>=0&&outK<1){const e=1-outK;if(key){M.globalAlpha=e*e*(3-2*e);M.drawImage(OV.p,0,0)}else{const sy=Math.max(.02,e*e*(3-2*e)),hh=H*sy;M.globalAlpha=Math.min(1,e*1.5);M.drawImage(OV.p,0,(H-hh)/2-0,W,hh);M.globalAlpha=e;M.fillStyle='#bff4ff';M.fillRect(0,H/2-GCS,W,2*GCS)}}
  if(key){const e=1-Math.pow(1-inK,3);
    if(OV.soft){M.globalAlpha=e;M.setTransform(1,0,0,1,(1-e)*24*GCS,0);M.drawImage(OV.a,0,0)}
    else{const hh=H*Math.min(1,e*1.15),y0=(H-hh)/2;M.save();M.beginPath();M.rect(0,y0,W,hh);M.clip();M.globalAlpha=Math.min(1,e*1.6);
      if(inK<.35){for(let b=0;b<6;b++){const sy=H*b/6,sh=H/6,dx=(Math.random()-.5)*(1-inK/.35)*30*GCS;M.drawImage(OV.a,0,sy,W,sh,dx,sy,W,sh)}}else M.drawImage(OV.a,0,0);M.restore();
      if(inK<1){M.globalAlpha=(1-inK)*.9;M.fillStyle='#bff4ff';M.fillRect(0,y0-1.5*GCS,W,2*GCS);M.fillRect(0,y0+hh-.5*GCS,W,2*GCS)}}}
  M.restore();
}
/* corazones con latido al ganar o perder vida */
function hudHearts(p){
  const n=G.maxhp/2;UI.hpP=UI.hpP==null?p.hp:UI.hpP;UI.hpT=Math.max(0,(UI.hpT||0)-(UI.dt||.016));
  if(p.hp!==UI.hpP){UI.hpI=Math.floor(Math.max(0,Math.min(p.hp,UI.hpP)-.01)/2);UI.hpUp=p.hp>UI.hpP;UI.hpT=.45;UI.hpP=p.hp}
  if(n!==UI.hN){if(UI.hN!=null&&n>UI.hN){UI.hpI=n-1;UI.hpUp=true;UI.hpT=.6}UI.hN=n}
  for(let i=0;i<n;i++){const x=16+i*25,y=14,f=clamp((p.hp-i*2)/2,0,1);let s=1;
    if(UI.hpT>0&&(i===UI.hpI||(UI.hpUp&&Math.abs(i-UI.hpI)<=1))){const k=1-UI.hpT/.45;s=1+Math.sin(clamp(k,0,1)*PI)*(i===UI.hpI?.38:.14)*(UI.hpUp?1:.8)}
    if(f<.5&&p.hp>0&&p.hp<=2&&i===0)s*=1+.08*Math.sin(tt*9);
    if(s!==1){ctx.save();ctx.translate(x+9,y+8);ctx.scale(s,s);ctx.translate(-x-9,-y-8);heart(x,y,f);ctx.restore()}else heart(x,y,f)}
}
function render(){
  ctx=MAINCTX;const nowS=performance.now()/1000;UI.dt=Math.min(.1,nowS-(UI.lastNow||nowS));UI.lastNow=nowS;
  ctx.setTransform(GCS,0,0,GCS,0,0);ctx.clearRect(0,0,960,540);
  UI.btns=[];
  if(state==='title'){
    if(NEON.on&&!UI.panel){neonBg(true);drawNeonIntro();if(NEON.on){uiToastDraw();return}}
    neonBg(false);
    if(GLOK){if(UI.panel==='shop')drawShopScene3D();else drawTitle3D()}
    if(UI.panel==='shop')ovRun(drawShop,'shop|');
    else{drawTitle();ovRun(titlePanel,'title|'+(UI.panel||'')+(UI.introDone?'':'~'))}
    netAfter();ptDraw();uiToastDraw();return;
  }
  neonBg(false);
  if(state==='victory'){drawVictory();return}
  if(!GLOK){ctx.fillStyle='#10081f';ctx.fillRect(0,0,960,540);txt('Tu navegador no pudo iniciar WebGL.',480,250,22,'#ff7a9a','center');txt('Prueba con Chrome, Edge o Firefox actualizados.',480,290,16,'#fff','center');return}
  if(UI.panel==='shop'&&state!=='play'&&state!=='cine'){drawShopScene3D();ovRun(drawShop,'shop|');uiToastDraw();return}
  const m3=state==='map'&&map3dOk();if(state!=='map')MAP3.open=false;
  if(m3)drawMap3D();else drawWorld3D();
  if(state==='cine'){drawScreenFx();drawCine();ptDraw();uiToastDraw();return}
  if(state==='photo'){drawPhoto();uiToastDraw();return}
  if(!m3){drawFloats2D();drawScreenFx();drawHUD()}
  if(state==='play')hudBtns();
  const ovf={map:m3?drawMap3DUI:drawMapScreen,clear:drawClear,over:drawOver,pause:drawPause}[state]||null;
  ovRun(ovf,state+'|'+(UI.panel||'')+'#'+(UI.panel==='inv'?UI.avTab|0:''));
  ptDraw();uiToastDraw();
}

/* ============================ PROGRESO, TIENDA Y OPCIONES ============================ */
const SKINS={
 azul:{n:'Clásico',d:'Armadura azul de ingeniero, escudo con engranaje.',tun:'#2f6fdb',arm:'#3a78e0',cloth:'#22304a',acc:'#ff9a2e',metal:'#b8c2d0',visor:'#0e1622',cost:0,sw:'steel',sh:{f1:'#2f6fdb',f2:'#e8e0cc',trim:'#d9b54a',em:'gear',ec:'#ffffff'}},
 rojo:{n:'Carmesí',d:'Armadura roja, capa carmesí y escudo de llama.',tun:'#c0392b',arm:'#c8402e',cloth:'#3a1a18',acc:'#ffd84a',metal:'#d8c8a0',visor:'#1a0a08',cost:300,cape:'#8a1a1a',ctrim:'#ffd84a',sw:'gold',sh:{f1:'#a82a20',f2:'#2a1010',trim:'#ffd84a',em:'flame',ec:'#ffd84a'}},
 bosque:{n:'Guardabosque',d:'Verde bosque con capa de cazador.',tun:'#2e9e4a',arm:'#4a8a3a',cloth:'#3a2a18',acc:'#f0e0a0',metal:'#a89878',visor:'#101a0c',cost:300,cape:'#2e4a22',ctrim:'#c8a860',sw:'steel',sh:{f1:'#3a6a2a',f2:'#6a4a28',trim:'#c8a860',em:'leaf',ec:'#f0e0a0'}},
 sombra:{n:'Sombra',d:'Negro absoluto, visor y runas rojas.',tun:'#26263a',arm:'#22222c',cloth:'#141418',acc:'#ff3b5c',metal:'#4a4a58',visor:'#2a0008',glow:'#ff2a4a',cost:500,em:.6,cape:'#121218',ctrim:'#ff3b5c',sw:'obsidian',sh:{f1:'#18181e',f2:'#2a1018',trim:'#ff3b5c',em:'moon',ec:'#ff3b5c'}},
 neon:{n:'Neón Dev',d:'Líneas de energía y visor luminoso de programador.',tun:'#12302c',arm:'#16302e',cloth:'#0a1414',acc:'#2cf2a3',metal:'#3a5a58',visor:'#04221a',glow:'#2cf2a3',cost:650,em:1,hat:'visor',sw:'neon',sh:{f1:'#0c1c1a',f2:'#102a26',trim:'#2cf2a3',em:'circuit',ec:'#2cf2a3'}},
 oro:{n:'Inversionista',d:'Armadura dorada, corona y capa púrpura.',tun:'#e8c04a',arm:'#e8b840',cloth:'#2a1a40',acc:'#7a3ad0',metal:'#fff0b0',visor:'#1a1020',gloss:.75,cost:900,em:.2,hat:'crown',cape:'#3a1a5a',ctrim:'#ffd84a',sw:'gold',sh:{f1:'#e8c04a',f2:'#3a1a5a',trim:'#fff0a0',em:'coin',ec:'#3a1a5a'}},
 astral:{n:'Ingeniero Estelar',d:'Aureola, capa de galaxia y espada de cristal.',tun:'#6a3acf',arm:'#5a3ac0',cloth:'#1a1040',acc:'#7dffea',metal:'#c8c0ff',visor:'#0a1830',glow:'#7dffea',cost:1200,em:.7,hat:'halo',trail:1,cape:'galaxy',ctrim:'#7dffea',sw:'crystal',sh:{f1:'#1a1050',f2:'#3a2a90',trim:'#7dffea',em:'star',ec:'#7dffea'}},
 hacker:{n:'Hacker Ético',d:'Recompensa de misión: «Bugs en el bosque».',tun:'#1a2a20',arm:'#1c2a22',cloth:'#0a120c',acc:'#3cff7a',metal:'#2a4a32',visor:'#022a0c',glow:'#3cff7a',cost:0,quest:'Bugs en el bosque',em:.9,hat:'visor',sw:'neon',swc:'#3cff7a',sh:{f1:'#0a140c',f2:'#122a18',trim:'#3cff7a',em:'code',ec:'#3cff7a'}},
 aurora:{n:'Aurora',d:'Recompensa de misión: «Silenciar la duda».',tun:'#e8f4f8',arm:'#e6f2f6',cloth:'#2a6a7a',acc:'#7affd8',metal:'#bfe8f0',visor:'#0a3040',glow:'#7affd8',cost:0,quest:'Silenciar la duda',em:.5,cape:'aurora',ctrim:'#7affd8',sw:'crystal',swc:'#7affd8',sh:{f1:'#dff2f6',f2:'#2a7a8a',trim:'#7affd8',em:'wave',ec:'#2a7a8a'}},
 brasa:{n:'Guardiana de Brasas',d:'Armadura de pizarra con circuitos de brasa, visor de brasa y capa de viaje.',tun:'#2a2622',arm:'#2c2824',cloth:'#3a2418',acc:'#ff7a2a',metal:'#5a4a3e',visor:'#1a0a04',glow:'#ff6a1a',em:.85,cost:600,hat:'visor',cape:'#3a2418',ctrim:'#ff7a2a',sw:'obsidian',swc:'#ff8a3a',sh:{f1:'#24201c',f2:'#3a2418',trim:'#ff7a2a',em:'circuit',ec:'#ff7a2a'}},
 musgo:{n:'Exploradora del Bosque',d:'Piedra y musgo con runas cian que se encienden.',tun:'#4a5a3a',arm:'#4e5e3c',cloth:'#2a3a22',acc:'#7fe8ff',metal:'#8a8a78',visor:'#0a1a14',glow:'#5ae8ff',em:.7,cost:550,cape:'#2e4a26',ctrim:'#7fe8ff',sw:'crystal',swc:'#7fe8ff',sh:{f1:'#3a4a2e',f2:'#6a6a58',trim:'#7fe8ff',em:'leaf',ec:'#7fe8ff'}},
 ruinas:{n:'Arquitecta de las Ruinas',d:'Marfil antiguo con glifos ámbar del Sistema Antiguo.',tun:'#d8ceb4',arm:'#d6ccb0',cloth:'#5a3a24',acc:'#ffb84a',metal:'#e8dcc0',visor:'#2a1a0a',glow:'#ffb84a',em:.6,cost:750,cape:'#6a4a2a',ctrim:'#ffb84a',sw:'gold',swc:'#ffe2a0',sh:{f1:'#d8ceb4',f2:'#6a4a2a',trim:'#ffb84a',em:'gear',ec:'#6a4a2a'}},
 eterno:{n:'Guardián de la Senda',d:'El protagonista: casco perla con engranaje dorado, túnica negra y blanca y fragmentos de energía.',eter:1,tun:'#dcdce6',arm:'#e2e2ea',cloth:'#141218',acc:'#ffc84a',dark:'#0c0b10',metal:'#d6a648',visor:'#0c0b10',glow:'#ffc23a',em:.55,gloss:.4,cost:0,sw:'gold',sh:{f1:'#141218',f2:'#e6e6ee',trim:'#ffc84a',em:'gear',ec:'#ffc84a'}},
 leyenda:{n:'Leyenda',d:'Recompensa de misión: «El cofre del legado».',tun:'#f4ead2',arm:'#f2e6c8',cloth:'#6a1a28',acc:'#ffd84a',metal:'#ffe9a0',visor:'#2a1a08',glow:'#ffd84a',gloss:.6,cost:0,quest:'El cofre del legado',em:.5,hat:'halo',cape:'#c02040',ctrim:'#ffd84a',sw:'gold',swc:'#fff2a0',sh:{f1:'#f4ead2',f2:'#c02040',trim:'#ffd84a',em:'sun',ec:'#ffd84a'}}
};
const UPS=[
 {id:'vida',n:'Corazón extra',d:'+1 corazón de vida máxima',max:5,cost:[200,350,550,800,1100]},
 {id:'filo',n:'Espada afilada',d:'+25% de daño de espada',max:5,cost:[150,260,420,650,950]},
 {id:'energia',n:'Mente rápida',d:'Recuperas energía más rápido',max:5,cost:[120,220,360,540,780]},
 {id:'vel',n:'Botas veloces',d:'+5% de velocidad al caminar',max:4,cost:[150,300,500,800]},
 {id:'innov',n:'Chispa creativa',d:'La Innovación (R) cuesta menos',max:4,cost:[180,320,520,780]}
];
const SVK='senda_3d_v3';
let SV={gold:0,skins:['azul','eterno'],skin:'eterno',up:{vida:0,filo:0,energia:0,vel:0,innov:0},opt:{mus:.7,sfx:.9,cam:1,fx:true,shake:true,q:'auto',camMode:'cine'},slot:null,oslots:[]};
function loadSV(){
  try{
    let raw=localStorage.getItem(SVK),old=false;if(!raw){raw=localStorage.getItem('senda_3d_v2');old=!!raw}
    const s=JSON.parse(raw||'null');if(!s)return;if(old)s.slot=null;
    SV.gold=Math.max(0,+s.gold||0);
    if(Array.isArray(s.skins))SV.skins=s.skins.filter(k=>SKINS[k]);
    if(!SV.skins.includes('azul'))SV.skins.unshift('azul');
    SV.skin=(SKINS[s.skin]&&SV.skins.includes(s.skin))?s.skin:'azul';
    Object.assign(SV.up,s.up||{});Object.assign(SV.opt,s.opt||{});
    SV.slot=(s.slot&&typeof s.slot.lvl==='number'&&LV[s.slot.lvl])?s.slot:null;
    for(const k of ['ach','st','wpn','coop','padMap','vozHeroe'])if(s[k]!=null)SV[k]=s[k];
    SV.oslots=Array.isArray(s.oslots)?s.oslots.filter(o=>o&&typeof o==='object'&&typeof o.gid==='string'&&typeof o.prog==='number'&&typeof o.lvl==='number'&&LV[o.lvl]).slice(0,5):[];
    /* el Guardián de la Senda es el protagonista: se añade y se equipa una vez */
    if(!SV.skins.includes('eterno'))SV.skins.push('eterno');if(!s.eterMig){SV.skin='eterno';SV.eterMig=1}else SV.eterMig=1;
  }catch(e){}
}
function saveSV(){try{localStorage.setItem(SVK,JSON.stringify(SV))}catch(e){}}
loadSV();fit();
initRender();if(GLOK){hwApply();applyQuality()}
const upLv=id=>SV.up[id]|0;
function earn(n){SV.gold+=Math.round(n*(blessK('curio')?1.5:1))}
function buyUp(u){
  const l=upLv(u.id);if(l>=u.max)return 'max';
  const c=u.cost[l];if(SV.gold<c)return 'poco';
  SV.gold-=c;SV.up[u.id]=l+1;
  if(u.id==='vida'&&G){G.maxhp+=2;G.hp+=2;if(G.p&&!G.p.dead)G.p.hp=Math.min(G.maxhp,G.p.hp+2)}
  saveSV();return 'ok';
}
function buySkin(k){
  const s=SKINS[k];if(SV.skins.includes(k)){SV.skin=k;saveSV();return 'equip'}
  if(s.quest)return 'quest';
  if(SV.gold<s.cost)return 'poco';
  SV.gold-=s.cost;SV.skins.push(k);SV.skin=k;saveSV();return 'ok';
}
function saveGame(){
  if(!G)return false;
  if(ptOn()||G.grp)return ptSave();
  SV.slot=slotData();
  saveSV();return true;
}
function slotData(){
  return {dif:DIF,lvl:G.lvl,score:G.L.world?G.score:G.lvScore,capital:G.L.world?G.capital:G.lvCap,hc:G.hc||0,hp:G.L.world?G.p.hp:G.hp,name:NAME,t:Date.now(),world:true,prog:G.prog||0,done:G.done||[],qs:G.qs||{},wpos:G.wpos||null,tod:G.tod==null?.1:G.tod,reg:G.regSeen||{},av:G.av||null,ev:G.ev||{},wv:3,wsc:WSC};
}
function loadGame(){
  const s=SV.slot;if(!s)return false;
  gFromSlot(s);
  enterWorld(s.wpos?{}:{at:Math.min(G.prog,LV.length-1)});return true;
}
function gFromSlot(s){
  if(s.wpos){const from=s.wsc||(s.wv===2?1.4:1);if(from!==WSC){s.wpos={x:s.wpos.x*WSC/from,y:s.wpos.y*WSC/from};s.wsc=WSC;s.wv=3}}
  NAME=s.name||NAME;setDif(s.dif||'normal');
  G={lvl:s.lvl,score:s.score,capital:s.capital,hc:s.hc||0,maxhp:12,hp:s.hp||99,dispScore:s.score,vt:0,lvScore:s.score,lvCap:s.capital,
    prog:s.world?s.prog:s.lvl,done:s.world?(s.done||[]):Array.from({length:s.lvl},()=>true),qs:s.qs||{},wpos:s.wpos||null,tod:s.tod==null?.1:s.tod,regSeen:s.reg||{},av:s.av||null,ev:s.ev||{}};
}
function applyVol(){
  if(!A.ctx)return;
  A.mus.gain.value=SV.opt.mus*0.7;A.sfx.gain.value=SV.opt.sfx*0.9;
}
function skinFx(){
  const k=SKINS[SV.skin];
  if(k&&k.trail&&G.p.moving&&Math.random()<.6)part(G.p.x,G.p.y,Math.random()<.5?'#7dffea':'#ffe27a',24);
}
/* "FAHHH": imitación sintetizada (voz con formantes), no es el audio original del meme */
const FAHH_K=0.5;
function fahh(c,t,d){
  const out=c.createGain();out.gain.value=FAHH_K;out.connect(d);
  nz(t,0.14,0.5,out,5200,2600);
  const o=c.createOscillator();o.type='sawtooth';
  o.frequency.setValueAtTime(300,t+0.06);
  o.frequency.exponentialRampToValueAtTime(470,t+0.28);
  o.frequency.exponentialRampToValueAtTime(380,t+1.3);
  const lfo=c.createOscillator(),lg=c.createGain();lfo.frequency.value=5.5;lg.gain.value=9;lfo.connect(lg);lg.connect(o.frequency);
  const g=c.createGain();
  g.gain.setValueAtTime(0.0001,t+0.05);g.gain.linearRampToValueAtTime(1,t+0.14);
  g.gain.setValueAtTime(1,t+0.85);g.gain.exponentialRampToValueAtTime(0.0001,t+1.35);
  o.connect(g);
  for(const F of [[800,6,2.4],[1200,8,1.6],[2800,10,.9]]){
    const b=c.createBiquadFilter();b.type='bandpass';b.frequency.value=F[0];b.Q.value=F[1];
    const bg=c.createGain();bg.gain.value=F[2];g.connect(b);b.connect(bg);bg.connect(out);
  }
  o.start(t+0.05);lfo.start(t+0.05);o.stop(t+1.4);lfo.stop(t+1.4);
}

/* ============================ INTERFAZ: BOTONES Y MENÚS ============================ */
const UI={panel:null,btns:[],sel:0,mx:-1,my:-1,tab:0,msg:'',msgT:0,prev:'azul'};
function uiOpen(p){UI.panel=p;UI.sel=0;UI.tab=0;UI.prev=SV.skin;sfx('select')}
function uiToast(s,t){if(UI.msg!==s||UI.msgT<=0)UI.msgA=0;UI.msg=s;UI.msgT=t||2.4}
function uiBtn(label,x,y,w,h,fn,o){
  o=o||{};const i=UI.btns.length,sel=!o.off&&UI.sel===i;
  UI.btns.push({x,y,w,h,fn,adj:o.adj,off:!!o.off});
  if(o.hidden)return sel;
  const sk=UI.sk||(UI.sk=[]);sk[i]=(sk[i]||0)+((sel?1:0)-(sk[i]||0))*Math.min(1,(UI.dt||.016)*15);const s=sk[i];
  const age=(UI.lastNow||0)-(OV.t||0),ek=OV.key?clamp((age-Math.min(i,14)*.026)/.28,0,1):1,e=1-Math.pow(1-ek,3);
  ctx.save();if(e<1){ctx.globalAlpha*=e;ctx.translate(-(1-e)*46,0)}
  const cc=Math.min(10,h*.32),mx=(a,b)=>a+(b-a)*s;ctx.translate(s*4,0);
  chPath(x,y,w,h,cc);
  if(o.off)ctx.fillStyle='rgba(30,32,40,.75)';else{const g=ctx.createLinearGradient(x,0,x+w,0);g.addColorStop(0,'rgba('+(mx(10,30)|0)+','+(mx(16,120)|0)+','+(mx(34,190)|0)+','+mx(.82,.95)+')');g.addColorStop(1,'rgba('+(mx(8,70)|0)+','+(mx(12,40)|0)+','+(mx(28,150)|0)+','+mx(.82,.92)+')');ctx.fillStyle=g}
  ctx.fill();chPath(x,y,w,h,cc);ctx.strokeStyle=o.off?'#444':'rgba(90,216,255,'+(.32+.6*s)+')';ctx.lineWidth=1.2+s;ctx.stroke();
  if(!o.off&&s>.02){ctx.save();chPath(x,y,w,h,cc);ctx.clip();ctx.fillStyle='rgba(255,179,71,'+s+')';ctx.fillRect(x,y,4*s,h);
    const sx=x-60+(((UI.lastNow||0)*.7)%1.4)*(w+120)/1.0,sg=ctx.createLinearGradient(sx,0,sx+70,0);sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(255,255,255,'+(.16*s)+')');sg.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=sg;ctx.fillRect(x,y,w,h);ctx.restore();
    ctx.fillStyle='rgba(255,179,71,'+s+')';ctx.beginPath();ctx.moveTo(x-12+s*4,y+h/2-5);ctx.lineTo(x-4+s*4,y+h/2);ctx.lineTo(x-12+s*4,y+h/2+5);ctx.fill()}
  if(o.draw)o.draw(x,y,w,h,sel);
  else if(label)txt(label,x+w/2,y+h/2+1,o.sz||16,o.off?'#888':s>.5?'#fff':'#dfe6ff','center');
  ctx.restore();
  return sel;
}
function uiHit(){
  for(let i=UI.btns.length-1;i>=0;i--){const b=UI.btns[i];if(!b.off&&UI.mx>=b.x&&UI.mx<=b.x+b.w&&UI.my>=b.y&&UI.my<=b.y+b.h)return i}
  return -1;
}
function uiPos(e){const r=document.getElementById('stage').getBoundingClientRect();UI.mx=(e.clientX-r.left)/r.width*960;UI.my=(e.clientY-r.top)/r.height*540}
(function(){
  const st=document.getElementById('stage');
  st.addEventListener('mousemove',e=>{
    uiPos(e);const i=uiHit();if(i>=0)UI.sel=i;
    st.style.cursor=i>=0?'pointer':(state==='play'?'grab':'default');
  });
  st.addEventListener('click',e=>{
    initAudio();uiPos(e);const i=uiHit();
    if(i>=0){const b=UI.btns[i];UI.sel=i;sfx('select');if(b.fn)b.fn()}
  });
})();
function uiKeys(){
  const n=UI.btns.length;if(!n)return;
  const ok=i=>!UI.btns[i].off;
  UI.sel=clamp(UI.sel,0,n-1);
  const mv=d=>{for(let k=1;k<=n;k++){const j=(UI.sel+d*k+n*k)%n;if(ok(j)){UI.sel=j;sfx('select');return}}};
  if(pr('ArrowDown','KeyS'))mv(1);
  if(pr('ArrowUp','KeyW'))mv(-1);
  const b=UI.btns[UI.sel];
  if(b&&b.adj){if(pr('ArrowLeft','KeyA')){b.adj(-1);sfx('select')}if(pr('ArrowRight','KeyD')){b.adj(1);sfx('select')}}
  if(b&&!b.off&&pr('Enter','Space')){sfx('select');if(b.fn)b.fn()}
}
function uiBack(){
  if(UI.panel)uiOpen(null);
  else if(state==='pause')state='play';
}
function uiUpdate(){
  if(state==='title'&&NEON.on&&!UI.panel){netInput();return}
  if(state==='title'&&!UI.panel&&!UI.introDone){for(const kk in press)if(press[kk]){UI.introDone=true;sfx('select');for(const k3 in press)press[k3]=false;return}}
  if(UI.panel==='name'){
    if(pr('Enter')&&NAME.trim())startNew();
    if(pr('Escape'))uiOpen(null);
    return;
  }
  if(UI.cal){if(pr('Escape')){UI.cal=null;sfx('select')}return}
  if(UI.remap){if(pr('Escape')){UI.remap=null;sfx('select')}return}
  if(UI.panel==='dif'&&pr('Escape')){uiOpen('name');return}
  if(pr('Escape')||(pr('KeyP')&&state==='pause')){uiBack();return}
  if(UI.panel==='shop'){
    if(pr('KeyQ')){UI.tab=(UI.tab+2)%3;UI.sel=3;sfx('select')}
    if(pr('KeyE')){UI.tab=(UI.tab+1)%3;UI.sel=3;sfx('select')}
  }
  uiKeys();
}
function startNew(){NAME=NAME.trim()||'INGENIERO';uiOpen('dif');UI.sel=Math.max(0,DIFK.indexOf((SV.opt&&SV.opt.dif)||'normal'))}
function startWithDif(k){setDif(k);SV.opt.dif=k;saveSV();UI.panel=null;sfx('select');newGame()}
function drawDif(){
  dim();panel(170,64,620,412);
  txt('ELIGE LA DIFICULTAD',480,100,24,'#ffd84a','center',true,FSER);
  DIFK.forEach((k,i)=>{const d=DIFS[k];
    uiBtn('',200,122+i*72,560,64,()=>uiGo(()=>startWithDif(k),'PREPARANDO TU AVENTURA'),{draw:(x,y,w,h,sel)=>{
      txt(d.n,x+16,y+22,19,d.c,'left',true);
      const words=d.d.split(' ');let l1='',l2='';for(const wd of words){if((l1+' '+wd).length<=62&&!l2)l1+=(l1?' ':'')+wd;else l2+=(l2?' ':'')+wd}
      txt(l1,x+16,y+(l2?38:44),12,sel?'#fff':'#cfd8ff','left');
      if(l2)txt(l2,x+16,y+h-13,12,sel?'#fff':'#cfd8ff','left');
    }})});
  uiBtn('VOLVER  [ESC]',320,418,320,40,()=>uiOpen('name'));
  txt('↑ ↓ para elegir · ENTER para comenzar',480,468,11,'#9bb','center');
}
function loadAndStart(){UI.panel=null;loadGame()}
function dim(){const g=ctx.createRadialGradient(480,270,80,480,270,620);g.addColorStop(0,'rgba(6,10,26,.62)');g.addColorStop(1,'rgba(2,3,10,.88)');ctx.fillStyle=g;ctx.fillRect(0,0,960,540);ctx.fillStyle='rgba(90,216,255,.035)';for(let y=0;y<540;y+=4)ctx.fillRect(0,y,960,1)}
function uiToastDraw(){
  fadeDraw();achDraw();
  if(UI.msgT<=0)return;
  UI.msgA=Math.min(1,(UI.msgA||0)+(UI.dt||.016)*5);const ea=1-Math.pow(1-UI.msgA,3),a=Math.min(ea,UI.msgT*2.5),y=((state==='play')?168:508)+(1-ea)*(state==='play'?-14:14);
  ctx.font='bold 15px "Courier New",monospace';const w=ctx.measureText(UI.msg).width+36;
  ctx.globalAlpha=a;ctx.fillStyle='rgba(10,8,30,.9)';ctx.fillRect(480-w/2,y-16,w,32);
  ctx.strokeStyle='#7dffb0';ctx.lineWidth=2;ctx.strokeRect(480-w/2+1,y-15,w-2,30);
  txt(UI.msg,480,y+1,15,'#fff','center');ctx.globalAlpha=1;
}
/* ---------- filas de configuración ---------- */
function uiRow(label,val,y,fn,adj,h){
  h=h||34;const fs=h<30?13:15;
  uiBtn('',280,y,400,h,fn,{adj,draw:(x,yy,w,hh,sel)=>{
    txt(label,x+14,yy+hh/2+1,fs,sel?'#fff':'#dfe6ff');
    txt((sel?'‹ ':'')+val+(sel?' ›':''),x+w-14,yy+hh/2+1,fs,'#ffe27a','right');
  }});
}
const pct=v=>Math.round(v*100)+'%';
const QN={auto:'AUTOMÁTICA',ultra:'ULTRA (MÁXIMA)',alta:'ALTA',media:'MEDIA',baja:'BAJA'},QK=['auto','ultra','alta','media','baja'];
function cycQ(v){const o=SV.opt,i=QK.indexOf(o.q||'auto');o.q=QK[(i+(v||1)+QK.length)%QK.length];QL.lvl=HW.tier||'alta';QL.ban={};QL.rs=1;QL.warm=0;fit();applyQuality();saveSV()}
function drawSettings(){
  dim();panel(240,30,480,500);
  txt('CONFIGURACIÓN',480,54,22,'#ffd84a','center',true,FSER);
  const o=SV.opt,st=(k,d,mn,mx)=>v=>{o[k]=clamp(Math.round((o[k]+v*d)*100)/100,mn,mx);applyVol();saveSV()};
  const cyc=(k,d,mn,mx)=>()=>{o[k]=o[k]+d>mx+.001?mn:Math.round((o[k]+d)*100)/100;applyVol();saveSV()};
  const tg=k=>()=>{o[k]=!o[k];saveSV()};
  const vt=()=>{o.voz=o.voz===false;saveSV();if(o.voz===false)voxStop();else voxSay('Así sonarán las voces de las escenas.','N')};
  const vh=d=>{const L=['auto','f','m'];SV.vozHeroe=L[(L.indexOf(SV.vozHeroe||'auto')+(d||1)+3)%3];saveSV();voxSay('Esta es mi voz.','N')};
  const esc=d=>{const L=['auto','nativo','rend'];o.esc=L[(L.indexOf(escMode())+(d||1)+3)%3];QL.cool=0;QL.win.length=0;if(o.esc==='auto')QL.rs=Math.min(QL.rs,QL.max);saveSV()};
  const cm=()=>{o.camMode=o.camMode==='clasica'?'cine':'clasica';saveSV()};
  const R=[
    ['Música',pct(o.mus),cyc('mus',.1,0,1),st('mus',.1,0,1)],
    ['Efectos de sonido',pct(o.sfx),cyc('sfx',.1,0,1),st('sfx',.1,0,1)],
    ['Sonido general',A.on?'ACTIVADO':'SILENCIADO',toggleMute,toggleMute],
    ['Sensibilidad de cámara',o.cam.toFixed(2)+'x',cyc('cam',.25,.5,2),st('cam',.25,.5,2)],
    ['Efectos visuales (viñeta, partículas)',o.fx?'SÍ':'NO',tg('fx'),tg('fx')],
    ['Sacudida de pantalla',o.shake?'SÍ':'NO',tg('shake'),tg('shake')],
    ['Desenfoque de movimiento',['NO','SUAVE','FUERTE'][o.mb|0],()=>{o.mb=((o.mb|0)+1)%3;saveSV()},v=>{o.mb=((o.mb|0)+(v||1)+3)%3;saveSV()}],
    ['Calidad gráfica',(o.q||'auto')==='auto'?'AUTOMÁTICA · '+(QN[QL.lvl]||QL.lvl).replace(' (MÁXIMA)',''):QN[o.q],()=>cycQ(1),v=>cycQ(v)],
    ['Escalado de resolución',escName(),()=>esc(1),v=>esc(v)],
    ['Cámara',o.camMode==='clasica'?'CLÁSICA (CENITAL)':'CINEMÁTICA (3ª PERSONA)',cm,cm],
    ['Controles táctiles',tchName(),()=>tchCycle(1),v=>tchCycle(v)],
    ['Avance automático de diálogos',o.autoAv?'SÍ':'NO',tg('autoAv'),tg('autoAv')],
    ['Voces en las escenas',o.voz===false?'NO':'SÍ',vt,vt],
    ['Voz del protagonista',{auto:'AUTOMÁTICA',f:'FEMENINA',m:'MASCULINA'}[SV.vozHeroe||'auto'],()=>vh(1),v=>vh(v)]];
  R.forEach((r,i)=>uiRow(r[0],r[1],68+i*26,r[2],r[3],24));
  uiBtn('VOLVER  [ESC]',250,458,220,30,()=>uiOpen(null),{sz:13});uiBtn('ESTUDIO DE VOCES',490,458,220,30,()=>uiOpen('studio'),{sz:13});
  const rn=R[UI.sel]&&R[UI.sel][0],sel=rn==='Escalado de resolución'?'Inteligente: ajusta la resolución interna para mantener la fluidez y la reescala con nitidez.':rn==='Controles táctiles'?'Táctiles: solo se muestran si no usas teclado ni mando.':rn==='Desenfoque de movimiento'?'Difumina al girar la cámara rápido. Necesita calidad Media o superior.':null;
  txt(sel||(VOX.ready?'Voz: '+(VOX.voices[0].name)+' · iPad: Ajustes › Accesibilidad › Contenido leído › Voces › descarga una voz «Mejorada»':'Usa ↑ ↓ para elegir y ← → para cambiar'),480,504,10,'#9bb','center');
}
function drawConfirm(){
  dim();panel(200,160,560,230);
  txt('¿SALIR AL MENÚ DE INICIO?',480,198,22,'#ffd84a','center');
  txt('El progreso no guardado se perderá.',480,234,14,'#fff','center');
  uiBtn('GUARDAR Y SALIR',224,266,250,42,()=>{saveGame();toTitle()});
  uiBtn('SALIR SIN GUARDAR',486,266,250,42,()=>toTitle());
  uiBtn('CANCELAR',344,320,272,42,()=>uiOpen(null));
}
function drawName(){
  dim();panel(200,140,560,250);
  txt('¿CÓMO TE LLAMAS, INGENIERO?',480,182,22,'#ffd84a','center');
  txt(NAME+(((tt*2)|0)%2?'_':' '),480,240,34,'#fff','center');
  txt('Escribe tu nombre (máx. 12 letras) y pulsa ENTER',480,288,13,'#9bb','center');
  uiBtn('COMENZAR AVENTURA',224,318,290,42,startNew,{off:!NAME.trim()});
  uiBtn('VOLVER',526,318,210,42,()=>uiOpen(null));
}
function drawPause(){
  dim();
  if(UI.panel==='settings')return drawSettings();
  if(UI.panel==='confirm')return drawConfirm();
  if(UI.panel==='ach')return drawAch();
  if(UI.panel==='firma')return drawFirma();
  if(UI.panel==='arsenal')return drawArsenal();
  if(UI.panel==='mando')return drawMando();
  if(UI.panel==='online')return drawOnline();
  if(UI.panel==='party')return drawParty();
  if(UI.panel==='oslots')return drawOSlots();
  if(UI.panel==='touchask')return drawTouchAsk();
  if(UI.panel==='studio')return drawStudio();
  if(UI.panel==='inv')return drawInv();
  txt('PAUSA',480,56,32,'#ffd84a','center');if(PAUSEWHY)txt('Pausado por: '+PAUSEWHY,944,524,10,'rgba(200,215,255,.6)','right',false);
  const it=[['CONTINUAR  [P]',()=>{state='play'}],['GUARDAR PARTIDA',()=>{saveGame();sfx('coin');uiToast('Partida guardada')}],['INVENTARIO  [U]',()=>{uiOpen('inv');UI.avTab=0}],['MODO FOTO  [O]',()=>{state='play';if(!photoStart())uiToast('Espera a que el héroe esté quieto')}],
    ['ARSENAL  (1-4)',()=>uiOpen('arsenal')],['MANDO Y COOPERATIVO',()=>uiOpen('mando')],['MODO ONLINE'+(OL.sala?'  · '+(OL.sala===OL_PUB?'PLAZA':OL.sala.toUpperCase()):''),olOpen],['ESTUDIO DE VOCES',()=>uiOpen('studio')],['LOGROS  '+achN()+'/'+ACH.length,()=>uiOpen('ach')],['FIRMA DEL CREADOR',()=>uiOpen('firma')],['CONFIGURACIÓN',()=>uiOpen('settings')],['TIENDA Y CASILLERO',()=>uiOpen('shop')],['SALIR AL MENÚ',()=>uiOpen('confirm')]];
  if(ptCanReturn())it.push(['VOLVER AL VALLE CON EL GRUPO',()=>{ptReq('vv');UI.panel=null;state='play'}]);
  if(!G.L.world&&!ptOn())it.push(['VOLVER AL VALLE',()=>{G.score=G.lvScore;G.capital=G.lvCap;G.hp=Math.max(G.hp,G.p.hp);enterWorld({at:G.lvl})}]);
  it.forEach((b,k)=>uiBtn(b[0],320,76+k*30,320,26,b[1],{sz:13}));
  txt(G.L.world?'Guardar conserva tu progreso en el valle':'Guardar conserva el capítulo y el valle',480,518,12,'#9bb','center');
}
function hudBtns(){
  txt('ORO '+SV.gold,944,114,12,'#ffd84a','right');
  if(G.bless&&!G.L.world)txt('BENDICIÓN · '+G.bless.t,944,OL.sala?150:132,11,'#ffe9a0','right',false);
  coHUD();wtDraw();tchDraw();
}

/* ============================ TIENDA Y CASILLERO ============================ */
let SKINOV=null;
function shopUp(u){
  const r=buyUp(u);
  if(r==='ok'){sfx('buy');uiToast('¡'+u.n+' mejorada a nivel '+upLv(u.id)+'!')}
  else if(r==='max'){sfx('deny');uiToast('Ya está al máximo')}
  else{sfx('deny');uiToast('Te falta oro')}
}
function shopSkin(k){
  const r=buySkin(k);
  if(r==='ok'){sfx('buy');uiToast('¡Compraste y equipaste '+SKINS[k].n+'!')}
  else if(r==='equip'){sfx('equip');uiToast('Equipada: '+SKINS[k].n)}
  else if(r==='quest'){sfx('deny');uiToast('Se desbloquea con la misión «'+SKINS[k].quest+'»',3)}
  else{sfx('deny');uiToast('Te falta oro')}
}
function pips(x,y,n,max){
  for(let i=0;i<max;i++){ctx.fillStyle=i<n?'#ffd84a':'#3a3560';ctx.beginPath();ctx.arc(x+i*16,y,5,0,PI*2);ctx.fill();ctx.strokeStyle='#000';ctx.lineWidth=1;ctx.stroke()}
}
function drawShop(){
  ctx.setTransform(GCS,0,0,GCS,0,0);
  const g=ctx.createLinearGradient(0,0,620,0);
  g.addColorStop(0,'rgba(6,4,22,.94)');g.addColorStop(.88,'rgba(6,4,22,.88)');g.addColorStop(1,'rgba(6,4,22,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,620,540);
  txt('TIENDA Y CASILLERO',40,38,22,'#ffd84a');
  txt('ORO  '+SV.gold,560,38,20,'#ffe27a','right');
  ['MEJORAS','SKINS','CASILLERO'].forEach((s,i)=>
    uiBtn((UI.tab===i?'▶ ':'')+s,40+i*174,62,166,34,()=>{UI.tab=i;UI.sel=3},{sz:14}));
  if(UI.tab===0)UI.prev=SV.skin;
  const y0=108,st=58;
  if(UI.tab===0){
    UPS.forEach((u,i)=>{
      const l=upLv(u.id),mx=l>=u.max,c=mx?0:u.cost[l];
      uiBtn('',40,y0+i*st,520,54,()=>shopUp(u),{draw:(x,y,w,h)=>{
        txt(u.n,x+12,y+19,16,'#fff');txt(u.d,x+12,y+39,11,'#a9b4e8');
        pips(x+w-232,y+h/2,l,u.max);
        if(mx)txt('MÁX',x+w-12,y+h/2,15,'#7dffb0','right');
        else txt('$'+c,x+w-12,y+h/2,16,SV.gold>=c?'#7dffb0':'#ff7a9a','right');
      }});
    });
  }else{
    const ids=Object.keys(SKINS).filter(k=>UI.tab===1||SV.skins.includes(k)),st2=ids.length>10?32:ids.length>7?41:st,bh=st2-4;
    ids.forEach((k,i)=>{
      const s=SKINS[k],own=SV.skins.includes(k),eq=SV.skin===k;
      uiBtn('',40,y0+i*st2,520,bh,()=>shopSkin(k),{draw:(x,y,w,h,sel)=>{if(h<50){
        if(sel)UI.prev=k;ctx.fillStyle=s.arm||s.tun;ctx.fillRect(x+12,y+7,14,h-14);ctx.fillStyle=s.acc;ctx.fillRect(x+12,y+h/2,14,4);
        txt(s.n,x+38,y+h/2-6,14,'#fff');txt(s.d,x+38,y+h/2+9,10,'#a9b4e8');
        if(eq)txt('EQUIPADA ✓',x+w-12,y+h/2,13,'#7dffb0','right');else if(own)txt(UI.tab===2?'EQUIPAR':'TUYA',x+w-12,y+h/2,13,'#ffe27a','right');
        else if(s.quest)txt('MISIÓN',x+w-12,y+h/2,13,'#9fd8ff','right');else txt('$'+s.cost,x+w-12,y+h/2,14,SV.gold>=s.cost?'#7dffb0':'#ff7a9a','right');return}
        if(sel)UI.prev=k;
        ctx.fillStyle=s.tun;ctx.fillRect(x+12,y+12,18,30);ctx.fillStyle=s.acc;ctx.fillRect(x+12,y+30,18,6);
        ctx.strokeStyle='#000';ctx.lineWidth=1;ctx.strokeRect(x+12.5,y+12.5,17,29);
        txt(s.n,x+44,y+19,16,'#fff');txt(s.d,x+44,y+39,11,'#a9b4e8');
        if(eq)txt('EQUIPADA ✓',x+w-12,y+h/2,14,'#7dffb0','right');
        else if(own)txt(UI.tab===2?'EQUIPAR':'COMPRADA',x+w-12,y+h/2,14,'#ffe27a','right');
        else txt('$'+s.cost,x+w-12,y+h/2,16,SV.gold>=s.cost?'#7dffb0':'#ff7a9a','right');
      }});
    });
  }
  const pv=SKINS[UI.prev]||SKINS.azul;
  txt(pv.n.toUpperCase(),760,76,24,'#ffd84a','center');
  txt(pv.d,760,102,12,'#dfe6ff','center');
  ctx.fillStyle='rgba(6,4,22,.62)';ctx.fillRect(636,346,300,98);
  txt('MEJORAS ACTIVAS',786,360,12,'#ffd84a','center');
  UPS.forEach((u,i)=>txt(u.n+'  '+upLv(u.id)+'/'+u.max,650,378+i*14,11,upLv(u.id)?'#7dffb0':'#8a90b8'));
  txt('Q / E: cambiar pestaña',786,462,11,'#9bb','center');
  uiBtn('VOLVER  [ESC]',676,478,220,40,()=>uiOpen(null));
}

/* ============================ HISTORIA VIVA: personajes, provocaciones, recuerdos ============================ */
const STORY=[
 {tokS:['Matemáticas: la primera vez que no te rendiste ante un problema.','Literatura: aprendiste que las palabras también construyen.','Ciencias: descubriste que preguntar "¿por qué?" lo cambia todo.'],mid:'¿Ves? Ya vas a la mitad. Así se avanza: un libro a la vez.',
  npc:{n:'Profe Marta',skin:{tun:'#8a4a7a',acc:'#f0d080',hair:'#3a2a20',long:true,pants:'#3a2a3a',eye:'#3a2a1a'},lines:['¡{N}! Tus libros quedaron regados por el patio.','Termina lo que empiezas. Eso te llevará lejos.']}},
 {tokS:['Primer crédito: sobreviviste a Cálculo I.','Segundo crédito: tu primer proyecto en equipo.','Tercer crédito: la noche antes del examen final... y lo pasaste.'],mid:'La universidad no premia al más listo, sino al que no abandona.',
  npc:{n:'Andrés, compañero',skin:{tun:'#3a6a3a',acc:'#e0e0e0',hair:'#1a1410',pants:'#2a2a3a'},lines:['¿Primer semestre? Yo tampoco entiendo nada todavía.','Dicen que el último crédito siempre es el más difícil.']}},
 {tokS:['Tu primer "Hola mundo". Todo empezó aquí.','Tu primer bucle infinito... y tu primera depuración.','Funciones: aprendiste a dividir problemas grandes en pequeños.','Tu primer programa útil. Alguien lo usó. Y funcionó.'],mid:'El error no es fracaso: es información. Sigue compilando.',
  npc:{n:'Ada, mentora',skin:{tun:'#1a3a3a',acc:'#2cf2a3',hair:'#e8e8f0',long:true,pants:'#102020',eye:'#2cb08a'},lines:['¿Recuerdas tu primer "Hola mundo"? Yo sí.','Cada error que corriges te hace mejor programador.']}},
 {tokS:['Capítulo 1: el problema. Por fin supiste qué querías resolver.','Capítulo 2: el marco teórico. Cien lecturas, una idea.','Capítulo 3: la solución. Tu código, tus pruebas, tu esfuerzo.','Capítulo 4: conclusiones. Lo lograste.'],mid:'La duda grita fuerte, pero tú escribes más fuerte.',
  npc:{n:'Tutor de tesis',skin:{tun:'#4a3a2a',acc:'#c0a060',hair:'#8a8a8a',pants:'#2a2a2a'},lines:['El capítulo 3 necesita más fuentes...','Pero vas bien. Mejor de lo que crees.']}},
 {tokS:['Primer contrato: tu primer sueldo como ingeniero.','Segundo contrato: te confiaron un sistema en producción.','Tercer contrato: ya no eres el nuevo.'],mid:'Lo que aprendiste en las noches de tesis hoy te abre puertas.',
  npc:{n:'Recursos Humanos',skin:{tun:'#2a3a5a',acc:'#ffffff',hair:'#5a3020',long:true,pants:'#1a2030'},lines:['Tu entrevista fue excelente.','Firma los contratos y bienvenido al equipo.']}},
 {},
 {tokS:['Primer ahorro: renunciaste a un gusto para invertir en ti.','Segundo ahorro: tu fondo de emergencia. Tranquilidad.','Tercer ahorro: dejaste de vivir al día.','Cuarto ahorro: tu dinero empezó a trabajar para ti.'],mid:'Lo poco, constante, se vuelve mucho.',
  npc:{n:'Tu familia',skin:{tun:'#a85a3a',acc:'#ffe0a0',hair:'#2a1a10',long:true,pants:'#3a2a20'},lines:['Estamos orgullosos de ti.','Guarda un poquito cada mes. Lo poco, constante, se vuelve mucho.']}},
 {tokS:['Entregable 1: el plan. Todos saben hacia dónde van.','Entregable 2: el prototipo. Funciona... casi.','Entregable 3: las pruebas. Encontraron los errores antes que el cliente.','Entregable 4: salida a producción. Tu equipo celebra.'],mid:'Liderar es quitar piedras del camino de tu equipo.',
  npc:{n:'Tu equipo',skin:{tun:'#3a5a8a',acc:'#ff9a6a',hair:'#1a1a1a',pants:'#2a2a3a'},lines:['¡Líder, el servidor de pruebas cayó otra vez!','Tranquilo, confiamos en ti. Dinos el siguiente paso.']}},
 {tokS:['Primera inversión: aprendiste a leer antes de comprar.','Segunda: diversificar. No todo en una sola canasta.','Tercera: el mercado cayó... y no vendiste por pánico.','Cuarta: el interés compuesto hizo su magia.'],mid:'Paciencia. El tiempo es el mejor socio del inversor.',
  npc:{n:'Asesor financiero',skin:{tun:'#1a4a40',acc:'#3fcf9a',hair:'#3a3a3a',pants:'#102a26'},lines:['Diversifica y ten paciencia.','El interés compuesto es tu mejor aliado.']}},
 {tokS:['Primer cliente: alguien creyó en tu idea.','Segundo cliente: llegó por recomendación del primero.','Tercer cliente: ya tienes un producto, no solo una idea.','Cuarto cliente: contrataste a tu primera persona.','Quinto cliente: esto ya es una empresa.'],mid:'Cada "no" te acercó al "sí" que necesitabas.',
  npc:{n:'Primer cliente',skin:{tun:'#5a2a4a',acc:'#ffb060',hair:'#a06030',long:true,pants:'#2a1a2a'},lines:['Vi tu propuesta. Me encantó.','Si lo haces bien, te recomendaré con todos.']}},
 {tokS:['Primera certificación: lo que hacías por intuición, ahora con método.','Segunda: metodologías ágiles. Equipos que se adaptan al cambio.','Tercera: datos y aprendizaje automático. Una nueva forma de ver los problemas.','Cuarta: tu experiencia, reconocida oficialmente.'],mid:'Estudiar con trabajo, clientes y empresa encima es de valientes.',
  npc:{n:'Examinadora',skin:{tun:'#3a4a6a',acc:'#9fd0ff',pants:'#1a2030'},lines:['Tómate tu tiempo. Respira.','La experiencia se nota en tus respuestas.']}},
 {tokS:['Módulo 1: clientes y proveedores. Diez años de datos, intactos.','Módulo 2: inventario. Cada pieza en su lugar.','Módulo 3: contabilidad. Cuadró al centavo.','Módulo 4: facturación electrónica. Cumple con todas las normas.','Módulo 5: reportes. El cliente sonríe por primera vez en semanas.'],mid:'Lo viejo no se destruye: se transforma con cuidado.',
  npc:{n:'Usuario veterano',skin:{tun:'#6a5a3a',acc:'#ffcf7a',pants:'#3a3020'},lines:['¡Este sistema lo uso desde hace diez años!','Si no pierdo mis reportes, te invito un café.']}},
 {},
 {tokS:['Primer aprendiz: su primer módulo funcionó a la primera.','Segundo: aprendió a preguntar antes de asumir.','Tercero: ya resuelve incidencias sin ayuda.','Cuarto: ahora enseña a los nuevos.'],mid:'Un buen líder no crea seguidores: crea más líderes.',
  npc:{n:'Aprendiz nervioso',skin:{tun:'#4a6a8a',acc:'#ffb060',pants:'#2a3040'},lines:['¿Y si rompo algo en producción?','¡Gracias por tenerme paciencia!']}},
 {tokS:['Decisión 1: una arquitectura pensada para crecer.','Decisión 2: decir «no» a un proyecto que no convenía.','Decisión 3: invertir en la formación del equipo.','Decisión 4: automatizar lo repetitivo.','Decisión 5: tu visión, escrita y compartida.'],mid:'Liderar la tecnología es decidir hoy pensando en dentro de cinco años.',
  npc:{n:'Socia del directorio',skin:{tun:'#2a3a6a',acc:'#7a9cff',pants:'#141a34'},lines:['Confiamos en tu criterio técnico.','Necesitamos una visión clara para los próximos años.']}},
 {tokS:['Propuesta 1: entendiste el problema real del cliente.','Propuesta 2: la estimación, hora por hora.','Propuesta 3: un plan para cada país.','Propuesta 4: la demostración. Funcionó en vivo.','Propuesta 5: la negociación final. Firmado.'],mid:'Un buen contrato se gana escuchando más de lo que se habla.',
  npc:{n:'Gerente del cliente',skin:{tun:'#3a5a7a',acc:'#7ad0ff',pants:'#1a2a3a'},lines:['Operamos en varios países. ¿Pueden con eso?','Convénzanme con hechos, no con promesas.']}},
 {},
 {tokS:['Un desayuno sin el celular en la mesa.','Una tarde en el parque, sin prisas.','Llegar a tiempo a esa presentación tan esperada.','Un viaje corto, solo para descansar.','Una cena donde nadie habló de trabajo.'],mid:'El éxito que no se comparte pesa demasiado.',
  npc:{n:'Tu familia',skin:{tun:'#a85a3a',acc:'#ffe0a0',pants:'#3a2a20'},lines:['¡Viniste! Te extrañábamos.','Hoy no hay correos. Hoy estás con nosotros.']}},
 {tokS:['La primera persona que formaste hoy dirige su propio equipo.','Tus guías y manuales ayudan a gente que nunca conocerás.','Abriste la puerta a alguien que nadie más veía.','Una comunidad que crece cuando compartes lo que sabes.','Tu ejemplo: alguien empezó su camino porque vio el tuyo.'],mid:'El legado no es lo que dejas a la gente: es lo que dejas en ella.',
  npc:{n:'Tu primera aprendiz',skin:{tun:'#6a4a8a',acc:'#ffe9a0',pants:'#2a1a3a'},lines:['¿Te acuerdas de mí? Me enseñaste todo.','Ahora yo enseño a otros. Gracias.']}},
 {}
];
STORY.forEach((s,i)=>{if(LV[i])Object.assign(LV[i],s)});
const TAUNT={
 ev:['¿Y si primero revisas el celular?','Solo un video más...','Mañana lo haces, tranqui','Mejor ordena tu cuarto primero','¡Allá hay algo más divertido!'],
 ta:['¡Responde ese correo YA!','¡Reunión sin agenda!','¡Formatea el informe otra vez!','¡Urgente! (no lo es)','¡Copia y pega 200 filas!'],
 es:['No vas a llegar a tiempo...','Todo depende de ti','¿Y si sale mal?','Respira... si puedes','El plazo era ayer'],
 dd:['¿Seguro que puedes?','¿Y si no eres suficiente?','Otros lo hacen mejor...','¿Para qué intentarlo?','Espera el momento perfecto...'],
 imp:['Tú no mereces estar aquí','Te van a descubrir','Fue suerte, nada más','Soy lo que realmente eres'],
 burn:['Una hora más, no pasa nada','Descansar es para débiles','Contesta ese mensaje a medianoche','Si paras, todo se cae'],
 perf:['Todavía no está listo','Hazlo otra vez, desde cero','Un error y todo se arruina','¿Y si alguien nota ese detalle?'],
 boss:['Ya es tarde para tu sueño','Posterga un poco más...','Nunca lo vas a lograr','Soy tu objetivo... perdido']
};
const QUIPS=['¡Uno menos!','Paso a paso.','¡Sigo adelante!','No hoy, mal hábito.','¡Siguiente!'];
function bubble(ent,text,d,o){
  if(!G||!ent)return;o=o||{};G.bubbles=(G.bubbles||[]).filter(b=>b.ent!==ent);
  G.bubbles.push({ent,text:fmtS(text),t:0,d:d||2.6,name:o.name||'',col:o.col||'#ffffff',bg:o.bg||'rgba(14,12,34,.9)',h:o.h||1.75});
  if(G.bubbles.length>3)G.bubbles.shift();
}
function banner(s,c,d){if(G)G.banner={s,c:c||'#ffd84a',t:0,d:d||1.8}}
function setupStory(){
  G.bubbles=[];G.tauntT=5;G.banner=null;G.slow2=0;G.hadWave=false;G.ghost=null;G.npcs=[];
  const L=G.L;if(!L.npc)return;
  const sx=G.p.x/T,sy=G.p.y/T;let best=null,bd=1e9;
  for(const f of G.free){const x=f[0]+.5,y=f[1]+.5,d=Math.hypot(x-(sx+3.2),y-(sy-1.6));if(d<bd&&!inPond(x,y)&&Math.hypot(x-sx,y-sy)>2){bd=d;best=[x,y]}}
  if(!best)return;
  const n={x:best[0]*T,y:best[1]*T,face:Math.atan2(sy-best[1],sx-best[0]),moving:false,inv:0,rl:0,sw:0,shield:false,dead:false,combo:1,swDir:0,flash:0,skin:L.npc.skin,name:L.npc.n,lines:L.npc.lines,i:0,near:false};
  n.an=newAn(n);G.npcs.push(n);
}
function inPond(x,y){if(!G||!G.ponds)return false;for(const p of G.ponds)if(Math.hypot(x-p.x,y-p.z)<p.r)return true;return false}
function storyTick(dt){
  if(!G||!G.p)return;const p=G.p;
  for(const n of G.npcs||[]){
    const dx=p.x-n.x,dy=p.y-n.y,d=Math.hypot(dx,dy)/T;
    if(d<4.5)n.face=Math.atan2(dy,dx);heroAnim(n,dt);
    if(state==='play'&&n.lines){if(d<2.3&&!n.near){n.near=true;bubble(n,n.lines[n.i%n.lines.length],4.2,{name:n.name,h:1.85});n.i++;sfx('blip')}else if(d>3.4)n.near=false}
  }
  if(G.bubbles){for(const b of G.bubbles)b.t+=dt;G.bubbles=G.bubbles.filter(b=>b.t<b.d&&!(b.ent.dead&&b.ent!==p))}
  if(G.banner){G.banner.t+=dt;if(G.banner.t>G.banner.d)G.banner=null}
  if(G.ghost&&!G.ghost.keep){const g=G.ghost;g.t+=dt;g.a=g.t<.6?g.t/.6:(g.t>4.6?Math.max(0,1-(g.t-4.6)/.6):1);
    const tx=p.x+26,ty=p.y-22;g.x+=(tx-g.x)*Math.min(1,dt*2);g.y+=(ty-g.y)*Math.min(1,dt*2);g.face=Math.atan2(p.y-g.y,p.x-g.x);heroAnim(g,dt);
    if(!g.said&&g.t>.5){g.said=true;bubble(g,g.line,4,{name:'TU YO DEL FUTURO',col:'#ffe9a0',h:1.9})}
    if(g.t>5.2)G.ghost=null}
  if(state==='play'){
    G.tauntT-=dt;
    if(G.tauntT<=0){G.tauntT=rnd(3.5,6.5);const c=G.enemies.filter(e=>!e.dead&&!(e.spawnT>0)&&!(e.type==='dd'&&e.st==='v')&&hyp(e.x-p.x,e.y-p.y)<8*T);
      if(c.length){const e=c[(Math.random()*c.length)|0],L=TAUNT[e.tk||e.type]||TAUNT.ev;bubble(e,L[(Math.random()*L.length)|0],2.4,{col:'#ffd6de',bg:'rgba(50,8,24,.88)',h:e.type==='boss'?e.r/T*3.6:(e.type==='imp'?1.95:1.45)})}}
    if(G.ponds&&p.moving&&inPond(p.x/T,p.y/T)&&Math.random()<dt*14){for(let i=0;i<3;i++)part(p.x+rnd(-4,4),p.y+rnd(-4,4),'#d8f4ff',45);if(Math.random()<.3)ring(p.x,p.y,14,'#bfefff')}
  }
}
/* ---- dibujo: globos de diálogo anclados al mundo ---- */
function drawBubbles(){
  if(!G.bubbles)return;
  for(const b of G.bubbles){
    const s=proj(b.ent.x/T,b.h,b.ent.y/T);if(!s)continue;
    const a=Math.min(1,b.t*6,(b.d-b.t)*4),n=Math.floor(b.t*42),lines=wrap(b.text,240,13),w=Math.min(270,Math.max(...lines.map(l=>{ctx.font='bold 13px '+FNT;return ctx.measureText(l).width}))+24),h=lines.length*17+14+(b.name?6:0);
    const x=clamp(s[0]-w/2,8,952-w),y=clamp(s[1]-h-14,40,460);
    ctx.globalAlpha=a;rr(x,y,w,h,10);ctx.fillStyle=b.bg;ctx.fill();ctx.strokeStyle=b.col;ctx.globalAlpha=a*.7;ctx.lineWidth=1.5;ctx.stroke();ctx.globalAlpha=a;
    ctx.fillStyle=b.bg;ctx.beginPath();ctx.moveTo(clamp(s[0],x+12,x+w-12)-7,y+h-.5);ctx.lineTo(clamp(s[0],x+12,x+w-12)+7,y+h-.5);ctx.lineTo(clamp(s[0],x+6,x+w-6),y+h+10);ctx.fill();
    if(b.name){rr(x+10,y-11,ctx.measureText(b.name).width+16,18,6);ctx.fillStyle='#2a1f60';ctx.fill();txt(b.name,x+18,y-2,11,'#ffd84a','left',false)}
    let left=n;lines.forEach((l,i)=>{if(left<=0)return;txt(l.slice(0,left),x+12,y+16+i*17+(b.name?5:0),13,b.col,'left',false);left-=l.length+1});
    ctx.globalAlpha=1;
  }
}
function drawBanner(){
  const B=G.banner;if(!B)return;const k=B.t/B.d,a=Math.min(1,B.t*5,(B.d-B.t)*3),sc2=1+Math.max(0,.35-B.t)*1.6;
  ctx.save();ctx.globalAlpha=a;ctx.translate(480,190);ctx.scale(sc2,sc2);
  const g=ctx.createLinearGradient(-300,0,300,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.2,'rgba(10,6,30,.75)');g.addColorStop(.8,'rgba(10,6,30,.75)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(-320,-26,640,52);
  txt(B.s,0,1,30,B.c,'center',true,FSER);ctx.restore();ctx.globalAlpha=1;
}
/* ---- objetivo y flecha guía ---- */
function objTarget(){
  if(G.L.world)return worldObj();
  const p=G.p;let t=null,bd=1e9;
  for(const k of G.tokens)if(!k.got){const d=hyp(k.x-p.x,k.y-p.y);if(d<bd){bd=d;t={x:k.x,y:k.y}}}
  if(G.enemies.some(e=>!e.dead&&!(e.spawnT>0))&&(G.hadWave||!t)){let e0=null;bd=1e9;for(const e of G.enemies){if(e.dead)continue;const d=hyp(e.x-p.x,e.y-p.y);if(d<bd){bd=d;e0=e}}if(e0)return{x:e0.x,y:e0.y,txt:'Vence la emboscada de hábitos',c:'#ff8aa0'}}
  if(t)return{x:t.x,y:t.y,txt:'Reúne: '+G.L.tok+' ('+G.got+'/'+G.tn+')',c:'#ffe27a'};
  if(G.doorOpen){const d=doorInfo();return{x:d.x*T,y:d.z*T,txt:'Cruza la puerta hacia tu siguiente etapa',c:'#7dffb0'}}
  return null;
}
function drawObjective(){
  if(G.L.boss||state!=='play')return;const o=objTarget();if(!o)return;
  let s=proj(o.x/T,.8,o.y/T);const cx=480,cy=290;
  if(s&&s[0]>40&&s[0]<920&&s[1]>70&&s[1]<480){const bob=Math.sin(tt*5)*4;ctx.fillStyle=o.c;ctx.globalAlpha=.85;ctx.beginPath();ctx.moveTo(s[0]-9,s[1]-46+bob);ctx.lineTo(s[0]+9,s[1]-46+bob);ctx.lineTo(s[0],s[1]-34+bob);ctx.fill();ctx.globalAlpha=1;return}
  let dx,dy;if(s){dx=s[0]-cx;dy=s[1]-cy}else{const p=G.p,wx=o.x-p.x,wz=o.y-p.y,c=Math.cos(CYV),sn=Math.sin(CYV);dx=wx*c-wz*sn;dy=wx*sn+wz*c}
  const an=Math.atan2(dy,dx),ex=cx+Math.cos(an)*400,ey=cy+Math.sin(an)*210;
  ctx.save();ctx.translate(ex,ey);ctx.rotate(an);ctx.globalAlpha=.8+.2*Math.sin(tt*6);ctx.fillStyle=o.c;ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(-8,-11);ctx.lineTo(-3,0);ctx.lineTo(-8,11);ctx.fill();ctx.restore();ctx.globalAlpha=1;
}
/* ---- mapa de La Senda (entre capítulos) ---- */
function drawStoryMap(x,y,w,h,cur,k){
  const n=LV.length,pt=i=>[x+28+i*(w-56)/(n-1),y+h/2+Math.sin(i*1.25+.4)*h*.3];
  ctx.lineWidth=3;for(let i=0;i<n-1;i++){const a=pt(i),b=pt(i+1);ctx.strokeStyle=i<cur?'rgba(255,216,74,.9)':'rgba(160,150,220,.35)';ctx.setLineDash(i<cur?[]:[6,6]);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2-14,b[0],b[1]);ctx.stroke()}ctx.setLineDash([]);
  for(let i=0;i<n;i++){const q=pt(i),done=i<=cur,boss=!!LV[i].boss;ctx.beginPath();ctx.arc(q[0],q[1],boss?13:11,0,PI*2);ctx.fillStyle=done?(boss?'#d080ff':'#ffd84a'):'rgba(30,24,60,.95)';ctx.fill();ctx.strokeStyle=done?'#fff':'rgba(180,170,240,.6)';ctx.lineWidth=2;ctx.stroke();
    txt(String(i+1),q[0],q[1]+1,11,done?'#1a1030':'#aab','center',false)}
  const a=pt(cur),b=pt(Math.min(n-1,cur+1)),e=Math.min(1,k),hx=a[0]+(b[0]-a[0])*e,hy=a[1]+(b[1]-a[1])*e-18-Math.abs(Math.sin(k*9))*4*(e<1?1:0);
  ctx.fillStyle=(SKINS[SV.skin]||SKINS.azul).tun;ctx.beginPath();ctx.arc(hx,hy,7,0,PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#f2c49a';ctx.beginPath();ctx.arc(hx,hy-9,5,0,PI*2);ctx.fill();
  const nx=Math.min(n-1,cur+1),cl=v=>clamp(v,x+90,x+w-90);txt(LV[cur].n,cl(a[0]),Math.max(a[1],b[1])+28,11,'#ffe9a0','center');if(nx!==cur)txt(LV[nx].n,cl(b[0]),Math.min(a[1],b[1])-30,11,'#bcd4ff','center');
}
/* ---- geometría orgánica: troncos, helechos, hiedra, hongos ---- */
function gLog(g,ax,ay,az,bx,by,bz,r,col,seed,moss){
  const dx=bx-ax,dy=by-ay,dz=bz-az,L=Math.hypot(dx,dy,dz),ux=dx/L,uy=dy/L,uz=dz/L;
  let px=uz,py=0,pz=-ux,pl=Math.hypot(px,pz)||1;px/=pl;pz/=pl;const qx=py*uz-pz*uy,qy=pz*ux-px*uz,qz=px*uy-py*ux;
  const nu=14,nv=Math.max(3,Math.round(L*5)),o=g.P.length/3,mc=C(moss||'#5a8a30');
  for(let j=0;j<=nv;j++){const t=j/nv,end=Math.min(t,1-t)<.08?.88:1;
    for(let i=0;i<=nu;i++){const an=i/nu*PI*2,ca=Math.cos(an),sa=Math.sin(an),nr=1+(vn(t*L*2.2+seed,i*.9+seed*.3)-.5)*.32+(vn(t*L*.7+seed*2,3)-.5)*.2,rr2=r*nr*end;
      const nx=px*ca+qx*sa,ny=py*ca+qy*sa,nz=pz*ca+qz*sa,x=ax+dx*t+nx*rr2,y=ay+dy*t+ny*rr2,z=az+dz*t+nz*rr2;
      let c=shd3(col,.72+vn(i*1.7+seed,t*L*6)*.45);if(ny>.55){c=mixc(c,mc,clamp((ny-.55)*1.8*(.3+vn(x*2,z*2)*.7),0,.75))}
      gV(g,x,y,z,nx,ny,nz,c,0)}}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=o+j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;g.I.push(a,c,b,b,c,d)}
}
function gFrond(g,x,y,z,s,c1,c2,seed,nl){
  nl=nl||7;
  for(let l=0;l<nl;l++){const a=l/nl*PI*2+hh(seed,l)*.6,len=s*(.75+hh(l,seed)*.45),hgt=s*(.35+hh(seed*3,l)*.25),wd=s*.13,ca=Math.cos(a),sa=Math.sin(a),o=g.P.length/3,m=7;
    for(let k=0;k<=m;k++){const t=k/m,cx=x+ca*len*t,cz=z+sa*len*t,cy=y+Math.sin(t*PI*.8)*hgt-t*t*hgt*.35,w=wd*Math.sin(Math.min(1,t*1.15)*PI)*(1-t*.25),col=mixc(c1,c2,t);
      gV(g,cx-sa*w,cy-w*.25,cz+ca*w,-sa*.3,.9,ca*.3,col,t);gV(g,cx,cy+w*.12,cz,0,1,0,col,t);gV(g,cx+sa*w,cy-w*.25,cz-ca*w,sa*.3,.9,-ca*.3,col,t)}
    for(let k=0;k<m;k++){const b=o+k*3;g.I.push(b,b+3,b+1,b+1,b+3,b+4,b+1,b+4,b+2,b+2,b+4,b+5)}}
}
function gIvy(g,x,y0,z,y1,nx,nz,seed,cols){
  const n=Math.round((y0-y1)*7);
  for(let k=0;k<n;k++){const t=k/n,y=y0-(y0-y1)*t,sx=Math.sin(t*9+seed)*.05,s=.06+hh(seed,k)*.04,px=-nz,pz=nx,cx=x+px*sx+nx*.02,cz=z+pz*sx+nz*.02,c=C(cols[(k+seed)%cols.length]),side=k%2?1:-1;
    const lx=cx+px*s*side,lz=cz+pz*s*side;gQuad(g,[cx,y,cz],[lx+nx*.03,y-s*.4,lz+nz*.03],[lx+px*s*.6*side,y-s*1.2,lz+pz*s*.6*side],[cx+px*s*.2*side,y-s*.9,cz+pz*s*.2*side],[nx,.3,nz],c,.25)}
}
function gShroom(g,gs,x,z,s,cap){gCyl(gs,x,0,z,.025*s,.02*s,.1*s,6,C('#efe6d0'),true);gIco(g,x,.1*s,z,.07*s,.035*s,.07*s,C(cap),(x*99)|0,.1,false)}
function buildRootWall(gb,E,tx,ty,alongX,pal,R){
  const X=tx,Z=ty,hs=hh(tx*7,ty*13),bark=mixc('#5e4230',pal.wall,.18),gw=gb('wood',X,Z),gf=gb('fol',X,Z),seed=(tx*31+ty*17)%97;
  const A=alongX?[X-.12,Z+.5]:[X+.5,Z-.12],B=alongX?[X+1.12,Z+.5]:[X+.5,Z+1.12];
  gIco(gb('stn',X,Z),X+.5,.06,Z+.5,.52,.3,.52,shd3(C(pal.rock),.9),seed,.35,true,0,true,C(E.mossC));
  gLog(gw,A[0],.6+hs*.08,A[1],B[0],.6+(1-hs)*.08,B[1],.43+hs*.05,bark,seed,E.mossC);
  if((tx+ty)%3!==0)gLog(gw,A[0]+(alongX?.2:0),1.12,A[1]+(alongX?0:.2),B[0]-(alongX?.25:0),1.08,B[1]-(alongX?0:.25),.25+hs*.04,bark,seed+40,E.mossC);
  if(hs>.45)gIco(gf,X+.3+hs*.4,1.0+hs*.04,Z+.5,.24,.07,.24,shd3(mixc(E.mossC,'#5a8a2a',hs),.8),seed,.35,false,0,false,C('#7ab040'));
  const ivc=['#2f6a22','#3f8a2a','#56a234','#2a5a1c'];
  for(const sd of [-1,1]){const nx=alongX?0:sd,nz=alongX?sd:0;for(let k=0;k<2;k++){if(hh(tx+k,ty*sd+5)<.45)continue;const o=.2+k*.55;gIvy(gf,(alongX?X+o:X+.5+nx*.45),1.05,(alongX?Z+.5+nz*.45:Z+o),.15+hh(k,tx)*.4,nx,nz,seed+k*7,ivc)}}
  if(hs<.3){const sd=hs<.15?1:-1;for(let k=0;k<3;k++){const ox=alongX?.25+k*.2:.5+sd*.5,oz=alongX?.5+sd*.5:.25+k*.2;gShroom(gb('cloth',X,Z),gb('cloth',X,Z),X+ox,Z+oz,.8+hh(k,seed)*.7,k%2?'#e8a060':'#f0d8b0')}}
}
function choosePonds(){
  G.ponds=[];const W=G.w,H=G.h,c=[];
  for(const f of G.free){const x=f[0],y=f[1];if(x<8||x>W-7||y<3||y>H-4)continue;let ok=true;for(let j=-2;j<=2&&ok;j++)for(let i=-2;i<=2;i++)if(G.grid[y+j]&&G.grid[y+j][x+i]!==0){ok=false;break}if(!ok)continue;if(G.tokens.some(t=>Math.hypot(t.x/T-x-.5,t.y/T-y-.5)<2.8))continue;c.push([x+.5,y+.5])}
  const R=rng(77+G.lvl);for(let k=0;k<40&&G.ponds.length<2&&c.length;k++){const q=c[Math.floor(R()*c.length)];if(G.ponds.every(p=>Math.hypot(p.x-q[0],p.z-q[1])>7))G.ponds.push({x:q[0],z:q[1],r:1.35+R()*.45})}
}
function drawPonds(){
  if(!G.ponds||PASS)return;
  for(const p of G.ponds){if(!vis(p.x,0,p.z,p.r+.5))continue;pu();tr(p.x,.035,p.z);M(5,.05);qa(MD,p.r,1,p.r,'#08384a',0,.55,0);po();
    pu();tr(p.x,.045,p.z);qadd(MR,p.r*1.0,1,p.r*1.0,'#e8fbff',.13+.04*Math.sin(tt*2));qadd(MR,p.r*.82+Math.sin(tt*1.3)*.06,1,p.r*.82+Math.sin(tt*1.3)*.06,'#bfefff',.06);po()}
}

/* ============================ CINEMÁTICAS (cámara, letterbox, diálogos) ============================ */
let CINE=null;const SEEN={};
const WHO={F:'TU YO DEL FUTURO',N:null};
function fmtS(s){const n=NAME.charAt(0)+NAME.slice(1).toLowerCase();return s.replace(/\{N\}/g,n)}
function cine(beats,after,o){
  o=o||{};
  CINE={b:beats,i:-1,t:0,after,cam:G&&G.lastCam?G.lastCam:null,prev:null,fut:o.fut||null,item:null,title:null,boss:null,banner:null,full:'',n:0,who:'',o,skip:o.skip!==false};
  if(G&&G.p){const p=G.p;p.lock=null;p.chg=0;p.shield=false;p.bash=0;p.sw=0;p.spin=0;if(p.an){p.an.sh=0;p.an.pose=null}}
  state='cine';cineNext();
}
function cineNext(){
  const c=CINE;if(!c)return;c.i++;c.t=0;c.prev=c.cam;c.ts=1;c.qslow=0;c.wait=0;
  if(c.i>=c.b.length){cineEnd();return}
  const b=c.b[c.i];
  c.who=b.who?(b.who==='N'?NAME:WHO[b.who]||b.who):'';c.full=b.say?fmtS(b.say):'';c.n=0;c.blip=-1;c.lines=c.full?wrap(c.full,680,18):[];
  if(b.title)c.title=Object.assign({t:0},b.title);
  if(b.boss)c.boss=Object.assign({t:0},b.boss);
  if(b.banner!==undefined)c.banner=b.banner;
  if(b.on)b.on(c);
  if(c.full)lineSpeak(b,c.full);
  if(b.cam)c.cam=b.cam(0,c.prev||c.cam,c);
  c.bl=(!b.say&&c.prev&&c.i>0&&!b.lin)?0:1;c.blFrom=c.prev;
}
function cineEnd(){
  const c=CINE;CINE=null;actClear(c);voxStop();stuStop();if(STU.rec)try{STU.rec.stop()}catch(e){}
  if(c.o&&c.o.cleanup)try{c.o.cleanup(c)}catch(e){console.warn('cine',e)}IC.btn=null;IC.skipBtn=null;
  if(G&&G.p){G.p.faceOv=null;if(G.p.an)G.p.an.pose=null;G.camFrom=c.cam;G.camBlend=c.cam?1:0}
  state='play';
  if(c.after)c.after();
}
function cineUpdate(dt){
  const c=CINE;if(!c)return;
  const rdt=dt;dt*=c.ts||1;
  const b=c.b[c.i];c.t+=dt;
  animTick(dt);updateFx(dt);G.dispScore+=(G.score-G.dispScore)*Math.min(1,dt*8);
  if(c.fut){heroAnim(c.fut,dt)}
  if(b.tick)b.tick(dt,c);actTick(c,b,dt);
  const d=b.d||2.2,k=clamp(c.t/d,0,1),e=k*k*(3-2*k);
  if(b.cam){c.cam=b.cam(b.lin?k:e,c.prev||c.cam,c);if(c.bl<1&&c.blFrom){c.bl=Math.min(1,c.bl+dt/.55);const q=c.bl*c.bl*(3-2*c.bl);c.cam=lerpCam(c.blFrom,c.cam,q)}}
  if(c.full&&c.n<c.full.length){c.n=Math.min(c.full.length,c.n+dt*46);const q=(c.n|0)>>1;if(q!==c.blip){c.blip=q;if(c.full[c.n|0]!==' ')sfx('blip')}}
  if(c.title)c.title.t+=dt;if(c.boss)c.boss.t+=dt;
  G.bars+=((c.o.bars==null?62:c.o.bars)-G.bars)*Math.min(1,dt*5);
  if(icSkipTick(c,rdt)){icSkip(c);cineEnd();return}
  if(icBeat(c,b,rdt))return;
  if(SV.opt.grab&&c.full&&pr('KeyR'))stuRecToggle();
  const adv=!STU.rec&&pr('Enter','Space','KeyJ');
  if(c.full){if(adv){if(c.n<c.full.length)c.n=c.full.length;else{sfx('select');cineNext()}}else if(icAuto(c,rdt))cineNext()}
  else if(c.t>=d||(adv&&c.skip&&!b.hold))cineNext();
}
/* ---- dibujo de capas de cinemática ---- */
function drawCine(){
  const c=CINE;if(!c)return;ctx.setTransform(GCS,0,0,GCS,0,0);
  if(c.title){const t=c.title,d=t.d||3.4,a=t.t<.7?t.t/.7:(t.t>d-.7?Math.max(0,(d-t.t)/.7):1);
    if(a>0){ctx.globalAlpha=a;const lw=40+260*Math.min(1,t.t/1.2);
      txt(t.a,480,196,15,'#ffe9a0','center',true,FSER);
      ctx.strokeStyle='rgba(255,226,140,.8)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(480-lw,214);ctx.lineTo(480+lw,214);ctx.stroke();
      glitchTxt(t.b,480,246,38,'#ffffff',Math.max(0,1-t.t/.9),FSER);
      ctx.beginPath();ctx.moveTo(480-lw,276);ctx.lineTo(480+lw,276);ctx.stroke();
      if(t.s)txt(t.s,480,298,17,'#cfd8ff','center',true,FSER);ctx.globalAlpha=1}}
  if(c.boss){const t=c.boss,d=t.d||3,a=t.t<.4?t.t/.4:(t.t>d-.5?Math.max(0,(d-t.t)/.5):1),sl=(1-Math.min(1,t.t/.5))*60;
    if(a>0){ctx.globalAlpha=a;txt(t.s,70-sl,370,18,'#e8d0ff','left',true,FSER);glitchTxt(t.n,70-sl*1.5,412,t.n.length>22?32:42,'#ffffff',Math.max(0,1-t.t/.8),FSER,'left');
      ctx.fillStyle='rgba(255,90,140,.85)';ctx.fillRect(70-sl,440,Math.min(560,t.t*900),2);ctx.globalAlpha=1}}
  if(c.banner){const B=c.banner;rr(170,384,620,92,14);const g=ctx.createLinearGradient(0,384,0,476);g.addColorStop(0,'rgba(14,16,44,.92)');g.addColorStop(1,'rgba(6,6,20,.94)');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='rgba(255,216,74,.9)';ctx.lineWidth=2;ctx.stroke();
    txt(B.a,480,412,21,'#ffd84a','center',true,FSER);txt(B.b,480,444,15,'#ffffff','center');if(B.n)txt(B.n,770,462,12,'#9fe8b0','right')}
  if(c.full){
    /* subtítulos cinematográficos: sin caja, centrados, con nombre del personaje */
    const L2=wrap(c.full,700,19),nL=L2.length,base=474-Math.max(0,G.bars-40)*.4,y0=base-(nL-1)*25,vill=c.b[c.i].v;
    const g=ctx.createLinearGradient(0,y0-62,0,540);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.45,'rgba(0,0,0,.42)');g.addColorStop(1,'rgba(0,0,0,.6)');ctx.fillStyle=g;ctx.fillRect(0,y0-62,960,600-y0);
    if(c.who){const col=vill?'#ff8aa0':c.b[c.i].who==='F'?'#ffe9a0':c.b[c.i].who==='N'?'#9fd0ff':'#cfe8c8';ctx.save();ctx.font='bold 13px '+FSER;ctx.textAlign='center';ctx.textBaseline='middle';
      const nm=c.who.toUpperCase().split('').join(String.fromCharCode(8202));ctx.shadowColor='rgba(0,0,0,.9)';ctx.shadowBlur=8;ctx.fillStyle=col;ctx.fillText(nm,480,y0-30);
      const tw=ctx.measureText(nm).width/2+18;ctx.strokeStyle=col;ctx.globalAlpha=.55;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(480-tw-40,y0-30);ctx.lineTo(480-tw,y0-30);ctx.moveTo(480+tw,y0-30);ctx.lineTo(480+tw+40,y0-30);ctx.stroke();ctx.restore()}
    let left=c.n|0;ctx.save();ctx.font='600 19px '+FNT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='rgba(0,0,0,.95)';ctx.shadowBlur=10;ctx.shadowOffsetY=2;
    L2.forEach((l,k)=>{if(left<=0)return;const sh=l.slice(0,left);left-=l.length+1;const full=ctx.measureText(l).width;ctx.textAlign='left';ctx.fillStyle='#ffffff';ctx.fillText(sh,480-full/2,y0+k*25)});ctx.restore();
    if(c.n>=c.full.length){const a=.45+.45*Math.sin(tt*5);ctx.globalAlpha=a;ctx.fillStyle='#ffe9a0';ctx.beginPath();ctx.moveTo(474,base+20);ctx.lineTo(486,base+20);ctx.lineTo(480,base+27);ctx.fill();ctx.globalAlpha=1}
  }
  drawStudioCine();
  icDraw(c);icHint(c);
}
/* ---- utilidades de cámara cinematográfica ---- */
const CV=(e,c,f)=>({e,c,fov:f||.85});
function orbitCam(cx,cz,r,y,a0,a1,ty,f){return k=>{const a=a0+(a1-a0)*k;return CV([cx+Math.cos(a)*r,y,cz+Math.sin(a)*r],[cx,ty,cz],f)}}
let TWO_N=0;
function twoShot(H,F,who,drift){
  const dx=F[0]-H[0],dz=F[1]-H[1],l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l,px=-uz,pz=ux;
  if((TWO_N++)%2===0)return who==='N'?faceCam(H[0],H[1],1.2,Math.atan2(uz,ux),1.35,.38,.2,.55):faceCam(F[0],F[1],1.23,Math.atan2(-uz,-ux),1.45,-.36,.2,.55);
  return k=>{const dr=(k-.5)*(drift||.35);
    if(who==='N')return CV([F[0]+ux*1.05-px*(.5+dr*.6),1.34,F[1]+uz*1.05-pz*(.5+dr*.6)],[H[0]-ux*.1,1.2,H[1]-uz*.1],.6);
    return CV([H[0]-ux*1.05+px*(.5+dr*.6),1.36,H[1]-uz*1.05+pz*(.5+dr*.6)],[F[0]+ux*.1,1.25,F[1]+uz*.1],.6)};
}
function futAt(x,y,face){const f={x,y,face,moving:false,inv:0,rl:0,sw:0,shield:false,dead:false,combo:1,swDir:0,flash:0,a:0};f.an=newAn(f);return f}
/* ---- intro de capítulo ---- */
function startIntro(){
  if(G.noIntro){G.noIntro=false;return}
  const L=G.L,full=!SEEN[G.lvl];SEEN[G.lvl]=1;
  const p=G.p,w=G.w,h=G.h,hx=p.x/T,hz=p.y/T,beats=[];
  const over=k=>CV([w-2-k*w*.55,8.4-k*1.4,h/2+9.5-k*.8],[w-5-k*w*.5,0,h/2],.88);
  const tit={a:L.boss?(L.boss==='final'?'CAPÍTULO FINAL':'MINI-JEFE'):'CAPÍTULO '+(G.lvl+1),b:L.n,s:(L.sub.split('·')[1]||'').trim(),d:full?3.8:2.6};
  beats.push({d:full?3.6:2.6,cam:k=>over(k),title:tit,on:()=>sfx('reveal')});
  const A=over(1),B=CV([hx+2.9,1.55,hz+2.5],[hx+.3,1,hz],.78);
  if(full&&L.intro&&L.intro.length){
    beats.push({d:2,cam:k=>lerpCam(A,B,k)});
    const F=futSpot([hx+1.9,hz-1.3],hx,hz),H=[hx,hz];
    const fa=Math.atan2(H[1]-F[1],H[0]-F[0]),ha=Math.atan2(F[1]-H[1],F[0]-H[0]);
    beats.push({d:1.5,on:c=>{c.fut=futAt(F[0]*T,F[1]*T,fa);p.faceOv=ha;sfx('appear')},tick:(dt,c)=>{c.fut.a=Math.min(1,c.fut.a+dt*1.1)},cam:k=>lerpCam(B,CV([hx+.9,1.8,hz+3.6],[hx+1,1,hz-.6],.78),k)});
    for(const [who,say] of L.intro)beats.push({who,say,d:4,cam:twoShot(H,F,who)});
    icBless(beats,H,F);
    beats.push({d:1.1,tick:(dt,c)=>{c.fut.a=Math.max(0,c.fut.a-dt*1.2)},on:()=>sfx('appear'),cam:k=>CV([hx+.9,1.7+k*.6,hz+3.6+k*.5],[hx+1,.9,hz-.6],.78)});
    beats.push({d:.1,on:c=>{c.fut=null}});
  }else beats.push({d:1.3,cam:k=>lerpCam(A,gameCam(),k)});
  const boss=G.enemies.find(e=>e.type==='boss'||e.type==='imp');
  if(boss)bossIntro(beats,boss,full);
  cine(beats,()=>{if(boss){sfx('roar');msg((L.bcfg&&L.bcfg.intro)||'¡Aparece EL FANTASMA DEL OBJETIVO PERDIDO!',3)}else if(G.lvl===0&&full)msg('¡Reúne los libros! WASD para moverte',3)});
}
function bossIntro(beats,e,full){
  const X=e.x/T,Z=e.y/T,imp=e.type==='imp';
  beats.push({d:imp?1.6:2,cam:k=>CV([X-3.2+k*.6,.8+k*.4,Z+3.4-k*.4],[X,imp?.9:1.4+k*.5,Z],.8),on:()=>{sfx(imp?'appear':'roar');G.shk=8}});
  beats.push({d:2.8,cam:k=>CV([X-2.4-k*.4,1.3,Z+2.6+k*.4],[X,imp?1:1.8,Z],.82),boss:{s:e.sub||(imp?'Tu reflejo que duda de ti':'La Sombra del Miedo'),n:e.name,d:2.8},on:()=>sfx(imp?'grow':'roar')});
  if(full&&e.say){const hx=G.p.x/T,hz=G.p.y/T,ta=Math.atan2(Z-hz,X-hx),bh=imp?1:(e.r/T)*1.4;let i=0;
    for(const [who,say] of e.say){const alt=(i++)%2;beats.push({who,say,d:4,cam:who==='N'?(alt?k=>heroLow(hx,hz,ta,k):faceCam(hx,hz,1.2,ta,1.35,-.4,.22,.55)):(alt?k=>CV([hx-2.2,1.6,hz+2.4-k*.3],[(hx+X)/2,.9,(hz+Z)/2],.85):faceCam(X,Z,bh+.25,ta+PI,(imp?.5:e.r/T)*2.2+1.6,.7,bh*.55,.58))})}}
  icBossParry(beats,e);
  beats.push({d:1,cam:(k,prev)=>lerpCam(prev,gameCam(),k)});
}
/* ---- obtener objeto ---- */
function getCine(after){
  if(whenIdle(()=>getCine(after)))return;
  const p=G.p,L=G.L,hx=p.x/T,hz=p.y/T,cam0=G.lastCam||gameCam();
  const front=CV([hx+Math.sin(CYV)*2.5,1.6,hz+Math.cos(CYV)*2.5],[hx,1.25,hz],.8);
  p.faceOv=Math.atan2(Math.cos(CYV),Math.sin(CYV));
  const ban={a:'¡Conseguiste: '+L.tok.toUpperCase()+'!',b:(L.tokS&&L.tokS[G.got-1])||L.tokD||'',n:G.got+' / '+G.tn};
  cine([
    {d:.4,cam:k=>lerpCam(cam0,front,k),on:c=>{p.an.pose='raise';c.item=L.tm;sfx('get')}},
    {d:1.5,cam:k=>CV([front.e[0],front.e[1]+k*.1,front.e[2]],front.c,.8-k*.04),banner:ban},
    {d:.35,banner:null,on:c=>{c.item=null;p.an.pose=null},cam:k=>lerpCam(front,gameCam(),k)}
  ],after,{bars:40});
}
/* ---- puerta abierta ---- */
function doorCine(){
  if(coGroupN()){msg('¡La salida está abierta! Cada uno sale por la puerta para completar el capítulo',3.4);return}
  if(whenIdle(()=>doorCine()))return;
  const L=G.L,d=doorInfo(),cam0=G.lastCam||gameCam(),D=CV([d.x-d.nx*3.6+d.tx*3.2,2.4,d.z-d.nz*3.6+d.tz*3.2],[d.x,.9,d.z],.8);
  const door=[{d:1.1,cam:(k,prev)=>lerpCam(prev||cam0,D,k)},{d:1.4,cam:k=>CV([D.e[0]-d.tx*k*.5,D.e[1]+k*.2,D.e[2]-d.tz*k*.5],D.c,.8),on:()=>{sfx('door');G.shk=3}},{d:.7,cam:k=>lerpCam(D,gameCam(),k)}];
  if(L.drama&&L.drama.end)dramaEnd(L,door);
  else cine(door,()=>msg('¡La salida está abierta!',3),{bars:40});
}
/* ---- epílogo ---- */
function epilogueCine(){
  const p=G.p,hx=p.x/T,hz=p.y/T,F=futSpot([hx+1.8,hz-1.2],hx,hz),H=[hx,hz],fa=Math.atan2(H[1]-F[1],H[0]-F[0]),ha=Math.atan2(F[1]-H[1],F[0]-H[0]);
  setTrack(TRK.title);
  const beats=[
    {d:2.4,cam:orbitCam(hx,hz,3.2,1.6,PI*.2,PI*.65,.95,.8),on:c=>{p.an.pose='victory';p.faceOv=ha}},
    {d:1.6,on:c=>{c.fut=futAt(F[0]*T,F[1]*T,fa);sfx('appear');p.an.pose=null},tick:(dt,c)=>{c.fut.a=Math.min(1,c.fut.a+dt)},cam:k=>CV([hx+.9,1.6,hz+3.5],[hx+.9,.9,hz-.6],.78)},
    {who:'F',say:'Lo lograste, {N}. ¿Sabes por qué te reconocí desde el primer día, en aquel patio del colegio?',cam:twoShot(H,F,'F')},
    {who:'F',say:'Porque yo soy lo que tú construiste, paso a paso. Nunca fui tu guía... siempre fui tu destino.',cam:twoShot(H,F,'F')},
    ...(dreamLine()?[{who:'F',say:dreamLine(),cam:twoShot(H,F,'F')}]:[]),
    {who:'N',say:'Entonces, cada hábito que vencí, cada miedo que enfrenté... eras tú esperándome.',cam:twoShot(H,F,'N'),on:()=>{p.an.pose=null}},
    {who:'F',say:'Era yo. Ahora ve y vive lo que realmente quieres vivir. Te estaré esperando más adelante.',cam:twoShot(H,F,'F')},
    {d:2.6,tick:(dt,c)=>{c.fut.a=Math.max(0,c.fut.a-dt*.55)},on:()=>{sfx('appear');p.an.pose='victory'},cam:k=>CV([hx+1.2-k*.4,1.6+k*3.5,hz+3.4+k*2],[hx+.8,.9+k*1.5,hz-.4],.8)}
  ];
  cine(beats,()=>{endGame()},{});
}

let last=0,BGN=0;
/* ventana sin foco con el online abierto (p. ej. dos ventanas del juego en la misma computadora):
   la de atrás se dibuja a 30 fps para dejarle la tarjeta gráfica a la que estás usando */
function bgThrottle(){try{return !!(OL&&OL.sala)&&!document.hasFocus()&&!padOn()}catch(e){return false}}
function loop(now){
  const fms=(now-last)||16.7,raw=Math.min(.1,(now-last)/1000||0.016);last=now;
  const thr=bgThrottle(),skipR=(thr||(QL.cap30&&raw<.025))&&((BGN++)&1)===1,w0=performance.now();
  if(RT.lost){for(const k in press)press[k]=false;requestAnimationFrame(loop);return}
  if(GLOK&&!document.hidden&&!thr)qualityTick(Math.min(raw,.25));
  /* subpasos: con fps bajos la lógica sigue a velocidad real (sin cámara lenta) */
  const n=state==='play'||state==='cine'?Math.min(3,Math.max(1,Math.ceil(raw/.0345))):1,dt=n>1?raw/n:Math.min(.033,raw);
  try{const u0=performance.now();for(let i=0;i<n;i++){tt+=dt;update(dt);if(i===0){perfFrame(fms,0,0,false,1);for(const k in press)press[k]=false}}const u1=performance.now();
    if(!skipR){if(RN&&RN.info){RN.info.autoReset=false;RN.info.reset()}render()}const u2=performance.now();perfFrame(fms,u1-u0,u2-u1,!skipR)}catch(err){console.error(err)}
  RT.work=performance.now()-w0;
  for(const k in press)press[k]=false;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
