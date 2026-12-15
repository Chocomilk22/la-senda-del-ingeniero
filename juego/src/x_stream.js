/* =====================================================================
   CARGA POR ZONAS DEL VALLE GRANDE (≈1,2 km² de mapa)
   - Terreno en trozos de 64×64 m con tres niveles de detalle (1, 2 y 4 m)
     y faldones para que no se vean grietas entre niveles.
   - Bosques, rocas, hierba y flores en trozos de 32×32 m que se crean
     alrededor del jugador y se liberan al alejarse.
   - Todo se construye poco a poco (unos pocos trozos por cuadro) para
     que no haya tirones; al empezar o al viajar se precargan los cercanos.
   ===================================================================== */
const STR={grp:null,cs:64,vs:32,ter:new Map(),veg:new Map(),gr:new Map(),q:[],pk:null,geo:null,mat:null,R1:108,R2:58,stats:{built:0}};
function strRect(px,pz,x0,z0,w,h){const dx=Math.max(x0-px,0,px-(x0+w)),dz=Math.max(z0-pz,0,pz-(z0+h));return Math.hypot(dx,dz)}
function strDisposeAll(){
  for(const m of [STR.ter,STR.veg,STR.gr])for(const v of m.values())strFree(v);
  STR.ter.clear();STR.veg.clear();STR.gr.clear();STR.q.length=0;STR.pk=null;if(STR.wk)for(const [id,j] of STR.wk.pend)if(!j.res)STR.wk.pend.delete(id);
}
function strFree(v){if(!v)return;if(v.mesh){if(v.mesh.parent)v.mesh.parent.remove(v.mesh);v.mesh.geometry.dispose()}
  if(v.g){if(v.g.parent)v.g.parent.remove(v.g);v.g.traverse(o=>{if(o.isInstancedMesh)o.dispose()})}}
function strShared(){
  if(STR.geo&&STR.geo.ok)return;
  const tg=new THREE.CylinderGeometry(.7,1,1,8),lp=new THREE.PlaneGeometry(1,1);
  STR.geo={ok:1,trunk:tg,leaf:lp,rock:[rockGeo(2,1),rockGeo(15,1),rockGeo(28,1)],grass:buildVegetationGeo(),flower:new THREE.OctahedronGeometry(1,0)};
}
/* malla de un trozo de terreno con faldón y normales analíticas (sin costuras).
   terGeoData es una función pura (solo usa los datos de C): la misma se ejecuta en el hilo principal y, copiada como texto,
   dentro del trabajador del terreno, así las dos mallas son idénticas bit a bit. */
function tgH(C,x,z){const r=C.res,fx=clamp(x*r,0,C.w-1.001),fz=clamp(z*r,0,C.h-1.001),i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,w=C.w,g=C.g,k=j*w+i;
  return (g[k]*(1-tx)+g[k+1]*tx)*(1-tz)+(g[k+w]*(1-tx)+g[k+w+1]*tx)*tz}
