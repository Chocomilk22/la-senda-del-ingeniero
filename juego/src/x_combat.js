/* =====================================================================
   COMBATE ÉPICO: arsenal seleccionable, ataque pesado, aturdimiento y
   remates, hacha arrojadiza con retorno, ataques señalizados y
   escenarios de bordes orgánicos
   ===================================================================== */
const WPN={
 espada:{n:'Espada del Ingeniero',d:'Equilibrada: combos rápidos y fiables.',reach:1,arc:1.3,dmg:1,spd:1,stn:1,c:'#bff0ff'},
 hacha:{n:'Hacha de Escarcha',d:'T: lánzala y vuelve a pulsar T para que regrese. Congela.',reach:.95,arc:1.45,dmg:1.3,spd:.84,stn:1.3,c:'#7fd8ff',thr:true},
 lanza:{n:'Lanza del Alba',d:'Mucho alcance y estocadas veloces. Pesado: embestida.',reach:1.55,arc:.75,dmg:.9,spd:1.18,stn:.9,c:'#ffe27a'},
 martillo:{n:'Martillo Rúnico',d:'Lento y devastador. Su tercer golpe sacude el suelo.',reach:1.08,arc:1.75,dmg:1.8,spd:.66,stn:1.9,c:'#ff9a5a'}
};
const WPK=['espada','hacha','lanza','martillo'];
function W(){return WPN[(SV&&SV.wpn)||'espada']||WPN.espada}
function wpnKey(){return WPN[SV.wpn]?SV.wpn:'espada'}
function wpnSet(k){if(!WPN[k]||SV.wpn===k)return;const p=G&&G.p;if(p&&p.axe)axeCatch(true);SV.wpn=k;saveSV();sfx('select');if(p){fl(p.x,p.y-24,WPN[k].n,WPN[k].c);ring(p.x,p.y,26,WPN[k].c)}}

/* ---------------- modelos de las armas (mango en +Y, empuñadura en el origen) ---------------- */
function mkWpnModel(k){
  const g=new THREE.Group(),steel=new THREE.MeshPhysicalMaterial({color:0xd8dee8,metalness:1,roughness:.2,clearcoat:1,clearcoatRoughness:.1}),
    wood=new THREE.MeshStandardMaterial({color:0x4a2c18,roughness:.75,map:R3.tex.wood_d||null}),gold=MT.gold,
    rune=c=>new THREE.MeshBasicMaterial({color:lc(c).multiplyScalar(2.4),toneMapped:false}),add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);o.castShadow=true;g.add(o);return o};
  if(k==='hacha'){add(new THREE.CylinderGeometry(.022,.027,.78,10),wood,0,.25,0);add(new THREE.CylinderGeometry(.03,.03,.06,10),gold,0,-.13,0);add(new THREE.CylinderGeometry(.029,.029,.04,10),gold,0,.55,0);
    const s=new THREE.Shape();s.moveTo(0,-.07);s.quadraticCurveTo(.12,-.16,.25,-.2);s.quadraticCurveTo(.3,0,.25,.2);s.quadraticCurveTo(.12,.15,0,.08);s.lineTo(0,-.07);
    const bg=new THREE.ExtrudeGeometry(s,{depth:.026,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2,curveSegments:10});bg.translate(0,0,-.013);
    const b=add(bg,steel,.02,.55,0);const bk=add(new THREE.BoxGeometry(.09,.1,.05),steel,-.04,.55,0);bk.rotation.z=.2;
    const r1=add(new THREE.BoxGeometry(.12,.012,.03),rune('#7fd8ff'),.11,.55,0);r1.rotation.z=.15;const r2=add(new THREE.BoxGeometry(.006,.16,.03),rune('#7fd8ff'),.19,.55,0)}
  else if(k==='lanza'){add(new THREE.CylinderGeometry(.018,.022,1.45,10),wood,0,.35,0);add(new THREE.CylinderGeometry(.028,.028,.05,10),gold,0,1.06,0);add(new THREE.CylinderGeometry(.026,.02,.06,10),gold,0,-.37,0);
    const tip=add(new THREE.OctahedronGeometry(.07,0),steel,0,1.2,0);tip.scale.set(.75,2.6,.32);add(new THREE.BoxGeometry(.012,.22,.034),rune('#ffe27a'),0,1.2,0);
    for(const s of [-1,1]){const f=add(new THREE.ConeGeometry(.024,.12,6),gold,s*.05,1.07,0);f.rotation.z=-s*.9}}
  else if(k==='martillo'){add(new THREE.CylinderGeometry(.026,.03,.68,10),wood,0,.2,0);add(new THREE.CylinderGeometry(.034,.034,.05,10),gold,0,-.13,0);
    const hd=add(new RoundedBoxGeometry2(.36,.2,.2),steel,0,.6,0);add(new THREE.BoxGeometry(.37,.028,.21),gold,0,.67,0);add(new THREE.BoxGeometry(.37,.028,.21),gold,0,.53,0);
    for(const s of [-1,1]){add(new THREE.BoxGeometry(.006,.1,.12),rune('#ff9a5a'),s*.184,.6,0)}add(new THREE.BoxGeometry(.2,.012,.205),rune('#ff9a5a'),0,.6,0)}
  return g;
}
function RoundedBoxGeometry2(x,y,z){return THREE.RoundedBoxGeometry?new THREE.RoundedBoxGeometry(x,y,z,2,.025):new THREE.BoxGeometry(x,y,z)}
function wpnShow(h,k,thrown){
  if(!h.sword)return;h.wpnM=h.wpnM||{};
  if(k!=='espada'&&!h.wpnM[k]){const m=mkWpnModel(k);h.sword.add(m);h.wpnM[k]=m}
  if(h.swordModel)h.swordModel.visible=k==='espada';for(const q in h.wpnM)h.wpnM[q].visible=q===k&&!thrown;
}

