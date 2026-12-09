/* =====================================================================
   MUNDO ABIERTO · EL VALLE DE LA SENDA
   Los capítulos aparecen en el mapa uno a uno (1 → 20). Misiones secundarias,
   aldea inicial, enemigos errantes, mapa (TAB) y minimapa.
   ===================================================================== */
const WWD=Math.round(151*WSC),WHD=Math.round(113*WSC),VILLAGE={x:Math.round(16*WSC),y:Math.round(97*WSC)};
const LW={n:'El Valle de la Senda',sub:'Mundo abierto · El Valle de la Senda',world:true,th:'world',tok:'',tn:0,w:WWD,h:WHD,obs:0,grass:0,par:99999,trk:'l1',meta:99999,tv:0,diff:0,
  pal:{f1:'#4a8a3a',f2:'#448236',wall:'#7b7d8e',wl:'#a0a2b4',wd:'#55576a',rock:'#8a8678',deco:'#ffe27a'},start:{},waves:[]};
let LMK=null;
function worldLayout(){
  if(LMK)return LMK;
  /* cada capítulo aparece en una zona distinta del valle (nunca junto al anterior) */
  const P=[[36.3,86.0],[73.4,31.6],[22.0,36.7],[68.0,54.8],[91.7,13.5],[120.3,80.9],[55.6,101.2],[45.0,58.1],[36.9,12.6],[24.0,63.0],[91.0,85.3],[135.4,99.8],[135.8,54.0],[62.5,80.5],[92.6,56.8],[136.5,17.0],[109.1,42.4],[44.6,36.6],[12.6,13.9],[59.7,14.9]];
  const out=P.map((q,i)=>({x:q[0]*WSC,y:q[1]*WSC,i}));
  LMK=out;return out;
}
const unl=()=>Math.min(G.prog||0,LV.length-1);
/* ---------------- misiones secundarias ---------------- */
const SQ=[
 {id:'apuntes',u:1,g:{n:'Bibliotecaria Rosa',skin:{tun:'#7a3a5a',acc:'#f0d080',pants:'#3a2a3a'},at:'v',ox:-3,oy:-2},t:'collect',k:5,item:'book',area:0,
  n:'Los apuntes perdidos',d:'Recupera 5 páginas de apuntes que el viento dispersó cerca del primer portal.',
  say:['El viento se llevó mis apuntes de la biblioteca... ¡cinco páginas!','Deben estar cerca del primer portal, el del Patio de las Sombras. ¿Me ayudas?'],thanks:'¡Mis apuntes! Toma, te lo has ganado.',rw:{gold:250}},
 {id:'habitos',u:1,g:{n:'Guardabosques Leo',skin:{tun:'#3a6a3a',acc:'#e0d080',pants:'#2a3a2a'},at:'v',ox:5,oy:-3},t:'hunt',k:6,et:'ev',
  n:'Hábitos sueltos',d:'Vence 6 Evasiones que rondan el valle.',say:['Las Evasiones andan sueltas por el valle y distraen a todo el mundo.','Vence a seis y el bosque volverá a estar en paz.'],thanks:'¡El bosque respira otra vez! Gracias.',rw:{gold:300,heart:1}},
 {id:'carta',u:2,g:{n:'Vecina Carmen',skin:{tun:'#a85a3a',acc:'#ffe0a0',pants:'#3a2a20'},at:'v',ox:-4,oy:4},t:'deliver',to:{n:'Mateo, su hijo',skin:{tun:'#4a7aa8',acc:'#ffd84a',pants:'#2a3040'},at:1,ox:4,oy:3},
  n:'Carta para casa',d:'Lleva la carta de Carmen a su hijo Mateo, junto al Campus Antiguo.',say:['Mi hijo Mateo estudia cerca del Campus Antiguo y no contesta el teléfono.','¿Le llevas esta carta? Dile que lo extrañamos mucho.'],thanks:'¡Una carta de mi mamá! Dile que la llamo esta noche.',rw:{gold:200,cap:500}},
 {id:'cofre1',u:3,g:{n:'Minera Inés',skin:{tun:'#6a5a4a',acc:'#ffcf40',pants:'#3a3028'},at:2,ox:-5,oy:3},t:'chest',chest:{at:3,ox:7,oy:-6},
  n:'El cofre del primer sueldo',d:'Busca el cofre escondido al noreste de la Biblioteca de la Tesis.',say:['Cuentan que alguien enterró su primer sueldo cerca de la Biblioteca de la Tesis.','Busca entre los árboles, al noreste. Un cofre así no se encuentra dos veces.'],thanks:'',rw:{gold:600}},
 {id:'bugs',u:4,g:{n:'Ada, mentora',skin:{tun:'#1a3a3a',acc:'#2cf2a3',pants:'#102020'},at:2,ox:5,oy:-3},t:'hunt',k:5,et:'ta',
  n:'Bugs en el bosque',d:'Vence 5 Tareas Inútiles en el valle.',say:['Las Tareas Inútiles se escaparon del servidor y llenan el valle de ruido.','Elimina cinco y te daré algo que guardé para alguien especial.'],thanks:'Te lo ganaste: la armadura de Hacker Ético.',rw:{gold:300,skin:'hacker'}},
 {id:'semillas',u:7,g:{n:'Abuelo Tomás',skin:{tun:'#8a6a4a',acc:'#ffd84a',pants:'#3a2a1a'},at:6,ox:-5,oy:-3},t:'collect',k:6,item:'coin',area:7,
  n:'Monedas de constancia',d:'Reúne 6 monedas antiguas cerca de la Plaza de los Entregables.',say:['De joven escondí monedas por todo el valle. Una cada mes, sin fallar.','Junta seis, cerca de la plaza. Te enseñarán lo que vale la constancia.'],thanks:'¿Ves? Poco a poco se vuelve mucho. Son tuyas.',rw:{gold:400,cap:3000}},
 {id:'estres',u:9,g:{n:'Doctora Vega',skin:{tun:'#e8e8f0',acc:'#ff5a7a',pants:'#3a4050'},at:8,ox:5,oy:3},t:'hunt',k:4,et:'es',
  n:'Respira hondo',d:'Vence 4 Estrés que rondan el valle.',say:['Mucha gente llega a mi consulta agotada por el ESTRÉS.','Vence a cuatro y el valle estará más tranquilo.'],thanks:'Gracias. Y recuerda: tú también necesitas descansar.',rw:{gold:350,heart:1}},
 {id:'equipo',u:12,g:{n:'Tu equipo',skin:{tun:'#3a5a8a',acc:'#ff9a6a',pants:'#2a2a3a'},at:11,ox:-5,oy:3},t:'deliver',to:{n:'Nuevo cliente',skin:{tun:'#5a2a4a',acc:'#ffb060',pants:'#2a1a2a'},at:14,ox:5,oy:-3},
  n:'Entrega a tiempo',d:'Lleva el informe del equipo al nuevo cliente, junto a la Torre de Control.',say:['¡Terminamos el informe! Pero el cliente espera lejos, junto a la Torre de Control.','¿Se lo llevas? Confiamos en ti.'],thanks:'Puntual y completo. Así da gusto trabajar.',rw:{gold:600,cap:5000}},
 {id:'duda',u:15,g:{n:'Poeta del valle',skin:{tun:'#6a4a8a',acc:'#c8b8f0',pants:'#2a1a3a'},at:15,ox:-5,oy:-3},t:'hunt',k:4,et:'dd',
  n:'Silenciar la duda',d:'Vence 4 Dudas que susurran en el valle.',say:['Las Dudas susurran tan fuerte que ya no puedo escribir.','Si vences a cuatro, te daré la armadura Aurora.'],thanks:'Silencio... por fin. La Aurora es tuya.',rw:{gold:500,skin:'aurora'}},
 {id:'legado',u:18,g:{n:'TU YO DEL FUTURO',skin:FUTSK,at:18,ox:5,oy:3},t:'chest',chest:{at:19,ox:-7,oy:6},
  n:'El cofre del legado',d:'Encuentra el cofre escondido cerca del último portal.',say:['Dejé algo para ti cerca del último portal, antes de enfrentar al Fantasma.','Es lo que yo habría querido encontrar cuando empecé.'],thanks:'',rw:{gold:1200,skin:'leyenda'}}
];
const qS=id=>(G.qs||(G.qs={}))[id];
const qDone=()=>SQ.filter(q=>qS(q.id)&&qS(q.id).st==='done').length;
/* ---------------- generación del valle ---------------- */
/* ---------------- generación del valle (2.11: ~1,2 km² de mapa, ~0,66 km² jugables) ----------------
   Se guarda en caché por progreso: volver de un capítulo no regenera nada. */
