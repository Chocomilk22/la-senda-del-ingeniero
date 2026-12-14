/* =====================================================================
   BIOMAS DEL VALLE: cada región con identidad propia y vida ambiental
   Pradera: molinos y flores · Bosque: árboles milenarios, raíces, ruinas
   con musgo y rayos de sol · Altos: agujas de roca y cuevas · Llanos:
   templo ancestral · Confín: basalto, lava y brasas · Lagos: islotes,
   nenúfares y juncos · Aves en bandada, mariposas, lluvia y aldeanos.
   ===================================================================== */
function dressGen(w,h,grid,kind,dP,dL,dV,ponds){
  const R=rng(2468),D=[],inP=(x,y,m)=>ponds.some(p=>Math.hypot(x-p.x,y-p.z)<p.r+(m||0));
  const cellsOk=(cx,cy,r,pd,allowForest)=>{for(let y=Math.floor(cy-r);y<=Math.ceil(cy+r);y++)for(let x=Math.floor(cx-r);x<=Math.ceil(cx+r);x++){
      if(x<3||y<3||x>w-4||y>h-4)return false;if(Math.hypot(x+.5-cx,y+.5-cy)>r)continue;
      if(grid[y][x]&&!(allowForest&&(kind[y][x]===1||kind[y][x]===2)))return false;if(dP[y][x]<pd||dL[y][x]<7.5||dV[y][x]<11||inP(x+.5,y+.5,1.5))return false}return true};
  const mark=(cx,cy,r)=>{for(let y=Math.floor(cy-r);y<=Math.ceil(cy+r);y++)for(let x=Math.floor(cx-r);x<=Math.ceil(cx+r);x++)if(Math.hypot(x+.5-cx,y+.5-cy)<=r&&grid[y]&&grid[y][x]!=null){grid[y][x]=2;kind[y][x]=7}};
  const place=(t,ri,n,r,pd,opt)=>{opt=opt||{};n=Math.round(n*Math.min(WSC*1.15,5.5));let k=0;for(let tr=0;tr<900&&k<n;tr++){const x=4+R()*(w-8),y=4+R()*(h-8);if(regionAt(x,y)!==ri)continue;
      if(D.some(d=>Math.hypot(d.x-x,d.y-y)<(opt.gap||r+3)))continue;if(!cellsOk(x,y,r,pd,opt.forest))continue;
      if(!opt.free)mark(x,y,opt.br||r*.7);D.push({t,x,y,s:.85+R()*.4,rot:R()*PI*2,ri});k++}};
  place('temple',3,1,4.8,3.2,{br:3.4,gap:20,forest:true});if(!D.some(d=>d.t==='temple'))for(const ri of [1,2,4]){place('temple',ri,1,4.8,3,{br:3.4,gap:20,forest:true});if(D.some(d=>d.t==='temple'))break}
  place('mill',0,3,1.6,3,{br:1.1,gap:12});
  place('gtree',1,8,1.8,3,{br:1.2,forest:true,gap:8});
  place('ruin',1,4,1.6,2.5,{br:.9});place('ruin',3,3,1.6,2.5,{br:.9});
  place('spire',2,10,1.3,2.5,{br:.9,gap:5,forest:true});place('cave',2,2,2.4,2.5,{br:1.8,gap:16,forest:true});
  place('basalt',4,9,1.4,2.5,{br:1,gap:5,forest:true});place('lava',4,5,1.8,3,{br:1.5,gap:7,forest:true});
  for(let k=0;k<12;k++)place('shaft',1,1,.6,1.5,{free:true,forest:true,gap:5});
  const fl=[];for(let k=0;k<2600&&fl.length<900;k++){const x=4+R()*(w-8),y=4+R()*(h-8),ri=regionAt(x,y);if(ri!==0&&ri!==3)continue;const cx=Math.floor(x),cy=Math.floor(y);
    if(grid[cy][cx]||dP[cy][cx]<1.6||inP(x,y,.5))continue;if(fbm2(x*.09+2,y*.09+7)<.48)continue;fl.push([x,y,R()])}
  D.flowers=fl;
  D.isl=[];for(const p of ponds){if(p.r>3.8)D.isl.push({x:p.x+(R()-.5)*p.r*.6,y:p.z+(R()-.5)*p.r*.6,s:.9+R()*.5})}
  bosqMenhirGen(D,w,h,grid,kind,dP,dL,dV,ponds);
  return D;
}

