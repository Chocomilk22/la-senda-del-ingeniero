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
