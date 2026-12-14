/* =====================================================================
   CINEMÁTICAS DRAMÁTICAS POR CAPÍTULO
   mid: a mitad del capítulo el hábito toma la palabra (cámara baja, cámara lenta, aura oscura)
   end: al abrirse la puerta, momento de reflexión antes de cruzar
   boss: cambio de fase de los jefes (al 50% de vida)
   ===================================================================== */
const DRAMA=[
 {foe:'LA EVASIÓN',mid:[['E','¿Para qué estudiar? Afuera hay cosas más divertidas... ven conmigo.'],['N','Siempre que algo me cuesta, apareces tú.'],['F','Y siempre que la enfrentaste, ganaste. Mírala a los ojos.']],end:[['N','Lo terminé. Y nadie creía que lo haría...'],['F','Yo sí. Esa puerta es solo la primera de muchas.']]},
 {foe:'LAS TAREAS INÚTILES',mid:[['E','¡Llena este formulario! ¡Ahora este otro! ¡Urgente, urgente!'],['N','Mucho movimiento... y ningún avance.'],['F','Aprende a distinguir lo urgente de lo importante. Eso vale más que cualquier crédito.']],end:[['N','Admitido. Mi nombre está en la lista.'],['F','Guarda ese papel. Algún día lo vas a mirar con orgullo.']]},
 {foe:'EL ESTRÉS',mid:[['E','Nada compila. Nada funciona. Todos se van a dar cuenta.'],['N','Respira. Un error a la vez.'],['F','El estrés grita, pero el código no miente: sigue depurando.']],end:[['N','Funcionó... ¡funcionó!'],['F','Ese grito de alegría lo vas a repetir mil veces más.']]},
 {foe:'LA DUDA',mid:[['E','¿De verdad crees que tu tesis importa? Otros lo hicieron mejor.'],['N','Puede ser. Pero esta es la mía.'],['F','Esa respuesta la debilitó más que cualquier espada.']],end:[['N','Tesis aprobada... lo logré.'],['F','Y lo lograste desde la primera vez que no te rendiste.']]},
 {foe:'LAS TAREAS INÚTILES',mid:[['E','¡Reunión de una hora para decidir otra reunión!'],['N','Vine a construir, no a llenar calendarios.'],['F','Defiende tu tiempo. Es tu herramienta más valiosa.']],end:[['N','Tres contratos. Ya no soy la persona nueva.'],['F','Pronto alguien te va a mirar como tú me miras a mí.']]},
 {boss:[['E','Mírate... tiemblas. Sabes que no mereces nada de esto.'],['N','Tiemblo, sí. Pero sigo aquí.'],['F','¡Eso es! El valor no es no temer: es avanzar temblando.']]},
 {foe:'LA EVASIÓN',mid:[['E','Gástalo todo hoy. El futuro puede esperar.'],['N','El futuro soy yo... y no quiero hacerlo esperar.'],['F','Cada moneda guardada es un regalo para mí. Gracias.']],end:[['N','Mi primer capital. Pequeño, pero mío.'],['F','Lo pequeño, constante, se vuelve enorme. Ya lo verás.']]},
 {foe:'EL ESTRÉS',mid:[['E','Si el proyecto falla, será tu culpa. Solo tuya.'],['N','No estoy en esto sin nadie. Tengo un equipo.'],['F','Un equipo que confía en ti vale más que cualquier plan perfecto.']],end:[['N','Lo entregamos. Juntos.'],['F','Así se lidera: celebrando con los demás.']]},
 {foe:'LA DUDA',mid:[['E','El mercado se cae. Vende todo, ¡ya!'],['N','No. Esperé por esto. Sé lo que estoy haciendo.'],['F','La paciencia también es una forma de valentía.']],end:[['N','Mi dinero trabaja mientras duermo.'],['F','Ahora úsalo para construir algo que te represente.']]},
 {foe:'EL MIEDO',mid:[['E','Deja lo seguro y lo perderás todo.'],['N','O lo gano todo. Prefiero intentarlo.'],['F','Ese salto fue el más importante de nuestra vida.']],end:[['N','Cinco clientes. Esto ya es una empresa.'],['F','Y apenas empieza. El valle sigue creciendo.']]},
 {foe:'LA DUDA',mid:[['E','Años de experiencia y aun así vas a reprobar.'],['N','La experiencia no se evapora frente a un examen.'],['F','Ya sabías todo esto. Solo faltaba ponerle sello.']],end:[['N','Aprobado. Las cuatro.'],['F','Ahora nadie puede discutir lo que sabes.']]},
 {foe:'LAS TAREAS INÚTILES',mid:[['E','¡Diez mil registros duplicados! ¡Nunca vas a terminar!'],['N','Uno por uno. Con método. Como siempre.'],['F','Así se migra un sistema... y así se transforma una vida.']],end:[['N','Todo migrado. Ni un dato perdido.'],['F','Te mereces un descanso. Aunque sé que no lo vas a tomar.']]},
 {boss:[['E','¿Cansancio? Eso es para los débiles. Sigue, sigue, sigue...'],['N','No. Esta vez voy a parar a tiempo.'],['F','Descansar no es rendirse: es recargar para ganar.']]},
 {foe:'LA DUDA',mid:[['E','Hazlo tú. Ellos lo van a arruinar.'],['N','Si lo hago todo yo, nadie crece.'],['F','Enseñar es multiplicarte. Confía.']],end:[['N','Ya no me necesitan para todo...'],['F','Ese es el mejor halago que puede recibir quien lidera.']]},
 {foe:'EL ESTRÉS',mid:[['E','Cada decisión puede hundir a la empresa entera.'],['N','O puede llevarla más lejos que nunca.'],['F','Decide con datos, con calma... y con el corazón.']],end:[['N','La visión está clara. Y el equipo la entiende.'],['F','Ahora tu voz guía a muchos. Úsala bien.']]},
 {foe:'LA DUDA',mid:[['E','Es demasiado grande para ti. Van a elegir a otro.'],['N','Prepararé cada detalle. Que elijan con hechos.'],['F','Las grandes oportunidades se ganan en las noches que nadie ve.']],end:[['N','¡Firmado! El contrato más grande de nuestra historia.'],['F','Respira. Disfrútalo. Te lo ganaste.']]},
 {boss:[['E','Otra vez. Desde cero. Todavía no es suficiente.'],['N','Es suficiente. Y está bien hecho.'],['F','Lo perfecto es enemigo de lo hecho. ¡Termina esto!']]},
 {foe:'LA EVASIÓN',mid:[['E','Revisa el correo. Solo un minuto. Nadie lo va a notar.'],['N','Ellos sí lo notan. Siempre lo notan.'],['F','Este momento no vuelve. Quédate aquí.']],end:[['N','Gracias por esperarme...'],['F','El éxito sin ellos no habría tenido sentido.']]},
 {foe:'EL MIEDO',mid:[['E','Cuando te vayas, nadie te recordará.'],['N','No busco que me recuerden. Busco que sigan creciendo.'],['F','Eso, exactamente eso, es un legado.']],end:[['N','Las semillas están plantadas.'],['F','Solo falta él. Tu mayor miedo te espera.']]},
 {boss:[['E','Todo lo que construiste... puedo hacerlo desaparecer.'],['N','Lo construí paso a paso. Y paso a paso te voy a vencer.'],['F','¡No postergues ni un segundo más! ¡Ahora!']]}
];
DRAMA.forEach((d,i)=>{const L=LV[i];if(!L)return;if(d.foe)L.foe=d.foe;if(d.mid||d.end)L.drama={mid:d.mid,end:d.end};if(d.boss&&L.bcfg)L.bcfg.mid=d.boss});
/* ---- utilidades de encuadre ---- */
function heroLow(hx,hz,f,k){return CV([hx+Math.cos(f)*1.35+Math.cos(f+PI/2)*.55,.42+k*.08,hz+Math.sin(f)*1.35+Math.sin(f+PI/2)*.55],[hx,1.12,hz],.62)}
const pickC=(c,i)=>Array.isArray(c)?c[i%c.length]:c;
function faceCam(x,z,hy,toA,d,side,low,fov){return k=>{const dd=d-k*.2,a2=toA+PI/2;return CV([x+Math.cos(toA)*dd+Math.cos(a2)*side,hy-low+k*.05,z+Math.sin(toA)*dd+Math.sin(a2)*side],[x,hy,z],fov)}}
function dLines(lines,foe,cams,fut){
  let ie=0,in2=0,if2=0;
  return lines.map(([w,say],li)=>w==='E'?{who:foe,say,v:1,cam:pickC(cams.E,ie++),on:()=>{G.shk=Math.max(G.shk,6);sfx('roar')}}:w==='N'?{who:'N',say,cam:pickC(cams.N,in2++),on:()=>{if(li>0&&lines[li-1][0]==='E')actEmo(G.p,'resolve',2)}}:{who:'F',say,cam:pickC(cams.F,if2++),on:c=>{if(fut&&!c.fut){c.fut=fut();sfx('appear')}},tick:(dt,c)=>{if(c.fut)c.fut.a=Math.min(1,c.fut.a+dt*1.4)}});
}
function dramaMid(L,after){
  if(whenIdle(()=>dramaMid(L,after)))return;
  const p=G.p,hx=p.x/T,hz=p.y/T,f=p.an?p.an.vf:p.face;
  let da=f;const e=G.enemies.find(o=>!o.dead);if(e)da=Math.atan2(e.y/T-hz,e.x/T-hx);
  let vx=hx+Math.cos(da)*4.6,vz=hz+Math.sin(da)*4.6;
  if(vx<2||vx>G.w-2||vz<2||vz>G.h-2){da=Math.atan2(G.h/2-hz,G.w/2-hx);vx=hx+Math.cos(da)*4.6;vz=hz+Math.sin(da)*4.6}
  vx=clamp(vx,2,G.w-2);vz=clamp(vz,2,G.h-2);
  const fa=Math.atan2(vz-hz,vx-hx),F=futSpot([hx+Math.cos(fa+2.2)*1.9,hz+Math.sin(fa+2.2)*1.9],hx,hz),H=[hx,hz];
  p.faceOv=fa;
  const tF=Math.atan2(hz-F[1],hx-F[0]);
  const cams={E:[faceCam(vx,vz,3.05,fa+PI,3.7,1.15,.95,.44),k=>CV([hx-Math.cos(fa)*1.6+Math.cos(fa+PI/2)*.8,1.25,hz-Math.sin(fa)*1.6+Math.sin(fa+PI/2)*.8],[vx,2.05-k*.1,vz],.64-k*.05),faceCam(vx,vz,3.15,fa+PI,3.2,-1.2,.6,.4)],
    N:[k=>heroLow(hx,hz,fa,k),faceCam(hx,hz,1.2,fa,1.35,-.4,.22,.55)],F:[faceCam(F[0],F[1],1.22,tF,1.45,.35,.2,.55),twoShot(H,F,'F')]};
  const beats=[
    {d:2.2,on:c=>{actEmo(G.p,'shock',1.9);c.vfx={x:vx,z:vz,c:FOE_COL[L.foe]||'#5a1a7a'};c.foe={x:vx,z:vz,face:Math.atan2(hz-vz,hx-vx),k:L.foe,t:0,out:0};sfx('grow');G.shk=5},cam:k=>CV([hx+Math.cos(fa+PI*.75)*(6.5-k*3),4.2-k*3,hz+Math.sin(fa+PI*.75)*(6.5-k*3)],[vx,1+k*1.1,vz],.8)},
    {d:1.8,banner:{a:L.foe||'UN HÁBITO',b:'quiere detenerte',n:''},cam:k=>CV([vx+Math.cos(fa+PI)*(4.2-k*.5)+Math.cos(fa+PI/2)*1.2,1.05+k*.15,vz+Math.sin(fa+PI)*(4.2-k*.5)+Math.sin(fa+PI/2)*1.2],[vx,2.15,vz],.72),on:()=>{sfx('roar');G.shk=8}},
    {d:.1,banner:null}
  ].concat(dLines(L.drama.mid,L.foe||'EL HÁBITO',cams,()=>{const fu=futAt(F[0]*T,F[1]*T,Math.atan2(hz-F[1],hx-F[0]));fu.a=0;return fu}));
  beats.push({d:1.4,tick:(dt,c)=>{if(c.fut)c.fut.a=Math.max(0,c.fut.a-dt*1.5)},cam:k=>CV([vx+Math.cos(fa+PI)*5,2.2,vz+Math.sin(fa+PI)*5],[vx,1.6-k,vz],.8),on:c=>{if(c.foe)c.foe.out=1;sfx('spawn');G.shk=6}});
  beats.push({d:.9,cam:(k,prev)=>lerpCam(prev,gameCam(),k*k*(3-2*k))});
  cine(beats,()=>{G.ghost=null;after&&after()},{bars:58,drama:1});
}
function dramaEnd(L,doorBeats){
  const p=G.p,hx=p.x/T,hz=p.y/T,d=doorInfo(),fa=Math.atan2(d.z-hz,d.x-hx),F=futSpot([hx+Math.cos(fa-1.2)*1.8,hz+Math.sin(fa-1.2)*1.8],hx,hz),H=[hx,hz];
  p.faceOv=fa;
  const tF=Math.atan2(hz-F[1],hx-F[0]),tH=Math.atan2(F[1]-hz,F[0]-hx);
  const cams={N:[faceCam(hx,hz,1.2,tH,1.35,.4,.22,.55),twoShot(H,F,'N'),k=>heroLow(hx,hz,tH,k)],F:[faceCam(F[0],F[1],1.22,tF,1.45,-.35,.2,.55),twoShot(H,F,'F')],E:twoShot(H,F,'F')};
  const beats=[{d:2.4,on:()=>{p.an.pose='victory';sfx('reveal')},cam:orbitCam(hx,hz,3.4,1.2,fa+PI*.85,fa+PI*1.35,1,.78)},
    {d:1.2,on:c=>{p.an.pose=null;c.fut=futAt(F[0]*T,F[1]*T,Math.atan2(hz-F[1],hx-F[0]));c.fut.a=0;sfx('appear')},tick:(dt,c)=>{c.fut.a=Math.min(1,c.fut.a+dt)},cam:k=>CV([hx+Math.cos(fa+PI)*3.2,1.6,hz+Math.sin(fa+PI)*3.2],[(hx+F[0])/2,1,(hz+F[1])/2],.76)}]
   .concat(dLines(L.drama.end,'',cams,null));
  beats.push({d:1,tick:(dt,c)=>{if(c.fut)c.fut.a=Math.max(0,c.fut.a-dt*1.3)},cam:k=>CV([hx+Math.cos(fa+PI)*3.2,1.6+k*.8,hz+Math.sin(fa+PI)*3.2],[d.x,1,d.z],.78),on:()=>sfx('door')});
  cine(beats.concat(doorBeats),()=>{msg('¡La salida está abierta! Cruza hacia tu siguiente etapa',3.2)},{bars:52});
}
function bossDrama(e){
  const p=G.p,hx=p.x/T,hz=p.y/T,X=e.x/T,Z=e.y/T,R=e.type==='boss'?e.r/T:.5,fa=Math.atan2(Z-hz,X-hx),F=futSpot([hx-Math.cos(fa)*1.6+Math.cos(fa+PI/2)*1.4,hz-Math.sin(fa)*1.6+Math.sin(fa+PI/2)*1.4],hx,hz),H=[hx,hz];
  p.faceOv=fa;G.projs=[];
  const bh=e.type==='boss'?R*1.4:1.1;
  const tF=Math.atan2(hz-F[1],hx-F[0]);
  const cams={E:[k=>faceCam(e.x/T,e.y/T,bh+.25,fa+PI,e.type==='boss'?R*2.2+1.6:1.9,.6,bh*.5,.58)(k),k=>CV([X-Math.cos(fa)*(R*3+1.4)+Math.cos(fa+PI/2)*.8,.35+k*.15,Z-Math.sin(fa)*(R*3+1.4)+Math.sin(fa+PI/2)*.8],[X,bh+.2,Z],.7-k*.06)],
    N:[k=>heroLow(hx,hz,fa,k),faceCam(hx,hz,1.2,fa,1.35,-.4,.22,.55)],F:[faceCam(F[0],F[1],1.22,tF,1.45,.35,.2,.55),twoShot(H,F,'F')]};
  const beats=[{d:1.4,on:c=>{actEmo(G.p,'shock',1.5);c.vfx={x:X,z:Z,c:'#7a1a3a',c2:'#ff5470'};sfx('roar');G.shk=9;shockAt(e.x,e.y,1.2)},cam:k=>CV([X-Math.cos(fa)*(R*4+3)*(1-k*.3),1+k*.5,Z-Math.sin(fa)*(R*4+3)*(1-k*.3)],[X,bh,Z],.82)},
    {d:1.6,banner:{a:e.name,b:'¡Se enfurece!',n:''},cam:k=>CV([X-Math.cos(fa)*(R*3+2),.4,Z-Math.sin(fa)*(R*3+2)],[X,bh+.3,Z],.7),on:()=>sfx('grow')},{d:.1,banner:null}]
   .concat(dLines(G.L.bcfg.mid,e.name,cams,()=>{const fu=futAt(F[0]*T,F[1]*T,Math.atan2(hz-F[1],hx-F[0]));fu.a=0;return fu}));
  beats.push({d:1,tick:(dt,c)=>{if(c.fut)c.fut.a=Math.max(0,c.fut.a-dt*1.5)},cam:(k,prev)=>lerpCam(prev,gameCam(),k*k*(3-2*k)),on:()=>{sfx('roar');G.shk=8}});
  cine(beats,()=>{e.flash=.2;msg('¡'+e.name+' se enfurece! ¡No le des tregua!',2.8)},{bars:58,drama:1});
}
/* ---------------- encarnación dramática del hábito ---------------- */
const FOE_COL={'LA EVASIÓN':'#38e8ff','LAS TAREAS INÚTILES':'#ffd84a','EL ESTRÉS':'#ff3b5c','LA DUDA':'#b9a8e8','EL MIEDO':'#a060ff'};
/* tela del espectro: pliegues, tejido, runas brillantes y bordes rasgados */
let FOE_TEX=null;
function foeTex(){
  if(FOE_TEX)return FOE_TEX;const N=512,mk=()=>{const c=document.createElement('canvas');c.width=c.height=N;return c};
  const cm=mk(),x=cm.getContext('2d'),ch=mk(),h=ch.getContext('2d'),ce=mk(),e=ce.getContext('2d'),ca=mk(),a=ca.getContext('2d');
  const id=x.createImageData(N,N),ih=h.createImageData(N,N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=i/N,v=j/N,fold=.5+.5*Math.sin(u*PI*2*14+Math.sin(v*9+u*20)*1.4),weave=((i>>1)+(j>>1))%2?.04:0,n=fbm2(u*24,v*24);
    const hv=fold*.7+weave+n*.25,c=10+fold*16+n*14+weave*60,o=(j*N+i)*4;id.data[o]=c*.8;id.data[o+1]=c*.62;id.data[o+2]=c*1.05;id.data[o+3]=255;ih.data[o]=ih.data[o+1]=ih.data[o+2]=hv*255;ih.data[o+3]=255}
  x.putImageData(id,0,0);h.putImageData(ih,0,0);
  e.fillStyle='#000';e.fillRect(0,0,N,N);
  const R=rng(77);const glyph=(ctx,cx,cy,sz,w)=>{ctx.lineWidth=w;ctx.beginPath();const n=3+((R()*3)|0);let px=cx+(R()-.5)*sz,py=cy+(R()-.5)*sz;ctx.moveTo(px,py);for(let k=0;k<n;k++){px=cx+(R()-.5)*sz;py=cy+(R()-.5)*sz;ctx.lineTo(px,py)}ctx.stroke();if(R()<.5){ctx.beginPath();ctx.arc(cx,cy,sz*.22,0,PI*2);ctx.stroke()}};
  for(const [ctx,col,w] of [[e,'#fff',4],[h,'#000',5],[x,'rgba(150,120,200,.35)',3]]){ctx.strokeStyle=col;ctx.lineCap='round';const R0=rng(77);for(let k=0;k<16;k++){const cx=16+k*32,cy=N*(1-.56);const r=R;glyph(ctx,cx,cy+(k%2?8:-8),22,w)}
    ctx.beginPath();ctx.moveTo(0,N*(1-.5));ctx.lineTo(N,N*(1-.5));ctx.moveTo(0,N*(1-.62));ctx.lineTo(N,N*(1-.62));ctx.lineWidth=w*.6;ctx.stroke()}
  e.strokeStyle='rgba(255,255,255,.55)';e.lineWidth=2;for(let k=0;k<26;k++){let px=R()*N,py=N*(1-.25-R()*.6);e.beginPath();e.moveTo(px,py);for(let s=0;s<6;s++){px+=(R()-.5)*30;py+=R()*22;e.lineTo(px,py)}e.stroke()}
  a.fillStyle='#fff';a.fillRect(0,0,N,N);a.fillStyle='#000';for(let i=0;i<N;i+=10){const d=18+R()*70;a.beginPath();a.moveTo(i,0);a.lineTo(i+5,d);a.lineTo(i+10,0);a.fill();if(R()<.25){a.beginPath();a.ellipse(i+5,d+20+R()*40,3+R()*6,5+R()*10,0,0,PI*2);a.fill()}}
  const T0=c=>{const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;return t};
  const map=T0(cm);map.colorSpace=THREE.SRGBColorSpace;
  FOE_TEX={map,normal:T0(cvNormal(ch,5)),emis:T0(ce),alpha:T0(ca)};return FOE_TEX;
}
function mkFoeVis(kind){
  const col=FOE_COL[kind]||'#a060ff',g=new THREE.Group(),body=new THREE.Group();g.add(body);const FT=foeTex();
  const u={uTime:WINDU.uTime,uSp:{value:0}};
  const mCloak=new THREE.MeshPhysicalMaterial({map:FT.map,normalMap:FT.normal,normalScale:new THREE.Vector2(1.4,1.4),emissiveMap:FT.emis,emissive:lc(col),emissiveIntensity:1.6,alphaMap:FT.alpha,alphaTest:.5,side:THREE.DoubleSide,roughness:.82,sheen:1,sheenRoughness:.35,sheenColor:lc(col).multiplyScalar(.35),transparent:false});
  mCloak.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);sh.vertexShader='uniform float uTime,uSp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat fv=clamp(.42-position.y,0.,1.);transformed.xz*=1.+fv*fv*(.18+.08*sin(uTime*2.3+position.x*4.))*(1.+uSp);transformed.y+=sin(uTime*3.+atan(position.z,position.x)*5.)*.03*fv;')};
  mCloak.customProgramCacheKey=()=>'foeCloak';
  const mHood=new THREE.MeshPhysicalMaterial({map:FT.map,normalMap:FT.normal,roughness:.85,sheen:1,sheenColor:lc(col).multiplyScalar(.3),emissiveMap:FT.emis,emissive:lc(col),emissiveIntensity:.6,side:THREE.DoubleSide});
  const mMetal=new THREE.MeshPhysicalMaterial({color:0x14121a,metalness:.95,roughness:.28,clearcoat:1,clearcoatRoughness:.15,emissive:lc(col),emissiveIntensity:.08});
  const mEye=new THREE.MeshBasicMaterial({color:lc(col).multiplyScalar(3.2),toneMapped:false,transparent:true});
  const cl=new THREE.Mesh(AK.cloak,mCloak);cl.scale.set(3.1,3.4,3.1);cl.position.y=1.6;cl.castShadow=true;body.add(cl);
  const cl2=new THREE.Mesh(AK.cloak,mCloak);cl2.scale.set(2.4,2.2,2.4);cl2.position.y=2.35;cl2.rotation.y=.4;body.add(cl2);
  const head=new THREE.Group();head.position.set(-.08,3.2,0);body.add(head);
  const hd=new THREE.Mesh(AK.hood,mHood);hd.scale.setScalar(.68);hd.castShadow=true;head.add(hd);
  const fc=new THREE.Mesh(AK.sph,AK.mVoid);fc.scale.set(.3,.42,.43);fc.position.set(.36,-.04,0);head.add(fc);
  const eyes=[];for(const s of [-1,1]){const e=new THREE.Mesh(AK.sph,mEye);e.scale.set(.045,.05,.17);e.position.set(.62,.04,s*.15);e.rotation.x=-s*.6;head.add(e);eyes.push(e)}
  const jaw=new THREE.Group();jaw.position.set(.6,-.2,0);head.add(jaw);for(let i=0;i<5;i++){const t=new THREE.Mesh(AK.cone,mEye);t.scale.set(.028,.1+(i%2)*.05,.028);t.rotation.z=PI;t.position.set(0,0,-.14+i*.07);jaw.add(t)}
  for(const s of [-1,1]){const hn=new THREE.Mesh(AK.cone,mMetal);hn.scale.set(.09,.6,.09);hn.position.set(-.05,.45,s*.3);hn.rotation.set(s*.55,0,-.35);hn.castShadow=true;head.add(hn)}
  for(let i=0;i<7;i++){const a=-PI*.75+i/6*PI*1.5,c=new THREE.Mesh(AK.cone,mMetal);c.scale.set(.05,.28+(i%2)*.14,.05);c.position.set(Math.cos(a)*.38-.15,.55,Math.sin(a)*.42);c.rotation.set(Math.sin(a)*.4,0,-Math.cos(a)*.4);head.add(c)}
  for(const s of [-1,1])for(let k=0;k<3;k++){const sp=new THREE.Mesh(AK.cone,mMetal);sp.scale.set(.1,.5-k*.1,.1);sp.position.set(-.1+k*.15,2.75+k*.05,s*(.95-k*.12));sp.rotation.set(s*(.6+k*.15),0,-.2+k*.2);sp.castShadow=true;body.add(sp)}
  const core=new THREE.Mesh(AK.sph,new THREE.MeshBasicMaterial({color:lc(col).multiplyScalar(2.4),toneMapped:false}));core.scale.setScalar(.2);core.position.set(.62,2.35,0);body.add(core);
  const arms=[];for(const s of [-1,1]){const a=new THREE.Group();a.position.set(.25,2.5,s*.95);
    const up=new THREE.Mesh(AK.cyl,mHood);up.scale.set(.16,1.1,.16);up.rotation.z=-PI/2;up.position.x=.55;a.add(up);
    const el=new THREE.Group();el.position.x=1.1;a.add(el);const fo=new THREE.Mesh(AK.cyl,mMetal);fo.scale.set(.11,.8,.11);fo.rotation.z=-PI/2;fo.position.x=.4;el.add(fo);
    for(let k=-1;k<=1;k++){const f=new THREE.Mesh(AK.cone,mMetal);f.scale.set(.05,.45,.05);f.position.set(.95,0,k*.1);f.rotation.set(k*.35,0,-PI/2-.45);el.add(f)}
    const gl=new THREE.Mesh(AK.sph,mEye);gl.scale.setScalar(.06);gl.position.set(.8,0,0);el.add(gl);body.add(a);arms.push([a,s,el])}
  const shreds=[];const sg=new THREE.PlaneGeometry(.32,1.5,1,6);sg.translate(0,-.75,0);for(let i=0;i<12;i++){const a=i/12*PI*2,m=new THREE.Mesh(sg,mCloak);m.position.set(Math.cos(a)*1.05,.95,Math.sin(a)*1.05);m.rotation.y=-a;body.add(m);shreds.push([m,a])}
  const orb=[];const mo=new THREE.MeshPhysicalMaterial({color:lc(col),emissive:lc(col),emissiveIntensity:1.4,roughness:.15,clearcoat:1,transparent:true});
  for(let i=0;i<6;i++){let o;
    if(kind==='LA DUDA'){o=new THREE.Mesh(AK.qGeo,AK.mDoubt);o.scale.setScalar(1.3)}
    else if(kind==='LAS TAREAS INÚTILES'){o=new THREE.Mesh(AK.box,new THREE.MeshStandardMaterial({color:0xf4f0e6,roughness:.8,emissive:0x332a10,transparent:true}));o.scale.set(.32,.42,.012)}
    else if(kind==='LA EVASIÓN'){o=new THREE.Group();const b=new THREE.Mesh(AK.box,MT.darkMetal);b.scale.set(.2,.36,.03);o.add(b);const sc=new THREE.Mesh(AK.box,mEye);sc.scale.set(.17,.3,.005);sc.position.z=.02;o.add(sc)}
    else if(kind==='EL ESTRÉS'){o=new THREE.Mesh(new THREE.OctahedronGeometry(.18,0),mo);o.scale.set(1,2.2,1)}
    else{o=new THREE.Mesh(AK.cone,mo);o.scale.set(.1,.55,.1)}
    g.add(o);orb.push(o)}
  g.traverse(o=>{if(o.isMesh&&o.material!==mEye)o.castShadow=true});
  return{g,body,head,jaw,eyes,arms,shreds,orb,mats:[mCloak,mHood,mMetal,mEye,mo],col,u,core};
}
function syncFoe(f,dt){
  R3.foeV=R3.foeV||{};let v=R3.foeV[f.k];if(!v){v=R3.foeV[f.k]=mkFoeVis(f.k);SCENE.add(v.g)}
  for(const k in R3.foeV)R3.foeV[k].g.visible=k===f.k;
  f.t+=dt;if(f.out)f.o2=(f.o2||0)+dt;
  const b=CINE&&CINE.b[CINE.i],sp=b&&b.v?1:0;f.sp=(f.sp||0)+(sp-(f.sp||0))*Math.min(1,dt*5);v.u.uSp.value=f.sp;
  const r=clamp(f.t/1.3,0,1),re=1-Math.pow(1-r,3),o2=clamp(f.o2||0,0,1),al=1-o2,S=(.45+.55*re)*(1-o2*.5);
  v.g.position.set(f.x,-3.4*(1-re)-o2*2.5+Math.sin(tt*1.7)*.12,f.z);v.g.rotation.y=-f.face;v.g.scale.setScalar(S);
  for(const m of v.mats){if(m.transparent)m.opacity=al}
  v.body.rotation.z=Math.sin(tt*1.3)*.05-f.sp*.12;v.body.scale.y=1+Math.sin(tt*2.2)*.015;
  v.head.rotation.set(Math.sin(tt*.9)*.08,0,-.1-f.sp*(.12+Math.sin(tt*9)*.05));v.jaw.position.y=-.2-f.sp*(.2+.8*(CINE?talkLevel(CINE):Math.abs(Math.sin(tt*11))))*.05;
  f.bkT=(f.bkT==null?1.5+Math.random()*3:f.bkT)-dt;if(f.bkT<=0){f.bkP=.14;f.bkT=2+Math.random()*4}if(f.bkP>0)f.bkP-=dt;
  v.eyes.forEach(e=>e.scale.y=.05*(f.bkP>0?.2:1));v.core.scale.setScalar(.2+Math.sin(tt*4)*.03);
  v.arms.forEach(([a,s,el],i)=>{a.rotation.set(s*(.35+Math.sin(tt*2+i)*.2-f.sp*.25),s*(.95+Math.sin(tt*1.4+i)*.2),.25+Math.sin(tt*2.2+i)*.15+f.sp*.7);el.rotation.z=-.4-f.sp*.5+Math.sin(tt*3+i)*.15});
  v.shreds.forEach(([m,a],i)=>{m.rotation.x=Math.sin(tt*3+i)*.25;m.rotation.z=Math.cos(tt*2.4+i*1.3)*.2});
  v.orb.forEach((o,i)=>{const a=tt*1.2+i/v.orb.length*PI*2;o.position.set(Math.cos(a)*2.1,1.6+Math.sin(tt*2+i)*.5+i%2*.6,Math.sin(a)*2.1);o.rotation.set(tt+i,tt*1.3+i,0)});
  if(al>.05){v.g.updateMatrixWorld(true);const ep=v.head.localToWorld(TV.set(.62,.04,0));glow(ep.x,ep.y,ep.z,.6*S,v.col,.3*al);const cp=v.body.localToWorld(TV.set(.62,2.35,0));glow(cp.x,cp.y,cp.z,.8*S,v.col,.22*al);
    glow(f.x,2.6*S,f.z,5*S,v.col,.08*al);
    for(let i=0;i<4;i++){const s2=poolGet('smk',()=>new THREE.Sprite(new THREE.SpriteMaterial({map:R3.tex.smoke,color:0x150c1e,transparent:true,depthWrite:false})));const a=tt*.6+i*1.6;s2.position.set(f.x+Math.cos(a)*1.4*S,.6+((tt*.4+i*.25)%1)*1.8*S,f.z+Math.sin(a)*1.4*S);s2.scale.setScalar(2.6*S);s2.material.opacity=.55*al;s2.material.rotation=a}
    if(state==='cine'&&Math.random()<dt*14)part(f.x*T+rnd(-14,14),f.z*T+rnd(-14,14),v.col,25)}
}
