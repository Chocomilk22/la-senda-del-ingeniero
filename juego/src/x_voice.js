/* =====================================================================
   VOCES DE LAS ESCENAS (motor de voz del dispositivo)
   - Usa las voces de alta calidad del sistema (en iPad: «Mejorada» o
     «Premium»), con un timbre, ritmo y pausas distintos por personaje.
   - Divide cada frase en pausas naturales para que no suene de corrido.
   ===================================================================== */
const VOX={ok:typeof speechSynthesis!=='undefined',voices:[],ready:false,unlocked:false,cur:null,q:[]};
function voxLoad(){
  if(!VOX.ok)return;const all=speechSynthesis.getVoices()||[];const es=all.filter(v=>/^es/i.test(v.lang));
  const score=v=>{const n=(v.name+' '+v.voiceURI).toLowerCase();let s=0;
    if(/premium/.test(n))s+=60;if(/enhanced|mejorada|natural|neural/.test(n))s+=40;if(/siri/.test(n))s+=30;if(/compact|eloquence|espeak|robot/.test(n))s-=50;
    if(/es[-_](mx|us|419|ec|co)/i.test(v.lang))s+=12;if(v.localService)s+=4;return s};
  VOX.voices=es.sort((a,b)=>score(b)-score(a));VOX.ready=VOX.voices.length>0;
}
if(VOX.ok){voxLoad();speechSynthesis.onvoiceschanged=voxLoad}
/* iOS solo permite hablar después de un toque o tecla: se desbloquea con la primera interacción */
function voxUnlock(){if(!VOX.ok||VOX.unlocked)return;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u);VOX.unlocked=true}catch(e){}}
addEventListener('keydown',voxUnlock,{once:false});addEventListener('pointerdown',voxUnlock,{once:false});
const isFem=n=>/(a|rosa|carmen|inés|ines|vega|marta|ada|madre|mamá|abuela)$/i.test((n||'').trim().split(/[ ,]/)[0]);
/* perfil de cada personaje: voz, tono y ritmo */
function voxProfile(who,b){
  const V=VOX.voices,pick=i=>V.length?V[Math.min(V.length-1,i)]:null;
  const fem=V.filter(v=>/(paulina|m[oó]nica|marisol|soledad|ang[eé]lica|isabela|francisca|female|mujer|helena|elvira)/i.test(v.name)),
        mal=V.filter(v=>/(jorge|juan|diego|carlos|enrique|pablo|male|hombre|reed|eddy|rocko|grandpa)/i.test(v.name));
  const hero=(SV.vozHeroe==='f'?fem[0]:SV.vozHeroe==='m'?mal[0]:null)||pick(0);
  if(who==='N')return{v:hero,p:1,r:.98};
  if(who==='F')return{v:hero,p:.86,r:.9};
  if(b&&b.v)return{v:mal[0]||pick(1)||pick(0),p:.55,r:.84};
  if(who==='CHISPA')return{v:fem[0]||pick(1)||pick(0),p:1.45,r:1.08};
  const f=isFem(who);return{v:(f?fem[1]||fem[0]:mal[1]||mal[0])||pick(2)||pick(0),p:f?1.06:.92,r:1};
}
function voxStop(){if(!VOX.ok)return;VOX.q=[];try{speechSynthesis.cancel()}catch(e){}VOX.cur=null}
function voxOn(){return VOX.ok&&SV.opt.voz!==false&&A.on}
function voxSay(text,who,b){
  voxStop();if(!voxOn()||!text)return;
  const P=voxProfile(who,b),parts=(text.replace(/\s+/g,' ').match(/[^.!?…,;:]+[.!?…,;:]*/g)||[text]).map(s=>s.trim()).filter(s=>s);
  VOX.cur={who,t:0};
  for(const s of parts){const u=new SpeechSynthesisUtterance(s);if(P.v){u.voice=P.v;u.lang=P.v.lang}else u.lang='es-MX';
    const q=/[?¿]/.test(s),ex=/[!¡]/.test(s);u.pitch=clamp(P.p*(q?1.05:1)*(ex?1.04:1)*(.98+Math.random()*.04),0,2);u.rate=clamp(P.r*(ex?1.04:1)*(.97+Math.random()*.06),.5,1.6);
    u.volume=clamp((SV.opt.sfx==null?.9:SV.opt.sfx)*1.05,0,1);try{speechSynthesis.speak(u)}catch(e){}}
}
function voxSpeaking(){return VOX.ok&&speechSynthesis.speaking}
