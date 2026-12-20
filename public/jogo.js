'use strict';
const $=id=>document.getElementById(id);

/* ---------- MOTOR 3D EM WEBGL (feito aqui) ---------- */
const cv=$('c'),g=cv.getContext('2d'),fundo=$('fundo'),gf=fundo.getContext('2d'),glc=$('gl');
const gl=glc.getContext('webgl',{antialias:(devicePixelRatio||1)<1.5,premultipliedAlpha:true,powerPreference:'high-performance'});
let W=0,H=0,cam={x:0,y:3,z:0,yaw:0,pitch:0,f:500,cy:0};
let escRes=Math.min(devicePixelRatio||1,1.5),tetoRes=Math.min(devicePixelRatio||1,2);   // resolução interna: sobe e desce sozinha conforme o aparelho aguenta
function redim(){const k=escRes;W=innerWidth;H=innerHeight;
  for(const c of [cv,fundo,glc]){c.width=W*k;c.height=H*k}g.setTransform(k,0,0,k,0,0);gf.setTransform(k,0,0,k,0,0);if(gl)gl.viewport(0,0,glc.width,glc.height)}
addEventListener('resize',redim);
const VS=`attribute vec3 p;attribute vec3 n;attribute vec4 c;attribute float m;attribute vec2 uv;varying vec2 vuv;
uniform mediump vec3 cp;uniform vec3 off;uniform vec4 rot;uniform vec3 proj;uniform float dx;uniform vec2 pv;uniform float ang;uniform float esc;
varying vec3 vn,vw;varying vec4 vc;varying float vm,vz;
void main(){vec3 pp=p*esc,nn=n;if(ang!=0.){float ca=cos(ang),sa=sin(ang);vec2 d=pp.yz-pv;pp.yz=pv+vec2(d.x*ca-d.y*sa,d.x*sa+d.y*ca);nn.yz=vec2(n.y*ca-n.z*sa,n.y*sa+n.z*ca);}vec3 w=pp+off;vec3 q=w-cp;float x=q.x*rot.x-q.z*rot.y,z1=q.x*rot.y+q.z*rot.x;
float y=q.y*rot.z-z1*rot.w,z=z1*rot.z+q.y*rot.w;
float N=.3,F=500.;gl_Position=vec4(x*proj.x+dx*z,y*proj.y+proj.z*z,z*(F+N)/(F-N)-2.*F*N/(F-N),z);
vn=nn;vw=w;vc=c;vm=m;vz=z;vuv=uv;}`;
const FS=`precision mediump float;varying vec3 vn,vw;varying vec4 vc;varying float vm,vz;uniform mediump vec3 cp;uniform sampler2D tex;uniform float usaTex;uniform float ref;uniform vec3 tinta;uniform vec3 acv;uniform float vp;uniform float mate;varying vec2 vuv;
void main(){vec3 cor=vc.rgb;float k=0.;float G=1.-mate*.92,P=0.,C=0.;
float al=vc.a;
if(usaTex>.5){vec3 t=texture2D(tex,vuv).rgb;vec3 mk=texture2D(tex,vuv+vec2(0.,.5)).rgb;k=mk.r;float vid=step(.5,mk.g)*step(mk.r,.3);
 if(vp<.5&&vid>.5)discard;if(vp>.5){if(vid<.5)discard;al=.36;}
 if(k>.5){G=acv.x;P=acv.y;C=acv.z;}
 float l=dot(t,vec3(.3,.59,.11));t=mix(t,tinta*clamp(l/ref,.7,1.25),k);cor=t;}
vec3 base=cor;
if(vm<1.5){vec3 n=normalize(vn),v=normalize(cp-vw);if(dot(n,v)<0.)n=-n;
 vec3 sol=normalize(vec3(.45,.8,-.4));float d=max(dot(n,sol),0.);
 cor=base*(mix(vec3(.34,.30,.42),vec3(.55,.52,.6),n.y*.5+.5)+d*vec3(.75,.66,.55));
 cor+=max(n.z,0.)*vec3(.10,.05,.02);
 if(vm>.5){float e=pow(max(dot(reflect(-sol,n),v),0.),28.);float borda=pow(1.-max(dot(n,v),0.),3.);
  vec3 r=reflect(-v,n);vec3 ceu=mix(vec3(.75,.32,.22),vec3(.12,.1,.3),clamp(r.y*3.,0.,1.));
  cor=mix(cor,ceu,(.12+.4*borda)*G+C*.6)+e*.7*G+P*borda*vec3(.55,.2,.7);cor=mix(cor,vec3(dot(cor,vec3(.33))*1.15),C*.6);}}
else if(vm>2.5){vec3 n=normalize(vn),v=normalize(cp-vw);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);
 float band=.5+.5*sin(vw.y*34.+r.z*6.+r.y*9.);
 cor=mix(vec3(.26,.28,.35),vec3(1.),smoothstep(.2,.75,band));cor*=mix(vec3(1.),base,.85);cor+=pow(max(dot(reflect(-normalize(vec3(.45,.8,-.4)),n),v),0.),20.)*.5;}
float nevoa=clamp((vz-55.)/190.,0.,.85);cor=mix(cor,vec3(.22,.12,.22),nevoa);
gl_FragColor=vec4(cor*al,al);}`;
let prog,buf,loc={},uni={};
if(gl){
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
  buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  for(const [n,t,o] of [['p',3,0],['n',3,3],['c',4,6],['m',1,10]]){const l=gl.getAttribLocation(prog,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,t,gl.FLOAT,false,44,o*4)}
  for(const n of ['dx','cp','rot','proj','off','tex','usaTex','tinta','ref','acv','vp','pv','ang','mate','esc'])uni[n]=gl.getUniformLocation(prog,n);
  gl.useProgram(prog);gl.uniform1f(uni.esc,1);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.BLEND);
}
redim();
// três listas: chão (na ordem), sólidos, brilhos
const L={chao:[],solido:[],brilho:[]};
const malhas=[]; // modelos com textura a desenhar neste quadro
const memo={};
function rgba(c){let r=memo[c];if(r)return r;
  if(c[0]==='#'){let h=c.slice(1);if(h.length===3)h=[...h].map(x=>x+x).join('');const n=parseInt(h,16);r=[(n>>16)/255,(n>>8&255)/255,(n&255)/255,1]}
  else{const a=c.match(/[\d.]+/g).map(Number);r=[a[0]/255,a[1]/255,a[2]/255,a[3]==null?1:a[3]]}
  return memo[c]=r}
