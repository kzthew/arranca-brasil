/* Servidor do Arrancada BR: contas, salas, apostas. Só usa o que já vem no Node.
   Rodar:  node servidor.js     Abrir: http://localhost:3000 */
'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),os=require('os');
const F=require('./public/fisica.js');
const PORTA=process.env.PORT||3000, DADOS=process.env.DADOS||path.join(__dirname,'dados');
fs.mkdirSync(DADOS,{recursive:true});
const ARQ=path.join(DADOS,'contas.json'),ARQS=path.join(DADOS,'segredo.txt');
let SEGREDO=process.env.SEGREDO;
if(!SEGREDO){try{SEGREDO=fs.readFileSync(ARQS,'utf8')}catch(e){SEGREDO=crypto.randomBytes(32).toString('hex');fs.writeFileSync(ARQS,SEGREDO)}}
// se o arquivo de contas estiver corrompido o servidor para, em vez de apagar tudo
const contas=Object.assign(Object.create(null),fs.existsSync(ARQ)?JSON.parse(fs.readFileSync(ARQ,'utf8')):{});
/* Banco de dados (PostgreSQL) opcional: com a variável DATABASE_URL as contas ficam guardadas lá, e sobrevivem a reinícios
   do servidor. Sem ela, só o arquivo em disco (no plano grátis do Render o disco é apagado quando o serviço dorme). */
const PG=process.env.DATABASE_URL?require('./pg.js')(process.env.DATABASE_URL):null;
const noBanco=Object.create(null);let pgTimer=null;
function gravar(){fs.writeFileSync(ARQ+'.tmp',JSON.stringify(contas));fs.renameSync(ARQ+'.tmp',ARQ);if(PG){clearTimeout(pgTimer);pgTimer=setTimeout(salvaBanco,300)}}
async function salvaBanco(){
  let falhou=false;
  for(const k of Object.keys(contas)){const j=JSON.stringify(contas[k]);if(noBanco[k]===j)continue;
    try{await PG.salva(k,j);noBanco[k]=j}catch(e){falhou=true;console.error('banco: não salvou',k,'-',e.message)}}
  if(falhou){clearTimeout(pgTimer);pgTimer=setTimeout(salvaBanco,10000)}
}
async function carregaBanco(){
  if(!PG)return;
  await PG.iniciar();const linhas=await PG.todas();let n=0;
  for(const [k,j] of linhas){try{contas[k]=JSON.parse(j);noBanco[k]=j;n++}catch(e){console.error('banco: conta ilegível',k)}}
  console.log('Banco de dados conectado:',n,'conta(s) carregada(s)');
  salvaBanco();   // contas que só existiam no arquivo vão para o banco
}
const hmac=t=>crypto.createHmac('sha256',SEGREDO).update(t).digest('base64url');
const igual=(a,b)=>a.length===b.length&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b));
const hashSenha=(s,sal)=>crypto.scryptSync(s,sal,32).toString('hex');
// selo: cópia assinada da conta guardada no aparelho, para recuperar se o servidor perder o disco
const selar=c=>{const j=Buffer.from(JSON.stringify(c)).toString('base64url');return j+'.'+hmac('selo'+j)};
function abrirSelo(s){const [j,a]=String(s||'').split('.');if(!a||!igual(a,hmac('selo'+j)))return null;return JSON.parse(Buffer.from(j,'base64url'))}
const token=n=>n+'.'+hmac('token'+n+contas[n].sal);

const online=new Map(),salas=new Map(),tentativas=new Map();
const envia=(ws,m)=>ws&&ws.enviar(JSON.stringify(m));
const erro=(ws,m)=>envia(ws,{t:'erro',m});
function publico(c){const {sal,hash,...p}=c;return p}
const mandaConta=ws=>envia(ws,{t:'conta',c:publico(contas[ws.nome]),token:token(ws.nome),selo:selar(contas[ws.nome])});
const specDe=c=>({nome:c.nome,carro:c.carro,cor:c.cor,roda:c.roda,est:c.est|0,aro:c.aro|0,freio:c.freio|0,faixa:c.faixa|0,asa:c.asa,asaC:c.asaC|0,neon:c.neon,acab:c.acab|0,baixo:c.baixo|0,farol:c.farol|0,fogo:c.fogo|0,up:{...c.ups[c.carro]}});
const semUps=()=>Object.fromEntries(F.UPS.map(u=>[u[0],0]));

