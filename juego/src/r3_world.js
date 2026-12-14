/* ============================ ESCENARIOS ============================ */
const GLSL_NOISE=`float r3h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float r3n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r3h(i),r3h(i+vec2(1,0)),f.x),mix(r3h(i+vec2(0,1)),r3h(i+vec2(1,1)),f.x),f.y);}
float r3f(vec2 p){return r3n(p)*.5+r3n(p*2.03+3.1)*.28+r3n(p*4.3+7.7)*.14+r3n(p*8.9+1.3)*.08;}`;
/* suelo mojado por la lluvia (solo el Valle): uWet = cuánto se ha empapado (tarda en secarse), uRainR = lluvia ahora (ondas en los charcos) */
const WETU={uWet:{value:0},uRainR:{value:0}};
/* charcos y suelo mojado, común al suelo de los niveles y al terreno: oscurece, da brillo y alisa el relieve en los charcos,
   con ondas de gotas mientras llueve. Solo trabaja si hay humedad (rama uniforme, sin coste con el suelo seco). */
const GLSL_WET=`vec2 wetRip(vec2 p,float t){vec2 id=floor(p),f=fract(p);float h=r3h(id);vec2 c=vec2(r3h(id+1.7),r3h(id+5.3))*.5+.25;
  float ph=fract(t*.8+h),R=ph*.2,w=1.-ph;vec2 d=f-c;float r=length(d),x=(r-R)*30.,s=-2.*x*30.*exp(-x*x)*w;return r>1e-4?d/r*s*.01:vec2(0.);}
float wetPud(vec2 xz,float wet){return smoothstep(.57,.67,r3f(xz*.21+1.7))*smoothstep(.3,.8,wet);}`;
const FLOORU={uPond:{value:[new V3(-99,-99,0),new V3(-99,-99,0)]},uTime:WINDU.uTime,uWet:WETU.uWet,uRainR:WETU.uRainR};
/* suelo con mezcla de texturas en espacio de mundo, estanques con cáusticas y efectos por estilo */
function floorMat(kind,opts){
  const T2=R3.tex,o=opts||{};let m;
  const rp=(t,s)=>{if(!t)return null;const c=t.clone();c.repeat.set(s,s);c.needsUpdate=true;return c};
  if(kind==='grass')m=new THREE.MeshStandardMaterial({map:rp(T2.grass,o.rep||1),normalMap:rp(T2.grass_n,(o.rep||1)*4),roughness:.95,normalScale:new THREE.Vector2(.8,.8)});
  else if(kind==='ground')m=new THREE.MeshStandardMaterial({map:rp(T2.ground,o.rep||1),normalMap:rp(T2.ground_n,o.rep||1),roughness:.95,color:col3(o.tint||'#ffffff')});
  else if(kind==='sand')m=new THREE.MeshStandardMaterial({map:rp(T2.sand||T2.ground,(o.rep||1)*.7),normalMap:rp(T2.ground_n,o.rep||1),normalScale:new THREE.Vector2(.6,.6),roughness:.96,color:col3(o.tint||'#ffffff')});
  else if(kind==='cobble')m=new THREE.MeshStandardMaterial({map:rp(T2.cobble||T2.floor,(o.rep||1)*.8),normalMap:rp(T2.cobble_n||T2.floor_n,(o.rep||1)*.8),normalScale:new THREE.Vector2(1.2,1.2),roughness:.88,color:col3(o.tint||'#ffffff')});
  else if(kind==='wood')m=new THREE.MeshStandardMaterial({map:rp(T2.wood,o.rep||1),bumpMap:rp(T2.wood_b,o.rep||1),roughnessMap:rp(T2.wood_r,o.rep||1),bumpScale:.015});
  else if(kind==='brick')m=new THREE.MeshStandardMaterial({map:rp(T2.brick,o.rep||1),bumpMap:rp(T2.brick_b,o.rep||1),bumpScale:.03,roughness:.88});
  else if(kind==='tiles'||kind==='marble')m=new THREE.MeshStandardMaterial({map:rp(T2.floor,o.rep||1),normalMap:rp(T2.floor_n,o.rep||1),roughness:kind==='marble'?.3:.38,color:col3(o.tint||'#ffffff').multiplyScalar(.82),envMapIntensity:.55});
  else if(kind==='tech')m=new THREE.MeshStandardMaterial({color:0x0e1622,metalness:.8,roughness:.32,normalMap:rp(T2.floor_n,o.rep||1),normalScale:new THREE.Vector2(.4,.4)});
  else m=new THREE.MeshStandardMaterial({color:col3(o.tint||'#18101f'),metalness:.25,roughness:.1,normalMap:rp(T2.floor_n,o.rep||1),normalScale:new THREE.Vector2(.25,.25),envMapIntensity:1.4});
  const acc=col3(o.acc||'#ffffff'),mix2=kind==='grass'?.8:kind==='ground'?.55:kind==='cobble'?.35:kind==='sand'?.0:0,second=kind==='grass'?(T2.dirt||T2.ground):kind==='cobble'?(T2.dirt||T2.ground):T2.grass;
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,FLOORU);sh.uniforms.uSecond={value:second};sh.uniforms.uCaus={value:T2.caustic};sh.uniforms.uAcc={value:acc};
    sh.vertexShader='varying vec3 vWp;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader='varying vec3 vWp;uniform vec3 uPond[2];uniform float uTime,uWet,uRainR;uniform sampler2D uSecond,uCaus;uniform vec3 uAcc;\n'+GLSL_NOISE+'\n'+GLSL_WET+'\n'+sh.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
