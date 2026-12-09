/* =====================================================================
   MAPA 3D DEL VALLE (TAB)
   Maqueta en relieve del mundo: montañas en los bordes y en los Altos del
   Esfuerzo, colinas en los bosques, lagos hundidos, cinco biomas con su
   color, árboles, aldea, templos y molinos. Encima, alfileres con todo lo
   que se puede buscar: capítulos, misiones (!, ?, ✉), objetos de misión,
   cofres, santuarios y recuerdos (con la brújula).
   Cámara orbital: WASD/flechas mover · Q/E girar · Z/X acercar · arrastrar
   para girar · pellizcar o rueda para acercar · tocar un alfiler para
   elegirlo · C/V siguiente/anterior · ENTER marca destino.
   ===================================================================== */
const MAP3={scene:null,cam:null,key:null,pins:[],sel:-1,tx:0,tz:0,yaw:.6,pitch:.95,dist:70,tYaw:.6,tPitch:.95,tDist:70,open:false,ptr:new Map(),drag:null,flyT:0};
const BIOC=['#86c25e','#3f8a46','#8c96a6','#d2b65c','#a85a3c'];
function map3dOk(){return GLOK&&R3.ready&&!!RN&&!(SV.opt&&SV.opt.map2d)}
function mapH(x,z){
  let h=mapH0(x,z);const Lo=typeof avLayout==='function'&&G.L&&G.L.world?avLayout():null;
  if(Lo)for(const s of Lo.shr){const dx=x-s.x,dz=z-s.y;if(dx>9||dx<-9||dz>9||dz<-9)continue;const d=Math.hypot(dx,dz);if(d<9){const b=s.hb!=null?s.hb:(s.hb=mapH0(s.x,s.y));h=b+(h-b)*(d<4.5?0:(d-4.5)/4.5)}}
  for(const p of G.ponds||[]){const dx=x-p.x,dz=z-p.z,R=p.r+1.5;if(dx>R||dx<-R||dz>R||dz<-R)continue;const d=Math.hypot(dx,dz);if(d<R){const k=clamp((d-p.r)/1.5,0,1),deep=-1.1-Math.min(1.6,p.r*.12)*clamp(1-d/p.r,0,1);h=Math.min(h,deep*(1-k)+h*k)}}
  return h;
}
function mapH0(x,z){
  const W=G.wd;if(!W)return 0;const xi=clamp(Math.floor(x),0,WWD-1),zi=clamp(Math.floor(z),0,WHD-1);
  const edge=Math.min(x,WWD-x,z,WHD-z),RW=Math.max(24,Math.min(WWD,WHD)*.05),rim=Math.pow(clamp(1-edge/RW,0,1),1.8)*(16+fbm2(x*.05,z*.05)*14);
  const ri=regionAt(x,z),alt=ri===2?Math.pow(fbm2(x*.05+3,z*.05+9),1.3)*15:ri===4?Math.pow(fbm2(x*.045+7,z*.045+1),1.6)*10:ri===1?fbm2(x*.07+5,z*.07+2)*3:0,hills=(fbm2(x*.04+11,z*.04+4)-.35)*6,forest=W.kind[zi][xi]===1?.7:W.kind[zi][xi]===2?.9:0;
  const sm=v=>v*v*(3-2*v),flat=sm(Math.min(clamp((W.dP[zi][xi]-1.2)/4.5,0,1),clamp((W.dL[zi][xi]-4)/5.5,0,1),clamp((W.dV[zi][xi]-8)/7,0,1)));
  const big=W.dB?bigMount(x,z,W.dB[zi][xi]):0;
  return (Math.max(0,hills)+alt+forest)*flat+big+rim;
}
function map3dBuild(){
  const S=new THREE.Scene();S.background=new THREE.Color('#9ec8e6');S.fog=new THREE.Fog(new THREE.Color('#b8d6ea'),Math.max(WWD,WHD)*.45,Math.max(WWD,WHD)*1.6);
  S.add(new THREE.HemisphereLight(0xdfefff,0x4a5a3a,1.25));const sun=new THREE.DirectionalLight(0xfff2dc,2.1);sun.position.set(60,120,30);S.add(sun);
  const W=G.wd,MS=Math.max(1,Math.round(WWD/320)),nx=Math.round(WWD/MS),nz=Math.round(WHD/MS),g=new THREE.PlaneGeometry(WWD,WHD,nx,nz);g.rotateX(-PI/2);g.translate(WWD/2,0,WHD/2);
  const P=g.attributes.position,col=new Float32Array(P.count*3),c=new THREE.Color(),tmp=new THREE.Color();
  for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),h=gH(x,z);P.setY(i,h);
    const xi=clamp(Math.floor(x),0,WWD-1),zi=clamp(Math.floor(z),0,WHD-1),ri=regionAt(x,z),k=W.kind[zi][xi];
    c.set(BIOC[ri]);if(k===1)c.multiplyScalar(.62);if(k===2)c.lerp(tmp.set('#8a8a86'),.6);
    if(W.dP[zi][xi]<1.3)c.set('#d8c79a');if(W.dV[zi][xi]<9)c.lerp(tmp.set('#d9cfb4'),.35);
    if(h>4)c.lerp(tmp.set('#7d7a74'),clamp((h-4)/5,0,1));if(h>21)c.lerp(tmp.set('#ffffff'),clamp((h-21)/5,0,1));if(h<-.2)c.set('#c9b98a');
    const n=(fbm2(x*.6,z*.6)-.5)*.12;col[i*3]=clamp(c.r+n,0,1);col[i*3+1]=clamp(c.g+n,0,1);col[i*3+2]=clamp(c.b+n,0,1)}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
  S.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,flatShading:true})));
  /* agua */
  const wm=new THREE.MeshStandardMaterial({color:0x3a8ad0,roughness:.15,metalness:.1,transparent:true,opacity:.85,emissive:0x0a2a50});
  for(const p of G.ponds||[]){const m=new THREE.Mesh(new THREE.CircleGeometry(p.r+.9,32),wm);m.rotation.x=-PI/2;m.position.set(p.x,-.35,p.z);S.add(m)}
  /* árboles, rocas y lugares */
  const tr=[],rk=[],M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),SC=new THREE.Vector3();
  for(let z=1;z<WHD-1;z+=MS)for(let x=1;x<WWD-1;x+=MS){const k=W.kind[z][x];if(k===1&&hh(x,z)<.55)tr.push([x+.5,z+.5]);else if(k===2&&hh(x*3,z)<.4)rk.push([x+.5,z+.5])}
  const im=(geo,mat,L,sy,f)=>{const m=new THREE.InstancedMesh(geo,mat,L.length);L.forEach((p,i)=>{const s=f?f(p,i):1;V.set(p[0],gH(p[0],p[1])+sy*s*(geo.type==='ConeGeometry'?MS:1)/2,p[1]);SC.set(s,s,s);Q.setFromAxisAngle(V.clone().set(0,1,0),hh(i,7)*6);M4.compose(V,Q,SC);m.setMatrixAt(i,M4)});S.add(m)};
  if(tr.length)im(new THREE.ConeGeometry(.55*MS,1.9*MS,6),new THREE.MeshStandardMaterial({color:0x2f6a34,roughness:.9,flatShading:true}),tr,1.9,(p,i)=>.8+hh(i,3)*.6);
  if(rk.length)im(new THREE.DodecahedronGeometry(.45,0),new THREE.MeshStandardMaterial({color:0x8a8780,roughness:.95,flatShading:true}),rk,.6,(p,i)=>.7+hh(i,5)*.7);
  const add=(geo,c2,x,z,y,ry)=>{const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:new THREE.Color(c2),roughness:.8,flatShading:true}));m.position.set(x,gH(x,z)+(y||0),z);if(ry)m.rotation.y=ry;S.add(m);return m};
  for(const H of G.houses||[]){add(new THREE.BoxGeometry(2.4,1.4,2.4),'#efe6d4',H.x+1.5,H.y+1.5,.7);add(new THREE.ConeGeometry(2,1.2,4),'#a8442a',H.x+1.5,H.y+1.5,2,PI/4)}
  for(const d of W.dress||[]){if(d.t==='temple'){add(new THREE.BoxGeometry(8,1,8),'#cfc6b2',d.x,d.y,.5);add(new THREE.BoxGeometry(5,4,5),'#e2dacb',d.x,d.y,2.5)}
    else if(d.t==='mill'){add(new THREE.CylinderGeometry(.8,1,3.6,10),'#efe6d4',d.x,d.y,1.8);add(new THREE.ConeGeometry(1.1,1.2,10),'#8a3a26',d.x,d.y,4.2)}
    else if(d.t==='spire')add(new THREE.ConeGeometry(.9,4.2,5),'#6a6660',d.x,d.y,2.1);
    else if(d.t==='cave')add(new THREE.DodecahedronGeometry(2.2,0),'#5c5852',d.x,d.y,.9);
    else if(d.t==='lava'){const m=add(new THREE.CylinderGeometry(1.8,1.8,.1,18),'#ff5a1a',d.x,d.y,.1);m.material.emissive=new THREE.Color('#ff4a10')}
    else if(d.t==='gtree'){add(new THREE.CylinderGeometry(.4,.6,3,8),'#5a3a24',d.x,d.y,1.5);add(new THREE.SphereGeometry(2.2,8,6),'#3f8a46',d.x,d.y,4)}}
  const cam=new THREE.PerspectiveCamera(42,16/9,.5,Math.max(800,Math.max(WWD,WHD)*2.6));
  MAP3.scene=S;MAP3.cam=cam;MAP3.key=G.wd;MAP3.pinG=new THREE.Group();S.add(MAP3.pinG);
}
/* alfileres: todo lo que se puede buscar */
function map3dPins(){
  const L=[],p=G.p,a=typeof AVS==='function'?AVS():null,Lo=typeof avLayout==='function'?avLayout():null;
  for(let i=0;i<=unl();i++){const l=LMK[i];L.push({ft:1,li:i,x:l.x,z:l.y,c:G.done[i]?'#c9a640':'#ffd84a',t:'cap',lab:(LV[i].boss?(LV[i].boss==='final'?'JEFE FINAL':'MINI-JEFE'):'CAPÍTULO '+(i+1)),d:LV[i].n+(G.done[i]?' · completado ✓':' · '+(LV[i].desc||'')),big:!G.done[i]})}
  for(const n of G.npcs||[]){const m=npcMark(n);if(!m)continue;const q=n.q,st=qS(q.id);L.push({x:n.x/T,z:n.y/T,c:m[1],t:'npc',lab:m[0]+' '+n.name,d:(m[0]==='!'?'Misión nueva: ':m[0]==='?'?'Recompensa lista: ':'')+q.n+(st&&st.st==='active'?' · '+q.d:''),big:m[0]!=='…'})}
  for(const it of G.qitems||[])if(!it.got)L.push({x:it.x,z:it.y,c:'#ffe27a',t:'item',lab:'Objeto de misión',d:it.q.n});
  for(const ch of G.chests||[])if(!ch.open)L.push({x:ch.x,z:ch.y,c:'#ffb347',t:'chest',lab:'Cofre',d:ch.q.n+' · '+ch.q.d});
  if(Lo){for(const s of Lo.shr){const st=shrState(s.id);L.push({ft:!!st.seen,x:s.x,z:s.y,c:st.seen?s.c:'#9aa4b8',t:'shr',lab:st.seen?s.n:'Santuario sin descubrir',d:st.done?'Superado ✓':st.seen?s.h:'Explora '+REG[s.i].n+' para encontrarlo.',big:!st.done})}
    if(a&&hasItem('brujula'))for(const m of Lo.mem)if(!a.mem.includes(m.id))L.push({x:m.x,z:m.y,c:'#bfe8ff',t:'mem',lab:'Recuerdo',d:'Un recuerdo escondido en '+REG[m.ri].n})}
  L.push({ft:1,x:VILLAGE.x+.5,z:VILLAGE.y+.5,c:'#f2e6c8',t:'vil',lab:'Aldea',d:'El corazón del valle'});
  return L;
}
function map3dOpen(){
  if(MAP3.key!==G.wd||!MAP3.scene)map3dBuild();
  const g=MAP3.pinG;while(g.children.length)g.remove(g.children[0]);
  MAP3.pins=map3dPins();const PS=MAP3.ps=Math.max(1,Math.max(WWD,WHD)/300),stem=new THREE.CylinderGeometry(.08*PS,.08*PS,1,6),head=new THREE.OctahedronGeometry(.7*PS,0);
  for(const q of MAP3.pins){const h=gH(q.x,q.z),len=(q.big?7:5)*Math.max(1,MAP3.ps||1),c=new THREE.Color(q.c);
    const s=new THREE.Mesh(stem,new THREE.MeshBasicMaterial({color:c}));s.scale.y=len;s.position.set(q.x,h+len/2,q.z);g.add(s);
    const hd=new THREE.Mesh(head,new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.7}));hd.position.set(q.x,h+len+.6,q.z);hd.scale.setScalar(q.big?1.25:.9);g.add(hd);q.m=hd;q.y=h+len+.6}
  const pg=new THREE.Group(),ar=new THREE.Mesh(new THREE.ConeGeometry(1.1,2.6,3),new THREE.MeshBasicMaterial({color:0x5ad8ff}));ar.rotation.x=PI/2;pg.add(ar);
  const bm=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,40,8,1,true),new THREE.MeshBasicMaterial({color:0x5ad8ff,transparent:true,opacity:.25,depthWrite:false}));bm.position.y=20;pg.add(bm);g.add(pg);MAP3.me=pg;
  if(G.wpt){const wb=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,60,10,1,true),new THREE.MeshBasicMaterial({color:0x7dffd8,transparent:true,opacity:.35,depthWrite:false}));wb.position.set(G.wpt.x/T,30,G.wpt.y/T);g.add(wb)}
  const px=G.p.x/T,pz=G.p.y/T;MAP3.maxD=Math.max(190,Math.max(WWD,WHD)*.85);MAP3.ps=Math.max(1,Math.max(WWD,WHD)/300);MAP3.tx=px;MAP3.tz=pz;MAP3.tDist=Math.min(MAP3.maxD,90*MAP3.ps);MAP3.dist=24;MAP3.tPitch=.95;MAP3.pitch=1.25;MAP3.yaw=MAP3.tYaw=-CY+PI/2;MAP3.flyT=0;
  if(MAP3.sel<0||MAP3.sel>=MAP3.pins.length){const o=worldObj();MAP3.sel=0;if(o){let bd=1e9;MAP3.pins.forEach((q,i)=>{const d=Math.hypot(q.x-o.x/T,q.z-o.y/T);if(d<bd){bd=d;MAP3.sel=i}})}}
  MAP3.open=true;sfx('select');
}
function map3dTick(dt){
  if(!MAP3.open)map3dOpen();
  if(pr('Tab','Escape','KeyN','KeyP')){MAP3.open=false;state='play';sfx('select');return}
  const sp=MAP3.dist*.9*dt,cy=Math.cos(MAP3.yaw),sy=Math.sin(MAP3.yaw);let mx=0,mz=0;
  if(dn('KeyW','ArrowUp'))mz-=1;if(dn('KeyS','ArrowDown'))mz+=1;if(dn('KeyA','ArrowLeft'))mx-=1;if(dn('KeyD','ArrowRight'))mx+=1;
  if(mx||mz){MAP3.tx+=(mx*cy+mz*sy)*sp;MAP3.tz+=(-mx*sy+mz*cy)*sp;MAP3.follow=false}
  MAP3.tx=clamp(MAP3.tx,0,WWD);MAP3.tz=clamp(MAP3.tz,0,WHD);
  if(dn('KeyQ'))MAP3.tYaw+=1.6*dt;if(dn('KeyE'))MAP3.tYaw-=1.6*dt;if(dn('KeyZ'))MAP3.tDist*=1-dt*1.2;if(dn('KeyX'))MAP3.tDist*=1+dt*1.2;
  if(dn('KeyR'))MAP3.tPitch=clamp(MAP3.tPitch+dt,.35,1.45);if(dn('KeyF'))MAP3.tPitch=clamp(MAP3.tPitch-dt,.35,1.45);
  MAP3.tDist=clamp(MAP3.tDist,14,MAP3.maxD||190);
  if(pr('KeyC','KeyV')&&MAP3.pins.length){MAP3.sel=(MAP3.sel+(pr('KeyC')?1:-1)+MAP3.pins.length)%MAP3.pins.length;map3dFocus();sfx('select')}
  if(pr('Enter','Space'))map3dMark();
  if(pr('KeyT')){map3dTravel();return}
  MAP3.flyT=Math.min(1,MAP3.flyT+dt*.9);const k=1-Math.exp(-dt*6);
  MAP3.yaw+=(MAP3.tYaw-MAP3.yaw)*k;MAP3.pitch+=(MAP3.tPitch-MAP3.pitch)*k*.7;MAP3.dist+=(MAP3.tDist-MAP3.dist)*k*(MAP3.flyT<1?.5:1);
  if(MAP3.focus){MAP3.tx+=(MAP3.focus[0]-MAP3.tx)*k;MAP3.tz+=(MAP3.focus[1]-MAP3.tz)*k;if(Math.hypot(MAP3.focus[0]-MAP3.tx,MAP3.focus[1]-MAP3.tz)<.3)MAP3.focus=null}
}
function map3dFocus(){const q=MAP3.pins[MAP3.sel];if(q){MAP3.focus=[q.x,q.z];MAP3.tDist=Math.min(MAP3.tDist,60)}}
/* viaje rápido a portales, aldea y santuarios descubiertos */
function map3dTravel(){
  const q=MAP3.pins[MAP3.sel];if(!q||!q.ft){uiToast('Solo puedes viajar a la aldea, a portales abiertos y a santuarios descubiertos',3);sfx('deny');return}
  if(G.enemies.some(e=>!e.dead&&hyp(e.x-G.p.x,e.y-G.p.y)<9*T)){uiToast('No puedes viajar con hábitos cerca',2.4);sfx('deny');return}
  MAP3.open=false;state='play';sfx('reveal');
  fadeTo(()=>{const lm=q.li!=null&&G.lmk?G.lmk[Math.min(q.li,G.lmk.length-1)]:null,f=lm?freeNear(q.x-lm.ux*4.5,q.z-lm.uz*4.5):freeNear(q.x+3,q.z+3.5),p=G.p;p.x=f[0]*T;p.y=f[1]*T;
    {const dx=f[0]-q.x,dz=f[1]-q.z,dl=Math.hypot(dx,dz)||1;CY=CYV=Math.atan2(dx/dl,dz/dl);p.face=Math.atan2(-dz,-dx);if(p.an)p.an.vf=p.face}p.vmx=p.vmy=p.kx=p.ky=0;p.gy=null;G.c3={x:p.x,y:p.y,vx:0,vy:0};G.lastCam=null;G.camBlend=0;
    G.enemies.forEach(e=>e.dead=true);if(typeof strWarm==='function')strWarm();msg('Viaje rápido · '+q.lab,2.6);ach('viajero')});
}
function map3dMark(){const q=MAP3.pins[MAP3.sel];if(!q)return;if(G.wpt&&Math.abs(G.wpt.x-q.x*T)<1&&Math.abs(G.wpt.y-q.z*T)<1){G.wpt=null;uiToast('Destino quitado',1.8)}else{G.wpt={x:q.x*T,y:q.z*T,txt:q.lab};uiToast('Destino marcado: '+q.lab+' · sigue la flecha',2.6)}sfx('get');map3dOpen()}
function drawMap3D(){
  if(!MAP3.open)map3dOpen();resizeRender();const C=MAP3.cam,ty=gH(MAP3.tx,MAP3.tz),cp=Math.cos(MAP3.pitch),sp=Math.sin(MAP3.pitch);
  C.position.set(MAP3.tx+Math.sin(MAP3.yaw)*cp*MAP3.dist,ty+sp*MAP3.dist,MAP3.tz+Math.cos(MAP3.yaw)*cp*MAP3.dist);C.lookAt(MAP3.tx,ty,MAP3.tz);
  C.aspect=16/9;C.updateProjectionMatrix();
  const p=G.p;if(MAP3.me){const h=gH(p.x/T,p.y/T);MAP3.me.position.set(p.x/T,h+2+Math.sin(tt*4)*.3,p.y/T);MAP3.me.rotation.y=-(p.an?p.an.vf:p.face)+PI/2}
  MAP3.pins.forEach((q,i)=>{if(!q.m)return;q.m.rotation.y=tt*1.5+i;const s=(q.big?1.25:.9)*(i===MAP3.sel?1.5+.15*Math.sin(tt*6):1);q.m.scale.setScalar(s)});
  const tm=RN.toneMapping;RN.setRenderTarget(null);RN.render(MAP3.scene,C);RN.toneMapping=tm;
}
function mapProj(x,y,z){const v=new THREE.Vector3(x,y,z).project(MAP3.cam);if(v.z>1)return null;return[(v.x*.5+.5)*960,(1-(v.y*.5+.5))*540]}
function drawMap3DUI(){
  if(!MAP3.cam)return;
  /* etiquetas de alfileres cercanos al centro y el elegido */
  MAP3.pins.forEach((q,i)=>{const s=mapProj(q.x,q.y+1.4,q.z);q.sp=s;if(!s)return;const sel=i===MAP3.sel;if(!sel&&!q.big&&MAP3.dist>90)return;
    if(sel||MAP3.dist<75||q.big){ctx.font='bold '+(sel?13:10)+'px '+FNT;const w=ctx.measureText(q.lab).width+14;ctx.globalAlpha=sel?1:.85;rr(s[0]-w/2,s[1]-22,w,18,6);ctx.fillStyle=sel?'rgba(10,20,40,.92)':'rgba(10,12,26,.7)';ctx.fill();ctx.strokeStyle=q.c;ctx.lineWidth=sel?2:1;ctx.stroke();txt(q.lab,s[0],s[1]-13,sel?13:10,sel?'#fff':q.c,'center',false);ctx.globalAlpha=1}});
  const me=mapProj(G.p.x/T,gH(G.p.x/T,G.p.y/T)+4.5,G.p.y/T);if(me)txt('TÚ',me[0],me[1]-10,12,'#5ad8ff','center',true);
  /* cabecera */
  chPath(16,14,400,44,12);ctx.fillStyle='rgba(6,10,24,.82)';ctx.fill();ctx.strokeStyle='rgba(90,216,255,.8)';ctx.lineWidth=1.5;ctx.stroke();
  txt('MAPA 3D · EL VALLE DE LA SENDA',30,31,15,'#ffd84a','left',true,FSER);txt('Capítulos '+(G.prog||0)+'/20 · Misiones '+qDone()+'/'+SQ.length+(typeof AVS==='function'?' · Recuerdos '+AVS().mem.length+'/15':''),30,48,11,'#cfe8ff','left',false);
  /* ficha del alfiler elegido */
  const q=MAP3.pins[MAP3.sel];
  if(q){panel(664,14,280,196);txt(q.lab,680,42,15,q.c,'left',true);const d=Math.hypot(q.x-G.p.x/T,q.z-G.p.y/T);txt('A '+Math.round(d*2)+' m de ti · '+REG[regionAt(q.x,q.z)].n,680,62,10,'#9fb4c8','left',false);
    wrap(q.d||'',250,11).slice(0,5).forEach((l,i)=>txt(l,680,84+i*15,11,'#e8eeff','left',false));
    const on=G.wpt&&Math.abs(G.wpt.x-q.x*T)<1&&Math.abs(G.wpt.y-q.z*T)<1;
    if(q.ft){uiBtn(on?'QUITAR DESTINO':'MARCAR DESTINO',680,164,122,30,map3dMark,{sz:11});uiBtn('VIAJAR  [T]',808,164,120,30,map3dTravel,{sz:11})}
    else uiBtn(on?'QUITAR DESTINO  [ENTER]':'MARCAR DESTINO  [ENTER]',680,164,248,30,map3dMark,{sz:12})}
  uiBtn('◀',664,218,40,28,()=>{MAP3.sel=(MAP3.sel-1+MAP3.pins.length)%MAP3.pins.length;map3dFocus()},{sz:12});uiBtn('▶',904,218,40,28,()=>{MAP3.sel=(MAP3.sel+1)%MAP3.pins.length;map3dFocus()},{sz:12});
  txt((MAP3.sel+1)+' / '+MAP3.pins.length+'  ·  C / V',804,233,11,'#cfe8ff','center',false);
  uiBtn('VISTA 2D',780,500,80,26,()=>{SV.opt.map2d=true;saveSV()},{sz:10});uiBtn('CERRAR',866,500,78,26,()=>{MAP3.open=false;state='play'},{sz:10});
  /* leyenda y ayuda */
  const lg=[['#ffd84a','Capítulo'],['#ffd84a','! Misión'],['#7dffb0','? Recompensa'],['#ffb347','Cofre'],['#9fd8ff','Santuario'],['#bfe8ff','Recuerdo']];
  chPath(16,456,410,70,12);ctx.fillStyle='rgba(6,10,24,.78)';ctx.fill();ctx.strokeStyle='rgba(90,216,255,.5)';ctx.lineWidth=1;ctx.stroke();
  lg.forEach((l,i)=>{const x=30+(i%3)*132,y=472+((i/3)|0)*16;ctx.fillStyle=l[0];ctx.beginPath();ctx.arc(x,y,4,0,PI*2);ctx.fill();txt(l[1],x+10,y,10,'#dfe6ff','left',false)});
  txt('WASD mover · Q/E girar · Z/X zoom · R/F inclinar · T viajar · TAB cerrar',30,512,10,'#9fb4c8','left',false);
}
/* toque y ratón sobre el mapa */
(function(){
  const st=document.getElementById('stage');if(!st)return;
  const pos=e=>{const r=st.getBoundingClientRect();return[(e.clientX-r.left)/r.width*960,(e.clientY-r.top)/r.height*540]};
  st.addEventListener('pointerdown',e=>{if(state!=='map'||!MAP3.open)return;MAP3.ptr.set(e.pointerId,pos(e));MAP3.drag={p:pos(e),moved:0,d0:null}});
  st.addEventListener('pointermove',e=>{if(state!=='map'||!MAP3.ptr.has(e.pointerId))return;const q=pos(e),o=MAP3.ptr.get(e.pointerId);MAP3.ptr.set(e.pointerId,q);
    if(MAP3.ptr.size>=2){const [a,b]=[...MAP3.ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(MAP3.drag.d0){MAP3.tDist=clamp(MAP3.tDist*MAP3.drag.d0/d,14,MAP3.maxD||190)}MAP3.drag.d0=d;MAP3.drag.moved=99;return}
    const dx=q[0]-o[0],dy=q[1]-o[1];MAP3.drag.moved+=Math.abs(dx)+Math.abs(dy);if(e.shiftKey||e.buttons===2){const cy=Math.cos(MAP3.yaw),sy=Math.sin(MAP3.yaw),k=MAP3.dist/400;MAP3.tx-=(dx*cy+dy*sy)*k;MAP3.tz-=(-dx*sy+dy*cy)*k}
    else{MAP3.tYaw-=dx*.008;MAP3.tPitch=clamp(MAP3.tPitch+dy*.006,.35,1.45)}});
  const up=e=>{if(!MAP3.ptr.has(e.pointerId))return;MAP3.ptr.delete(e.pointerId);if(state!=='map'||!MAP3.drag)return;
    if(MAP3.drag.moved<8&&MAP3.ptr.size===0){const p=MAP3.drag.p;if(p[0]>660&&p[1]<250||p[1]>495)return;let bi=-1,bd=40;MAP3.pins.forEach((q,i)=>{if(!q.sp)return;const d=Math.hypot(q.sp[0]-p[0],q.sp[1]+8-p[1]);if(d<bd){bd=d;bi=i}});if(bi>=0){MAP3.sel=bi;sfx('select')}}
    if(MAP3.ptr.size===0)MAP3.drag=null};
  st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
  st.addEventListener('wheel',e=>{if(state!=='map')return;e.preventDefault();MAP3.tDist=clamp(MAP3.tDist*(1+Math.sign(e.deltaY)*.12),14,MAP3.maxD||190)},{passive:false});
})();
