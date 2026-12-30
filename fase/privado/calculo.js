// Cálculo sideral (Lahiri), casas de signo inteiro e Vimśottarī daśā. Requer astronomy-engine.
const Ceu=(()=>{
const A=globalThis.Astronomy, DIA=864e5, ANO=365.25*DIA, mod=(x,n)=>((x%n)+n)%n, R=Math.PI/180;
const ORDEM=['Ke','Ve','So','Lu','Ma','Ra','Ju','Sa','Me'], ANOS={Ke:7,Ve:20,So:6,Lu:10,Ma:7,Ra:18,Ju:16,Sa:19,Me:17};
const CORPO={So:'Sun',Lu:'Moon',Ma:'Mars',Me:'Mercury',Ju:'Jupiter',Ve:'Venus',Sa:'Saturn'};
// Converte hora local em UTC com o histórico de horário de verão do navegador
function desvio(utc,tz){const p={};for(const x of new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'}).formatToParts(utc))p[x.type]=+x.value;
 return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-utc}
function paraUTC(data,hora,tz){const [a,m,d]=data.split('-').map(Number),[h,n]=hora.split(':').map(Number),l=Date.UTC(a,m-1,d,h,n);let u=l-desvio(l,tz);u=l-desvio(u,tz);return u}
function posicoes(utc,lat,lon){
 const t=A.MakeTime(new Date(utc)),T=t.tt/36525,til=A.e_tilt(t);
 const aya=23.857092+(5028.796195*T+1.1054348*T*T)/3600, nut=til.dpsi/3600, p={};
 for(const k in CORPO){const v=A.RotateVector(A.Rotation_EQJ_ECT(t),A.GeoVector(CORPO[k],t,true));p[k]=mod(Math.atan2(v.y,v.x)/R-nut-aya,360)}
 p.Ra=mod(125.0445479-1934.1362891*T+0.0020754*T*T-aya,360);p.Ke=mod(p.Ra+180,360);
 const e=til.tobl*R,s=mod(A.SiderealTime(t)*15+lon,360)*R;
 p.Asc=mod(Math.atan2(Math.cos(s),-(Math.sin(s)*Math.cos(e)+Math.tan(lat*R)*Math.sin(e)))/R-nut-aya,360);
 return p}
function fases(utc,lua){const n=lua/(40/3),i=Math.floor(n),k=i%9,r=[];let ini=utc-(n-i)*ANOS[ORDEM[k]]*ANO;
 for(let j=0;j<10;j++){const g=ORDEM[(k+j)%9],dur=ANOS[g]*ANO,sub=[];let s=ini;
  for(let q=0;q<9;q++){const h=ORDEM[(k+j+q)%9],f=s+dur*ANOS[h]/120;sub.push({g:h,ini:s,fim:f});s=f}
  r.push({g,ini,fim:ini+dur,sub});ini+=dur}
 return r}
return {posicoes,fases,paraUTC,desvio,ORDEM,ANOS,ANO,DIA,mod}})();
if(typeof module!=='undefined')module.exports=Ceu;
