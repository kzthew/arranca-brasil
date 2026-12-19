/* Cliente mínimo de PostgreSQL (sem dependências): TLS opcional, senha em texto, MD5 ou SCRAM-SHA-256.
   Só o necessário para guardar as contas do jogo. Uso: const db=require('./pg.js')(process.env.DATABASE_URL) */
'use strict';
const net=require('net'),tls=require('tls'),crypto=require('crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest(),hm=(k,d)=>crypto.createHmac('sha256',k).update(d).digest();
const md5=s=>crypto.createHash('md5').update(s).digest('hex');
/* SCRAM-SHA-256 (RFC 5802 / 7677). Separado em funções para poder testar com o vetor oficial. */
function scramProva(senha,nonceCliente,serverFirst,usuario=''){
  const bare='n='+usuario+',r='+nonceCliente,mp=Object.fromEntries(serverFirst.split(',').map(x=>[x[0],x.slice(2)]));
  if(!mp.r||!mp.r.startsWith(nonceCliente))throw new Error('nonce do servidor inválido');
  const salgado=crypto.pbkdf2Sync(Buffer.from(senha,'utf8'),Buffer.from(mp.s,'base64'),parseInt(mp.i,10),32,'sha256');
  const ck=hm(salgado,'Client Key'),semProva='c=biws,r='+mp.r,auth=bare+','+serverFirst+','+semProva,sig=hm(sha(ck),auth);
  const prova=Buffer.from(ck.map((b,i)=>b^sig[i])).toString('base64');
  const servidor=hm(hm(salgado,'Server Key'),auth).toString('base64');
  return {final:semProva+',p='+prova,esperado:servidor};
}
function criar(url){
  const u=new URL(url),cfg={host:u.hostname,port:+u.port||5432,user:decodeURIComponent(u.username),senha:decodeURIComponent(u.password),db:decodeURIComponent(u.pathname.slice(1))};
  let sock=null,pronto=null,fila=Promise.resolve();
  const msg=(tipo,corpo)=>{const b=Buffer.alloc(5+corpo.length);if(tipo)b[0]=tipo.charCodeAt(0);b.writeInt32BE(4+corpo.length,1);corpo.copy(b,5);return tipo?b:b.subarray(1)};
  const cstr=s=>Buffer.concat([Buffer.from(s,'utf8'),Buffer.from([0])]);
  function conectar(){
    return new Promise((ok,falha)=>{
      const tempo=setTimeout(()=>{falha(new Error('tempo esgotado ao conectar'));try{sock&&sock.destroy()}catch(e){}},12000);
      const raw=net.connect(cfg.port,cfg.host);raw.setNoDelay(true);
      raw.once('error',e=>{clearTimeout(tempo);falha(e)});
      raw.once('connect',()=>{const ssl=Buffer.alloc(8);ssl.writeInt32BE(8,0);ssl.writeInt32BE(80877103,4);raw.write(ssl);
        raw.once('data',d=>{
          let s=raw;
          if(d[0]===0x53){s=tls.connect({socket:raw,servername:net.isIP(cfg.host)?undefined:cfg.host,rejectUnauthorized:false});s.once('error',e=>{clearTimeout(tempo);falha(e)})}
          iniciar(s,()=>{clearTimeout(tempo);ok(s)},e=>{clearTimeout(tempo);falha(e)});
        })})
    });
  }
  function iniciar(s,ok,falha){
    sock=s;let buf=Buffer.alloc(0),scram=null,atual=null;
    const params=Buffer.concat([cstr('user'),cstr(cfg.user),cstr('database'),cstr(cfg.db),cstr('client_encoding'),cstr('UTF8'),Buffer.from([0])]);
    const ini=Buffer.alloc(4+params.length+4);ini.writeInt32BE(ini.length,0);ini.writeInt32BE(196608,4);params.copy(ini,8);
    const enviarSenha=c=>s.write(msg('p',c));
    function trata(t,p){
      if(t==='R'){const c=p.readInt32BE(0);
        if(c===0)return;
        if(c===3)return enviarSenha(cstr(cfg.senha));
        if(c===5)return enviarSenha(cstr('md5'+md5(md5(cfg.senha+cfg.user)+p.subarray(4,8).toString('latin1'))));
        if(c===10){const nonce=crypto.randomBytes(18).toString('base64');scram={nonce};const ini1='n,,n=,r='+nonce;
          const b=Buffer.from(ini1);const corpo=Buffer.concat([cstr('SCRAM-SHA-256'),Buffer.from([0,0,0,0]),b]);corpo.writeInt32BE(b.length,'SCRAM-SHA-256'.length+1);return enviarSenha(corpo)}
        if(c===11){const r=scramProva(cfg.senha,scram.nonce,p.subarray(4).toString());scram.esperado=r.esperado;return enviarSenha(Buffer.from(r.final))}
        if(c===12){const v=p.subarray(4).toString();if(v!=='v='+scram.esperado)falha(new Error('assinatura do servidor não confere'));return}
        return falha(new Error('autenticação não suportada: '+c))}
      if(t==='E'){falha(new Error(erroTexto(p)));return}
      if(t==='Z')return ok();
    }
    s.on('data',d=>{buf=Buffer.concat([buf,d]);
      while(buf.length>=5){const n=buf.readInt32BE(1);if(buf.length<1+n)break;const t=String.fromCharCode(buf[0]),p=buf.subarray(5,1+n);buf=buf.subarray(1+n);
        if(atual)atual(t,p);else trata(t,p)}});
    s.on('error',e=>{falha(e);sock=null;pronto=null});s.on('close',()=>{sock=null;pronto=null});
    s.write(ini);
    iniciar.pegar=f=>{atual=f};iniciar.largar=()=>{atual=null};
  }
  const erroTexto=p=>{let i=0,m='erro do banco';while(i<p.length&&p[i]!==0){const k=String.fromCharCode(p[i]);let j=p.indexOf(0,i+1);const v=p.subarray(i+1,j).toString();if(k==='M')m=v;i=j+1}return m};
  async function consulta(sql){
    if(!sock||sock.destroyed){pronto=pronto||conectar();try{await pronto}catch(e){pronto=null;throw e}}
    return new Promise((ok,falha)=>{
      const linhas=[],tempo=setTimeout(()=>{iniciar.largar();falha(new Error('consulta demorou demais'));try{sock.destroy()}catch(e){}},15000);let err=null;
      iniciar.pegar((t,p)=>{
        if(t==='D'){let o=2;const row=[];for(let c=0;c<p.readInt16BE(0);c++){const n=p.readInt32BE(o);o+=4;if(n<0)row.push(null);else{row.push(p.subarray(o,o+n).toString('utf8'));o+=n}}linhas.push(row)}
        else if(t==='E')err=erroTexto(p);
        else if(t==='Z'){clearTimeout(tempo);iniciar.largar();err?falha(new Error(err)):ok(linhas)}});
      sock.write(msg('Q',cstr(sql)));
    });
  }
  const q=sql=>{const r=fila.then(()=>consulta(sql));fila=r.catch(()=>{});return r};
  const lit=s=>"'"+String(s).replace(/\u0000/g,'').replace(/'/g,"''")+"'";
  return {
    iniciar:()=>q('CREATE TABLE IF NOT EXISTS contas(nome text PRIMARY KEY, dados text NOT NULL, atualizado timestamptz DEFAULT now())'),
    todas:async()=>(await q('SELECT nome,dados FROM contas')).map(r=>[r[0],r[1]]),
    salva:(nome,dados)=>q('INSERT INTO contas(nome,dados) VALUES ('+lit(nome)+','+lit(dados)+') ON CONFLICT (nome) DO UPDATE SET dados=EXCLUDED.dados, atualizado=now()'),
    fecha:()=>{try{sock&&sock.destroy()}catch(e){}},
  };
}
module.exports=criar;module.exports.scramProva=scramProva;
