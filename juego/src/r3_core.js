/* =====================================================================
   MOTOR DE RENDER "ESTILO UE5" — Three.js (WebGL2)
   HDRI + PBR · sombras suaves · GTAO · bloom HDR · ACES · grading
   Personajes con esqueleto y animación capturada · hierba instanciada
   ===================================================================== */
var R3W,R3H;
let GLOK=false,CY=0,CYV=0,CAME=[0,0,0];
const QL={det:0,lvl:'alta',rs:1,max:1,warm:0,ft:16.7,slow:0,fast:0,post:true,ao:true,sh:2048,grass:1};
const RT={ok:true};if(APL){QL.lvl='media';QL.rs=APL.rs}else if(/Mobi|Android|iPad/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent))||(navigator.hardwareConcurrency||8)<=4){QL.lvl='media';QL.rs=.85}
/* iPad/iPhone: las capas de barniz, terciopelo e iridiscencia (dos reflejos extra por píxel) se apagan */
if(APL){const PM=THREE.MeshPhysicalMaterial;THREE.MeshPhysicalMaterial=class extends PM{constructor(p){super(p);this.clearcoat=0;this.sheen=0;this.iridescence=0;this.transmission=0}}}
const R3={ready:false,prog:0,tex:{},hdr:{},env:{},gltf:{},cur:null,lvGroup:null,t:0,lights:[],vis:new Map(),pool:{}};
const V3=THREE.Vector3,TQ=new THREE.Quaternion(),TV=new V3(),TV2=new V3(),TV3=new V3();
let RN=null,SCENE=null,TSCENE=null,CAM=null,COMP=null,PASSES={},SUN=null,HEMI=null,PMREM=null;
try{
  RN=new THREE.WebGLRenderer({canvas:gcv,antialias:false,powerPreference:'high-performance',stencil:false});
  RN.outputColorSpace=THREE.SRGBColorSpace;RN.toneMapping=THREE.ACESFilmicToneMapping;RN.toneMappingExposure=1;
  RN.shadowMap.enabled=true;RN.shadowMap.type=THREE.PCFShadowMap;RN.setPixelRatio(1);
  GLOK=true;
  /* iOS puede quitarle la GPU a la pestaña al volver de otra app: se recarga sola al recuperarla */
  gcv.addEventListener('webglcontextlost',e=>{e.preventDefault();RT.lost=true},false);
  gcv.addEventListener('webglcontextrestored',()=>{try{saveSV()}catch(_){}location.reload()},false);
}catch(e){console.error(e);GLOK=false}
/* ---------------- utilidades de color/ruido (compartidas con la lógica) ---------------- */
const CC={};
function C(c){if(typeof c!=='string')return c;let r=CC[c];if(r)return r;let h=c.slice(1);if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];r=CC[c]=[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255];return r}
const lin=c=>{c=C(c);return[Math.pow(c[0],2.2),Math.pow(c[1],2.2),Math.pow(c[2],2.2)]};
const mixc=(a,b,k)=>{a=C(a);b=C(b);return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]};
const shd3=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
const WH=[1,1,1];
function hh(x,y){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return(hh(xi,yi)*(1-u)+hh(xi+1,yi)*u)*(1-v)+(hh(xi,yi+1)*(1-u)+hh(xi+1,yi+1)*u)*v}
function fbm2(x,y){return vn(x,y)*.5+vn(x*2.03+5.2,y*2.03+1.3)*.3+vn(x*4.1+9.1,y*4.1+3.7)*.2}
const col3=c=>{const a=C(c);return new THREE.Color(a[0],a[1],a[2])};
/* ---------------- texturas procedurales en lienzo (corteza, musgo, hojas, hierba) ---------------- */
function cnv(n){const c=document.createElement('canvas');c.width=c.height=n;return c}
function ctex(c,srgb,rep){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=APL?APL.aniso:8;if(rep)t.repeat.set(rep[0],rep[1]);return t}
function heightToNormal(hgt,n,str){
  const c=cnv(n),x=c.getContext('2d'),im=x.createImageData(n,n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const l=hgt[j*n+(i+n-1)%n],r=hgt[j*n+(i+1)%n],u=hgt[((j+n-1)%n)*n+i],d=hgt[((j+1)%n)*n+i];let nx=(l-r)*str,ny=(u-d)*str,nz=1;const k=Math.hypot(nx,ny,nz);const o=(j*n+i)*4;im.data[o]=(nx/k*.5+.5)*255;im.data[o+1]=(ny/k*.5+.5)*255;im.data[o+2]=(nz/k*.5+.5)*255;im.data[o+3]=255}
  x.putImageData(im,0,0);return c;
}
function tileNoise(i,j,n,f,s){const p=n/f;let v=0,a=.5,fr=1;for(let o=0;o<5;o++){const P=Math.max(1,Math.round(p/fr));const x=i/n*fr*f,y=j/n*fr*f,xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),w=yf*yf*(3-2*yf),M=Math.round(fr*f);const H=(a2,b2)=>hh(((a2%M)+M)%M+s*131,((b2%M)+M)%M+o*977);v+=a*((H(xi,yi)*(1-u)+H(xi+1,yi)*u)*(1-w)+(H(xi,yi+1)*(1-u)+H(xi+1,yi+1)*u)*w);a*=.5;fr*=2}return v}
function mkBark(){
  const n=512,h=new Float32Array(n*n),c=cnv(n),x=c.getContext('2d'),im=x.createImageData(n,n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const ng=tileNoise(i,j*.12,n,6,3),gr=Math.abs(Math.sin((i/n*22+ng*5)*PI)),v=Math.pow(gr,.35)*.7+tileNoise(i,j,n,24,5)*.3;h[j*n+i]=v;
    const k=.35+v*.65,o=(j*n+i)*4;im.data[o]=(.42*k)*255;im.data[o+1]=(.31*k)*255;im.data[o+2]=(.22*k)*255;im.data[o+3]=255}
  x.putImageData(im,0,0);return{map:ctex(c,true),normal:ctex(heightToNormal(h,n,6))};
}
function mkMoss(){const n=256,c=cnv(n),x=c.getContext('2d'),im=x.createImageData(n,n),h=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const v=tileNoise(i,j,n,16,9);h[j*n+i]=v;const o=(j*n+i)*4;im.data[o]=(.18+v*.2)*255;im.data[o+1]=(.32+v*.3)*255;im.data[o+2]=(.08+v*.08)*255;im.data[o+3]=255}x.putImageData(im,0,0);return{map:ctex(c,true),normal:ctex(heightToNormal(h,n,4))}}
function mkGrassCard(){
  const w=256,hgt=256,c=document.createElement('canvas');c.width=w;c.height=hgt;const x=c.getContext('2d'),R=rng(11);
  for(let k=0;k<46;k++){const bx=R()*w,bw=4+R()*6,bh=hgt*(.45+R()*.55),lean=(R()-.5)*60,g=x.createLinearGradient(0,hgt,0,hgt-bh);
    const tone=R();g.addColorStop(0,'rgb(30,55,18)');g.addColorStop(.5,`rgb(${70+tone*40|0},${120+tone*50|0},${35+tone*20|0})`);g.addColorStop(1,`rgb(${150+tone*60|0},${190+tone*40|0},${80+tone*30|0})`);
    x.fillStyle=g;x.beginPath();x.moveTo(bx-bw/2,hgt);x.quadraticCurveTo(bx+lean*.3,hgt-bh*.6,bx+lean,hgt-bh);x.quadraticCurveTo(bx+lean*.3+bw*.2,hgt-bh*.6,bx+bw/2,hgt);x.fill()}
  const t=ctex(c,true);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t;
}
function mkLeafCard(hue){
  const n=256,c=cnv(n),x=c.getContext('2d'),R=rng(23+hue*10|0);
  for(let k=0;k<70;k++){const cx=n/2+(R()-.5)*n*.8,cy=n/2+(R()-.5)*n*.8;if(Math.hypot(cx-n/2,cy-n/2)>n*.46)continue;const a=R()*PI*2,s=10+R()*14,l=.25+R()*.3;
    x.save();x.translate(cx,cy);x.rotate(a);const g=x.createLinearGradient(-s,0,s,0);g.addColorStop(0,`hsl(${hue+R()*14},55%,${l*60}%)`);g.addColorStop(1,`hsl(${hue+10},60%,${l*100}%)`);x.fillStyle=g;
    x.beginPath();x.moveTo(-s,0);x.quadraticCurveTo(0,-s*.55,s,0);x.quadraticCurveTo(0,s*.55,-s,0);x.fill();x.strokeStyle='rgba(20,40,10,.35)';x.lineWidth=1;x.beginPath();x.moveTo(-s,0);x.lineTo(s,0);x.stroke();x.restore()}
  const t=ctex(c,true);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t;
}
function mkFernCard(){
  const w=128,hgt=512,c=document.createElement('canvas');c.width=w;c.height=hgt;const x=c.getContext('2d');
  x.strokeStyle='#3a5a18';x.lineWidth=3;x.beginPath();x.moveTo(w/2,hgt);x.lineTo(w/2,8);x.stroke();
  for(let k=0;k<26;k++){const y=hgt-14-k*18,len=(w*.46)*Math.sin((k+2)/28*PI)+4;for(const s of [-1,1]){const g=x.createLinearGradient(w/2,y,w/2+s*len,y-8);g.addColorStop(0,'#3d6e1c');g.addColorStop(1,k>18?'#c8d840':'#7ab83a');x.fillStyle=g;x.beginPath();x.moveTo(w/2,y);x.quadraticCurveTo(w/2+s*len*.6,y-14,w/2+s*len,y-10);x.quadraticCurveTo(w/2+s*len*.5,y+2,w/2,y+6);x.fill()}}
  const t=ctex(c,true);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t;
}
function mkGlow(){const n=128,c=cnv(n),x=c.getContext('2d'),g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,n,n);const t=new THREE.CanvasTexture(c);return t}
function mkBeam(){const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,64,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,256);const g2=x.createLinearGradient(0,0,0,256);g2.addColorStop(0,'rgba(0,0,0,1)');g2.addColorStop(.2,'rgba(0,0,0,0)');g2.addColorStop(.85,'rgba(0,0,0,0)');g2.addColorStop(1,'rgba(0,0,0,1)');x.globalCompositeOperation='destination-out';x.fillStyle=g2;x.fillRect(0,0,64,256);return new THREE.CanvasTexture(c)}
function mkWindows(night,neon){const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d'),R=rng(night?5:6);x.fillStyle=night?'#151820':'#8a8e96';x.fillRect(0,0,128,256);
  for(let j=0;j<16;j++)for(let i=0;i<6;i++){const lit=night?R()<.55:R()<.08;x.fillStyle=lit?(neon&&R()<.4?(R()<.5?'#3fffc0':'#ff5ab0'):`hsl(${38+R()*12},90%,${60+R()*20}%)`):(night?'#0c0f16':'#4a5a6e');x.fillRect(6+i*20,6+j*16,14,10)}
  const t=ctex(c,true);return t}