function terGeoData(C,x0,z0,cw,ch,step){
  const nx=Math.max(1,Math.round(cw/step)),nz=Math.max(1,Math.round(ch/step)),NX=nx+3,NZ=nz+3,n=NX*NZ;
  const P=new Float32Array(n*3),N=new Float32Array(n*3),UV=new Float32Array(n*2),SP=new Float32Array(n*4),TI=new Float32Array(n*3);
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const ci=clamp(i-1,0,nx),cj=clamp(j-1,0,nz),x=x0+cw*ci/nx,z=z0+ch*cj/nz,ring=i===0||j===0||i===NX-1||j===NZ-1,k=j*NX+i;
    P[k*3]=x;P[k*3+1]=tgH(C,x,z)-(ring?2.5:0);P[k*3+2]=z;const e=.5,g0=(tgH(C,x+e,z)-tgH(C,x-e,z))/(2*e),g1=(tgH(C,x,z+e)-tgH(C,x,z-e))/(2*e),l=Math.hypot(g0,1,g1);
    N[k*3]=-g0/l;N[k*3+1]=1/l;N[k*3+2]=-g1/l;UV[k*2]=x/C.WWD;UV[k*2+1]=1-z/C.WHD}
  const I=(n>65535?new Uint32Array((NX-1)*(NZ-1)*6):new Uint16Array((NX-1)*(NZ-1)*6));let o=0;
  for(let j=0;j<NZ-1;j++)for(let i=0;i<NX-1;i++){const a=j*NX+i,b=a+1,c=a+NX,d=c+1;I[o++]=a;I[o++]=c;I[o++]=b;I[o++]=b;I[o++]=c;I[o++]=d}
  /* mezcla de suelos (roca, tierra, nieve, arena) y tinte por región, por vértice */
  for(let i=0;i<n;i++){const x=P[i*3],z=P[i*3+2],h=P[i*3+1],e=.6,gx=(tgH(C,x+e,z)-tgH(C,x-e,z))/(2*e),gz=(tgH(C,x,z+e)-tgH(C,x,z-e))/(2*e),sl=Math.hypot(gx,gz);
    const xi=clamp(Math.floor(x),0,C.WWD-1),zi=clamp(Math.floor(z),0,C.WHD-1);let ri=0,bd=1e9;for(let q=0;q<C.reg.length;q++){const d=Math.hypot((x-C.reg[q][0])*.85,z-C.reg[q][1]);if(d<bd){bd=d;ri=q}}
    const kd=C.kind[zi][xi];
    let rock=clamp((sl-.45)/.6,0,1)+clamp((h-9)/6,0,1)*.6+(ri===4?.25:0)+(kd===2?.35:0);
    let snow=clamp((h-21-fbm2(x*.08,z*.08)*5)/5,0,1)*(1-clamp((sl-1.4)/.6,0,1)*.6);
    let dirt=clamp(1-(C.dP[zi][xi]-.6)/1.4,0,1)*.95+clamp(1-(C.dV[zi][xi]-4)/4,0,1)*.5;
    let sand=0;for(const p of C.ponds){const d=Math.hypot(x-p.x,z-p.z);sand=Math.max(sand,clamp(1-(d-p.r)/1.8,0,1))}
    SP[i*4]=clamp(rock,0,1);SP[i*4+1]=clamp(dirt,0,1);SP[i*4+2]=snow;SP[i*4+3]=sand;
    let cr=C.tint[ri][0],cg=C.tint[ri][1],cb=C.tint[ri][2];if(kd===1){cr*=.8;cg*=.8;cb*=.8}
    cr+=(C.wht[0]-cr)*.15;cg+=(C.wht[1]-cg)*.15;cb+=(C.wht[2]-cb)*.15;TI[i*3]=cr;TI[i*3+1]=cg;TI[i*3+2]=cb}
  return{P,N,UV,I,SP,TI};
}
/* datos del relieve que necesita terGeoData (se guardan mientras no cambie el valle) */
function terCtx(){
  if(TER.key!==G.wd)terGrid();
  if(STR.ctx&&STR.ctx.g===TER.g)return STR.ctx;
  const W=G.wd,TINT=['#ffffff','#c9e0b4','#d8d6c8','#fff0b8','#e8c0a0'],w=new THREE.Color('#ffffff');
  return STR.ctx={g:TER.g,w:TER.w,h:TER.h,res:TER.res,WWD,WHD,kind:W.kind,dP:W.dP,dV:W.dV,ponds:(G.ponds||[]).map(p=>({x:p.x,z:p.z,r:p.r})),
    reg:REG.map(r=>[r.c[0],r.c[1]]),tint:TINT.map(h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]}),wht:[w.r,w.g,w.b]};
}
function terGeoFromData(D){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(D.P,3));g.setAttribute('normal',new THREE.BufferAttribute(D.N,3));
  g.setAttribute('uv',new THREE.BufferAttribute(D.UV,2));g.setIndex(new THREE.BufferAttribute(D.I,1));
  g.setAttribute('splat',new THREE.BufferAttribute(D.SP,4));g.setAttribute('tint',new THREE.BufferAttribute(D.TI,3));g.computeBoundingSphere();return g;
}
function strTerGeo(x0,z0,cw,ch,step){return terGeoFromData(terGeoData(terCtx(),x0,z0,cw,ch,step))}
/* ---- trabajador del terreno: calcula las mallas de detalle fuera del hilo principal (sin tirones al caminar).
   Si el navegador no lo permite o falla, todo se hace como antes en el hilo principal. ---- */
