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
