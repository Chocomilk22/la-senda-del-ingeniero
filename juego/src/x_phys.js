/* =====================================================================
   FÍSICAS DE COLISIÓN DEL VALLE
   Colisionadores circulares (en casillas) para todo lo que se ve sólido y
   no estaba en la rejilla: templos, molinos, árboles gigantes, agujas de
   roca, cuevas, basalto, lava, ruinas, antorchas, santuarios, cofres y
   aldeanos. Se consultan con una tabla espacial, así que no cuestan nada.
   ===================================================================== */
const PHYS={cols:[],h:new Map(),cs:4,key:null};
function physAdd(x,y,r){PHYS.cols.push({x,y,r})}
function physBuild(){
  PHYS.cols=[];PHYS.h=new Map();if(!G||!G.L||!G.L.world)return;const D=(G.wd&&G.wd.dress)||[];
  for(const d of D){const s=d.s||1,x=d.x,y=d.y;
    if(d.t==='temple'){physAdd(x,y,5.3);for(const [ox,oz] of [[-4.6,-4.6],[4.6,-4.6],[-4.6,4.6],[4.6,4.6]])physAdd(x+ox,y+oz,.35)}
    else if(d.t==='mill'){physAdd(x,y,1.25*s)}
    else if(d.t==='gtree'){physAdd(x,y,1.25*s)}
    else if(d.t==='spire'){physAdd(x,y,.95*s);physAdd(x+.9,y+.4,.55)}
    else if(d.t==='cave'){physAdd(x,y,2.5);physAdd(x-Math.cos(d.rot)*1.2,y-Math.sin(d.rot)*1.2,2.2)}
    else if(d.t==='basalt'){physAdd(x,y,1.6)}
    else if(d.t==='lava'){physAdd(x,y,2.05*s)}
    else if(d.t==='ruin'){physAdd(x,y,1.45)}}
  for(const t of G.torches||[])physAdd(t.x,t.z,.28);
  for(const l of G.lmk||[])for(const t of l.torch||[])physAdd(t[0],t[1],.28);
  const Lo=typeof avLayout==='function'?avLayout():null;
  if(Lo)for(const s of Lo.shr){for(let k=0;k<6;k++){const a=k/6*PI*2;physAdd(s.x+Math.cos(a)*3,s.y+Math.sin(a)*3,.34)}
    if(s.id==='sellado'){physAdd(s.x-1,s.y,.42);physAdd(s.x+1,s.y,.42);s.gate=[physCount(),3];for(const ox of [-.5,0,.5])physAdd(s.x+ox,s.y,.32)}
    else physAdd(s.x,s.y,.62);
    if(s.id==='memoria')for(const f of s.ex)physAdd(f[0],f[1],.32);
    if(s.id==='llamas')for(const f of s.ex)physAdd(f[0],f[1],.36)}
  for(let i=0;i<PHYS.cols.length;i++){const c=PHYS.cols[i],cs=PHYS.cs,x0=Math.floor((c.x-c.r)/cs),x1=Math.floor((c.x+c.r)/cs),y0=Math.floor((c.y-c.r)/cs),y1=Math.floor((c.y+c.r)/cs);
    for(let gy=y0;gy<=y1;gy++)for(let gx=x0;gx<=x1;gx++){const k=gx+','+gy;let a=PHYS.h.get(k);if(!a)PHYS.h.set(k,a=[]);a.push(c)}}
  PHYS.key=G.wd;physGate();
}
function physCount(){return PHYS.cols.length}
/* ¿choca un círculo (en píxeles de juego) con algún colisionador? */
function physHit(x,y,r,ent){
  if(!G||!G.L||!G.L.world)return false;if(PHYS.key!==G.wd)physBuild();
  const tx=x/T,ty=y/T,tr=r/T,cs=PHYS.cs,a=PHYS.h.get(Math.floor(tx/cs)+','+Math.floor(ty/cs));
  if(a)for(const c of a){if(c.off)continue;const dx=tx-c.x,dy=ty-c.y,rr=c.r+tr;if(dx*dx+dy*dy<rr*rr)return true}
  /* puerta del santuario sellado: deja de bloquear al abrirse */
  /* cofres y aldeanos: solo para jugadores */
  if(ent&&(ent===G.p||ent===G.p2)){for(const c of G.chests||[]){const dx=tx-c.x,dy=ty-c.y;if(dx*dx+dy*dy<Math.pow(.42+tr,2))return true}
    for(const n of G.npcs||[]){const dx=x-n.x,dy=y-n.y;if(dx*dx+dy*dy<Math.pow(5.5+r,2))return true}}
  return false;
}
/* si algo quedó encima de un colisionador (al cargar o aparecer), lo empuja fuera */
function physUnstick(e){if(!physHit(e.x,e.y,e.r||5,e))return;for(let k=1;k<=24;k++)for(let a=0;a<8;a++){const an=a/8*PI*2,x=e.x+Math.cos(an)*k*4,y=e.y+Math.sin(an)*k*4;if(!blocked(x,y,e.r||5)&&!physHit(x,y,e.r||5,e)){e.x=x;e.y=y;return}}}
function physGate(){const Lo=typeof avLayout==='function'?avLayout():null;if(!Lo)return;for(const s of Lo.shr)if(s.gate&&shrState(s.id).done)for(let i=0;i<s.gate[1];i++){const c=PHYS.cols[s.gate[0]+i];if(c)c.off=true}}