/* ---------------- carga de recursos ---------------- */
const ASSET={hdr:{forest:'forest_slope',dawn:'kiara_1_dawn',night:'dikhololo_night',interior:'st_fagans_interior',warehouse:'empty_warehouse_01',sunset:'venice_sunset',city:'potsdamer_platz'},
  tex:{dirt:'dirt.jpg',sand:'sand.jpg',cobble:'cobble.jpg',cobble_n:'cobble_n.jpg',stars:'stars.jpg',grass:'grass.jpg',grass_n:'grass_n.jpg',ground:'ground_d.jpg',ground_n:'ground_n.jpg',rock:'rock_d.jpg',rock_n:'rock_n.jpg',rock_orm:'rock_orm.jpg',wood:'wood_d.jpg',wood_b:'wood_b.jpg',wood_r:'wood_r.jpg',brick:'brick_d.jpg',brick_b:'brick_b.jpg',floor:'floor_d.jpg',floor_n:'floor_n.jpg',water_n:'waternormals.jpg',caustic:'caustic.jpg'},
  fx:{flare0:'flare0.png',flare3:'flare3.png',spark:'spark.png',smoke:'smoke.png',fire:'fire.png',cloud:'cloud.png'},
  gltf:{soldier:'soldier.json',robot:'robot.json',sword:'sword.json',parrot:'parrot.json',stork:'stork.json'}};
/* HDRI empaquetado como PNG RGBE (mitad superior: mantisas RGB · mitad inferior: exponente) */
/* modelos glTF guardados como JSON con el binario en base64: se rearma un GLB en memoria */
/* toda URL de assets/ lleva la versión: así el navegador puede guardarla en caché sin miedo a quedarse con una vieja */
const avUrl=u=>/^assets\//.test(u)&&u.indexOf('?')<0?u+AVER:u;
async function loadGLBJson(url,loader){
  const js=await (await fetch(avUrl(url))).json();let bin=new Uint8Array(0);
  const u=js.buffers&&js.buffers[0]&&js.buffers[0].uri;
  if(u&&u.startsWith('data:')){const b=atob(u.slice(u.indexOf(',')+1));bin=new Uint8Array(b.length);for(let i=0;i<b.length;i++)bin[i]=b.charCodeAt(i);delete js.buffers[0].uri}
  /* modelos en texto: cada vista trae sus números y su tipo; se rearma el búfer binario aquí */
  else if(js.bufferViews&&js.bufferViews.some(v=>v.data)){
    const TA={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},parts=[];let n=0;
    for(const v of js.bufferViews){const a=(TA[v.dataType]||Uint8Array).from(v.data||[]),b=new Uint8Array(a.buffer);n=(n+3)&~3;v.buffer=0;v.byteOffset=n;v.byteLength=b.length;parts.push([n,b]);n+=b.length;delete v.data;delete v.dataType}
    bin=new Uint8Array((n+3)&~3);for(const [o,b] of parts)bin.set(b,o);js.buffers=[{byteLength:bin.length}];
  }
  let J=new TextEncoder().encode(JSON.stringify(js));const jp=(4-J.length%4)%4,bp=(4-bin.length%4)%4;
  const total=12+8+J.length+jp+(bin.length?8+bin.length+bp:0),buf=new ArrayBuffer(total),dv=new DataView(buf),u8=new Uint8Array(buf);
  dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);
  dv.setUint32(12,J.length+jp,true);dv.setUint32(16,0x4E4F534A,true);u8.set(J,20);for(let i=0;i<jp;i++)u8[20+J.length+i]=32;
  if(bin.length){const o=20+J.length+jp;dv.setUint32(o,bin.length+bp,true);dv.setUint32(o+4,0x004E4942,true);u8.set(bin,o+8)}
  return await loader.parseAsync(buf,url.slice(0,url.lastIndexOf('/')+1));
}
/* ---- entornos HDR bajo demanda ---- */
const HDR_EAGER=['dawn','forest'],HDR_LATER=['night','sunset','interior','warehouse','city'];
R3.hdrP={};
function ensureHdr(k){
  if(!k||!ASSET.hdr[k]||R3.env[k])return Promise.resolve();
  if(R3.hdrP[k])return R3.hdrP[k];
  return R3.hdrP[k]=loadRGBE('assets/hdr/'+ASSET.hdr[k]+'.png'+AVER).then(t=>{t.mapping=THREE.EquirectangularReflectionMapping;R3.hdr[k]=t;R3.env[k]=PMREM.fromEquirectangular(t).texture}).catch(e=>{console.warn('hdr',k,e);R3.hdrP[k]=null});
}
/* tras mostrar el título se traen los demás, de uno en uno y sin prisa */
function hdrPrefetch(){const k=HDR_LATER.find(k=>!R3.env[k]&&!R3.hdrP[k]);if(!k)return;ensureHdr(k).then(()=>setTimeout(hdrPrefetch,300))}
async function loadRGBE(url){
  const blob=await (await fetch(url)).blob();
  const bmp=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const W=bmp.width,H2=bmp.height,H=H2>>1,cv=document.createElement('canvas');cv.width=W;cv.height=H2;
  const c2=cv.getContext('2d',{willReadFrequently:true});c2.drawImage(bmp,0,0);const px=c2.getImageData(0,0,W,H2).data;
  const out=new Uint16Array(W*H*4),toH=THREE.DataUtils.toHalfFloat,o1=W*H*4,LUT=new Array(256);
  /* cada exponente tiene sólo 256 valores posibles: se convierten una vez y se reutilizan */
  for(let i=0,n=W*H;i<n;i++){const e=px[o1+i*4],j=i*4;if(!e){out[j]=out[j+1]=out[j+2]=0;out[j+3]=15360;continue}
    let L=LUT[e];if(!L){L=LUT[e]=new Uint16Array(256);const f=Math.pow(2,e-136);for(let m=0;m<256;m++)L[m]=toH(m*f)}
    out[j]=L[px[j]];out[j+1]=L[px[j+1]];out[j+2]=L[px[j+2]];out[j+3]=15360}
  const t=new THREE.DataTexture(out,W,H,THREE.RGBAFormat,THREE.HalfFloatType);t.flipY=true;t.colorSpace=THREE.LinearSRGBColorSpace;t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;
}
/* en iPad/iPhone las texturas grandes se reducen al cargarlas (menos memoria y menos ancho de banda) */
function aplTex(t){const im=t.image,M=APL&&APL.texMax;if(!M||!im||!(im.width>M||im.height>M))return t;
  const k=M/Math.max(im.width,im.height),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);t.image=c;t.needsUpdate=true;return t}