function strWkInit(){
  if(STR.wk&&STR.wk.g===TER.g&&!STR.wk.fail)return;
  if(STR.wk&&STR.wk.w)try{STR.wk.w.terminate()}catch(e){}
  STR.wk=null;if(typeof Worker==='undefined'||!TER.g)return;
  try{
    const src='"use strict";const clamp=(v,a,b)=>v<a?a:v>b?b:v;\n'+[hh,vn,fbm2,tgH,terGeoData].map(f=>f.toString()).join('\n')+
      '\nlet C=null;onmessage=e=>{const m=e.data;if(m.init){C=m.init;postMessage({ready:1});return}const D=terGeoData(C,m.x0,m.z0,m.cw,m.ch,m.step);postMessage({id:m.id,D},[D.P.buffer,D.N.buffer,D.UV.buffer,D.I.buffer,D.SP.buffer,D.TI.buffer])};';
    const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'})),w=new Worker(url);URL.revokeObjectURL(url);
    const K=STR.wk={w,g:TER.g,ready:false,fail:false,id:0,pend:new Map(),ms:0};
    w.onmessage=e=>{const m=e.data;if(m.ready){K.ready=true;return}const job=K.pend.get(m.id);if(!job)return;K.pend.delete(m.id);
      if(job.res){job.res(m.D);return}const t=performance.now();const v=STR.ter.get(job.key);
      if(v&&v.pend===job.step&&STR.wk===K&&TER.g===K.g){const old=v.mesh.geometry;v.mesh.geometry=terGeoFromData(m.D);old.dispose();v.step=job.step;v.pend=null}
      K.ms+=performance.now()-t};
    w.onerror=e=>{e&&e.preventDefault&&e.preventDefault();strWkFail(K)};
    w.postMessage({init:terCtx()});
  }catch(e){console.warn('terreno: sin trabajador',e);STR.wk=null}
}
/* si el trabajador falla, lo pendiente se hace en el hilo principal */
function strWkFail(K){if(!K||K.fail)return;K.fail=true;try{K.w.terminate()}catch(e){}
  for(const job of K.pend.values()){if(job.rej){job.rej(new Error('trabajador'));continue}const v=STR.ter.get(job.key);if(v&&v.pend===job.step){TER.force=true;try{strTerSync(job.key,v.cx,v.cz,job.step)}finally{TER.force=false}}}
  K.pend.clear()}