function logar(ws,n){
  const antigo=online.get(n);
  if(antigo&&antigo!==ws){sairSala(antigo);antigo.nome=null;envia(antigo,{t:'fora'})}
  if(ws.nome&&ws.nome!==n){sairSala(ws);online.delete(ws.nome)}
  ws.nome=n;online.set(n,ws);mandaConta(ws);
}
function estadoSala(s){
  s.j.forEach((ws,i)=>{const o=s.j[1-i];
    envia(ws,{t:'sala',cod:s.cod,host:i===0,dist:s.dist,aposta:s.aposta,eu:s.pronto[i],
      rival:o?{...specDe(contas[o.nome]),grana:contas[o.nome].grana,pronto:s.pronto[1-i]}:null})});
}
let fila=null;
function sairSala(ws){
  if(fila===ws)fila=null;
  const s=ws.sala;if(!s)return;const i=s.j.indexOf(ws);
  if(s.corrida){entregar(s,i,{dnf:true});}
  ws.sala=null;s.j.splice(i,1);s.pronto=[false,false];
  if(!s.j.length||s.cpu){salas.delete(s.cod);return}
  estadoSala(s);
}
const novoCodigo=()=>{let c;do{c=Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[crypto.randomInt(32)]).join('')}while(salas.has(c));return c};
const apostaValida=v=>Number.isInteger(v)&&v>=0&&v<=1e6;

function largada(s){
  const nomes=s.j.map(w=>w.nome),espera=crypto.randomInt(1200),em=Date.now()+1500;
  s.pronto=[false,false];
  const R=s.corrida={nomes,socks:[...s.j],verde:em+5700,dist:s.dist,aposta:s.aposta,res:[null,null],specs:nomes.map(n=>specDe(contas[n]))};
  if(s.cpu){ // o resultado da CPU é calculado aqui, o jogo só repete
    const eu=R.specs[0],cp=F.criaCpu(eu,s.dist,Math.random),up=cp.up;
    const spec={nome:['Zé do Turbo','Marquinhos AP','Dona Cida','Juninho 2T'][crypto.randomInt(4)],carro:cp.carro,cor:F.CORES[1+crypto.randomInt(F.CORES.length-1)],roda:crypto.randomInt(13),est:crypto.randomInt(5),aro:crypto.randomInt(4),freio:crypto.randomInt(5),faixa:crypto.randomInt(5),asa:crypto.randomInt(5),asaC:crypto.randomInt(6),neon:crypto.randomInt(8),up};
    const p=cp.p,x=cp.x;
    R.specs[1]=spec;R.nomes[1]=spec.nome;R.res[1]={rt:p.rt,et:x.et,vel:x.vel,queimou:false,dnf:x.dnf};R.cpu=p;
  }
  R.timer=setTimeout(()=>{for(let i=0;i<2;i++)entregar(s,i,{dnf:true})},em-Date.now()+55000);
  R.socks.forEach((ws,i)=>envia(ws,{t:'largada',em,espera,agora:Date.now(),dist:s.dist,aposta:s.aposta,eu:R.specs[i],rival:R.specs[1-i],cpu:R.cpu||null}));
}
function entregar(s,i,r){
  const R=s.corrida;if(!R||i<0||R.res[i])return;
  const n=v=>Number.isFinite(+v)?+v:0;
  const x={rt:n(r.rt),et:n(r.et),vel:F.clamp(n(r.vel),0,500),queimou:!!r.queimou||n(r.rt)<0,dnf:!!r.dnf};
  if(!x.dnf){ // recusa tempo impossível para o carro
    const melhor=F.simular(R.specs[i],R.dist).et, passou=(Date.now()-R.verde)/1000;
    if(x.et<melhor*.93||x.rt+x.et>passou+1.5)x.dnf=true;
  }
  R.res[i]=x;
  if(R.res[0]&&R.res[1])fechar(s);
}
function fechar(s){
  const R=s.corrida;s.corrida=null;clearTimeout(R.timer);
  const [a,b]=R.res,ruim=r=>r.queimou||r.dnf,tot=r=>r.rt+r.et;
  let v; // 1 = jogador 0 ganhou
  if(ruim(a)||ruim(b))v=ruim(a)&&ruim(b)?0:ruim(a)?-1:1;else v=Math.abs(tot(a)-tot(b))<.001?0:tot(a)<tot(b)?1:-1;
  (s.cpu?[0]:[0,1]).forEach(i=>{
    const c=contas[R.nomes[i]],meu=i?-v:v,r=R.res[i];
    // sem aposta: prêmio da pista. Com aposta: ganha ou perde o valor.
    let delta=meu*R.aposta;
    if(!R.aposta&&!ruim(r))delta=meu>0?(s.cpu?600+F.CARROS[c.carro].nv*250:500):150;
    delta=Math.max(delta,-c.grana);c.grana+=delta;
    if(meu>0)c.vit++;if(meu<0)c.der++;
    const ws=R.socks[i];
    if(ws.nome===R.nomes[i]){mandaConta(ws);envia(ws,{t:'resultado',v:meu,delta,a:r,b:R.res[1-i],nomes:[i,1-i].map(j=>R.specs[j].nome)})}
  });
  gravar();
  if(!s.cpu&&s.j.length===2)estadoSala(s);
  if(s.cpu&&s.j[0]){s.j[0].sala=null;salas.delete(s.cod)}
}