function loadAssets(){
  if(!GLOK)return;
  PMREM=new THREE.PMREMGenerator(RN);
  const LM=new THREE.LoadingManager();LM.setURLModifier(avUrl);
  const tl=new THREE.TextureLoader(LM),hl=new THREE.HDRLoader(LM),gl2=new THREE.GLTFLoader(LM);
  const jobs=[];let done=0;const tick=()=>{done++;R3.prog=.85*done/jobs.length;if(done*2>jobs.length)loadPhase('Preparando la iluminación y los personajes…')};
  const srgb=new Set(['grass','ground','rock','wood','brick','floor','dirt','sand','cobble','stars']);
  for(const k in ASSET.tex)jobs.push(new Promise(res=>tl.load('assets/tex/'+ASSET.tex[k],t=>{aplTex(t);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(APL?APL.aniso:8,RN.capabilities.getMaxAnisotropy());if(srgb.has(k))t.colorSpace=THREE.SRGBColorSpace;R3.tex[k]=t;tick();res()},undefined,()=>{tick();res()})));
  for(const k in ASSET.fx)jobs.push(new Promise(res=>tl.load('assets/fx/'+ASSET.fx[k],t=>{t.colorSpace=THREE.SRGBColorSpace;R3.tex[k]=t;tick();res()},undefined,()=>{tick();res()})));
  /* solo los 2 entornos HDR del título y del primer mundo bloquean la carga; el resto llega después (hdrPrefetch) o al necesitarlo (ensureHdr) */
  for(const k of HDR_EAGER)if(ASSET.hdr[k])jobs.push(ensureHdr(k).then(()=>tick()));
  for(const k in ASSET.gltf)jobs.push(loadGLBJson('assets/models/'+ASSET.gltf[k],gl2).then(g=>{R3.gltf[k]=g}).catch(e=>console.error('gltf',k,e)).then(()=>tick()));
  /* al final se compilan todos los efectos y se suben las texturas detrás de la pantalla de carga (que sigue animada);
     se deja pintar un fotograma entre pasos para que la barra avance */
  const nf=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
  Promise.all(jobs).then(async()=>{try{R3.prog=.88;loadPhase('Compilando efectos y materiales…');await nf();initWorldKit();R3.prog=.92;await nf();prewarm();R3.prog=.96;await nf();warmTitle();R3.prog=1;await nf();R3.ready=true;loadReveal();setTimeout(hdrPrefetch,1500)}catch(e){console.error(e)}});
}
/* compila los shaders tal como se van a usar. Con post-proceso la escena se dibuja en un búfer intermedio
   (sin mapeo de tonos): esa variante es distinta de la de pantalla y compilar la otra no evita el tirón */
/* la oclusión lee la profundidad del búfer donde se acaba de dibujar la escena (el de lectura al empezar) */
function compRender(){mbPre();const ao=PASSES.ao;if(ao&&ao._renderGBuffer===false){const d=COMP.readBuffer.depthTexture;if(d){ao.gtaoMaterial.uniforms.tDepth.value=d;ao.pdMaterial.uniforms.tDepth.value=d;ao.depthRenderMaterial.uniforms.tDepth.value=d}}COMP.render()}
function rnCompile(scene,cam){const rt=RN.getRenderTarget();try{RN.setRenderTarget(QL.post&&COMP?COMP.renderTarget1:null);RN.compile(scene,cam)}catch(e){console.warn('compile',e)}finally{RN.setRenderTarget(rt)}}
/* sube a la GPU las texturas de una escena antes de su primer fotograma */
function rnUpload(scene){const seen=R3.upl||(R3.upl=new WeakSet());scene.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
  for(const m of ms)for(const k in m){const t=m[k];if(t&&t.isTexture&&!seen.has(t)){seen.add(t);try{RN.initTexture(t)}catch(e){}}}})}
/* un fotograma «en seco» (queda tapado por el siguiente): compila las sombras, el cielo y todo el post-proceso
   que pueda usarse después (rayos, desenfoque, oclusión), así el primer fotograma real no se traba */
function rnDry(scene){if(!GLOK||!COMP)return;const P=PASSES,keep=[P.rays&&P.rays.enabled,P.dof&&P.dof.enabled,P.ao&&P.ao.enabled,P.up&&P.up.enabled];
  try{if(P.rays)P.rays.enabled=QL.post&&(!APL||APL.rays);if(P.dof){P.dof.enabled=QL.post;P.dof.scene=scene}if(P.ao){P.ao.enabled=QL.post;P.ao.scene=scene}if(P.up)P.up.enabled=QL.post;
    P.render.scene=scene;RN.shadowMap.needsUpdate=true;terPre(scene);try{if(QL.post)compRender();else{RN.setRenderTarget(null);RN.render(scene,CAM)}}finally{terPost()}}
  catch(e){console.warn('dry',e)}finally{if(P.rays)P.rays.enabled=keep[0];if(P.dof)P.dof.enabled=keep[1];if(P.ao)P.ao.enabled=keep[2];if(P.up)P.up.enabled=keep[3]}}
