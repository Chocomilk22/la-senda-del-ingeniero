/* ================= detección de hardware: punto de partida del modo AUTOMÁTICO =================
   Lee el nombre real de la GPU (si el navegador lo da), la memoria y los núcleos, y elige el preset con el
   que empieza el juego. Después la calidad se sigue ajustando sola con los fotogramas reales: esto solo evita
   empezar demasiado alto en un portátil modesto o demasiado bajo en un equipo para juegos.
   En iPad/iPhone manda el perfil propio de Apple (APL), que ya existía. */
const HW={gpu:'',tier:'',why:''};
const HW_ORD=['baja','media','alta','ultra'];
/* devuelve [preset, motivo] */
function gpuTier(r,mem,cores,mobile){
  const s=String(r||'').toLowerCase();let t,why;
  if(/swiftshader|llvmpipe|softpipe|software|basic render/.test(s)){t='baja';why='sin aceleración gráfica'}
  else if(/rtx\s*(30[7-9]0|40[7-9]0|50[7-9]0)|rx\s*(68|69|78|79|90)\d0/.test(s)){t='ultra';why='GPU dedicada de gama alta'}
  else if(/adreno[^0-9]*([1-5]\d\d|6[0-3]\d)\b|mali-(t|4)|mali-g(3|5)\d\b|powervr|sgx/.test(s)){t='baja';why='GPU de móvil básica'}
  else if(/adreno[^0-9]*(6[4-9]\d|7\d\d|8\d\d)\b|mali-g(7\d|[6-9]\d\d)\b|xclipse|immortalis/.test(s)){t='media';why='GPU de móvil potente'}
  else if(/geforce|nvidia|quadro|rtx|gtx|radeon\s*(rx|pro)|\brx\s*\d{3,4}|intel.*arc|apple m\d/.test(s)){t='alta';why='GPU dedicada'}
  else if(/intel|radeon(\(tm\))?\s*(graphics|vega)|vega\s*\d+\s*graphics/.test(s)){t='media';why='GPU integrada'}
  else{t='alta';why='GPU no identificada (el navegador la oculta)'}
  const cap=i=>{const j=HW_ORD.indexOf(t);if(j>i)t=HW_ORD[i]};
  if(mem&&mem<=2){cap(0);why+=' · poca memoria'}else if(mem&&mem<=4){cap(1);why+=' · memoria justa'}
  if(cores&&cores<=2){cap(1);why+=' · pocos núcleos'}
  if(mobile){cap(1);why+=' · móvil'}
  return[t,why];
}
function hwApply(){
  try{const gl=RN.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');HW.gpu=String(ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)||'')}catch(e){HW.gpu=''}
  const mobile=!APL&&/android|mobile/i.test(navigator.userAgent||'');
  const r=gpuTier(HW.gpu,navigator.deviceMemory,navigator.hardwareConcurrency,mobile);HW.tier=r[0];HW.why=r[1];
  if(!APL&&(SV.opt.q||'auto')==='auto')QL.lvl=HW.tier;
}