const OPS={
  criar(ws,m){
    const n=String(m.nome||'').trim(),s=String(m.senha||'');
    if(!/^[A-Za-z0-9_À-ÿ]{3,14}$/.test(n))return erro(ws,'Nome: 3 a 14 letras ou números, sem espaço.');
    if(s.length<6||s.length>60)return erro(ws,'A senha precisa de pelo menos 6 caracteres.');
    const k=n.toLowerCase();if(contas[k])return erro(ws,'Esse nome já existe.');
    const sal=crypto.randomBytes(16).toString('hex');
    contas[k]={nome:n,sal,hash:hashSenha(s,sal),grana:1500,carro:5,donos:[5],ups:{5:semUps()},cor:'#1565c0',roda:0,asa:0,neon:0,vit:0,der:0};
    gravar();logar(ws,k);
  },
  entrar(ws,m){
    const k=String(m.nome||'').trim().toLowerCase(),s=String(m.senha||'').slice(0,60);
    const chave=ws.ip+'|'+k,t=tentativas.get(chave)||{n:0,ate:0};
    if(t.n>=6&&Date.now()<t.ate)return erro(ws,'Muitas tentativas. Espere um minuto.');
    let c=contas[k];
    // recuperação: o selo traz a conta inteira, e a senha continua sendo exigida
    if(!c){const x=abrirSelo(m.selo);if(x&&x.nome.toLowerCase()===k&&igual(x.hash,hashSenha(s,x.sal))){c=contas[k]=x;gravar()}}
    if(!c||!igual(c.hash,hashSenha(s,c.sal))){tentativas.set(chave,{n:t.n+1,ate:Date.now()+60000});return erro(ws,'Nome ou senha errados.')}
    tentativas.delete(chave);logar(ws,k);
  },
  voltar(ws,m){
    const [k,a]=String(m.token||'').split('.');
    if(!contas[k]){   // o servidor perdeu o disco: a cópia assinada que está no aparelho traz a conta de volta, sem pedir senha de novo
      const x=abrirSelo(m.selo);
      if(x&&a&&String(x.nome).toLowerCase()===k&&igual(k+'.'+hmac('token'+k+x.sal),k+'.'+a)){contas[k]=x;gravar();return logar(ws,k)}
      return envia(ws,{t:'deslogado',m:x?'O servidor perdeu os dados. Entre com nome e senha para recuperar.':''})}
    if(!a||!igual(token(k),k+'.'+a))return envia(ws,{t:'deslogado',m:''});
    logar(ws,k);
  },
  logout(ws){sairSala(ws);online.delete(ws.nome);ws.nome=null},
};
const LOGADO={
  comprarCarro(ws,c,m){const car=F.CARROS[m.i];if(!car||c.donos.includes(m.i))return;
    if(c.grana<car.preco)return erro(ws,'Dinheiro insuficiente.');
    c.grana-=car.preco;c.donos.push(m.i);c.ups[m.i]=semUps();c.carro=m.i},
  usarCarro(ws,c,m){if(c.donos.includes(m.i))c.carro=m.i},
  comprarUp(ws,c,m){const u=c.ups[c.carro];if(!F.UPS.some(x=>x[0]===m.k)||(u[m.k]|0)>=F.maxUp(m.k))return;
    const p=F.precoUp(c.carro,m.k,u[m.k]|0);if(c.grana<p)return erro(ws,'Dinheiro insuficiente.');c.grana-=p;u[m.k]=(u[m.k]|0)+1},
  visual(ws,c,m){if(typeof m.cor==='string'&&/^#[0-9a-f]{6}$/i.test(m.cor))c.cor=m.cor.toLowerCase();
    for(const [k,max] of [['roda',12],['est',4],['aro',3],['freio',4],['faixa',4],['asa',4],['asaC',5],['neon',7],['acab',4],['baixo',3],['farol',5],['fogo',3]])if(Number.isInteger(m[k]))c[k]=F.clamp(m[k],0,max)},
};
function mensagem(ws,m){
  if(m.t==='ping')return envia(ws,{t:'pong',c:m.c,h:Date.now()});
  if(Object.hasOwn(OPS,m.t))return OPS[m.t](ws,m);
  if(!ws.nome)return;
  const c=contas[ws.nome],s=ws.sala;
  if(Object.hasOwn(LOGADO,m.t)){
    if(s&&s.corrida)return;
    LOGADO[m.t](ws,c,m);gravar();mandaConta(ws);
    if(s){s.pronto=[false,false];estadoSala(s)}
    return;
  }
  const dist=[402,1500,3000].includes(m.dist)?m.dist:201;
  if(m.t==='criarSala'){sairSala(ws);const n={cod:novoCodigo(),j:[ws],pronto:[false,false],dist:201,aposta:0};salas.set(n.cod,n);ws.sala=n;estadoSala(n)}
  else if(m.t==='entrarSala'){const n=salas.get(String(m.cod||'').toUpperCase());
    if(!n||n.cpu)return erro(ws,'Sala não encontrada. Confira o código.');
    if(n===s)return;if(n.j.length>1)return erro(ws,'Essa sala está cheia.');
    sairSala(ws);n.j.push(ws);ws.sala=n;n.pronto=[false,false];estadoSala(n)}
  else if(m.t==='fila'){
    sairSala(ws);
    if(fila&&fila!==ws&&fila.nome&&online.get(fila.nome)===fila&&!fila.sala){const a=fila;fila=null;
      const n={cod:novoCodigo(),j:[a,ws],pronto:[false,false],dist:402,aposta:0};salas.set(n.cod,n);a.sala=n;ws.sala=n;estadoSala(n)}
    else{fila=ws;erro(ws,'Procurando adversário…')}}
  else if(m.t==='filaSai'){if(fila===ws)fila=null;erro(ws,'Busca cancelada.')}
  else if(m.t==='cpu'){
    if(!apostaValida(m.aposta)||m.aposta>c.grana)return erro(ws,'Você não tem esse valor para apostar.');
    sairSala(ws);const n={cod:novoCodigo(),j:[ws],pronto:[false,false],dist,aposta:m.aposta,cpu:true};salas.set(n.cod,n);ws.sala=n;largada(n)}
  else if(m.t==='sairSala')sairSala(ws);
  else if(!s)return;
  else if(m.t==='config'){if(s.j[0]!==ws||s.corrida)return;
    if(!apostaValida(m.aposta))return erro(ws,'Valor de aposta inválido.');
    if(s.dist!==dist||s.aposta!==m.aposta){s.dist=dist;s.aposta=m.aposta;s.pronto=[false,false]}estadoSala(s)}
  else if(m.t==='pronto'){if(s.corrida)return;const i=s.j.indexOf(ws);
    // o convidado confirma o valor que está vendo
    if(m.aposta!==s.aposta||m.dist!==s.dist)return estadoSala(s);
    if(c.grana<s.aposta)return erro(ws,'Você não tem esse valor para apostar.');
    s.pronto[i]=true;
    if(s.j.length===2&&s.pronto[0]&&s.pronto[1]){
      if(s.j.some(w=>contas[w.nome].grana<s.aposta)){s.pronto=[false,false];estadoSala(s);return}
      largada(s)}else estadoSala(s)}
  else if(m.t==='pos'&&s.corrida&&!s.cpu){const o=s.j.find(w=>w!==ws);envia(o,{t:'pos',d:+m.d||0,v:+m.v||0,n:!!m.n})}
  else if(m.t==='fim'&&s.corrida)entregar(s,s.corrida.socks.indexOf(ws),m.r||{});
}

/* ---- arquivos ---- */
const TIPOS={'/':['index.html','text/html'],'/fisica.js':['fisica.js','text/javascript'],'/idioma.js':['idioma.js','text/javascript'],'/motores.js':['motores.js','text/javascript'],'/contagem.js':['contagem.js','text/javascript'],'/fundo.js':['fundo.js','text/javascript'],'/jogo.js':['jogo.js','text/javascript'],'/chevette.js':['chevette.js','text/javascript'],'/fusca.js':['fusca.js','text/javascript'],'/uno.js':['uno.js','text/javascript'],'/f147.js':['f147.js','text/javascript'],'/moto_titan.js':['moto_titan.js','text/javascript'],'/moto_africa.js':['moto_africa.js','text/javascript'],'/moto_bmw.js':['moto_bmw.js','text/javascript'],'/rodas_titan.js':['rodas_titan.js','text/javascript'],'/rodas_africa.js':['rodas_africa.js','text/javascript'],'/rodas_bmw.js':['rodas_bmw.js','text/javascript'],'/piloto.js':['piloto.js','text/javascript'],'/golf.js':['golf.js','text/javascript'],'/civic.js':['civic.js','text/javascript'],'/saveiro.js':['saveiro.js','text/javascript'],'/opala.js':['opala.js','text/javascript']};
const AUDIO={'.mp3':'audio/mpeg','.m4a':'audio/mp4','.ogg':'audio/ogg','.wav':'audio/wav'};
const arqMusica=()=>{for(const e in AUDIO){const f=path.join(__dirname,'public','musica'+e);if(fs.existsSync(f))return [f,AUDIO[e],e]}return null};
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0],a=TIPOS[u];
  if(u==='/api/musica'){const m=arqMusica();r.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-cache'});return r.end(JSON.stringify(m?{url:'/musica'+m[2]}:{}))}
  if(/^\/musica\.(mp3|m4a|ogg|wav)$/.test(u)){const m=arqMusica();if(!m||'/musica'+m[2]!==u){r.writeHead(404);return r.end('404')}
    const n=fs.statSync(m[0]).size,g=/bytes=(\d*)-(\d*)/.exec(q.headers.range||'');
    if(g){let x=g[1]===''?n-+g[2]:+g[1],y=g[1]!==''&&g[2]!==''?Math.min(+g[2],n-1):n-1;if(!(x>=0&&x<=y)){r.writeHead(416,{'Content-Range':'bytes */'+n});return r.end()}
      r.writeHead(206,{'Content-Type':m[1],'Accept-Ranges':'bytes','Content-Range':`bytes ${x}-${y}/${n}`,'Content-Length':y-x+1});return fs.createReadStream(m[0],{start:x,end:y}).pipe(r)}
    r.writeHead(200,{'Content-Type':m[1],'Accept-Ranges':'bytes','Content-Length':n,'Cache-Control':'public, max-age=3600'});return fs.createReadStream(m[0]).pipe(r)}
  if(!a){r.writeHead(404);return r.end('404')}
  r.writeHead(200,{'Content-Type':a[1]+'; charset=utf-8','Cache-Control':'no-cache'});
  fs.createReadStream(path.join(__dirname,'public',a[0])).pipe(r)});

