// Em que fase você está? — servidor (sem banco de dados: os dados de nascimento vão cifrados no link da leitura)
const http=require('http'),fs=require('fs'),path=require('path'),cr=require('crypto');
globalThis.Astronomy=require('astronomy-engine');
const Ceu=require('./privado/calculo.js');
const {PLANETAS,CASAS}=new Function(fs.readFileSync(path.join(__dirname,'privado/textos.js'),'utf8')+';return{PLANETAS,CASAS}')();
const L=require('./privado/leitura.js')(Ceu,PLANETAS,CASAS);
const {SEGREDO,PORT=3000,IP_API='https://api.checkout.infinitepay.io',SITE='https://fase.institutoias.com'}=process.env,PRECO=Number(process.env.PRECO||19),TAG=(process.env.INFINITE_TAG||'').trim().replace(/^\$/,'');
// Sem INFINITE_TAG a página mostra a oferta, mas não cobra. Com ela, o SEGREDO é obrigatório
const VENDA=!!TAG;
if(VENDA&&(!SEGREDO||SEGREDO.length<32||!(PRECO>=1))){console.error('Configure SEGREDO (32 caracteres ou mais) e PRECO.');process.exit(1)}
const K=cr.createHash('sha256').update(SEGREDO||'').digest(),hash=s=>cr.createHash('sha256').update(s).digest('hex');
class Erro extends Error{constructor(c,m){super(m);this.c=c}}

// O IV depende do número da tentativa e dos dados: repetir o mesmo envio gera a mesma chave
function selar(d,num){const t=JSON.stringify(d),iv=cr.createHmac('sha256',K).update(num+t).digest().subarray(0,12),c=cr.createCipheriv('aes-256-gcm',K,iv);return Buffer.concat([iv,c.update(t,'utf8'),c.final(),c.getAuthTag()]).toString('base64url')}
function abrir(s){try{const b=Buffer.from(String(s),'base64url'),d=cr.createDecipheriv('aes-256-gcm',K,b.subarray(0,12));d.setAuthTag(b.subarray(-16));return JSON.parse(Buffer.concat([d.update(b.subarray(12,-16)),d.final()]).toString('utf8'))}catch{throw new Erro(400,'Link de leitura inválido.')}}
function validar(n){const c=n?.c,ok=/^\d{4}-\d\d-\d\d$/.test(n?.data)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(n?.hora)&&c&&typeof c.nome==='string'&&c.nome.length<80&&typeof c.uf==='string'&&c.uf.length<40&&Math.abs(c.lat)<=66&&Math.abs(c.lon)<=180&&typeof c.lat==='number'&&typeof c.lon==='number'&&typeof c.tz==='string'&&c.tz.length<50;
 const t=Date.parse(n?.data+'T00:00:00Z');if(!ok||!(t>=Date.UTC(1900,0,1))||t>Date.now()+864e5||new Date(t).toISOString().slice(0,10)!==n.data)throw new Erro(400,'Confira a data, a hora e a cidade.');
 try{new Intl.DateTimeFormat('en',{timeZone:c.tz})}catch{throw new Erro(400,'Cidade inválida.')}
 return{data:n.data,hora:n.hora,c:{nome:c.nome,uf:c.uf,lat:c.lat,lon:c.lon,tz:c.tz}}}
async function ip(rota,corpo){let r,j;try{r=await fetch(IP_API+rota,{method:'POST',signal:AbortSignal.timeout(15000),headers:{'content-type':'application/json'},body:JSON.stringify(corpo)});j=await r.json()}catch(e){console.error('InfinitePay',rota,e.name)}
 if(!r?.ok||!j){console.error('InfinitePay',rota,r?.status,JSON.stringify(j||'').slice(0,200));throw new Erro(502,'O pagamento não respondeu. Tente de novo em instantes.')}return j}
const pedidoDe=chave=>hash(String(chave)).slice(0,40),avisos=new Map(),ref=x=>typeof x==='string'&&/^[\w-]{1,120}$/.test(x);
// Qualquer pessoa pode criar um link com a nossa tag: só vale se o pedido confere e o valor é o nosso
async function pago(pedido,t,s){const j=await ip('/payment_check',{handle:TAG,order_nsu:pedido,transaction_nsu:t,slug:s});return j.success===true&&j.paid===true&&j.amount===Math.round(PRECO*100)&&(j.paid_amount==null||j.paid_amount>=j.amount)}

