/* =====================================================================
   CUERPO DEL PROTAGONISTA: atlético y fibroso (musculoso pero delgado)
   Malla propia con piel sobre el mismo esqueleto del modelo, construida en
   su pose T: hombros anchos, cintura estrecha, pectorales, dorsales,
   abdomen marcado, trapecios y glúteos; brazos con deltoides, bíceps,
   tríceps y antebrazos; piernas largas con cuádriceps, isquios y gemelos;
   manos con dedos (siguen los huesos de los dedos) y botas.
   La ropa de la hoja va sobre la misma malla y se mueve con el cuerpo:
   túnica negra con solapas doradas y banda blanca cruzada, mangas perla
   con puños dorados, pantalón negro y botas oscuras con ribete de oro.
   ===================================================================== */
const BODY={geo:null,mats:null,tex:null};
const bdSm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const bdG=x=>Math.exp(-x*x);
/* interpola una tabla [[t,v1,v2,…],…] (lineal y suavizada) */
function bdTab(T,t,j){if(t<=T[0][0])return T[0][j];for(let i=1;i<T.length;i++)if(t<=T[i][0]){const a=T[i-1],b=T[i],u=(t-a[0])/(b[0]-a[0]),e=u*u*(3-2*u);return a[j]+(b[j]-a[j])*e}return T[T.length-1][j]}
/* acumulador de la malla: un grupo de índices por material */
function bdAcc(){return{p:[],uv:[],c:[],si:[],sw:[],ix:[[],[],[],[]],seams:[]}}
function bdVert(A,P,uv,col,W){
  A.p.push(P.x,P.y,P.z);A.uv.push(uv[0],uv[1]);A.c.push(col[0],col[1],col[2]);
  W.sort((a,b)=>b[1]-a[1]);const w=W.slice(0,4);let s=0;for(const x of w)s+=x[1];
  for(let k=0;k<4;k++){A.si.push(w[k]?w[k][0]:0);A.sw.push(w[k]?w[k][1]/(s||1):0)}
  return A.p.length/3-1;
}
/* tubo con anillos: o.s = lista de parámetros, o.at(s) → {c,e1,e2,ax}, o.sh(s,th) → [u,v] (desplazamiento en e1/e2),
   o.w(s,th,P) → pesos [[hueso,peso]…], o.col(s,th) → color, o.uv(s,th) → [u,v], o.mat, o.capA/o.capB (cerrar extremos) */
