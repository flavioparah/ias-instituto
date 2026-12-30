// Em que fase você está? — servidor (sem banco de dados: os dados de nascimento vão cifrados no link da leitura)
const http=require('http'),fs=require('fs'),path=require('path'),cr=require('crypto');
globalThis.Astronomy=require('astronomy-engine');
const Ceu=require('./privado/calculo.js');
const {PLANETAS,CASAS}=new Function(fs.readFileSync(path.join(__dirname,'privado/textos.js'),'utf8')+';return{PLANETAS,CASAS}')();
const L=require('./privado/leitura.js')(Ceu,PLANETAS,CASAS);
const {MP_ACCESS_TOKEN:TOKEN,MP_PUBLIC_KEY:PUB,SEGREDO,PORT=3000,MP_API='https://api.mercadopago.com'}=process.env,PRECO=Number(process.env.PRECO||19);
// Sem nenhuma chave, só a parte sem custo funciona. Com chaves pela metade, não sobe.
const VENDA=!!(TOKEN||PUB);
if(VENDA&&(!TOKEN||!PUB||!SEGREDO||SEGREDO.length<32||!(PRECO>0))){console.error('Configure MP_ACCESS_TOKEN, MP_PUBLIC_KEY, SEGREDO (32 caracteres ou mais) e PRECO.');process.exit(1)}
const K=cr.createHash('sha256').update(SEGREDO||'').digest(),hash=s=>cr.createHash('sha256').update(s).digest('hex');
class Erro extends Error{constructor(c,m){super(m);this.c=c}}

// O IV depende do número da tentativa e dos dados: repetir o mesmo envio gera a mesma chave
function selar(d,num){const t=JSON.stringify(d),iv=cr.createHmac('sha256',K).update(num+t).digest().subarray(0,12),c=cr.createCipheriv('aes-256-gcm',K,iv);return Buffer.concat([iv,c.update(t,'utf8'),c.final(),c.getAuthTag()]).toString('base64url')}
function abrir(s){try{const b=Buffer.from(String(s),'base64url'),d=cr.createDecipheriv('aes-256-gcm',K,b.subarray(0,12));d.setAuthTag(b.subarray(-16));return JSON.parse(Buffer.concat([d.update(b.subarray(12,-16)),d.final()]).toString('utf8'))}catch{throw new Erro(400,'Link de leitura inválido.')}}
function validar(n){const c=n?.c,ok=/^\d{4}-\d\d-\d\d$/.test(n?.data)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(n?.hora)&&c&&typeof c.nome==='string'&&c.nome.length<80&&typeof c.uf==='string'&&c.uf.length<40&&Math.abs(c.lat)<=66&&Math.abs(c.lon)<=180&&typeof c.lat==='number'&&typeof c.lon==='number'&&typeof c.tz==='string'&&c.tz.length<50;
 const t=Date.parse(n?.data+'T00:00:00Z');if(!ok||!(t>=Date.UTC(1900,0,1))||t>Date.now()+864e5||new Date(t).toISOString().slice(0,10)!==n.data)throw new Erro(400,'Confira a data, a hora e a cidade.');
 try{new Intl.DateTimeFormat('en',{timeZone:c.tz})}catch{throw new Erro(400,'Cidade inválida.')}
 return{data:n.data,hora:n.hora,c:{nome:c.nome,uf:c.uf,lat:c.lat,lon:c.lon,tz:c.tz}}}
async function mp(rota,op={}){const r=await fetch(MP_API+rota,{...op,signal:AbortSignal.timeout(20000),headers:{authorization:'Bearer '+TOKEN,'content-type':'application/json',...op.headers}}),j=await r.json().catch(()=>({}));
 if(!r.ok){console.error('Mercado Pago',r.status,j.message||'',(j.cause||[]).map(c=>c.code).join(','));throw new Erro(502,'O Mercado Pago não aceitou o pagamento. Confira os dados e tente de novo.')}return j}