// material: 0 fosco, 1 pintura, 2 luz
function poli(pts,cor,mat){
  if(pts.length<3)return;
  let nx=0,ny=0,nz=0;
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1])}
  const c=rgba(cor),chao=pts.every(p=>p[1]<.05),l=chao?L.chao:L.solido,m=mat||0;
  if(chao){nx=0;ny=1;nz=0}
  const v=p=>l.push(p[0],p[1],p[2],nx,ny,nz,c[0],c[1],c[2],c[3],m);
  for(let i=1;i<pts.length-1;i++){v(pts[0]);v(pts[i]);v(pts[i+1])}
}
// halo de luz virado para a câmera
function brilho(x,y,z,r,cor,a){
  const c=rgba(cor),rx=Math.cos(cam.yaw),rz=-Math.sin(cam.yaw),N=12;
  const v=(px,py,pz,al)=>L.brilho.push(px,py,pz,0,1,0,c[0],c[1],c[2],al,2);
  for(let i=0;i<N;i++){const p=i/N*6.283,q=(i+1)/N*6.283;v(x,y,z,a);
    for(const t of [p,q])v(x+Math.cos(t)*r*rx,y+Math.sin(t)*r,z+Math.cos(t)*r*rz,0)}
}
function desenhar(){
  if(!gl)return;
  gl.clearColor(0,0,0,0);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform3f(uni.cp,cam.x,cam.y,cam.z);
  gl.uniform4f(uni.rot,Math.cos(cam.yaw),Math.sin(cam.yaw),Math.cos(cam.pitch),Math.sin(cam.pitch));
  gl.uniform1f(uni.dx,2*(cam.dx||0)/W);
  gl.uniform3f(uni.proj,2*cam.f/W,2*cam.f/H,1-2*cam.cy/H);
  for(const [l,escreve] of [[L.chao,false],[L.solido,true],[L.brilho,false]]){
    if(l.length){gl.depthMask(escreve);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(l),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,l.length/11)}
    l.length=0
    if(escreve)desenharMalhas(0)}
  desenharMalhas(1);
}
/* modelos com textura: malha fixa na placa de vídeo */
function criaMalha(M){
  const m={tex:null,ref:M.ref||.43};if(!gl)return m;
  const b=atob(M.d),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
  const q=new Int16Array(u.buffer),v=new Float32Array(q.length);
  for(let i=0;i<q.length;i++)v[i]=q[i]/(i%8<6?1000:16000);
  m.n=v.length/8;m.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,buf); // as listas dinâmicas não podem cair no buffer do modelo
  let iw=null;
  if(M.i){const c=atob(M.i),w=new Uint8Array(c.length);for(let i=0;i<c.length;i++)w[i]=c.charCodeAt(i);iw=new Uint16Array(w.buffer);
    m.idx=gl.createBuffer();m.n=iw.length;gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.idx);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,iw,gl.STATIC_DRAW)}
  const img=new Image();img.onload=()=>{
    // separa os triângulos de vidro dos opacos: cada passada desenha só o que precisa (metade do trabalho da placa de vídeo)
    try{
      const cn=document.createElement('canvas');cn.width=img.width;cn.height=img.height;const cx=cn.getContext('2d',{willReadFrequently:true});cx.drawImage(img,0,0);
      const Wt=img.width,Ht=img.height,mh=Ht>>1,mk=cx.getImageData(0,mh,Wt,mh).data;
      const vid=(a,b2,c2)=>{const U=(v[a*8+6]+v[b2*8+6]+v[c2*8+6])/3,V=(v[a*8+7]+v[b2*8+7]+v[c2*8+7])/3;
        const px=Math.max(0,Math.min(Wt-1,(U*Wt)|0)),py=Math.max(0,Math.min(mh-1,(V*Ht)|0)),o=(py*Wt+px)*4;return mk[o+1]>=128&&mk[o]<77};
      const nt=Math.floor(m.n/3),op=[],gv=[];
      if(iw){for(let t=0;t<nt;t++){const a=iw[t*3],b2=iw[t*3+1],c2=iw[t*3+2];(vid(a,b2,c2)?gv:op).push(a,b2,c2)}
        const nw=new Uint16Array(op.length+gv.length);nw.set(op);nw.set(gv,op.length);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.idx);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,nw,gl.STATIC_DRAW);m.nOp=op.length;m.nGl=gv.length}
      else{const o1=[],g1=[];for(let t=0;t<nt;t++){(vid(t*3,t*3+1,t*3+2)?g1:o1).push(t)}
        const nv=new Float32Array(v.length);let p=0;for(const t of o1){nv.set(v.subarray(t*24,t*24+24),p);p+=24}for(const t of g1){nv.set(v.subarray(t*24,t*24+24),p);p+=24}
        gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);gl.bufferData(gl.ARRAY_BUFFER,nv,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,buf);m.nOp=o1.length*3;m.nGl=g1.length*3}
    }catch(e){}
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);m.tex=t};
  img.src=M.tex;return m;
}
const MALHA_FUSCA=criaMalha(FUSCA),MALHA_UNO=criaMalha(UNO),MALHA_147=criaMalha(F147),MALHA_TITAN=criaMalha({...TITAN,...TITAN.blocos[0]}),MALHA_AFRICA=criaMalha({...AFRICA,...AFRICA.blocos[0]}),MALHA_BMW=criaMalha({...BMW,...BMW.blocos[0]}),MALHA_OPALA=criaMalha({...OPALA,...OPALA.blocos[0]}),MALHA_CIVIC=criaMalha(CIVIC),MALHA_SAVEIRO=criaMalha(SAVEIRO),MALHAS_GOLF=GOLF.blocos.map(b=>criaMalha({...GOLF,...b}));
const MJOE=criaMalha(JOE_CAR),MJOE_T=criaMalha(JOE_TITAN),MJOE_A=criaMalha(JOE_AFRICA),MJOE_B=criaMalha(JOE_BMW),MCAP_T=criaMalha(CAP_TITAN),MCAP_A=criaMalha(CAP_AFRICA),MCAP_B=criaMalha(CAP_BMW);
const rodasMoto=R=>({f:criaMalha({...R,...R.f}),r:criaMalha({...R,...R.r}),pf:R.pf,pr:R.pr,rf:R.rf,rr:R.rr});
const MRODAS_T=rodasMoto(RODAS_TITAN),MRODAS_A=rodasMoto(RODAS_AFRICA),MRODAS_B=rodasMoto(RODAS_BMW);
function desenharMalhas(passe){
  if(!malhas.length)return;
  const A=n=>gl.getAttribLocation(prog,n),P=A('p'),N=A('n'),C=A('c'),M=A('m'),U=A('uv');
  gl.depthMask(!passe);gl.uniform1f(uni.vp,passe?1:0);gl.enableVertexAttribArray(U);
  gl.disableVertexAttribArray(C);gl.disableVertexAttribArray(M);gl.vertexAttrib4f(C,1,1,1,1);gl.vertexAttrib1f(M,1);
  gl.uniform1f(uni.usaTex,1);
  for(const m of malhas){const M2=m.malha;if(!M2.tex)continue;
    const ini=M2.nGl===undefined?0:(passe?M2.nOp:0),qt=M2.nGl===undefined?M2.n:(passe?M2.nGl:M2.nOp);if(!qt)continue;
    gl.bindBuffer(gl.ARRAY_BUFFER,M2.buf);gl.bindTexture(gl.TEXTURE_2D,M2.tex);gl.uniform1f(uni.ref,M2.ref);
    gl.vertexAttribPointer(P,3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(N,3,gl.FLOAT,false,32,12);gl.vertexAttribPointer(U,2,gl.FLOAT,false,32,24);
    const c=rgba(m.cor);gl.uniform3f(uni.tinta,c[0],c[1],c[2]);{const A=ACABS[m.acab|0]||ACABS[0];gl.uniform3f(uni.acv,A[0],A[1],A[2])}gl.uniform3f(uni.off,m.x,m.y,m.z);gl.uniform1f(uni.mate,m.mate?1:0);gl.uniform1f(uni.esc,m.esc||1);gl.uniform1f(uni.ang,m.ang||0);if(m.pv)gl.uniform2f(uni.pv,m.pv[0],m.pv[1]);if(M2.idx){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,M2.idx);gl.drawElements(gl.TRIANGLES,qt,gl.UNSIGNED_SHORT,ini*2)}else gl.drawArrays(gl.TRIANGLES,ini,qt)}
  if(passe)malhas.length=0;gl.uniform1f(uni.vp,0);gl.depthMask(true);gl.uniform1f(uni.usaTex,0);gl.uniform3f(uni.off,0,0,0);gl.uniform1f(uni.ang,0);gl.uniform1f(uni.mate,0);gl.uniform1f(uni.esc,1);
  // volta ao formato das listas dinâmicas
  gl.disableVertexAttribArray(U);gl.enableVertexAttribArray(C);gl.enableVertexAttribArray(M);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  for(const [n,t,o] of [[P,3,0],[N,3,3],[C,4,6],[M,1,10]])gl.vertexAttribPointer(n,t,gl.FLOAT,false,44,o*4);
}
function fusca(spec,X,Y,Z,giro,e){
  motorista(X,Y,Z,FUSCA.vidro);
  for(const z of FUSCA.eixo)for(const l of [-1,1])roda(X+l*FUSCA.bitola,FUSCA.raio,Z+z,l,spec.roda,giro,FUSCA.raio);
  malhas.push({x:X,y:Y,z:Z,cor:spec.cor,malha:MALHA_FUSCA});
  const tz=Z-2.05,fz=Z+2.05;
  for(const l of [-1,1]){
    if(cam.z<tz+.2)brilho(X+l*.6,Y+.68,tz+.15,.25,'#ff2020',.4);
    brilho(X+l*.58,Y+.72,fz-.2,.35,'#fff2b0',.35);
    if(e&&e.nosOn){const x=X+l*.3,k=.5+Math.random()*.7;poli([[x-.08,.34,tz],[x+.08,.34,tz],[x,.34,tz-k]],'#4fd8ff',2);brilho(x,.34,tz-.3,.35,'#40b0ff',.8)}
  }
  if(spec.asa)asaTipo(spec,X,Z-1.62,1.22+Y,1.4,.3,.4);
}
function golf(spec,X,Y,Z,giro,e){
  motorista(X,Y,Z,GOLF.vidro);
  for(const z of GOLF.eixo)for(const l of [-1,1])roda(X+l*GOLF.bitola,GOLF.raio,Z+z,l,spec.roda,giro,GOLF.raio);
  for(const m of MALHAS_GOLF)malhas.push({x:X,y:Y,z:Z,cor:spec.cor,malha:m});
  const tz=Z-2.15,fz=Z+2.15;
  for(const l of [-1,1]){
    if(cam.z<tz)brilho(X+l*.65,Y+.95,tz-.03,.28,'#ff2020',.4);
    brilho(X+l*.62,Y+.68,fz+.03,.34,FAROL,.35);
    if(e&&e.nosOn){const x=X+l*.4,k=.5+Math.random()*.7;poli([[x-.08,.36,tz],[x+.08,.36,tz],[x,.36,tz-k]],'#4fd8ff',2);brilho(x,.36,tz-.3,.35,'#40b0ff',.8)}
  }
  if(spec.asa)asaTipo(spec,X,Z-1.98,1.30+Y,1.4,.2,.5);
}
function opala(spec,X,Y,Z,giro,e){
  motorista(X,Y,Z,OPALA.vidro);
  for(const z of OPALA.eixo)for(const l of [-1,1])roda(X+l*OPALA.bitola,OPALA.raio,Z+z,l,spec.roda,giro,OPALA.raio);
  malhas.push({x:X,y:Y,z:Z,cor:spec.cor,malha:MALHA_OPALA});
  const tz=Z-2.3,fz=Z+2.3;
  for(const l of [-1,1]){
    if(cam.z<tz)brilho(X+l*.6,Y+.85,tz-.03,.3,'#ff2020',.4);
    brilho(X+l*.55,Y+.72,fz+.03,.38,'#fff2b0',.35);
    if(e&&e.nosOn){const x=X+l*.4,k=.5+Math.random()*.7;poli([[x-.08,.36,tz],[x+.08,.36,tz],[x,.36,tz-k]],'#4fd8ff',2);brilho(x,.36,tz-.3,.35,'#40b0ff',.8)}
  }
  if(spec.asa)asaTipo(spec,X,Z-2.05,1.12+Y,1.5,.25,.5);
}
/* motorista: o personagem "Joe" (sem capacete) sentado, visto pelo vidro transparente */
function motorista(X,Y,Z,v){
  if(!v)return;
  const z0=v[0],z1=v[1],y0=v[2],y1=v[3],hz=v[4]!==undefined?v[4]:z1-(z1-z0)*.34,hy=v[5]!==undefined?v[5]:y0+(y1-y0)*.42;
  malhas.push({x:X,y:Y+hy,z:Z+hz,cor:'#000000',malha:MJOE,mate:1,esc:v[6]||Math.min(1.3,2.9*(y1-y0))});
}
/* ---------- MOTOS: malha do jogador + rodas originais que giram + Joe de capacete ---------- */
function moto(spec,X,Y,Z,giro,e,M,MALHA,PIL,CAP,RD){
  malhas.push({x:X,y:Y,z:Z,cor:'#000000',malha:PIL,mate:1});
  malhas.push({x:X,y:Y,z:Z,cor:'#000000',malha:CAP});
  malhas.push({x:X,y:Y,z:Z,cor:'#000000',malha:RD.f,pv:RD.pf,ang:-giro*.34/RD.rf});
  malhas.push({x:X,y:Y,z:Z,cor:'#000000',malha:RD.r,pv:RD.pr,ang:-giro*.34/RD.rr});
  malhas.push({x:X,y:Y,z:Z,cor:spec.cor,malha:MALHA});
  const tz=Z+M.lant[0],fz=Z+M.luz[0];
  if(cam.z<tz)brilho(X+.1,Y+M.lant[1],tz-.03,.22,'#ff2020',.45);
  brilho(X+.1,Y+M.luz[1],fz+.03,.3,'#fff2b0',.4);
  if(e&&e.nosOn){const k=.5+Math.random()*.7;poli([[X-.06,.36,tz],[X+.06,.36,tz],[X,.36,tz-k]],'#4fd8ff',2);brilho(X,.36,tz-.3,.35,'#40b0ff',.8)}
}
function f147(spec,X,Y,Z,giro,e){
  motorista(X,Y,Z,F147.vidro);
  for(const z of F147.eixo)for(const l of [-1,1])roda(X+l*F147.bitola,F147.raio,Z+z,l,spec.roda,giro,F147.raio);
  malhas.push({x:X,y:Y,z:Z,cor:spec.cor,malha:MALHA_147});
  const tz=Z-1.8,fz=Z+1.8;
  for(const l of [-1,1]){
    if(cam.z<tz)brilho(X+l*.5,Y+.72,tz-.03,.26,'#ff2020',.4);
    brilho(X+l*.5,Y+.62,fz+.03,.32,'#fff2b0',.35);
    if(e&&e.nosOn){const x=X+l*.4,k=.5+Math.random()*.7;poli([[x-.08,.34,tz],[x+.08,.34,tz],[x,.34,tz-k]],'#4fd8ff',2);brilho(x,.34,tz-.3,.35,'#40b0ff',.8)}
  }
  if(spec.asa)asaTipo(spec,X,Z-1.6,1.3+Y-.1,1.2,.14,.4,true);
}
function sedan(spec,X,Y,Z,giro,e,D,MALHA,comp,larg,lam,lamY){
  motorista(X,Y,Z,D.vidro);
  for(const z of D.eixo)for(const l of [-1,1])roda(X+l*D.bitola,D.raio,Z+z,l,spec.roda,giro,D.raio);
  malhas.push({x:X,y:Y,z:Z,cor:spec.cor,malha:MALHA});
  const tz=Z-comp,fz=Z+comp;
  for(const l of [-1,1]){
    if(cam.z<tz)brilho(X+l*larg,Y+lamY,tz-.03,.28,'#ff2020',.4);
    brilho(X+l*(larg-.05),Y+lamY-.12,fz+.03,.34,'#fff2b0',.35);
    if(e&&e.nosOn){const x=X+l*.42,k=.5+Math.random()*.7;poli([[x-.08,.34,tz],[x+.08,.34,tz],[x,.34,tz-k]],'#4fd8ff',2);brilho(x,.34,tz-.3,.35,'#40b0ff',.8)}
  }
  if(spec.asa)asaTipo(spec,X,Z-comp+.2,1.35+Y-.1,1.25,.14,.4,true);
}
function uno(spec,X,Y,Z,giro,e){
  motorista(X,Y,Z,UNO.vidro);
  for(const z of UNO.eixo)for(const l of [-1,1])roda(X+l*UNO.bitola,UNO.raio,Z+z,l,spec.roda,giro,UNO.raio);
  malhas.push({x:X,y:Y,z:Z,cor:spec.cor,malha:MALHA_UNO});
  const tz=Z-1.88,fz=Z+1.88;
  for(const l of [-1,1]){
    if(cam.z<tz)brilho(X+l*.6,Y+.8,tz-.03,.28,'#ff2020',.4);
    brilho(X+l*.55,Y+.66,fz+.03,.35,'#fff2b0',.35);
    if(e&&e.nosOn){const x=X+l*.4,k=.5+Math.random()*.7;poli([[x-.08,.34,tz],[x+.08,.34,tz],[x,.34,tz-k]],'#4fd8ff',2);brilho(x,.34,tz-.3,.35,'#40b0ff',.8)}
  }
  if(spec.asa)asaTipo(spec,X,Z-1.47,1.47+Y-.12,1.3,.14,.4,true); // no 1º tipo é o defletor do teto
}
function paraCam(p){
  const x=p[0]-cam.x,y=p[1]-cam.y,z=p[2]-cam.z,c=Math.cos(cam.yaw),s=Math.sin(cam.yaw);
  const x1=x*c-z*s,z1=x*s+z*c,cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
  return [x1,y*cp-z1*sp,z1*cp+y*sp];
}
const tela2d=p=>[W/2+(cam.dx||0)+p[0]/p[2]*cam.f,cam.cy-p[1]/p[2]*cam.f];

/* ---------- MODELOS ---------- */
// prisma com cantos chanfrados e, se pedido, afinando para cima
function prisma(prof,w,X,Z,Y,cor,corTopo,mat,afina,ch){
  const h=w/2,ys=prof.map(p=>p[1]),y0=Math.min(...ys),y1=Math.max(...ys);
  ch=ch||0;const xs=y=>h-(afina||0)*(y-y0)/((y1-y0)||1);
  const cz=prof.reduce((s,p)=>s+p[0],0)/prof.length,cy=prof.reduce((s,p)=>s+p[1],0)/prof.length;
  // contorno interno (face lateral) recuado pelo chanfro
  const dentro=prof.map(p=>{const dz=cz-p[0],dy=cy-p[1],L=Math.hypot(dz,dy)||1;return [p[0]+dz/L*ch*1.6,p[1]+Math.sign(dy)*Math.min(Math.abs(dy),ch)]});
  const borda=(p,s)=>[X+s*(xs(p[1])-ch),p[1]+Y,Z+p[0]], lado=(p,s)=>[X+s*xs(p[1]),p[1]+Y,Z+p[0]];
  for(let i=0;i<prof.length;i++){
    const j=(i+1)%prof.length,a=prof[i],b=prof[j];
    poli([borda(a,-1),borda(b,-1),borda(b,1),borda(a,1)],corTopo?corTopo(i):cor,corTopo&&corTopo(i)!==cor?1:mat);
    if(ch)for(const s of [-1,1])poli([borda(a,s),borda(b,s),lado(dentro[j],s),lado(dentro[i],s)],cor,mat);
  }
  for(const s of [-1,1])poli(dentro.map(p=>lado(p,s)),cor,mat);
}
function disco(x,y,z,r,cor,n=12,ang=0,mat){
  poli(Array.from({length:n},(_,i)=>{const a=ang+i/n*6.283;return [x,y+Math.sin(a)*r,z+Math.cos(a)*r]}),cor,mat);
}
const RODAS=['#c9ccd1','#e0b23c','#33333a','#b4552d','#d3222a','#f2f2f2','#2aa5ff','#ffffff','#5a5c68','#ffd36a','#4a4c54','#27c46b','#ff7a1a'],
  RODAN=['prata','dourada','preta','cobre','vermelha','branca','azul','cromada','cromada preta','ouro cromado','grafite','verde','laranja'],RCROM=[7,8,9];