/* ---------------- ataque pesado (I) y remates ---------------- */
function heavyStart(){
  const p=G.p;if(p.hv||p.sw>0||p.rl>0||p.jmp>0||p.spin>0)return;
  p.hv={t:0,w:.4/W().spd*.9+.08};p.chg=0;if(p.an)p.an.pose='raise';sfx('charge');
}
function heavyTick(dt){
  const p=G.p,h=p.hv;h.t+=dt;p.moving=false;
  if(Math.random()<dt*40)part(p.x+rnd(-8,8),p.y+rnd(-8,8),W().c,30);
  if(h.t<h.w)return;
  if(p.an)p.an.pose=null;p.hv=null;
  const k=wpnKey(),thrown=!!p.axe,w=W(),dir=p.lock&&!p.lock.dead?Math.atan2(p.lock.y-p.y,p.lock.x-p.x):p.face;p.face=dir;if(p.an)p.an.vf=dir;
  p.combo=3;p.sw=.26;p.swHit=true;p.swDir=dir;p.comboT=0;
  if(k==='lanza'&&!thrown){p.kx+=Math.cos(dir)*320;p.ky+=Math.sin(dir)*320;sfx('dash')}
  const reach=(thrown?20:30*w.reach)*(k==='martillo'?1.15:1),F=1+.25*upLv('filo'),dmg=(thrown?1.6:3.2*w.dmg)*F,arc=k==='martillo'?PI:1.7;
  let ex=null;
  for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;const d=hyp(e.x-p.x,e.y-p.y),a=Math.atan2(e.y-p.y,e.x-p.x);
    if(d<reach+e.r+(k==='martillo'?12:0)&&(Math.abs(angD(a,dir))<arc||d<e.r+8)){
      if(e.stunned&&e.type!=='boss'&&e.type!=='imp'){ex=e;break}
      hurtEnemy(e,dmg,a,300,true,2.6)}}
  if(ex)execute(ex);
  const fx=p.x+Math.cos(dir)*18,fy=p.y+Math.sin(dir)*18;shockAt(fx,fy,k==='martillo'?1.4:.9);ring(fx,fy,k==='martillo'?60:34,w.c);ring(fx,fy,18,'#ffffff');
  for(let i=0;i<14;i++)part(fx,fy,i%2?'#cdbd9a':w.c,120);G.shk=Math.max(G.shk,k==='martillo'?10:7);G.hitstop=Math.max(G.hitstop,.09);G.punch=Math.min(.35,(G.punch||0)+.22);sfx('land');
  if(k==='martillo')for(const e of G.enemies){if(e.dead)continue;const d=hyp(e.x-fx,e.y-fy);if(d<60&&d>reach){hurtEnemy(e,1.5*F,Math.atan2(e.y-fy,e.x-fx),200,true,1.5)}}
}
function execute(e){
  const p=G.p,a=Math.atan2(e.y-p.y,e.x-p.x);e.stunned=false;e.stunT=0;
  hurtEnemy(e,e.hp+99,a,420,true);G.slow2=.7;G.hitstop=.22;G.shk=12;G.punch=.35;G.endX=e.x;G.endY=e.y;
  banner('¡REMATE!','#ffb347',1.2);p.hp=Math.min(G.maxhp,p.hp+2);p.inv=Math.max(p.inv,.8);furyAdd(25);stat('remates');
  for(let i=0;i<30;i++)part(e.x,e.y,i%3?'#ffb347':'#ffffff',180);ring(e.x,e.y,70,'#ffb347');shockAt(e.x,e.y,1.6);sfxAt('nova',e.x,e.y);sfxAt('kill',e.x,e.y);
  finStart(e);
}
function stunAdd(e,v){
  if(e.dead||e.type==='boss'||e.stunned)return;e.stunBy=CO.hitBy||CO.tk;e.stnM=e.stnM||(e.max*1.6+3)*(e.type==='imp'?3:1);e.stn=(e.stn||0)+v;
  if(e.stn>=e.stnM){e.stn=0;e.stunned=true;e.stunT=e.type==='imp'?1.6:2.6;if(e.type==='imp'){e.st='stun';e.t2=1.6;e.shield=false}
    fl(e.x,e.y-e.r-12,'¡ATURDIDO!  I: remate','#ffe27a');ring(e.x,e.y,30,'#ffe27a');sfx('parry')}
}