function rnUploadAll(){const seen=R3.upl||(R3.upl=new WeakSet());for(const g of [R3.tex,R3.hdr])for(const k in g){const t=g[k];if(t&&t.isTexture&&!seen.has(t)){seen.add(t);try{RN.initTexture(t)}catch(e){}}}}
/* ---------------- materiales compartidos ---------------- */
const MT={};
function initWorldKit(){
  const T2=R3.tex,rep=(t,a,b)=>{if(!t)return null;const c=t.clone();c.repeat.set(a,b);c.needsUpdate=true;return c};
  const bark=mkBark(),moss=mkMoss();R3.tex.bark=bark.map;R3.tex.bark_n=bark.normal;R3.tex.moss=moss.map;R3.tex.moss_n=moss.normal;
  R3.tex.grassCard=mkGrassCard();R3.tex.leaf=mkLeafCard(95);R3.tex.leafA=mkLeafCard(28);R3.tex.fern=mkFernCard();R3.tex.glow=mkGlow();R3.tex.beam=mkBeam();
  MT.rock=new THREE.MeshStandardMaterial({map:T2.rock,normalMap:T2.rock_n,aoMap:T2.rock_orm,roughnessMap:T2.rock_orm,metalnessMap:null,roughness:1,normalScale:new THREE.Vector2(1.2,1.2)});
  MT.bark=new THREE.MeshStandardMaterial({map:bark.map,normalMap:bark.normal,roughness:.92,normalScale:new THREE.Vector2(1.6,1.6)});
  MT.moss=new THREE.MeshStandardMaterial({map:moss.map,normalMap:moss.normal,roughness:1});
  MT.wood=new THREE.MeshStandardMaterial({map:T2.wood,bumpMap:T2.wood_b,roughnessMap:T2.wood_r,bumpScale:.02,roughness:1});
  MT.brick=new THREE.MeshStandardMaterial({map:T2.brick,bumpMap:T2.brick_b,bumpScale:.03,roughness:.9});
  MT.metal=new THREE.MeshStandardMaterial({color:0x8a919c,metalness:1,roughness:.32});
  MT.gold=new THREE.MeshStandardMaterial({color:0xffc84a,metalness:1,roughness:.22});
  MT.darkMetal=new THREE.MeshStandardMaterial({color:0x1a222e,metalness:.85,roughness:.38});
  MT.grassBlade=new THREE.MeshStandardMaterial({map:R3.tex.grassCard,alphaTest:.45,side:THREE.DoubleSide,roughness:.85});
  windify(MT.grassBlade,1);
  MT.leaf=new THREE.MeshStandardMaterial({map:R3.tex.leaf,alphaTest:.45,side:THREE.DoubleSide,roughness:.8});windify(MT.leaf,.35);
  MT.leafA=new THREE.MeshStandardMaterial({map:R3.tex.leafA,alphaTest:.45,side:THREE.DoubleSide,roughness:.8});windify(MT.leafA,.35);
  MT.fern=new THREE.MeshStandardMaterial({map:R3.tex.fern,alphaTest:.45,side:THREE.DoubleSide,roughness:.8});windify(MT.fern,.6);
  MT.add=c=>new THREE.MeshBasicMaterial({color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
  MT.water=new THREE.MeshPhysicalMaterial({color:0x0c3a46,roughness:.04,metalness:0,normalMap:rep(T2.water_n,6,6),normalScale:new THREE.Vector2(.35,.35),transparent:true,opacity:.86,envMapIntensity:1.3,clearcoat:1,clearcoatRoughness:.05});
  MT.pond=MT.water.clone();MT.pond.opacity=.8;MT.pond.color=new THREE.Color(0x0e4a5a);MT.pond.normalScale=new THREE.Vector2(.55,.55);MT.pond.normalMap=rep(T2.water_n,1.5,1.5);
  buildActorKit();
}
/* viento + empuje del jugador en vértices (hierba, hojas, helechos) */
const WINDU={uTime:{value:0},uWind:{value:1},uPush:{value:new V3(0,0,0)}};
function windify(m,amp){
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,WINDU);sh.uniforms.uAmp={value:amp};
    sh.vertexShader='uniform float uTime,uWind,uAmp;uniform vec3 uPush;varying float vCamD;\n'+sh.vertexShader.replace('#include <begin_vertex>',
`#include <begin_vertex>
float hgt=max(position.y,0.);
vec4 wp0=modelMatrix*vec4(transformed,1.);
#ifdef USE_INSTANCING
wp0=modelMatrix*instanceMatrix*vec4(transformed,1.);
#endif
float ph=uTime*1.7+wp0.x*.45+wp0.z*.35;
transformed.x+=(sin(ph)*.12+sin(ph*2.3+wp0.z)*.04)*hgt*uWind*uAmp;
transformed.z+=cos(ph*.8)*.08*hgt*uWind*uAmp;
vec2 dd=wp0.xz-uPush.xy;float dl=length(dd);float kk=uPush.z*hgt*clamp(1.-dl/.9,0.,1.);
transformed.xz+=dd/(dl+.001)*kk*.45;transformed.y-=kk*.15;vCamD=distance((modelMatrix*vec4(transformed,1.)).xyz,cameraPosition);
#ifdef USE_INSTANCING
vCamD=distance((modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz,cameraPosition);
#endif
`).replace('uniform float uTime,uWind,uAmp;uniform vec3 uPush;\n','uniform float uTime,uWind,uAmp;uniform vec3 uPush;varying float vCamD;\n');
    sh.fragmentShader='varying float vCamD;\n'+sh.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\nif(vCamD<2.6){float dth=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);if(dth>(vCamD-1.2)/1.4)discard;}');
  };
  m.customProgramCacheKey=()=>'wind'+amp;
}
/* ---------------- entornos por capítulo ---------------- */
const ENVS={
 nature:{hdr:'forest',bgI:1,envI:1,exp:1.05,sun:[.55,.85,.4],sunC:'#fff0d4',sunI:3.4,fog:'#a9c6d6',fd:.012,bloom:.35,floor:'grass',wall:'roots',out:'nature',obst:'rock',torch:'brazier',flame:'#ffae40',ptc:'leaves',acc:'#ffe27a',birds:1,rays:1,tS:[.9,.98,1.08],tH:[1.07,1.02,.92],sat:1.08,con:1.08,grass:1,leaf:'leaf'},
 campus:{hdr:'dawn',bgI:1,envI:1,exp:1.1,sun:[-.5,.6,.45],sunC:'#ffd29a',sunI:3.2,fog:'#e2c8a8',fd:.012,bloom:.35,floor:'ground',wall:'brick',out:'nature',obst:'rock',torch:'brazier',flame:'#ffae40',ptc:'leaves',acc:'#ffd84a',birds:1,rays:1,tS:[.93,.97,1.06],tH:[1.07,1,.9],sat:1.05,con:1.07,grass:.7,leaf:'leafA'},
 cyber:{hdr:'night',bgI:.35,envI:.6,exp:1.25,sun:[.3,.9,-.3],sunC:'#7fb0ff',sunI:.9,fog:'#061428',fd:.03,bloom:.9,floor:'tech',wall:'metal',out:'cyber',obst:'server',torch:'neon',flame:'#40e8ff',ptc:'data',acc:'#2cf2a3',tS:[.9,1,1.1],tH:[1,1.04,1.06],sat:1.12,con:1.1,grass:0},
 library:{hdr:'interior',bgI:.55,envI:.6,exp:.95,sun:[.4,.8,.5],sunC:'#ffd8a8',sunI:1.1,fog:'#2a1a10',fd:.025,bloom:.6,floor:'wood',wall:'stone',out:'none',obst:'shelf',torch:'candle',flame:'#ffb050',ptc:'dust',acc:'#ffc860',tS:[.95,.97,1.04],tH:[1.08,1.01,.88],sat:1.05,con:1.1,grass:0,stoneTint:'#b89878'},
 office:{hdr:'city',bgI:.9,envI:.9,exp:.92,sun:[.35,.9,.55],sunC:'#fff6ea',sunI:2.8,fog:'#c9d3de',fd:.012,bloom:.3,floor:'tiles',wall:'stone',out:'city',obst:'desk',torch:'lamp',flame:'#fff2c0',ptc:'dust',acc:'#9fd0ff',tS:[.96,.99,1.05],tH:[1.03,1.01,.98],sat:1.02,con:1.1,grass:0,stoneTint:'#c8ccd4'},
 mirror:{hdr:'night',bgI:.12,envI:.5,exp:1.3,sun:[-.4,.85,.3],sunC:'#c0b0ff',sunI:1.2,fog:'#110922',fd:.03,bloom:.9,floor:'obsidian',wall:'stone',out:'void',obst:'crystal',torch:'crystal',flame:'#a8c0ff',ptc:'motes',acc:'#a8c0ff',tS:[.92,.92,1.1],tH:[1,.98,1.06],sat:1.05,con:1.12,grass:0,stoneTint:'#6a6690'},
 vault:{hdr:'warehouse',bgI:.45,envI:.65,exp:.82,sun:[.4,.85,.45],sunC:'#ffd890',sunI:1.6,fog:'#26190a',fd:.025,bloom:.34,floor:'marble',wall:'stone',out:'vault',obst:'gold',torch:'brazier',flame:'#ffc040',ptc:'gold',acc:'#ffcf40',tS:[.96,.96,1.02],tH:[1.08,1.02,.86],sat:1.1,con:1.08,grass:0,stoneTint:'#c8a878'},
 plaza:{hdr:'sunset',bgI:1,envI:1,exp:1.05,sun:[-.6,.45,-.35],sunC:'#ffb27a',sunI:3,fog:'#d99c86',fd:.012,bloom:.4,floor:'brick',wall:'stone',out:'city',obst:'planter',torch:'lamp',flame:'#ffd090',ptc:'petals',acc:'#ff9a6a',birds:1,rays:1,tS:[.9,.94,1.1],tH:[1.08,1,.94],sat:1.08,con:1.06,grass:.4,leaf:'leaf',stoneTint:'#d0b8a8'},
 market:{hdr:'night',bgI:.4,envI:.6,exp:1.25,sun:[.3,.9,.3],sunC:'#8fe8ff',sunI:1,fog:'#082630',fd:.028,bloom:.9,floor:'tiles',wall:'metal',out:'city',night:1,neon:1,obst:'crystal',torch:'neon',flame:'#3fcf9a',ptc:'data',acc:'#3fcf9a',tS:[.9,1.02,1.06],tH:[.98,1.04,1.04],sat:1.12,con:1.1,grass:0},
 rooftop:{hdr:'sunset',bgI:1,envI:.85,exp:.95,sun:[.7,.38,.2],sunC:'#ffa25a',sunI:3,fog:'#ee9a6c',fd:.01,bloom:.45,floor:'tiles',wall:'metal',out:'city',obst:'crate',torch:'lamp',flame:'#ffd090',ptc:'embers',acc:'#ffb060',birds:1,rays:1,tS:[.9,.92,1.1],tH:[1.08,1,.9],sat:1.1,con:1.06,grass:0},
 void:{hdr:'night',bgI:.08,envI:.45,exp:1.3,sun:[-.3,.9,.3],sunC:'#c49cff',sunI:1.3,fog:'#13061f',fd:.028,bloom:1,floor:'obsidian',wall:'stone',out:'void',obst:'crystal',torch:'crystal',flame:'#c080ff',ptc:'embers',acc:'#a060ff',tS:[.94,.9,1.1],tH:[1.04,.96,1.08],sat:1.08,con:1.12,grass:0,stoneTint:'#5a4680'},
 title:{hdr:'dawn',bgI:1,envI:1,exp:1,sun:[-.55,.42,-.6],sunC:'#ffc890',sunI:3.2,fog:'#e8c8a8',fd:.0045,bloom:.55,floor:'grass',wall:'roots',out:'nature',obst:'rock',torch:'brazier',flame:'#ffae40',ptc:'motes',acc:'#ffd84a',tS:[.9,.95,1.1],tH:[1.1,1.02,.9],sat:1.1,con:1.08,grass:1,leaf:'leaf'},
 world:{hdr:'forest',bgI:1,envI:1,exp:1.05,sun:[.5,.8,.35],sunC:'#fff0d4',sunI:3.4,fog:'#b4cbd8',fd:.0088,bloom:.35,floor:'grass',wall:'roots',out:'nature',obst:'rock',torch:'brazier',flame:'#ffae40',ptc:'leaves',acc:'#ffe27a',birds:1,rays:1,tS:[.9,.98,1.08],tH:[1.07,1.02,.92],sat:1.08,con:1.08,grass:1,leaf:'leaf'},
 academy:{hdr:'interior',bgI:.6,envI:.65,exp:.98,sun:[.4,.85,.45],sunC:'#fff0e0',sunI:1.6,fog:'#3a3040',fd:.022,bloom:.5,floor:'tiles',wall:'brick',out:'city',obst:'shelf',torch:'candle',flame:'#ffd090',ptc:'dust',acc:'#9fd0ff',tS:[.94,.98,1.06],tH:[1.04,1.01,.95],sat:1.05,con:1.08,grass:0,floorTint:'#e8ecf4'},
 ruins:{hdr:'dawn',bgI:1,envI:.95,exp:1.02,sun:[-.55,.62,.4],sunC:'#ffd8a0',sunI:3.1,fog:'#d8c4a4',fd:.012,bloom:.35,floor:'cobble',wall:'stone',out:'nature',obst:'rock',torch:'brazier',flame:'#ffae40',ptc:'dust',acc:'#ffcf7a',birds:1,tS:[.94,.97,1.04],tH:[1.07,1,.9],sat:1.04,con:1.08,grass:.6,leaf:'leafA',stoneTint:'#a89c88'},
 desert:{hdr:'sunset',bgI:1,envI:.85,exp:.98,sun:[.65,.42,-.3],sunC:'#ff9a5a',sunI:3.2,fog:'#e8a070',fd:.014,bloom:.55,floor:'sand',wall:'stone',out:'nature',obst:'rock',torch:'brazier',flame:'#ff7a3a',ptc:'embers',acc:'#ff7a3a',tS:[.95,.9,1],tH:[1.12,.98,.84],sat:1.1,con:1.1,grass:0,leaf:'leafA',stoneTint:'#c89a68',floorTint:'#f0c890'},
 workshop:{hdr:'warehouse',bgI:.5,envI:.7,exp:1,sun:[.4,.85,.4],sunC:'#ffe0b0',sunI:1.8,fog:'#2a2218',fd:.022,bloom:.5,floor:'wood',wall:'metal',out:'city',obst:'desk',torch:'lamp',flame:'#ffd090',ptc:'dust',acc:'#ffb060',tS:[.96,.97,1.02],tH:[1.06,1.01,.9],sat:1.06,con:1.08,grass:0},
 control:{hdr:'night',bgI:.35,envI:.6,exp:1.2,sun:[.3,.9,-.3],sunC:'#8aa0ff',sunI:.9,fog:'#080c24',fd:.028,bloom:.85,floor:'tech',wall:'metal',out:'cyber',obst:'server',torch:'neon',flame:'#7a9cff',ptc:'data',acc:'#7a9cff',night:1,tS:[.9,.95,1.12],tH:[1,1.02,1.06],sat:1.1,con:1.1,grass:0},
 harbor:{hdr:'sunset',bgI:1,envI:.85,exp:.98,sun:[-.6,.45,-.35],sunC:'#ffb27a',sunI:3,fog:'#c89a8a',fd:.012,bloom:.4,floor:'wood',wall:'stone',out:'nature',obst:'crate',torch:'lamp',flame:'#ffd090',ptc:'dust',acc:'#7ad0ff',birds:1,tS:[.9,.96,1.1],tH:[1.08,1,.94],sat:1.08,con:1.06,grass:.3,leaf:'leaf',stoneTint:'#8a949e'},
 glass:{hdr:'night',bgI:.15,envI:.7,exp:1.15,sun:[-.4,.85,.3],sunC:'#e0e8ff',sunI:1.5,fog:'#1a1c2c',fd:.026,bloom:.8,floor:'marble',wall:'stone',out:'void',obst:'crystal',torch:'crystal',flame:'#d8f0ff',ptc:'motes',acc:'#e8f0ff',tS:[.94,.96,1.08],tH:[1,1,1.04],sat:.95,con:1.12,grass:0,stoneTint:'#c8ccdc',floorTint:'#f4f6fc'},
 garden:{hdr:'forest',bgI:1,envI:1,exp:1.05,sun:[.5,.8,.35],sunC:'#fff0d4',sunI:3.3,fog:'#c4d8c8',fd:.011,bloom:.4,floor:'grass',wall:'roots',out:'nature',obst:'planter',torch:'lamp',flame:'#ffd8a0',ptc:'petals',acc:'#ffb0c8',birds:1,rays:1,tS:[.92,.98,1.06],tH:[1.06,1.02,.94],sat:1.12,con:1.06,grass:1,leaf:'leafA'},
 summit:{hdr:'dawn',bgI:1,envI:.9,exp:1,sun:[.55,.6,.45],sunC:'#ffe0c0',sunI:3.2,fog:'#e8dcd0',fd:.01,bloom:.45,floor:'marble',wall:'stone',out:'nature',obst:'crystal',torch:'crystal',flame:'#ffe9a0',ptc:'gold',acc:'#ffe9a0',birds:1,tS:[.94,.97,1.05],tH:[1.06,1.02,.92],sat:1.05,con:1.06,grass:.3,leaf:'leafA',stoneTint:'#d8ccb8'},
 titleOld:{hdr:'night',bgI:.3,envI:.6,exp:1.25,sun:[-.5,.8,.6],sunC:'#b0a0ff',sunI:1.6,fog:'#140c2a',fd:.04,bloom:.8,floor:'obsidian',wall:'stone',out:'void',acc:'#7a52d6',ptc:'motes',tS:[.92,.92,1.1],tH:[1.05,1,1.02],sat:1.08,con:1.08}
};
let ENV=null;
function setEnv(k){const e=ENVS[k]||ENVS.nature,s=e.sun,l=Math.hypot(s[0],s[1],s[2]);ENV=Object.assign({},e,{k,sunD:[s[0]/l,s[1]/l,s[2]/l]});return ENV}
setEnv('title');
/* ---------------- calidad adaptativa ---------------- */
function applyQuality(){
  const q=(typeof SV!=='undefined'&&SV.opt&&SV.opt.q)||'auto',lv=q==='auto'?(QL.lvl||'alta'):q;
  const P={ultra:[1,true,true,4096,1.5,24],alta:[1,true,true,2048,1,21],media:[.85,true,false,1536,.6,17],baja:[.7,false,false,1024,.3,14]}[lv]||[1,true,true,2048,1,21];
  if(APL){P[2]=false;P[3]=Math.min(P[3],APL.sh);P[4]=Math.min(P[4],APL.grass);P[5]=Math.min(P[5],APL.shExt)}
  QL.max=P[0];QL.rs=Math.min(QL.rs,P[0]);QL.post=P[1];QL.ao=P[2];QL.grass=P[4];
  if(SUN){const sc=SUN.shadow.camera,e=P[5];if(sc.right!==e){sc.left=-e;sc.right=e;sc.top=e;sc.bottom=-e;sc.far=110;sc.updateProjectionMatrix();SUN.shadow.normalBias=.02+e*.0012;SUN.shadow.radius=lv==='ultra'?5:lv==='alta'?4:3}}
  if(SUN&&SUN.shadow.mapSize.x!==P[3]){SUN.shadow.mapSize.set(P[3],P[3]);if(SUN.shadow.map){SUN.shadow.map.dispose();SUN.shadow.map=null}}
}
/* ---------------- ESCALADO INTELIGENTE ----------------
   La escena se dibuja a una resolución interna y se reescala a la pantalla con un
   filtro de nitidez adaptativo (tipo FSR/CAS), así se gana rendimiento sin perder detalle.
   - Mide la mediana y el percentil 90 de los últimos fotogramas (ignora tirones sueltos).
   - Solo cambia en escalones fijos, con esperas entre cambios: no oscila ni se traba.
   - Opciones: INTELIGENTE (dinámico), NATIVO (100 %) y RENDIMIENTO (75 % fijo). */
