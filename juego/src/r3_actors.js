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

