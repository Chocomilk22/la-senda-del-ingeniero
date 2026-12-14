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