const rotas={
 fase:b=>L.gratis(validar(b)),
 exemplo:()=>({gratis:L.gratis(L.EXEMPLO),completa:L.completa(L.EXEMPLO)}),
 async pagar(b){const n=validar(b.nasc),f=b.pagamento||{},num=String(b.num||'');if(!/^[\w-]{20,60}$/.test(num))throw new Erro(400,'Recarregue a página e tente de novo.');
  if(typeof f.payment_method_id!=='string'||typeof f.payer?.email!=='string')throw new Erro(400,'Confira os dados do pagamento.');
  // Valor e parcelas saem daqui, nunca do navegador
  const chave=selar({n,v:PRECO},num),pix=f.payment_method_id==='pix';if(!pix&&typeof f.token!=='string')throw new Erro(400,'Use Pix ou cartão.');
  const corpo={transaction_amount:PRECO,description:'Leitura: Em que fase você está? (I.A.S.)',external_reference:hash(chave),payment_method_id:f.payment_method_id,payer:{email:f.payer.email,...(f.payer.identification?.number&&{identification:{type:String(f.payer.identification.type),number:String(f.payer.identification.number)}})}};
  if(!pix)Object.assign(corpo,{token:f.token,installments:1,...(f.issuer_id&&{issuer_id:f.issuer_id})});
  const p=await mp('/v1/payments',{method:'POST',body:JSON.stringify(corpo),headers:{'x-idempotency-key':hash(num+JSON.stringify(corpo))}});
  return{id:String(p.id),status:p.status,chave}},
 async leitura(b){const id=String(b.id||'');if(!/^\d{1,20}$/.test(id))throw new Erro(400,'Link de leitura inválido.');const d=abrir(b.chave),p=await mp('/v1/payments/'+id);
  if(p.external_reference!==hash(b.chave)||p.transaction_amount!==d.v||(p.currency_id&&p.currency_id!=='BRL'))throw new Erro(403,'Este pagamento não corresponde à leitura.');
  return p.status==='approved'?{status:p.status,gratis:L.gratis(d.n),completa:L.completa(d.n)}:{status:p.status}}
};
const LIM={pagar:12,fase:60,exemplo:60,leitura:400},uso=new Map();setInterval(()=>uso.clear(),6e5).unref();
const TIPO={'.html':'text/html; charset=utf-8','.json':'application/json; charset=utf-8','.jpg':'image/jpeg'},ARQ={'/':'index.html','/index.html':'index.html','/cidades.json':'cidades.json','/og-ias.jpg':'og-ias.jpg'};
const srv=http.createServer(async(q,r)=>{const fim=(c,t,b)=>{r.writeHead(c,{'content-type':t,'referrer-policy':'no-referrer','x-content-type-options':'nosniff','x-frame-options':'DENY','cache-control':'no-store'});r.end(b)},json=(c,o)=>fim(c,TIPO['.json'],JSON.stringify(o));
 try{const u=q.url.split('?')[0];
  if(q.method==='GET'){if(u==='/saude')return fim(200,'text/plain','ok');if(u==='/config.js')return fim(200,'text/javascript','window.IAS='+JSON.stringify({demo:false,chave:PUB||null,preco:PRECO}));
   const a=ARQ[u];return a?fim(200,TIPO[path.extname(a)],fs.readFileSync(path.join(__dirname,'publico',a))):fim(404,'text/plain','Não encontrado')}
  const nome=u.replace('/api/','');if(q.method!=='POST'||!u.startsWith('/api/')||!Object.hasOwn(rotas,nome))return json(404,{erro:'Não encontrado'});
  const ip=String(q.headers['x-forwarded-for']||q.socket.remoteAddress).split(',').at(-1).trim(),k=nome+ip,c=(uso.get(k)||0)+1;uso.set(k,c);if(c>LIM[nome])throw new Erro(429,'Muitas tentativas. Espere alguns minutos.');
  if(!VENDA&&nome!=='fase')throw new Erro(503,'A leitura completa ainda não está à venda.');
  let t='';for await(const x of q){t+=x;if(t.length>2e4)throw new Erro(413,'Pedido grande demais.')}
  let b;try{b=JSON.parse(t||'{}')}catch{throw new Erro(400,'Pedido inválido.')}
  json(200,await rotas[nome](b&&typeof b==='object'?b:{}))
 }catch(e){if(!(e instanceof Erro))console.error(e.name,e.message);json(e.c||500,{erro:e.c?e.message:'Algo falhou aqui. Tente de novo.'})}});
srv.listen(PORT,()=>console.log('No ar na porta '+PORT+(VENDA?', com venda':', só a fase, sem venda')));
