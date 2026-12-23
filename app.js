{
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const {REGIONER,ARTER,LOKALE,KRONZ,DAAZ}=window.JT;
const ALLE_K=Object.values(REGIONER).flat().sort((a,b)=>a.localeCompare(b,'da'));
const regionOf=k=>Object.keys(REGIONER).find(r=>REGIONER[r].includes(k))||'';
const OER=['Als','Kegnæs','Sejerø','Fejø','Femø','Lyø','Strynø','Mandø','Endelave','Rømø','Tåsinge','Møn'];

// ---------- Sol ----------
const rad=Math.PI/180,dayMs=864e5,J1970=2440588,J2000=2451545;
const toDays=d=>d.valueOf()/dayMs-0.5+J1970-J2000;
const fromJ=j=>new Date((j+0.5-J1970)*dayMs);
const e=rad*23.4397;
const decl=(l,b)=>Math.asin(Math.sin(b)*Math.cos(e)+Math.cos(b)*Math.sin(e)*Math.sin(l));
const solarMeanAnomaly=d=>rad*(357.5291+0.98560028*d);
function eclipticLongitude(M){const C=rad*(1.9148*Math.sin(M)+0.02*Math.sin(2*M)+0.0003*Math.sin(3*M));return M+C+rad*102.9372+Math.PI}
function sunTimes(date,lat,lng){
  const lw=rad*-lng,phi=rad*lat,d=toDays(date);
  const n=Math.round(d-0.0009-lw/(2*Math.PI));
  const ds=0.0009+lw/(2*Math.PI)+n;
  const M=solarMeanAnomaly(ds),L=eclipticLongitude(M),dec=decl(L,0);
  const Jnoon=J2000+ds+0.0053*Math.sin(M)-0.0069*Math.sin(2*L);
  const at=h=>{const c=(Math.sin(h*rad)-Math.sin(phi)*Math.sin(dec))/(Math.cos(phi)*Math.cos(dec));if(c<-1||c>1)return null;const w=Math.acos(c);const a=0.0009+(w+lw)/(2*Math.PI)+n;const Jset=J2000+a+0.0053*Math.sin(M)-0.0069*Math.sin(2*L);return[fromJ(Jnoon-(Jset-Jnoon)),fromJ(Jset)]};
  const s=at(-0.833),c=at(-6);
  return{rise:s&&s[0],set:s&&s[1],dawn:c&&c[0],dusk:c&&c[1],noon:fromJ(Jnoon)};
}
const hm=d=>d?d.toLocaleTimeString('da-DK',{hour:'2-digit',minute:'2-digit'}):'–';
const addMin=(d,m)=>new Date(d.getTime()+m*6e4);

// ---------- Jagttider ----------
const md=d=>(d.getMonth()+1)*100+d.getDate();
const pmd=s=>{const[a,b]=s.split('.').map(Number);return b*100+a};
function inP(d,p){const x=md(d),s=pmd(p[0]),e=pmd(p[1]);return s<=e?x>=s&&x<=e:x>=s||x<=e}
function endDate(d,p){const e=pmd(p[1]),s=pmd(p[0]);let y=d.getFullYear();if(s>e&&md(d)>=s)y++;let m=Math.floor(e/100)-1,dd=e%100;if(m===1&&dd===29){dd=new Date(y,2,0).getDate()}return new Date(y,m,dd)}
function startDate(d,p){const s=pmd(p[0]);let y=d.getFullYear();let st=new Date(y,Math.floor(s/100)-1,s%100);if(st<new Date(d.getFullYear(),d.getMonth(),d.getDate()))st=new Date(y+1,Math.floor(s/100)-1,s%100);return st}
const fmtP=p=>p.map(x=>x[0]+'–'+x[1].replace('29.02','28/29.02')).join(' og ');
const dfmt=d=>d.toLocaleDateString('da-DK',{day:'numeric',month:'short'});
function norm(v){ // -> {p:[..]|null, t?, f?}
  if(v===null)return{p:null};
  if(Array.isArray(v))return{p:v};
  return{p:v.p===undefined?(v.f?undefined:null):v.p,t:v.t||v.tekst,f:v.f};
}
function zoneState(zn,c){
  if(zn.force&&zn.force(c))return'ex';
  if(zn.skip&&zn.skip(c))return'';
  if(zn.ex.includes(c.kommune))return'ex';
  if(zn.pa.includes(c.kommune))return'pa';
  return'';
}
function rulesFor(c){
  const r={};for(const a of ARTER)r[a.id]={p:a.p,src:null};
  for(const L of LOKALE){if(c.kommune&&L.m(c)){for(const[k,v]of Object.entries(L.a)){r[k]=Object.assign(norm(v),{src:L.o})}}}
  const maybe=[];
  for(const zn of [...KRONZ,...DAAZ]){
    const st=zoneState(zn,c);
    if(st==='ex'){for(const[k,v]of Object.entries(zn.a)){r[k]=Object.assign(norm(v),{src:zn.o})}}
    else if(st==='pa')maybe.push(zn);
  }
  return{r,maybe};
}
function statusOf(rule,d){
  if(rule.f)return{open:rule.f(d)};
  if(!rule.p)return{open:false,none:true};
  const hit=rule.p.find(p=>inP(d,p));
  if(hit)return{open:true,end:endDate(d,hit)};
  const nexts=rule.p.map(p=>startDate(d,p)).sort((a,b)=>a-b);
  return{open:false,next:nexts[0]};
}

// ---------- Område / position ----------
let ctx=store.get('ctx',null);
let pos=store.get('pos',null); // {lat,lon,t}
const manual=()=>store.get('manual',null);
function oeFor(lat,lon,k,addr){
  const B=(a,b,c,d)=>lat>=a&&lat<=b&&lon>=c&&lon<=d;
  const isl=(addr&&(addr.island||addr.archipelago||''))+'';
  for(const o of OER)if(isl.includes(o))return o;
  if(B(55.85,55.93,11.05,11.22))return'Sejerø';
  if(B(54.92,54.97,11.33,11.48))return'Fejø';
  if(B(54.95,55.0,11.49,11.58))return'Femø';
  if(B(55.03,55.065,10.12,10.19))return'Lyø';
  if(B(54.88,54.92,10.57,10.67))return'Strynø';
  if(B(55.25,55.31,8.5,8.62))return'Mandø';
  if(B(55.72,55.79,10.2,10.33))return'Endelave';
  if(B(55.04,55.2,8.44,8.63))return'Rømø';
  if(k==='Sønderborg'){if(lat<54.88&&lon>9.92)return'Kegnæs';if(lon>=9.79||(lat>=55.0&&lon>=9.62))return'Als'}
  if(k==='Svendborg'&&B(54.95,55.045,10.55,10.665))return'Tåsinge';
  if(k==='Vordingborg'&&((lat<54.99&&lon>=11.97)||lon>=12.18))return'Møn';
  return'';
}
function kommuneFromName(s){
  if(!s)return'';
  s=s.replace(/\s*(Regionskommune|Kommune)$/,'').trim();
  let best='';for(const k of ALLE_K)if(s.startsWith(k)&&k.length>best.length)best=k;
  return best;
}
const dist=(a,b,c,d)=>{const R=6371e3,p1=a*rad,p2=c*rad,dp=(c-a)*rad,dl=(d-b)*rad;const x=Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
const bearing=(a,b,c,d)=>{const y=Math.sin((d-b)*rad)*Math.cos(c*rad),x=Math.cos(a*rad)*Math.sin(c*rad)-Math.sin(a*rad)*Math.cos(c*rad)*Math.cos((d-b)*rad);return(Math.atan2(y,x)/rad+360)%360};
const compass=b=>['N','NØ','Ø','SØ','S','SV','V','NV'][Math.round(b/45)%8];
const fmtD=m=>m<1000?Math.round(m)+'\u00a0m':(m/1000).toFixed(m<10000?1:0).replace('.',',')+'\u00a0km';
function nearestKommune(lat,lon){let best='',bd=1e12;for(const[k,[a,b]]of Object.entries(window.KOMCENT)){const d=dist(lat,lon,a,b);if(d<bd){bd=d;best=k}}return best}

async function reverse(lat,lon){
  try{
    const ctl=new AbortController();setTimeout(()=>ctl.abort(),8000);
    const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=14&addressdetails=1&accept-language=da`,{signal:ctl.signal});
    const j=await r.json();const a=j.address||{};
    const k=kommuneFromName(a.municipality||a.county||a.city||'');
    return{k,addr:a,sted:a.village||a.town||a.city||a.hamlet||a.suburb||''};
  }catch(e){return null}
}
async function locate(){
  setWhere('Finder din position …');
  if(!navigator.geolocation){setWhere('Telefonen giver ikke adgang til GPS. Vælg område.');return}
  const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const ok=async p=>{
    pos={lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy,t:Date.now()};store.set('pos',pos);
    if(manual()){render();updMe();return}
    // vis straks et skøn ud fra nærmeste kommunecentrum, og forfin derefter med adresseopslag
    const same=ctx&&ctx.sure&&dist(ctx.lat,ctx.lon,pos.lat,pos.lon)<500;
    if(!same){const k0=nearestKommune(pos.lat,pos.lon);ctx={kommune:k0,region:regionOf(k0),oe:oeFor(pos.lat,pos.lon,k0,null),sted:'',sure:false,lat:pos.lat,lon:pos.lon};}
    else Object.assign(ctx,{lat:pos.lat,lon:pos.lon});
    store.set('ctx',ctx);render();updMe();
    if(same)return;
    const rv=await reverse(pos.lat,pos.lon);
    if(rv&&rv.k){ctx={kommune:rv.k,region:regionOf(rv.k),oe:oeFor(pos.lat,pos.lon,rv.k,rv.addr),sted:rv.sted,sure:true,lat:pos.lat,lon:pos.lon};store.set('ctx',ctx);render()}
  };
  const fail=err=>{
    let t;
    if(err.code===1)t=isIOS?'Appen har ikke adgang til din position. På iPhone: Indstillinger → Anonymitet og sikkerhed → Lokalitetstjenester. Slå Lokalitetstjenester til, og sæt "Safari-websteder" til "Når appen bruges". Luk derefter appen helt og åbn den igen.':'Appen har ikke adgang til din position. Tillad placering for denne side i browserens eller telefonens indstillinger.';
    else if(err.code===3)t='Telefonen kunne ikke finde din position i tide. Gå evt. udenfor og tryk på sigtekornet øverst for at prøve igen.';
    else t='Telefonen kunne ikke finde din position lige nu. Tryk på sigtekornet øverst for at prøve igen, eller vælg område.';
    const old=store.get('pos',null);
    if(old&&!pos){pos=old;if(!ctx){const k0=nearestKommune(old.lat,old.lon);ctx={kommune:k0,region:regionOf(k0),oe:oeFor(old.lat,old.lon,k0,null),sted:'',sure:false,lat:old.lat,lon:old.lon}}}
    if(ctx)render();setWhere(t+(old?' Viser sidst kendte position.':''));
  };
  // Først præcis GPS. Går det galt (ikke adgang undtaget), prøv igen med grov position, som iPhone ofte giver hurtigere.
  navigator.geolocation.getCurrentPosition(ok,err=>{
    if(err.code===1)return fail(err);
    navigator.geolocation.getCurrentPosition(ok,fail,{enableHighAccuracy:false,timeout:20000,maximumAge:10*60000});
  },{enableHighAccuracy:true,timeout:12000,maximumAge:60000});
}
function cur(){const m=manual();if(m){const c=ALLE_K.includes(m.kommune)?m:null;if(c)return Object.assign({region:regionOf(m.kommune),sure:true,manual:true},m,pos?{lat:pos.lat,lon:pos.lon}:{lat:window.KOMCENT[m.kommune]?.[0],lon:window.KOMCENT[m.kommune]?.[1]})}return ctx}
function setWhere(t){$('#where').innerHTML='<span>'+esc(t)+'</span>'}

// ---------- Visning: I dag ----------
// Vind: pilen peger i den retning vinden blæser hen (Open-Meteo, DMI-model for Danmark)
let windAt=null;
async function updWind(lat,lon){
  const now=Date.now();
  if(windAt&&now-windAt.t<15*60e3&&dist(windAt.lat,windAt.lon,lat,lon)<3000)return;
  windAt={t:now,lat,lon};
  try{
    const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&current=wind_speed_10m,wind_direction_10m&wind_speed_unit=ms&timezone=auto`);
    if(!r.ok)throw 0;const j=await r.json(),w=j.current;if(w?.wind_speed_10m==null)throw 0;
    showWind(w.wind_speed_10m,w.wind_direction_10m);store.set('wind',{v:w.wind_speed_10m,d:w.wind_direction_10m,t:now});
  }catch(e){windAt=null;const o=store.get('wind',null);if(o&&now-o.t<3*3600e3)showWind(o.v,o.d)}
}
function showWind(v,d){const el=$('#wind');el.hidden=false;el.querySelector('svg').style.transform=`rotate(${(d+180)%360}deg)`;el.querySelector('b').textContent=Math.round(v)+' m/s';el.title=`Vind fra ${compass(d)}, ${v.toFixed(1)} m/s`}
function render(){
  const c=cur();const now=new Date();
  $('#dato').textContent=now.toLocaleDateString('da-DK',{weekday:'long',day:'numeric',month:'long'}).replace(/^./,x=>x.toUpperCase());
  if(c){
    const tags=[c.oe?c.oe:null,c.kommune+' Kommune','Region '+c.region].filter(Boolean);
    $('#where').innerHTML=(c.sted&&!c.manual?'<span>'+esc(c.sted)+'</span>':'')+tags.map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+(c.manual?'<span class="tag">valgt manuelt</span>':'')+(!c.sure?'<span class="tag">usikker kommune</span>':'');
  }
  const lat=c?.lat??pos?.lat??56.0,lon=c?.lon??pos?.lon??10.0;
  const s=sunTimes(now,lat,lon);
  updWind(pos?.lat??lat,pos?.lon??lon);
  $('#sunrise').textContent=hm(s.rise);$('#sunset').textContent=hm(s.set);
  $('#dawn').textContent=s.dawn?'Lyst fra '+hm(s.dawn):'';
  $('#dusk').textContent=s.dusk?'Mørkt kl. '+hm(s.dusk):'';
  if(s.rise&&s.set){const L=(s.set-s.rise)/6e4;$('#daylen').textContent='Dagslængde '+Math.floor(L/60)+' t '+Math.round(L%60)+' min. Tiderne er beregnet for '+(pos||!c?'din position':c.kommune+' Kommune')+'.'}
  const W=[
    {n:'Generelt',a:s.rise,b:s.set},
    {n:'Ænder og gæs',a:addMin(s.rise,-90),b:addMin(s.set,90)},
    {n:'Krage, husskade',a:addMin(s.rise,-60),b:s.set}
  ];
  const day0=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const pct=d=>Math.max(0,Math.min(100,(d-day0)/864e3));
  $('#timeline').innerHTML='<div class="note" style="font-weight:600">Skydetid i dag <span style="font-weight:400">(døgnet kl. 0–24, streg = nu)</span></div>'+W.map(w=>`<div class="r"><span>${w.n}<br><b class="num" style="font-size:19px">${hm(w.a)}–${hm(w.b)}</b></span><div class="bar"><i style="left:${pct(w.a)}%;width:${pct(w.b)-pct(w.a)}%"></i><b style="left:${pct(now)}%"></b></div></div>`).join('');
  let st;
  if(now>=s.rise&&now<=s.set)st=['ok','Skydetid nu: solen er oppe']
  else if(now>=W[1].a&&now<=W[1].b)st=['part','Nu kun ænder og gæs'+(now>=W[2].a&&now<s.rise?' samt krage og husskade':'')];
  else st=['no','Ingen skydetid nu: solen er nede'];
  $('#nowStatus').innerHTML=`<div class="now ${st[0]}"><span class="dot"></span>${st[1]}</div>`;
  $('#newRules').innerHTML=now<new Date(2027,1,1)?`<div class="warnbox">${esc(window.JT.NY)}</div>`:`<div class="warnbox">Appens jagttider bygger på bekendtgørelsen fra 2024. Fra 1. februar 2027 gælder en ny jagttidsbekendtgørelse – tjek de nye regler.</div>`;
  if(!c){$('#open').innerHTML='<p class="note">Venter på din position. Du kan også vælge område øverst.</p>';return}
  const{r,maybe}=rulesFor(c);
  const open=[],soon=[],closed=[];
  for(const a of ARTER){
    const ru=r[a.id];const S=statusOf(ru,now);
    const it={a,ru,S};
    if(S.open)open.push(it);else{closed.push(it);if(S.next&&(S.next-now)<30*864e5)soon.push(it)}
  }
  const tidTxt={and:'1½ t før solopgang til 1½ t efter solnedgang',krage:'Fra 1 t før solopgang til solnedgang'};
  const row=(it,mode)=>{
    const{a,ru,S}=it;let extra=[];
    if(ru.src)extra.push('Lokal regel: '+ru.src);
    if(ru.t)extra.push(ru.t);
    if(a.tid&&mode==='open')extra.push(tidTxt[a.tid]);
    if(a.fisk&&now.getMonth()===0)extra.push('I januar kun på fiskeriterritoriet');
    if(a.aug&&now.getMonth()===7)extra.push('I august kun på omdriftsarealer, ikke nærmere end 300 m fra kyst og søer over 3 ha');
    if(a.note)extra.push(a.note);
    let right='';
    if(mode==='open')right=S.end?'til '+dfmt(S.end):'i dag';
    else if(mode==='soon')right='fra '+dfmt(S.next);
    else right=S.none?'ingen jagttid':(S.next?'fra '+dfmt(S.next):'');
    const per=ru.p?fmtP(ru.p):'';
    return`<div class="sp"><div class="nm">${esc(a.n)}${ru.src?'<span class="badge b-lok">Lokal</span>':''}${a.hjort&&maybe.length&&!ru.src?'<span class="badge b-may">Zone?</span>':''}<small>${esc(per)}${extra.length?(per?' · ':'')+extra.map(esc).join(' · '):''}</small></div><div class="end">${esc(right)}</div></div>`;
  };
  const grp=(list,mode)=>{let h='',g='';for(const it of list){if(it.a.g!==g){g=it.a.g;h+=`<div class="grp">${esc(g)}</div>`}h+=row(it,mode)}return h||'<p class="note">Ingen.</p>'};
  $('#open').innerHTML=grp(open,'open');
  $('#soon').innerHTML=grp(soon.sort((x,y)=>x.S.next-y.S.next),'soon');
  $('#closed').innerHTML=grp(closed,'closed');
  $('#maybeCard').hidden=!maybe.length;
  const nm=id=>ARTER.find(a=>a.id===id).n;
  $('#maybe').innerHTML=maybe.map(zn=>`<div class="sp"><div class="nm">${esc(zn.o)}<small>${Object.entries(zn.a).map(([k,v])=>{const n=norm(v);return esc(nm(k))+': '+(n.t?esc(n.t):(n.p?fmtP(n.p):'ingen jagttid'))}).join('<br>')}</small></div></div>`).join('')+`<p class="note"><a href="${window.JT.KILDEURL}" rel="noopener">Se zonekortene (bilag 5–28) i bekendtgørelsen</a></p>`;
  $('#kilde').innerHTML=`Kilde: <a href="${window.JT.KILDEURL}" rel="noopener">${esc(window.JT.KILDE)}</a>. Appen er en hjælp – du har selv ansvaret for at overholde reglerne. Særlige regler for fx fuglebeskyttelsesområder, vildtreservater og jagttegn er ikke med.`;
  renderSchweiss();
}

// ---------- Schweiss ----------
function renderSchweiss(){
  const c=cur();const lat=pos?.lat??c?.lat,lon=pos?.lon??c?.lon;
  if(lat==null){$('#handlers').innerHTML='<p class="note">Kræver din position eller et valgt område.</p>';return}
  const L=window.SCHWEISS.map(h=>({h,d:dist(lat,lon,h[5],h[6])})).sort((a,b)=>a.d-b.d).slice(0,8);
  const tf=n=>n.replace(/(\d{2})(?=\d)/g,'$1 ');
  $('#handlers').innerHTML=L.map(({h,d})=>`<div class="hd"><div class="nm">${esc(h[0])}<small>${esc(h[1]+' '+h[2])} · ca.\u00a0${fmtD(d)}</small></div><div style="display:flex;flex-direction:column;align-items:flex-end">${h[4].map((t,i)=>`<a class="call${i?' alt':''}" href="tel:+45${t}">${i?'':'Ring '}${tf(t)}</a>`).join('')}</div></div>`).join('');
}

// ---------- Højde ----------
function calcH(){
  const H=parseFloat(($('#hH').value||'0').replace(',','.'))||0,T=parseFloat(($('#hE').value||'0').replace(',','.'))||0;const dh=H-T;
  const f=x=>x.toFixed(1).replace('.',',');
  let h='';for(let s=10;s<=100;s+=10){if(s<=Math.abs(dh)){h+=`<tr><td>${s} m</td><td colspan="3">Kortere end højden</td></tr>`;continue}const d=Math.sqrt(s*s-dh*dh);const ang=Math.atan2(dh,d)/rad;h+=`<tr><td>${s} m</td><td class="big">${f(d)} m</td><td>${f(ang)}°</td><td>−${f(s-d)} m</td></tr>`}
  $('#hT').innerHTML=h;
  const R=parseFloat(($('#hR').value||'0').replace(',','.'))||0;
  $('#hRes').textContent=R>Math.abs(dh)?'Fra tårnets fod: '+f(Math.sqrt(R*R-dh*dh))+' m':'Afstanden er kortere end højdeforskellen';
  store.set('hoejde',{H:$('#hH').value,T:$('#hE').value});
}
{const hv=store.get('hoejde',null);if(hv){$('#hH').value=hv.H;$('#hE').value=hv.T}}
['#hH','#hE','#hR'].forEach(s=>$(s).addEventListener('input',calcH));calcH();

// ---------- Kort ----------
let map,meMk,accC,osm,sat,useSat=false,mode='',mPts=[],mLine,mMarks=[],killLayer,pendingKill=null,watchId=null;
let kills=store.get('kills',[]);
const xIcon=()=>L.divIcon({className:'',html:'<svg class="x-ic" width="34" height="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="#fff" opacity=".85"/><path d="M9 9l16 16M25 9L9 25" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>',iconSize:[34,34],iconAnchor:[17,17]});
function initMap(){
  if(map||!window.L)return;
  const c=cur();const center=pos?[pos.lat,pos.lon]:(c?.lat?[c.lat,c.lon]:[56.0,10.5]);
  map=L.map('map',{zoomControl:true}).setView(center,pos?15:7);
  sat=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Luftfoto © Esri'}).addTo(map);
  killLayer=L.layerGroup().addTo(map);
  map.on('click',onMapClick);
  drawKills();updMe();
  window.FJmap=map;window.dispatchEvent(new CustomEvent('fj-map',{detail:map}));
}
function updMe(){
  if(!map||!pos)return;
  const ll=[pos.lat,pos.lon];
  if(!meMk){meMk=L.marker(ll,{icon:L.divIcon({className:'',html:'<div class="me-ic"></div>',iconSize:[18,18],iconAnchor:[9,9]}),interactive:false}).addTo(map);accC=L.circle(ll,{radius:pos.acc||20,weight:1,color:'#2a7fff',fillOpacity:.08,interactive:false}).addTo(map)}
  else{meMk.setLatLng(ll);accC.setLatLng(ll).setRadius(pos.acc||20)}
  if(mode==='measure'&&mPts.length)drawMeasure();
  listKills();
}
function startWatch(){
  if(watchId!=null||!navigator.geolocation)return;
  watchId=navigator.geolocation.watchPosition(p=>{pos={lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy,t:Date.now()};store.set('pos',pos);updMe()},()=>{},{enableHighAccuracy:true,maximumAge:5000});
}
function stopWatch(){if(watchId!=null){navigator.geolocation.clearWatch(watchId);watchId=null}}
function setMode(m){
  mode=mode===m?'':m;
  $('#mMeasure').classList.toggle('act',mode==='measure');$('#mKill').classList.toggle('act',mode==='kill');
  $('#mMeasure').textContent=mode==='measure'?'Stop måling':'Mål afstand';
  clearMeasure();
  const box=$('#measure');
  if(mode==='measure'){box.hidden=false;box.innerHTML='Tryk på kortet for at måle. Første punkt er din position'+(pos?'':' (ikke fundet – første tryk bliver startpunkt)')+'.';if(pos)mPts=[Object.assign(L.latLng(pos.lat,pos.lon),{_me:true})]}
  else if(mode==='kill'){box.hidden=false;box.innerHTML='Tryk på kortet, hvor dyret ligger, eller <button class="btn" id="killHere">brug min position</button>';$('#killHere').onclick=()=>{if(pos)openKill(L.latLng(pos.lat,pos.lon));else box.textContent='Din position er ikke fundet endnu. Tryk på kortet i stedet.'}}
  else box.hidden=true;
}
function clearMeasure(){mPts=[];if(mLine){map.removeLayer(mLine);mLine=null}mMarks.forEach(m=>map.removeLayer(m));mMarks=[]}
function drawMeasure(){
  if(mLine)map.removeLayer(mLine);mMarks.forEach(m=>map.removeLayer(m));mMarks=[];
  if(pos&&mPts.length&&mPts[0]._me)mPts[0]=Object.assign(L.latLng(pos.lat,pos.lon),{_me:true});
  mLine=L.polyline(mPts,{color:'#ff6a13',weight:4,dashArray:'8 6'}).addTo(map);
  mPts.forEach((p,i)=>{if(i||!p._me)mMarks.push(L.marker(p,{icon:L.divIcon({className:'',html:'<div class="pt-ic"></div>',iconSize:[12,12],iconAnchor:[6,6]}),interactive:false}).addTo(map))});
  let tot=0;for(let i=1;i<mPts.length;i++)tot+=mPts[i-1].distanceTo(mPts[i]);
  const last=mPts.length>1?mPts[mPts.length-2].distanceTo(mPts[mPts.length-1]):0;
  $('#measure').innerHTML=mPts.length>1?`Afstand: <span class="num" style="font-size:24px">${fmtD(tot)}</span>${mPts.length>2?' · sidste stykke '+fmtD(last):''} <button class="btn" id="mUndo">Fortryd punkt</button>`:'Tryk på kortet for at måle.';
  const u=$('#mUndo');if(u)u.onclick=()=>{mPts.pop();drawMeasure()};
}
function onMapClick(ev){
  if(mode==='measure'){mPts.push(ev.latlng);drawMeasure()}
  else if(mode==='kill')openKill(ev.latlng);
}
// Vildtarter til krydser på kortet: [gruppe, navn, symbol]
const VILDT=[
 ['Hjortevildt','Kronhjort','🦌'],['Hjortevildt','Kronspidshjort','🦌'],['Hjortevildt','Kronhind','🦌'],['Hjortevildt','Kronkalv','🦌'],
 ['Hjortevildt','Dåhjort','🦌'],['Hjortevildt','Dåspidshjort','🦌'],['Hjortevildt','Då','🦌'],['Hjortevildt','Dåkalv','🦌'],
 ['Hjortevildt','Sikahjort','🦌'],['Hjortevildt','Sikahind','🦌'],['Hjortevildt','Sikakalv','🦌'],
 ['Hjortevildt','Råbuk','🦌'],['Hjortevildt','Rå','🦌'],['Hjortevildt','Rålam','🦌'],
 ['Andet klovvildt','Vildsvin, orne','🐗'],['Andet klovvildt','Vildsvin, so','🐗'],['Andet klovvildt','Vildsvin, frisling','🐗'],
 ['Andet klovvildt','Muflonvædder','🐏'],['Andet klovvildt','Muflonfår','🐏'],['Andet klovvildt','Muflonlam','🐏'],
 ['Haarvildt','Ræv','🦊'],['Haarvildt','Hare','🐇'],['Haarvildt','Vildkanin','🐇'],['Haarvildt','Mårhund','🦝'],['Haarvildt','Vaskebjørn','🦝'],['Haarvildt','Mink','🦦'],['Haarvildt','Bisamrotte','🐀'],['Haarvildt','Sumpbæver','🐀'],
 ['Hønsefugle','Fasanhane','🐓'],['Hønsefugle','Fasanhøne','🐔'],['Hønsefugle','Agerhøne','🐦'],
 ['Ænder','Gråand','🦆'],['Ænder','Krikand','🦆'],['Ænder','Pibeand','🦆'],['Ænder','Spidsand','🦆'],['Ænder','Skeand','🦆'],['Ænder','Knarand','🦆'],['Ænder','Atlingand','🦆'],['Ænder','Troldand','🦆'],['Ænder','Bjergand','🦆'],['Ænder','Hvinand','🦆'],['Ænder','Sortand','🦆'],['Ænder','Ederfugl','🦆'],
 ['Gæs','Grågås','🪿'],['Gæs','Kortnæbbet gås','🪿'],['Gæs','Canadagås','🪿'],['Gæs','Blisgås','🪿'],['Gæs','Sædgås','🪿'],['Gæs','Nilgås','🪿'],
 ['Andre fugle','Ringdue','🕊️'],['Andre fugle','Skovsneppe','🐦'],['Andre fugle','Dobbeltbekkasin','🐦'],['Andre fugle','Blishøne','🐦'],['Andre fugle','Krage','🐦‍⬛'],['Andre fugle','Husskade','🐦‍⬛'],['Andre fugle','Sølvmåge','🐦']
].map(([g,n,e])=>({g:g.replace('Haar','Hår'),n,e}));
function vildtSym(art){const a=(art||'').toLowerCase();const v=VILDT.find(x=>x.n.toLowerCase()===a);if(v)return v.e;
  const kw=[['vildsvin','🐗'],['muflon','🐏'],['ræv','🦊'],['hare','🐇'],['kanin','🐇'],['and','🦆'],['gås','🪿'],['fasan','🐓'],['due','🕊️'],['krage','🐦‍⬛'],['skade','🐦‍⬛'],['hjort','🦌'],['hind','🦌'],['kalv','🦌'],['rå','🦌'],['då','🦌'],['buk','🦌']];
  const k=kw.find(([w])=>a.includes(w));return k?k[1]:''}
const vIcon=k=>{const e=vildtSym(k.art);return L.divIcon({className:'',html:`<div class="v-ic">${e?`<span class="v-e">${e}</span>`:'<span class="v-x">✕</span>'}<span class="v-n">${esc(k.art)}</span></div>`,iconSize:[44,44],iconAnchor:[22,22],popupAnchor:[0,-20]})};
const pad=n=>String(n).padStart(2,'0');
const toLocalInput=t=>{const d=new Date(t);return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`};
const fmtT=t=>new Date(t).toLocaleString('da-DK',{day:'numeric',month:'short',year:new Date(t).getFullYear()===new Date().getFullYear()?undefined:'numeric',hour:'2-digit',minute:'2-digit'});
let editKill=null,kDelArm=false;
function fillArt(){if($('#kArt').options.length)return;const gs=[...new Set(VILDT.map(v=>v.g))];
  $('#kArt').innerHTML='<option value="">Vælg dyr …</option>'+gs.map(g=>`<optgroup label="${g}">${VILDT.filter(v=>v.g===g).map(v=>`<option value="${esc(v.n)}">${v.e} ${esc(v.n)}</option>`).join('')}</optgroup>`).join('')+'<option value="__andet">✏️ Andet …</option>'}
function artChanged(){$('#kOtherW').hidden=$('#kArt').value!=='__andet'}
function openKill(ll,k){
  fillArt();editKill=k||null;pendingKill=k?null:ll;kDelArm=false;
  const known=k&&VILDT.some(v=>v.n===k.art);
  $('#kArt').value=k?(known?k.art:'__andet'):'';$('#kOther').value=k&&!known?k.art:'';artChanged();
  $('#kTime').value=toLocalInput(k?k.t:Date.now());$('#kNote').value=k?k.note||'':'';
  $('#kTitle').textContent=k?'Ret kryds':'Nedlagt vildt';$('#kDel').hidden=!k;$('#kDel').textContent='Slet kryds';$('#kErr').textContent='';
  $('#killDlg').showModal();
}
$('#kArt').onchange=artChanged;
$('#kOk').onclick=()=>{
  let art=$('#kArt').value;if(art==='__andet')art=$('#kOther').value.trim();
  if(!art){$('#kErr').textContent='Vælg hvilket dyr der er skudt.';return}
  const tv=$('#kTime').value,t=tv?new Date(tv).getTime():Date.now(),note=$('#kNote').value.trim();
  if(editKill){Object.assign(editKill,{art,t,note})}
  else if(pendingKill){kills.unshift({id:Date.now(),lat:pendingKill.lat,lon:pendingKill.lng,art,note,t})}
  kills.sort((a,b)=>b.t-a.t);store.set('kills',kills);navigator.storage?.persist?.();
  const wasNew=!editKill;pendingKill=null;editKill=null;$('#killDlg').close();if(wasNew&&mode==='kill')setMode('kill');drawKills()};
$('#kDel').onclick=()=>{if(!editKill)return;if(!kDelArm){kDelArm=true;$('#kDel').textContent='Tryk igen for at slette';return}
  kills=kills.filter(x=>x!==editKill);store.set('kills',kills);editKill=null;$('#killDlg').close();drawKills()};
$('#kX').onclick=()=>{pendingKill=null;editKill=null;$('#killDlg').close()};
function drawKills(){if(!killLayer)return;killLayer.clearLayers();kills.forEach(k=>L.marker([k.lat,k.lon],{icon:vIcon(k),zIndexOffset:500}).bindPopup(`<b>${vildtSym(k.art)} ${esc(k.art)}</b><br>${fmtT(k.t)}${k.note?'<br>'+esc(k.note):''}<br><button class="btn" style="margin-top:6px;min-height:36px" data-edit="${k.id}">Ret / slet</button>`).addTo(killLayer));listKills()}
document.addEventListener('click',e=>{const b=e.target.closest('.leaflet-popup [data-edit]');if(!b)return;const k=kills.find(x=>x.id==b.dataset.edit);if(k){map.closePopup();openKill(null,k)}});
function listKills(){
  const el=$('#kills');if(!el)return;
  el.innerHTML=kills.length?kills.map(k=>{const d=pos?dist(pos.lat,pos.lon,k.lat,k.lon):null;return`<div class="mk"><span class="v-l">${vildtSym(k.art)||'✕'}</span><div class="nm"><b>${esc(k.art)}</b><small>${fmtT(k.t)}${d!=null?' · '+fmtD(d)+' mod '+compass(bearing(pos.lat,pos.lon,k.lat,k.lon)):''}${k.note?' · '+esc(k.note):''}</small></div><button class="btn" data-go="${k.id}">Vis</button><a class="btn" style="display:inline-flex;align-items:center;text-decoration:none" href="https://www.google.com/maps/dir/?api=1&destination=${k.lat},${k.lon}&travelmode=walking" target="_blank" rel="noopener">Rute</a><button class="btn" data-ed="${k.id}">Ret</button></div>`}).join(''):'';
}
$('#kills').addEventListener('click',e=>{
  const g=e.target.closest('[data-go]'),d=e.target.closest('[data-ed]');
  if(g){const k=kills.find(x=>x.id==g.dataset.go);if(k&&map){map.setView([k.lat,k.lon],17);$('#map').scrollIntoView({behavior:'smooth'})}}
  if(d){const k=kills.find(x=>x.id==d.dataset.ed);if(k)openKill(null,k)}
});
$('#mMe').onclick=()=>{if(pos&&map)map.setView([pos.lat,pos.lon],16);else locate()};
$('#mMeasure').onclick=()=>setMode('measure');
$('#mKill').onclick=()=>setMode('kill');

// ---------- Navigation ----------
function show(v){
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  document.querySelectorAll('section.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  if(v==='kort'){initMap();setTimeout(()=>map&&map.invalidateSize(),50);startWatch()}else stopWatch();
  if(v==='schweiss')renderSchweiss();
  if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);
  window.scrollTo(0,0);
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>show(b.dataset.v));
window.FJshow=show;window.FJinitMap=()=>{initMap();return map};

// ---------- Område-dialog ----------
$('#selK').innerHTML=ALLE_K.map(k=>`<option>${esc(k)}</option>`).join('');
$('#selO').innerHTML+=OER.map(o=>`<option>${esc(o)}</option>`).join('');
$('#btnArea').onclick=()=>{const c=cur();if(c){$('#selK').value=c.kommune;$('#selO').value=c.oe||''}$('#areaDlg').showModal()};
$('#areaOk').onclick=()=>{store.set('manual',{kommune:$('#selK').value,oe:$('#selO').value,sted:''});$('#areaDlg').close();render()};
$('#areaGps').onclick=()=>{try{localStorage.removeItem('manual')}catch(e){}$('#areaDlg').close();locate()};
$('#areaX').onclick=()=>$('#areaDlg').close();
$('#btnLoc').onclick=()=>locate();

// ---------- Start ----------
render();locate();
const h0=location.hash.slice(1);if(['idag','kort','schweiss','hoejde','skud','fugle'].includes(h0))show(h0);
setInterval(render,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();if(!pos||Date.now()-pos.t>10*6e4)locate()}});
if('serviceWorker' in navigator&&!window.Capacitor?.isNativePlatform?.()){
  // Ny version: genindlæs én gang, så man aldrig sidder med en gammel udgave
  const hadCtl=!!navigator.serviceWorker.controller;let reloaded=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadCtl&&!reloaded){reloaded=true;location.reload()}});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    reg.update();document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update()});
  }).catch(()=>{});
}
}