const rotas={
 fase:b=>L.gratis(validar(b)),
 exemplo:()=>({gratis:L.gratis(L.EXEMPLO),completa:L.completa(L.EXEMPLO)}),
 async pagar(b){const n=validar(b.nasc),num=String(b.num||'');if(!/^[\w-]{20,60}$/.test(num))throw new Erro(400,'Recarregue a página e tente de novo.');
  const chave=selar({n},num),j=await ip('/links',{handle:TAG,order_nsu:pedidoDe(chave),items:[{description:'Leitura completa: Em que fase voce esta? (I.A.S.)',quantity:1,price:Math.round(PRECO*100)}],redirect_url:SITE+'/?l='+chave,webhook_url:SITE+'/api/aviso'});
  const url=[j.url,j.link,j.checkout_url,j.payment_url].find(u=>typeof u==='string'&&/^https:\/\/([\w-]+\.)*infinitepay\.io\//.test(u));if(!url){console.error('InfinitePay sem link',Object.keys(j).join());throw new Erro(502,'O pagamento não abriu. Tente de novo em instantes.')}
  return{url,chave}},
 // O aviso não tem assinatura: é só uma pista, guardada depois da consulta ao InfinitePay
 aviso(b){const p=b.order_nsu,t=b.transaction_nsu,s=b.invoice_slug||b.slug;if(ref(p)&&ref(t)&&ref(s))(async()=>{for(const espera of[0,3e3,15e3]){await new Promise(r=>setTimeout(r,espera));try{if(await pago(p,t,s)){if(avisos.size>5000)avisos.delete(avisos.keys().next().value);avisos.set(p,1);return}}catch{}}})();return{ok:true}},
 // Depois de confirmada, a leitura ganha uma chave própria, que abre sempre
 async leitura(b){const d=abrir(b.chave),p=pedidoDe(b.chave);if(!d.ok&&!avisos.has(p)&&!(ref(b.t)&&ref(b.s)&&await pago(p,b.t,b.s)))return{status:'pending'};
  return{status:'approved',chave:d.ok?b.chave:selar({n:d.n,ok:1},String(b.chave)),gratis:L.gratis(d.n),completa:L.completa(d.n)}}
};
const LIM={pagar:20,aviso:3000,fase:60,exemplo:60,leitura:400},uso=new Map();setInterval(()=>uso.clear(),6e5).unref();
const TIPO={'.html':'text/html; charset=utf-8','.json':'application/json; charset=utf-8','.jpg':'image/jpeg'},ARQ={'/':'index.html','/index.html':'index.html','/cidades.json':'cidades.json','/og-ias.jpg':'og-ias.jpg'};
const srv=http.createServer(async(q,r)=>{const fim=(c,t,b)=>{r.writeHead(c,{'content-type':t,'referrer-policy':'no-referrer','x-content-type-options':'nosniff','x-frame-options':'DENY','cache-control':'no-store'});r.end(b)},json=(c,o)=>fim(c,TIPO['.json'],JSON.stringify(o));
 try{const u=q.url.split('?')[0];
  if(q.method==='GET'){if(u==='/saude')return fim(200,'text/plain','ok');if(u==='/config.js')return fim(200,'text/javascript','window.IAS='+JSON.stringify({demo:false,venda:VENDA,preco:PRECO}));
   const a=ARQ[u];return a?fim(200,TIPO[path.extname(a)],fs.readFileSync(path.join(__dirname,'publico',a))):fim(404,'text/plain','Não encontrado')}
  const nome=u.replace('/api/','');if(q.method!=='POST'||!u.startsWith('/api/')||!Object.hasOwn(rotas,nome))return json(404,{erro:'Não encontrado'});
  const ip=String(q.headers['x-forwarded-for']||q.socket.remoteAddress).split(',').at(-1).trim(),k=nome+ip,c=(uso.get(k)||0)+1;uso.set(k,c);if(c>LIM[nome])throw new Erro(429,'Muitas tentativas. Espere alguns minutos.');
  if(!VENDA&&nome!=='fase'&&nome!=='exemplo')throw new Erro(503,'O pagamento ainda não está ativo.');
  let t='';for await(const x of q){t+=x;if(t.length>2e4)throw new Erro(413,'Pedido grande demais.')}
  let b;try{b=JSON.parse(t||'{}')}catch{throw new Erro(400,'Pedido inválido.')}
  json(200,await rotas[nome](b&&typeof b==='object'?b:{}))
 }catch(e){if(!(e instanceof Erro))console.error(e.name,e.message);json(e.c||500,{erro:e.c?e.message:'Algo falhou aqui. Tente de novo.'})}});
srv.listen(PORT,()=>console.log('No ar na porta '+PORT+(VENDA?', com venda':', sem cobrança (falta INFINITE_TAG)')));