${mix2>0?`{float k=smoothstep(.56,.76,r3f(vWp.xz*.16+5.3))*${mix2.toFixed(2)};vec3 s2=texture2D(uSecond,vWp.xz*.33).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,s2*${kind==='grass'?'.9':'1.1'},k);}
diffuseColor.rgb*=.86+.28*r3f(vWp.xz*.5);`:''}
float pondK=0.;for(int i=0;i<2;i++){float pd=length(vWp.xz-uPond[i].xy)-uPond[i].z;float wt=1.-smoothstep(-.1,.45,pd);diffuseColor.rgb*=1.-wt*.45;float iw=1.-smoothstep(-.2,0.,pd);pondK=max(pondK,iw*clamp(-pd/max(uPond[i].z,.1)*1.5+.4,0.,1.));}
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.07,.06),pondK*.85);
float wetK=0.,pud=0.;if(uWet>.001){wetK=uWet*(1.-pondK);pud=wetK*wetPud(vWp.xz,uWet);diffuseColor.rgb*=1.-.33*wetK;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.5,pud);}`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
if(wetK>0.){roughnessFactor=mix(roughnessFactor,.3,wetK*.85);roughnessFactor=mix(roughnessFactor,.04,pud);}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(pud>.01){vec2 g=vec2(0.);if(uRainR>.01)g=(wetRip(vWp.xz*2.2,uTime)+wetRip(vWp.xz*2.9+11.,uTime*1.13+.5))*uRainR;
  vec3 nV=normalize((viewMatrix*vec4(normalize(vec3(-g.x,1.,-g.y)),0.)).xyz);normal=normalize(mix(normal,nV,pud*.92));}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
if(pondK>0.){float c1=texture2D(uCaus,vWp.xz*.35+vec2(uTime*.03,uTime*.02)).r,c2=texture2D(uCaus,vWp.xz*.27-vec2(uTime*.025,-uTime*.018)).r;totalEmissiveRadiance+=vec3(.5,.9,1.)*pow(min(c1,c2),1.5)*pondK*1.4;}
${kind==='tech'?`{vec2 g=abs(fract(vWp.xz)-.5);float ln=smoothstep(.475,.495,max(g.x,g.y));float pl=.5+.5*sin(uTime*2.+floor(vWp.x)*1.7+floor(vWp.z)*.9);float fl=smoothstep(.92,1.,fract(vWp.x*.125+vWp.z*.0625-uTime*.3));totalEmissiveRadiance+=uAcc*ln*(.25+pl*.5+fl*2.);}`:''}
${kind==='obsidian'?`{float c=abs(r3n(vWp.xz*1.3)-.5)+abs(r3n(vWp.xz*2.9+4.)-.5)*.5;float cr=(1.-smoothstep(0.,.022,c))*smoothstep(.3,.55,r3f(vWp.xz*.5));totalEmissiveRadiance+=uAcc*cr*(1.2+.6*sin(uTime*2.+vWp.x*.7));}`:''}
${kind==='marble'?`{float w=r3f(vWp.xz*.45);float vn=(1.-smoothstep(0.,.02,abs(sin(vWp.x*.55+vWp.z*.32+w*5.))))*smoothstep(.35,.6,r3f(vWp.xz*.3+4.));diffuseColor.rgb=mix(diffuseColor.rgb,uAcc*.9,vn*.7);}`:''}`);
  };
  m.customProgramCacheKey=()=>'floor2_'+kind;
  return m;
}
function precompile(){warmScene()}
function trackGeo(g){(R3.disp||(R3.disp=[])).push(g);return g}
function clearLevel(){
  if(R3.lvGroup){SCENE.remove(R3.lvGroup);R3.lvGroup.traverse(o=>{if(o.isMesh&&o.material&&o.material.userData.lv)o.material.dispose()})}
  for(const g of R3.disp||[])g.dispose();R3.disp=[];
  for(const [k,v] of R3.vis)if(v.obj&&v.obj.parent)v.obj.parent.remove(v.obj);R3.vis.clear();
  R3.birds=[];R3.fires=[];R3.door=null;R3.ponds=[];R3.cutGrass=null;
}
function inst(geo,mat,list,opts){
  const n=list.length;if(!n)return opts&&opts.nullable?null:new THREE.Group();const im=new THREE.InstancedMesh(geo,mat,n),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new V3(),S=new V3();
  list.forEach((t,i)=>{P.set(t[0],t[1],t[2]);E.set(t[6]||0,t[7]||0,t[8]||0);Q.setFromEuler(E);S.set(t[3],t[4],t[5]);M.compose(P,Q,S);im.setMatrixAt(i,M);if(t[9])im.setColorAt(i,t[9])});
  im.castShadow=!(opts&&opts.noCast);im.receiveShadow=true;if(opts&&opts.noShadow){im.castShadow=false}
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.computeBoundingSphere();return im;
}
/* instancias por bloques espaciales: así la cámara y las sombras descartan lo que no se ve */
function instC(geo,mat,list,opts,cs){
  cs=cs||16;const g=new THREE.Group(),B=new Map();
  for(const t of list){const k=Math.floor(t[0]/cs)+','+Math.floor(t[2]/cs);let a=B.get(k);if(!a)B.set(k,a=[]);a.push(t)}
  for(const a of B.values()){const m=inst(geo,mat,a,opts);if(m)g.add(m)}
  return g;
}
function rockGeo(seed,det){
  const g=new THREE.IcosahedronGeometry(1,APL?Math.min(det||4,2):(det||4)),p=g.attributes.position;
  for(let i=0;i<p.count;i++){TV.fromBufferAttribute(p,i);const n=TV.clone().normalize();const d=1+(fbm2(n.x*1.6+seed,n.y*1.6+n.z*1.3+seed*.7)-.5)*.7+(vn(n.x*6+seed,n.z*6+n.y*4)-.5)*.12;TV.copy(n).multiplyScalar(d);if(TV.y<-.35)TV.y=-.35+(TV.y+.35)*.2;p.setXYZ(i,TV.x,TV.y,TV.z)}
  g.computeVertexNormals();fixN(g);return trackGeo(g);
}
function logGeo(len,r,seed){
  const g=new THREE.CylinderGeometry(r,r,len,18,Math.max(4,Math.round(len*4)),true),p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),t=y/len+.5,end=Math.min(t,1-t)<.04?.85:1;const k=(1+(vn(t*len*1.6+seed,a*1.3+seed)-.5)*.35+(vn(t*len*.5+seed*2,3)-.5)*.25)*end;p.setXYZ(i,x*k,y,z*k);uv.setXY(i,uv.getX(i)*2,uv.getY(i)*len*.8)}
  g.computeVertexNormals();fixN(g);return trackGeo(g);
}
function wallRuns(){
  const R=[],w=G.w,h=G.h,g=G.grid;
  for(let y=0;y<h;y++){let s=-1;for(let x=0;x<=w;x++){const on=x<w&&g[y][x]===1&&(y===0||y===h-1);if(on&&s<0)s=x;if(!on&&s>=0){if(x-s>=2)R.push({h:1,a:s,b:x,c:y});s=-1}}}
  for(let x=0;x<w;x++){let s=-1;for(let y=0;y<=h;y++){const on=y<h&&g[y][x]===1&&(x===0||x===w-1);if(on&&s<0)s=y;if(!on&&s>=0){if(y-s>=2)R.push({h:0,a:s,b:y,c:x});s=-1}}}
  return R;
}
function buildStatic(){
  if(!GLOK)return;
  const L=G.L,E=setEnv(L.th||'nature');
  if(!R3.ready){R3.pending=true;return}
  R3.pending=false;clearLevel();
  const grp=new THREE.Group();R3.lvGroup=grp;SCENE.add(grp);applySceneEnv(SCENE,E);
  if(L.world){buildWorld(grp,E);return}
  G.torches=[];if(E.wall==='roots')choosePonds();else G.ponds=[];
  const w=G.w,h=G.h,pal=L.pal,R=rng(4242+G.lvl*97),T2=R3.tex;
  /* --- suelo de la arena --- */
  const fk=E.floor,rep={sand:w/3,cobble:w/2.6,grass:w/3.2,ground:w/3,wood:w/2.5,brick:w/2.2,tiles:w/4,marble:w/4,tech:w/4,obsidian:w/4}[fk]||w/3;
  const fm=floorMat(fk,{rep:rep*(w+70)/w,tint:E.floorTint?E.floorTint:fk==='marble'?'#e8dcc4':fk==='obsidian'?mixc(pal.f2,'#000000',.4):(L.th==='market'?'#5a8a8a':L.th==='rooftop'?'#9a9098':'#ffffff'),acc:E.acc});fm.userData.lv=1;
  const fg=trackGeo(new THREE.PlaneGeometry(w+70,h+70,1,1));fg.rotateX(-PI/2);const floor=new THREE.Mesh(fg,fm);floor.position.set(w/2,-.005,h/2);floor.receiveShadow=true;grp.add(floor);
  /* --- muros --- */
  const runs=wallRuns(),stone=[],caps=[],strips=[],logs=[];
  if(E.wall==='roots'){
    for(const r of runs){const len=r.b-r.a,seed=r.a*7+r.c*13+(r.h?0:50);
      const lg=logGeo(len+.3,.46,seed),m=new THREE.Mesh(lg,MT.bark);m.castShadow=m.receiveShadow=true;
      if(r.h){m.rotation.z=PI/2;m.position.set((r.a+r.b)/2,.58,r.c+.5)}else{m.rotation.x=PI/2;m.position.set(r.c+.5,.58,(r.a+r.b)/2)}grp.add(m);
      for(let k=r.a;k<r.b-1;k+=3+((k*7)%2)){const l2=Math.min(2.6,r.b-k-.2),g2=logGeo(l2,.26,seed+k),m2=new THREE.Mesh(g2,MT.bark);m2.castShadow=true;m2.receiveShadow=true;
        if(r.h){m2.rotation.z=PI/2+(hh(k,seed)-.5)*.15;m2.position.set(k+l2/2+.2,1.12,r.c+.5+(hh(seed,k)-.5)*.15)}else{m2.rotation.x=PI/2;m2.rotation.z=(hh(k,seed)-.5)*.15;m2.position.set(r.c+.5+(hh(seed,k)-.5)*.15,1.12,k+l2/2+.2)}grp.add(m2)}
    }
    const moss=[],rocks=[],ivy=[],shroom=[];
    for(let ty=0;ty<h;ty++)for(let tx=0;tx<w;tx++){if(G.grid[ty][tx]!==1)continue;const s=hh(tx*7,ty*13);
      if(s>.4)moss.push([tx+.5+(s-.5)*.5,.98,ty+.5,.42,.12,.42,0,s*6,0]);
      rocks.push([tx+.5,.05,ty+.5,.5+s*.15,.32,.5+s*.1,0,s*6,0]);
      for(let k=0;k<3;k++){const sd=k%2?1:-1,hz=ty===0||ty===h-1,ox=hz?hh(tx,k)*.9+.05:.5+sd*.48,oz=hz?.5+sd*.48:hh(ty,k)*.9+.05;if(hh(tx+k,ty*3)<.55)ivy.push([tx+ox,.62,ty+oz,.5,1.0,.5,0,hz?(sd>0?0:PI):(sd>0?PI/2:-PI/2),0])}
      if(s<.25)for(let k=0;k<3;k++)shroom.push([tx+.3+k*.18,0,ty+(ty===0?1.02:ty===h-1?-.02:.5),.7+hh(k,tx)*.6,.7+hh(k,ty)*.6,.7+hh(k,tx)*.6,0,0,0])}
    const ig=trackGeo(new THREE.SphereGeometry(1,16,10));grp.add(inst(ig,MT.moss,moss));
    grp.add(inst(rockGeo(3,3),MT.rock,rocks));
    const pg=trackGeo(new THREE.PlaneGeometry(1,1));grp.add(inst(pg,MT.leaf,ivy,{noCast:true}));
    const sg=trackGeo(new THREE.CylinderGeometry(.02,.025,.1,6));sg.translate(0,.05,0);const cg=trackGeo(new THREE.SphereGeometry(.07,10,6,0,PI*2,0,PI/2));cg.translate(0,.09,0);
    const cm=new THREE.MeshStandardMaterial({color:0xf0e0c4,roughness:.7}),cm2=new THREE.MeshStandardMaterial({color:0xe08a50,roughness:.55});cm.userData.lv=cm2.userData.lv=1;
    grp.add(inst(sg,cm,shroom,{noCast:true}));grp.add(inst(cg,cm2,shroom,{noCast:true}));
  }else{
    const metal=E.wall==='metal',brick=E.wall==='brick';
    for(let ty=0;ty<h;ty++)for(let tx=0;tx<w;tx++){
      if(G.grid[ty][tx]!==1)continue;const s=hh(tx,ty),hz=ty===0||ty===h-1;
      if(metal){stone.push([tx+.5,.6,ty+.5,.96,1.2,.96,0,0,0]);caps.push([tx+.5,1.24,ty+.5,1.04,.12,1.04,0,0,0]);strips.push([tx+.5,.58,ty+.5,1.01,.05,1.01,0,0,0])}
      else{for(let r=0;r<3;r++){const y0=.06+r*.38,sp=.35+hh(tx*3+r,ty*5)*.3;for(let k=0;k<2;k++){const a=k?sp:0,b=k?1:sp,c=new THREE.Color().setScalar(.82+hh(tx*7+k,ty*11+r)*.3);
          if(hz)stone.push([tx+(a+b)/2,y0+.19,ty+.5,b-a-.03,.36,.9,0,0,0,c]);else stone.push([tx+.5,y0+.19,ty+(a+b)/2,.9,.36,b-a-.03,0,0,0,c])}}
        caps.push([tx+.5,1.22,ty+.5,1.08,.14,1.08,0,0,0]);if((tx+ty)&1)caps.push([tx+.5,1.42,ty+.5,.72,.28,.72,0,0,0])}
    }
    const bg=trackGeo(new THREE.RoundedBoxGeometry(1,1,1,3,.06));
    let wm;if(metal)wm=MT.darkMetal;else if(brick)wm=MT.brick;else{wm=MT.rock.clone();wm.color=col3(E.stoneTint||pal.wall);wm.userData.lv=1}
    grp.add(inst(bg,wm,stone));
    let cm=metal?MT.metal:wm;grp.add(inst(bg,cm,caps));
    if(strips.length){const sm=new THREE.MeshBasicMaterial({color:col3(E.acc).multiplyScalar(2.2),toneMapped:false});sm.userData.lv=1;grp.add(inst(trackGeo(new THREE.BoxGeometry(1,1,1)),sm,strips,{noShadow:true}))}
  }
  buildObstacles(grp,E,L,pal);
  buildTorches(grp,E);
  buildVegetation(grp,E,L);
  buildOutside(grp,E,L,pal,R);
  buildDoor(grp,E,L);
  buildPondMeshes(grp);
  precompile();lodBuild(grp);
  FLOORU.uPond.value.forEach((v,i)=>{const p=G.ponds[i];if(p)v.set(p.x,p.z,p.r);else v.set(-99,-99,0)});
}
function buildObstacles(grp,E,L,pal,lst){
  const list=lst||[];if(!lst)for(let ty=0;ty<G.h;ty++)for(let tx=0;tx<G.w;tx++)if(G.grid[ty][tx]===2)list.push([tx,ty,hh(tx*31,ty*17)]);
  if(!list.length)return;const st=E.obst,bg=trackGeo(new THREE.RoundedBoxGeometry(1,1,1,2,.04));
  if(st==='rock'){const vars=[0,1,2,3].map(k=>({g:rockGeo(k*11+1,4),l:[]}));for(const [x,y,s] of list){const hh2=.7+s*.5;vars[(s*4)|0].l.push([x+.5,hh2*.42,y+.5,.5,hh2*.6,.5,0,s*9,0]);if(s>.5)vars[(s*7|0)%4].l.push([x+.18+s*.2,.12,y+.8,.2,.18,.18,0,s*5,0])}for(const v of vars){const m=inst(v.g,MT.rock,v.l);if(m)grp.add(m)}}
  else if(st==='server'){const b=[],led=[];for(const [x,y] of list){b.push([x+.5,.75,y+.5,.84,1.5,.8,0,0,0]);for(let i=0;i<7;i++)for(const sd of [-1,1])led.push([x+.3+hh(i,x)*.25,.2+i*.18,y+.5+sd*.405,.18+hh(x,i)*.25,.025,.012,0,0,0,hh(x+i,y)<.2?new THREE.Color(3,.4,.6):col3(E.acc).multiplyScalar(2.5)])}grp.add(inst(bg,MT.darkMetal,b));const lm=new THREE.MeshBasicMaterial({toneMapped:false});lm.userData.lv=1;grp.add(inst(trackGeo(new THREE.BoxGeometry(1,1,1)),lm,led,{noShadow:true}))}
  else if(st==='shelf'){const b=[],bk=[];const bc=['#8a2a2a','#2a4a7a','#2a6a3a','#7a6a2a','#5a2a6a','#a85a2a','#d8c8a0'];for(const [x,y] of list){b.push([x+.5,.8,y+.5,.9,1.6,.55,0,0,0]);for(let r=0;r<4;r++){let xx=x+.1;while(xx<x+.88){const bw=.05+hh(xx*50,r+y)*.06,bh=.22+hh(xx*30,r*3+x)*.1;for(const zz of [y+.2,y+.8])bk.push([xx+bw/2,.08+r*.37+bh/2,zz,bw,bh,.14,0,0,0,col3(bc[(hh(xx*70,r)*7)|0])]);xx+=bw+.012}}}grp.add(inst(bg,MT.wood,b));const bm=new THREE.MeshStandardMaterial({roughness:.75});bm.userData.lv=1;grp.add(inst(trackGeo(new THREE.BoxGeometry(1,1,1)),bm,bk))}
  else if(st==='desk'){const top=[],leg=[],mon=[],scr=[];for(const [x,y] of list){top.push([x+.5,.66,y+.5,.88,.06,.76,0,0,0]);for(const p of [[.12,.18],[.88,.18],[.12,.82],[.88,.82]])leg.push([x+p[0],.33,y+p[1],.05,.66,.05,0,0,0]);mon.push([x+.38,.95,y+.5,.05,.34,.58,0,0,0]);scr.push([x+.41,.95,y+.5,.01,.3,.54,0,0,0])}
    grp.add(inst(bg,MT.wood,top));grp.add(inst(bg,MT.metal,leg));grp.add(inst(bg,MT.darkMetal,mon));const sm=new THREE.MeshBasicMaterial({color:col3(E.acc).multiplyScalar(1.6),toneMapped:false});sm.userData.lv=1;grp.add(inst(trackGeo(new THREE.BoxGeometry(1,1,1)),sm,scr,{noShadow:true}))}
  else if(st==='crystal'){const cr=[],base=[];for(const [x,y,s] of list){base.push([x+.5,.06,y+.5,.42,.16,.42,0,s*5,0]);for(let i=0;i<4;i++){const a=hh(x+i,y)*PI*2,d=.12+hh(i,x*y)*.18,hgt=.5+hh(x,i*3)*.8;cr.push([x+.5+Math.cos(a)*d,hgt*.45,y+.5+Math.sin(a)*d,.11,hgt,.11,Math.cos(a)*.3,a,Math.sin(a)*.3])}}
    grp.add(inst(rockGeo(9,3),MT.rock,base));const cm=new THREE.MeshPhysicalMaterial({color:col3(pal.deco),emissive:col3(pal.deco),emissiveIntensity:.6,roughness:.08,metalness:.1,clearcoat:1,transparent:true,opacity:.88});cm.userData.lv=1;const cg=trackGeo(new THREE.OctahedronGeometry(.5,0));cg.scale(1,1,1);grp.add(inst(cg,cm,cr))}
  else if(st==='gold'){const c=[],cr=[];for(const [x,y] of list){cr.push([x+.35,.25,y+.35,.5,.5,.5,0,0,0]);for(let i=0;i<5;i++)c.push([x+.65+(i%2)*.18,.04+Math.floor(i/2)*.09,y+.25+i*.11,.16,.08,.08,0,0,0]);c.push([x+.7,.2,y+.75,.38,.4,.38,0,0,0])}grp.add(inst(bg,MT.wood,cr));grp.add(inst(bg,MT.gold,c))}
  else if(st==='planter'){const b=[],l=[];for(const [x,y] of list){b.push([x+.5,.22,y+.5,.84,.44,.84,0,0,0]);for(let i=0;i<14;i++)l.push([x+.5+(hh(i,x)-.5)*.6,.6+hh(y,i)*.45,y+.5+(hh(x,i*3)-.5)*.6,.55,.55,.55,hh(i,1)*3,hh(i,2)*3,hh(i,3)*3])}const sm=MT.rock.clone();sm.color=col3('#c8b8a8');sm.userData.lv=1;grp.add(inst(bg,sm,b));grp.add(inst(trackGeo(new THREE.PlaneGeometry(1,1)),MT.leaf,l))}
  else{const b=[],m2=[];for(const [x,y,s] of list){b.push([x+.5,.36,y+.5,.86,.72,.86,0,s,0]);if(s>.4)b.push([x+.48,.94,y+.5,.55,.44,.55,0,s*3,0])}grp.add(inst(bg,MT.wood,b))}
}
function buildTorches(grp,E){
  const pos=[];for(let tx=4;tx<G.w-3;tx+=6)for(const z of [1.1,G.h-1.1]){if(G.grid[Math.floor(z)][tx]!==0)continue;pos.push([tx+.5,z])}
  buildTorchesAt(grp,E,pos);
}
function buildTorchesAt(grp,E,pos){
  for(const [x,z] of pos)G.torches.push({x,z,st:E.torch,c:E.flame});
  if(!pos.length)return;const st=E.torch;R3.fires=R3.fires||[];
  const pole=[],head=[];for(const [x,z] of pos){pole.push([x,.45,z,.07,.9,.07,0,0,0]);head.push([x,.95,z,.2,.12,.2,0,0,0])}
  const cg=trackGeo(new THREE.CylinderGeometry(1,1,1,10));
  if(st==='brazier'||st==='candle'){grp.add(inst(cg,MT.darkMetal,pole));const hg=trackGeo(new THREE.CylinderGeometry(1,.6,1,12,1,true));grp.add(inst(hg,MT.darkMetal,head))}
  else if(st==='lamp'){grp.add(inst(cg,MT.darkMetal,pos.map(p=>[p[0],.65,p[1],.06,1.3,.06,0,0,0])));const lm=new THREE.MeshBasicMaterial({color:col3(E.flame).multiplyScalar(2.5),toneMapped:false});lm.userData.lv=1;grp.add(inst(trackGeo(new THREE.SphereGeometry(1,16,10)),lm,pos.map(p=>[p[0],1.38,p[1],.13,.13,.13,0,0,0]),{noShadow:true}))}
  else if(st==='neon'){grp.add(inst(trackGeo(new THREE.BoxGeometry(1,1,1)),MT.darkMetal,pos.map(p=>[p[0],.6,p[1],.14,1.2,.14,0,0,0])));const lm=new THREE.MeshBasicMaterial({color:col3(E.flame).multiplyScalar(3),toneMapped:false});lm.userData.lv=1;grp.add(inst(trackGeo(new THREE.BoxGeometry(1,1,1)),lm,pos.map(p=>[p[0],.65,p[1],.16,1.05,.04,0,0,0]),{noShadow:true}))}
  else{const cm=new THREE.MeshPhysicalMaterial({color:col3(E.flame),emissive:col3(E.flame),emissiveIntensity:1.5,roughness:.05,transparent:true,opacity:.9});cm.userData.lv=1;grp.add(inst(trackGeo(new THREE.OctahedronGeometry(1,0)),cm,pos.map(p=>[p[0],.7,p[1],.16,.3,.16,0,0,0])))}
  if(st==='brazier'||st==='candle'){for(const [x,z] of pos){const sm=new THREE.SpriteMaterial({map:R3.tex.fire,color:0xffffff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false});sm.map=R3.tex.fire.clone();sm.map.repeat.set(1/8,1/8);sm.map.needsUpdate=true;const sp=new THREE.Sprite(sm);sp.scale.set(.55,.8,1);sp.position.set(x,1.25,z);grp.add(sp);R3.fires.push({sp,o:Math.random()*64})}}
}
function buildVegetation(grp,E,L){
  const dens=(E.grass||0)*QL.grass*(G.L&&G.L.world?1:Math.min(1,900/Math.max(1,G.free.length)));
  const cg=trackGeo(new THREE.BufferGeometry());{const P=[],U=[],I=[];for(let k=0;k<3;k++){const a=k*PI/3,c=Math.cos(a)*.3,s=Math.sin(a)*.3,o=P.length/3;P.push(-c,0,-s,c,0,s,c,.42,s,-c,.42,-s);U.push(0,0,1,0,1,1,0,1);I.push(o,o+1,o+2,o,o+2,o+3)}cg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));cg.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));cg.setIndex(I);cg.computeVertexNormals();const n=cg.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0)}
  R3.grassGeo=cg;
  if(dens>0){const l=[];for(const f of G.free){const x=f[0],y=f[1];if(inPond(x+.5,y+.5))continue;const n=Math.round(5*dens+hh(x,y)*3*dens);for(let k=0;k<n;k++){const px=x+hh(x*3+k,y)*1,pz=y+hh(x,y*5+k),s=.6+hh(k,x+y)*.7;l.push([px,0,pz,s,s*(.8+hh(y,k)*.6),s,0,hh(k*7,x)*PI,0])}}
    grp.add(instC(cg,MT.grassBlade,l,{noCast:true,noShadow:true},12))}
  if(E.wall==='roots'||L.th==='campus'){const fr=[];for(const f of G.free){const x=f[0],y=f[1];let adj=null;for(const d of [[1,0],[-1,0],[0,1],[0,-1]])if(G.grid[y+d[1]]&&G.grid[y+d[1]][x+d[0]]===1)adj=d;if(!adj||hh(x*5,y*3)>(E.wall==='roots'?.6:.3))continue;const cx=x+.5+adj[0]*.3,cz=y+.5+adj[1]*.3,s=.7+hh(x,y*7)*.5;for(let k=0;k<7;k++){const a=k/7*PI*2+hh(x,k);fr.push([cx,0,cz,.32*s,.95*s,1,-(.9+hh(k,y)*.3),a,0])}}
    const pg=trackGeo(new THREE.PlaneGeometry(1,1));pg.translate(0,.5,0);grp.add(inst(pg,MT.fern,fr,{noCast:true}))}
  /* hierba cortable (jugable): se ocultan las cortadas cada fotograma */
  if(G.grass&&G.grass.length){const l=G.grass.map(g=>[g.x/T,0,g.y/T,1.3,1.3,1.3,0,g.ph,0]);const m=inst(cg,MT.grassBlade,l,{noCast:true,nullable:true});if(m){m.castShadow=false;grp.add(m);R3.cutGrass={m,cut:G.grass.map(()=>false)}}}
}
function buildTree(trunks,leaves,x,y,z,s,k,leafMat){
  trunks.push([x,y+.9*s,z,.17*s,1.8*s,.17*s,(hh(k,1)-.5)*.1,hh(k,2)*6,(hh(k,3)-.5)*.1]);
  const cy=y+2.2*s;for(let i=0;i<46;i++){const a=hh(k,i)*PI*2,r=Math.sqrt(hh(i,k))*1.1*s,hy=(hh(k*3,i)-.4)*1.3*s;leaves.push([x+Math.cos(a)*r,cy+hy,z+Math.sin(a)*r,1.15*s,1.15*s,1.15*s,hh(i,1)*6,hh(i,2)*6,hh(i,3)*6])}
}
function buildOutside(grp,E,L,pal,R){
  const w=G.w,h=G.h,dOut=(x,z)=>{const dx=Math.max(-x,0,x-w),dz=Math.max(-z,0,z-h);return Math.hypot(dx,dz)};
  if(E.out==='nature'){
    const Hf=(x,z)=>{const d=dOut(x,z);if(d<1.4)return-.02;const n=fbm2(x*.07+3,z*.07+9);return(n-.42)*4.4*clamp((d-1.4)/7,0,1)+clamp((d-4)*.08,0,3)};
    const W2=w+90,H2=h+80,seg=150,g=trackGeo(new THREE.PlaneGeometry(W2,H2,seg,Math.round(seg*H2/W2)));g.rotateX(-PI/2);g.translate(w/2,0,h/2);const p=g.attributes.position;
    const wd=G.L&&G.L.world&&typeof gH==='function';if(wd)TER.force=true;
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),ins=x>=-.2&&x<=w+.2&&z>=-.2&&z<=h+.2;p.setY(i,wd?(ins?-40:Hf(x,z)+gH(x,z)):(ins?-.05:Hf(x,z)))}if(wd)TER.force=false;g.computeVertexNormals();
    const tm=floorMat(E.floor==='ground'?'ground':'grass',{rep:W2/3.2,tint:E.floorTint});tm.userData.lv=1;const ter=new THREE.Mesh(g,tm);ter.receiveShadow=true;grp.add(ter);
    const wg=trackGeo(new THREE.PlaneGeometry(400,400));wg.rotateX(-PI/2);const water=new THREE.Mesh(wg,MT.water);water.position.set(w/2,-.32,h/2);grp.add(water);R3.water=water;
    const tr=[],lv=[],rk=[];let n=0;for(let k=0;k<500&&n<80;k++){const x=-40+R()*(w+80),z=-36+R()*(h+72),d=dOut(x,z),y=Hf(x,z);if(d<8.5||d>34||y<-.1)continue;n++;buildTree(tr,lv,x,y,z,.85+R()*.65,k)}
    for(let k=0;k<60;k++){const x=-30+R()*(w+60),z=-28+R()*(h+56),d=dOut(x,z),y=Hf(x,z);if(d<2||d>28)continue;const s=.5+R()*1.3;rk.push([x,y+s*.25,z,s,s*.7,s*1.1,0,R()*6,0])}
    const tg=trackGeo(new THREE.CylinderGeometry(.7,1,1,10));grp.add(inst(tg,MT.bark,tr));const lp=trackGeo(new THREE.PlaneGeometry(1,1));grp.add(inst(lp,MT[E.leaf||'leaf'],lv));grp.add(inst(rockGeo(17,3),MT.rock,rk));
    const fr=[];for(let k=0;k<160;k++){const x=-6+R()*(w+12),z=-6+R()*(h+12),d=dOut(x,z);if(d<1.2||d>5.5)continue;const s=.8+R()*.8,y=Hf(x,z);for(let j=0;j<7;j++)fr.push([x,y,z,.35*s,1*s,1,-(.9+R()*.3),j/7*PI*2+R(),0])}
    const pg=trackGeo(new THREE.PlaneGeometry(1,1));pg.translate(0,.5,0);grp.add(inst(pg,MT.fern,fr,{noCast:true}));
    if(E.birds)spawnBirds(grp,w,h);
  }else if(E.out==='city'||E.out==='cyber'||E.out==='vault'){
    const fm=floorMat(E.floor==='grass'?'ground':(E.floor==='wood'?'tiles':E.floor),{rep:40,tint:'#5a5a62',acc:E.acc});fm.userData.lv=1;const og=trackGeo(new THREE.PlaneGeometry(220,220));og.rotateX(-PI/2);const of=new THREE.Mesh(og,fm);of.position.set(w/2,-.02,h/2);of.receiveShadow=true;grp.add(of);
    if(E.out==='city'){const mats=[1,2,4].map(r=>{const t=mkWindows(E.night||L.th==='library',E.neon);t.repeat.set(1,r*1.5);const m=new THREE.MeshStandardMaterial({map:t,roughness:.5,metalness:.3,emissiveMap:(E.night||L.th==='library')?t:null,emissive:(E.night||L.th==='library')?new THREE.Color(1,1,1):new THREE.Color(0,0,0),emissiveIntensity:1.4});m.userData.lv=1;return m}),bx=trackGeo(new THREE.BoxGeometry(1,1,1));
      for(let k=0;k<150;k++){const a=R()*PI*2,rad=Math.max(w,h)*.5+12+R()*34,x=w/2+Math.cos(a)*rad*1.1,z=h/2+Math.sin(a)*rad*.8;if(dOut(x,z)<12)continue;const bh=3+R()*(rad>32?18:9),bw=1.6+R()*2.6,b=new THREE.Mesh(bx,mats[bh<7?0:bh<13?1:2]);b.scale.set(bw,bh,bw*(.7+R()*.6));b.position.set(x,bh/2,z);b.castShadow=b.receiveShadow=true;grp.add(b)}}
    else if(E.out==='cyber'){const pl=[],ed=[];for(let k=0;k<100;k++){const a=R()*PI*2,rad=Math.max(w,h)*.5+10+R()*28,x=w/2+Math.cos(a)*rad*1.1,z=h/2+Math.sin(a)*rad*.8;if(dOut(x,z)<10)continue;const bw=.6+R()*1.3,bh=1.5+R()*10;pl.push([x,bh/2,z,bw,bh,bw,0,0,0]);for(const cx of [-1,1])for(const cz of [-1,1])ed.push([x+cx*bw/2,bh/2,z+cz*bw/2,.05,bh,.05,0,0,0])}
      const bx=trackGeo(new THREE.BoxGeometry(1,1,1));grp.add(inst(bx,MT.darkMetal,pl));const em=new THREE.MeshBasicMaterial({color:col3(E.acc).multiplyScalar(2.5),toneMapped:false});em.userData.lv=1;grp.add(inst(bx,em,ed,{noShadow:true}))}
    else{const pl=[];for(let k=0;k<40;k++){const a=k/40*PI*2,rad=Math.max(w,h)*.55+10+(k%3)*4,x=w/2+Math.cos(a)*rad*1.05,z=h/2+Math.sin(a)*rad*.8;pl.push([x,6,z,.8,12,.8,0,0,0])}const sm=MT.rock.clone();sm.color=col3('#e0d0b0');sm.userData.lv=1;grp.add(inst(trackGeo(new THREE.CylinderGeometry(1,1.1,1,16)),sm,pl))}
  }else if(E.out==='void'){
    const bm=MT.rock.clone();bm.color=col3(mixc(pal.rock,'#000000',.3));bm.userData.lv=1;const pg=trackGeo(new THREE.BoxGeometry(w,3,h));const plat=new THREE.Mesh(pg,bm);plat.position.set(w/2,-1.52,h/2);plat.receiveShadow=true;grp.add(plat);
    const fr=[];for(let k=0;k<70;k++){const a=R()*PI*2,rad=Math.max(w,h)*.5+7+R()*32,x=w/2+Math.cos(a)*rad,z=h/2+Math.sin(a)*rad*.8,y=-7+R()*10;if(dOut(x,z)<(y>-1?11:5))continue;const s=.6+R()*2.4;fr.push([x,y,z,s,s*.7,s,R()*3,R()*6,R()*3])}grp.add(inst(rockGeo(23,3),bm,fr));
    const cm=new THREE.MeshPhysicalMaterial({color:col3(pal.deco),emissive:col3(pal.deco),emissiveIntensity:1.2,roughness:.05,transparent:true,opacity:.85});cm.userData.lv=1;grp.add(inst(trackGeo(new THREE.OctahedronGeometry(.5,0)),cm,fr.filter((_,i)=>i%2).map(f=>[f[0],f[1]+f[4]*.8,f[2],.3,1.4,.3,0,f[7],.2])))
  }
}
function buildDoor(grp,E,L){
  if(L.boss||!G.door)return;const d=G.door,dg=new THREE.Group();
  if(d.side==='r'){dg.position.set(G.w-.5,0,d.y)}else if(d.side==='t'){dg.position.set(d.x,0,.5);dg.rotation.y=PI/2}else{dg.position.set(d.x+2,0,G.h-.5);dg.rotation.y=-PI/2}
  const bg=trackGeo(new THREE.RoundedBoxGeometry(.16,1.8,1,2,.03)),band=trackGeo(new THREE.BoxGeometry(.04,.1,1.02));
  const panels=[];for(const s of [0,1]){const piv=new THREE.Group();piv.position.set(0,0,s?2:0);const p=new THREE.Mesh(bg,MT.wood);p.position.set(0,.9,s?-.5:.5);p.castShadow=p.receiveShadow=true;piv.add(p);for(const y of [.35,1.45]){const b=new THREE.Mesh(band,MT.darkMetal);b.position.set(-.09,y,s?-.5:.5);piv.add(b)}dg.add(piv);panels.push(piv)}
  const arch=new THREE.Mesh(trackGeo(new THREE.RoundedBoxGeometry(1.2,.35,2.5,2,.05)),E.wall==='roots'?MT.bark:MT.rock);arch.position.set(0,1.9,1);arch.castShadow=true;dg.add(arch);
  for(const z of [-.2,2.2]){const pl=new THREE.Mesh(trackGeo(new THREE.RoundedBoxGeometry(.5,2.1,.5,2,.04)),E.wall==='roots'?MT.bark:MT.rock);pl.position.set(0,1.05,z);pl.castShadow=pl.receiveShadow=true;dg.add(pl)}
  const glow=new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2,2)),MT.add(col3('#fff2c0').multiplyScalar(2)));glow.material.userData.lv=1;glow.rotation.y=PI/2;glow.position.set(.2,1,1);glow.material.opacity=0;dg.add(glow);
  grp.add(dg);R3.door={panels,glow};
}
function buildPondMeshes(grp){
  R3.ponds=[];for(const p of G.ponds||[]){const g=trackGeo(new THREE.CircleGeometry(p.r,40));g.rotateX(-PI/2);const m=new THREE.Mesh(g,MT.pond);m.position.set(p.x,.04,p.z);m.receiveShadow=true;grp.add(m);R3.ponds.push(m)}
}
function spawnBirds(grp,w,h){
  R3.birds=[];for(const k of ['parrot','stork','parrot','stork','parrot']){const g=R3.gltf[k];if(!g)continue;const o=THREE.SkeletonUtils.clone(g.scene);o.scale.setScalar(.012);o.traverse(c=>{if(c.isMesh){c.castShadow=true}});const mx=new THREE.AnimationMixer(o);if(g.animations[0])mx.clipAction(g.animations[0]).setDuration(1+Math.random()*.4).play();grp.add(o);R3.birds.push({o,mx,r:12+Math.random()*14,y:7+Math.random()*6,s:.12+Math.random()*.1,a:Math.random()*6,cx:w/2,cz:h/2})}
}
