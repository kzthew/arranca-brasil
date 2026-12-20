/* Carros e física: o mesmo arquivo roda no jogo e no servidor */
(function(raiz){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// do pior (grátis) ao melhor (mais caro). perfil: [z(frente +), y]
const CARROS=[
 {nome:'Fusquinha 1.6',preco:4000,nv:0,cv:62,kg:800,tr:'T',w:1.55,eixo:[1.31,-1.07],
  corpo:[[-1.9,.4],[1.9,.4],[1.95,.62],[1.7,.84],[.8,.98],[-1.1,1.0],[-1.75,.78]],
  teto:[[-1.4,.93],[.82,.98],[.45,1.38],[0,1.54],[-.55,1.52],[-1.05,1.28]]},
 {nome:'Fiae Uni Turbo',preco:6000,nv:1,cv:84,kg:790,tr:'D',w:1.55,eixo:[1.1,-1.3],
  corpo:[[-1.7,.36],[1.75,.36],[1.77,.72],[1.55,.86],[.82,.98],[-1.7,1.02]],
  teto:[[-1.68,1.0],[.8,.98],[.3,1.55],[-1.55,1.57]]},
 {nome:'Chevete Tubarão',preco:14000,nv:2,cv:112,kg:880,tr:'T',w:1.6,eixo:[1.37,-1.02],
  corpo:[[-2.0,.35],[1.95,.35],[2.0,.68],[1.7,.84],[.7,.93],[-1.98,.95]],
  teto:[[-1.25,.94],[.65,.93],[.05,1.38],[-.85,1.38]]},
 {nome:'Golfe GTE',preco:28000,nv:3,cv:150,kg:920,tr:'D',w:1.62,eixo:[1.272,-1.386],
  corpo:[[-1.9,.35],[1.95,.35],[1.98,.72],[1.82,.86],[.75,.95],[-1.88,.98]],
  teto:[[-1.78,.97],[.7,.95],[.12,1.42],[-1.45,1.44]]},
 {nome:'Opaló 4.1',preco:55000,nv:4,cv:260,kg:1200,tr:'T',w:1.76,eixo:[1.575,-1.019],
  corpo:[[-2.35,.36],[2.35,.36],[2.38,.8],[2.1,.9],[.6,.95],[-1.4,1.0],[-2.35,.93]],
  teto:[[-1.75,.99],[.55,.95],[-.15,1.36],[-.95,1.36]]},
 {nome:'Fiae 147',preco:0,nv:0,cv:52,kg:790,tr:'D',w:1.4,eixo:[1.181,-1.029],
  corpo:[[-1.78,.34],[1.8,.34],[1.82,.62],[1.62,.78],[.65,.88],[-1.76,.9]],
  teto:[[-1.4,.9],[.6,.9],[.3,1.3],[-1.3,1.3]]},
 // motos (índices 6 a 8): com piloto em cima, tração só atrás
 {nome:'Hunda Titã 160',moto:1,preco:7000,nv:1,cv:22,kg:185,tr:'T',w:.5,eixo:[.875,-.875],corpo:[[-1.4,.3],[1.28,.3]],teto:[[0,1]]},
 {nome:'Hunda África Twim',moto:1,preco:32000,nv:3,cv:78,kg:255,tr:'T',w:.5,eixo:[.906,-.906],corpo:[[-1.38,.3],[1.1,.3]],teto:[[0,1]]},
 {nome:'BMV S1000 RRR',moto:1,preco:95000,nv:5,cv:128,kg:238,tr:'T',w:.5,eixo:[.93,-.93],corpo:[[-1.1,.3],[1.13,.3]],teto:[[0,1]]},
 {nome:'Sívico Si 2.0',preco:42000,nv:3,cv:197,kg:1180,tr:'D',w:1.7,eixo:[1.359,-1.314],
  corpo:[[-2.2,.34],[2.2,.34],[2.22,.7],[1.9,.82],[.9,.92],[-2.2,.98]],
  teto:[[-1.45,.95],[.75,.92],[.15,1.38],[-1.05,1.38]]},
 {nome:'Savera G3 1.8',preco:21000,nv:2,cv:112,kg:1010,tr:'D',w:1.65,eixo:[1.41,-1.352],
  corpo:[[-2.2,.36],[2.2,.36],[2.22,.74],[1.9,.9],[.9,.98],[-2.2,1.0]],
  teto:[[-.65,.98],[.9,.98],[.3,1.38],[-.6,1.38]]},
];
const UPS=[['motor','Motor (preparação)',700],['turbo','Turbo',900],['pneu','Pneu de arrancada',500],
 ['cambio','Câmbio forjado',600],['peso','Alívio de peso',450],['nos','Nitro',650],
 ['escape','Escapamento esportivo',500],['susp','Suspensão esportiva',550],['dif','Diferencial autoblocante',600],['inter','Intercooler',700],['v6','Motor V6',2600]];
const MAXUP={v6:1};const maxUp=k=>MAXUP[k]||3;
const CORES=['#d3222a','#ffd21f','#1565c0','#1b9e4b','#f2f2f2','#17171c','#ff6a00','#8e24aa','#ff4fa3','#00b8d4','#8bc34a','#9aa0a8','#5d4037','#0d2a6b','#7b1530','#f1e3b0','#009688','#555a63','#3949ab','#ffb300','#b71c1c','#e65100','#f9a825','#c0ca33','#2e7d32','#00695c','#00acc1','#0288d1','#1a237e','#4a148c','#ad1457','#6d4c41','#bcaaa4','#cfd8dc','#37474f','#263238','#d4af37','#b87333','#7cff6b','#ff2d95'];
const precoUp=(carro,k,nivel)=>Math.round(UPS.find(u=>u[0]===k)[2]*(nivel+1)*(1+(CARROS[carro]?CARROS[carro].nv:carro)*.35)/50)*50;
const VMARCHA=[13,23,33,43,55];
function novoEstado(spec){
  const c=CARROS[spec.carro],u=spec.up;
  return {spec,d:0,v:0,r:.15,m:0,boost:0,nos:u.nos?1+u.nos*.7:0,nosOn:false,troca:0,afoga:0,patina:0,calor:0,quebrou:false,largou:false,
   kg:c.kg*(1-u.peso*.06),W:c.cv*(1+u.motor*.18+(u.escape|0)*.05)*(1+(u.v6|0)*.24)*735*1.15,turbo:u.turbo*.22*(1+(u.inter|0)*.12),inter:u.inter|0,
   mu:1.0+u.pneu*.17+(u.susp|0)*.06+c.nv*.04,tr:(c.tr==='T'?.66:.63)+(u.dif|0)*.025,top:1+u.motor*.04+u.turbo*.04+(u.v6|0)*.03+c.nv*.025,ttroca:.26-u.cambio*.05};
}
const zonaLarga=e=>{const c=.52+e.spec.up.pneu*.04;return [c-.09,c+.09]};
function largar(e){
  e.largou=true;const [a,b]=zonaLarga(e);
  if(e.r>b){e.patina=(e.r-b)*3.2;return 'PATINOU!'}
  if(e.r<a){e.afoga=(a-e.r)*2.6;return 'AFOGOU!'}
  e.boost=.6;return 'LARGADA PERFEITA!';
}
function trocar(e){
  if(!e.largou||e.m>=4||e.troca>0||e.quebrou)return '';
  const r=e.r,q=r>=.86&&r<=.96?2:(r>=.74&&r<.86)||(r>.96&&r<.99)?1:0;   // 0 ruim, 1 média, 2 excelente
  e.troca=e.ttroca*[1.25,.8,.45][q];e.m++;e.boost*=[.3,.6,.85][q];
  return ['RUIM','MÉDIA','EXCELENTE'][q];
}
function passo(e,gas,dt){
  if(!e.largou){const [za,zb]=zonaLarga(e);e.r=clamp(e.r+(gas?.75:-.9)*dt,.15,(za+zb)/2+.04);return}
  const vmax=VMARCHA[e.m]*e.top;
  e.r=Math.max(e.v/vmax,e.m===0?Math.max(.3,e.r-dt*.9):.15);
  const corte=e.r>=1;
  e.boost=clamp(e.boost+(gas?dt*(.9+e.r):-dt*3),0,1);
  if(e.nosTap){e.nosT=Math.max(0,(e.nosT||0)-dt);e.nosOn=e.nos>0&&gas&&e.nosT>0}   // jogador: cada toque dá uma rajada curta
  else e.nosOn=e.nosOn&&e.nos>0&&gas;
  if(e.nosOn)e.nos-=dt;
  let F=0;
  if(gas&&!corte&&e.troca<=0&&!e.quebrou){
    const x=clamp(e.r,0,1),curva=clamp(1-1.35*(x-.88)*(x-.88),.3,1);
    let P=e.W*curva*(1+e.turbo*e.boost*1.6)*(e.nosOn?1.35:1);
    if(e.afoga>0)P*=.4;
    F=P*.82/Math.max(e.v,7);
  }
  const lim=e.mu*e.kg*9.81*e.tr;
  e.derrapa=false;
  if(F>lim||(e.patina>0&&gas)){e.derrapa=true;F=Math.min(F,lim)*(e.patina>0?.6:.92)}
  e.v=Math.max(0,e.v+(F-.4*e.v*e.v-e.kg*.15)/e.kg*dt);
  e.v=Math.min(e.v,vmax*1.005);
  e.d+=e.v*dt;
  e.troca-=dt;e.afoga-=dt;e.patina-=dt;
  e.calor=Math.max(0,e.calor+(corte&&gas&&e.m<4?dt:-dt*.5));
  if(e.calor>2.5+e.inter*.35)e.quebrou=true;
  e.r=Math.min(e.r,1);
}
// piloto automático (CPU e conferência de tempos no servidor)
function piloto(e,troca){
  if(e.r>=troca)trocar(e);
  if(e.nos>0&&e.m>=1)e.nosOn=true;
  passo(e,true,1/120);
}
function simular(spec,dist,largada,troca){
  const e=novoEstado(spec),z=zonaLarga(e);e.r=largada==null?(z[0]+z[1])/2:largada;largar(e);
  let t=0;while(e.d<dist&&t<(dist>500?260:60)){piloto(e,troca||.91);t+=1/120}
  return {et:t,vel:e.v*3.6,dnf:e.d<dist};
}
/* Rival da CPU: em 90% das vezes é um carro/preparação mais fraco (com os erros dela, cerca de 8% mais lento que o melhor tempo do jogador);
   em 10% vem um pouco mais forte (cerca de 2% mais rápido). Escolhe, entre todos os carros e níveis de peça,
   a combinação cujo tempo fica mais perto do alvo. Também erra um pouco a largada e as trocas, como um jogador. */
function criaCpu(eu,dist,rnd){
  const base={};for(const [k] of UPS)base[k]=(eu.up&&eu.up[k]|0);
  const ref=simular({carro:eu.carro,up:base},dist,null,.91).et,forte=rnd()<(dist===1500?.4:.1),alvo=ref*(forte?.925:.995);
  let m=null;
  for(let c=0;c<CARROS.length;c++)for(const dl of [-3,-2,-1,0,1]){
    const up={};for(const [k] of UPS)up[k]=clamp(base[k]+dl,0,maxUp(k));
    const et=simular({carro:c,up},dist,null,.91).et,s=Math.abs(et/alvo-1)+rnd()*.012;
    if(!m||s<m.s)m={s,carro:c,up}}
  const spec={carro:m.carro,up:m.up},z=zonaLarga(novoEstado(spec));
  const p={rt:.04+rnd()*.1,r:(z[0]+z[1])/2+(rnd()-.5)*.14,troca:(forte?.9:.84)+rnd()*.12};
  if(!forte&&m.carro===eu.carro&&UPS.every(([k])=>m.up[k]===base[k])){p.troca-=.05;p.rt+=.08}   // sem carro mais fraco possível (ex.: Fusca): a CPU só erra mais
  const x=simular(spec,dist,p.r,p.troca);
  return {carro:m.carro,up:m.up,p,x,forte};
}
const api={CARROS,UPS,MAXUP,maxUp,CORES,precoUp,novoEstado,zonaLarga,largar,trocar,passo,piloto,simular,criaCpu,clamp};
if(typeof module!=='undefined')module.exports=api;else Object.assign(raiz,api);
})(this);
