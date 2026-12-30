// Monta a leitura a partir do cálculo e do guia. Em produção roda só no servidor.
const criarLeitura=(Ceu,P,CASAS)=>{
const SG=['Áries','Touro','Gêmeos','Câncer','Leão','Virgem','Libra','Escorpião','Sagitário','Capricórnio','Aquário','Peixes'];
const RG=['Ma','Ve','Me','Lu','So','Me','Ve','Ma','Ju','Sa','Sa','Ju'];
const NK='Aśvinī,Bharaṇī,Kṛttikā,Rohiṇī,Mṛgaśira,Ārdrā,Punarvasu,Puṣya,Āśleṣā,Maghā,Pūrva Phalgunī,Uttara Phalgunī,Hasta,Citrā,Svātī,Viśākhā,Anurādhā,Jyeṣṭhā,Mūla,Pūrvāṣāḍhā,Uttarāṣāḍhā,Śravaṇa,Dhaniṣṭhā,Śatabhiṣā,Pūrva Bhādrapadā,Uttara Bhādrapadā,Revatī'.split(',');
const F='America/Sao_Paulo',mes=d=>new Date(d).toLocaleDateString('pt-BR',{month:'long',year:'numeric',timeZone:F}),mc=d=>new Date(d).toLocaleDateString('pt-BR',{month:'short',year:'numeric',timeZone:F}).replace('.','').replace(' de ',' ');
const ano=d=>new Date(d).getUTCFullYear(),pl=(n,a,b)=>n+' '+(n===1?a:b),min=s=>s[0].toLowerCase()+s.slice(1),mai=s=>s[0].toUpperCase()+s.slice(1);
function falta(ms){const m=Math.floor(ms/Ceu.ANO*12),a=Math.floor(m/12),r=m%12;if(!m)return pl(Math.max(1,Math.ceil(ms/Ceu.DIA)),'dia','dias');return[a&&pl(a,'ano','anos'),r&&pl(r,'mês','meses')].filter(Boolean).join(' e ')}
function base(n){const c=n.c,u=Ceu.paraUTC(n.data,n.hora,c.tz),agora=Date.now(),p=Ceu.posicoes(u,c.lat,c.lon),fs=Ceu.fases(u,p.Lu),at=fs.find(f=>agora<f.fim)||fs.at(-1),sb=at.sub.find(x=>agora<x.fim)||at.sub.at(-1);return{c,u,agora,p,fs,at,sb}}
const pct=(x,agora)=>Math.min(100,Math.max(0,(agora-x.ini)/(x.fim-x.ini)*100));
function gratis(n){const{c,u,agora,p,fs,at}=base(n),A=P[at.g],o=Ceu.desvio(u,c.tz)/36e5,p2=Ceu.posicoes(u+6e5,c.lat,c.lon),d10=Math.round(Math.abs(Ceu.fases(u+6e5,p2.Lu)[1].ini-fs[1].ini)/Ceu.DIA);
 return{quem:`${n.data.split('-').reverse().join('/')}, ${n.hora}, ${c.nome}, ${c.uf}`,nasc:u,agora,fases:fs.map(f=>({g:f.g,ini:f.ini,fim:f.fim})),i:fs.indexOf(at),nome:A.nome,ate:mc(at.fim),
 titulo:`Você está na fase ${A.de}`,linha:`${A.titulo}. Faltam ${falta(at.fim-agora)}.`,pct:pct(at,agora),de:mes(at.ini),a:mes(at.fim),
 calculo:`A Lua estava em ${SG[Math.floor(p.Lu/30)]}, no nakṣatra ${NK[Math.floor(p.Lu/(40/3))]}, e é ela que define a ordem e as datas das fases. Usamos o fuso UTC${o<0?'−':'+'}${String(Math.abs(o)).replace('.',',')} para esse dia e lugar, já com o horário de verão, se havia. Neste mapa, 10 minutos de diferença na hora deslocam as datas em cerca de ${pl(d10,'dia','dias')}, e podem mudar o ascendente se ele estiver no limite do signo.`}}
function completa(n){const{u,agora,p,fs,at,sb}=base(n),la=Math.floor(p.Asc/30),casa=k=>Ceu.mod(Math.floor(p[k]/30)-la,12)+1,rege=k=>RG.map((r,i)=>r===k?Ceu.mod(i-la,12)+1:0).filter(Boolean).sort((a,b)=>a-b);
 const on={};for(const k of[at.g,sb.g])rege(k).forEach(h=>on[h]=1);for(const k of[at.g,sb.g])on[casa(k)]=2;
 const A=P[at.g],S=P[sb.g],ig=at.g===sb.g,casas={};for(const k in P)casas[k]=casa(k);
 const bloco=(k,q)=>{const h=casa(k),r=rege(k).filter(x=>x!==h);return[`${P[k].nome} na casa ${h}: ${CASAS[h].tema}`,`${q} age principalmente em ${CASAS[h].texto}.`+(r.length?` Também movimenta ${r.map(x=>CASAS[x].tema+' (casa '+x+')').join(' e ')}.`:'')]};
 return{la,asc:SG[la],on,casas,pede:`O que ${A.nome==='Lua'?'a Lua':A.nome==='Sol'?'o Sol':A.nome} pede de você`,texto:A.fase,
 blocos:ig?[bloco(at.g,'A fase e a subfase são do mesmo planeta, e por isso o tema vem dobrado. Ele')]:[bloco(at.g,'A fase'),bloco(sb.g,'A subfase')],
 sub:{titulo:ig?`Agora, ${A.nome} em dose dupla`:`Agora, com o tempero ${S.de}`,texto:`Dentro de cada fase há nove subfases. A atual vai até ${mes(sb.fim)} e ${S.tom}`,pct:pct(sb,agora),de:mes(sb.ini),a:mes(sb.fim)},
 desafio:[A.desafio,ig?'':'Na subfase: '+min(S.desafio)],ajuda:[A.ajuda,ig?'':'Na subfase: '+min(S.ajuda)],
 viradas:fs.flatMap(f=>f.sub.map(x=>({...x,nova:x.ini===f.ini}))).filter(x=>x.ini>agora).slice(0,6).map(x=>[P[x.g].nome,x.nova?`começa a fase ${P[x.g].de}`:mai(P[x.g].titulo.replace('Hora de ','')),mc(x.ini),'']),
 vida:fs.slice(0,9).map(f=>[P[f.g].nome,`dos ${Math.max(0,Math.floor((f.ini-u)/Ceu.ANO))} aos ${Math.floor((f.fim-u)/Ceu.ANO)} anos`,`${ano(Math.max(u,f.ini))} a ${ano(f.fim)}`,f===at?'ag':f.fim<agora?'ja':''])}}
const EXEMPLO={data:'1990-08-15',hora:'14:30',c:{nome:'São Paulo',uf:'SP',lat:-23.55,lon:-46.633,tz:'America/Sao_Paulo'}};
return{gratis,completa,EXEMPLO}};
if(typeof module!=='undefined')module.exports=criarLeitura;