const ESTN=['5 raios','10 raios','Turbina','Fechada','6 raios'],AROSN=['Original','Aro +1','Aro +2','Aro +3'],
  FREIOS=[null,'#e0212a','#ffd21f','#2a7bff','#e0b23c'],FREION=['Original','Vermelha','Amarela','Azul','Dourada'],
  FAIXAS=['#e8e8ee','#d3222a','#ffd21f','#2aa5ff','#131316'],FAIXAN=['Branca','Vermelha','Amarela','Azul','Sem faixa'];
let RSPEC={};
const ASAS=['nenhum','aerofólio','GT alto','pato','biplano'],ASAC=[null,'#17171c','#f2f2f2','#d3222a','#e0b23c','#2b2d33'],ASACN=['cor do carro','preta','branca','vermelha','dourada','carbono'];
const NEONS=['','#00e5ff','#ff00c8','#3cff50','#ffe600','#ff2a2a','#ffffff','#9b5cff'],NEONN=['não','azul','rosa','verde','amarelo','vermelho','branco','roxo'];
function asaTipo(spec,X,z,y,w,h,pw,dfl){
  const t=spec.asa,cor=ASAC[spec.asaC|0]||spec.cor,
    pr=(yy,alt)=>{for(const l of [-1,1])prisma([[0,0],[.08,0],[.08,alt],[0,alt]],.07,X+l*pw,z,yy-alt,'#17171c')},
    placa=(yy,k)=>prisma([[-.14*k,0],[.24*k,0],[.24*k,.06],[-.14*k,.08]],w,X,z,yy,cor,null,1,0,.015),
    lateral=(yy,k)=>{for(const s of [-1,1])prisma([[-.18*k,-.07],[.28*k,-.07],[.28*k,.14],[-.18*k,.14]],.04,X+s*w/2,z,yy,'#17171c')};
  if(t===1){if(dfl)prisma([[-.14,0],[.2,0],[.2,.05],[-.14,.07]],w,X,z,y,cor,null,1,0,.012);else{pr(y,h);placa(y,1)}}
  else if(t===2){pr(y+.16,h+.16);placa(y+.16,1.25);lateral(y+.16,1.25)}
  else if(t===3){prisma([[-.1,0],[.2,0],[.15,.06],[-.06,.09]],w*.92,X,z+.08,y-h*.55,cor,null,1,0,.015)}
  else if(t===4){pr(y+.16,h+.16);placa(y,1);placa(y+.16,.8);lateral(y+.08,1)}
}
function roda(x,y,z,lado,tipo,giro,raio){
  const r=raio||.34,e=r/.34,xo=x+lado*.13,xi=x-lado*.13,N=20,pt=(xx,a,rr)=>[xx,y+Math.sin(a)*rr,z+Math.cos(a)*rr];
  const S=RSPEC,f=1+.12*(S.aro|0),fx=FAIXAS[S.faixa|0]||FAIXAS[0],mt=RCROM.includes(tipo)?3:1,aro=RODAS[tipo]||RODAS[0],rr=.2*e*f,xs=xo+lado*.012;
  for(let i=0;i<N;i++){const a=i/N*6.283,b=(i+1)/N*6.283;
    poli([pt(xi,a,r),pt(xi,b,r),pt(xo,b,r),pt(xo,a,r)],'#131316');
    poli([pt(xo+lado*.008,a,rr+.045*e),pt(xo+lado*.008,b,rr+.045*e),pt(xo+lado*.008,b,rr+.016*e),pt(xo+lado*.008,a,rr+.016*e)],fx,1)}
  disco(xo,y,z,r,'#161619',N);
  disco(xo+lado*.004,y,z,rr,'#0a0a0c',16);
  const fr=FREIOS[S.freio|0];
  if(fr){const a0=.35,a1=1.25;poli([pt(xo+lado*.009,a0,.1*e),pt(xo+lado*.009,a0,rr*.96),pt(xo+lado*.009,(a0+a1)/2,rr*.98),pt(xo+lado*.009,a1,rr*.96),pt(xo+lado*.009,a1,.1*e)],fr,1)}
  const est=S.est|0;
  if(est===3){disco(xs,y,z,rr,aro,18,0,mt);for(let i=0;i<5;i++){const a=giro+i*1.257;poli([pt(xs+lado*.004,a-.2,.45*rr),pt(xs+lado*.004,a-.2,.8*rr),pt(xs+lado*.004,a+.2,.8*rr),pt(xs+lado*.004,a+.2,.45*rr)],'#101014')}}
  else{
    const n=[5,10,8,0,6][est],w=[.5,.14,.1,0,.4][est];
    for(let i=0;i<n;i++){const a=giro+i*6.283/n;
      if(est===2)poli([pt(xs,a-.05,.06*e),pt(xs,a+.4,rr),pt(xs,a+.75,rr),pt(xs,a+.25,.06*e)],aro,mt);
      else poli([pt(xs,a-w,.05*e),pt(xs,a-w*.32,rr),pt(xs,a+w*.32,rr),pt(xs,a+w,.05*e)],aro,mt)}
    for(let i=0;i<N;i++){const a=i/N*6.283,b=(i+1)/N*6.283;poli([pt(xs,a,rr),pt(xs,b,rr),pt(xs,b,rr*.9),pt(xs,a,rr*.9)],aro,mt)}}
  disco(xo+lado*.02,y,z,.065*e,aro,10,0,mt);
}
let meuObj=null;
const quadY=(x1,x2,y1,y2,z,cor,m)=>poli([[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z]],cor,m);
const ACABS=[[1,0,0],[0,0,0],[1.7,0,0],[1.2,1,0],[2.4,0,1]],ACABN=['Brilhante','Fosco','Metálico','Perolado','Cromado'];
const BAIXOS=[0,.02,.04,.06],BAIXON=['Original','Rebaixado','Bem baixo','Rastejando'];
const FAROIS=['#eaf4ff','#7fc8ff','#ffe27a','#ff4a4a','#9dff7a','#d98cff'],FAROLN=['Branco','Azul gelo','Amarelo','Vermelho','Verde','Roxo'];
const FOGOS=[null,['#ff8a00','#ffd21f'],['#2d8cff','#9fe0ff'],['#25e06a','#c8ffd8']],FOGON=['Sem chamas','Laranja','Azul','Verde'];
let FAROL=FAROIS[0];
function carro(spec,X,Z,e){
  RSPEC=spec;const n0=malhas.length;FAROL=FAROIS[spec.farol|0]||FAROIS[0];
  carro0(spec,X,Z,e);
  for(let i=n0;i<malhas.length;i++)malhas[i].acab=spec.acab|0;
  const F=FOGOS[spec.fogo|0];
  if(F&&e&&e.largou&&(e.troca>0||e.nosOn)){const c=CARROS[spec.carro],z=Z+c.corpo[0][0]-.05,Y=.3-BAIXOS[spec.baixo|0];
    for(const l of [-1,1]){const x=X+l*c.w*.28,k=.7+Math.random()*1.1;
      poli([[x-.1,Y,z],[x+.1,Y,z],[x,Y+.02,z-k]],F[0],2);poli([[x-.05,Y,z],[x+.05,Y,z],[x,Y+.01,z-k*.55]],F[1],2);brilho(x,Y,z-.25,.45,F[0],.8)}}
}
function carro0(spec,X,Z,e){
  const c=CARROS[spec.carro],h=c.w/2,giro=-(e?e.d:0)/.34;
  const Y=-.05-BAIXOS[spec.baixo|0]+(e&&e.largou&&e.v<15&&!e.derrapa?.03:0);
  const za=c.corpo[0][0],zb=c.corpo[1][0];
  for(const k of [.3,.18,.06])poli([[X-h-k,.012,Z+za-k],[X+h+k,.012,Z+za-k],[X+h+k,.012,Z+zb+k],[X-h-k,.012,Z+zb+k]],'rgba(0,0,0,.24)',2);
  if(spec.neon){const n=NEONS[spec.neon]||'#00e5ff';
    for(const k of [.55,.35,.15]){const a=rgba(n);poli([[X-h-k,.02,Z-1.5-k],[X+h+k,.02,Z-1.5-k],[X+h+k,.02,Z+1.5+k],[X-h-k,.02,Z+1.5+k]],`rgba(${a[0]*255},${a[1]*255},${a[2]*255},.22)`,2)}}
  if(spec.obj){for(const f of spec.obj)poli(f.pts.map(q=>[q[0]+X,q[1],q[2]+Z]),f.rgb?`rgb(${f.rgb.join()})`:spec.cor,1);return}
  if(spec.carro===0){fusca(spec,X,Y+.05,Z,giro,e);return}
  if(spec.carro===3){golf(spec,X,Y+.05,Z,giro,e);return}
  if(spec.carro===4){opala(spec,X,Y+.05,Z,giro,e);return}
  if(spec.carro===5){f147(spec,X,Y+.05,Z,giro,e);return}
  if(spec.carro===9){sedan(spec,X,Y+.05,Z,giro,e,CIVIC,MALHA_CIVIC,2.2,.62,0,.78);return}
  if(spec.carro===10){sedan(spec,X,Y+.05,Z,giro,e,SAVEIRO,MALHA_SAVEIRO,2.2,.6,0,.84);return}
  if(spec.carro===6){moto(spec,X,Y+.05,Z,giro,e,TITAN,MALHA_TITAN,MJOE_T,MCAP_T,MRODAS_T);return}
  if(spec.carro===7){moto(spec,X,Y+.05,Z,giro,e,AFRICA,MALHA_AFRICA,MJOE_A,MCAP_A,MRODAS_A);return}
  if(spec.carro===8){moto(spec,X,Y+.05,Z,giro,e,BMW,MALHA_BMW,MJOE_B,MCAP_B,MRODAS_B);return}
  if(spec.carro===1){uno(spec,X,Y+.05,Z,giro,e);return}
  if(spec.carro===2){chevette(spec,X,Y+.05,Z,giro,e);return}
  c.eixo.forEach(z=>{for(const l of [-1,1])roda(X+l*(h-.06),.34,Z+z,l,spec.roda,giro)});
  prisma(c.corpo,c.w,X,Z,Y,spec.cor,null,1,.03,.09);
  const T=c.teto,vidro=i=>{const a=T[i],b=T[(i+1)%T.length];return Math.abs(b[1]-a[1])>.15?'#16263a':spec.cor};
  prisma(T,c.w-.14,X,Z,Y,spec.cor,vidro,1,.14,.045);
  const tz=Z+za,fz=Z+zb;
  const czT=T.reduce((s,p)=>s+p[0],0)/T.length,cyT=T.reduce((s,p)=>s+p[1],0)/T.length;
  const ys=T.map(p=>p[1]),y0=Math.min(...ys),y1=Math.max(...ys);
  for(const l of [-1,1]){
    const xc=y=>X+l*((c.w-.14)/2-.14*(y-y0)/(y1-y0)+.006);
    poli(T.map(p=>{const y=cyT+(p[1]-cyT)*.72+.01;return [xc(y),y+Y,Z+czT+(p[0]-czT)*.84]}),'#1b3049',1);
    const yb=cyT-.2,yt=cyT+.19;poli([[xc(yb)+l*.004,yb+Y,Z+czT-.05],[xc(yb)+l*.004,yb+Y,Z+czT+.04],[xc(yt)+l*.004,yt+Y,Z+czT+.04],[xc(yt)+l*.004,yt+Y,Z+czT-.05]],spec.cor,1);
    const s=X+l*(h+.004);
    poli([[s,.6+Y,Z+za+.25],[s,.6+Y,Z+zb-.25],[s,.66+Y,Z+zb-.25],[s,.66+Y,Z+za+.25]],spec.cor==='#17171c'?'#ffd21f':'#141418');
    c.eixo.forEach(z=>{const n=14;for(let i=0;i<n;i++){const a=i/n*3.1416,b=(i+1)/n*3.1416,p=(t,r)=>[s+l*.004,.34+Math.sin(t)*r,Z+z+Math.cos(t)*r];poli([p(a,.36),p(b,.36),p(b,.45),p(a,.45)],'#0c0c0f')}});
    // retrovisor
    prisma([[0,0],[.14,0],[.12,.12],[0,.12]],.14,X+l*(h+.03),Z+Math.max(...T.map(p=>p[0]))-.12,.95+Y,spec.cor,null,1);
    // maçaneta
    poli([[s+l*.002,.78+Y,Z-.3],[s+l*.002,.78+Y,Z-.12],[s+l*.002,.82+Y,Z-.12],[s+l*.002,.82+Y,Z-.3]],'#c9ccd1',1);
  }
  // para-choques
  prisma([[za-.07,.34],[za+.14,.34],[za+.14,.52],[za-.07,.52]],c.w+.04,X,Z,Y,'#1a1a1f',null,1,0,.03);
  prisma([[zb-.14,.34],[zb+.07,.34],[zb+.07,.52],[zb-.14,.52]],c.w+.04,X,Z,Y,'#1a1a1f',null,1,0,.03);
  for(const s of [-1,1]){
    quadY(X+s*(h-.14),X+s*(h-.46),.64+Y,.82+Y,tz-.012,'#ff2b2b',2);
    quadY(X+s*(h-.46),X+s*(h-.56),.64+Y,.82+Y,tz-.012,'#ffa000',2);
    quadY(X+s*(h-.14),X+s*(h-.44),.6+Y,.74+Y,fz+.012,'#fff6c0',2);
    if(cam.z<tz)brilho(X+s*(h-.3),.73+Y,tz-.03,.32,'#ff2020',.5);
    brilho(X+s*(h-.29),.67+Y,fz+.05,.4,'#fff2b0',.45);
    disco(X+s*.45,.36,tz-.1,0,'#000');
    prisma([[za-.14,.33],[za+.05,.33],[za+.05,.41],[za-.14,.41]],.11,X+s*(h-.35),Z,Y,'#9a9ca3',null,1);
  }
  quadY(X-.26,X+.26,.54+Y,.7+Y,tz-.014,'#eef0f4');
  quadY(X-.26,X+.26,.67+Y,.7+Y,tz-.016,'#1544b0');
  quadY(X-.28,X+.28,.6+Y,.74+Y,fz+.012,'#101014');
  if(spec.asa){const z=za+.12,y=c.corpo[c.corpo.length-1][1]+(c.teto[0][0]-za<.4?.52:.3);
    for(const s of [-1,1])prisma([[z,y-.34],[z+.08,y-.34],[z+.08,y],[z,y]],.07,X+s*.5,Z,Y,'#17171c');
    prisma([[z-.14,y],[z+.24,y],[z+.24,y+.06],[z-.14,y+.08]],c.w,X,Z,Y,spec.cor,null,1,0,.015);
    for(const s of [-1,1])prisma([[z-.16,y-.07],[z+.26,y-.07],[z+.26,y+.12],[z-.16,y+.12]],.04,X+s*h,Z,Y,'#17171c')}
  if(e&&e.nosOn)for(const s of [-1,1]){const x=X+s*(h-.35),k=.5+Math.random()*.7;
    poli([[x-.08,.37,tz-.14],[x+.08,.37,tz-.14],[x,.37,tz-.14-k]],'#4fd8ff',2);brilho(x,.37,tz-.3,.35,'#40b0ff',.8)}
}
/* ---------- CHEVETTE (modelo 3D) ---------- */
const PARTES=CHEVETTE.partes.map(p=>{const b=atob(p.d),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
  return {...p,v:Float32Array.from(new Int16Array(u.buffer),n=>n/1000)}});
