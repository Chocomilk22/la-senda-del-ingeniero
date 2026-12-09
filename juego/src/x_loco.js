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