/* ---------------- hacha arrojadiza ---------------- */
function axeThrow(){
  const p=G.p;if(p.axe||p.sw>0||p.rl>0||p.hv)return;
  const a=p.lock&&!p.lock.dead?Math.atan2(p.lock.y-p.y,p.lock.x-p.x):p.face;p.face=a;if(p.an)p.an.vf=a;
  p.axe={st:'fly',x:p.x+Math.cos(a)*8,y:p.y+Math.sin(a)*8,vx:Math.cos(a)*330,vy:Math.sin(a)*330,t:0,hit:new Set(),stick:null,h:1};
  p.combo=1;p.sw=.2;p.swHit=true;p.swDir=a;sfx('spin');
}
function axeRecall(){const p=G.p;if(!p.axe||p.axe.st==='back')return;p.axe.st='back';p.axe.stick=null;p.axe.hit=new Set();p.axe.t=0;sfx('slow')}
function axeCatch(silent){const p=G.p;p.axe=null;if(silent)return;sfx('block');G.punch=Math.min(.35,(G.punch||0)+.18);G.shk=Math.max(G.shk,4);ring(p.x,p.y,22,'#7fd8ff');furyAdd(4);for(let i=0;i<10;i++)part(p.x,p.y,'#bff0ff',80)}
function axeTick(dt){
  const p=G.p,x=p.axe;if(!x)return;x.t+=dt;const F=1+.25*upLv('filo');
  const hitE=(dmg,frz)=>{for(const e of G.enemies){if(e.dead||x.hit.has(e)||e.spawnT>0)continue;if(hyp(e.x-x.x,e.y-x.y)<e.r+7){x.hit.add(e);const a=Math.atan2(e.y-x.y,e.x-x.x);hurtEnemy(e,dmg*F,a,120,true,1.6);
      if(frz&&!e.dead&&e.type!=='boss'){e.stunT=Math.max(e.stunT||0,1.4);e.frz=1.4;for(let i=0;i<8;i++)part(e.x,e.y,'#bff0ff',70)}return e}}return null};
  if(x.st==='fly'){const nx=x.x+x.vx*dt,ny=x.y+x.vy*dt;
    if(solid(Math.floor(nx/T),Math.floor(ny/T))||x.t>.8){x.st='stuck';x.vx=x.vy=0;sfx('bump');for(let i=0;i<6;i++)part(x.x,x.y,'#cdbd9a',50);return}
    x.x=nx;x.y=ny;const e=hitE(2.4,true);if(e){x.st='stuck';x.stick=e;sfxAt('hit',e.x,e.y)}}
  else if(x.st==='stuck'){if(x.stick){if(x.stick.dead)x.stick=null;else{x.x=x.stick.x;x.y=x.stick.y}}}
  else{const dx=p.x-x.x,dy=p.y-x.y,d=hyp(dx,dy)||1,sp=Math.min(520,180+x.t*900);x.x+=dx/d*sp*dt;x.y+=dy/d*sp*dt;hitE(1.8,false);if(d<12)axeCatch()}
}

/* ---------------- enemios: turnos de ataque y señales ---------------- */
function attackers(){let n=0;for(const e of G.enemies)if(!e.dead&&((e.type==='ev'&&(e.st==='t'||e.st==='d'))||(e.type==='ta'&&(e.st==='w'||e.st==='c'))))n++;return n}
function maxAtk(){return IMPOSIBLE?3:2}
function teleStart(e){e.unbl=!!e.elite&&Math.random()<.6;sfx(e.unbl?'roar':'blip')}