function chevette(spec,X,Y,Z,giro,e){
  motorista(X,Y,Z,CHEVETTE.vidro);
  for(const z of CHEVETTE.eixo)for(const l of [-1,1])roda(X+l*CHEVETTE.bitola,CHEVETTE.raio,Z+z,l,spec.roda,giro,CHEVETTE.raio);
  const s=L.solido;
  for(const p of PARTES){
    if(p.asa&&!spec.asa)continue;
    const c=rgba(p.c==='pintura'?spec.cor:p.c),v=p.v,vid=p.c==='#152338',d=vid?L.brilho:s;   // vidro: translúcido, depois do resto
    for(let i=0;i<v.length;i+=6)d.push(v[i]+X,v[i+1]+Y,v[i+2]+Z,v[i+3],v[i+4],v[i+5],c[0],c[1],c[2],vid?.36:1,p.m);
  }
  const tz=Z-2.04,fz=Z+2.04;
  for(const l of [-1,1]){
    if(cam.z<tz)brilho(X+l*.52,Y+.66,tz-.06,.3,'#ff2020',.45);
    brilho(X+l*.52,Y+.64,fz+.05,.4,'#fff2b0',.4);
    if(e&&e.nosOn){const x=X+l*.45,k=.5+Math.random()*.7;poli([[x-.08,.32,tz],[x+.08,.32,tz],[x,.32,tz-k]],'#4fd8ff',2);brilho(x,.32,tz-.3,.35,'#40b0ff',.8)}
  }
}

/* ---------- MODELO .OBJ DO JOGADOR ---------- */
function lerObj(txt,mtl,tex){
  const v=[],vt=[],faces=[],mats={};let m='',atual='';
  for(const l of mtl.split('\n')){const p=l.trim().split(/\s+/);if(p[0]==='newmtl')atual=p[1];if(p[0]==='Kd')mats[atual]=p.slice(1,4).map(n=>clamp(n*255|0,0,255))}
  for(const l of txt.split('\n')){const p=l.trim().split(/\s+/);
    if(p[0]==='v')v.push(p.slice(1,4).map(Number));
    else if(p[0]==='vt')vt.push([+p[1],+p[2]]);
    else if(p[0]==='usemtl')m=p[1];
    else if(p[0]==='f'){const ids=p.slice(1).map(t=>t.split('/').map(Number));
      const pts=ids.map(i=>v[i[0]<0?v.length+i[0]:i[0]-1]).filter(Boolean);if(pts.length<3)continue;
      let rgb=mats[m];const uv=ids.map(i=>vt[i[1]-1]).filter(Boolean);
      if(tex&&uv.length){const u=uv.reduce((s,a)=>s+a[0],0)/uv.length,w=uv.reduce((s,a)=>s+a[1],0)/uv.length;
        const x=Math.floor((u-Math.floor(u))*tex.width),y=Math.floor((1-(w-Math.floor(w)))*tex.height);
        const i=(clamp(y,0,tex.height-1)*tex.width+clamp(x,0,tex.width-1))*4;rgb=[tex.data[i],tex.data[i+1],tex.data[i+2]]}
      faces.push({pts,rgb})}}
  if(!faces.length||faces.length>6000)return null;
  const mi=[0,1,2].map(k=>v.reduce((s,p)=>Math.min(s,p[k]),1e9)),ma=[0,1,2].map(k=>v.reduce((s,p)=>Math.max(s,p[k]),-1e9));
  const k=3.9/Math.max(ma[0]-mi[0],ma[2]-mi[2],1e-6);
  for(const f of faces)f.pts=f.pts.map(p=>[(p[0]-(mi[0]+ma[0])/2)*k,(p[1]-mi[1])*k,(p[2]-(mi[2]+ma[2])/2)*k]);
  return faces;
}


/* ---------- CENÁRIO ---------- */
const PREDIOS=Array.from({length:40},(_,i)=>({x:i/40,w:.02+((i*37)%11)/400,h:.03+((i*53)%17)/120}));
const ESTRELAS=Array.from({length:70},(_,i)=>[(i*97%101)/101,(i*61%89)/89,1+i%3*.4]);
const CORES_T=CORES.slice(0,8);
function quad(x1,x2,z1,z2,y,cor,m){poli([[x1,y,z1],[x2,y,z1],[x2,y,z2],[x1,y,z2]],cor,m)}
function caixa(x,y,z,w,a,p,cor,m){prisma([[0,0],[p,0],[p,a],[0,a]],w,x,z,y,cor,null,m)}
const IMGF=new Image();IMGF.src=IMG_FUNDO;
const IMGA=new Image();IMGA.src=IMG_ARVORE;
const fundoOk=()=>IMGF.complete&&IMGF.naturalWidth>0;
function pintaFundo(hz){   // céu estrelado, meio-fio e árvore (parte de cima da imagem) e asfalto (parte de baixo), com paralaxe
  const iw=IMGF.naturalWidth,ih=IMGF.naturalHeight,cut=ih*540/830,yb=hz+cam.f*cam.y/(cam.x+7),s=yb/cut,tw=iw*s;
  let off=-((cam.z*40)%tw);for(let x=off-tw;x<W;x+=tw)gf.drawImage(IMGF,0,cut,iw,ih-cut,x,yb,tw+1,H-yb);
  off=-((cam.z*9)%tw);for(let x=off-tw;x<W;x+=tw)gf.drawImage(IMGF,0,0,iw,cut,x,0,tw+1,yb);
  if(IMGA.complete&&IMGA.naturalWidth){   // árvores extras recortadas da imagem, espalhadas pela pista (a cada ~9 a 16 m)
    const base=yb-26*s,i0=Math.floor((cam.z-W/9/2-40)/9),i1=Math.ceil((cam.z+W/9/2+40)/9);
    for(let i=i0;i<=i1;i++){const r=Math.abs(Math.sin(i*12.9898)*43758.5453)%1;if(r<.18)continue;
      const zi=i*9+r*7,sc=.55+((i*7)%5)*.12+r*.15,w=IMGA.naturalWidth*s*sc,h=IMGA.naturalHeight*s*sc,x=W/2+(zi-cam.z)*9-w/2;
      if(x>W||x+w<0)continue;gf.globalAlpha=.8+r*.2;gf.drawImage(IMGA,x,base-h+3*s*sc,w,h)}gf.globalAlpha=1}}
let gCache=null,gCk='';
function cenarioGaragem(gy){const luzX=W/2+(cam.dx||0);   // parede de tijolos cinza, faixa azul, piso de concreto e terra, como numa oficina
  const k=W+'x'+H+'x'+Math.round(gy)+'x'+Math.round(luzX);
  if(gCk!==k){gCk=k;const o=document.createElement('canvas');o.width=W;o.height=H;const c=o.getContext('2d');
    c.fillStyle='#2b2b30';c.fillRect(0,0,W,H);
    const bh=Math.max(18,H*.058),bw=bh*2.5,azul0=gy-bh*5.2;
    for(let y=-bh,r=0;y<gy+2;y+=bh,r++){const az=y>=azul0;
      for(let x=-(r%2)*bw/2-bw;x<W;x+=bw){const h=Math.abs(Math.sin((x*.013+y*.7)*12.9898)*43758.5453)%1,l=az?(50+h*18):(60+h*20);
        c.fillStyle=az?`hsl(212,48%,${l*.55}%)`:`hsl(222,6%,${l*.5}%)`;
        c.beginPath();c.roundRect(x+2,y+2,bw-4,bh-4,bh*.22);c.fill();
        c.strokeStyle='#0006';c.lineWidth=1.5;c.stroke()}}
    const sombra=c.createLinearGradient(0,0,0,gy);sombra.addColorStop(0,'#000a');sombra.addColorStop(.4,'#0003');sombra.addColorStop(1,'#0000');c.fillStyle=sombra;c.fillRect(0,0,W,gy);
    const foco=c.createRadialGradient(luzX,gy*.55,0,luzX,gy*.55,Math.max(W*.42,gy*.9));foco.addColorStop(0,'rgba(255,244,214,.34)');foco.addColorStop(.5,'rgba(255,244,214,.10)');foco.addColorStop(1,'rgba(255,244,214,0)');c.fillStyle=foco;c.fillRect(0,0,W,gy);
    const vig=c.createRadialGradient(W/2,H*.5,Math.min(W,H)*.35,W/2,H*.5,Math.max(W,H)*.75);vig.addColorStop(0,'rgba(0,0,0,0)');vig.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=vig;c.fillRect(0,0,W,H);
    c.fillStyle='#6a6a72';c.fillRect(0,gy,W,H*.07);c.fillStyle='#9a9aa4';c.fillRect(0,gy,W,3);
    c.fillStyle='#4a2f22';c.fillRect(0,gy+H*.07,W,H);
    for(let i=0;i<14;i++){const h=Math.abs(Math.sin(i*91.3)*1e4)%1;c.fillStyle='#5b3a2a';c.strokeStyle='#2b180f';c.lineWidth=2;c.beginPath();c.ellipse(W*(i/13)+h*30,gy+H*.07+(H-gy-H*.07)*(.35+.4*((i*7)%3)/3),W*.06,(H-gy)*.12,0,0,7);c.fill();c.stroke()}
    gCache=o}
  gf.drawImage(gCache,0,0)}
