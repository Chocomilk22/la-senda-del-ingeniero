/* =====================================================================
   PERSONAJES Y EQUIPO: armadura recoloreada por regiones (PBR), capa con tela,
   corona/aureola, escudo heráldico con relieve y espada con runas emisivas.
   ===================================================================== */
const lc=c=>{const a=C(c);return new THREE.Color().setRGB(a[0],a[1],a[2],THREE.SRGBColorSpace)};
const BODY_FRAG=`#include <map_fragment>
vec3 bc=diffuseColor.rgb;vec3 sg=pow(max(bc,vec3(0.)),vec3(.4545));
float ls=dot(sg,vec3(.299,.587,.114)),mxc=max(sg.r,max(sg.g,sg.b)),mnc=min(sg.r,min(sg.g,sg.b)),sat=(mxc-mnc)/(mxc+.001);
float wR=smoothstep(.55,.68,sat)*smoothstep(.12,.22,sg.r-sg.g)*smoothstep(.08,.14,mxc);
float wD=(1.-smoothstep(.13,.22,ls))*(1.-wR);
float wC=smoothstep(-.03,.02,sg.g-sg.r)*smoothstep(.02,.06,sg.g-sg.b)*(1.-wD)*(1.-wR);
float wM=smoothstep(-.02,.03,sg.b-sg.r)*(1.-smoothstep(.22,.32,sat))*(1.-wD)*(1.-wC)*(1.-wR);
float wA=clamp(1.-wD-wR-wC-wM,0.,1.)*smoothstep(.3,.45,ls);
float ll=dot(bc,vec3(.2126,.7152,.0722));
diffuseColor.rgb=bc*clamp(1.-wA-wC-wR-wD-wM,0.,1.)+uArm*clamp(ll/.334,.3,1.45)*wA+uCloth*clamp(ll/.038,.35,1.7)*wC+uAcc*clamp(ll/.043,.45,1.6)*wR+uDark*clamp(ll/.006,.5,2.2)*wD+uMetal*clamp(ll/.072,.35,1.6)*wM;`;
function mkCharMat(src,visor){
  const u={uArm:{value:new THREE.Color()},uCloth:{value:new THREE.Color()},uAcc:{value:new THREE.Color()},uDark:{value:new THREE.Color()},uMetal:{value:new THREE.Color()},uVisor:{value:new THREE.Color()},uGlow:{value:new THREE.Color()},uEm:{value:0},uGloss:{value:.12},uFlash:{value:0},uTalk:{value:0},uBlink:{value:1},uTime:WINDU.uTime};
  const m=new THREE.MeshPhysicalMaterial({map:src.map,normalMap:src.normalMap,roughness:visor?.06:.6,metalness:visor?.25:0,clearcoat:visor?1:.6,clearcoatRoughness:visor?.04:.28,sheen:visor?0:1,sheenRoughness:.5,sheenColor:new THREE.Color(.55,.55,.55),envMapIntensity:1.15});
  if(m.map)m.map.anisotropy=8;
  m.userData.u=u;m.userData.visor=visor;m.customProgramCacheKey=()=>visor?'charV2':'charB';
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);let f='uniform vec3 uArm,uCloth,uAcc,uDark,uMetal,uVisor,uGlow;uniform float uEm,uGloss,uFlash,uTalk,uBlink,uTime;\n'+sh.fragmentShader;
    if(visor)f=f.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=uVisor;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uGlow*(uEm*1.8*uBlink+uTalk*.4)+vec3(uFlash);');
    else f=f.replace('#include <map_fragment>',BODY_FRAG)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,wA);roughnessFactor=mix(roughnessFactor,.86,wC);roughnessFactor=mix(roughnessFactor,.22,wM);roughnessFactor=mix(roughnessFactor,.55,wD);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.92,wM);metalnessFactor=mix(metalnessFactor,uGloss,wA);')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uGlow*uEm*(wR*1.7+wM*.2)*(.85+.3*sin(uTime*3.))+vec3(uFlash);')
      .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=clamp(wA+wM*.8+wR*.6,0.,1.);\n#endif\n#ifdef USE_SHEEN\nmaterial.sheenColor*=(wC+wD*.5);\n#endif\n');
    sh.fragmentShader=f};
  return m;
}
function skinPal(s){const tun=s.arm||s.tun||'#2f6fdb';return{arm:lc(tun),cloth:lc(s.cloth||s.pants||mixc(tun,'#141418',.6)),acc:lc(s.acc||'#ffd84a'),dark:lc(s.dark||'#191a22'),metal:lc(s.metal||'#9aa4b4'),visor:lc(s.visor||s.eye||'#0c1018'),glow:lc(s.glow||s.acc||'#ffd84a'),em:s.em||0,gloss:s.gloss!=null?s.gloss:.12}}
/* ---------------- capa ---------------- */
let CAPE_GEO=null;const CAPE_TEX={};
function capeGeo(){if(CAPE_GEO)return CAPE_GEO;const g=new THREE.PlaneGeometry(.5,.82,8,14);g.translate(0,-.41,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const k=-p.getY(i)/.82;p.setX(i,p.getX(i)*(.8+k*.42))}g.computeVertexNormals();CAPE_GEO=g;return g}
function capeTex(s){
  const key=s.cape+'|'+(s.ctrim||'')+'|'+(s.acc||'');if(CAPE_TEX[key])return CAPE_TEX[key];
  const c=document.createElement('canvas');c.width=256;c.height=512;const x=c.getContext('2d');
  if(s.cape==='galaxy'){const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#1a0a40');g.addColorStop(.6,'#2a1470');g.addColorStop(1,'#0a2050');x.fillStyle=g;x.fillRect(0,0,256,512);for(let i=0;i<260;i++){x.fillStyle='rgba(255,255,255,'+(.3+Math.random()*.7)+')';const r=Math.random()<.08?2:1;x.fillRect(Math.random()*256,Math.random()*512,r,r)}
    for(let i=0;i<5;i++){const g2=x.createRadialGradient(Math.random()*256,Math.random()*512,0,Math.random()*256,Math.random()*512,90);g2.addColorStop(0,'rgba(125,255,234,.25)');g2.addColorStop(1,'rgba(125,255,234,0)');x.fillStyle=g2;x.fillRect(0,0,256,512)}}
  else if(s.cape==='aurora'){const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#bff8ff');g.addColorStop(.5,'#7affd8');g.addColorStop(1,'#5a7aff');x.fillStyle=g;x.fillRect(0,0,256,512)}
  else{x.fillStyle=s.cape;x.fillRect(0,0,256,512);for(let i=0;i<512;i+=3){x.fillStyle='rgba(0,0,0,'+(.04+Math.random()*.05)+')';x.fillRect(0,i,256,1)}const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'rgba(0,0,0,.25)');g.addColorStop(.25,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.18)');x.fillStyle=g;x.fillRect(0,0,256,512)}
  x.fillStyle=s.ctrim||'#ffd84a';x.fillRect(0,0,14,512);x.fillRect(242,0,14,512);x.fillRect(0,478,256,34);
  x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,470,256,4);x.fillRect(14,0,3,478);x.fillRect(239,0,3,478);
  for(let i=8;i<256;i+=24){x.beginPath();x.moveTo(i,478);x.lineTo(i+12,500);x.lineTo(i+24,478);x.fillStyle=s.ctrim||'#ffd84a';x.fill()}
  x.save();x.translate(128,120);x.globalAlpha=.9;x.strokeStyle=s.ctrim||'#ffd84a';x.lineWidth=8;x.beginPath();x.arc(0,0,46,0,PI*2);x.stroke();x.fillStyle=s.ctrim||'#ffd84a';emblem(x,(s.sh&&s.sh.em)||'gear',0,0,34,s.ctrim||'#ffd84a');x.restore();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;CAPE_TEX[key]=t;return t;
}
function mkCape(s){
  const u={uSwing:{value:0},uTime:WINDU.uTime};
  const m=new THREE.MeshPhysicalMaterial({map:capeTex(s),side:THREE.DoubleSide,roughness:.82,sheen:1,sheenRoughness:.4,sheenColor:lc(s.ctrim||'#ffffff').multiplyScalar(.45)});
  if(s.cape==='galaxy'||s.cape==='aurora'){m.emissiveMap=m.map;m.emissive=new THREE.Color(1,1,1);m.emissiveIntensity=.5}
  m.customProgramCacheKey=()=>'cape';
  m.onBeforeCompile=sh=>{sh.uniforms.uSwing=u.uSwing;sh.uniforms.uTime=u.uTime;sh.vertexShader='uniform float uSwing,uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat ck=clamp(-position.y/.82,0.,1.);transformed.z+=ck*ck*(uSwing*.55+.05)+sin(uTime*7.+ck*6.+position.x*5.)*.035*ck*(.35+uSwing);transformed.y+=ck*ck*uSwing*.16;transformed.x+=sin(uTime*4.3+ck*4.)*.02*ck*uSwing;')};
  const mesh=new THREE.Mesh(capeGeo(),m);mesh.castShadow=true;mesh.frustumCulled=false;mesh.userData.u=u;return mesh;
}
/* ---------------- accesorios de cabeza ---------------- */
function mkHat(kind,s){
  const g=new THREE.Group();
  if(kind==='crown'){const ring=new THREE.Mesh(new THREE.CylinderGeometry(.135,.145,.07,24,1,true),MT.gold);ring.material.side=THREE.DoubleSide;g.add(ring);
    const gm=new THREE.MeshPhysicalMaterial({color:lc(s.acc||'#7a3ad0'),emissive:lc(s.acc||'#7a3ad0'),emissiveIntensity:.6,roughness:.05,clearcoat:1});
    for(let i=0;i<6;i++){const a=i/6*PI*2,c=new THREE.Mesh(AK.cone,MT.gold);c.scale.set(.028,.09,.028);c.position.set(Math.cos(a)*.135,.07,Math.sin(a)*.135);g.add(c);const gem=new THREE.Mesh(AK.sph,gm);gem.scale.setScalar(.018);gem.position.set(Math.cos(a)*.142,0,Math.sin(a)*.142);g.add(gem)}
    g.traverse(o=>{if(o.isMesh)o.castShadow=true})}
  else if(kind==='halo'){const t=new THREE.Mesh(new THREE.TorusGeometry(.16,.014,10,48),new THREE.MeshBasicMaterial({color:lc(s.glow||s.acc||'#fff2a0').multiplyScalar(1.4),toneMapped:false}));t.rotation.x=PI/2;g.add(t)}
  else mkHatX(kind,s,g);
  return g;
}
/* ---------------- escudo heráldico ---------------- */
let SH_GEO=null,SH_BB=null;const SH_MAT={};
function shieldShape(){const W=.25,H=.32,s=new THREE.Shape();s.moveTo(-W,H*.78);s.quadraticCurveTo(-W,H,-W*.78,H);s.lineTo(W*.78,H);s.quadraticCurveTo(W,H,W,H*.78);s.lineTo(W,0);s.quadraticCurveTo(W*.96,-H*.62,0,-H*1.08);s.quadraticCurveTo(-W*.96,-H*.62,-W,0);s.closePath();return s}
function shieldGeo(){
  if(SH_GEO)return SH_GEO;
  const g=new THREE.ExtrudeGeometry(shieldShape(),{depth:.035,bevelEnabled:true,bevelThickness:.014,bevelSize:.016,bevelSegments:3,curveSegments:20});
  g.computeBoundingBox();const bb=g.boundingBox,p=g.attributes.position,uv=g.attributes.uv,dx=bb.max.x-bb.min.x,dy=bb.max.y-bb.min.y;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);uv.setXY(i,(x-bb.min.x)/dx,(y-bb.min.y)/dy);p.setZ(i,p.getZ(i)-.0175-x*x*1.25)}
  SH_BB=bb.clone();
  const g0=g.groups[0],g1=g.groups[1],half=g0.count/2;g.clearGroups();g.addGroup(g0.start,half,2);g.addGroup(g0.start+half,half,0);g.addGroup(g1.start,g1.count,1);
  g.computeVertexNormals();SH_GEO=g;return g;
}
function shieldPath(x,S){const bb=SH_BB,dx=bb.max.x-bb.min.x,dy=bb.max.y-bb.min.y,P=(px,py)=>[(px-bb.min.x)/dx*S,(1-(py-bb.min.y)/dy)*S];
  const W=.25,H=.32;x.beginPath();let q=P(-W,H*.78);x.moveTo(q[0],q[1]);
  const qc=(cx,cy,ex,ey)=>{const a=P(cx,cy),b=P(ex,ey);x.quadraticCurveTo(a[0],a[1],b[0],b[1])};
  qc(-W,H,-W*.78,H);q=P(W*.78,H);x.lineTo(q[0],q[1]);qc(W,H,W,H*.78);q=P(W,0);x.lineTo(q[0],q[1]);qc(W*.96,-H*.62,0,-H*1.08);qc(-W*.96,-H*.62,-W,0);x.closePath()}
