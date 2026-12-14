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