function cenario(dist,omite=0){
  const hz=cam.cy+Math.tan(cam.pitch)*cam.f,novo=omite&&fundoOk();
  if(novo)pintaFundo(hz);else{
  const ceu=gf.createLinearGradient(0,0,0,Math.max(1,hz));ceu.addColorStop(0,'#05050f');ceu.addColorStop(.55,'#221a45');ceu.addColorStop(.85,'#71305a');ceu.addColorStop(1,'#e0703f');
  gf.fillStyle=ceu;gf.fillRect(0,0,W,H);
  gf.fillStyle='#fff';for(const [x,y,r] of ESTRELAS){gf.globalAlpha=.7*(1-y);gf.fillRect(x*W,y*hz*.7,r,r)}gf.globalAlpha=1;
  const lx=((.72-cam.yaw*.5)%1+1)%1*W,ly=hz*.28;
  const lua=gf.createRadialGradient(lx,ly,0,lx,ly,60);lua.addColorStop(0,'#fff8e0');lua.addColorStop(.22,'#fff8e0');lua.addColorStop(.26,'rgba(255,240,200,.25)');lua.addColorStop(1,'rgba(255,240,200,0)');
  gf.fillStyle=lua;gf.fillRect(lx-60,ly-60,120,120);
  for(const [cor,k,desl] of [['#2a1a3a',.7,.013],['#100c1c',1,0]]){
    for(const p of PREDIOS){const x=((p.x+desl*9-cam.yaw*.6*k-(omite?cam.z*.004*k:0))%1+1)%1*W,a=p.h*H*(desl?1.3:1),w=p.w*W;gf.fillStyle=cor;gf.fillRect(x,hz-a,w,a);
      if(!desl){gf.fillStyle='#ffcf6a';for(let j=4;j<a-4;j+=9)for(let i=3;i<w-4;i+=8)if((i*7+j*13+(p.x*40|0))%11<3)gf.fillRect(x+i,hz-a+j,3,4)}}}
  gf.fillStyle='#2e1b30';gf.fillRect(0,hz-1,W,H-hz+1);}
  const z0=cam.z-(omite?60:12);
  if(!novo)quad(-60,60,z0,cam.z+300,0,'#17251d',2);
  quad(-7,7,z0,cam.z+300,0,novo?'rgba(18,19,26,.3)':'#2b2b33',2);
  for(const x of [-2.6,2.6])for(const s of [-.75,.75])quad(x+s-.2,x+s+.2,-4,Math.min(70,cam.z+200),.001,'rgba(0,0,0,.28)',2); // marcas de pneu
  for(let z=Math.floor(z0/12)*12;z<cam.z+(omite?90:200);z+=12){
    quad(-.08,.08,z,z+5,.002,'#0b0b0f',2);
    for(const s of [-1,1]){quad(s*5.6,s*6.2,z,z+6,.002,'#0b0b0f',2);quad(s*5.6,s*6.2,z+6,z+12,.002,'#0b0b0f',2);quad(s*5.25,s*5.35,z,z+12,.002,'#0b0b0f',2)}
  }
  quad(-5.4,5.4,-.15,.15,.003,'#0b0b0f',2);
  for(let i=0;i<12;i++)for(let j=0;j<2;j++)quad(-5.4+i*.9,-4.5+i*.9,dist+j*.6,dist+.6+j*.6,.003,(i+j)%2?'#fff':'#111',2);
  for(let z=Math.floor((cam.z-(omite?60:10))/10)*10;z<cam.z+(omite?90:170);z+=10){
    const k=Math.abs(Math.round(z/10));
    for(const s of [-1,1]){
      if(s===omite||novo)continue;
      caixa(s*7,0,z,.35,.8,9.6,k%2?'#1565c0':'#d8d8de');
      quad(s*6.82,s*7.18,z,z+9.6,.81,'#ffd21f');
      if(k%2===0){
        for(let n=0;n<3;n++){caixa(s*(10.5+n),0,z,1,.6+n*.6,8,'#41414f');
          for(let q=0;q<6;q++){const t=CORES_T[(k+n*3+q*5+(s>0?2:0))%8],zz=z+.5+q*1.25+(n%2)*.4;caixa(s*(10.5+n),.6+n*.6,zz,.4,.5,.3,t);caixa(s*(10.5+n),1.1+n*.6,zz+.04,.24,.24,.22,'#c68a62')}}
        caixa(s*13.6,0,z,.3,3.2,.3,'#666');caixa(s*11.8,3.2,z,4,.12,8,'#7a1f28');
      } else {
        const x=s*8.6;caixa(x,0,z,.16,6,.16,'#6a6a76');caixa(x-s*.5,5.9,z,1.1,.1,.2,'#6a6a76');
        quad(x-s*1.1,x-s*.6,z-.1,z+.3,5.88,'#fff6c0',2);
        brilho(x-s*.85,5.85,z+.1,1.3,'#ffe9a0',.55);
        for(const r of [3.2,2,1])disco0(x-s*3.2,z,r,'rgba(255,225,150,.035)');
        // bandeirolas
        if(s<0&&k%4===1){for(let i=0;i<16;i++){const x1=-8.6+i*1.075,y=5.4-Math.sin(i/15*3.14)*.7;poli([[x1,y,z],[x1+.7,y,z],[x1+.35,y-.45,z]],CORES_T[i%8])}}
      }
      if(k%6===3){const x=s*19;caixa(x,0,z,.35,3,.35,'#6b4a2f');for(let i=0;i<6;i++){const a=i*1.047;poli([[x,3.1,z],[x+Math.cos(a-.25)*1.3,3.2,z+Math.sin(a-.25)*1.3],[x+Math.cos(a)*2.2,2.6,z+Math.sin(a)*2.2],[x+Math.cos(a+.25)*1.3,3.2,z+Math.sin(a+.25)*1.3]],'#1f6b3a')}}
    }
  }
  const marcos=dist>500?[]:[100,200,300,400];if(dist>500)for(let m=100;m<dist;m+=100)if(m>=cam.z-70&&m<=cam.z+260)marcos.push(m);marcos.push(dist);
  for(const m of marcos)if(m<=dist){
    for(const s of [-1,1])if(s!==omite)caixa(s*6.6,0,m,.25,m===dist?4.2:2,.25,'#ddd');
    if(m===dist){caixa(0,3.2,m,13.4,1,.25,'#c11f27');for(let i=-5;i<=5;i++)brilho(i*1.2,3.15,m-.1,.35,'#fff2c0',.6)}
  }
}
function disco0(x,z,r,cor){poli(Array.from({length:14},(_,i)=>[x+Math.cos(i/14*6.283)*r,.004,z+Math.sin(i/14*6.283)*r]),cor,2)}
function letreiro(dist){
  const p=paraCam([0,3.7,dist-.2]);if(p[2]<2||p[2]>90)return;
  const [x,y]=tela2d(p);g.fillStyle='#fff';g.font=`italic 900 ${cam.f*.6/p[2]}px system-ui`;g.textAlign='center';g.textBaseline='middle';g.fillText('CHEGADA',x,y)
}
/* ---------- SOM ---------- */
let ac,motorBufs={},motor=null,contBuf=null;
// cada carro usa um loop do pacote de sons e uma faixa de frequência (Hz) entre marcha lenta e giro máximo
const CAR_SOM=[['kart',70,230],['turbo',65,240],['cruise',60,200],['v6',90,290],['v6',90,290],['kart',70,230],['kart',100,330],['v6',100,330],['turbo',95,340],['turbo',70,260],['cruise',60,210]];   // Fusca, Uno, Chevete, Golfe, Opaló (V6), 147, Titã, África Twim, S1000, Sívico, Savera
const somDe=s=>(s.up&&s.up.v6&&!CARROS[s.carro].moto)?['v6',90,290]:CAR_SOM[s.carro];
const BASE_HZ={kart:130,turbo:120,cruise:86,v6:189,v8:320,idle:28};
function b64buf(t){const b=atob(t),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer}
function somIni(){
  if(ac){ac.resume();return}
  try{ac=new (window.AudioContext||window.webkitAudioContext)();
    ac.decodeAudioData(b64buf(SOM_CONTAGEM),b=>{contBuf=b},()=>{});
    for(const k in SONS_MOTOR)ac.decodeAudioData(b64buf(SONS_MOTOR[k]),b=>{motorBufs[k]=b},()=>{})}catch(e){ac=null}
}
function somContagem(){   // o VAI do arquivo cai 5,6 s depois do início
  if(!ac||!contBuf)return;R.cont=true;
  const t0=(R.verde-agora())/1000-5.6,s=ac.createBufferSource();s.buffer=contBuf;s.connect(ac.destination);
  if(t0>=0)s.start(ac.currentTime+t0);else if(-t0<contBuf.duration)s.start(0,-t0)}
function motorPara(){if(motor){for(const n of [motor.a,motor.i]){try{n.s.stop();n.s.disconnect();n.g.disconnect()}catch(e){}}motor=null}}
function motorLiga(spec){const som=somDe(spec);
  const nome=som[0];if(!motorBufs[nome]||!motorBufs.idle)return false;
  motorPara();
  const mk=b=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g);g.connect(ac.destination);s.start();return {s,g}};
  motor={a:mk(motorBufs[nome]),i:mk(motorBufs.idle),chave:nome+e0(spec)};return true}
const e0=s=>'|'+s.carro
function somAtualiza(e,gas){
  if(!ac)return;
  if(!e){motorPara();return}
  if(!motor||motor.chave!==somDe(e.spec)[0]+e0(e.spec)){if(!motorLiga(e.spec))return}
  const [nome,f0,f1]=somDe(e.spec),t=ac.currentTime,hz=f0+(f1-f0)*clamp((e.r-.15)/.85,0,1);
  const corte=e.r>=.99&&e.m<4&&!e.quebrou;
  const vol=e.quebrou?0:(gas?1:.5)*(e.troca>0?.35:1)*(e.nosOn?1.2:1)*(corte&&Math.random()<.5?.35:1);
  const mix=clamp((e.r-.18)/.3,0,1);   // 0 = marcha lenta, 1 = motor
  motor.a.s.playbackRate.setTargetAtTime(hz/BASE_HZ[nome],t,.05);
  motor.i.s.playbackRate.setTargetAtTime(.85+e.r*.9,t,.05);
  motor.a.g.gain.setTargetAtTime(.9*vol*mix,t,.05);
  motor.i.g.gain.setTargetAtTime(e.quebrou?0:.8*(1-mix),t,.05);
}
let musEl=null,musCustom=false,musTent=0;
let musOn=(()=>{try{return localStorage.getItem('abr_mus')!=='0'}catch(e){return true}})();
function textoMus(){const s=T(musOn?'ligada':'desligada');$('bMus').textContent=T('♪ Música: {s}',{s});$('bMus2').textContent=T('♪ Tribo da Periferia: {s}',{s});$('credTag2').textContent=musCustom?'':T('Faixa não incluída nesta versão.')}
$('bMus2').onclick=$('bMus').onclick=()=>{musOn=!musOn;guardar('abr_mus',musOn?'1':'0');textoMus();if(musEl){if(musOn)musEl.play().catch(()=>{});else musEl.pause()}};
const CREDITO_MUS='Tribo da Periferia';
function usaMusica(url){musEl=document.createElement('audio');musEl.loop=true;musEl.preload='auto';musEl.src=url;musCustom=true;$('bMus').style.display='';textoMus();
  for(const id of ['credTag','credTag2'])$(id).textContent='♪ '+CREDITO_MUS}
textoMus();
if(window.NUVEM||window.SERVIDOR){if(window.MUSICA_URL)usaMusica(window.MUSICA_URL)}else fetch('/api/musica').then(r=>r.json()).then(j=>{if(j&&j.url)usaMusica(j.url)}).catch(()=>{});
for(const ev of ['pointerdown','keydown'])addEventListener(ev,()=>{somIni();if(musCustom&&musOn&&musEl&&musEl.paused)musEl.play().catch(()=>{})},true);
function espirro(){ // válvula de alívio
  if(!ac)return;const n=ac.sampleRate*.3,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**2;
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();f.type='highpass';f.frequency.value=2500;v.gain.value=.18;s.buffer=b;s.connect(f);f.connect(v);v.connect(ac.destination);s.start();
}


/* ---------- CONEXÃO COM O SERVIDOR ---------- */
let conta=null,sala=null,soquete=null,offset=0,melhorPing=1e9,querOficina=false;
let tela='login',eu=null,rival=null,R=null,gas=false,fumaca=[],aviso={t:'',ate:0},ultimoResultado=null;
const agora=()=>performance.now();
const ler=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}};
const guardar=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
function envia(m){if(soquete&&soquete.readyState===1)soquete.send(JSON.stringify(m))}
const reais=v=>'R$ '+v.toLocaleString('pt-BR');
function ir(t){tela=t;document.body.dataset.t=t;for(const id of ['login','menu','garagem','res'])$(id).classList.toggle('on',id===t);$('hud').classList.toggle('on',t==='corrida');
  if(t!=='corrida')somAtualiza(null);if(t==='garagem')garagem();
  if(t!=='menu')$('opcoes').classList.remove('on');
  if(t==='menu')menuTopo()}
function menuTopo(){$('saldo').textContent=conta.grana.toLocaleString('pt-BR');$('quem').textContent=`${conta.nome} · ${conta.vit}${T('V')} ${conta.der}${T('D')}`}
const diz=(t,ms=900)=>{aviso={t,ate:agora()+ms}};
function msg(t){const id={login:'msgLogin',menu:'msgMenu',garagem:'msgSala',res:'msgRes'}[tela];if(id)$(id).textContent=T(t);else diz(t,2000)}