const ESC_LV=APL&&APL.kind==='phone'?[1,.9,.8,.7,.6,.5]:[1,.9,.8,.7,.6];
QL.win=[];QL.cool=0;QL.changes=0;QL.budget=1000/60;QL.cap=0;QL.hi=0;
function escMode(){const m=SV&&SV.opt&&SV.opt.esc;return m==='nativo'||m==='rend'?m:'auto'}
function escName(){const m=escMode();return(m==='nativo'?'NATIVO':m==='rend'?'RENDIMIENTO':'INTELIGENTE')+' · '+Math.round(QL.rs*100)+' %'}
function escStep(d){const L=ESC_LV.filter(v=>v<=QL.max+1e-6);let i=L.findIndex(v=>Math.abs(v-QL.rs)<.026);if(i<0)i=L.findIndex(v=>v<QL.rs);if(i<0)i=L.length-1;const j=clamp(i+d,0,L.length-1);if(j===i)return false;QL.rs=L[j];QL.changes++;QL.win.length=0;return true}
/* escalones de detalle: antes de bajar la resolución se recorta lo que casi no se ve
   1: menos partículas y efectos lejanos fuera · 2: además sombras en fotogramas alternos · 3: además los lejanos se animan a la mitad */
function detStep(d){const n=clamp((QL.det|0)+d,0,3);if(n===(QL.det|0))return false;QL.det=n;QL.changes=(QL.changes||0)+1;QL.win.length=0;return true}
function qualityTick(rdt){
  const ms=rdt*1000,m=escMode();QL.warm+=rdt;QL.cool-=rdt;
  if(m==='nativo'){QL.rs=QL.max;return}
  if(m==='rend'){QL.rs=Math.min(QL.max,.75);return}
  if(QL.cap30)return;
  /* el navegador limita a 30 fps (modo de bajo consumo del iPhone/iPad): se nota en el menú, donde casi no hay
     trabajo; entonces la meta pasa a 30 fps en vez de bajar la calidad sin motivo. Si vuelven los 60, se recupera */
  if(state!=='play'&&state!=='cine'&&ms>29&&ms<38&&(RT.work||0)<10){if(++QL.cap>60&&!RT.lowPow){RT.lowPow=true;QL.budget=1000/30;QL.win.length=0}}else if(ms<20){QL.cap=0;if(RT.lowPow&&++QL.hi>40){RT.lowPow=false;QL.budget=1000/60;QL.win.length=0}}else QL.hi=0;
  if(ms>120||!R3.ready||(SV.opt&&SV.opt.q==='ultra'))return;   /* cambio de pestaña o carga: no cuenta */
  QL.win.push(ms);if(QL.win.length>48)QL.win.shift();QL.ft+=(ms-QL.ft)*.05;
  if(QL.warm<3||QL.win.length<36)return;
  const s=QL.win.slice().sort((a,b)=>a-b),med=s[s.length>>1],p90=s[Math.floor(s.length*.9)],B=QL.budget;
  /* en iPad/iPhone se reacciona antes: la meta son 60 fps estables */
  if(med>B*(APL?1.1:1.2)){QL.slow+=rdt;QL.fast=0}else{QL.slow=Math.max(0,QL.slow-rdt*2);QL.fast=p90<B*.82?QL.fast+rdt:0}
  if(QL.slow>(APL?1:1.6)&&QL.cool<=0){QL.slow=0;QL.cool=APL?2.5:4;
    if(!detStep(1)&&!escStep(1)&&(SV.opt.q||'auto')==='auto'){
      if(med>B*1.6&&QL.lvl!=='baja'){(QL.ban||(QL.ban={}))[QL.lvl]=true;   /* no se vuelve a subir a un nivel del que hubo que bajar */
        if(QL.lvl==='ultra'){QL.lvl='alta';applyQuality()}else if(QL.lvl==='alta'){QL.lvl='media';QL.rs=.85;applyQuality()}else if(QL.lvl==='media'){QL.lvl='baja';QL.rs=.8;applyQuality()}QL.cool=8;QL.win.length=0}
      /* iPad/iPhone muy calientes o antiguos: 30 fps estables en vez de 40 a saltos */
      else if(APL&&QL.lvl==='baja'&&med>B*1.25){QL.cap30=true;QL.win.length=0}}}
  /* al recuperar se devuelve primero la resolución (lo que más se nota) y luego el detalle */
  if(QL.fast>6&&QL.cool<=0&&(QL.rs<QL.max-1e-6||QL.det>0)){QL.fast=0;QL.cool=8;if(QL.rs<QL.max-1e-6)escStep(-1);else detStep(-1)}
  /* con resolución y detalle completos y 20 s de margen sostenido, sube un nivel: como mucho uno por encima del
     detectado y nunca a uno del que ya tuvo que bajar en esta sesión */
  else if(QL.fast>20&&QL.cool<=0&&!APL&&(SV.opt.q||'auto')==='auto'&&QL.rs>=QL.max-1e-6&&!QL.det){
    const i=HW_ORD.indexOf(QL.lvl),cap=Math.min(3,HW_ORD.indexOf(HW.tier||'alta')+1),nx=HW_ORD[i+1];
    if(i>=0&&i<cap&&nx&&!(QL.ban&&QL.ban[nx])){QL.lvl=nx;QL.fast=0;QL.cool=10;QL.win.length=0;applyQuality()}}
}
/* ---------------- escena, cámara, luces, post-proceso ---------------- */
function initRender(){
  if(!GLOK)return;
  SCENE=new THREE.Scene();TSCENE=new THREE.Scene();
  CAM=new THREE.PerspectiveCamera(54,16/9,.08,600);
  SUN=new THREE.DirectionalLight(0xffffff,3);SUN.castShadow=true;SUN.shadow.mapSize.set(2048,2048);SUN.shadow.bias=-.0004;SUN.shadow.normalBias=.03;SUN.shadow.radius=3;
  const sc=SUN.shadow.camera;sc.left=-15;sc.right=15;sc.top=15;sc.bottom=-15;sc.near=.5;sc.far=80;
  HEMI=new THREE.HemisphereLight(0xbfd8ff,0x40301c,.25);
  R3.lights=[];for(let i=0;i<(APL?APL.lights:6);i++){const l=new THREE.PointLight(0xffaa55,0,7,1.6);R3.lights.push(l)}
  for(const s of [SCENE,TSCENE]){}
  SCENE.add(SUN,SUN.target,HEMI);for(const l of R3.lights)SCENE.add(l);
  /* la profundidad de la escena queda en una textura: la oclusión ambiental la reutiliza en vez de volver a dibujar
     toda la escena una segunda vez (cada búfer del compositor tiene la suya, así nunca se lee y escribe la misma) */
  {const rt=new THREE.WebGLRenderTarget(960,540,{type:THREE.HalfFloatType});if(!APL)rt.depthTexture=new THREE.DepthTexture(960,540);COMP=new THREE.EffectComposer(RN,rt)}
  PASSES.render=new THREE.RenderPass(SCENE,CAM);COMP.addPass(PASSES.render);
  if(!APL)try{PASSES.ao=new THREE.GTAOPass(SCENE,CAM,960,540);PASSES.ao.blendIntensity=1;if(PASSES.ao.updateGtaoMaterial)PASSES.ao.updateGtaoMaterial({radius:.5,distanceExponent:1.6,thickness:1.2,scale:1.15,samples:12});
    /* los sprites y efectos aditivos no deben generar oclusión (evita rectángulos oscuros al cargar la espada) */
    PASSES.ao._overrideVisibility=function(){const cache=this._visibilityCache;this.scene.traverse(o=>{if(!o.visible)return;const m=o.material;if(o.isPoints||o.isLine||o.isLine2||o.isSprite||(m&&!Array.isArray(m)&&((m.transparent&&m.depthWrite===false)||m.blending===THREE.AdditiveBlending))){o.visible=false;cache.push(o)}})};
    if(COMP.renderTarget1.depthTexture&&COMP.renderTarget2.depthTexture&&COMP.renderTarget1.depthTexture!==COMP.renderTarget2.depthTexture)PASSES.ao.setGBuffer(COMP.renderTarget1.depthTexture);
    COMP.addPass(PASSES.ao)}catch(e){console.warn('GTAO',e);PASSES.ao=null}
  PASSES.san=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);if(any(isnan(c))||any(isinf(c)))c=vec4(0.,0.,0.,1.);gl_FragColor=vec4(min(c.rgb,vec3(64.)),c.a);}'});COMP.addPass(PASSES.san);
  /* profundidad de campo cinematográfica (solo en cinemáticas) */
  if(!APL)try{PASSES.dof=new THREE.BokehPass(SCENE,CAM,{focus:3,aperture:.0007,maxblur:.008});PASSES.dof.enabled=false;const r0=PASSES.dof.render.bind(PASSES.dof);
    PASSES.dof.render=function(a,b,c,d,e){const hid=[];this.scene.traverse(o=>{if(!o.visible)return;const m=o.material;if(o.isPoints||o.isLine||o.isSprite||(m&&!Array.isArray(m)&&((m.transparent&&m.depthWrite===false)||m.blending===THREE.AdditiveBlending))){o.visible=false;hid.push(o)}});try{r0(a,b,c,d,e)}finally{for(const o of hid)o.visible=true}};
    COMP.addPass(PASSES.dof)}catch(e){console.warn('DOF',e);PASSES.dof=null}
  PASSES.rays=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null},uSun:{value:new THREE.Vector2(.5,.5)},uK:{value:0},uCol:{value:new V3(1,.9,.7)},uN:{value:20}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 uSun;uniform float uK;uniform vec3 uCol;uniform int uN;varying vec2 vUv;