/* ---------------- bordes orgánicos del escenario ---------------- */
function organicEdges(grid,w,h,keep,onlyBorder){
  const S=Math.random()*50;
  if(onlyBorder){for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(grid[y][x]===1)grid[y][x]=5;return}
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    if(grid[y][x])continue;if(keep.some(([kx,ky,r])=>Math.hypot(x-kx,y-ky)<r))continue;
    const u=Math.abs(x-(w-1)/2)/((w-1)/2),v=Math.abs(y-(h-1)/2)/((h-1)/2),r=Math.pow(Math.pow(u,5)+Math.pow(v,5),.2),ed=(1-r)*Math.min(w,h)/2;
    const n=fbm2(x*.21+S,y*.21+S*.7),cor=Math.min(u,v);
    if(ed<.2+n*2.6+(cor>.6?(cor-.6)*7:0))grid[y][x]=5;
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(grid[y][x]===1)grid[y][x]=5;
}

/* ---------------- HUD y 3D ---------------- */
function combatHUD(){
  const p=G.p,k=wpnKey(),w=WPN[k],x=16+5*66,y=486;
  for(const e of G.enemies){if(e.dead||!e.stn||e.type==='boss'||e.stunned)continue;const sp=proj(e.x/T,1.25,e.y/T);if(!sp)continue;const f=clamp(e.stn/(e.stnM||1),0,1);ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(sp[0]-14,sp[1]-3,28,4);ctx.fillStyle='#ffe27a';ctx.fillRect(sp[0]-14,sp[1]-3,28*f,4)}
  if(p.hv){const k2=clamp(p.hv.t/p.hv.w,0,1);bar(430,300,100,6,k2,'#fff2a0',W().c)}
}
function combatSync(dt){
  const p=G.p;
  for(const e of G.enemies){if(e.dead)continue;
    if(e.stunned){if(!(e.stunT>0))e.stunned=false;else{const q=tt*5;for(let i=0;i<3;i++)glow(e.x/T+Math.cos(q+i*2.1)*.32,1.35,e.y/T+Math.sin(q+i*2.1)*.32,.3,'#ffe27a',.7);ringFx(e.x/T,.05,e.y/T,.7,'#ffe27a',.6)}}
    const tl=(e.type==='ev'&&e.st==='t')||(e.type==='ta'&&e.st==='w');
    if(tl){const c=e.unbl?'#ff2a3a':'#ffd84a',pu=.6+.4*Math.sin(tt*30);glow(e.x/T,1.45,e.y/T,.9*pu,c,.9);ringFx(e.x/T,.06,e.y/T,.75+.2*pu,c,.8)}
    if(e.frz>0){e.frz-=dt;glow(e.x/T,.6,e.y/T,1.2,'#9fe0ff',.35)}}
  const x=p.axe;
  if(x){const m=R3.axeFly||(R3.axeFly=(()=>{const g=mkWpnModel('hacha');SCENE.add(g);return g})());m.visible=true;
    m.position.set(x.x/T,x.st==='stuck'?(x.stick?1:.35):.9,x.y/T);if(x.st!=='stuck'){m.rotation.set(PI/2,0,tt*22)}else m.rotation.set(PI/2+.5,0,.6);
    if(x.st!=='stuck')glow(x.x/T,.9,x.y/T,.8,'#7fd8ff',.45);if(x.st==='back')ringFx(x.x/T,.9,x.y/T,.35,'#bff0ff',.6)}
  else if(R3.axeFly)R3.axeFly.visible=false;
}
function drawArsenal(){
  dim();panel(180,60,600,420);txt('ARSENAL',480,92,26,'#ffd84a','center',true,FSER);txt('Elige tu arma · también puedes cambiarla en combate con 1, 2, 3 y 4',480,118,11,'#cfd8ff','center',false);
  WPK.forEach((k,i)=>{const w=WPN[k],y=136+i*68,on=wpnKey()===k;
    uiBtn('',214,y,532,60,()=>wpnSet(k),{draw:(bx,by,bw,bh,sel)=>{txt((i+1)+'',bx+22,by+30,22,w.c,'center');txt(w.n+(on?'   ✓ EQUIPADA':''),bx+46,by+20,16,on?'#ffe27a':'#fff');txt(w.d,bx+46,by+40,11,sel?'#fff':'#a9b4e8')}})});
  uiBtn('VOLVER  [ESC]',380,420,200,36,uiBack,{sz:12});
}