function conectar(){
  if(!window.SERVIDOR&&location.protocol==='file:'){$('msgLogin').textContent=T('Este jogo precisa do servidor: rode "node servidor.js" e abra o endereço que ele mostrar.');return}
  if(window.SERVIDOR)$('msgLogin').textContent=T('Conectando ao servidor… na primeira vez pode levar 1 minuto.');
  const s=soquete=new WebSocket(window.SERVIDOR||((location.protocol==='https:'?'wss://':'ws://')+location.host));
  s.onopen=()=>{melhorPing=1e9;$('msgLogin').textContent='';
    for(let i=0;i<6;i++)setTimeout(()=>envia({t:'ping',c:agora()}),i*200);
    if(ler('abr_token'))envia({t:'voltar',token:ler('abr_token'),selo:ler('abr_selo')})};
  s.onmessage=e=>recebe(JSON.parse(e.data));
  s.onclose=()=>{sala=null;R=null;conta=null;ir('login');$('msgLogin').textContent=T('Sem conexão com o servidor. Tentando de novo…');setTimeout(conectar,2500)};
}
setInterval(()=>envia({t:'ping',c:agora()}),8000);

function recebe(m){
  if(m.t==='pong'){const rtt=agora()-m.c;if(rtt<melhorPing){melhorPing=rtt;offset=m.h+rtt/2-agora()}}
  else if(m.t==='conta'){conta=m.c;guardar('abr_token',m.token);guardar('abr_selo',m.selo);
    if(tela==='login'){$('senha').value='';ir('menu')}else if(tela==='garagem')garagem();else if(tela==='menu')menuTopo()}
  else if(m.t==='deslogado'){guardar('abr_token','');$('msgLogin').textContent=T(m.m)}
  else if(m.t==='fora'){conta=null;sala=null;R=null;guardar('abr_token','');ir('login');$('msgLogin').textContent=T('Sua conta entrou em outro aparelho.')}
  else if(m.t==='erro')msg(m.m);
  else if(m.t==='sala'){buscando=false;$('bOnline').querySelector('span').textContent=T('Online');const antes=sala;sala=m;
    if(!antes||antes.aposta!==m.aposta)$('aposta').value=m.aposta;
    if(!antes||antes.dist!==m.dist)$('selDist').value=m.dist;
    if(tela==='menu'){aba='corrida';ir('garagem')}else if(tela==='garagem')garagem()}
  else if(m.t==='largada')comeca(m);
  else if(m.t==='pos'&&R&&rival&&!R.cpu){rival.d=clamp(m.d,0,3100);rival.v=clamp(m.v,0,120);rival.nosOn=!!m.n;rival.largou=true}
  else if(m.t==='resultado')resultado(m);
}
function login(op){somIni();$('msgLogin').textContent='';envia({t:op,nome:$('nome').value,senha:$('senha').value,selo:ler('abr_selo')})}
$('bEntrar').onclick=()=>login('entrar');$('bCriarConta').onclick=()=>login('criar');
$('senha').onkeydown=e=>{if(e.key==='Enter')login('entrar')};
$('bLogout').onclick=()=>{envia({t:'logout'});conta=null;sala=null;guardar('abr_token','');ir('login')};

/* ---------- OFICINA ---------- */
let olhando=0; // carro em exibição (pode ser um que ainda não comprou)
function meuSpec(){const tem=conta.donos.includes(olhando),up={};for(const [k] of UPS)up[k]=tem?conta.ups[olhando][k]:0;
  return {nome:conta.nome,carro:olhando,cor:conta.cor,roda:conta.roda,asa:conta.asa,asaC:conta.asaC|0,neon:conta.neon,acab:conta.acab|0,baixo:conta.baixo|0,farol:conta.farol|0,fogo:conta.fogo|0,est:conta.est|0,aro:conta.aro|0,freio:conta.freio|0,faixa:conta.faixa|0,up,obj:meuObj}}
let aba='corrida';
const DESC={motor:'+18% de potência por nível',turbo:'Mais empurrão depois de cada troca',pneu:'Mais aderência na largada',cambio:'Trocas de marcha mais rápidas',peso:'6% mais leve por nível',nos:'Impulso extra no botão N',escape:'+5% de potência por nível',susp:'Mais aderência e menos patinagem',dif:'Mais tração nas rodas',inter:'Turbo responde melhor e esquenta menos',v6:'Troca o motor por um V6: +24% de potência e o ronco do V6'};
function trocaAba(a){aba=a;for(const b of $('abas').children)b.classList.toggle('sel',b.dataset.a===a);for(const x of document.querySelectorAll('#garagem section'))x.classList.toggle('on',x.dataset.a===a||(a==='moto'&&x.dataset.a==='carro'))}
function garagem(){
  if(!conta)return;
  const tem=conta.donos.includes(olhando),car=CARROS[olhando],up=tem?conta.ups[olhando]:{};
  trocaAba(aba);
  $('grana').textContent=reais(conta.grana);
  for(const k of ['motor','cambio','turbo','nos','pneu'])$('gp_'+k).innerHTML=[0,1,2].map(i=>`<i class="${i<(up[k]|0)?'on':''}"></i>`).join('');
  document.documentElement.style.setProperty('--gh',$('gCab').offsetHeight+'px');
  $('gTit').textContent=T(sala?'SALA':{carro:'VEÍCULO',moto:'MOTOS',tunar:'PERFORMANCE',pintar:'PINTAR',cores:'CORES',partes:'PARTES',corrida:'CORRIDA'}[aba]);
  $('codigo').textContent=sala?sala.cod:'';
  $('cartas').innerHTML=CARROS.map((c,i)=>i).filter(i=>!!CARROS[i].moto===(aba==='moto')).sort((a,b)=>CARROS[a].preco-CARROS[b].preco||a-b).map(i=>{const c=CARROS[i],t=conta.donos.includes(i);
    return `<button class="carta ${i===olhando?'sel':''} ${t?'':'bloq'}" data-i="${i}"><small class="cl">${c.moto?"MOTO":"CARRO"}</small><b>${c.nome}</b><span>${c.cv} cv · ${c.kg} kg</span><em>${t?T(i===conta.carro?'EM USO':'SEU'):reais(c.preco)}</em></button>`}).join('');
  const sel=$('cartas').querySelector('.sel');if(sel&&(aba==='carro'||aba==='moto'))sel.scrollIntoView({inline:'center',block:'nearest'});
  const cvE=Math.round(car.cv*(1+(up.motor||0)*.18)*(1+(up.v6||0)*.24)),kgE=Math.round(car.kg*(1-(up.peso||0)*.06)),mu=1+(up.pneu||0)*.17+CARROS[olhando].nv*.04;
  const mxCv=Math.max(...CARROS.map(c=>c.cv))*1.6,mxKg=Math.max(...CARROS.map(c=>c.kg));
  const linha=(n,p,v)=>`<div class="stat"><span>${n}</span><div class="barra"><i style="width:${Math.round(Math.max(4,Math.min(100,p*100)))}%"></i></div><b>${v}</b></div>`;
  $('stats').innerHTML=linha(T('Potência'),cvE/mxCv,cvE+' cv')+linha(T('Leveza'),1.15-kgE/mxKg,kgE.toLocaleString('pt-BR')+' kg')+linha(T('Aderência'),mu/1.8,T(car.tr==='T'?'traseira':'dianteira'))+(()=>{const sp=simular({carro:olhando,up:Object.fromEntries(UPS.map(([k])=>[k,up[k]|0]))},402);return linha(T('402 metros'),Math.max(.05,1-(sp.et-9.5)/10),sp.et.toFixed(2).replace('.',',')+' s')+linha(T('Vel. final'),sp.vel/230,Math.round(sp.vel)+' km/h')})();
  $('bComprar').style.display=tem?'none':'';
  $('bComprar').textContent=conta.grana>=car.preco?T('COMPRAR POR {v}',{v:reais(car.preco)}):T('FALTAM {v}',{v:reais(car.preco-conta.grana)});
  $('bComprar').disabled=conta.grana<car.preco;
  $('cores').innerHTML=CORES.map(c=>`<i style="background:${c}" data-c="${c}" class="${c===conta.cor?'sel':''}"></i>`).join('');
  $('ups').innerHTML=!tem?`<div class="msg">${T('Compre este carro para tunar.')}</div>`:UPS.map(([k,n])=>{const l=up[k]|0,p=precoUp(olhando,k,l);
    return `<div class="upc"><div><b>${T(n)}</b><small>${T(DESC[k]||'')}</small><div class="pips">${Array.from({length:maxUp(k)},(_,i)=>`<i class="${i<l?'on':''}"></i>`).join('')}</div></div><button data-u="${k}" ${l>=maxUp(k)||conta.grana<p?'disabled':''}>${l>=maxUp(k)?T(k==='v6'?'INSTALADO':'MÁXIMO'):reais(p)}</button></div>`}).join('');
  $('corLivre').value=/^#[0-9a-f]{6}$/i.test(conta.cor)?conta.cor:'#1565c0';
  const bolas=(l,fn)=>l.map((c,i)=>fn(c,i)).join(''),as=conta.asa|0,ac=conta.asaC|0;
  $('rodas').innerHTML=bolas(RODAS,(c,i)=>`<i style="background:${c}" data-v="${i}" class="${i===conta.roda?'sel':''}"></i>`);
  $('asas').innerHTML=bolas(ASAS,(n,i)=>`<button class="sec ${i===as?'sel':''}" data-v="${i}">${T(n)}</button>`);
  $('asaCores').innerHTML=bolas(ASAC,(c,i)=>`<i style="background:${c||conta.cor}" data-v="${i}" class="${i===ac?'sel':''}" title="${T(ASACN[i])}"></i>`);
  $('neons').innerHTML=bolas(NEONS,(c,i)=>`<i style="background:${c||'#222'}" data-v="${i}" class="${c?'':'off'} ${i===conta.neon?'sel':''}" title="${T(NEONN[i])}"></i>`);
  $('rRoda').textContent=T('Roda: {x}',{x:T(RODAN[conta.roda])});
  $('rAsa').textContent=T('Aerofólio: {x}',{x:T(ASAS[as])});
  $('rAsaCor').style.display=as?'':'none';$('asaCores').style.display=as?'':'none';
  $('rAsaCor').textContent=T('Cor do aerofólio: {x}',{x:T(ASACN[ac])});
  $('rNeon').textContent=T('Neon: {x}',{x:T(NEONN[conta.neon])});
  const ls=(id,lista,k,rot,nomes)=>{const v=conta[k]|0;$(id).innerHTML=lista.map((_,i)=>`<button class="sec ${i===v?'sel':''}" data-v="${i}">${T(nomes[i])}</button>`).join('');$('r_'+id).textContent=T(rot+': {x}',{x:T(nomes[v])})};
  ls('acabs',ACABS,'acab','Acabamento',ACABN);ls('baixos',BAIXOS,'baixo','Altura',BAIXON);ls('farois',FAROIS,'farol','Faróis',FAROLN);ls('fogos',FOGOS,'fogo','Chamas no escape',FOGON);ls('ests',ESTN,'est','Estilo da roda',ESTN);ls('aros',AROSN,'aro','Tamanho do aro',AROSN);ls('freios',FREION,'freio','Pinça de freio',FREION);ls('faixas',FAIXAN,'faixa','Faixa do pneu',FAIXAN);
  const convidado=!!sala&&!sala.host;
  for(const el of [$('aposta'),$('selDist'),...$('fichas').children])el.disabled=convidado;
  $('rotAposta').textContent=T(convidado?'Aposta definida pelo dono da sala (R$)':'Valor da aposta (R$)');
  const r=sala&&sala.rival;
  if(sala)$('msgSala').textContent=!r?T('Passe o código para seu amigo')
    :T('{n} · {c} · tem {v} · {s}',{n:r.nome,c:CARROS[r.carro].nome,v:reais(r.grana),s:T(r.pronto?'PRONTO':'na oficina')});
  else $('msgSala').textContent='';
  $('bVoltar').textContent=T(sala?'Sair da sala':'Voltar');
  const falta=sala&&conta.grana<sala.aposta;
  $('bCorrer').disabled=!tem||(sala&&(!r||sala.eu||falta));
  $('bCorrer').textContent=!sala?T('CORRER COM A CPU'):sala.eu?T('ESPERANDO O RIVAL…'):falta?T('SEM DINHEIRO PARA ESSA APOSTA'):sala.aposta?T('ACEITAR {v} E CORRER',{v:reais(sala.aposta)}):T('ESTOU PRONTO');
}
function oficina(a){olhando=conta.carro;aba=a||'corrida';ir('garagem');garagem()}
let buscando=false;if(window.NUVEM)$('bOnline').style.display='none';
$('bOnline').onclick=()=>{somIni();buscando=!buscando;if(buscando){olhando=conta.carro;sala=null;aba='corrida';envia({t:'fila'})}else{envia({t:'filaSai'})}$('bOnline').querySelector('span').textContent=T(buscando?'Cancelar busca':'Online')};
$('bCriar').onclick=()=>{somIni();olhando=conta.carro;sala=null;aba='corrida';envia({t:'criarSala'})};
$('bSalaEntrar').onclick=()=>{somIni();const cod=$('codIn').value.trim().toUpperCase();
  if(cod.length!==5){$('msgMenu').textContent=T('O código tem 5 letras/números.');return}
  olhando=conta.carro;sala=null;aba='corrida';envia({t:'entrarSala',cod})};