void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 d=uSun-vUv;float dist=length(d*vec2(1.78,1.));float fn=float(uN);d*=.9/fn;
 float j=fract(sin(dot(vUv,vec2(12.9898,78.233)))*43758.5453);vec2 p=vUv+d*j;vec3 acc=vec3(0.);float w=1.,ws=0.;
 for(int i=0;i<26;i++){if(i>=uN)break;p+=d;vec3 s=min(texture2D(tDiffuse,clamp(p,.001,.999)).rgb,vec3(7.));float l=max(max(s.r,s.g),s.b);acc+=s*smoothstep(1.25,3.2,l)*w;ws+=w;w*=.95;}
 gl_FragColor=vec4(c.rgb+min(acc/ws*uK*uCol/(1.+dist*dist*2.2),vec3(.6)),c.a);}`});PASSES.rays.enabled=false;COMP.addPass(PASSES.rays);
  PASSES.bloom=new THREE.UnrealBloomPass(new THREE.Vector2(480,270),.4,.55,1.5);COMP.addPass(PASSES.bloom);
  /* iPad/iPhone: el brillo se calcula a la mitad de resolución (se nota igual, cuesta una cuarta parte) */
  if(APL){const bs=PASSES.bloom.setSize.bind(PASSES.bloom);PASSES.bloom.setSize=(w,h)=>bs(Math.max(64,w>>1),Math.max(36,h>>1))}
  PASSES.out=new THREE.OutputPass();COMP.addPass(PASSES.out);
  PASSES.grade=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null},uTS:{value:new V3(1,1,1)},uTH:{value:new V3(1,1,1)},uSat:{value:1},uCon:{value:1},uVig:{value:.5},uAb:{value:0},uShock:{value:new THREE.Vector4()},uTime:{value:0},uSlow:{value:0},uAsp:{value:16/9},uGrain:{value:.02}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D tDiffuse;uniform vec3 uTS,uTH;uniform float uSat,uCon,uVig,uAb,uTime,uSlow,uAsp,uGrain;uniform vec4 uShock;varying vec2 vUv;
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 uv=vUv;if(uShock.w>0.){vec2 d=uv-uShock.xy;d.x*=uAsp;float r=length(d);float rq=(r-uShock.z)*16.;float ring=exp(-rq*rq);uv-=d/(r+.0001)*ring*uShock.w*.03*vec2(1./uAsp,1.);}
vec2 cd=uv-.5;float k=(uAb+uSlow*.012)*dot(cd,cd)*4.;vec3 c=vec3(texture2D(tDiffuse,uv-cd*k).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv+cd*k).b);
float l=dot(c,vec3(.299,.587,.114));c*=mix(uTS,uTH,smoothstep(.1,.85,l));l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,uSat*(1.-uSlow*.5));c=(c-.5)*uCon+.5;c=mix(c,c*vec3(.85,.95,1.15),uSlow*.6);
float v=smoothstep(1.,.3,length(cd*vec2(1.,.85))*1.25);c*=mix(1.,v,uVig);c+=(hs(uv*1000.+uTime*61.)-.5)*uGrain;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`});
  COMP.addPass(PASSES.grade);
  if(!APL)try{PASSES.smaa=new THREE.SMAAPass(960,540);COMP.addPass(PASSES.smaa)}catch(e){PASSES.smaa=null}
  /* reescalado con nitidez adaptativa al contraste (último paso: se dibuja a la resolución de la pantalla) */
  PASSES.up=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null},uPx:{value:new THREE.Vector2(1/960,1/540)},uS:{value:.5}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 uPx;uniform float uS;varying vec2 vUv;
