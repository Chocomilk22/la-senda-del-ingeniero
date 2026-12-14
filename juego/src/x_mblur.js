/* ================= desenfoque de movimiento de cámara (configurable, apagado por defecto) =================
   Usa la profundidad de la escena que ya queda en una textura: con ella reconstruye dónde estaba cada píxel en el
   fotograma anterior y difumina a lo largo de ese recorrido (8 muestras). Solo cuenta el movimiento de la cámara,
   no el de cada personaje. Se salta cuando la cámara no se mueve (no cuesta nada) y en los cortes de plano.
   Va justo después de dibujar la escena y antes de la oclusión: así nunca lee la profundidad del búfer en el que
   escribe. Opciones: NO / SUAVE / FUERTE. */
const MB={pass:null,prev:new THREE.Matrix4(),cur:new THREE.Matrix4(),inv:new THREE.Matrix4(),pp:new THREE.Vector3(),pq:new THREE.Quaternion(),has:false,on:false,cut:false,amt:0};
function mbEnsure(){
  if(MB.pass||!COMP||!COMP.renderTarget1.depthTexture)return MB.pass;
  MB.pass=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null},tDepth:{value:null},uInv:{value:new THREE.Matrix4()},uPrev:{value:new THREE.Matrix4()},uAmt:{value:0}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:[
      'uniform sampler2D tDiffuse;uniform sampler2D tDepth;uniform mat4 uInv;uniform mat4 uPrev;uniform float uAmt;varying vec2 vUv;',
      'void main(){',
      ' float z=texture2D(tDepth,vUv).x;',
      ' vec4 w=uInv*vec4(vUv*2.0-1.0,z*2.0-1.0,1.0);w/=w.w;',
      ' vec4 p=uPrev*w;p/=p.w;',
      ' vec2 v=(vUv-(p.xy*0.5+0.5))*uAmt;float l=length(v);if(l>0.035)v*=0.035/l;',
      ' vec4 c=texture2D(tDiffuse,vUv);',
      ' for(int i=1;i<8;i++){c+=texture2D(tDiffuse,vUv+v*(float(i)/7.0-0.5));}',
      ' gl_FragColor=c/8.0;',
      '}'].join('\n')});
  MB.pass.enabled=false;COMP.insertPass(MB.pass,1);   /* justo tras dibujar la escena */
  return MB.pass;
}
/* antes de cada fotograma del compositor: decide si hace falta y prepara las matrices */
function mbPre(){
  const t=performance.now(),dt=MB.t?(t-MB.t)/1000:1/60;MB.t=t;
  const lv=(SV.opt&&SV.opt.mb)|0;
  if(!lv||!CAM){if(MB.pass)MB.pass.enabled=false;MB.has=false;MB.on=false;return}
  const P=mbEnsure();if(!P){MB.on=false;return}
  CAM.updateMatrixWorld();MB.cur.multiplyMatrices(CAM.projectionMatrix,CAM.matrixWorldInverse);
  /* corte de plano: salto grande de posición o de giro, o vuelta tras una pausa/menú (hueco de más de 0,25 s) → no se difumina ese fotograma */
  const dp=MB.has?MB.pp.distanceTo(CAM.position):0,dq=MB.has?2*Math.acos(Math.min(1,Math.abs(MB.pq.dot(CAM.quaternion)))):0;
  MB.cut=MB.has&&(dp>3||dq>.6||dt>.25);
  let moved=false;if(MB.has&&!MB.cut){const a=MB.cur.elements,b=MB.prev.elements;for(let i=0;i<16;i++)if(Math.abs(a[i]-b[i])>1e-5){moved=true;break}}
  MB.on=moved;P.enabled=moved;
  if(moved){
    const k=(lv===2?.9:.5)*clamp((1/60)/Math.max(1e-3,dt||1/60),.25,1);MB.amt=k;
    P.uniforms.uAmt.value=k;P.uniforms.uInv.value.copy(MB.inv.copy(MB.cur).invert());P.uniforms.uPrev.value.copy(MB.prev);
    P.uniforms.tDepth.value=COMP.readBuffer.depthTexture;
  }
  MB.prev.copy(MB.cur);MB.pp.copy(CAM.position);MB.pq.copy(CAM.quaternion);MB.has=true;
}