function emblem(x,k,cx,cy,R,col){
  x.save();x.translate(cx,cy);x.fillStyle=col;x.strokeStyle=col;x.lineCap='round';x.lineJoin='round';
  if(k==='gear'){x.beginPath();for(let i=0;i<20;i++){const a=i/20*PI*2,r=i%2?R*.78:R;x.lineTo(Math.cos(a-.08)*r,Math.sin(a-.08)*r);x.lineTo(Math.cos(a+.08)*r,Math.sin(a+.08)*r)}x.closePath();x.fill();x.globalCompositeOperation='destination-out';x.beginPath();x.arc(0,0,R*.38,0,PI*2);x.fill();x.globalCompositeOperation='source-over';x.lineWidth=R*.1;x.beginPath();x.moveTo(-R*.2,R*.2);x.lineTo(0,-R*.25);x.lineTo(R*.2,R*.2);x.stroke()}
  else if(k==='flame'){x.beginPath();x.moveTo(0,R);x.bezierCurveTo(-R*.9,R*.7,-R*.7,-R*.1,-R*.15,-R);x.bezierCurveTo(-R*.1,-R*.4,R*.2,-R*.3,R*.25,-R*.7);x.bezierCurveTo(R*.8,-R*.2,R*.9,R*.6,0,R);x.fill()}
  else if(k==='leaf'){x.beginPath();x.moveTo(0,-R);x.bezierCurveTo(R*.9,-R*.4,R*.7,R*.6,0,R);x.bezierCurveTo(-R*.7,R*.6,-R*.9,-R*.4,0,-R);x.fill();x.globalCompositeOperation='destination-out';x.lineWidth=R*.09;x.beginPath();x.moveTo(0,-R*.8);x.lineTo(0,R*.9);for(let i=-2;i<=2;i++){x.moveTo(0,i*R*.25);x.lineTo(R*.4,i*R*.25-R*.2);x.moveTo(0,i*R*.25);x.lineTo(-R*.4,i*R*.25-R*.2)}x.stroke();x.globalCompositeOperation='source-over'}
  else if(k==='moon'){x.beginPath();x.arc(0,0,R,0,PI*2);x.fill();x.globalCompositeOperation='destination-out';x.beginPath();x.arc(R*.38,-R*.2,R*.85,0,PI*2);x.fill();x.globalCompositeOperation='source-over'}
  else if(k==='circuit'||k==='code'){x.lineWidth=R*.12;if(k==='code'){x.beginPath();x.moveTo(-R*.4,-R*.6);x.lineTo(-R,0);x.lineTo(-R*.4,R*.6);x.moveTo(R*.4,-R*.6);x.lineTo(R,0);x.lineTo(R*.4,R*.6);x.moveTo(R*.2,-R*.8);x.lineTo(-R*.2,R*.8);x.stroke()}
    else{for(const [a,b,c2] of [[-R,-R*.5,R*.2],[-R,R*.5,-R*.2],[-R*.2,-R,-R*.4]]){x.beginPath();x.moveTo(a,b);x.lineTo(c2,b);x.lineTo(c2+R*.4,b*.3);x.lineTo(R,b*.3);x.stroke();x.beginPath();x.arc(a,b,R*.12,0,PI*2);x.fill()}x.beginPath();x.arc(R*.1,R*.1,R*.3,0,PI*2);x.fill()}}
  else if(k==='coin'){x.lineWidth=R*.14;x.beginPath();x.arc(0,0,R,0,PI*2);x.stroke();x.font='bold '+(R*1.3|0)+'px Georgia';x.textAlign='center';x.textBaseline='middle';x.fillText('$',0,R*.08)}
  else if(k==='star'){x.beginPath();for(let i=0;i<10;i++){const a=i/10*PI*2-PI/2,r=i%2?R*.42:R;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.closePath();x.fill()}
  else if(k==='wave'){x.lineWidth=R*.16;for(let j=-1;j<=1;j++){x.beginPath();for(let i=0;i<=24;i++){const t=i/24*2-1;x.lineTo(t*R,j*R*.45+Math.sin(t*PI*2)*R*.18)}x.stroke()}}
  else if(k==='sun'){x.beginPath();x.arc(0,0,R*.5,0,PI*2);x.fill();x.lineWidth=R*.12;for(let i=0;i<12;i++){const a=i/12*PI*2;x.beginPath();x.moveTo(Math.cos(a)*R*.66,Math.sin(a)*R*.66);x.lineTo(Math.cos(a)*R,Math.sin(a)*R);x.stroke()}}
  x.restore();
}
function cvNormal(hc,str){const n=hc.width,x=hc.getContext('2d'),d=x.getImageData(0,0,n,n).data,o=document.createElement('canvas');o.width=o.height=n;const ox=o.getContext('2d'),im=ox.createImageData(n,n);
  const H=(i,j)=>d[((Math.min(n-1,Math.max(0,j)))*n+Math.min(n-1,Math.max(0,i)))*4]/255;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const nx=(H(i-1,j)-H(i+1,j))*str,ny=(H(i,j-1)-H(i,j+1))*str,k=Math.hypot(nx,ny,1),q=(j*n+i)*4;im.data[q]=(nx/k*.5+.5)*255;im.data[q+1]=(ny/k*.5+.5)*255;im.data[q+2]=(1/k*.5+.5)*255;im.data[q+3]=255}
  ox.putImageData(im,0,0);return o}