const WG={key:null,W:null};
class FreeSet{
  constructor(w,h,grid,reach){this.w=w;this.h=h;this.grid=grid;this.reach=reach;let n=0;for(let y=1;y<h-1;y++){const g=grid[y],r=reach[y];for(let x=1;x<w-1;x++)if(r[x]&&!g[x])n++}this.length=n}
  has(x,y){return x>0&&y>0&&x<this.w-1&&y<this.h-1&&!!this.reach[y][x]&&!this.grid[y][x]}
  *[Symbol.iterator](){for(let y=1;y<this.h-1;y++){const g=this.grid[y],r=this.reach[y];for(let x=1;x<this.w-1;x++)if(r[x]&&!g[x])yield[x,y]}}
  filter(){return this}
  rand(R){R=R||Math.random;for(let t=0;t<400;t++){const x=1+((R()*(this.w-2))|0),y=1+((R()*(this.h-2))|0);if(this.has(x,y))return[x,y]}return[VILLAGE.x,VILLAGE.y+3]}
}
function worldFlood(grid,w,h,sx,sy){
  const r=[];for(let y=0;y<h;y++)r.push(new Uint8Array(w));const st=new Int32Array(w*h);let n=0;st[n++]=sy*w+sx;r[sy][sx]=1;
  while(n){const c=st[--n],x=c%w,y=(c/w)|0;
    if(x>0&&!r[y][x-1]&&!grid[y][x-1]){r[y][x-1]=1;st[n++]=c-1}if(x<w-1&&!r[y][x+1]&&!grid[y][x+1]){r[y][x+1]=1;st[n++]=c+1}
    if(y>0&&!r[y-1][x]&&!grid[y-1][x]){r[y-1][x]=1;st[n++]=c-w}if(y<h-1&&!r[y+1][x]&&!grid[y+1][x]){r[y+1][x]=1;st[n++]=c+w}}
  return r;
}
function worldGen(){
  const key=unl()+'|'+WWD+'x'+WHD;if(WG.key===key&&WG.W)return WG.W;
  const w=WWD,h=WHD,grid=[],kind=[],dP=[],dL=[],dV=[],dB=[];
  for(let y=0;y<h;y++){grid.push(new Uint8Array(w));kind.push(new Uint8Array(w));dP.push(new Float32Array(w).fill(99));dL.push(new Float32Array(w).fill(99));dV.push(new Float32Array(w).fill(99));dB.push(new Float32Array(w).fill(99))}
  for(let x=0;x<w;x++){grid[0][x]=grid[h-1][x]=1}for(let y=0;y<h;y++){grid[y][0]=grid[y][w-1]=1}
  const L=worldLayout(),pts=[[VILLAGE.x+.5,VILLAGE.y+.5]].concat(L.map(l=>[l.x,l.y]));
  const path=[];
  for(let i=0;i<pts.length-1;i++){const p1=pts[i],p2=pts[i+1],dx=p2[0]-p1[0],dz=p2[1]-p1[1],L2=Math.hypot(dx,dz),n=Math.ceil(L2*2),nx=-dz/L2,nz=dx/L2,amp=Math.min(26,L2*.07);
    for(let k=0;k<n;k++){const t=k/n,o=Math.sin(t*PI)*(Math.sin(t*PI*2+i)*amp*.6+(fbm2(i*3.1+t*L2*.012,i)-.5)*amp*1.6);path.push([p1[0]+dx*t+nx*o,p1[1]+dz*t+nz*o,i])}}
  path.push([pts[pts.length-1][0],pts[pts.length-1][1],pts.length-2]);
  const stamp=(D,cx,cy,R)=>{const y0=Math.max(0,Math.floor(cy-R)),y1=Math.min(h-1,Math.ceil(cy+R)),x0=Math.max(0,Math.floor(cx-R)),x1=Math.min(w-1,Math.ceil(cx+R));for(let y=y0;y<=y1;y++){const row=D[y],dy=y+.5-cy;for(let x=x0;x<=x1;x++){const dx=x+.5-cx,d=Math.sqrt(dx*dx+dy*dy);if(d<row[x])row[x]=d}}};
  for(const p of path)stamp(dP,p[0],p[1],6);
  /* distancia amplia a caminos, portales y aldea: abre valles entre las montañas */
  for(let i=0;i<path.length;i+=4)stamp(dB,path[i][0],path[i][1],26);
  for(const l of L){stamp(dL,l.x,l.y,10);stamp(dB,l.x,l.y,30)}
  stamp(dV,VILLAGE.x+.5,VILLAGE.y+.5,13);stamp(dB,VILLAGE.x+.5,VILLAGE.y+.5,36);
  const U=unl();
  /* bosques y rocas */
  for(let y=1;y<h-1;y++){const gr=grid[y],kr=kind[y],pr=dP[y],lr=dL[y],vr=dV[y];for(let x=1;x<w-1;x++){
    if(pr[x]<2.4||lr[x]<7.5||vr[x]<10)continue;
    const n=fbm2(x*.085+11,y*.085+5);
    if(n>.6||hh(x*3,y*7)>.975){gr[x]=2;kr[x]=(fbm2(x*.21+3,y*.21+8)>.47||n>.66)?1:2;const rg=regionAt(x,y);if(kr[x]===1&&(rg===4&&hh(x,y*3)<.85||rg===2&&hh(x*2,y)<.55))kr[x]=2}
  }}
  /* aldea */
  const houses=[[-6,-6],[2,-7],[-7,2],[-3,8]].map(([ox,oy],k)=>({x:VILLAGE.x+ox,y:VILLAGE.y+oy,k}));
  for(const H of houses)for(let a=0;a<3;a++)for(let b=0;b<3;b++){grid[H.y+b][H.x+a]=2;kind[H.y+b][H.x+a]=3}
  grid[VILLAGE.y][VILLAGE.x]=2;kind[VILLAGE.y][VILLAGE.x]=6;
  /* lagos: muchos más y más grandes, fuera de las cordilleras */
  const R=rng(31337),ponds=[],NP=Math.round(5*WSC*WSC/1.96*.42);
  for(let t=0;t<4000&&ponds.length<NP;t++){const x=12+R()*(w-24),y=12+R()*(h-24),r=4+R()*R()*10;const cx=Math.floor(x),cy=Math.floor(y);
    if(dP[cy][cx]<r+3.5||dL[cy][cx]<r+5||dV[cy][cx]<r+6)continue;if(bigMount(x,y,dB[cy][cx])>2)continue;if(ponds.some(p=>Math.hypot(p.x-x,p.z-y)<p.r+r+26))continue;ponds.push({x,z:y,r})}
  for(const p of ponds)for(let y=Math.floor(p.z-p.r-1);y<=p.z+p.r+1;y++)for(let x=Math.floor(p.x-p.r-1);x<=p.x+p.r+1;x++)if(grid[y]&&grid[y][x]===2&&Math.hypot(x+.5-p.x,y+.5-p.z)<p.r+1.2){grid[y][x]=0;kind[y][x]=0}
  /* hitos (solo los desbloqueados) */
  const lmk=[];
  for(let i=0;i<=U;i++){const l=L[i],nx=pts[Math.min(pts.length-1,i+2)],pv=pts[i],dx=nx[0]-pv[0],dz=nx[1]-pv[1],dl=Math.hypot(dx,dz)||1,ux=dx/dl,uz=dz/dl,px=-uz,pz=ux;
    const info={i,x:l.x,y:l.y,ux,uz,px,pz,rot:Math.atan2(-ux,-uz),props:[],torch:[]};
    for(const s2 of [-1,1]){const cx=Math.floor(l.x+px*1.45*s2),cy=Math.floor(l.y+pz*1.45*s2);if(dP[cy][cx]>.9){grid[cy][cx]=2;kind[cy][cx]=5}}
    for(const a of [.95,2.2,-.95,-2.2]){const ang=Math.atan2(uz,ux)+a,cx=Math.floor(l.x+Math.cos(ang)*5.6),cy=Math.floor(l.y+Math.sin(ang)*5.6);if(cx<2||cy<2||cx>w-3||cy>h-3||dP[cy][cx]<1.6)continue;grid[cy][cx]=2;kind[cy][cx]=4;info.props.push([cx,cy,hh(cx,cy)])}
    for(const s2 of [-1,1])info.torch.push([l.x+px*2.5*s2+ux*1.1,l.y+pz*2.5*s2+uz*1.1]);
    lmk.push(info)}
  const dress=dressGen(w,h,grid,kind,dP,dL,dV,ponds);
  /* alcanzabilidad */
  let reach=worldFlood(grid,w,h,VILLAGE.x,VILLAGE.y+3);
  for(const l of lmk){const cx=Math.floor(l.x),cy=Math.floor(l.y);if(!reach[cy][cx]){for(let y=Math.max(1,cy-4);y<Math.min(h-1,cy+5);y++)for(let x=Math.max(1,cx-4);x<Math.min(w-1,cx+5);x++)if(kind[y][x]===5&&Math.hypot(x+.5-l.x,y+.5-l.y)<2.5){grid[y][x]=0;kind[y][x]=0}reach=worldFlood(grid,w,h,VILLAGE.x,VILLAGE.y+3)}}
  const free=new FreeSet(w,h,grid,reach);
  const grass=[];const RG=rng(99);for(let k=0;k<6000&&grass.length<220;k++){const p=path[(RG()*path.length)|0],a=RG()*PI*2,r=1.5+RG()*3,fx=Math.floor(p[0]+Math.cos(a)*r),fy=Math.floor(p[1]+Math.sin(a)*r);if(!free.has(fx,fy)||dP[fy][fx]<1.4||dL[fy][fx]<4.8)continue;grass.push({x:fx*T+RG()*10+3,y:fy*T+RG()*10+4,cut:false,ph:RG()*6})}
  const W={grid,kind,dP,dL,dV,dB,path,free,reach,ponds,houses,lmk,grass,dress};WG.key=key;WG.W=W;return W;
}
/* cordilleras: se abren valles a lo largo de caminos, portales y aldea */
function bigMount(x,z,db){
  const v=clamp((fbm2(x*.0105+21,z*.0105+7)-.44)*2.4,0,1),r=1-Math.abs(vn(x*.028+5,z*.028+9)*2-1);
  const open=clamp(((db==null?99:db)-5)/32,0,1),o=open*open*(3-2*open);
  return(Math.pow(v,1.35)*27+Math.pow(r,3)*v*11)*o;
}
function mkP(x,y){return{x,y,r:5,hp:G.hp,en:100,face:0,sw:0,swHit:true,swDir:0,combo:0,comboT:0,shield:false,shT:0,rl:0,rdx:1,rdy:0,rollCD:0,ecd:0,rcd:0,inv:0.6,flash:0,kx:0,ky:0,lock:null,moving:false,dead:false,spin:0,spinDir:1,spinHit:true,chg:0,jmp:0,jcd:0,jvx:0,jvy:0,jhit:true,faceOv:null}}
function freeNear(x,y){
  const F=G.free;if(!(F instanceof FreeSet)){let b=null,bd=1e9;for(const f of F){const d=Math.hypot(f[0]+.5-x,f[1]+.5-y);if(d<bd){bd=d;b=f}}return b?[b[0]+.5,b[1]+.5]:[x,y]}
  const cx=Math.floor(x),cy=Math.floor(y);let best=null,bd=1e9;
  const chk=(X,Y)=>{if(F.has(X,Y)){const d=Math.hypot(X+.5-x,Y+.5-y);if(d<bd){bd=d;best=[X,Y]}}};
  for(let r=0;r<160;r++){if(r===0)chk(cx,cy);else{for(let i=-r;i<=r;i++){chk(cx+i,cy-r);chk(cx+i,cy+r)}for(let j=-r+1;j<r;j++){chk(cx-r,cy+j);chk(cx+r,cy+j)}}if(best&&bd<=r)break}
  return best?[best[0]+.5,best[1]+.5]:[x,y];
}
function enterWorld(o){
  o=o||{};
  if(SV.opt.camMode!=='clasica')CY=-PI/2;
  G.done=G.done||[];G.prog=G.prog||0;G.qs=G.qs||{};G.ev=G.ev||{};G.bless=null;G.wt=null;G.pvp=null;
  LW.diff=Math.min(1.6,G.prog*.085);
  const W=worldGen();
  G.L=LW;G.w=WWD;G.h=WHD;G.grid=W.grid;G.wk=W.kind;G.wd=W;G.path=W.path;G.free=W.free;G.ponds=W.ponds;G.houses=W.houses;G.lmk=W.lmk;G.doorY=-99;G.doorOpen=false;G.door=null;G.hits=[];G.punch=0;G.pendDrama=null;
  G.maxhp=12+2*(G.hc||0)+2*upLv('vida');if(o.respawn)G.hp=G.maxhp;G.hp=Math.min(G.hp,G.maxhp);
  let sx=VILLAGE.x+4.5,sy=VILLAGE.y+.5;
  if(o.at!=null){const l=LMK[o.at];[sx,sy]=freeNear(l.x-W.lmk[Math.min(o.at,W.lmk.length-1)].ux*2.6,l.y-W.lmk[Math.min(o.at,W.lmk.length-1)].uz*2.6)}
  else if(G.wpos&&!o.respawn&&!o.first)[sx,sy]=freeNear(G.wpos.x,G.wpos.y);
  G.p=mkP(sx*T,sy*T);
  G.enemies=[];G.projs=[];G.parts=[];G.floats=[];G.rings=[];G.items=[];G.tokens=[];G.corpses=[];G.shock=null;G.camBlend=0;G.camFrom=null;G.lastCam=null;G.endT=0;G.endFn=null;G.endX=null;
  G.grass=W.grass;G.cz={d:7.4,h:6.2,f:.95,ty:0};CYV=CY;
  G.time=0;G.slowT=0;G.streak=0;G.streakT=0;G.got=0;G.tn=0;G.hitstop=0;G.shk=0;G.bars=0;G.msg=null;G.metaDone=true;G.introT=0;G.flashT=0;G.wspT=3;G.lvScore=G.score;G.lvCap=G.capital;
  G.c3={x:G.p.x,y:G.p.y,vx:0,vy:0};
  buildStatic();
  setupStory();
  worldPopulate();
  setTrack(worldTrack());fadeIn(1);
  state='play';
  if(o.first)worldIntroCine();
  else if(o.reveal!=null)revealCine(o.reveal);
}
function worldNPC(spec,q,role){
  const at=spec.at==='v'?{x:VILLAGE.x+.5,y:VILLAGE.y+.5}:LMK[spec.at];const [x,y]=freeNear(at.x+spec.ox,at.y+spec.oy);
  const n={x:x*T,y:y*T,face:PI/2,moving:false,inv:0,rl:0,sw:0,shield:false,dead:false,combo:1,swDir:0,flash:0,skin:Object.assign({},spec.skin,NPC_LOOK[spec.n]||{}),name:spec.n,lines:null,i:1,near:false,q,role};
  n.an=newAn(n);G.npcs.push(n);return n;
}
function worldPopulate(){
  G.npcs=G.npcs||[];G.qitems=[];G.chests=[];const P=G.prog;
  for(const q of SQ){
    const s=qS(q.id),gat=q.g.at;
    if(P<q.u||(gat!=='v'&&gat>unl()))continue;
    worldNPC(q.g,q,'giver');
    if(!s||s.st==='done')continue;
    if(q.t==='deliver'&&s.st==='active'&&(q.to.at==='v'||q.to.at<=unl()))worldNPC(q.to,q,'target');
    if(q.t==='collect'&&s.st==='active')spawnQItems(q,s);
    if(q.t==='chest'&&s.st==='active'){const c=q.chest,l=LMK[c.at],[x,y]=freeNear(l.x+c.ox,l.y+c.oy);G.chests.push({x,y,q,open:false,t:0})}
  }
}
function spawnQItems(q,s){
  const l=LMK[q.area],R=rng(500+q.id.length*31);s.p=s.p||[];
  for(let k=0;k<q.k;k++){let x=l.x,y=l.y;for(let t=0;t<60;t++){const a=R()*PI*2,d=4+R()*8;const [fx,fy]=freeNear(l.x+Math.cos(a)*d,l.y+Math.sin(a)*d);x=fx;y=fy;if(!G.qitems.some(o=>Math.hypot(o.x-x,o.y-y)<2.5))break}
    if(!s.p.includes(k))G.qitems.push({x,y,q,k,kind:q.item,got:false,ph:R()*6})}
}
/* ---------------- lógica del valle ---------------- */
let WSPI=0;
function worldSpawn(){
  if(CO.role==='guest')return;
  /* en el grupo, el anfitrión hace aparecer enemigos alrededor de cada jugador, por turnos */
  const pts=ptOn()?[G.p,...coPeers().filter(R=>R.vis&&!R.P.d).map(R=>R.q)]:[G.p];WSPI=(WSPI+1)%pts.length;
  const p=pts[WSPI],P=G.prog,cap=Math.round((4+Math.min(8,P*.6))*(IM.cnt||1)),alive=G.enemies.filter(e=>!e.dead&&!e.loc&&hyp(e.x-p.x,e.y-p.y)<30*T).length;
  if(alive>=cap||G.enemies.length>=cap*pts.length+4)return;
  const types=['ev'];if(P>=1)types.push('ta');if(P>=2)types.push('es');if(P>=3)types.push('dd');
  for(const q of SQ){const s=qS(q.id);if(s&&s.st==='active'&&q.t==='hunt')types.push(q.et,q.et,q.et)}
  for(let tries=0;tries<30;tries++){
    const ang=Math.random()*PI*2,rr=13+Math.random()*11,fx=Math.floor(p.x/T+Math.cos(ang)*rr),fy=Math.floor(p.y/T+Math.sin(ang)*rr);if(!G.free.has||!G.free.has(fx,fy))continue;const x=fx+.5,y=fy+.5,d=Math.hypot(x-p.x/T,y-p.y/T);
    if(d<13||d>24||Math.hypot(x-VILLAGE.x,y-VILLAGE.y)<14||LMK.some(l=>Math.hypot(l.x-x,l.y-y)<6))continue;
    const n=1+((Math.random()*Math.min(3,1+P/4))|0);
    for(let i=0;i<n;i++){const t=types[(Math.random()*types.length)|0];let ex=x+rnd(-1.4,1.4),ey=y+rnd(-1.4,1.4);if(G.grid[Math.floor(ey)][Math.floor(ex)]){ex=x;ey=y}const e=mk(t,ex*T,ey*T);e.spawnT=.9;e.wa=Math.random()*6;if(isNight())nightify(e);G.enemies.push(e)}
    break;
  }
}
function worldTick(dt){
  const p=G.p;plusWorldTick(dt);regionTick(dt);biomeTick(dt);avWorldTick(dt);
  G.wspT-=dt;if(G.wspT<=0){G.wspT=4.5;worldSpawn()}
  if(CO.role!=='guest'){const pts=ptOn()?[p,...coPeers().map(R=>R.q)]:[p];for(const e of G.enemies)if(!e.dead&&pts.every(q=>hyp(e.x-q.x,e.y-q.y)>34*T))e.dead=true}
  else for(const e of G.enemies)if(e.loc&&!e.dead&&hyp(e.x-p.x,e.y-p.y)>34*T)e.dead=true;
  for(const it of G.qitems)if(!it.got&&hyp(it.x*T-p.x,it.y*T-p.y)<14){it.got=true;questCollect(it)}
  for(const c of G.chests)if(c.open)c.t+=dt;
  G.near=null;let bd=1e9;
  if(!p.dead){
    for(const n of G.npcs){if(!n.q)continue;const d=hyp(n.x-p.x,n.y-p.y)/T;if(d<2.3&&d<bd){bd=d;G.near={k:'npc',o:n}}}
    for(const c of G.chests)if(!c.open){const d=hyp(c.x*T-p.x,c.y*T-p.y)/T;if(d<1.9&&d<bd){bd=d;G.near={k:'chest',o:c}}}
    for(let i=0;i<=unl();i++){const l=LMK[i],d=hyp(l.x*T-p.x,l.y*T-p.y)/T;if(d<2.7&&d<bd){bd=d;G.near={k:'lmk',i}}}
    const an=avNear(Math.min(bd,2.4));if(an)G.near=an;
  }
  G.wpos={x:p.x/T,y:p.y/T};
  if(G.near&&pr('Enter')){const n=G.near;G.near=null;
    if(n.k==='lmk'&&ptOn()){ptReq('ch',n.i);if(!ptLead())msg('Avisando al grupo…',1.6);return}
    if(n.k==='lmk'){sfx('reveal');const li=n.i;fadeTo(()=>{G.wpos={x:LMK[li].x,y:LMK[li].y+2.6};startLevel(li)});return}
    if(n.k==='npc'){talkNPC(n.o);return}
    if(n.k==='chest'){openChest(n.o);return}
    if(n.k==='av'){n.fn();return}}
  if(pr('Tab','KeyN')){state='map';sfx('select')}
}
/* activar una misión (al aceptarla o cuando la acepta alguien del grupo) */
function questActivate(q){
  G.qs[q.id]={st:'active',n:0,p:[]};
  if(q.t==='deliver')worldNPC(q.to,q,'target');if(q.t==='collect')spawnQItems(q,G.qs[q.id]);
  if(q.t==='chest'){const c=q.chest,l=LMK[Math.min(c.at,LMK.length-1)],[x,y]=freeNear(l.x+c.ox,l.y+c.oy);G.chests.push({x,y,q,open:false,t:0})}
  return G.qs[q.id];
}
function questKill(e){
  for(const q of SQ){const s=qS(q.id);if(!s||s.st!=='active'||q.t!=='hunt'||q.et!==e.type)continue;
    s.n=(s.n||0)+1;fl(e.x,e.y-22,q.n+' '+Math.min(s.n,q.k)+'/'+q.k,'#9fd8ff');
    if(s.n>=q.k){s.st='ready';banner('¡Vuelve con '+q.g.n+'!','#7dffb0',2.4);sfx('heart')}}
}
function questCollect(it){
  const q=it.q,s=qS(q.id);if(!s||s.st!=='active')return;
  s.p=s.p||[];if(s.p.includes(it.k))return;s.p.push(it.k);if(ptOn())ptReq('qp',[q.id,it.k]);s.n=s.p.length;sfx('get');ring(it.x*T,it.y*T,30,'#ffe27a');fl(it.x*T,it.y*T-14,q.n+' '+s.n+'/'+q.k,'#ffe27a');
  if(s.n>=q.k){s.st='ready';banner('¡Vuelve con '+q.g.n+'!','#7dffb0',2.4)}
}
function rewardTxt(rw){const a=[];if(rw.gold)a.push('+'+rw.gold+' oro');if(rw.cap)a.push('+$'+rw.cap+' capital');if(rw.heart)a.push('+1 corazón');if(rw.skin&&SKINS[rw.skin])a.push('Skin: '+SKINS[rw.skin].n);return a.join(' · ')}
function completeQuest(q){
  const s=qS(q.id)||(G.qs[q.id]={});s.st='done';plusQuest();const rw=q.rw;
  if(rw.gold)earn(rw.gold);if(rw.cap)G.capital+=rw.cap;
  if(rw.heart){G.hc=(G.hc||0)+1;G.maxhp+=2;G.p.hp=G.hp=G.maxhp}
  if(rw.skin&&SKINS[rw.skin]&&!SV.skins.includes(rw.skin)){SV.skins.push(rw.skin);uiToast('¡Nueva skin desbloqueada: '+SKINS[rw.skin].n+'! (Tienda → Casillero)',3.4)}
  saveSV();sfx('clear');G.shk=4;ring(G.p.x,G.p.y,70,'#ffe27a');
  G.npcs=G.npcs.filter(n=>!(n.q===q&&n.role==='target'));G.qitems=G.qitems.filter(i=>i.q!==q);
  if(ptOn()){PT.paid[q.id]=1;if(!PT.applying)ptReq('qd',q.id)}
  return rewardTxt(rw);
}
function npcCine(n,lines,after,ban){
  const p=G.p,H=[p.x/T,p.y/T],F=[n.x/T,n.y/T];n.face=Math.atan2(p.y-n.y,p.x-n.x);p.faceOv=Math.atan2(n.y-p.y,n.x-p.x);
  const mx=(H[0]+F[0])/2,mz=(H[1]+F[1])/2,dx=F[0]-H[0],dz=F[1]-H[1],dl=Math.hypot(dx,dz)||1,px=-dz/dl,pz=dx/dl,sd=hh(n.x|0,n.y|0)<.5?1:-1;
  const cm=k=>CV([mx+px*3.1*sd-dx/dl*.5,1.45+k*.1,mz+pz*3.1*sd-dz/dl*.5],[mx+dx/dl*.15,1.02,mz+dz/dl*.15],.66);
  const cf=faceCam(F[0],F[1],1.22,Math.atan2(H[1]-F[1],H[0]-F[0]),1.45,.36*sd,.2,.55);
  const beats=lines.map((s,i)=>({who:n.name,ent:n,say:s,cam:i%2?cm:cf}));
  if(ban)beats.push({d:2.4,banner:ban,cam:cm},{d:.1,banner:null});
  cine(beats,after,{bars:46,ents:[n]});
}
function talkNPC(n){
  const q=n.q,s=qS(q.id);
  if(n.role==='target'){if(s&&s.st==='active'){const t=completeQuest(q);npcCine(n,[q.thanks],()=>{saveGame()},{a:'¡MISIÓN COMPLETADA!',b:q.n,n:t})}else npcCine(n,['¡Gracias otra vez!'])}
  else if(!s){npcCine(n,q.say,()=>{if(!qS(q.id))questActivate(q);
      sfx('reveal');banner('NUEVA MISIÓN: '+q.n.toUpperCase(),'#9fd8ff',2.6);msg(q.d,4.2);if(ptOn())ptReq('qa',q.id)},null)}
  else if(s.st==='active'){const rest=q.t==='hunt'||q.t==='collect'?' ('+(s.n||0)+'/'+q.k+')':'';npcCine(n,[q.d+rest])}
  else if(s.st==='ready'){const t=completeQuest(q);npcCine(n,[q.thanks],()=>{saveGame()},{a:'¡MISIÓN COMPLETADA!',b:q.n,n:t})}
  else npcCine(n,['Gracias otra vez, {N}. El valle es otro gracias a ti.'])
}
function openChest(c){
  c.open=true;c.t=0;sfx('door');const t=completeQuest(c.q);const p=G.p,hx=p.x/T,hz=p.y/T,cam0=G.lastCam||gameCam(),cd=Math.hypot(hx-c.x,hz-c.y)||1,C0=CV([hx+(hx-c.x)/cd*1.4+.4,1.9,hz+(hz-c.y)/cd*1.4+.4],[c.x,.45,c.y],.8);
  p.faceOv=Math.atan2(c.y*T-p.y,c.x*T-p.x);
  cine([{d:.8,cam:k=>lerpCam(cam0,C0,k)},{d:1.2,cam:k=>CV([C0.e[0]-k*.3,C0.e[1],C0.e[2]],C0.c,.8),on:()=>{sfx('get');G.shk=3}},{d:2.4,banner:{a:'¡COFRE ENCONTRADO!',b:c.q.n,n:t},cam:k=>CV([C0.e[0]-.3,C0.e[1]+k*.2,C0.e[2]],C0.c,.8)},{d:.6,banner:null,cam:k=>lerpCam(C0,gameCam(),k)}],()=>saveGame(),{bars:40});
}
/* ---------------- cinemáticas del valle ---------------- */
/* prólogo: la ciudadela al amanecer, la grúa que revela el valle y el vuelo por el camino hasta la aldea */
function castleIntroBeats(){
  const H=R3.hz||{},CX=H.X!=null?H.X:WWD*.56,CZ=H.Z!=null?H.Z:-66,CS=H.CS||1,ez=k=>k*k*(3-2*k),VX=WWD*.47,VZ=WHD*.55;
  const P=(G.path||[]).filter(q=>q[2]===0),n0=Math.max(2,P.length-1),pt=u=>{const i=clamp(u,0,n0),a=P[Math.floor(i)]||[VILLAGE.x,VILLAGE.y],b=P[Math.min(n0,Math.floor(i)+1)]||a,t=i-Math.floor(i);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
  return[
    {d:5,lin:1,on:()=>{G.tod=.984;sfx('reveal');G.bars=60},cam:k=>{const e=ez(k),a=.9-e*.55,r=(150-e*55)*CS;return CV([CX+Math.cos(a)*r,(26+e*18)*CS,CZ+Math.sin(a)*r],[CX,(62-e*14)*CS,CZ],.62)},
      title:{a:'PRÓLOGO',b:'La ciudadela del amanecer',s:'Allí arriba se guardan los sueños de quien se atreve a caminar',d:4.6}},
    {d:5.2,lin:1,cam:k=>{const e=ez(k);return CV([CX-30*CS-e*150,40*CS+e*95,CZ+80*CS+e*240],[CX+(VX-CX)*e,(52*CS)*(1-e),CZ+(VZ-CZ)*e],.7+e*.12)},on:()=>{for(let i=0;i<3;i++)setTimeout(()=>sfx('slow'),i*500)}},
    {d:5.4,lin:1,cam:k=>{const e=ez(k),u=n0*(1-e*.96),q=pt(u),q2=pt(u-40-e*30),dx=q2[0]-q[0],dz=q2[1]-q[1],dl=Math.hypot(dx,dz)||1;return CV([q[0]-dz/dl*5,13-e*5,q[1]+dx/dl*5],[q2[0],2,q2[1]],.86)},
      title:{a:'REGIÓN',b:REG[0].n,s:REG[0].s,d:3.2}}
  ];
}
function worldIntroCine(){
  const p=G.p,hx=p.x/T,hz=p.y/T,l=LMK[0],dl=Math.hypot(l.x-hx,l.y-hz)||1,F=[hx+(l.x-hx)/dl*1.9+(l.y-hz)/dl*.6,hz+(l.y-hz)/dl*1.9-(l.x-hx)/dl*.6],H=[hx,hz],fa=Math.atan2(H[1]-F[1],H[0]-F[0]),ha=Math.atan2(F[1]-H[1],F[0]-H[0]);
  const top=CV([VILLAGE.x+18,22,VILLAGE.y+16],[VILLAGE.x+8,0,VILLAGE.y-4],.9);
  const beats=[
    ...castleIntroBeats(),
    {d:3.4,cam:k=>CV([VILLAGE.x+30-k*12,26-k*4,VILLAGE.y+20-k*4],[VILLAGE.x+14-k*6,0,VILLAGE.y-6],.92),title:{a:'MUNDO ABIERTO',b:'El Valle de la Senda',s:'Toda tu vida, en un solo mapa',d:3.6},on:()=>sfx('reveal')},
    {d:1.8,cam:k=>lerpCam(top,CV([hx+2.9,1.55,hz+2.5],[hx+.3,1,hz],.78),k)},
    {d:1.4,on:c=>{c.fut=futAt(F[0]*T,F[1]*T,fa);p.faceOv=ha;sfx('appear')},tick:(dt,c)=>{c.fut.a=Math.min(1,c.fut.a+dt*1.1)},cam:k=>CV([hx+.9,1.8,hz+3.6],[hx+1,1,hz-.6],.78)},
    {who:'N',say:'¿Dónde… estoy? Este lugar se siente como un recuerdo.',cam:twoShot(H,F,'N')},
    {who:'F',say:'Porque lo es, {N}. Este es el Valle de la Senda: cada colina, cada portal, es un momento de tu vida.',cam:twoShot(H,F,'F')},
    {who:'N',say:'Y tú te pareces demasiado a mí.',cam:twoShot(H,F,'N')},
    {who:'F',say:'Soy lo que llegarás a ser si no te rindes. Vine a recordarte que el camino vale la pena.',cam:twoShot(H,F,'F')},
    {who:'F',say:'Los portales se abren uno a uno: camina hasta el que brilla y pulsa ENTER. Con TAB verás el mapa completo.',cam:twoShot(H,F,'F')},
    {who:'F',say:'Quien lleve un «!» necesita tu ayuda. Y el valle guarda santuarios y recuerdos escondidos: U abre tu inventario.',cam:twoShot(H,F,'F')},
    {who:'N',say:'¿Y si me caigo en el intento?',cam:twoShot(H,F,'N')},
    {who:'F',say:'Rueda con SHIFT y levántate de pie. Así se aprende aquí: cayendo y volviendo a empezar.',cam:twoShot(H,F,'F')},
    {who:'F',say:'Y no irás sin compañía: esta es Chispa, tu curiosidad. Recoge monedas, lanza rayos y, cuando más lo necesites, te salvará de caer.',cam:k=>{const c=G.pet;return c&&c.px!=null?CV([c.px+1.7-k*.2,c.ph+.25,c.pz+1.9],[c.px-.15,c.ph-.12,c.pz],.6):CV([hx+.9,1.8,hz+3.6],[hx+1,1,hz-.6],.78)},on:()=>sfx('get')},
    {who:'CHISPA',say:'¡Bip! ¡Hola, {N}! Yo te cubro la espalda.',cam:k=>{const c=G.pet;return c&&c.px!=null?CV([c.px+1.05,c.ph+.1+k*.05,c.pz+1.2],[c.px,c.ph,c.pz],.5):CV([hx+.9,1.8,hz+3.6],[hx+1,1,hz-.6],.78)}},
    {who:'F',say:'Cuando tu furia se llene, G desata el Golpe Maestro. Y de noche los hábitos se hacen fuertes… pero también valen el doble.',cam:twoShot(H,F,'F')},
    {who:'N',say:'Entonces no hay tiempo que perder. Vamos, Chispa.',cam:twoShot(H,F,'N')},
    {d:1,tick:(dt,c)=>{c.fut.a=Math.max(0,c.fut.a-dt*1.2)},on:()=>sfx('appear'),cam:k=>CV([hx+.9,1.7+k*.6,hz+3.6+k*.5],[hx+1,.9,hz-.6],.78)},
    {d:.1,on:c=>{c.fut=null}}
  ];
  revealBeats(beats,0);
  cine(beats,()=>msg('Ve al primer portal: Capítulo 1 · '+LV[0].n,3.4));
}
function revealBeats(beats,i){
  const l=LMK[i],Lv=LV[i],L2=G.lmk[i]||{ux:1,uz:0};const A=CV([l.x-L2.ux*9+6,7.5,l.y-L2.uz*9+7],[l.x,1.4,l.y],.86);
  beats.push({d:1.4,cam:(k,prev)=>lerpCam(prev,A,k),on:()=>{const g=R3.lmkG&&R3.lmkG[i];if(g){g.userData.rise=0}}});
  beats.push({d:3,cam:k=>{const a=k*.6;return CV([l.x+Math.cos(a+.8)*8.5,5.5-k*1.2,l.y+Math.sin(a+.8)*8.5],[l.x,1.6,l.y],.84)},
    banner:{a:Lv.boss?(Lv.boss==='final'?'¡EL JEFE FINAL TE ESPERA!':'¡UN MINI-JEFE APARECIÓ EN EL MAPA!'):'¡NUEVO CAPÍTULO EN EL MAPA!',b:(Lv.boss==='final'?'Capítulo 20':'Capítulo '+(i+1))+' · '+Lv.n,n:(Lv.sub.split('·')[1]||'').trim()},
    on:()=>{sfx('get');G.shk=5},tick:(dt)=>{const g=R3.lmkG&&R3.lmkG[i];if(g)g.userData.rise=Math.min(1,(g.userData.rise||0)+dt*.55)}});
  beats.push({d:1.2,banner:null,cam:(k,prev)=>lerpCam(prev,gameCam(),k),on:()=>{const g=R3.lmkG&&R3.lmkG[i];if(g)g.userData.rise=1}});
}
function revealCine(i){
  const beats=[{d:1.2,cam:k=>{const c=gameCam();return CV([c.e[0],c.e[1]+k*4,c.e[2]+k*3],c.c,c.fov)}}];
  revealBeats(beats,i);
  cine(beats,()=>msg('Nuevo destino: Capítulo '+(i+1)+' · '+LV[i].n,3.2),{bars:44});
}
/* ---------------- objetivo guía ---------------- */
function worldObj(){
  const p=G.p;
  if(G.wpt){if(hyp(G.wpt.x-p.x,G.wpt.y-p.y)<2.5*T){banner('¡DESTINO ALCANZADO!','#7dffd8',1.8);sfx('get');G.wpt=null}else return{x:G.wpt.x,y:G.wpt.y,txt:'Destino: '+G.wpt.txt,c:'#7dffd8'}}
  for(const q of SQ){const s=qS(q.id);if(s&&s.st==='ready'){const n=G.npcs.find(n=>n.q===q&&n.role==='giver');if(n)return{x:n.x,y:n.y,txt:'Vuelve con '+q.g.n+' · '+q.n,c:'#7dffb0'}}}
  const i=unl();if(!G.done[i]){const l=LMK[i];return{x:l.x*T,y:l.y*T,txt:'Ve al Capítulo '+(i+1)+' · '+LV[i].n,c:'#ffe27a'}}
  return null;
}
/* ---------------- mapa 2D (pantalla y minimapa) ---------------- */
function buildWorldMap2D(){
  const W=G.wd,s=WWD>400?1:4,cv2=document.createElement('canvas');cv2.width=WWD*s;cv2.height=WHD*s;const c=cv2.getContext('2d');
  {/* relieve sombreado: se pinta píxel a píxel con la altura real del terreno */
   const tc=document.createElement('canvas');tc.width=WWD;tc.height=WHD;const tx=tc.getContext('2d'),im=tx.createImageData(WWD,WHD),D=im.data;TER.force=true;
   try{for(let y=0;y<WHD;y++)for(let x=0;x<WWD;x++){const k=G.wk[y][x],g=G.grid[y][x],n=fbm2(x*.15,y*.15),hgt=gH(x+.5,y+.5),sh=clamp(.82+(gH(x+.5,y+.5)-gH(x+1.5,y+1.5))*.45,.45,1.25);
     let r,gg,b;if(k===1){r=44;gg=90;b=42}else if(k===2){r=122;gg=122;b=116}else if(k===3){r=154;gg=106;b=74}else if(k===5||k===4){r=200;gg=188;b=160}else if(g===1){r=58;gg=58;b=62}else{const v=110+n*50;r=v*.42;gg=v;b=v*.32}
     if(hgt>5){const m=clamp((hgt-5)/10,0,1);r+=(130-r)*m;gg+=(126-gg)*m;b+=(118-b)*m}if(hgt>21){const m=clamp((hgt-21)/6,0,1);r+=(240-r)*m;gg+=(244-gg)*m;b+=(250-b)*m}
     const o=(y*WWD+x)*4;D[o]=clamp(r*sh,0,255);D[o+1]=clamp(gg*sh,0,255);D[o+2]=clamp(b*sh,0,255);D[o+3]=255}}finally{TER.force=false}
   tx.putImageData(im,0,0);c.imageSmoothingEnabled=true;c.drawImage(tc,0,0,WWD*s,WHD*s)}
  for(const pd of W.ponds){c.fillStyle='#3a7ab8';c.beginPath();c.arc(pd.x*s,pd.z*s,pd.r*s,0,PI*2);c.fill()}
  c.strokeStyle='#d8c08a';c.lineWidth=s*1.6;c.lineCap='round';c.beginPath();let st=false;for(const p of W.path){if(p[2]>unl())break;if(!st){c.moveTo(p[0]*s,p[1]*s);st=true}else c.lineTo(p[0]*s,p[1]*s)}c.stroke();
  for(const l of W.lmk){const E2=ENVS[LV[l.i].th]||ENVS.nature;c.fillStyle=LV[l.i].pal.f1;c.globalAlpha=.85;c.beginPath();c.arc(l.x*s,l.y*s,4.4*s,0,PI*2);c.fill();c.globalAlpha=1}
  G.mapCv=cv2;
}
function lmkIcon(x,y,i,r){
  const done=G.done[i],cur=i===unl()&&!done,Lv=LV[i];
  ctx.beginPath();ctx.arc(x,y,r+(cur?Math.sin(tt*5)*1.5:0),0,PI*2);ctx.fillStyle=done?'#ffd84a':Lv.boss?'#b070ff':'#2a2460';ctx.fill();
  ctx.lineWidth=2;ctx.strokeStyle=cur?'#7dffea':'#fff';ctx.stroke();txt(String(i+1),x,y+1,r>8?11:8,done?'#1a1030':'#fff','center',false);
}
function drawMiniMap(){
  if(!G.mapCv)return;const cx=884,cy=196,R=58,s=4*1.15,p=G.p;
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,PI*2);ctx.fillStyle='rgba(10,8,30,.8)';ctx.fill();ctx.clip();
  ctx.translate(cx,cy);ctx.rotate(CYV);ctx.drawImage(G.mapCv,-p.x/T*s,-p.y/T*s,WWD*s,WHD*s);
  for(let i=0;i<=unl();i++){const l=LMK[i],x=(l.x-p.x/T)*s,y=(l.y-p.y/T)*s;ctx.save();ctx.translate(x,y);ctx.rotate(-CYV);lmkIcon(0,0,i,7);ctx.restore()}
  for(const n of G.npcs){if(!n.q)continue;const m=npcMark(n);if(!m)continue;const x=(n.x-p.x)/T*s,y=(n.y-p.y)/T*s;ctx.save();ctx.translate(x,y);ctx.rotate(-CYV);txt(m[0],0,0,12,m[1],'center',true);ctx.restore()}
  ctx.restore();
  ctx.beginPath();ctx.arc(cx,cy,R,0,PI*2);ctx.strokeStyle='rgba(255,216,74,.9)';ctx.lineWidth=2;ctx.stroke();
  ctx.save();ctx.translate(cx,cy);ctx.rotate(CYV+(p.an?p.an.vf:p.face)+PI/2);ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,5);ctx.lineTo(0,2);ctx.lineTo(-5,5);ctx.closePath();ctx.fillStyle='#fff';ctx.fill();ctx.restore();
  txt('N',cx+Math.sin(-CYV)*(R-8)*-1,cy-Math.cos(CYV)*(R-8),10,'#ffd84a','center');
  txt('TAB: MAPA',cx,cy+R+12,10,'#bcd4ff','center');
}
function npcMark(n){
  const q=n.q;if(!q)return null;const s=qS(q.id);
  if(n.role==='target')return s&&s.st==='active'?['✉','#9fd8ff']:null;
  if(!s)return['!','#ffd84a'];if(s.st==='ready')return['?','#7dffb0'];if(s.st==='active')return['…','#bcd4ff'];return null;
}
function drawWorldHUD(){
  drawMiniMap();
  for(const n of G.npcs){const m=npcMark(n);const sp=proj(n.x/T,2.15,n.y/T);if(!sp||hyp(n.x-G.p.x,n.y-G.p.y)>14*T)continue;
    if(m){const b=Math.sin(tt*4)*3;txt(m[0],sp[0],sp[1]-8+b,26,m[1],'center',true)}
    if(hyp(n.x-G.p.x,n.y-G.p.y)<6*T)txt(n.name,sp[0],sp[1]+12,11,'#ffe9a0','center',true)}
  for(let i=0;i<=unl();i++){const l=LMK[i],d=hyp(l.x*T-G.p.x,l.y*T-G.p.y)/T;if(d>16)continue;const sp=proj(l.x,4.6,l.y);if(!sp)continue;
    txt((LV[i].boss?(LV[i].boss==='final'?'JEFE FINAL':'MINI-JEFE'):'CAPÍTULO '+(i+1))+(G.done[i]?' ✓':''),sp[0],sp[1]-12,12,G.done[i]?'#ffd84a':'#bfefff','center',true);txt(LV[i].n,sp[0],sp[1]+4,13,'#fff','center',true,FSER)}
  const N=G.near;if(N&&state==='play'){let s='';
    if(N.k==='lmk')s=(G.done[N.i]?'ENTER · Repetir ':'ENTER · Entrar al ')+(LV[N.i].boss==='final'?'Capítulo final':'Capítulo '+(N.i+1))+': '+LV[N.i].n;
    else if(N.k==='npc')s='ENTER · Hablar con '+N.o.name;else if(N.k==='av')s=N.s;else s='ENTER · Abrir el cofre';
    const w=Math.min(700,wrapW(s)+50);rr(480-w/2,420,w,34,10);ctx.fillStyle='rgba(10,8,30,.86)';ctx.fill();ctx.strokeStyle='rgba(125,255,234,.9)';ctx.lineWidth=1.5;ctx.stroke();txt(s,480,437,14,'#ffffff','center',false)}
}
function drawMapScreen(){
  ctx.setTransform(GCS,0,0,GCS,0,0);ctx.fillStyle='rgba(5,3,20,.86)';ctx.fillRect(0,0,960,540);
  const s=Math.min(594/WWD,445/WHD),ox=22,oy=44,p=G.p;
  panel(ox-12,oy-34,WWD*s+24,WHD*s+46);
  txt('MAPA · EL VALLE DE LA SENDA',ox+WWD*s/2,oy-15,15,'#ffd84a','center',true,FSER);
  if(G.mapCv)ctx.drawImage(G.mapCv,ox,oy,WWD*s,WHD*s);
  ctx.fillStyle='#e8dcc4';ctx.fillRect(ox+(VILLAGE.x-1)*s,oy+(VILLAGE.y-1)*s,s*3,s*3);txt('Aldea',ox+VILLAGE.x*s,oy+(VILLAGE.y+4)*s,11,'#fff','center',true);
  for(let i=0;i<=unl();i++){const l=LMK[i];lmkIcon(ox+l.x*s,oy+l.y*s,i,11)}
  for(let i=unl()+1;i<LV.length;i++){const l=LMK[i];ctx.fillStyle='rgba(255,255,255,.12)';ctx.beginPath();ctx.arc(ox+l.x*s,oy+l.y*s,6,0,PI*2);ctx.fill();txt('?',ox+l.x*s,oy+l.y*s+1,10,'rgba(255,255,255,.4)','center',false)}
  for(const n of G.npcs){const m=npcMark(n);if(m)txt(m[0],ox+n.x/T*s,oy+n.y/T*s-6,16,m[1],'center',true)}
  for(const it of G.qitems)if(!it.got){ctx.fillStyle='#ffe27a';ctx.beginPath();ctx.arc(ox+it.x*s,oy+it.y*s,3,0,PI*2);ctx.fill()}
  avMap(ox,oy,s);if(GLOK)uiBtn('VISTA 3D',ox+WWD*s-86,oy-30,80,22,()=>{SV.opt.map2d=false;saveSV()},{sz:10});
  for(const c of G.chests)if(!c.open){ctx.setLineDash([4,4]);ctx.strokeStyle='#ffd84a';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(ox+(c.x+hh(c.x|0,3)*4-2)*s,oy+(c.y+hh(c.y|0,5)*4-2)*s,5*s,0,PI*2);ctx.stroke();ctx.setLineDash([])}
  ctx.save();ctx.translate(ox+p.x/T*s,oy+p.y/T*s);ctx.rotate((p.an?p.an.vf:p.face)+PI/2);ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(6,6);ctx.lineTo(0,2);ctx.lineTo(-6,6);ctx.closePath();ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#000';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
  const x0=WWD*s+50;panel(x0,10,960-x0-10,520);
  txt('PROGRESO',x0+18,36,14,'#ffd84a');
  txt('Capítulos: '+(G.prog||0)+' / '+LV.length,x0+18,58,12,'#fff');txt('Misiones: '+qDone()+' / '+SQ.length,x0+18,76,12,'#fff');
  txt('MISIONES',x0+18,104,14,'#ffd84a');
  let y=126;
  for(const q of SQ){const st=qS(q.id);if(!st&&G.prog<q.u)continue;if(y>470)break;
    const tag=!st?'DISPONIBLE':st.st==='active'?'EN CURSO'+((q.t==='hunt'||q.t==='collect')?' '+(st.n||0)+'/'+q.k:''):st.st==='ready'?'¡ENTREGAR!':'HECHA ✓';
    const c=!st?'#ffd84a':st.st==='done'?'#7a8098':st.st==='ready'?'#7dffb0':'#9fd8ff';
    txt(q.n,x0+18,y,12,c);txt(tag,x0+18,y+15,10,c);
    if(st&&st.st==='active'){wrap(q.d,960-x0-50,10).slice(0,2).forEach((l,k)=>txt(l,x0+18,y+30+k*13,10,'#bcc6e8'));y+=26}
    y+=36}
  txt('TAB / ESC: cerrar',x0+(960-x0-10)/2,512,11,'#9bb','center');
}
/* ---------------- render 3D del valle ---------------- */
function buildWorld(grp,E){
  const w=G.w,h=G.h,W=G.wd,R=rng(777);G.torches=[];R3.fires=[];R3.lmkG={};
  /* el suelo, los bosques, las rocas y la hierba se cargan por zonas (x_stream.js) */
  /* camino de tierra */
  {const pts=W.path.filter(p=>p[2]<=unl()),P=[],U=[],I=[];let v=0;
   for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,wd=1.05+fbm2(i*.07,3)*.5;
     if(i>0)v+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])/2.2;
     P.push(pts[i][0]+nx*wd,.018,pts[i][1]+nz*wd,pts[i][0]-nx*wd,.018,pts[i][1]-nz*wd);U.push(0,v,1,v);if(i>0){const o=(i-1)*2;I.push(o,o+1,o+2,o+1,o+3,o+2)}}
   if(pts.length>1){const g=trackGeo(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
     const ac=document.createElement('canvas');ac.width=64;ac.height=4;const c2=ac.getContext('2d'),gr=c2.createLinearGradient(0,0,64,0);gr.addColorStop(0,'#000');gr.addColorStop(.28,'#fff');gr.addColorStop(.72,'#fff');gr.addColorStop(1,'#000');c2.fillStyle=gr;c2.fillRect(0,0,64,4);
     const at=new THREE.CanvasTexture(ac);const pm=new THREE.MeshStandardMaterial({map:R3.tex.dirt||R3.tex.ground,normalMap:R3.tex.ground_n,color:0xe0d0b8,roughness:.95,alphaMap:at,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});pm.userData.lv=1;
     const pmesh=new THREE.Mesh(g,pm);pmesh.receiveShadow=true;pmesh.renderOrder=1;grp.add(pmesh)}}
  /* borde: crestas rocosas */
  const br=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(G.grid[y][x]!==1)continue;if((x+y)%2)continue;const s=hh(x,y);br.push([x+.5,.3,y+.5,1.1+s*.9,1+s*1.4,1.1+s*.8,0,s*6,0])}
  /* aldea */
  {const wallP=new THREE.MeshStandardMaterial({color:lc('#efe6d6'),roughness:.92,normalMap:R3.tex.ground_n,normalScale:new THREE.Vector2(.35,.35)});wallP.userData.lv=1;const roofM=new THREE.MeshStandardMaterial({color:0xa8482a,roughness:.72});roofM.userData.lv=1;
   const winM=new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,1.6,.8),toneMapped:false});winM.userData.lv=1;
   const bx=trackGeo(new THREE.RoundedBoxGeometry(1,1,1,2,.05)),rf=trackGeo(new THREE.ConeGeometry(1,1,4));rf.rotateY(PI/4);
   const walls=[[],[]],roofs=[],doors=[],wins=[],chim=[];
   for(const H of G.houses){const cx=H.x+1.5,cz=H.y+1.5;walls[H.k%2].push([cx,.95,cz,2.7,1.9,2.6,0,0,0]);roofs.push([cx,2.5,cz,2.35,1.3,2.25,0,0,0]);doors.push([cx,.6,cz+1.31,.62,1.15,.06,0,0,0]);for(const s of [-1,1])wins.push([cx+s*.82,1.15,cz+1.31,.42,.36,.04,0,0,0],[cx+1.36,1.15,cz+s*.6,.04,.36,.42,0,0,0]);chim.push([cx+.7,2.8,cz-.4,.32,.9,.32,0,0,0])}
   grp.add(inst(bx,MT.brick,walls[0]));grp.add(inst(bx,wallP,walls[1]));grp.add(inst(rf,roofM,roofs));grp.add(inst(bx,MT.wood,doors));grp.add(inst(bx,winM,wins,{noShadow:true}));grp.add(inst(bx,MT.brick,chim));
   const vp=[[VILLAGE.x+.5-2.4,VILLAGE.y+.5+1.2],[VILLAGE.x+.5+2.4,VILLAGE.y+.5-1.2]];buildTorchesAt(grp,ENVS.world,vp);
   {const cm=floorMat('cobble',{rep:4});cm.alphaMap=discTex();cm.transparent=true;cm.depthWrite=false;cm.polygonOffset=true;cm.polygonOffsetFactor=-3;cm.userData.lv=1;const cgm=trackGeo(new THREE.CircleGeometry(6.5,48));cgm.rotateX(-PI/2);const pz=new THREE.Mesh(cgm,cm);pz.position.set(VILLAGE.x+.5,.03,VILLAGE.y+.5);pz.receiveShadow=true;pz.renderOrder=2;grp.add(pz)}
   const fg2=trackGeo(new THREE.CylinderGeometry(.9,1,.7,20));const well=new THREE.Mesh(fg2,MT.rock);well.position.set(VILLAGE.x+.5,.35,VILLAGE.y+.5);well.castShadow=well.receiveShadow=true;grp.add(well);
   const wt=new THREE.Mesh(trackGeo(new THREE.CircleGeometry(.78,24)).rotateX(-PI/2),MT.pond);wt.position.set(VILLAGE.x+.5,.62,VILLAGE.y+.5);grp.add(wt);
   G.grid[VILLAGE.y][VILLAGE.x]=G.grid[VILLAGE.y][VILLAGE.x]||0}
  /* hitos de capítulo */
  for(const l of G.lmk)buildLandmark(grp,l);
  buildVegetation(grp,Object.assign({},E,{grass:0,wall:'none'}),{th:'world'});
  buildOutside(grp,E,G.L,G.L.pal,R);
  buildPondMeshes(grp);FLOORU.uPond.value.forEach((v,i)=>{const p=G.ponds[i];if(p)v.set(p.x,p.z,p.r);else v.set(-99,-99,0)});
  buildDress(grp,W.dress);
  buildHorizon(grp);
  buildWorldMap2D();terBake(grp);strInit(grp);precompile();lodBuild(grp);
}
function buildVegetationGeo(){
  if(R3.grassGeo&&R3.grassGeo.attributes&&R3.grassGeo.attributes.position)return R3.grassGeo;
  const cg=trackGeo(new THREE.BufferGeometry()),P=[],U=[],I=[];for(let k=0;k<3;k++){const a=k*PI/3,c=Math.cos(a)*.3,s=Math.sin(a)*.3,o=P.length/3;P.push(-c,0,-s,c,0,s,c,.42,s,-c,.42,-s);U.push(0,0,1,0,1,1,0,1);I.push(o,o+1,o+2,o,o+2,o+3)}
  cg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));cg.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));cg.setIndex(I);cg.computeVertexNormals();const n=cg.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);R3.grassGeo=cg;return cg;
}
let DISC_TEX=null,PORTAL_SH=null;
function discTex(){if(DISC_TEX)return DISC_TEX;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.72,'#fff');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,128,128);DISC_TEX=new THREE.CanvasTexture(c);return DISC_TEX}
function numSprite(txt2,col){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.beginPath();x.arc(64,64,54,0,PI*2);x.fillStyle='rgba(14,10,40,.85)';x.fill();x.lineWidth=7;x.strokeStyle=col;x.stroke();x.fillStyle='#fff';x.font='bold 58px Georgia';x.textAlign='center';x.textBaseline='middle';x.fillText(txt2,64,68);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.SpriteMaterial({map:t,depthWrite:false});m.userData.lv=1;return new THREE.Sprite(m)}
function portalMat(col,a){
  const m=new THREE.ShaderMaterial({uniforms:{uTime:WINDU.uTime,uCol:{value:col3(col)},uA:{value:a}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv;uniform float uTime,uA;uniform vec3 uCol;void main(){vec2 p=vUv*2.-1.;p.x*=.78;float r=length(p),a=atan(p.y,p.x);float sw=sin(a*5.+r*10.-uTime*3.)*.5+.5;float edge=smoothstep(1.,.72,r);float core=exp(-r*r*3.5);vec3 c=uCol*(sw*.9+.35)*edge+vec3(1.)*core*.7;float al=(edge*(.3+.5*sw)+core*.5)*uA;gl_FragColor=vec4(c*al*1.8,al);}'});
  m.userData.lv=1;return m;
}
function buildLandmark(grp,l){
  const i=l.i,Lv=LV[i],E2=ENVS[Lv.th]||ENVS.nature,pal=Lv.pal,done=!!G.done[i],cur=i===unl()&&!done;
  const g=new THREE.Group();g.position.set(l.x,0,l.y);g.userData.rise=1;R3.lmkG[i]=g;
  const fk=E2.floor==='grass'?'cobble':E2.floor;const dm=floorMat(fk,{rep:2.6,tint:E2.floorTint||(fk==='marble'?'#e8dcc4':fk==='obsidian'?pal.f2:'#ffffff'),acc:E2.acc});
  dm.alphaMap=discTex();dm.transparent=true;dm.depthWrite=false;dm.polygonOffset=true;dm.polygonOffsetFactor=-3;dm.userData.lv=1;
  const dg=trackGeo(new THREE.CircleGeometry(4.6,48));dg.rotateX(-PI/2);const disk=new THREE.Mesh(dg,dm);disk.position.y=.03;disk.receiveShadow=true;disk.renderOrder=2;grp.add(disk);disk.position.set(l.x,.03,l.y);
  const metal=E2.wall==='metal';let sm;if(metal)sm=MT.darkMetal;else if(E2.wall==='brick')sm=MT.brick;else{sm=MT.rock.clone();sm.color=col3(E2.stoneTint||pal.wall);sm.metalnessMap=null;sm.roughnessMap=null;sm.metalness=0;sm.roughness=.85;sm.userData.lv=1}
  const inner=new THREE.Group();inner.rotation.y=l.rot;g.add(inner);
  const pg=trackGeo(new THREE.RoundedBoxGeometry(.7,3.2,.7,2,.08));
  for(const s of [-1,1]){const pl=new THREE.Mesh(pg,sm);pl.position.set(s*1.45,1.6,0);pl.castShadow=pl.receiveShadow=true;inner.add(pl);
    const rm=new THREE.MeshBasicMaterial({color:col3(pal.deco).multiplyScalar(done?1.4:2.4),toneMapped:false});rm.userData.lv=1;for(const z of [-.36,.36]){const st=new THREE.Mesh(trackGeo(new THREE.BoxGeometry(.08,2.3,.02)),rm);st.position.set(s*1.45,1.55,z);inner.add(st)}}
  const li=new THREE.Mesh(trackGeo(new THREE.RoundedBoxGeometry(3.8,.55,.95,2,.08)),sm);li.position.y=3.42;li.castShadow=true;inner.add(li);
  const cap=new THREE.Mesh(trackGeo(new THREE.RoundedBoxGeometry(2.4,.3,.7,2,.06)),done?MT.gold:sm);cap.position.y=3.85;cap.castShadow=true;inner.add(cap);
  const pt=new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.2,3.0)),portalMat(done?'#ffd84a':pal.deco,done?.45:1));pt.position.y=1.6;inner.add(pt);
  const ns=numSprite(Lv.boss==='final'?'★':String(i+1),done?'#ffd84a':pal.deco);ns.position.y=4.75;ns.scale.setScalar(1.05);g.add(ns);
  if(cur){const bm=new THREE.Mesh(AK.beamGeo,new THREE.MeshBasicMaterial({map:R3.tex.beam,color:col3(pal.deco).multiplyScalar(1.6),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));bm.material.userData.lv=1;bm.scale.set(4,40,4);bm.position.y=20;g.add(bm);g.userData.beam=bm}
  if(done){const pole=new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(.04,.05,2.8,8)),MT.darkMetal);pole.position.set(l.px*2.9,1.4,l.pz*2.9);pole.castShadow=true;g.add(pole);
    const fm2=new THREE.MeshStandardMaterial({color:0xffd84a,emissive:0x664400,roughness:.5,side:THREE.DoubleSide});fm2.userData.lv=1;const fl2=new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(.9,.55,6,1)),fm2);fl2.position.set(l.px*2.9+.45,2.5,l.pz*2.9);fl2.castShadow=true;g.add(fl2);g.userData.flag=fl2}
  grp.add(g);
  if(l.props.length)buildObstacles(grp,E2,Lv,pal,l.props);
  buildTorchesAt(grp,E2,l.torch);
}
function syncWorldObjs(dt){
  if(R3.lmkG)for(const k in R3.lmkG){const g=R3.lmkG[k],r=g.userData.rise==null?1:g.userData.rise,e=1-Math.pow(1-r,3);g.position.y=-4.5*(1-e)+gH(LMK[k].x,LMK[k].y);if(g.userData.beam)g.userData.beam.material.opacity=.55+.25*Math.sin(tt*2.5);if(g.userData.flag)g.userData.flag.rotation.y=Math.sin(tt*2+Number(k))*.25;
    if(r<1&&Math.random()<.5){const l=LMK[k];glow(l.x+rnd(-2,2),.2,l.y+rnd(-2,2),1.2,'#fff2c0',.5)}}
  for(const it of G.qitems||[]){let v=R3.vis.get(it);if(it.got){if(v){SCENE.remove(v.g);R3.vis.delete(it)}continue}
    if(!v){const g=new THREE.Group(),m=mkTokenModel(it.kind);m.scale.setScalar(.8);g.add(m);const beam=new THREE.Mesh(AK.beamGeo,new THREE.MeshBasicMaterial({map:R3.tex.beam,color:new THREE.Color(1.4,1.3,.7),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));beam.scale.set(.7,2.6,.7);beam.position.y=1.3;g.add(beam);SCENE.add(g);v={g,m,obj:g,qi:true};R3.vis.set(it,v)}
    R3.visSeen&&R3.visSeen.add(it);v.g.position.set(it.x,0,it.y);v.m.position.y=.55+Math.sin(tt*3+it.ph)*.07;v.m.rotation.y=tt*1.6;glow(it.x,.55,it.y,1.2,'#fff2a0',.28)}
  for(const c of G.chests||[]){let v=R3.vis.get(c);
    if(!v){const g=new THREE.Group(),b=new THREE.Mesh(AK.box,MT.wood);b.scale.set(.8,.45,.52);b.position.y=.23;b.castShadow=true;g.add(b);for(const x of [-.28,.28]){const s2=new THREE.Mesh(AK.box,MT.gold);s2.scale.set(.07,.47,.54);s2.position.set(x,.23,0);g.add(s2)}
      const lid=new THREE.Group();lid.position.set(0,.46,-.26);const lm=new THREE.Mesh(AK.box,MT.wood);lm.scale.set(.82,.16,.54);lm.position.set(0,.06,.26);lm.castShadow=true;lid.add(lm);const lk=new THREE.Mesh(AK.box,MT.gold);lk.scale.set(.12,.14,.04);lk.position.set(0,0,.54);lid.add(lk);g.add(lid);
      g.rotation.y=hh(c.x|0,c.y|0)*6;SCENE.add(g);v={g,lid,obj:g};R3.vis.set(c,v)}
    R3.visSeen&&R3.visSeen.add(c);v.g.position.set(c.x,0,c.y);const k=c.open?Math.min(1,c.t*1.6):0;v.lid.rotation.x=-k*1.9;
    if(c.open&&c.t<3){glow(c.x,.7,c.y,2.4*(1-c.t/3),'#fff2a0',.6)}else if(!c.open&&hyp(c.x*T-G.p.x,c.y*T-G.p.y)<5*T)glow(c.x,.5,c.y,.9,'#ffe27a',.15+.1*Math.sin(tt*4))}
}
