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
