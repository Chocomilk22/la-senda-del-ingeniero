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
