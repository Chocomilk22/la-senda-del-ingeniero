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