function bdTube(A,o){
  const m=o.m,rings=[],P=new V3();
  for(const s of o.s){const F=o.at(s),ring=[];
    for(let j=0;j<=m;j++){const th=j/m*PI*2,d=o.sh(s,th);P.copy(F.c).addScaledVector(F.e1,d[0]).addScaledVector(F.e2,d[1]);
      ring.push(bdVert(A,P,o.uv?o.uv(s,th):[j/m,0],o.col(s,th),o.w(s,th,P)))}
    rings.push(ring)}
  const I=A.ix[o.mat||0],F0=o.at(o.s[0]),sg=new V3().crossVectors(F0.e1,F0.e2).dot(F0.ax)>0?1:-1;
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<m;j++){const a=rings[i][j],b=rings[i][j+1],c=rings[i+1][j],d=rings[i+1][j+1];if(sg>0)I.push(a,b,c,b,d,c);else I.push(a,c,b,b,c,d)}
  const cap=(ri,dir,sgn)=>{const F=o.at(o.s[ri]),ring=rings[ri];let cx=0,cy=0,cz=0;for(let j=0;j<m;j++){cx+=A.p[ring[j]*3];cy+=A.p[ring[j]*3+1];cz+=A.p[ring[j]*3+2]}
    P.set(cx/m,cy/m,cz/m).addScaledVector(F.ax,dir);const s=o.s[ri],c=bdVert(A,P,o.uv?o.uv(s,0):[0,0],o.col(s,0),o.w(s,0,P));
    for(let j=0;j<m;j++){const a=ring[j],b=ring[j+1];if(sgn*sg>0)I.push(a,b,c);else I.push(a,c,b)}};
  if(o.capA)cap(0,-o.capA,-1);if(o.capB)cap(rings.length-1,o.capB,1);
  A.seams.push(rings);
}
/* superelipse: devuelve [u,v] con semiejes a (e1), f/b (e2 positivo/negativo) */
function bdSE(th,a,f,b,p){const c=Math.cos(th),s=Math.sin(th),q=2/p;return[a*Math.sign(c)*Math.pow(Math.abs(c),q),(s>0?f:b)*Math.sign(s)*Math.pow(Math.abs(s),q)]}
/* tela de la túnica: negro con trama fina, solapas doradas y banda blanca cruzada (u = vuelta, v = altura) */
function bdTorsoTex(){
  if(BODY.tex)return BODY.tex;
  const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const X=u=>u*W,Y=v=>(1-v)*H;
  x.fillStyle='#131117';x.fillRect(0,0,W,H);
  for(let i=0;i<W;i+=2){x.fillStyle='rgba(255,255,255,'+(.012+Math.random()*.018)+')';x.fillRect(i,0,1,H)}
  for(let i=0;i<H;i+=3){x.fillStyle='rgba(0,0,0,'+(.05+Math.random()*.05)+')';x.fillRect(0,i,W,1)}
  const poly=(pts,fill,stroke,lw)=>{x.beginPath();pts.forEach((q,i)=>i?x.lineTo(X(q[0]),Y(q[1])):x.moveTo(X(q[0]),Y(q[1])));x.closePath();if(fill){x.fillStyle=fill;x.fill()}if(stroke){x.strokeStyle=stroke;x.lineWidth=lw;x.stroke()}};
  const line=(pts,col,lw)=>{x.beginPath();pts.forEach((q,i)=>i?x.lineTo(X(q[0]),Y(q[1])):x.moveTo(X(q[0]),Y(q[1])));x.strokeStyle=col;x.lineWidth=lw;x.lineCap='round';x.stroke()};
  /* solapas cruzadas de la túnica (delante) y su ribete dorado */
  poly([[.17,.985],[.25,.70],[.33,.985]],'#1b1820');
  line([[.17,.985],[.255,.66]],'#e7b64a',5);line([[.33,.985],[.245,.66]],'#e7b64a',5);
  /* banda blanca: del hombro derecho a la cadera izquierda, delante y detrás */
  const band=(a,b,w)=>{poly([[a[0]-w,a[1]],[a[0]+w,a[1]],[b[0]+w,b[1]],[b[0]-w,b[1]]],'#e4e3ec','#e7b64a',4)};
  band([.14,1.01],[.37,.30],.034);band([.87,1.01],[.64,.30],.034);
  /* ribetes: bajo de la túnica y escote */
  x.fillStyle='#e7b64a';x.fillRect(0,Y(.05),W,4);x.fillRect(0,Y(.985),W,3);
  /* costuras que marcan el torso (sutiles) */
  line([[.25,.62],[.25,.26]],'rgba(0,0,0,.35)',3);line([[.75,.98],[.75,.2]],'rgba(0,0,0,.3)',3);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=THREE.RepeatWrapping;BODY.tex=t;return t;
}
function bdMats(){
  if(BODY.mats)return BODY.mats;
  const sheen={sheen:1,sheenRoughness:.42,sheenColor:new THREE.Color(.34,.3,.44)};
  BODY.mats=[
    new THREE.MeshPhysicalMaterial({map:bdTorsoTex(),roughness:.6,...sheen}),
    new THREE.MeshPhysicalMaterial({color:lc('#131117'),roughness:.62,...sheen}),
    new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.34,metalness:.05,clearcoat:.45,clearcoatRoughness:.2,sheen:.6,sheenRoughness:.35,sheenColor:new THREE.Color(.75,.72,.9)}),
    new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.42,metalness:.15,clearcoat:.35,clearcoatRoughness:.25})];
  return BODY.mats;
}
/* construye la geometría (una sola vez: todos los protagonistas comparten esqueleto) */
function bdGeometry(h,P,bi,toLocal){
  if(BODY.geo)return BODY.geo;
  const NR=n=>Math.max(6,Math.round(n*(APL?APL.bq:1))),A=bdAcc(),X=new V3(1,0,0),Y=new V3(0,1,0),Z=new V3(0,0,1),FR=new V3(0,0,-1);
  const has=n=>bi[n]!=null,B=n=>bi[n];
  const WHITE=[.86,.86,.9],GOLD=[.95,.68,.22],BLK=[.07,.065,.085],BOOT=[.1,.095,.11],GLV=[.13,.125,.15],STEEL=[.5,.5,.56];
  /* ---------- torso ---------- */
  const zSp=y=>{const pts=[[P.Hips.y,P.Hips.z],[P.Spine.y,P.Spine.z],[P.Spine1.y,P.Spine1.z],[P.Spine2.y,P.Spine2.z],[P.Neck.y,P.Neck.z]];if(y<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(y<=pts[i][0]){const u=(y-pts[i-1][0])/(pts[i][0]-pts[i-1][0]);return pts[i-1][1]+(pts[i][1]-pts[i-1][1])*u}return pts[pts.length-1][1]};
  /* altura, semiancho, profundidad delante, detrás, exponente de la superelipse */
  const TT=[[.655,.03,.03,.03,2],[.675,.072,.056,.06,2.2],[.70,.097,.064,.076,2.3],[.745,.104,.066,.08,2.3],[.79,.097,.06,.066,2.2],[.83,.085,.058,.055,2.2],[.87,.088,.062,.056,2.3],[.91,.1,.068,.06,2.5],[.95,.116,.078,.066,2.7],[.99,.124,.084,.07,2.8],[1.03,.128,.079,.074,2.8],[1.06,.128,.066,.072,2.7],[1.085,.104,.052,.062,2.4],[1.105,.062,.043,.05,2.2],[1.125,.047,.038,.044,2]];
  const y0=.655,y1=1.125,tS=[],nT=NR(34);for(let i=0;i<=nT;i++)tS.push(y0+(y1-y0)*i/nT);
  const tCtl=[['Hips',P.Hips.y],['Spine',P.Spine.y],['Spine1',P.Spine1.y],['Spine2',P.Spine2.y],['Neck',P.Neck.y]].filter(q=>has(q[0]));
  const torsoW=(y,Pt)=>{const W=[];let i=0;
    if(y<=tCtl[0][1])W.push([B(tCtl[0][0]),1]);else if(y>=tCtl[tCtl.length-1][1])W.push([B(tCtl[tCtl.length-1][0]),1]);
    else for(i=1;i<tCtl.length;i++)if(y<=tCtl[i][1]){const u=(y-tCtl[i-1][1])/(tCtl[i][1]-tCtl[i-1][1]),e=u*u*(3-2*u);W.push([B(tCtl[i-1][0]),1-e],[B(tCtl[i][0]),e]);break}
    const ax=Math.abs(Pt.x),sd=Pt.x<0?'Left':'Right';
    /* hombros: la parte alta y exterior sigue a la clavícula */
    const ks=bdSm(.075,.125,ax)*bdSm(.98,1.05,y)*.7;if(ks>0&&has(sd+'Shoulder')){for(const w of W)w[1]*=1-ks;W.push([B(sd+'Shoulder'),ks])}
    /* entrepierna y glúteos bajos acompañan al muslo */
    const kl=bdSm(.75,.67,y)*bdSm(.015,.06,ax)*.55;if(kl>0&&has(sd+'UpLeg')){for(const w of W)w[1]*=1-kl;W.push([B(sd+'UpLeg'),kl])}
    return W};
  bdTube(A,{m:NR(40),s:tS,mat:0,capA:.012,
    at:y=>({c:new V3(0,y,zSp(y)),e1:X,e2:FR,ax:Y}),
    sh:(y,th)=>{const a=bdTab(TT,y,1),f=bdTab(TT,y,2),b=bdTab(TT,y,3),pp=bdTab(TT,y,4);const d=bdSE(th,a,f,b,pp);
      const xx=d[0],ax=Math.abs(xx),fr=Math.max(0,Math.sin(th)),bk=Math.max(0,-Math.sin(th)),sdW=Math.abs(Math.cos(th));let n=0;
      /* pectorales con borde inferior marcado y surco del esternón */
      n+=fr*.013*bdG((ax-.054)/.042)*bdG((y-.997)/(y<.997?.02:.04));n-=fr*.004*bdG(xx/.012)*bdSm(.9,.95,y)*bdSm(1.06,1.02,y);
      /* abdomen: seis bloques suaves y línea alba */
      for(const ry of [.848,.882,.916])n+=fr*.0055*bdG((ax-.025)/.015)*bdG((y-ry)/.011);n-=fr*.003*bdG(xx/.007)*bdSm(.8,.84,y)*bdSm(.96,.93,y);
      /* oblicuos en V hacia la cadera */
      n+=fr*sdW*.004*bdG((y-.8)/.025);
      /* dorsales, escápulas, surco de la columna y glúteos */
      n+=sdW*.008*bdG((y-.955)/.04)*(1-.5*fr);n+=bk*.007*bdG((ax-.052)/.03)*bdG((y-1.0)/.04);n-=bk*.005*bdG(xx/.012)*bdSm(.8,.86,y);
      n+=bk*.017*bdG((ax-.046)/.04)*bdG((y-.745)/.035);
      const l=Math.hypot(d[0],d[1])||1;return[d[0]+d[0]/l*n,d[1]+d[1]/l*n]},
    w:(y,th,Pt)=>torsoW(y,Pt),col:()=>BLK,uv:(y,th)=>{let u=th/(PI*2);return[u,(y-y0)/(y1-y0)]}});
  /* ---------- cuello ---------- */
  if(has('Neck')){const n0=P.Neck.clone().setY(1.075),n1=new V3(P.Neck.x,1.205,P.Neck.z);const nS=[];for(let i=0;i<=8;i++)nS.push(i/8);
    bdTube(A,{m:NR(20),s:nS,mat:1,at:s=>({c:n0.clone().lerp(n1,s),e1:X,e2:FR,ax:Y}),
      sh:(s,th)=>{const r=.043-.006*s,d=bdSE(th,r,.04*(1-.1*s)+.004*bdG((Math.abs(Math.cos(th))-.6)/.3),.045,2.1);return d},
      w:(s)=>{const y=n0.y+(n1.y-n0.y)*s,W=[];const k=bdSm(1.11,1.17,y);if(has('Head')&&k>0)W.push([B('Head'),k]);W.push([B('Neck'),(1-k)*(1-bdSm(1.1,1.08,y))]);if(has('Spine2'))W.push([B('Spine2'),bdSm(1.1,1.075,y)]);return W},col:()=>BLK})}
  /* ---------- brazos ---------- */
  for(const sd of ['Left','Right']){
    if(!has(sd+'Arm')||!has(sd+'ForeArm')||!has(sd+'Hand'))continue;
    const a0=P[sd+'Arm'],a1=P[sd+'ForeArm'],a2=P[sd+'Hand'],ax=a1.clone().sub(a0).normalize();
    const up=Y.clone(),fr=FR.clone();
    /* brazo: deltoides, bíceps, tríceps (θ: 0 arriba/fuera, π/2 delante, π abajo/dentro, 3π/2 detrás) */
    const RU=[[-.12,.03],[-.05,.04],[0,.046],[.2,.045],[.45,.041],[.65,.04],[.85,.035],[1,.031],[1.06,.03]];
    const uS=[],nU=NR(22);for(let i=0;i<=nU;i++)uS.push(-.12+1.18*i/nU);
    bdTube(A,{m:NR(24),s:uS,mat:2,at:s=>({c:a0.clone().lerp(a1,s),e1:up,e2:fr,ax}),
      sh:(s,th)=>{let r=bdTab(RU,s,1);const c=Math.cos(th),sn=Math.sin(th);
        r+=.007*bdG((s-.1)/.16)*(.4+.6*Math.max(0,c))*bdSm(-.2,-.05,s);r+=.008*bdG((s-.6)/.18)*bdG((th-PI/2)/.6);r+=.007*bdG((s-.42)/.2)*bdG((th-PI*1.5)/.7);r-=.004*bdG((th-PI)/.5)*bdSm(.0,.3,s);
        return[c*r*(1+.06*bdSm(.3,-.1,s)),sn*r]},
      w:s=>{const wp=(1-bdSm(-.14,.1,s))*.55,wc=bdSm(.86,1.1,s),W=[[B(sd+'Arm'),Math.max(0,1-wp-wc)],[B(sd+'ForeArm'),wc]];if(has(sd+'Shoulder'))W.push([B(sd+'Shoulder'),wp*.8]);if(has('Spine2'))W.push([B('Spine2'),wp*.2]);return W},
      col:s=>s<-.03&&s>-.09?GOLD:WHITE});
    /* antebrazo con puño acampanado y ribete dorado */
    const RF=[[-.08,.031],[0,.033],[.18,.037],[.4,.034],[.7,.027],[.82,.027],[.9,.031],[.98,.034],[1.02,.034]];
    const fS=[],nF=NR(20);for(let i=0;i<=nF;i++)fS.push(-.08+1.1*i/nF);
    bdTube(A,{m:NR(22),s:fS,mat:2,at:s=>({c:a1.clone().lerp(a2,s),e1:up,e2:fr,ax}),
      sh:(s,th)=>{let r=bdTab(RF,s,1);r+=.005*bdG((s-.2)/.15)*bdG((th-.6)/.7);return[Math.cos(th)*r,Math.sin(th)*r*.95]},
      w:s=>{const wp=1-bdSm(-.12,.12,s),wc=bdSm(.92,1.08,s);return[[B(sd+'ForeArm'),Math.max(0,1-wp-wc)],[B(sd+'Arm'),wp],[B(sd+'Hand'),wc]]},
      col:s=>s>.86&&s<.95?GOLD:WHITE});
    /* mano (guante): palma y dedos que siguen sus huesos */
    const mid=P[sd+'HandMiddle1']||a2.clone().addScaledVector(ax,.07),pl=mid.distanceTo(a2),pS=[];for(let i=0;i<=8;i++)pS.push(-.05+1.1*i/8);
    bdTube(A,{m:NR(16),s:pS,mat:3,capB:.006,at:s=>({c:a2.clone().addScaledVector(ax,pl*s),e1:up,e2:fr,ax}),
      sh:(s,th)=>bdSE(th,.012+.002*s,.029+.006*bdSm(0,.6,s),.029+.006*bdSm(0,.6,s),3),
      w:s=>{const wp=1-bdSm(-.1,.1,s);return[[B(sd+'Hand'),1-wp*.5],[B(sd+'ForeArm'),wp*.5]]},col:s=>s<.12?STEEL:GLV});
    for(const f of ['Thumb','Index','Middle','Ring','Pinky']){
      const ch=[1,2,3].map(i=>sd+'Hand'+f+i).filter(has);if(!ch.length)continue;
      const pts=ch.map(n=>P[n].clone());const n=pts.length;const tip=pts[n-1].clone().add(n>1?pts[n-1].clone().sub(pts[n-2]).multiplyScalar(.9):ax.clone().multiplyScalar(.022));pts.push(tip);
      const r0=f==='Thumb'?.0105:f==='Pinky'?.0072:f==='Ring'?.008:.0086;
      for(let k=0;k<pts.length-1;k++){const p0=pts[k],p1=pts[k+1],dir=p1.clone().sub(p0).normalize();
        let e1=new V3().crossVectors(dir,fr);if(e1.lengthSq()<1e-4)e1.crossVectors(dir,up);e1.normalize();const e2=new V3().crossVectors(e1,dir).normalize();
        const last=k===pts.length-2;
        bdTube(A,{m:8,s:[-.15,.5,1.05],mat:3,capB:last?.004:0,capA:k===0?.003:0,at:s=>({c:p0.clone().lerp(p1,s),e1,e2,ax:dir}),
          sh:(s,th)=>{const r=r0*(1-.12*(k+s)/(pts.length-1));return[Math.cos(th)*r,Math.sin(th)*r]},
          w:s=>{const own=B(ch[Math.min(k,ch.length-1)]),par=k?B(ch[k-1]):B(sd+'Hand'),wp=s<.1?.5*(1-bdSm(-.15,.1,s)):0;return[[own,1-wp],[par,wp]]},col:()=>GLV})}
    }
  }
  /* ---------- piernas ---------- */
  for(const sd of ['Left','Right']){
    if(!has(sd+'UpLeg')||!has(sd+'Leg')||!has(sd+'Foot'))continue;
    const l0=P[sd+'UpLeg'],l1=P[sd+'Leg'],l2=P[sd+'Foot'],out=new V3(sd==='Left'?-1:1,0,0),ax=l1.clone().sub(l0).normalize();
    const RT=[[-.22,.066],[0,.074],[.15,.07],[.4,.06],[.7,.05],[.9,.043],[1,.04],[1.06,.04]];
    const tS2=[],nL=NR(22);for(let i=0;i<=nL;i++)tS2.push(-.22+1.28*i/nL);
    /* muslo (θ: 0 fuera, π/2 delante, π dentro, 3π/2 detrás) */
    bdTube(A,{m:NR(26),s:tS2,mat:1,at:s=>({c:l0.clone().lerp(l1,s),e1:out,e2:FR,ax}),
      sh:(s,th)=>{let r=bdTab(RT,s,1);r+=.011*bdG((s-.38)/.25)*bdG((th-PI/2)/.8);r+=.008*bdG((s-.78)/.1)*bdG((th-2.25)/.45);r+=.006*bdG((s-.42)/.25)*bdG((th-PI*1.5)/.7);r+=.004*bdG((s-.35)/.3)*bdG(th/.6);
        return[Math.cos(th)*r,Math.sin(th)*r*1.02]},
      w:s=>{const wp=1-bdSm(-.25,.12,s),wc=bdSm(.86,1.1,s);return[[B(sd+'UpLeg'),Math.max(0,1-wp-wc)],[B('Hips'),wp],[B(sd+'Leg'),wc]]},col:()=>BLK});
    /* pierna con gemelo; de media pierna para abajo, bota */
    const RS=[[-.06,.04],[0,.04],[.15,.041],[.3,.043],[.55,.035],[.62,.034],[.66,.036],[.8,.031],[1,.03],[1.04,.03]];
    const sS=[],nS2=NR(22);for(let i=0;i<=nS2;i++)sS.push(-.06+1.1*i/nS2);
    bdTube(A,{m:NR(24),s:sS,mat:3,at:s=>({c:l1.clone().lerp(l2,s),e1:out,e2:FR,ax:l2.clone().sub(l1).normalize()}),
      sh:(s,th)=>{let r=bdTab(RS,s,1);r+=.012*bdG((s-.27)/.15)*bdG((th-PI*1.55)/.9)*bdSm(.6,.5,s);r+=.003*bdG((s-.3)/.2)*bdG((th-PI/2)/.4);return[Math.cos(th)*r,Math.sin(th)*r]},
      w:s=>{const wp=1-bdSm(-.12,.12,s),wc=bdSm(.9,1.1,s);return[[B(sd+'Leg'),Math.max(0,1-wp-wc)],[B(sd+'UpLeg'),wp],[B(sd+'Foot'),wc]]},
      col:s=>s<.6?BLK:s<.66?GOLD:BOOT});
    /* bota: del talón a la punta, suela plana */
    const tb=P[sd+'ToeBase']||l2.clone().add(new V3(0,-.085,-.11)),zb=l2.z+.05,zt=tb.z-.06,bS=[],nB=NR(14);for(let i=0;i<=nB;i++)bS.push(i/nB);
    const BT=[[0,.045,.044,.027],[.18,.06,.06,.033],[.45,.045,.045,.036],[.72,.027,.026,.037],[.9,.021,.02,.034],[1,.018,.016,.026]];
    bdTube(A,{m:NR(20),s:bS,mat:3,capA:.008,capB:.01,at:s=>{const z=zb+(zt-zb)*s;return{c:new V3(l2.x+(tb.x-l2.x)*bdSm(.3,.8,s),bdTab(BT,s,1),z),e1:out,e2:Y,ax:FR}},
      sh:(s,th)=>bdSE(th,bdTab(BT,s,3),bdTab(BT,s,2),bdTab(BT,s,2),s<.2?2.2:2.8),
      w:s=>{const wt=has(sd+'ToeBase')?bdSm(.62,.82,s):0,wl=bdSm(.3,.12,s)*.3;return[[B(sd+'Foot'),1-wt-wl],[B(sd+'ToeBase')||B(sd+'Foot'),wt],[B(sd+'Leg'),wl]]},
      col:(s,th)=>Math.sin(th)<-.75?STEEL:(s>.15&&s<.2)?GOLD:BOOT});
  }
  /* geometría en el espacio local de la malla */
  const g=new THREE.BufferGeometry(),pos=new Float32Array(A.p.length),V=new V3();
  for(let i=0;i<A.p.length;i+=3){V.set(A.p[i],A.p[i+1],A.p[i+2]).applyMatrix4(toLocal);pos[i]=V.x;pos[i+1]=V.y;pos[i+2]=V.z}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(A.uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(A.c,3));
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(A.si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(A.sw,4));
  const all=[];let st=0;A.ix.forEach((I,k)=>{if(!I.length)return;g.addGroup(st,I.length,k);for(const v of I)all.push(v);st+=I.length});
  g.setIndex(all);g.computeVertexNormals();
  /* costuras de cada tubo: la primera y la última columna comparten normal */
  const N=g.attributes.normal;for(const rings of A.seams)for(const r of rings){const a=r[0],b=r[r.length-1];const nx=N.getX(a)+N.getX(b),ny=N.getY(a)+N.getY(b),nz=N.getZ(a)+N.getZ(b),l=Math.hypot(nx,ny,nz)||1;N.setXYZ(a,nx/l,ny/l,nz/l);N.setXYZ(b,nx/l,ny/l,nz/l)}
  BODY.geo=g;return g;
}
/* pone el cuerpo nuevo (con la pose de reposo ya aplicada y la raíz sin girar) y esconde la malla original */
function bodyBuild(h){
  bodyRemove(h);let sk=null;h.model.traverse(o=>{if(o.isSkinnedMesh&&!sk)sk=o});if(!sk)return null;
  const bones=sk.skeleton.bones,bi={},P={};for(const n in h.B){const k=bones.indexOf(h.B[n]);if(k>=0){bi[n]=k;P[n]=h.B[n].getWorldPosition(new V3())}}
  if(bi.Hips==null||!P.Spine||!P.Spine1||!P.Spine2||!P.Neck)return null;
  const mesh=new THREE.SkinnedMesh(new THREE.BufferGeometry(),bdMats());h.model.add(mesh);h.model.updateMatrixWorld(true);
  const toLocal=mesh.matrixWorld.clone().invert();mesh.geometry=bdGeometry(h,P,bi,toLocal);
  const skel=new THREE.Skeleton(bones.slice());mesh.bind(skel);
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
  const hid=[];h.model.traverse(o=>{if(o.isMesh&&o!==mesh&&o.visible){o.visible=false;hid.push(o)}});
  h.body={mesh,hid};return mesh;
}
function bodyRemove(h){if(!h.body)return;const b=h.body;if(b.mesh.parent)b.mesh.parent.remove(b.mesh);for(const o of b.hid)o.visible=true;h.body=null}