$('bTreino').onclick=()=>{somIni();sala=null;oficina('corrida')};
$('bVeiculo').onclick=()=>{somIni();sala=null;oficina('carro')};
$('bTunar').onclick=()=>{somIni();sala=null;oficina('pintar')};
$('gIcones').onclick=e=>{if(e.target.closest('.gIco')){aba='tunar';garagem()}};
$('bOpcoes').onclick=()=>$('opcoes').classList.add('on');
$('bFechaOp').onclick=()=>$('opcoes').classList.remove('on');
$('abas').onclick=e=>{const a=e.target.dataset.a;if(a){
  if(a==='moto'&&!CARROS[olhando].moto)olhando=conta.donos.find(i=>CARROS[i].moto)??CARROS.findIndex(c=>c.moto);
  if(a==='carro'&&CARROS[olhando].moto)olhando=!CARROS[conta.carro].moto?conta.carro:5;
  aba=a;garagem()}};
$('cartas').onclick=e=>{const b=e.target.closest('.carta');if(!b)return;olhando=+b.dataset.i;if(conta.donos.includes(olhando)&&olhando!==conta.carro)envia({t:'usarCarro',i:olhando});garagem()};
$('bVoltar').onclick=()=>{envia({t:'sairSala'});sala=null;ir('menu')};
$('bComprar').onclick=()=>envia({t:'comprarCarro',i:olhando});
$('cores').onclick=e=>{if(e.target.dataset.c)envia({t:'visual',cor:e.target.dataset.c})};
$('ups').onclick=e=>{const k=e.target.dataset.u;if(k)envia({t:'comprarUp',k})};
for(const [id,k] of [['rodas','roda'],['asas','asa'],['asaCores','asaC'],['neons','neon'],['acabs','acab'],['baixos','baixo'],['farois','farol'],['fogos','fogo'],['ests','est'],['aros','aro'],['freios','freio'],['faixas','faixa']])
  $(id).onclick=e=>{const b=e.target.closest('[data-v]');if(b)envia({t:'visual',[k]:+b.dataset.v})};
$('corLivre').onchange=e=>envia({t:'visual',cor:e.target.value});
for(const b of document.querySelectorAll('.idiomas button'))b.onclick=()=>mudaIdioma(b.dataset.l);
function mudaIdioma(l){LANG=l;try{localStorage.setItem('abr_lang',l)}catch(e){}
  for(const b of document.querySelectorAll('.idiomas button'))b.classList.toggle('sel',b.dataset.l===l);
  aplicaIdioma();if(window.NUVEM&&$('bEntrar').disabled===false&&$('senha').style.display==='none')$('bEntrar').textContent=T('COMEÇAR');if(conta){if(tela==='menu')menuTopo();if(tela==='garagem')garagem()}}
mudaIdioma(LANG);
const valorAposta=()=>Math.max(0,Math.floor(+$('aposta').value||0));
function configurar(){if(sala&&sala.host){$('msgSala').textContent='';envia({t:'config',aposta:valorAposta(),dist:+$('selDist').value})}}
$('aposta').onchange=$('selDist').onchange=configurar;
$('fichas').onclick=e=>{const v=e.target.dataset.v;if(v==null)return;$('aposta').value=v==='tudo'?conta.grana:v;configurar()};
$('bCorrer').onclick=()=>{
  somIni();
  if(!sala){envia({t:'cpu',aposta:valorAposta(),dist:+$('selDist').value});return}
  // se o dono mudou o valor e ainda não enviou, manda primeiro
  if(sala.host&&(valorAposta()!==sala.aposta||+$('selDist').value!==sala.dist)){configurar();return}
  envia({t:'pronto',aposta:sala.aposta,dist:sala.dist});
};
$('bRev').onclick=()=>{olhando=conta.carro;aba='corrida';ir('garagem')};
$('bMenuRes').onclick=()=>{envia({t:'sairSala'});sala=null;ir('menu')};