function strWkOk(){const K=STR.wk;return!!(K&&K.ready&&!K.fail&&!STR.wkOff&&!STR.sync&&K.g===TER.g)}
/* pide una malla al trabajador (para pruebas y usos puntuales) */
function strWkReq(x0,z0,cw,ch,step){return new Promise((res,rej)=>{const K=STR.wk;if(!K||K.fail){rej(new Error('sin trabajador'));return}const id=++K.id;K.pend.set(id,{res,rej});K.w.postMessage({id,x0,z0,cw,ch,step})})}
function strTer(key,cx,cz,step){
  const v=STR.ter.get(key);
  if(v&&strWkOk()){if(v.pend===step)return;const K=STR.wk,cs=STR.cs,x0=cx*cs,z0=cz*cs,id=++K.id;v.pend=step;K.pend.set(id,{key,step});
    K.w.postMessage({id,x0,z0,cw:Math.min(cs,WWD-x0),ch:Math.min(cs,WHD-z0),step});return}
  strTerSync(key,cx,cz,step);
}
function strTerSync(key,cx,cz,step){
  const cs=STR.cs,x0=cx*cs,z0=cz*cs,cw=Math.min(cs,WWD-x0),ch=Math.min(cs,WHD-z0),geo=strTerGeo(x0,z0,cw,ch,step);let v=STR.ter.get(key);
  if(!v){const m=new THREE.Mesh(geo,STR.mat);m.receiveShadow=true;m.userData.terr=1;m.userData.str=1;STR.grp.add(m);v={mesh:m,step,cx,cz,pend:null};STR.ter.set(key,v)}
  else{const old=v.mesh.geometry;v.mesh.geometry=geo;old.dispose();v.step=step;v.pend=null}
}
/* árboles, arbustos y rocas de un trozo */
function strVeg(key,cx,cz){
  strShared();const vs=STR.vs,x0=cx*vs,z0=cz*vs,x1=Math.min(WWD-1,x0+vs),z1=Math.min(WHD-1,z0+vs);
  const tr=[],lv=[],lvB=[],rk=[[],[],[]],lvF=[],fern=[],trF=[];
  for(let y=Math.max(1,z0);y<z1;y++){const kr=G.wk[y];for(let x=Math.max(1,x0);x<x1;x++){const k=kr[x];if(k!==1&&k!==2)continue;const gy=gH(x+.5,y+.5);
    if(k===1&&bosqIs(x+.5,y+.5)){const s=hh(x*5,y*3);if(s<.34)bosqTree(x,y,gy,s,trF,lv,lvF);else bosqUnder(x,y,gy,fern,rk[(s*5|0)%3]);continue}
    if(k===1){const s=hh(x*5,y*3);if(s<.5){const sc=.85+hh(x,y*9)*.6;tr.push([x+.5,gy+.9*sc,y+.5,.17*sc,1.8*sc,.17*sc,0,s*6,0]);const cy=gy+2.2*sc;
        for(let i=0;i<10;i++){const a=hh(x*7+i,y)*PI*2,r=Math.sqrt(hh(i,x*y+3))*1.05*sc,hy=(hh(x+i*3,y)-.4)*1.2*sc;(i%3?lv:lvB).push([x+.5+Math.cos(a)*r,cy+hy,y+.5+Math.sin(a)*r,2.05*sc,2.05*sc,2.05*sc,hh(i,1)*6,hh(i,x)*6,hh(i,3)*6])}}
      else{for(let i=0;i<6;i++){const a=hh(x+i,y*3)*PI*2,r=hh(i,y+x)*.45;lvB.push([x+.5+Math.cos(a)*r,gy+.35+hh(i,x)*.5,y+.5+Math.sin(a)*r,1.45,1.45,1.45,hh(i,2)*6,hh(i,4)*6,0])}}}
    else{const s=hh(x*31,y*17),hg=.6+s*.8;rk[(s*3)|0].push([x+.5,gy+hg*.4,y+.5,.62,hg*.6,.6,0,s*9,0])}}}
  const g=new THREE.Group();g.userData.str=1;
  if(tr.length)g.add(inst(STR.geo.trunk,MT.bark,tr));if(lv.length)g.add(inst(STR.geo.leaf,MT.leaf,lv));if(lvB.length)g.add(inst(STR.geo.leaf,MT.leafA,lvB));
  rk.forEach((l,k)=>{if(l.length)g.add(inst(STR.geo.rock[k],MT.rock,l))});
  if(lvF.length||fern.length||trF.length){const BM=bosqMats();if(trF.length)g.add(inst(STR.geo.trunk,BM.bark,trF));if(lvF.length)g.add(inst(STR.geo.leaf,BM.leafF,lvF));const fm=instYXZ(STR.geo.fern||(STR.geo.fern=new THREE.PlaneGeometry(1,1).translate(0,.5,0)),BM.fern,fern,{noCast:true});if(fm)g.add(fm)}
  STR.grp.add(g);STR.veg.set(key,{g,cx,cz});
}
/* hierba y flores de un trozo (solo cerca del jugador) */
function strGrass(key,cx,cz){
  strShared();const vs=STR.vs,x0=cx*vs,z0=cz*vs,x1=Math.min(WWD-1,x0+vs),z1=Math.min(WHD-1,z0+vs),W=G.wd,F=G.free,dens=Math.min(1.2,QL.grass||1);
  const l=[],fl=[],fern=[],FC=[col3('#ffd0e0'),col3('#ffffff'),col3('#ffe27a'),col3('#b8a0ff')];
  for(let y=Math.max(1,z0);y<z1;y++)for(let x=Math.max(1,x0);x<x1;x++){if(!F.has(x,y))continue;if(W.dP[y][x]<1.3||W.dL[y][x]<4.8)continue;
    const n=fbm2(x*.12+7,y*.12),r0=hh(x*13,y*7);if(r0>n*1.4*dens)continue;if(inPond(x+.5,y+.5))continue;const g2=terGrad(x+.5,y+.5);if(Math.hypot(g2[0],g2[1])>.75)continue;
    for(let j=0;j<3;j++){const ox=hh(x*3+j,y),oz=hh(x,y*5+j),s=.6+hh(j,x+y)*.7,px=x+ox,pz=y+oz;l.push([px,gH(px,pz),pz,s,s*(.8+hh(y,j)*.6),s,0,hh(j*7,x)*PI,0])}
    if(bosqIs(x+.5,y+.5))bosqGrass(x,y,fl,fern);
    else if(hh(x*17,y*23)<.12){const c=FC[(hh(x,y*3)*4)|0];for(let j=0;j<4;j++){const px=x+hh(j,x*2),pz=y+hh(y*2,j);fl.push([px,gH(px,pz)+.22+hh(j,y)*.12,pz,.05,.05,.05,0,0,0,c])}}}
  const g=new THREE.Group();g.userData.str=1;
  if(l.length){const m=inst(STR.geo.grass,MT.grassBlade,l,{noCast:true,noShadow:true});m.castShadow=false;g.add(m)}
  if(fl.length){if(!STR.fm){STR.fm=new THREE.MeshStandardMaterial({roughness:.6,emissive:0x111111})}g.add(inst(STR.geo.flower,STR.fm,fl,{noShadow:true,noCast:true}))}
  if(fern.length){const fm=instYXZ(STR.geo.fern||(STR.geo.fern=new THREE.PlaneGeometry(1,1).translate(0,.5,0)),bosqMats().fern,fern,{noCast:true});if(fm)g.add(fm)}
  STR.grp.add(g);STR.gr.set(key,{g,cx,cz});
}
function strInit(grp){
  strDisposeAll();STR.grp=grp;if(!G||!G.L||!G.L.world)return;
  TER.force=true;STR.sync=true;
  try{STR.mat=terMat();strShared();
    const cs=STR.cs;for(let cz=0;cz*cs<WHD;cz++)for(let cx=0;cx*cs<WWD;cx++)strTer(cx+','+cz,cx,cz,4);
    strPlan(true);strRun(1e9)}finally{TER.force=false;STR.sync=false}
  strWkInit();
}
/* qué debería existir alrededor del jugador */
function strPlan(force){
  const p=G.p,px=p.x/T,pz=p.y/T,pk=Math.floor(px/6)+','+Math.floor(pz/6);if(!force&&pk===STR.pk)return;STR.pk=pk;
  const q=[],cs=STR.cs,vs=STR.vs,ql=(typeof QL!=='undefined'&&QL.lvl)||'alta',f={baja:.7,media:.85,alta:1,ultra:1.25}[ql]||1,R1=STR.R1*f,R2=STR.R2*f;
  for(const [k,v] of STR.ter){const d=strRect(px,pz,v.cx*cs,v.cz*cs,cs,cs),want=d<70*f?1:d<190*f?2:4;if(v.step!==want&&v.pend!==want)q.push({t:'ter',k,cx:v.cx,cz:v.cz,s:want,d})}
  const gx0=Math.max(0,Math.floor((px-R1)/vs)),gx1=Math.floor((px+R1)/vs),gz0=Math.max(0,Math.floor((pz-R1)/vs)),gz1=Math.floor((pz+R1)/vs);
  for(let cz=gz0;cz<=gz1;cz++)for(let cx=gx0;cx<=gx1;cx++){if(cx*vs>=WWD||cz*vs>=WHD)continue;const k=cx+','+cz,d=strRect(px,pz,cx*vs,cz*vs,vs,vs);
    if(d<R1&&!STR.veg.has(k))q.push({t:'veg',k,cx,cz,d});if(d<R2&&!STR.gr.has(k))q.push({t:'gr',k,cx,cz,d})}
  for(const [k,v] of STR.veg)if(strRect(px,pz,v.cx*vs,v.cz*vs,vs,vs)>R1+24){strFree(v);STR.veg.delete(k)}
  for(const [k,v] of STR.gr)if(strRect(px,pz,v.cx*vs,v.cz*vs,vs,vs)>R2+18){strFree(v);STR.gr.delete(k)}
  q.sort((a,b)=>a.d-b.d);STR.q=q;
}
function strRun(budgetMs){
  const t0=performance.now();let n=0;
  while(STR.q.length&&(n<1||performance.now()-t0<budgetMs)){const j=STR.q.shift();n++;
    if(j.t==='ter'){const v=STR.ter.get(j.k);if(v&&v.step!==j.s&&v.pend!==j.s)strTer(j.k,j.cx,j.cz,j.s)}
    else if(j.t==='veg'){if(!STR.veg.has(j.k))strVeg(j.k,j.cx,j.cz)}
    else if(!STR.gr.has(j.k))strGrass(j.k,j.cx,j.cz);STR.stats.built++}
}
function strTick(dt){
  if(!STR.grp||STR.grp!==R3.lvGroup||!G||!G.L||!G.L.world||!G.p)return;
  if(!STR.wk||STR.wk.g!==TER.g)strWkInit();
  strPlan(false);if(STR.q.length)strRun(5);
}
/* tras un viaje rápido: precarga lo cercano para no ver huecos */
function strWarm(){if(!STR.grp)return;STR.sync=true;try{strPlan(true);const keep=STR.q;STR.q=keep.filter(j=>j.d<60||j.t==='ter'&&j.d<120);strRun(1e9);strPlan(true)}finally{STR.sync=false}}