void main(){vec3 e=texture2D(tDiffuse,vUv).rgb,b=texture2D(tDiffuse,vUv-vec2(0.,uPx.y)).rgb,h=texture2D(tDiffuse,vUv+vec2(0.,uPx.y)).rgb,d=texture2D(tDiffuse,vUv-vec2(uPx.x,0.)).rgb,f=texture2D(tDiffuse,vUv+vec2(uPx.x,0.)).rgb;
 vec3 mn=min(e,min(min(b,d),min(f,h))),mx=max(e,max(max(b,d),max(f,h)));vec3 amp=sqrt(clamp(min(mn,2.-mx)/max(mx,vec3(.0001)),0.,1.));
 vec3 w=-amp*mix(.125,.2,uS);gl_FragColor=vec4(clamp((b*w+d*w+f*w+h*w+e)/(1.+4.*w),0.,1.),1.);}`});
  PASSES.up.enabled=false;COMP.addPass(PASSES.up);
  loadAssets();
}
let LASTSZ='',LASTCV='';
function resizeRender(){
  const FW=Math.max(320,R3W||960),FH=Math.max(180,R3H||540),W=Math.max(320,Math.round(FW*QL.rs)),H=Math.max(180,Math.round(FH*QL.rs)),up=QL.post&&!!PASSES.up&&W<FW;
  /* con post-proceso, el lienzo queda a resolución completa y solo la escena interna se escala */
  const cw=up?FW:W,ch=up?FH:H,kc=cw+'x'+ch;if(kc!==LASTCV){LASTCV=kc;RN.setSize(cw,ch,false);gcv.style.width='100%';gcv.style.height='100%'}
  if(PASSES.up){PASSES.up.enabled=up;if(up){PASSES.up.uniforms.uPx.value.set(1/W,1/H);PASSES.up.uniforms.uS.value=clamp((1-QL.rs)/.4,0,1)}}
  const k=W+'x'+H;if(k===LASTSZ)return;LASTSZ=k;COMP.setSize(W,H);if(PASSES.ao)PASSES.ao.setSize(W,H);
}
function applySceneEnv(scene,E){
  const env=R3.env[E.hdr],bg=R3.hdr[E.hdr];if(!env)ensureHdr(E.hdr);   /* si aún no está, se pide; el fotograma que lo detecte lo aplicará */
  scene.environment=env||null;scene.background=bg||new THREE.Color(E.fog);scene.backgroundIntensity=E.bgI;scene.environmentIntensity=E.envI;scene.backgroundBlurriness=E.out==='none'||E.out==='void'?.35:0;
  scene.fog=new THREE.FogExp2(col3(E.fog),E.fd);
  RN.toneMappingExposure=E.exp;
  if(scene===SCENE){SUN.color.copy(col3(E.sunC));SUN.intensity=E.sunI;HEMI.intensity=.15}
}
function renderFrame(scene,o){
  o=o||{};resizeRender();
  WINDU.uTime.value=tt;
  const E=ENV,g=PASSES.grade.uniforms;
  g.uTS.value.set(...(E.tS||WH));g.uTH.value.set(...(E.tH||WH));g.uSat.value=E.sat||1;g.uCon.value=E.con||1;g.uVig.value=SV.opt.fx?.55:0;g.uTime.value=tt%100;g.uSlow.value=o.slow||0;g.uAb.value=o.ab||0;g.uGrain.value=SV.opt.fx?.018:0;
  const sk=o.shock;g.uShock.value.set(sk?sk[0]:0,sk?sk[1]:0,sk?sk[2]:0,sk?sk[3]:0);
  PASSES.bloom.strength=(E.bloom||.4)*(o.bloomK||1);
  PASSES.render.scene=scene;if(PASSES.ao){PASSES.ao.scene=scene;PASSES.ao.enabled=QL.post&&(QL.ao||(state==='cine'&&QL.lvl!=='baja'))}
  if(PASSES.smaa)PASSES.smaa.enabled=QL.post;
  if(PASSES.dof){const on=!!o.dof&&QL.post&&QL.lvl!=='baja';PASSES.dof.enabled=on;if(on){PASSES.dof.scene=scene;const u=PASSES.dof.uniforms;u.focus.value=o.dof.focus;u.aperture.value=o.dof.ap||.0007;u.maxblur.value=o.dof.max||.008}}
  if(PASSES.rays){const r=o.rays,on=!!r&&QL.post&&QL.lvl!=='baja'&&(!APL||APL.rays);PASSES.rays.enabled=on;if(on){const u=PASSES.rays.uniforms;u.uSun.value.set(r.x,r.y);u.uK.value=r.k;u.uCol.value.set(r.c[0],r.c[1],r.c[2]);u.uN.value=APL?10:QL.lvl==='alta'?22:13}}
  /* iPad/iPhone: el mapa de sombras se redibuja en fotogramas alternos (la mitad de trabajo, sin desajustes) */
  if(APL||QL.det>=2){RN.shadowMap.autoUpdate=false;RT.shF=(RT.shF||0)+1;RN.shadowMap.needsUpdate=(RT.shF&1)===1||!!o.shNow||!!QL.cap30}else RN.shadowMap.autoUpdate=true;
  terPre(scene);try{if(QL.post)compRender();else{RN.setRenderTarget(null);RN.render(scene,CAM)}}finally{terPost()}
}
function setCam(cam){
  const tg=typeof gH==='function'?gH(cam.c[0],cam.c[2]):0,cy=cam.c[1]+tg;let ey=Math.max(cam.e[1]+tg,(tg||cam.e[1]!==undefined)&&typeof gH==='function'?gH(cam.e[0],cam.e[2])+.5:-99);
  /* si una colina tapa la vista, la cámara sube por encima */
  if(tg||(typeof terOn==='function'&&terOn()))for(let t=.15;t<=1;t+=.17){const px=cam.c[0]+(cam.e[0]-cam.c[0])*t,pz=cam.c[2]+(cam.e[2]-cam.c[2])*t,need=gH(px,pz)+.7,ly=cy+(ey-cy)*t;if(need>ly)ey=cy+(need-cy)/t}
  CAM.position.set(cam.e[0],ey,cam.e[2]);CAM.lookAt(cam.c[0],cam.c[1]+tg,cam.c[2]);
  const f=(cam.fov||.95)*180/PI;if(Math.abs(CAM.fov-f)>.01){CAM.fov=f;CAM.updateProjectionMatrix()}
  CAM.updateMatrixWorld();CAME=cam.e;
}
function proj(x,y,z){if(!CAM)return null;TV.set(x,y+gH(x,z),z).project(CAM);if(TV.z>1||TV.z<-1)return null;return[(TV.x*.5+.5)*960,(1-(TV.y*.5+.5))*540]}
