/* =====================================================================
   EL PROTAGONISTA: guardián del tiempo (diseño de la hoja de personaje)
   - Casco blanco perla con el rostro oscuro y un engranaje dorado luminoso.
   - Túnica negra con banda blanca cruzada, cinturón y ribetes dorados.
   - Faldones largos partidos (negro, forro blanco, filo dorado) que se mueven al andar.
   - Fragmentos de energía dorada en la espalda con un anillo, y suelas que brillan.
   Las piezas cuelgan de los huesos del esqueleto: siguen cualquier animación,
   también en el online. Paleta: oro, blanco perla, negro y un toque violeta.
   ===================================================================== */
const ETER={tex:{},mat:null},ETER_HK=.2;
function eterGlowMat(k){
  const key='g'+k;if(ETER.tex[key])return ETER.tex[key];
  const m=new THREE.MeshBasicMaterial({color:new THREE.Color(2.4*k,1.7*k,.55*k),toneMapped:false,side:THREE.DoubleSide});ETER.tex[key]=m;return m;
}
function eterGearTex(){
  if(ETER.tex.gear)return ETER.tex.gear;
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.translate(128,128);
  x.strokeStyle='#fff';x.fillStyle='#fff';x.lineCap='round';
  x.lineWidth=14;x.beginPath();x.arc(0,0,92,0,PI*2);x.stroke();
  for(let i=0;i<8;i++){x.save();x.rotate(i*PI/4);x.fillRect(-11,-116,22,26);x.restore()}
  x.lineWidth=10;x.beginPath();x.arc(0,0,58,0,PI*2);x.stroke();
  for(let i=0;i<8;i++){x.save();x.rotate(i*PI/4+PI/8);x.fillRect(-4,-86,8,30);x.restore()}
  x.lineWidth=12;x.beginPath();x.arc(0,0,26,0,PI*2);x.stroke();x.beginPath();x.arc(0,0,8,0,PI*2);x.fill();
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;ETER.tex.gear=t;return t;
}
/* cabeza humana a partir de una esfera unitaria (x derecha, y arriba, z delante) */
function eterHeadGeo(front){
  const key='head'+(front?1:0);if(ETER.tex[key])return ETER.tex[key];
  /* la mitad delantera lleva mucha más malla para que se vean nariz, labios y párpados */
  const HR=APL?APL.head:[120,110,24],g=front?new THREE.SphereGeometry(1,HR[0],HR[1],0,PI):new THREE.SphereGeometry(1,HR[2],HR[1],PI,PI),CL=new Float32Array(g.attributes.position.count*3),P0=g.attributes.position,UV=g.attributes.uv,sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)},ga=(u,v)=>Math.exp(-u*u-v*v);
  for(let i=0;i<P0.count;i++){const x=P0.getX(i),y=P0.getY(i),z=P0.getZ(i),ax=Math.abs(x);
    /* proporciones de una cabeza: cráneo amplio detrás, rostro plano delante, sienes,
       mandíbula angulosa y mentón estrecho; la frente se inclina hacia atrás */
    let X=x*.74,Y=y>0?y*.84:y,Z=z>0?z*.74:z*1.04;
    if(z<0)Z*=1+.06*sm(-.45,-.25,y);                                   /* occipital */
    X*=1-.08*ga(0,(y-.32)/.18)*sm(.1,.7,z);                   /* sienes */
    const jw=sm(.0,-.95,y);X*=1-.44*sm(-.42,-.98,y)-.08*jw;                       /* mandíbula hacia el mentón */
    if(z<0)Z*=1-.62*jw;else Z*=1-.1*jw;
    Z-=.14*sm(.35,1,y)*sm(0,.3,z);                                /* frente inclinada */
    if(y<-.5)Y=-.5+(y+.5)*.85;
    const fr=sm(.0,.55,z);let d=0;
    d+=.07*Math.exp(-Math.pow(x/.5,4))*ga(0,(y-.31)/.07);     /* arco de las cejas */
    d-=.11*ga((ax-.27)/.12,(y-.13)/.09);                      /* cuencas de los ojos */
    {const t=clamp((.22-y)/.42,0,1),cut=1-sm(-.2,-.27,y),wx=.06+.04*t;
     d+=(.03+.23*t*t)*Math.exp(-Math.pow(x/wx,2))*(y<.24?1:0)*cut} /* tabique y punta de la nariz */
    d+=.05*ga((ax-.11)/.045,(y+.2)/.05);                      /* aletas */
    d+=.06*ga((ax-.4)/.12,(y+.02)/.12);                       /* pómulos */
    d-=.045*ga((ax-.34)/.12,(y+.36)/.13);                     /* mejillas hundidas */
    d+=.05*Math.exp(-Math.pow(x/.17,2))*ga(0,(y+.37)/.04);    /* labio superior */
    d-=.04*Math.exp(-Math.pow(x/.2,2))*ga(0,(y+.425)/.016);   /* boca */
    d+=.05*Math.exp(-Math.pow(x/.15,2))*ga(0,(y+.47)/.04);    /* labio inferior */
    d-=.03*Math.exp(-Math.pow(x/.2,2))*ga(0,(y+.56)/.04);     /* surco bajo el labio */
    d+=.09*ga(x/.24,(y+.7)/.1);                               /* mentón */
    d*=1.3;Z+=d*fr;P0.setXYZ(i,X,Y,Z);
    /* oclusión pintada: cuencas, boca y bajo la mandíbula algo más oscuros para que el rostro se lea */
    const ao=clamp(1+2.6*Math.min(d,0)*fr-.22*sm(-.55,-.95,y)-.12*ga((ax-.12)/.08,(y+.27)/.05)*fr,.55,1);CL[i*3]=CL[i*3+1]=CL[i*3+2]=ao;
    /* proyección frontal para pintar el visor; la nuca usa el color perla del borde */
    if(z>-.05)UV.setXY(i,(x+1)/2,(y+1)/2);else UV.setXY(i,.02,.02)}
  g.setAttribute('color',new THREE.BufferAttribute(CL,3));g.computeVertexNormals();ETER.tex[key]=g;
  /* une las normales de la costura entre la mitad delantera y la trasera (sin raya visible) */
  if(ETER.tex.head1&&ETER.tex.head0&&!ETER.seam){ETER.seam=1;const a=ETER.tex.head1,b=ETER.tex.head0,NA=a.attributes.normal,NB=b.attributes.normal,HR=APL?APL.head:[120,110,24],ca=HR[0]+1,cb=HR[2]+1;
    for(let r=0;r<=HR[1];r++)for(const [ia,ib] of [[r*ca,r*cb+cb-1],[r*ca+ca-1,r*cb]]){const nx=NA.getX(ia)+NB.getX(ib),ny=NA.getY(ia)+NB.getY(ib),nz=NA.getZ(ia)+NB.getZ(ib),l=Math.hypot(nx,ny,nz)||1;NA.setXYZ(ia,nx/l,ny/l,nz/l);NB.setXYZ(ib,nx/l,ny/l,nz/l)}
    NA.needsUpdate=NB.needsUpdate=true}
  return g;
}
/* textura del rostro: 0 = color (perla, visor negro, ribete), 1 = brillo (engranaje y ribete dorados) */
function eterFaceTex(em){
  const key='face'+em;if(ETER.tex[key])return ETER.tex[key];
  const N=APL?APL.face:1024,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');
  const px=u=>(u+1)/2*N,py=v=>(1-(v+1)/2)*N;
  x.fillStyle=em?'#000':'#c4c4ce';x.fillRect(0,0,N,N);
  if(!em){const gr=x.createLinearGradient(0,0,0,N);gr.addColorStop(0,'rgba(255,255,255,.25)');gr.addColorStop(1,'rgba(120,110,150,.18)');x.fillStyle=gr;x.fillRect(0,0,N,N)}
  /* visor: óvalo desde la frente hasta bajo la nariz, más ancho arriba */
  /* el visor es la máscara del rostro: de la frente al mentón */
  const visor=()=>{x.beginPath();x.moveTo(px(0),py(.56));x.bezierCurveTo(px(.4),py(.56),px(.55),py(.3),px(.54),py(.02));
    x.bezierCurveTo(px(.53),py(-.4),px(.3),py(-.8),px(0),py(-.84));x.bezierCurveTo(px(-.3),py(-.8),px(-.53),py(-.4),px(-.54),py(.02));
    x.bezierCurveTo(px(-.55),py(.3),px(-.4),py(.56),px(0),py(.56));x.closePath()};
  if(!em){x.fillStyle='#16141d';visor();x.fill();
    const rg=x.createRadialGradient(px(-.15),py(.3),10,px(0),py(.1),N*.3);rg.addColorStop(0,'rgba(120,100,170,.35)');rg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=rg;visor();x.fill()}
  x.lineWidth=N*.018;x.strokeStyle=em?'#8a5a10':'#ffc84a';visor();x.stroke();
  /* engranaje en el centro del visor */
  x.save();x.translate(px(0),py(.14));const s=.3*N/2/116;x.scale(s,s);
  const gc=em?'#ffb636':'#ffd47a';x.strokeStyle=gc;x.fillStyle=gc;
  if(em){x.shadowColor='#ff9a1a';x.shadowBlur=30}
  x.lineWidth=14;x.beginPath();x.arc(0,0,92,0,PI*2);x.stroke();
  for(let i=0;i<8;i++){x.save();x.rotate(i*PI/4);x.fillRect(-11,-116,22,26);x.restore()}
  x.lineWidth=10;x.beginPath();x.arc(0,0,58,0,PI*2);x.stroke();
  for(let i=0;i<8;i++){x.save();x.rotate(i*PI/4+PI/8);x.fillRect(-4,-86,8,30);x.restore()}
  x.lineWidth=12;x.beginPath();x.arc(0,0,26,0,PI*2);x.stroke();x.beginPath();x.arc(0,0,8,0,PI*2);x.fill();x.restore();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;ETER.tex[key]=t;return t;
}
function eterTailTex(inner){
  const key='tail'+(inner?1:0);if(ETER.tex[key])return ETER.tex[key];
  const c=document.createElement('canvas');c.width=128;c.height=512;const x=c.getContext('2d');
  x.fillStyle='#0e0d13';x.fillRect(0,0,128,512);
  for(let i=0;i<512;i+=4){x.fillStyle='rgba(255,255,255,'+(.015+Math.random()*.02)+')';x.fillRect(0,i,128,1)}
  if(inner){x.fillStyle='#dcdce6';x.beginPath();x.moveTo(70,0);x.lineTo(128,0);x.lineTo(128,512);x.lineTo(40,512);x.closePath();x.fill()}
  x.fillStyle='#e8b84a';x.fillRect(0,0,6,512);x.fillRect(122,0,6,512);
  x.strokeStyle='#ffd06a';x.lineWidth=3;
  for(let k=0;k<3;k++){x.beginPath();let px=20+Math.random()*80,py=40+k*150;x.moveTo(px,py);for(let s=0;s<5;s++){px+=rnd(-14,14);py+=18+Math.random()*12;x.lineTo(px,py)}x.stroke()}
  /* borde inferior en picos */
  x.globalCompositeOperation='destination-out';x.beginPath();x.moveTo(0,512);[[0,470],[26,500],[46,440],[70,505],[92,455],[128,498],[128,512]].forEach(q=>x.lineTo(q[0],q[1]));x.closePath();x.fill();
  x.globalCompositeOperation='source-over';
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;ETER.tex[key]=t;return t;
}
function eterBladeGeo(len){
  const key='blade'+len;if(ETER.tex[key])return ETER.tex[key];
  const s=new THREE.Shape(),w=len*.11;
  s.moveTo(0,0);s.lineTo(w*.9,len*.28);s.lineTo(w*.35,len*.3);s.lineTo(w*1.1,len*.66);s.lineTo(w*.25,len*.62);s.lineTo(w*.55,len);s.lineTo(-w*.35,len*.55);s.lineTo(w*.15,len*.52);s.lineTo(-w*.55,len*.22);s.lineTo(-w*.1,len*.2);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:len*.02,bevelEnabled:true,bevelThickness:len*.008,bevelSize:len*.008,bevelSegments:1});g.translate(0,0,-len*.01);ETER.tex[key]=g;return g;
}
/* esquirla: hoja dentada que se afila hacia la punta (como un relámpago tallado en oro) */
function eterShardGeo(len,v){
  const key='shard'+len.toFixed(3)+'_'+v;if(ETER.tex[key])return ETER.tex[key];
  const w=len*.06,K=[[0,0,1],[.22,.035,.82],[.3,-.01,.62],[.48,.045,.6],[.56,-.02,.42],[.74,.03,.34],[.82,-.01,.2],[1,.012,0]],sh=new THREE.Shape(),sg=v%2?-1:1;
  const pt=(k,side)=>[sg*k[1]*len+side*w*k[2]*(side>0?1:.8),k[0]*len];
  sh.moveTo(...pt(K[0],1));for(let i=1;i<K.length;i++)sh.lineTo(...pt(K[i],1));for(let i=K.length-2;i>=0;i--)sh.lineTo(...pt(K[i],-1));
  const g=new THREE.ExtrudeGeometry(sh,{depth:len*.014,bevelEnabled:true,bevelThickness:len*.01,bevelSize:len*.006,bevelSegments:2,steps:1});g.translate(0,0,-len*.007);g.computeVertexNormals();ETER.tex[key]=g;return g;
}
function eterAuraTex(){
  if(ETER.tex.aura)return ETER.tex.aura;const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');
  const g=x.createRadialGradient(32,150,2,32,150,120);g.addColorStop(0,'rgba(255,240,200,.9)');g.addColorStop(.25,'rgba(255,190,80,.45)');g.addColorStop(1,'rgba(255,150,40,0)');
  x.save();x.scale(.5,1);x.translate(32,0);x.fillStyle=g;x.fillRect(-32,0,128,256);x.restore();
  const t=new THREE.CanvasTexture(c);ETER.tex.aura=t;return t;
}
function eterRuneTex(){
  if(ETER.tex.rune)return ETER.tex.rune;const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.translate(N/2,N/2);
  x.strokeStyle='#fff';x.fillStyle='#fff';x.lineWidth=2;
  for(let i=0;i<24;i++){x.save();x.rotate(i/24*PI*2);x.globalAlpha=.55+.45*((i*7)%3)/2;const k=i%4;
    if(k===0)x.fillRect(-2,-N*.49,4,N*.06);else if(k===1){x.beginPath();x.arc(0,-N*.46,3,0,PI*2);x.fill()}else if(k===2){x.beginPath();x.moveTo(-5,-N*.43);x.lineTo(0,-N*.49);x.lineTo(5,-N*.43);x.stroke()}else x.fillRect(-1,-N*.48,2,N*.05);x.restore()}
  const t=new THREE.CanvasTexture(c);ETER.tex.rune=t;return t;
}
function eterStarTex(){
  if(ETER.tex.star)return ETER.tex.star;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.15,'rgba(255,230,160,.8)');g.addColorStop(1,'rgba(255,180,60,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  x.globalCompositeOperation='lighter';x.fillStyle='rgba(255,240,200,.9)';x.fillRect(31,4,2,56);x.fillRect(4,31,56,2);
  const t=new THREE.CanvasTexture(c);ETER.tex.star=t;return t;
}
function eterRemove(h){bodyRemove(h);if(!h.eter)return;if(h.eter.hsc&&h.B.Head)h.B.Head.scale.copy(h.eter.hsc);for(const o of h.eter.parts)if(o.parent)o.parent.remove(o);h.eter=null}
/* construye las piezas con el esqueleto en su pose de reposo */
function eterBuild(h){
  eterRemove(h);const B=h.B;if(!B.Head||!B.Spine2||!B.Hips||!B.LeftUpLeg)return;
  const save=[],bones=[];h.model.traverse(o=>{if(o.isBone){bones.push(o);save.push([o.quaternion.clone(),o.position.clone()])}});
  const rs=[h.root.position.clone(),h.root.quaternion.clone(),h.root.scale.clone(),h.piv.position.clone(),h.piv.quaternion.clone()];
  h.root.position.set(0,0,0);h.root.quaternion.identity();h.root.scale.setScalar(1);h.piv.position.y=.62;h.piv.quaternion.identity();
  if(h.rest)h.rest.forEach(([b,q,p])=>{b.quaternion.copy(q);b.position.copy(p)});
  h.root.updateMatrixWorld(true);
  const P=b=>b.getWorldPosition(new V3());
  /* cuerpo atlético propio (esconde la malla del soldado) */
  const body=bodyBuild(h);
  /* con la raíz sin girar, el personaje mira hacia -Z (rotación de la raíz = -π/2 - rumbo) */
  const F=new V3(0,0,-1);
  const U=new V3(0,1,0),R=new V3().crossVectors(U,F).normalize(),Q0=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(R,U,F));
  const parts=[],pv=[];
  const put=(bone,obj,pos,rx,ry,rz)=>{obj.position.copy(pos);obj.quaternion.copy(Q0).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)));obj.updateMatrixWorld(true);bone.attach(obj);obj.traverse(c=>{if(c.isMesh){c.castShadow=true;c.frustumCulled=false}});parts.push(obj);return obj};
  const hd=P(B.Head),top=B.HeadTop_End?P(B.HeadTop_End):hd.clone().addScaledVector(U,.17),hh=top.y-hd.y,rH=clamp(hh*.6,.07,.14)*(body?.84:1),Rt=R.clone().negate();
  const sw=B.LeftArm&&B.RightArm?P(B.LeftArm).distanceTo(P(B.RightArm)):.3,dep=sw*.34;
  const pearl=new THREE.MeshPhysicalMaterial({color:lc('#e9e9f0'),roughness:.22,metalness:.08,clearcoat:1,clearcoatRoughness:.08,sheen:.4,sheenColor:new THREE.Color(.7,.7,.9)});
  const black=new THREE.MeshPhysicalMaterial({color:lc('#121118'),roughness:.55,sheen:1,sheenRoughness:.4,sheenColor:new THREE.Color(.25,.2,.35)});
  const gold=new THREE.MeshStandardMaterial({color:lc('#ffc84a'),metalness:1,roughness:.25,emissive:lc('#ff9a1a'),emissiveIntensity:.25});
  /* casco con forma de cabeza humana: cráneo, mandíbula, mentón, nariz, pómulos y labios
     esculpidos; visor oscuro con el engranaje dorado y ribete de oro (hoja de personaje) */
  const helm=new THREE.Group(),hc=hd.clone().lerp(top,.72).addScaledVector(F,rH*.04);
  const hm=new THREE.MeshPhysicalMaterial({map:eterFaceTex(0),emissiveMap:eterFaceTex(1),emissive:new THREE.Color(1,1,1),emissiveIntensity:1.1,vertexColors:true,
    roughness:.38,metalness:.05,clearcoat:.55,clearcoatRoughness:.2,sheen:.1,sheenColor:new THREE.Color(.7,.68,.9)});
  for(const fr of [1,0]){const head=new THREE.Mesh(eterHeadGeo(fr),hm);head.scale.set(rH*(body?.9:.98),rH*1.28,rH*1.08);helm.add(head)}
  put(B.Head,helm,hc);
  /* capucha y cuello */
  const nk=B.Neck?P(B.Neck):hd.clone().addScaledVector(U,-.05);
  const hood=new THREE.Mesh(new THREE.CylinderGeometry(rH*1.05,rH*1.55,rH*1.1,24,1,true,-PI*.78,PI*1.56),black);hood.material.side=THREE.DoubleSide;
  put(B.Spine2,hood,nk.clone().addScaledVector(U,rH*(body?.05:.15)).addScaledVector(F,-rH*(body?.35:.25)),0,PI,0);
  /* banda blanca cruzada y cinturón dorado */
  const s1=B.Spine1?P(B.Spine1):P(B.Spine2),s0=B.Spine?P(B.Spine):P(B.Hips);
  /* túnica y banda: con el cuerpo nuevo van pintadas sobre la malla; si no, piezas sueltas */
  if(!body){const y0=P(B.Hips).y-sw*.05;
   for(const [t0,bn,dz,tp] of [[-1.25,B.Spine1||B.Spine2,1.12,.22],[PI-1.25,B.Spine1||B.Spine2,.9,.04]]){const hgt=P(B.Spine2).y+sw*tp-y0,g=new THREE.CylinderGeometry(1,1.08,hgt,24,4,true,t0,2.5);const m=new THREE.Mesh(g,black);m.material.side=THREE.DoubleSide;m.scale.set(sw*.5,1,dep*dz);
     put(bn,m,new V3(P(B.Hips).x,y0+hgt/2,P(B.Hips).z).addScaledVector(F,dep*.02))}
   const sash=new THREE.Mesh(new THREE.BoxGeometry(sw*.2,sw*.95,.012),pearl),sashT=new THREE.Mesh(new THREE.BoxGeometry(sw*.024,sw*.95,.016),gold);
   const sg=new THREE.Group();sg.add(sash);const t1=sashT.clone();t1.position.x=sw*.1;const t2=sashT.clone();t2.position.x=-sw*.1;sg.add(t1,t2);
   const sgb=sg.clone();const tb=B.Spine1||B.Spine2,mid=s1.clone().lerp(P(B.Spine2),.3);mid.x=P(B.Hips).x;mid.z=P(B.Hips).z;put(tb,sg,mid.clone().addScaledVector(F,dep*1.2),0,0,.62);
   put(tb,sgb,mid.clone().addScaledVector(F,-dep*1.2),0,0,-.62)}
  /* cinturón dorado ceñido a la cintura, con hebilla */
  {const by=body?.805:s0.clone().lerp(P(B.Hips),.35).y,bc=body?new V3(P(B.Hips).x,by,P(B.Hips).z+.004):s0.clone().lerp(P(B.Hips),.35);
   const belt=new THREE.Mesh(new THREE.TorusGeometry(1,body?.09:.045,8,48),gold);belt.scale.set(body?.099:sw*.53,body?.069:dep*1.18,body?.12:1);
   put(B.Spine||B.Hips,belt,bc,PI/2,0,0);
   if(body){const bu=new THREE.Mesh(new THREE.BoxGeometry(.034,.026,.008),gold);put(B.Spine||B.Hips,bu,bc.clone().addScaledVector(F,.066));
     const gem=new THREE.Mesh(new THREE.CircleGeometry(.007,16),eterGlowMat(1.1));put(B.Spine||B.Hips,gem,bc.clone().addScaledVector(F,.0705))}}
  /* faldones partidos */
  const hp=P(B.Hips),kn=B.LeftLeg?P(B.LeftLeg):hp.clone().addScaledVector(U,-.3),ft=P(B.LeftFoot),len=(hp.y-ft.y)*.92;
  const tailGeo=(w)=>{const g=new THREE.PlaneGeometry(w,len,1,6);g.translate(0,-len/2,0);return g};
  const tm=(inner)=>new THREE.MeshPhysicalMaterial({map:eterTailTex(inner),side:THREE.DoubleSide,alphaTest:.5,roughness:.6,sheen:1,sheenRoughness:.45,sheenColor:new THREE.Color(.3,.25,.4)});
  const mkTail=(bone,pos,w,ry,inner,kind)=>{const pvt=new THREE.Group(),m=new THREE.Mesh(tailGeo(w),tm(inner));pvt.add(m);put(bone,pvt,pos,0,ry,0);pv.push({o:pvt,q:pvt.quaternion.clone(),kind,ph:Math.random()*6});return pvt};
  const top0=hp.clone().addScaledVector(U,body?.035:sw*.05);
  const TD=body?{b:.088,bw:.2,s:.108,sw:.1,f:.072,fx:.05,fw:.078}:{b:dep*.95,bw:sw*.95,s:sw*.36,sw:sw*.42,f:dep*.92,fx:sw*.2,fw:sw*.34};
  mkTail(B.Hips,top0.clone().addScaledVector(F,-TD.b),TD.bw,0,false,'b');
  for(const sd of [1,-1]){const up=sd>0?B.RightUpLeg:B.LeftUpLeg;if(!up)continue;
    mkTail(up,top0.clone().addScaledVector(Rt,sd*TD.s).addScaledVector(F,-.01),TD.sw,-sd*PI/2,true,'s');
    mkTail(up,top0.clone().addScaledVector(Rt,sd*TD.fx).addScaledVector(F,TD.f),TD.fw,0,true,'f')}
  /* fragmentos de energía en la espalda y anillo */
  /* esquirlas de energía: hojas de oro con filo dentado que brillan desde dentro, aura suave,
     anillo de runas que gira, chispas que suben y pequeños arcos eléctricos entre ellas */
  const bk=new THREE.Group(),gm=eterGlowMat(1),shards=[];
  const bm=new THREE.MeshStandardMaterial({color:lc('#b9852a'),metalness:1,roughness:.28,emissive:lc('#ff9a1a'),emissiveIntensity:.3});
  const cm=new THREE.MeshBasicMaterial({color:new THREE.Color(1.9,1.35,.55),toneMapped:false});
  const am=new THREE.MeshBasicMaterial({map:eterAuraTex(),color:new THREE.Color(1.15,.8,.32),transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,side:THREE.DoubleSide});
  const SL=sw*2.3;
  [[.62,-.1,0],[.5,.32,.05],[.4,.68,.1],[.33,-.52,.04],[.24,1.02,.13]].forEach(([l,a,z],i)=>{const L=l*SL,g=new THREE.Group();g.rotation.z=-a;g.position.z=-z*sw;
    g.add(new THREE.Mesh(eterShardGeo(L,i),bm));const core=new THREE.Mesh(eterShardGeo(L,i),cm);core.scale.set(.32,.96,1.9);core.position.y=L*.015;g.add(core);const au=new THREE.Mesh(new THREE.PlaneGeometry(L*.5,L*1.15),am);au.position.set(0,L*.5,-.004);g.add(au);bk.add(g);shards.push({g,L,a,ph:i*1.7})});
  const ring=new THREE.Mesh(new THREE.RingGeometry(sw*.15,sw*.185,64),new THREE.MeshBasicMaterial({map:eterRuneTex(),color:new THREE.Color(1.6,1.15,.45),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,side:THREE.DoubleSide}));
  ring.position.set(-sw*.18,sw*1.45,-sw*.05);ring.rotation.y=PI/2.4;bk.add(ring);
  const ring2=new THREE.Mesh(new THREE.TorusGeometry(sw*.19,sw*.006,6,64),gm);ring2.position.copy(ring.position);ring2.rotation.copy(ring.rotation);bk.add(ring2);
  /* chispas que flotan alrededor de las esquirlas */
  const NM=18,mp=new Float32Array(NM*3),mc=new Float32Array(NM*3),mo=[];for(let i=0;i<NM;i++){mo.push({x:rnd(-1,1)*SL*.45,y:Math.random()*SL*.9,z:rnd(-.06,.04),v:.03+Math.random()*.06,p:Math.random()*6})}
  const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(mp,3));mg.setAttribute('color',new THREE.BufferAttribute(mc,3));
  const motes=new THREE.Points(mg,new THREE.PointsMaterial({map:eterStarTex(),size:sw*.085,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));motes.frustumCulled=false;bk.add(motes);
  /* arcos eléctricos */
  const NA=3,NS=7,ap=new Float32Array(NA*NS*2*3),ag=new THREE.BufferGeometry();ag.setAttribute('position',new THREE.BufferAttribute(ap,3));
  const arcs=new THREE.LineSegments(ag,new THREE.LineBasicMaterial({color:new THREE.Color(2.2,1.8,1),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));arcs.frustumCulled=false;bk.add(arcs);
  put(B.Spine2,bk,P(B.Spine2).addScaledVector(F,body?-.11:-dep*1.35).addScaledVector(R,-sw*.1).addScaledVector(U,sw*.12),-.3,0,0);
  /* suelas y tobilleras luminosas */
  for(const fb of [B.LeftFoot,B.RightFoot]){if(!fb)continue;const fp=P(fb),sole=new THREE.Mesh(new THREE.BoxGeometry(body?.07:sw*.26,.01,body?.2:sw*.62),eterGlowMat(.8));
    put(fb,sole,new V3(fp.x,body?.004:.012,fp.z).addScaledVector(F,body?.062:sw*.12));
    if(!body){const cuff=new THREE.Mesh(new THREE.TorusGeometry(sw*.15,sw*.025,6,24),gold);put(fb,cuff,fp.clone().addScaledVector(U,sw*.08),PI/2,0,0)}}
  /* restaurar la pose */
  bones.forEach((b,i)=>{b.quaternion.copy(save[i][0]);b.position.copy(save[i][1])});
  h.root.position.copy(rs[0]);h.root.quaternion.copy(rs[1]);h.root.scale.copy(rs[2]);h.piv.position.copy(rs[3]);h.piv.quaternion.copy(rs[4]);h.root.updateMatrixWorld(true);
  h.eter={parts,pv,bk,bkq:bk.quaternion.clone(),gm,hm,bm,am,cm,shards,ring,motes,mo,arcs,arT:0,SL,helm,helmS:helm.scale.clone(),hsc:null,mats:[pearl,black,gold,hm].concat(body?bdMats():[]),t:Math.random()*9,fl:0};
}
/* cada fotograma: faldones que se abren con la velocidad, energía que late */
const EQ=new THREE.Quaternion(),EE=new THREE.Euler();
function eterTick(h,p,a,dt,o){
  const E=h.eter;if(!E)return;E.t+=dt;
  /* la cabeza original del modelo se encoge dentro del casco (el casco compensa la escala) */
  {const hb=h.B.Head;if(hb){if(!E.hset||!hb.scale.equals(E.hset))E.hsc=(E.hsc||new V3()).copy(hb.scale);hb.scale.copy(E.hsc).multiplyScalar(ETER_HK);E.hset=(E.hset||new V3()).copy(hb.scale);E.helm.scale.copy(E.helmS).multiplyScalar(1/ETER_HK)}}const spd=clamp(a.spd||0,0,1.6),run=(a.sprW||0),sw=p.sw>0||p.spin>0?1:0;
  E.fl+=((spd*.35+run*.45+sw*.25)-E.fl)*Math.min(1,dt*5);
  for(const t of E.pv){const wav=Math.sin(E.t*(4+spd*6)+t.ph)*(.04+.08*spd),f=E.fl+wav;EE.set(t.kind==='b'?f:t.kind==='s'?-.45*f:-.25*f,0,0);t.o.quaternion.copy(t.q).multiply(EQ.setFromEuler(EE))}
  EE.set(Math.sin(E.t*1.3)*.05-run*.18,0,Math.sin(E.t*.9)*.04);E.bk.quaternion.copy(E.bkq).multiply(EQ.setFromEuler(EE));
  const pw=(p.ult>0||(p.fury||0)>=100?1:0),k=.85+.2*Math.sin(E.t*3.2)+.35*pw;E.gm.color.setRGB(1.9*k,1.35*k,.45*k);if(E.hm)E.hm.emissiveIntensity=1.1*k*(1+1.5*(a.talkV||0));
  if(E.shards){
    /* las esquirlas respiran: brillo que recorre cada una, leve aleteo y aura que late */
    const ck=.85+.25*Math.sin(E.t*2.1)+.5*pw;E.cm.color.setRGB(1.9*ck,1.35*ck,.55*ck);E.bm.emissiveIntensity=.25+.15*pw;E.am.opacity=.3+.1*Math.sin(E.t*3.3+1)+.2*pw;
    for(const s of E.shards){s.g.rotation.z=-s.a+Math.sin(E.t*1.6+s.ph)*.035+run*.08}
    E.ring.rotation.z+=dt*.6;
    const mp=E.motes.geometry.attributes.position,mc=E.motes.geometry.attributes.color;
    for(let i=0;i<E.mo.length;i++){const m=E.mo[i];m.y+=m.v*dt*(1+run*2);if(m.y>E.SL*.95){m.y=0;m.x=rnd(-1,1)*E.SL*.45}
      const tw=Math.max(0,Math.sin(E.t*4+m.p))*(1-m.y/(E.SL*.95))*(.7+.5*pw);mp.setXYZ(i,m.x+Math.sin(E.t+m.p)*.01,m.y,m.z);mc.setXYZ(i,tw,tw*.8,tw*.45)}
    mp.needsUpdate=mc.needsUpdate=true;
    /* arcos: aparecen a ratos entre dos esquirlas, con un trazo quebrado */
    E.arT-=dt;if(E.arT<=0){E.arT=.05+Math.random()*.08;const ap=E.arcs.geometry.attributes.position,NS=7;let o=0;
      for(let a=0;a<3;a++){const on=Math.random()<.35+.4*pw,s1=E.shards[(Math.random()*E.shards.length)|0],s2=E.shards[(Math.random()*E.shards.length)|0];
        const p1=new V3(0,s1.L*rnd(.3,.85),0).applyEuler(s1.g.rotation).add(s1.g.position),p2=new V3(0,s2.L*rnd(.3,.85),0).applyEuler(s2.g.rotation).add(s2.g.position);
        let pr=p1.clone();for(let j=1;j<=NS;j++){const q=p1.clone().lerp(p2,j/NS);if(j<NS)q.add(new V3(rnd(-1,1),rnd(-1,1),rnd(-.4,.4)).multiplyScalar(E.SL*.035));
          if(!on){q.copy(p1);pr.copy(p1)}ap.setXYZ(o++,pr.x,pr.y,pr.z);ap.setXYZ(o++,q.x,q.y,q.z);pr=q}}
      ap.needsUpdate=true}
  }
  const vis=o.alpha==null||o.alpha>.3;for(const x of E.parts)x.visible=vis;
  if(o.alpha!=null)for(const m of E.mats){m.transparent=o.alpha<.99;m.opacity=o.alpha}
  if(G&&p===G.p&&state==='play'&&spd>.9&&Math.random()<dt*5)part(p.x+rnd(-3,3),p.y+rnd(-2,2),'#ffd06a',18);
}
