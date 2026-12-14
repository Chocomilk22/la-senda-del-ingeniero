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