function buildDress(grp,D){
  if(!D)return;R3.dress={mills:[],shafts:[],lava:[],tor:[]};const R=rng(97);
  const M=(c,r,m)=>{const x=new THREE.MeshStandardMaterial({color:lc(c),roughness:r==null?.85:r,metalness:m||0});x.userData.lv=1;return x};
  const stone=M('#c9c0ae',.9),stoneD=M('#7a7266',.95);stone.map=stoneD.map=R3.tex.rock||null;const plaster=M('#efe6d4',.92),roofM=M('#8a3a26',.7),woodM=MT.wood||M('#6a4a2a'),sail=M('#f2ead8',.9),basM=M('#2a2a30',.85),dark=new THREE.MeshBasicMaterial({color:0x050508});dark.userData.lv=1;
  const add=(geo,m,x,y,z,o)=>{const ms=new THREE.Mesh(trackGeo(geo),m);ms.position.set(x,y,z);ms.castShadow=!(o&&o.noCast);ms.receiveShadow=true;grp.add(ms);return ms};
  const leaves=[],leavesB=[],moss=[],roots=[],trunks=[],spires=[],bas=[],pil=[],caps=[],drums=[],cobs=[];
  const torchPos=[];
  for(const d of D){const x=d.x,z=d.y,s=d.s;
    if(d.t==='mill'){add(new THREE.CylinderGeometry(.85*s,1.2*s,4.6*s,12),plaster,x,2.3*s,z);add(new THREE.ConeGeometry(1.15*s,1.5*s,12),roofM,x,5.35*s,z);
      const dr=add(new THREE.BoxGeometry(.6,1.1,.08),woodM,x+Math.cos(d.rot)*1.16*s,.55,z+Math.sin(d.rot)*1.16*s);dr.rotation.y=-d.rot+PI/2;
      const bl=new THREE.Group();bl.position.set(x+Math.cos(d.rot)*1.05*s,4.3*s,z+Math.sin(d.rot)*1.05*s);bl.rotation.y=-d.rot+PI/2;grp.add(bl);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.3,10),woodM);hub.rotation.x=PI/2;bl.add(hub);
      const rot=new THREE.Group();bl.add(rot);for(let i=0;i<4;i++){const a=new THREE.Group();a.rotation.z=i*PI/2;rot.add(a);const arm=new THREE.Mesh(new THREE.BoxGeometry(.1,2.9*s,.06),woodM);arm.position.y=1.5*s;arm.castShadow=true;a.add(arm);
        const sl=new THREE.Mesh(new THREE.BoxGeometry(.6*s,2.1*s,.02),sail);sl.position.set(.36*s,1.8*s,.03);sl.castShadow=true;a.add(sl)}
      R3.dress.mills.push({rot,sp:.6+R()*.4})}
    else if(d.t==='gtree'){const H=7.5*s;trunks.push([x,H/2,z,s,s*H/7.5,s,0,d.rot,0]);
      for(let i=0;i<7;i++){const a=d.rot+i/7*PI*2+R()*.3,L=1.6+R()*1.2;roots.push([x+Math.cos(a)*(.9*s+L*.35),.22,z+Math.sin(a)*(.9*s+L*.35),.32*s,L,.32*s,0,-a,-(PI/2+.22)])}
      for(let i=0;i<95;i++){const a=R()*PI*2,r=Math.sqrt(R())*3.6*s,hy=H*.82+(R()-.35)*2.6*s;(i%3?leaves:leavesB).push([x+Math.cos(a)*r,hy,z+Math.sin(a)*r,2.8*s,2.8*s,2.8*s,R()*6,R()*6,R()*6])}
      for(let i=0;i<5;i++){const a=R()*PI*2;moss.push([x+Math.cos(a)*1.2*s,.06,z+Math.sin(a)*1.2*s,.6,.14,.6,0,0,0])}}
    else if(d.t==='ruin'){const n=3+((R()*3)|0);for(let i=0;i<n;i++){const a=d.rot+i/n*PI*2,r=1.1,hh2=.8+R()*2.4,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,tl=(R()-.5)*.25;
        pil.push([px,hh2/2,pz,1,hh2,1,tl,R()*3,tl*.5]);if(R()<.5)caps.push([px,hh2+.1,pz,1,1,1,tl,R()*3,0]);moss.push([px,hh2+.02,pz,.42,.12,.42,0,0,0])}
      drums.push([x+Math.cos(d.rot+.6)*.4,.3,z+Math.sin(d.rot+.6)*.4,1,1.3,1,PI/2,d.rot,0]);moss.push([x,.05,z,.9,.1,.9,0,0,0])}
    else if(d.t==='spire'){spires.push([x,2.2*s,z,1.1*s,4.6*s,1.1*s,(R()-.5)*.15,d.rot,(R()-.5)*.15]);spires.push([x+.9,.7,z+.4,.7,1.4,.7,0,d.rot*2,0])}
    else if(d.t==='cave'){const m=add(rockGeo(61,3),stoneD,x,1.2,z);m.scale.set(3.4,2.6,2.8);m.rotation.y=d.rot;
      const ar=add(new THREE.CircleGeometry(1.35,24,0,PI),dark,x+Math.cos(d.rot)*2.75,0,z+Math.sin(d.rot)*2.75,{noCast:true});ar.rotation.y=-d.rot+PI/2;
      R3.dress.tor.push({x:x+Math.cos(d.rot)*2.9,z:z+Math.sin(d.rot)*2.9,c:'#7fb8ff'})}
    else if(d.t==='basalt'){for(let i=0;i<13;i++){const a=R()*PI*2,r=Math.sqrt(R())*1.3,hh2=.6+R()*3.6*(1-r/1.6);bas.push([x+Math.cos(a)*r,hh2/2,z+Math.sin(a)*r,1,hh2,1,0,R()*1,0])}}
    else if(d.t==='lava'){R3.dress.lava.push({x,z,r:1.5*s});for(let i=0;i<9;i++){const a=i/9*PI*2,r=1.6*s;bas.push([x+Math.cos(a)*r,.2,z+Math.sin(a)*r,1.1,.4+R()*.5,1.1,0,R(),0])}}
    else if(d.t==='shaft')R3.dress.shafts.push({x,z,o:R()*6});
    else if(d.t==='temple'){
      add(new THREE.BoxGeometry(10,.45,10),stone,x,.22,z);add(new THREE.BoxGeometry(8.2,.45,8.2),stone,x,.67,z);add(new THREE.BoxGeometry(6.4,.45,6.4),stone,x,1.12,z);
      for(let i=0;i<10;i++){const a=d.rot+i/10*PI*2,px=x+Math.cos(a)*3.9,pz=z+Math.sin(a)*3.9,broken=i%4===3,hh2=broken?1.6+R():4.4;
        add(new THREE.CylinderGeometry(.34,.4,hh2,12),stone,px,1.35+hh2/2,pz);if(!broken){add(new THREE.BoxGeometry(.95,.3,.95),stone,px,1.35+hh2+.15,pz)}else moss.push([px,1.37+hh2,pz,.45,.12,.45,0,0,0])}
      for(let i=0;i<10;i+=2){if(i%4===2)continue;const a1=d.rot+i/10*PI*2,a2=d.rot+(i+1)/10*PI*2,mx=x+(Math.cos(a1)+Math.cos(a2))/2*3.9,mz=z+(Math.sin(a1)+Math.sin(a2))/2*3.9,l=add(new THREE.BoxGeometry(2.6,.36,.7),stone,mx,6.12,mz);l.rotation.y=-(a1+a2)/2+PI/2}
      add(new THREE.BoxGeometry(1.6,1,1),stoneD,x,1.85,z);
      const rm=new THREE.MeshBasicMaterial({color:new THREE.Color(.6,2.4,2.6),toneMapped:false});rm.userData.lv=1;
      const ring=add(new THREE.TorusGeometry(.95,.05,8,48),rm,x,3.4,z,{noCast:true});const ring2=add(new THREE.TorusGeometry(.7,.03,8,40),rm,x,3.4,z,{noCast:true});
      R3.dress.rune={ring,ring2,x,z};
      for(const [ox,oz] of [[-4.6,-4.6],[4.6,-4.6],[-4.6,4.6],[4.6,4.6]])torchPos.push([x+ox,z+oz]);
      for(let i=0;i<14;i++){const a=R()*PI*2,r=5.4+R()*1.8;cobs.push([x+Math.cos(a)*r,.12,z+Math.sin(a)*r,.6+R()*.5,.3+R()*.3,.5+R()*.4,R(),R()*3,R()])}}
  }
  if(trunks.length)grp.add(inst(trackGeo(new THREE.CylinderGeometry(.75,1.35,7.5,14)),bosqMats().bark,trunks));
  if(roots.length)grp.add(inst(trackGeo(new THREE.ConeGeometry(1,1,8)),bosqMats().bark,roots));
  grp.add(instC(trackGeo(new THREE.PlaneGeometry(1,1)),MT.leaf,leaves,null,24));grp.add(instC(trackGeo(new THREE.PlaneGeometry(1,1)),MT.leafA,leavesB,null,24));
  if(moss.length)grp.add(inst(trackGeo(new THREE.SphereGeometry(1,12,8)),MT.moss,moss,{noCast:true}));
  if(pil.length)grp.add(inst(trackGeo(new THREE.CylinderGeometry(.34,.4,1,12)),stone,pil));
  if(caps.length)grp.add(inst(trackGeo(new THREE.BoxGeometry(.85,.26,.85)),stone,caps));
  if(drums.length)grp.add(inst(trackGeo(new THREE.CylinderGeometry(.36,.36,1,12)),stone,drums));
  if(spires.length)grp.add(inst(rockGeo(73,3),stoneD,spires));
  if(bas.length)grp.add(inst(trackGeo(new THREE.CylinderGeometry(.32,.36,1,6)),basM,bas));
  if(cobs.length)grp.add(inst(rockGeo(19,2),stone,cobs));
  if(torchPos.length)buildTorchesAt(grp,ENVS.world,torchPos);
  bosqMenhirBuild(grp,D,stoneD);
  {const ash=new THREE.MeshStandardMaterial({color:0x2a2420,roughness:1,map:R3.tex.dirt||null,alphaMap:discTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});ash.userData.lv=1;
   const rockF=new THREE.MeshStandardMaterial({color:0x8a8478,roughness:1,map:R3.tex.rock||null,alphaMap:discTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});rockF.userData.lv=1;
   const cg=trackGeo(new THREE.CircleGeometry(1,36));cg.rotateX(-PI/2);const A2=[],B2=[];
   for(const d of D){if(d.t==='lava'||d.t==='basalt')A2.push([d.x,.025,d.y,7,1,7,0,d.rot,0]);else if(d.t==='spire'||d.t==='cave')B2.push([d.x,.025,d.y,5,1,5,0,d.rot,0]);else if(d.t==='temple')B2.push([d.x,.022,d.y,8,1,8,0,0,0])}
   if(A2.length)grp.add(inst(cg,ash,A2,{noCast:true}));if(B2.length)grp.add(inst(cg,rockF,B2,{noCast:true}))}
  /* lava animada */
  if(R3.dress.lava.length){const lm=new THREE.ShaderMaterial({uniforms:{uT:WINDU.uTime},vertexShader:'varying vec2 vU;void main(){vU=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform float uT;varying vec2 vU;float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vU*2.2;float n=vn(p+vec2(uT*.3,uT*.17))*.6+vn(p*2.3-vec2(uT*.21,uT*.4))*.4;float cr=smoothstep(.55,.75,n);
 vec3 c=mix(vec3(3.2,1.1,.15),vec3(.08,.03,.02),cr);c+=vec3(1.2,.5,.05)*pow(1.-cr,4.)*(.6+.4*sin(uT*2.+n*6.));gl_FragColor=vec4(c,1.);}`,toneMapped:false});lm.userData.lv=1;
    for(const L of R3.dress.lava){const g=trackGeo(new THREE.CircleGeometry(L.r,28));g.rotateX(-PI/2);const m=new THREE.Mesh(g,lm);m.position.set(L.x,.05,L.z);grp.add(m)}}
  /* flores */
  if(D.flowers&&D.flowers.length){const fl=[],st=[],cols=['#ff8ab0','#ffffff','#ffe27a','#b8a0ff','#ff9a5a','#7fd8ff'].map(c=>col3(c));
    for(const [x,z,r] of D.flowers){const c=cols[(r*cols.length)|0];for(let j=0;j<5;j++){const ox=x+(hh(x*7+j,z)-.5)*.9,oz=z+(hh(x,z*5+j)-.5)*.9,hg=.18+hh(j,x)*.16;fl.push([ox,hg,oz,.055,.04,.055,0,0,0,c]);st.push([ox,hg/2,oz,.012,hg,.012,0,0,0])}}
    const fm=new THREE.MeshStandardMaterial({roughness:.55,emissive:0x111111});fm.userData.lv=1;grp.add(instC(trackGeo(new THREE.IcosahedronGeometry(1,0)),fm,fl,{noShadow:true,noCast:true},16));
    const sm=M('#3a7a2a',.8);grp.add(instC(trackGeo(new THREE.CylinderGeometry(1,1,1,4)),sm,st,{noShadow:true,noCast:true},16))}
  /* lagos: islotes, nenúfares y juncos */
  {const lil=[],reed=[],isl=[];for(const p of G.ponds||[]){for(let i=0;i<Math.round(p.r*5);i++){const a=R()*PI*2,r=Math.sqrt(R())*p.r*.85;lil.push([p.x+Math.cos(a)*r,.06,p.z+Math.sin(a)*r,.22+R()*.14,1,.22+R()*.14,0,R()*6,0])}
      for(let i=0;i<Math.round(p.r*9);i++){const a=R()*PI*2,r=p.r*(.92+R()*.18),hg=.5+R()*.7;reed.push([p.x+Math.cos(a)*r,hg/2,p.z+Math.sin(a)*r,.02,hg,.02,(R()-.5)*.2,0,(R()-.5)*.2])}}
    for(const s of D.isl){isl.push([s.x,.02,s.y,1.1*s.s,.35*s.s,.9*s.s,0,R()*6,0]);for(let i=0;i<10;i++){const a=R()*PI*2,r=R()*.8*s.s;reed.push([s.x+Math.cos(a)*r,.6,s.y+Math.sin(a)*r,.02,.9,.02,0,0,0])}}
    const lg=trackGeo(new THREE.CircleGeometry(1,12,.3,PI*1.8));lg.rotateX(-PI/2);const lm=M('#3f7a34',.6);lm.side=THREE.DoubleSide;if(lil.length)grp.add(inst(lg,lm,lil,{noCast:true}));
    if(reed.length)grp.add(inst(trackGeo(new THREE.CylinderGeometry(1,1,1,5)),M('#6a8a3a',.8),reed,{noCast:true}));
    if(isl.length)grp.add(inst(rockGeo(33,3),MT.moss,isl))}
}

/* ---------------- vida: molinos, rayos de luz, brasas, mariposas, aves, lluvia, aldeanos ---------------- */
function mkButterfly(c){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:lc(c),side:THREE.DoubleSide,transparent:true,opacity:.95});const wg=new THREE.PlaneGeometry(.12,.09);wg.translate(.06,0,0);
  const l=new THREE.Mesh(wg,m),r=new THREE.Mesh(wg,m);r.rotation.y=PI;g.add(l,r);g.userData={l,r};return g}
function mkBird(){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:0x1a1a22,side:THREE.DoubleSide,fog:true});const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.12,0,0,.14,.7,0,0],3));
  const l=new THREE.Mesh(wg,m),r=new THREE.Mesh(wg,m);r.scale.x=-1;const b=new THREE.Mesh(new THREE.ConeGeometry(.06,.4,5),m);b.rotation.x=PI/2;g.add(l,r,b);g.userData={l,r};return g}
function biomeSync(dt,cam){
  const world=!!(G.L&&G.L.world),D=R3.dress;
  const LF=R3.life||(R3.life={bf:[],birds:[],rain:null});
  WETU.uWet.value=world?G.wet||0:0;WETU.uRainR.value=world?G.rain||0:0;
  if(!world){bosqOff();for(const b of LF.bf)b.g.visible=false;for(const b of LF.birds)b.g.visible=false;if(LF.rain)LF.rain.visible=false;return}
  const I=todInfo(),day=1-I.nk,p=G.p,px=p.x/T,pz=p.y/T;
  if(D){for(const m of D.mills)m.rot.rotation.z-=dt*m.sp*(1+(G.rain||0));
    bosqSync(dt,cam,px,pz,day);
    for(const L of D.lava){const dd=Math.hypot(L.x-px,L.z-pz);if(dd>35)continue;glow(L.x,.4,L.z,L.r*3.2,'#ff6a1a',.35+.08*Math.sin(tt*2+L.x));
      for(let i=0;i<3;i++){const k=(tt*.45+i*.33+L.x*.1)%1,a=L.x*3+i*2.1+tt*.3;glow(L.x+Math.cos(a)*L.r*.5,.3+k*4.5,L.z+Math.sin(a)*L.r*.5,.18,'#ffb050',.8*(1-k))}}
    for(const t of D.tor){if(Math.hypot(t.x-px,t.z-pz)<35)glow(t.x,.9,t.z,1.6,t.c,.18+.06*Math.sin(tt*3+t.x))}
    if(D.rune){const r=D.rune;r.ring.rotation.set(PI/2+Math.sin(tt*.5)*.3,tt*.6,0);r.ring2.rotation.set(Math.cos(tt*.4)*.4,tt*-.9,PI/2);if(Math.hypot(r.x-px,r.z-pz)<45)glow(r.x,3.4,r.z,3.2,'#7fe8ff',.35+.1*Math.sin(tt*2))}}
  /* mariposas (de día, en pradera y bosque) */
  if(!LF.bf.length)for(let i=0;i<16;i++){const g=mkButterfly(['#ffd84a','#ff8ab0','#7fd8ff','#ffffff','#ff9a5a','#b8a0ff'][i%6]);SCENE.add(g);LF.bf.push({g,x:0,z:0,y:0,o:i*1.7,ok:false})}
  const reg=G.reg==null?0:G.reg,bfOn=day>.5&&(reg===0||reg===1||reg===3)&&!(G.rain>.3);
  for(const b of LF.bf){if(!bfOn){b.g.visible=false;b.ok=false;continue}
    if(!b.ok||Math.hypot(b.x-px,b.z-pz)>14){const a=Math.random()*PI*2,r=4+Math.random()*9;b.x=px+Math.cos(a)*r;b.z=pz+Math.sin(a)*r;b.ok=true}
    const t=tt+b.o;b.x+=Math.cos(t*.7+b.o)*dt*.9;b.z+=Math.sin(t*.53+b.o*2)*dt*.9;b.y=.5+Math.sin(t*1.3)*.35+.3*Math.sin(t*.37);
    b.g.visible=true;b.g.position.set(b.x,b.y,b.z);b.g.rotation.y=t*.7+b.o;const f=Math.sin(t*22)*1.1;b.g.userData.l.rotation.z=f;b.g.userData.r.rotation.z=-f+PI}
  /* aves en bandada */
  if(!LF.birds.length)for(let f=0;f<2;f++)for(let i=0;i<9;i++){const g=mkBird();SCENE.add(g);LF.birds.push({g,f,i})}
  for(const b of LF.birds){const fa=tt*.045+b.f*PI,cx=px+Math.cos(fa)*32,cz=pz+Math.sin(fa)*26,row=b.i===0?0:Math.ceil(b.i/2),sd=b.i%2?1:-1,dir=fa+PI/2;
    const ox=-Math.cos(dir)*row*1.1+Math.cos(dir+PI/2)*sd*row*.9,oz=-Math.sin(dir)*row*1.1+Math.sin(dir+PI/2)*sd*row*.9;
    b.g.visible=I.nk<.6;b.g.position.set(cx+ox,15+b.f*4+Math.sin(tt*.8+b.i)*.4,cz+oz);b.g.rotation.y=-dir+PI/2;const fl=Math.sin(tt*9+b.i*.7)*.6;b.g.userData.l.rotation.z=fl;b.g.userData.r.rotation.z=-fl;b.g.scale.setScalar(1.6)}
  /* lluvia */
  const rn=G.rain||0;
  if(rn>.01){if(!LF.rain){const n=1400,g=new THREE.BufferGeometry(),pp=new Float32Array(n*6);g.setAttribute('position',new THREE.BufferAttribute(pp,3));const m=new THREE.LineBasicMaterial({color:0xaecbe8,transparent:true,opacity:.45,depthWrite:false,fog:false});
      LF.rain=new THREE.LineSegments(g,m);LF.rain.frustumCulled=false;LF.rain.userData={pp,n,seed:Array.from({length:n},()=>[Math.random()*30-15,Math.random()*14,Math.random()*30-15])};SCENE.add(LF.rain)}
    const R=LF.rain,u=R.userData;R.visible=true;R.material.opacity=.45*rn;const cx=cam.c[0],cz=cam.c[2],fall=(tt*16)%14;
    for(let i=0;i<u.n;i++){const q=u.seed[i],y=((q[1]-fall)%14+14)%14,x=cx+q[0],z=cz+q[2];u.pp.set([x,y,z,x-.05,y+.45,z-.03],i*6)}R.geometry.attributes.position.needsUpdate=true;
    SUN.intensity*=1-.6*rn;if(SCENE.fog)SCENE.fog.density*=1+1.4*rn;RN.toneMappingExposure*=1-.12*rn;ENV.sat=(ENVS.world.sat||1)*(1-.25*rn);
    if(Math.random()<dt*40*rn){const a=Math.random()*PI*2,r=Math.random()*9;part(p.x+Math.cos(a)*r*T,p.y+Math.sin(a)*r*T,'#bfd8f0',10)}}
  else if(LF.rain)LF.rain.visible=false;
}
function biomeTick(dt){
  /* clima: cielos despejados con lluvias de vez en cuando */
  if(G.wxT==null){G.wxT=90+Math.random()*120;G.wxR=0;G.rain=0}
  G.wxT-=dt;if(G.wxT<=0){G.wxR=G.wxR?0:1;G.wxT=G.wxR?60+Math.random()*60:180+Math.random()*200;if(G.wxR){msg('Empieza a llover sobre el Valle…',3);sfx('slow')}else msg('La lluvia se despeja',2.6)}
  G.rain+=((G.wxR||0)-G.rain)*Math.min(1,dt*.25);
  /* el suelo se empapa en unos segundos y tarda casi un minuto en secarse */
  {const tg=G.rain||0,w=G.wet||0;G.wet=w+(tg-w)*Math.min(1,dt*(tg>w?.45:.045))}
  rainAudio();
  /* aldeanos con rutina: pasean cerca de su sitio y se detienen a mirarte */
  for(const n of G.npcs||[]){if(!n.r)n.r=5;if(n.hx==null){n.hx=n.x;n.hy=n.y;n.wt=1+Math.random()*3}
    const dpl=hyp(G.p.x-n.x,G.p.y-n.y);
    if(dpl<4*T){n.face=Math.atan2(G.p.y-n.y,G.p.x-n.x);n.tx=null}
    else{n.wt-=dt;if(n.tx==null&&n.wt<=0){const a=Math.random()*PI*2,r=Math.random()*1.8*T;n.tx=n.hx+Math.cos(a)*r;n.ty=n.hy+Math.sin(a)*r;if(blocked(n.tx,n.ty,5))n.tx=null;n.wt=2+Math.random()*4}
      if(n.tx!=null){const dx=n.tx-n.x,dy=n.ty-n.y,dd=Math.hypot(dx,dy);if(dd<2){n.tx=null}else{const sp=20*dt;n.face=Math.atan2(dy,dx);const ox=n.x,oy=n.y;mv(n,dx/dd*sp,dy/dd*sp);if(hyp(n.x-ox,n.y-oy)<sp*.2)n.tx=null}}}
    heroAnim(n,dt)}
  /* el valle anuncia las regiones nuevas con un plano panorámico */
  if(G.regRev!=null&&state==='play'&&!playerBusy()&&!G.enemies.some(e=>!e.dead&&hyp(e.x-G.p.x,e.y-G.p.y)<140)){const r=G.regRev;G.regRev=null;regionReveal(r)}
}
function rainAudio(){
  const c=A.ctx;if(!c||!A.amb)return;if(!A.rainN){const nl=c.sampleRate*3,nb=c.createBuffer(1,nl,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<nl;i++)d[i]=Math.random()*2-1;
    const s=c.createBufferSource();s.buffer=nb;s.loop=true;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=2600;f.Q.value=.35;const g=c.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(A.amb);s.start();A.rainN=g}
  A.rainN.gain.setTargetAtTime((G&&G.L&&G.L.world&&state!=='title'?G.rain||0:0)*.075,c.currentTime,.6);
}
function regionReveal(ri){
  const D=G.wd&&G.wd.dress;if(!D)return;const p=G.p,px=p.x/T,pz=p.y/T;let best=null,bd=1e9;
  for(const d of D){if(d.ri!==ri||d.t==='shaft')continue;const pr=d.t==='temple'?-30:d.t==='mill'||d.t==='gtree'||d.t==='lava'?-8:0,dd=Math.hypot(d.x-px,d.y-pz)+pr;if(dd<bd){bd=dd;best=d}}
  if(!best||Math.hypot(best.x-px,best.y-pz)>60)return;
  const R=REG[ri],ox=best.x,oz=best.y,ht={temple:4,mill:4,gtree:7,spire:4,cave:2,lava:1,basalt:2,ruin:2}[best.t]||3;
  let dx=ox-px,dz=oz-pz;const dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;const qx=-dz,qz=dx,cam0=G.lastCam||gameCam();
  const A1=CV([px-dx*3+qx*1.5,2.4,pz-dz*3+qz*1.5],[px+dx*4,1.6,pz+dz*4],.8);
  const B1=CV([ox-dx*(9+ht)+qx*7,ht*1.4+3,oz-dz*(9+ht)+qz*7],[ox,ht*.55,oz],.66);
  G.regCard=null;
  cine([{d:1.2,cam:k=>lerpCam(cam0,A1,k)},{d:4.2,title:{a:'REGIÓN DESCUBIERTA',b:R.n,s:R.s,d:4},cam:k=>{const q=k*k*(3-2*k),c=lerpCam(A1,B1,q);c.e[1]+=Math.sin(q*PI)*3;return c},on:()=>sfx('reveal')},
    {d:1.1,cam:k=>lerpCam(B1,gameCam(),k)}],null,{bars:52});
}