/* ---------- CORRIDA ---------- */
function comeca(m){
  const meu={...m.eu,obj:meuObj},em=m.em-offset;
  eu=novoEstado(meu);rival=novoEstado(m.rival);ultimoResultado=null;
  R={dist:m.dist,aposta:m.aposta,cpu:m.cpu,arvore:em,verde:em+5700,t:agora(),acc:0,fim:false,rt:0,queimou:false,envio:0};
  gas=false;fumaca=[];diz('');ir('corrida');
}
function acaoMarcha(){
  if(tela!=='corrida'||!R||R.fim)return;
  if(!eu.largou||agora()-(R.tL||0)<120)return;   // a largada é automática: o + só troca marcha
  const m=trocar(eu);if(m){diz(m,600);if(eu.turbo)espirro()}
}
function termina(dnf){
  if(R.fim)return;R.fim=true;R.tFim=Math.max(0,(agora()-R.verde)/1000);
  envia({t:'fim',r:{rt:R.rt,et:dnf?0:(agora()-R.verde)/1000-R.rt,vel:eu.v*3.6,queimou:R.queimou,dnf}});
  diz(dnf?'NÃO COMPLETOU':'CHEGOU!',3000);
}
function resultado(m){
  if(!R)return;const reg=R;ultimoResultado=m;
  // espera cruzar a linha antes de mostrar
  if(!R.fim){R.fim=true;envia({t:'fim',r:{dnf:true}})}
  setTimeout(()=>{if(R!==reg)return;R=null;
    $('resTit').textContent=T(m.v>0?'VOCÊ GANHOU!':m.v<0?'PERDEU…':'EMPATE');
    const a=m.a,b=m.b,f=(r,k)=>r.dnf?'—':r[k].toFixed(k==='vel'?0:3),tot=r=>r.dnf?'—':(r.rt+r.et).toFixed(3);
    const tb=document.createElement('table');
    for(const l of [['',...m.nomes],[T('Reação (s)'),f(a,'rt'),f(b,'rt')],[T('Tempo de pista (s)'),f(a,'et'),f(b,'et')],['Total (s)',tot(a),tot(b)],[T('Final (km/h)'),f(a,'vel'),f(b,'vel')],[T('Queimou?'),T(a.queimou?'SIM':'não'),T(b.queimou?'SIM':'não')]]){
      const tr=tb.insertRow();for(const c of l)tr.insertCell().textContent=c}
    $('resTab').replaceChildren(tb);
    $('msgRes').textContent=T('{d} · saldo {v}',{d:(m.delta>=0?'+ ':'− ')+reais(Math.abs(m.delta)),v:reais(conta.grana)});ir('res')},1600);
}
function atualiza(){
  const t=agora();R.acc+=Math.min((t-R.t)/1000,1);R.t=t;
  if(!eu.largou&&!R.fim&&t>=R.verde){R.rt=(t-R.verde)/1000;R.queimou=false;R.tL=t;diz(largar(eu),1200)}   // segurou o pedal: larga sozinho no VAI, sem atraso
  while(R.acc>=1/120){
    R.acc-=1/120;
    passo(eu,(eu.largou||gas)&&!R.fim,1/120);
    if(R.cpu){
      const tv=(t-R.acc*1000-R.verde)/1000;
      if(!rival.largou){rival.r=R.cpu.r;if(tv>=R.cpu.rt)largar(rival)}
      else piloto(rival,R.cpu.troca);
    } else if(rival.largou)rival.d+=rival.v/120;
  }
  if(!R.fim){if(eu.d>=R.dist)termina(false);else if(t-R.verde>(R.dist>500?260000:40000)||(eu.quebrou&&eu.v<2))termina(true)}
  if(!R.cpu&&t-R.envio>70&&eu.largou){R.envio=t;envia({t:'pos',d:eu.d,v:eu.v,n:eu.nosOn})}
}
/* ---------- HUD DE CORRIDA (vista lateral) ---------- */
function rr(x,y,w,h,r){r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function txt(s,x,y,px,cor,al,it=true,borda=3){g.font=`${it?'italic ':''}900 ${px}px system-ui,sans-serif`;g.textAlign=al||'center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=borda;g.strokeStyle='rgba(0,0,0,.75)';g.strokeText(s,x,y);g.fillStyle=cor;g.fillText(s,x,y)}
const fmtT=s=>{s=Math.max(0,s);const c=String(Math.floor(s%1*100)).padStart(2,'0');if(s>=60)return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')+','+c;return String(Math.floor(s)).padStart(2,'0')+','+c};
function medidor(zona){
  const pr=eu.largou?[.86,.96]:zona,M=7000+eu.spec.up.motor*400,R0=Math.max(52,Math.min(W*.15,H*.22,110)),cx=W/2,cy=H-R0-8;
  const a0=2.356,sw=4.712,ang=r=>a0+Math.min(1,Math.max(0,r))*sw;
  const bh=R0*.62,bw=R0*1.05,by=H-bh-6;
  for(const l of [-1,1]){
    const xi=cx+l*R0*.62,xo=cx+l*(R0*.62+bw);
    g.beginPath();g.moveTo(xi,by);g.lineTo(xo-l*bw*.14,by);g.lineTo(xo,H-6);g.lineTo(xi,H-6);g.closePath();
    g.fillStyle='rgba(8,10,16,.84)';g.fill();g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1.5;g.stroke();
  }
  {  // painel do turbo, encostado em cima do de velocidade
    const tb=Math.max(eu.turbo||0,/Turbo/.test(CARROS[eu.spec.carro].nome)?.2:0),alvo=tb>0?Math.min(1,Math.max(0,(eu.r-.3)/.6))*(eu.nosOn?1.1:1):0;
    bpTurbo+=(alvo-bpTurbo)*.14;
    const xi=cx-R0-2,bt=bw*.92,xo=xi-bt,hh=bh*.82,y0=by-hh-4,y1=by-4,tx=(xi+xo)/2+bt*.05,bar=tb*2.2*bpTurbo;
    g.beginPath();g.moveTo(xi,y0);g.lineTo(xo+bt*.14,y0);g.lineTo(xo,y1);g.lineTo(xi,y1);g.closePath();
    g.fillStyle='rgba(8,10,16,.84)';g.fill();g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1.5;g.stroke();
    txt(T('TURBO'),tx,y0+hh*.2,R0*.13,tb>0?'#7fd6ff':'#6f7686','center',false,0);
    txt(bar.toFixed(1)+' bar',tx,y0+hh*.52,R0*.2,'#fff','center',false,0);
    const bx=xo+bt*.2,bw2=bt*.7,bY=y0+hh*.74,gd=g.createLinearGradient(bx,0,bx+bw2,0);
    g.fillStyle='#1b1e27';g.fillRect(bx,bY,bw2,R0*.1);
    gd.addColorStop(0,'#27c25a');gd.addColorStop(.6,'#e2b11c');gd.addColorStop(1,'#e5322d');g.fillStyle=gd;g.fillRect(bx,bY,bw2*Math.min(1,bar/2.4),R0*.1);
  }
  const mx=cx-(R0*.62+bw*.55),dx=cx+(R0*.62+bw*.55);
  txt(String(Math.round(eu.v*3.6)),mx,by+bh*.4,R0*.3,'#fff','center',false,0);txt('km/h',mx,by+bh*.8,R0*.14,'#c9d2e6','center',false,0);
  txt(eu.largou?String(eu.m+1):'N',dx,by+bh*.4,R0*.3,'#fff','center',false,0);txt(T('Marcha'),dx,by+bh*.8,R0*.14,'#c9d2e6','center',false,0);
  // luzes de troca
  const s0=pr[0],r=eu.r,luz=eu.largou?[r>=.99?'#ff3b30':null,(r>=.74&&r<.86)||(r>.96&&r<.99)?'#ffc21a':null,r>=.86&&r<=.96?'#2bd45f':null]:[null,r>=s0-.09&&r<s0?'#ffc21a':null,r>=s0&&r<=pr[1]?'#2bd45f':null];
  for(let i=0;i<3;i++){const x=cx+R0*1.2+(i-1)*R0*.2,y=by-R0*.1;g.beginPath();g.arc(x,y,R0*.07,0,7);g.fillStyle=luz[i]||'#2a2a30';
    if(luz[i]){g.shadowColor=luz[i];g.shadowBlur=10}g.fill();g.shadowBlur=0;g.lineWidth=1;g.strokeStyle='#000a';g.stroke()}
  // mostrador
  const gr=g.createRadialGradient(cx,cy,R0*.1,cx,cy,R0);gr.addColorStop(0,'#2d3038');gr.addColorStop(1,'#0a0a0d');
  g.beginPath();g.arc(cx,cy,R0,0,7);g.fillStyle=gr;g.fill();g.lineWidth=3;g.strokeStyle='#b9bcc6';g.stroke();
  const arco=(r1,r2,cor)=>{g.beginPath();g.arc(cx,cy,R0*.86,ang(r1),ang(r2));g.lineWidth=R0*.09;g.strokeStyle=cor;g.stroke()};
  if(eu.largou){arco(.74,.86,'#e2b11c');arco(.96,.99,'#e2b11c');arco(.99,1,'#e5322d')}arco(pr[0],pr[1],'#27c25a');
  g.fillStyle='#e8ecf5';g.strokeStyle='#e8ecf5';
  for(let k=0;k*500<=M;k++){const q=ang(k*500/M),c=Math.cos(q),s=Math.sin(q),mj=k%2===0;
    g.lineWidth=mj?2.2:1;g.beginPath();g.moveTo(cx+c*R0*(mj?.66:.72),cy+s*R0*(mj?.66:.72));g.lineTo(cx+c*R0*.78,cy+s*R0*.78);g.stroke();
    if(mj){g.font=`900 ${R0*.15}px system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(String(k/2),cx+c*R0*.52,cy+s*R0*.52)}}
  g.font=`700 ${R0*.09}px system-ui,sans-serif`;g.fillStyle='#9aa3b8';g.textAlign='center';g.fillText('x1000 rpm',cx,cy+R0*.4);
  const q=ang(eu.r);g.beginPath();g.moveTo(cx-Math.cos(q)*R0*.14,cy-Math.sin(q)*R0*.14);g.lineTo(cx+Math.cos(q)*R0*.84,cy+Math.sin(q)*R0*.84);
  g.lineWidth=3.2;g.strokeStyle='#ff3b30';g.lineCap='round';g.stroke();g.lineCap='butt';
  g.beginPath();g.arc(cx,cy,R0*.08,0,7);g.fillStyle='#d8dbe3';g.fill();
}
let bpTurbo=0;
function hud(){
  const t=agora(),dt=t-R.verde,u=Math.max(.75,Math.min(1.4,Math.min(W/800,H/480)));
  const tempo=R.tFim!=null?R.tFim:Math.max(0,dt/1000);
  // barra do topo: tempo, progresso e bandeira
  const bx=14+58*u,bw=Math.max(40,W-bx-40*u),by=8,bh=12*u;
  txt(fmtT(tempo),10,by+bh/2,16*u,'#fff','left',false,3);
  rr(bx,by,bw,bh,bh/2);g.fillStyle='rgba(0,0,0,.7)';g.fill();g.strokeStyle='rgba(255,255,255,.65)';g.lineWidth=1.5;g.stroke();
  const p1=clamp(eu.d/R.dist,0,1),p2=clamp(rival.d/R.dist,0,1);
  if(p1>.005){rr(bx+2,by+2,Math.max(bh-4,(bw-4)*p1),bh-4,(bh-4)/2);g.fillStyle='#e4f1ff';g.fill()}
  g.beginPath();g.arc(bx+3+(bw-6)*p2,by+bh/2,bh*.34,0,7);g.fillStyle='#ff4b3e';g.fill();
  g.beginPath();g.arc(bx+3+(bw-6)*p1,by+bh/2,bh*.4,0,7);g.fillStyle='#fff';g.fill();g.lineWidth=1.5;g.strokeStyle='#1a64c8';g.stroke();
  const fx=W-30*u,q=4*u;for(let i=0;i<4;i++)for(let j=0;j<3;j++){g.fillStyle=(i+j)%2?'#111':'#fff';g.fillRect(fx+i*q,by+j*q-1,q,q)}
  let y=by+bh+24*u;
  if(R.aposta){txt(T('Aposta de {v}',{v:reais(R.aposta)}),W/2,by+bh+34*u,26*u,'#ffffff',null,false,4)}
  const falta=Math.max(0,R.dist-eu.d),gap=rival.d-eu.d;
  txt(T('Faltam {n} m',{n:falta.toFixed(0)}),10,by+bh+24*u,12*u,'#fff','left',false,3);
  txt(`${rival.spec.nome} ${gap>=0?'+':'−'}${Math.abs(gap).toFixed(1)} m`,10,by+bh+44*u,12*u,gap>0?'#ffa89d':'#a6e8ff','left',false,3);
  // contagem regressiva no carro
  const [cx0,cy0]=tela2d(paraCam([2.6,.62,eu.d]));
  let big='';
  if(dt>=0&&dt<900)big='VAI!';else if(dt<0&&dt>=-1250)big='1';else if(dt<-1250&&dt>=-3000)big='2';else if(dt<-3000&&dt>=-4750)big='3';
  if(!R.cont&&dt<0)somContagem();
  if(big){const fr=big==='VAI!'?dt/900:(dt<-3000?(dt+4750)/1750:dt<-1250?(dt+3000)/1750:(dt+1250)/1250),esc=1+.28*(1-fr)**2;
    g.save();g.translate(cx0,cy0);g.scale(esc,esc);txt(big==='VAI!'?T('VAI!'):big,0,0,(big==='VAI!'?86:120)*u,big==='VAI!'?'#fff':'#ffe08a',null,true,7);g.restore()}
  if(!eu.largou&&dt<900&&!R.queimou){const e=W<560,hy=e?by+bh+80*u:y+2*u;
    if(e){txt(T('Segure o acelerador até a faixa verde'),W/2,hy,13*u,'#ffe08a',null,false,3);txt(T('e o carro larga sozinho no VAI!'),W/2,hy+16*u,13*u,'#ffe08a',null,false,3)}
    else txt(T('Segure o acelerador até a faixa verde: o carro larga sozinho no VAI!'),W/2,hy,13*u,'#ffe08a',null,false,3)}
  // avaliação da largada e das trocas
  let a=t<aviso.ate?aviso.t:'';
  if(!a&&eu.quebrou)a='ESTOUROU O MOTOR!';
  if(a){const bom=/PERFEIT|EXCELENTE/.test(a),med=/MÉDIA/.test(a),mau=/RUIM|PATIN|AFOG|QUEIM|NÃO|ESTOUR/.test(a);
    txt(T(bom?'EXCELENTE':a),cx0+W*.16,cy0+10*u,(bom?30:26)*u,bom?'#fff':med?'#ffd21f':mau?'#ff6b5e':'#ffd21f',null,true,5)}
  if(eu.largou&&eu.m===0&&!R.fim&&!a&&dt<6000)txt(T('Toque no + com o ponteiro na faixa verde'),W/2,by+bh+(R.aposta?62:30)*u,13*u,'#ffe08a',null,false,3);
  medidor(zonaLarga(eu));
  // botões
  const nm=eu.spec.up.nos?1+eu.spec.up.nos*.7:0;
  $('bNos').disabled=eu.nos<=0;$('bNos').style.setProperty('--p',(nm?clamp(eu.nos/nm,0,1)*100:0)+'%');
  $('bMl').textContent=T('MARCHA');$('bMarcha').style.opacity=eu.largou?1:.4;$('bGas').style.visibility=eu.largou?'hidden':'visible';
}
let _t0=0,_ema=16,_n=0,_bom=0,_sub=0,_pulo=0;
function adaptaRes(){   // mede o tempo de cada quadro; se pesar, baixa a resolução interna (e volta a subir se sobrar folga)
  const p=performance.now(),dt=p-_t0;_t0=p;if(dt>250||dt<=0)return;_ema=_ema*.92+dt*.08;
  if(++_n<40)return;_n=0;
  if(_ema>24&&escRes>.8){escRes=Math.max(.8,escRes-.2);if(p-_sub<8000)tetoRes=escRes;redim();_bom=0}
  else if(_ema<18.5){if(++_bom>=8&&escRes<tetoRes-.01){escRes=Math.min(tetoRes,escRes+.15);_sub=p;redim();_bom=0}}else _bom=0;
}
function quadro(){
  if(tela!=='corrida'&&(_pulo^=1)){requestAnimationFrame(quadro);return}   // menus e oficina rodam a 30 quadros: mesma aparência, metade do esforço
  adaptaRes();
  const t=agora(),retrato=W<H;
  if(musCustom&&musEl){musEl.volume=tela==='corrida'?.4:.8;if(!musOn){if(!musEl.paused)musEl.pause()}else if(musEl.paused&&t-musTent>1500){musTent=t;musEl.play().catch(()=>{})}}
  g.clearRect(0,0,W,H);
  if(tela==='corrida'&&R){
    atualiza();
    const tre=eu.derrapa||eu.nosOn?(Math.random()-.5)*.03:0,rap=clamp(eu.v/60,0,1);
    cam={x:14.6+tre,y:.78+tre,z:eu.d+.2,yaw:-Math.PI/2,pitch:0,f:retrato?W*2.4:Math.min(W*1.75,H*4.2),cy:H*(retrato?.4:.36)};
    cenario(R.dist,1);
    carro(rival.spec,-2.6,rival.d,rival);carro(eu.spec,2.6,eu.d,eu);
    desenhar();letreiro(R.dist);
    if(eu.derrapa&&Math.random()<.7)for(const s of [-1,1])fumaca.push({x:2.6+s*.85,z:eu.d+CARROS[eu.spec.carro].eixo[CARROS[eu.spec.carro].tr==='T'?1:0]-.3,t});
    fumaca=fumaca.filter(f=>t-f.t<800);
    for(const f of fumaca){const k=(t-f.t)/800,p=paraCam([f.x,.25+k*.8,f.z-k*1.5]);if(p[2]>.5){const [x,y]=tela2d(p),r=cam.f*(.2+k*.7)/p[2],gr=g.createRadialGradient(x,y,0,x,y,r);
      gr.addColorStop(0,`rgba(215,210,225,${.3*(1-k)})`);gr.addColorStop(1,'rgba(215,210,225,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}}
    if(rap>.4){g.strokeStyle=`rgba(255,255,255,${(rap-.4)*.35})`;g.lineWidth=1.4;for(let i=0;i<7;i++){const yy=H*(.2+Math.random()*.42),x0=Math.random()*W,l=W*(.08+Math.random()*.16)*rap;g.beginPath();g.moveTo(x0,yy);g.lineTo(x0-l,yy);g.stroke()}}
    somAtualiza(eu,(eu.largou||gas)&&!R.fim);hud();
  } else {
    const a=t/4500+.6,r=7,alvoZ=24;
    if(tela==='garagem'){   // oficina: carro de lado, parede de garagem
      const cab=($('gCab').offsetHeight||90),f=retrato?W*3:Math.min(W*1.5,(H-cab)*4.2),cy=retrato?cab+(H*.5-cab)*.5:cab+(H-cab)*.46;
      cam={x:14.6,y:.78,z:alvoZ+.2,yaw:-Math.PI/2,pitch:0,f,cy,dx:retrato?0:-W*.2};
      cenarioGaragem(cy+.78*f/14.6);
    }else{
    cam={x:Math.sin(a)*r,y:2.3,z:alvoZ-Math.cos(a)*r,yaw:-a,pitch:-.22,f:Math.min(W*(retrato?1.15:.8),H*1.1),cy:H*.5,dx:0};
    cenario(201)}
    carro(conta?(tela==='garagem'?meuSpec():(olhando=conta.carro,meuSpec())):{carro:5,cor:'#1565c0',roda:0,asa:0,neon:1,up:{}},0,alvoZ,null);
    desenhar();
  }
  requestAnimationFrame(quadro);
}
/* ---------- CONTROLES ---------- */
const nitro=()=>{if(tela==='corrida'&&eu&&eu.largou&&eu.nos>0){eu.nosTap=true;eu.nosT=Math.min(1.2,(eu.nosT||0)+.45);diz(T('NITRO!'),500)}},nitroSolta=()=>{};
const bg=$('bGas');
bg.onpointerdown=e=>{e.preventDefault();gas=true;try{bg.setPointerCapture(e.pointerId)}catch(x){}};
bg.onpointerup=bg.onpointercancel=bg.onlostpointercapture=()=>gas=false;
$('bMarcha').onpointerdown=e=>{e.preventDefault();acaoMarcha()};
$('bNos').onpointerdown=e=>{e.preventDefault();nitro()};for(const ev of ['pointerup','pointerleave','pointercancel'])$('bNos').addEventListener(ev,nitroSolta);
addEventListener('keydown',e=>{
  if(tela!=='corrida')return;
  if(['ArrowUp','KeyW','Space'].includes(e.code))e.preventDefault();
  if(e.code==='ArrowUp'||e.code==='KeyW')gas=true;
  if(!e.repeat&&(e.code==='Space'||e.code==='ShiftLeft'||e.code==='ShiftRight'))acaoMarcha();
  if(e.code==='KeyN'&&!e.repeat)nitro();
});
addEventListener('keyup',e=>{if(e.code==='ArrowUp'||e.code==='KeyW')gas=false;if(e.code==='KeyN')nitroSolta()});
addEventListener('blur',()=>gas=false);
addEventListener('contextmenu',e=>e.preventDefault());
if(!window.NUVEM)conectar();requestAnimationFrame(quadro);