/* ---- WebSocket (feito à mão) ---- */
function quadro(op,dados){const n=dados.length,h=n<126?Buffer.from([128|op,n]):n<65536?Buffer.from([128|op,126,n>>8,n&255]):null;return Buffer.concat([h,dados])}
srv.on('upgrade',(q,sock)=>{
  const k=q.headers['sec-websocket-key'],origem=q.headers.origin;
  const ORIG_OK=['appassets.androidplatform.net'];   // o app Android (APK) abre o jogo nesse endereço
  if(!k||(origem&&new URL(origem).host!==q.headers.host&&!ORIG_OK.includes(new URL(origem).host)))return sock.destroy();
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+
    crypto.createHash('sha1').update(k+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');
  sock.setNoDelay(true);
  const ws={nome:null,sala:null,vivo:Date.now(),ip:sock.remoteAddress,enviar:t=>{if(!sock.destroyed)sock.write(quadro(1,Buffer.from(t)))}};
  let buf=Buffer.alloc(0),n=0,janela=Date.now(),fechado=false;
  const fim=()=>{if(fechado)return;fechado=true;clearInterval(vigia);sairSala(ws);if(online.get(ws.nome)===ws)online.delete(ws.nome);sock.destroy()};
  const vigia=setInterval(()=>{if(Date.now()-ws.vivo>30000)fim()},5000);
  sock.on('data',d=>{
    buf=Buffer.concat([buf,d]);
    while(buf.length>=2){
      let len=buf[1]&127,i=2;
      if(len===127||!(buf[1]&128))return fim();
      if(len===126){if(buf.length<4)return;len=buf.readUInt16BE(2);i=4}
      if(len>16384)return fim();
      if(buf.length<i+4+len)return;
      const m=buf.subarray(i,i+4),p=Buffer.from(buf.subarray(i+4,i+4+len));
      for(let j=0;j<p.length;j++)p[j]^=m[j&3];
      const op=buf[0]&15;buf=buf.subarray(i+4+len);
      if(op===8)return fim();
      if(Date.now()-janela>1000){janela=Date.now();n=0}
      if(++n>80)return fim();
      ws.vivo=Date.now();
      if(op===1){try{const x=JSON.parse(p);if(x&&typeof x==='object')mensagem(ws,x)}catch(e){console.error(e.message)}}
    }
  });
  sock.on('error',fim);sock.on('close',fim);
});
let subiu=false;
function sobe(){if(subiu)return;subiu=true;srv.listen(PORTA,()=>{
  console.log('Arrancada BR ligado!\n  Neste computador:  http://localhost:'+PORTA);
  for(const l of Object.values(os.networkInterfaces()).flat())if(l.family==='IPv4'&&!l.internal)console.log('  Na mesma rede:     http://'+l.address+':'+PORTA);
  console.log(PG?'  Contas: banco de dados PostgreSQL':'  Contas: arquivo em disco (defina DATABASE_URL para usar um banco)');
})}
// espera o banco responder (no máximo 12 s) antes de abrir para os jogadores, para ninguém entrar numa lista de contas vazia
Promise.race([carregaBanco().catch(e=>console.error('banco: não conectou -',e.message)),new Promise(r=>setTimeout(r,12000))]).then(sobe);