function shieldMats(sh){
  const key=JSON.stringify(sh);if(SH_MAT[key])return SH_MAT[key];shieldGeo();
  const S=512,mk2=()=>{const c=document.createElement('canvas');c.width=c.height=S;return c};
  const cc=mk2(),x=cc.getContext('2d'),hc=mk2(),hx=hc.getContext('2d'),oc=mk2(),ox=oc.getContext('2d');
  x.fillStyle=sh.f1;x.fillRect(0,0,S,S);x.save();shieldPath(x,S);x.clip();
  x.fillStyle=sh.f2;x.beginPath();x.moveTo(S/2,S*.18);x.lineTo(S,S*.62);x.lineTo(S,S);x.lineTo(S/2,S);x.closePath();x.fill();x.beginPath();x.moveTo(S/2,S*.18);x.lineTo(0,S*.62);x.lineTo(0,S);x.lineTo(S/2,S);x.globalAlpha=.0;x.fill();x.globalAlpha=1;
  for(let i=0;i<4000;i++){x.fillStyle='rgba('+(Math.random()<.5?'0,0,0':'255,255,255')+','+(Math.random()*.05)+')';x.fillRect(Math.random()*S,Math.random()*S,2,2)}
  x.restore();
  hx.fillStyle='#303030';hx.fillRect(0,0,S,S);for(let i=0;i<3000;i++){hx.fillStyle='rgba(255,255,255,'+(Math.random()*.06)+')';hx.fillRect(Math.random()*S,Math.random()*S,3,3)}
  ox.fillStyle='rgb(255,150,0)';ox.fillRect(0,0,S,S);
  const trim=(ctx2,col,w)=>{ctx2.save();ctx2.lineWidth=w;ctx2.strokeStyle=col;ctx2.translate(S/2,S/2);ctx2.scale(.9,.9);ctx2.translate(-S/2,-S/2);shieldPath(ctx2,S);ctx2.stroke();ctx2.restore()};
  trim(x,sh.trim,30);trim(hx,'#e0e0e0',30);trim(ox,'rgb(255,70,255)',30);
  x.save();shieldPath(x,S);x.lineWidth=18;x.strokeStyle=sh.trim;x.stroke();x.restore();
  const ex=S/2,ey=S*.44,R=S*.2;
  x.save();x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=10;x.shadowOffsetY=4;emblem(x,sh.em,ex,ey,R,sh.ec);x.restore();
  emblem(hx,sh.em,ex,ey,R,'#c8c8c8');emblem(ox,sh.em,ex,ey,R,sh.ec===sh.trim||/^#f|^#e|^#d/.test(sh.ec)?'rgb(255,80,255)':'rgb(255,110,40)');
  for(let i=0;i<14;i++){const t=i/14;const pts=[[.12+t*.76,.08]];for(const [u,v] of pts){x.fillStyle=sh.trim;x.beginPath();x.arc(u*S,v*S,6,0,PI*2);x.fill();hx.fillStyle='#fff';hx.beginPath();hx.arc(u*S,v*S,6,0,PI*2);hx.fill()}}
  const T0=c=>{const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t};
  const map=T0(cc);map.colorSpace=THREE.SRGBColorSpace;const nrm=T0(cvNormal(hc,6)),orm=T0(oc);
  const front=new THREE.MeshPhysicalMaterial({map,normalMap:nrm,roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1,clearcoat:.5,clearcoatRoughness:.3,envMapIntensity:1.2});
  const rim=new THREE.MeshStandardMaterial({color:lc(sh.trim),metalness:1,roughness:.25});
  const back=new THREE.MeshStandardMaterial({map:R3.tex.wood,color:0x6a4a30,roughness:.8});
  return SH_MAT[key]=[front,rim,back];
}
/* ---------------- espada ---------------- */
const SWV={steel:{c:'#e2e7ef',m:1,r:.16,rune:'#7ad0ff',ri:.55,edge:.15,hilt:'#3a2418',guard:'#b8c2d0'},gold:{c:'#ffd27a',m:1,r:.2,rune:'#fff2a0',ri:.8,edge:.2,hilt:'#5a1a20',guard:'#ffd84a'},obsidian:{c:'#16161c',m:.9,r:.1,rune:'#ff2a4a',ri:1.5,edge:.5,hilt:'#141418',guard:'#3a3a46'},
  neon:{c:'#1c2a32',m:.9,r:.18,rune:'#2cf2a3',ri:2.1,edge:1.3,hilt:'#0a1412',guard:'#2a3a40'},crystal:{c:'#cfe8ff',m:.15,r:.04,rune:'#7dffea',ri:1.3,edge:.9,hilt:'#1a1040',guard:'#c8c0ff'}};
const SW_MAT={};
function swordMats(kind,runeCol){
  const v=SWV[kind]||SWV.steel,rc=runeCol||v.rune,key=kind+rc;if(SW_MAT[key])return SW_MAT[key];
  const u={uRune:{value:lc(rc)},uRI:{value:v.ri},uEdge:{value:v.edge},uBB:{value:new THREE.Vector4(0,1,0,.05)},uAx:{value:0},uTime:WINDU.uTime};
  const blade=new THREE.MeshPhysicalMaterial({color:lc(v.c),metalness:v.m,roughness:v.r,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.6,transparent:kind==='crystal',opacity:kind==='crystal'?.82:1,iridescence:kind==='crystal'?1:0});
  blade.userData.u=u;blade.customProgramCacheKey=()=>'blade';
  blade.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
    sh.vertexShader='varying vec3 vOP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');
    sh.fragmentShader='varying vec3 vOP;uniform vec3 uRune;uniform float uRI,uEdge,uAx,uTime;uniform vec4 uBB;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
float bt=clamp((uBB.y-vOP.y)/(uBB.y-uBB.x),0.,1.);float bw=(uAx<.5?vOP.x:vOP.z)-uBB.z;float aw=abs(bw)/uBB.w;
float cel=floor(bt*28.);float gl=step(.42,fract(sin(cel*91.7+floor(bw/uBB.w*3.)*13.1)*43758.5));float rowm=step(.18,fract(bt*28.))*step(fract(bt*28.),.82);
float rune=(1.-smoothstep(.16,.28,aw))*gl*rowm*step(.2,bt)*step(bt,.9);float edg=smoothstep(.7,1.,aw)*step(.18,bt);
totalEmissiveRadiance+=uRune*(rune*uRI*(.7+.4*sin(uTime*2.6-bt*14.))+edg*uEdge);`)};
  const hilt=new THREE.MeshStandardMaterial({color:lc(v.hilt),roughness:.7,metalness:.1});
  const guard=new THREE.MeshStandardMaterial({color:lc(v.guard),roughness:.25,metalness:1});
  const gem=new THREE.MeshPhysicalMaterial({color:lc(rc),emissive:lc(rc),emissiveIntensity:1.6,roughness:.05,clearcoat:1});
  return SW_MAT[key]={blade,hilt,guard,gem,u};
}
function applySword(h,s){
  if(!h.swordModel)return;const M=swordMats(s.sw||'steel',s.swc);
  h.swordModel.traverse(o=>{if(!o.isMesh)return;const n=o.name||'';
    if(n.indexOf('Blade')>=0){if(!o.userData.bb){o.geometry.computeBoundingBox();const b=o.geometry.boundingBox,ex=b.max.x-b.min.x,ez=b.max.z-b.min.z;o.userData.bb=ex>=ez?[b.min.y,b.max.y,(b.max.x+b.min.x)/2,ex/2,0]:[b.min.y,b.max.y,(b.max.z+b.min.z)/2,ez/2,1]}
      const bb=o.userData.bb;M.u.uBB.value.set(bb[0],bb[1],bb[2],bb[3]);M.u.uAx.value=bb[4];o.material=M.blade}
    else if(n.indexOf('Hilt')>=0)o.material=M.hilt;else if(n.indexOf('Gem')>=0)o.material=M.gem;else o.material=M.guard});
}
/* ---------------- aplicar skin completa ---------------- */
const DEF_SH={f1:'#3a4a6a',f2:'#d8d0b8',trim:'#b8a060',em:'gear',ec:'#ffffff'};
function applySkinGear(h,s){
  const P=skinPal(s);
  for(const m of h.mats){const u=m.userData.u;if(!u)continue;u.uArm.value.copy(P.arm);u.uCloth.value.copy(P.cloth);u.uAcc.value.copy(P.acc);u.uDark.value.copy(P.dark);u.uMetal.value.copy(P.metal);u.uVisor.value.copy(P.visor);u.uGlow.value.copy(P.glow);u.uEm.value=P.em;u.uGloss.value=P.gloss}
  applySword(h,s);
  const sh=s.sh||DEF_SH;
  h.shMesh.material=shieldMats(sh);
  if(h.cape){h.cape.parent&&h.cape.parent.remove(h.cape);h.cape=null}
  if(s.cape){h.cape=mkCape(s);SCENE_OF(h).add(h.cape)}
  if(h.hat){h.hat.parent&&h.hat.parent.remove(h.hat);h.hat=null}
  if(s.hat&&s.hat!=='visor'){h.hat=mkHat(s.hat,s);SCENE_OF(h).add(h.hat)}
  if(s.eter)eterBuild(h);else eterRemove(h);
}
const SCENE_OF=h=>(h.root.parent&&h.root.parent.isScene?h.root.parent:(h.sc||SCENE));
