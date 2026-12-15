// SKUD: gem skydested, gå til anskudsstedet, gem det og tag billeder til schweisshundeføreren.
{
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rad=Math.PI/180;
const dist=(a,b,c,d)=>{const R=6371e3,dp=(c-a)*rad,dl=(d-b)*rad;const x=Math.sin(dp/2)**2+Math.cos(a*rad)*Math.cos(c*rad)*Math.sin(dl/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
const bearing=(a,b,c,d)=>{const y=Math.sin((d-b)*rad)*Math.cos(c*rad),x=Math.cos(a*rad)*Math.sin(c*rad)-Math.sin(a*rad)*Math.cos(c*rad)*Math.cos((d-b)*rad);return(Math.atan2(y,x)/rad+360)%360};
const compass=b=>['nord','nordøst','øst','sydøst','syd','sydvest','vest','nordvest'][Math.round(b/45)%8];
const m=x=>Math.round(x)+' m';
const tfmt=t=>new Date(t).toLocaleString('da-DK',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});

// ---- lager: skud i localStorage, billeder i IndexedDB ----
let shots=[];try{shots=JSON.parse(localStorage.getItem('shots')||'[]')}catch(e){}
const save=()=>{try{localStorage.setItem('shots',JSON.stringify(shots))}catch(e){}};
let dbp=null;
function db(){if(!dbp)dbp=new Promise((res,rej)=>{const r=indexedDB.open('falbejagt',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});return dbp}
async function putPhoto(id,blob){const d=await db();return new Promise((res,rej)=>{const t=d.transaction('photos','readwrite');t.objectStore('photos').put(blob,id);t.oncomplete=res;t.onerror=()=>rej(t.error)})}
async function getPhoto(id){const d=await db();return new Promise((res,rej)=>{const r=d.transaction('photos').objectStore('photos').get(id);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function delPhoto(id){const d=await db();return new Promise(res=>{const t=d.transaction('photos','readwrite');t.objectStore('photos').delete(id);t.oncomplete=res;t.onerror=res})}
const urls={};
async function photoUrl(id){if(!urls[id]){const b=await getPhoto(id);if(!b)return'';urls[id]=URL.createObjectURL(b)}return urls[id]}

// ---- GPS ----
let last=null,watch=null;
function startWatch(){if(watch!=null||!navigator.geolocation)return;watch=navigator.geolocation.watchPosition(p=>{last={lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy,t:Date.now()};onPos()},()=>{},{enableHighAccuracy:true,maximumAge:3000})}
function stopWatch(){if(watch!=null){navigator.geolocation.clearWatch(watch);watch=null}}
function fix(){ // en frisk position, eller den seneste hvis GPS er langsom
  return new Promise(res=>{
    if(!navigator.geolocation)return res(last);
    let done=false;const fin=v=>{if(!done){done=true;res(v)}};
    navigator.geolocation.getCurrentPosition(p=>{last={lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy,t:Date.now()};fin(last)},()=>fin(last),{enableHighAccuracy:true,timeout:12000,maximumAge:2000});
    setTimeout(()=>fin(last&&Date.now()-last.t<20000?last:null),12500);
  });
}

// ---- flow ----
const active=()=>shots.find(s=>s.state==='walk');
const open=()=>shots.find(s=>s.state==='done'&&!s.closed&&s.photos.length);
let pendingPhotoFor=null;
function fabState(){
  const a=active(),o=!a&&open();const f=$('#fab');
  f.classList.toggle('walk',!!a);f.classList.toggle('blue',!!o);
  f.innerHTML=a?'ANSKUD':(o?'Vis billede af anskuds&shy;stedet':'SKUD');
  f.setAttribute('aria-label',a?'Jeg står på anskudsstedet':(o?'Vis billede af anskudsstedet':'Skud'));
  if(a)startWatch();else if(!document.querySelector('#v-kort.on'))stopWatch();
  onPos();
}
async function viewOpen(o){
  const imgs=[];
  if(o.hit){const mb=await ensureMap(o);if(mb){if(!urls[o.mapPid])urls[o.mapPid]=URL.createObjectURL(mb);imgs.push(`<img src="${urls[o.mapPid]}" alt="Kort over skuddet" style="width:100%;border-radius:12px;display:block;margin-bottom:10px">`)}}for(const pid of o.photos){const u=await photoUrl(pid);if(u)imgs.push(`<img src="${u}" alt="Anskudssted" style="width:100%;border-radius:12px;display:block;margin-bottom:10px">`)}
  info(`<h2 style="margin-top:0">Anskudsstedet</h2>${imgs.join('')}<p>${tfmt(o.hitT||o.t)}${o.dist!=null?` · skudafstand <b>${m(o.dist)}</b> mod ${compass(o.dir)}`:''}</p>`,
    [['Vis på kortet',()=>showOnMap(o.id)],['Schweisshundeførere',()=>{close();window.FJshow&&window.FJshow('schweiss')}],['+ Billede',()=>{pendingPhotoFor=o.id;$('#cam').value='';$('#cam').click()}],['Afslut eftersøgning',()=>{o.closed=true;save();close();fabState();$('#swShot').innerHTML='';window.FJshow&&window.FJshow('idag')}]]);
}
function onPos(){
  const a=active(),bar=$('#walkBar');
  if(!a){bar.hidden=true;return}
  bar.hidden=false;
  const d=last?dist(a.shot.lat,a.shot.lon,last.lat,last.lon):null;
  bar.innerHTML=`Gå til anskudsstedet og tryk <b>ANSKUD</b>.<br>${d!=null?`Du er <b>${m(d)}</b> fra skydestedet`:'Finder din position …'}<br><button id="walkX">Annuller skuddet</button>`;
  $('#walkX').onclick=()=>{shots=shots.filter(s=>s!==a);save();fabState();render()};
}
$('#fab').onclick=async()=>{
  const a=active(),o=!a&&open();
  if(o){viewOpen(o);return}
  if(!a){
    const id='s'+Date.now();
    const rec={id,t:Date.now(),state:'walk',shot:null,hit:null,photos:[],note:''};
    shots.unshift(rec);save();
    $('#fab').disabled=true;
    const p=await fix();
    $('#fab').disabled=false;
    if(!p){shots=shots.filter(s=>s!==rec);save();info('Kunne ikke finde din position. Tjek at placering er slået til, og prøv igen.');fabState();return}
    rec.shot={lat:p.lat,lon:p.lon,acc:p.acc};save();
    fabState();render();
    info(`<h2 style="margin-top:0">Skydested gemt</h2><p>Kl. ${new Date(rec.t).toLocaleTimeString('da-DK',{hour:'2-digit',minute:'2-digit'})}. Bliv siddende lidt, og gå så stille til anskudsstedet.</p><p>Når du står der, hvor dyret stod, trykker du på den røde knap <b>ANSKUD</b>. Så gemmes stedet, og kameraet åbner.</p>`);
  }else{
    // Kameraet skal åbnes direkte i trykket, ellers blokerer telefonen det
    pendingPhotoFor=a.id;
    $('#cam').value='';$('#cam').click();
    const p=await fix();
    if(p){a.hit={lat:p.lat,lon:p.lon,acc:p.acc};a.dist=dist(a.shot.lat,a.shot.lon,p.lat,p.lon);a.dir=bearing(a.shot.lat,a.shot.lon,p.lat,p.lon)}
    a.state='done';a.hitT=Date.now();save();fabState();render();
    if(a.hit)ensureMap(a).then(()=>render());
    if(!p)info('Anskudsstedet kunne ikke gemmes, fordi GPS-positionen ikke kunne findes. Billedet gemmes stadig.');
  }
};
$('#cam').onchange=async e=>{
  const f=e.target.files&&e.target.files[0];const id=pendingPhotoFor;pendingPhotoFor=null;
  if(!f||!id)return;
  const s=shots.find(x=>x.id===id);if(!s)return;
  try{
    const blob=await shrink(f);const pid=id+'-'+Date.now();
    await putPhoto(pid,blob);s.photos.push(pid);save();render();fabState();
    const u=await photoUrl(pid);
    if(s.photos.length===1){ // første billede: videre til schweisshundeførerne
      close();
      $('#swShot').innerHTML=`<div class="card" style="border-color:#d0261d"><h2>Anskudsstedet er gemt</h2><div style="display:flex;gap:12px;align-items:center"><img src="${u}" alt="Anskudssted" style="width:96px;height:96px;object-fit:cover;border-radius:12px;flex:none"><div>${s.dist!=null?`Skudafstand <b>${m(s.dist)}</b> mod ${compass(s.dir)}.<br>`:''}Ring til en schweisshundefører herunder. Billedet og kortet ligger under Gemte skud.</div></div><div class="tools" style="margin-top:10px"><button class="btn" id="swMore">+ Billede</button><button class="btn" id="swMap">Vis på kortet</button></div></div>`;
      $('#swMore').onclick=()=>{pendingPhotoFor=id;$('#cam').value='';$('#cam').click()};
      $('#swMap').onclick=()=>showOnMap(id);
      window.FJshow&&window.FJshow('schweiss');
    }else{
      info(`<h2 style="margin-top:0">Billedet er gemt</h2><img src="${u}" alt="Anskudssted" style="width:100%;border-radius:12px">`,[['Tag et billede mere',()=>{pendingPhotoFor=id;$('#cam').value='';$('#cam').click()}],['Vis på kortet',()=>showOnMap(id)]]);
    }
  }catch(err){info('Billedet kunne ikke gemmes: '+esc(err.message||err))}
};
function shrink(file){ // gør billedet mindre, så der er plads til mange
  return new Promise((res)=>{
    const img=new Image(),u=URL.createObjectURL(file);
    img.onload=()=>{const k=Math.min(1,1800/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>res(b||file),'image/jpeg',0.82)};
    img.onerror=()=>{URL.revokeObjectURL(u);res(file)};img.src=u;
  });
}


// ---- kortbillede af skuddet (til kamerarullen) ----
const mapBlobs={};
function tileImg(z,x,y){return new Promise(res=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=()=>res(null);i.src=`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}?fj=1`;setTimeout(()=>res(null),8000)})}
async function makeMapImage(s){
  const W=1080,H=1350,top=170;
  const P=(lat,lon,z)=>{const n=256*2**z,sl=Math.sin(lat*rad);return[(lon+180)/360*n,(0.5-Math.log((1+sl)/(1-sl))/(4*Math.PI))*n]};
  let z=19;for(;z>10;z--){const a=P(s.shot.lat,s.shot.lon,z),b=P(s.hit.lat,s.hit.lon,z);if(Math.hypot(a[0]-b[0],a[1]-b[1])<=700)break}
  const a=P(s.shot.lat,s.shot.lon,z),b=P(s.hit.lat,s.hit.lon,z);const cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2;
  const ox=cx-W/2,oy=cy-(H+top)/2;
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  g.fillStyle='#6b6a4a';g.fillRect(0,0,W,H);
  const tiles=[];for(let tx=Math.floor(ox/256);tx<=Math.floor((ox+W)/256);tx++)for(let ty=Math.floor(oy/256);ty<=Math.floor((oy+H)/256);ty++)tiles.push(tileImg(z,tx,ty).then(i=>i&&g.drawImage(i,tx*256-ox,ty*256-oy)));
  await Promise.all(tiles);
  const A=[a[0]-ox,a[1]-oy],B=[b[0]-ox,b[1]-oy];
  g.lineCap='round';g.strokeStyle='#fff';g.lineWidth=14;g.beginPath();g.moveTo(...A);g.lineTo(...B);g.stroke();
  g.strokeStyle='#d0261d';g.lineWidth=8;g.beginPath();g.moveTo(...A);g.lineTo(...B);g.stroke();
  const dot=(p,col,txt)=>{g.fillStyle='#fff';g.beginPath();g.arc(p[0],p[1],26,0,7);g.fill();g.fillStyle=col;g.beginPath();g.arc(p[0],p[1],20,0,7);g.fill();g.fillStyle='#fff';g.font='bold 24px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,p[0],p[1]+1)};
  dot(A,'#d0261d','S');dot(B,'#d0261d','A');
  const lab=m(s.dist).replace('\u00a0',' ');const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;
  g.font='bold 44px sans-serif';const tw=g.measureText(lab).width+36;g.fillStyle='rgba(255,255,255,.95)';g.fillRect(mx-tw/2,my-34,tw,68);g.fillStyle='#d0261d';g.fillText(lab,mx,my+2);
  g.fillStyle='#6f5e3b';g.fillRect(0,0,W,top);g.textAlign='left';g.fillStyle='#fbf6ea';g.font='bold 52px sans-serif';g.fillText('Skud · '+lab,40,62);
  g.font='32px sans-serif';g.fillText(`${tfmt(s.t)} · mod ${compass(s.dir)} · S = skydested, A = anskudssted`,40,120);
  g.font='22px sans-serif';g.fillStyle='rgba(255,255,255,.85)';g.textAlign='right';g.fillText(`FalbeJagt · Luftfoto © Esri · ${s.hit.lat.toFixed(5)}, ${s.hit.lon.toFixed(5)}`,W-20,H-20);
  return new Promise(res=>{try{c.toBlob(bl=>res(bl),'image/jpeg',0.88)}catch(e){res(null)}});
}
async function ensureMap(s){
  if(mapBlobs[s.id])return mapBlobs[s.id];
  if(s.mapPid){const b=await getPhoto(s.mapPid);if(b)return mapBlobs[s.id]=b}
  if(!s.hit)return null;
  const b=await makeMapImage(s);if(!b)return null;
  s.mapPid=s.id+'-kort';await putPhoto(s.mapPid,b);save();return mapBlobs[s.id]=b;
}

// ---- dialog ----
function close(){try{$('#shotDlg').close()}catch(e){}}
function info(html,actions){
  $('#shotBody').innerHTML=html+'<div class="tools" id="shotAct" style="margin-top:12px"></div>';
  const box=$('#shotAct');
  (actions||[]).forEach(([t,fn],i)=>{const b=document.createElement('button');b.className='btn'+(i?'':' pri');b.textContent=t;b.onclick=fn;if(t==='Afslut eftersøgning')b.style.marginTop='0';box.appendChild(b)});
  const x=document.createElement('button');x.className='btn';x.textContent='Luk';x.onclick=close;box.appendChild(x);
  if(!$('#shotDlg').open)$('#shotDlg').showModal();
}

// ---- kort ----
let layer=null;
function drawMap(){
  const map=window.FJmap;if(!map||!window.L)return;
  if(!layer)layer=L.layerGroup().addTo(map);
  layer.clearLayers();
  const sIc=L.divIcon({className:'',html:'<div class="shoot-ic">S</div>',iconSize:[22,22],iconAnchor:[11,11]});
  const hIc=L.divIcon({className:'',html:'<svg width="30" height="30" viewBox="0 0 30 30" style="filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))"><circle cx="15" cy="15" r="13" fill="#fff"/><circle cx="15" cy="15" r="9" fill="none" stroke="#d0261d" stroke-width="3"/><circle cx="15" cy="15" r="3" fill="#d0261d"/></svg>',iconSize:[30,30],iconAnchor:[15,15]});
  for(const s of shots){
    if(!s.shot)continue;
    L.marker([s.shot.lat,s.shot.lon],{icon:sIc}).bindPopup(`<b>Skydested</b><br>${tfmt(s.t)}`).addTo(layer);
    if(s.hit){
      const line=L.polyline([[s.shot.lat,s.shot.lon],[s.hit.lat,s.hit.lon]],{color:'#d0261d',weight:4}).addTo(layer);
      line.bindTooltip(m(s.dist),{permanent:true,direction:'center',className:'',opacity:.95});
      L.marker([s.hit.lat,s.hit.lon],{icon:hIc}).bindPopup(`<b>Anskudssted</b><br>${m(s.dist)} fra skydestedet<br>${tfmt(s.hitT||s.t)}`).addTo(layer);
    }
  }
}
window.addEventListener('fj-map',drawMap);
function showOnMap(id){
  close();const s=shots.find(x=>x.id===id);if(!s||!s.shot)return;
  window.FJshow&&window.FJshow('kort');
  setTimeout(()=>{const map=window.FJmap||(window.FJinitMap&&window.FJinitMap());if(!map)return;drawMap();
    if(s.hit)map.fitBounds([[s.shot.lat,s.shot.lon],[s.hit.lat,s.hit.lon]],{padding:[60,60],maxZoom:19});else map.setView([s.shot.lat,s.shot.lon],17);},120);
}

// ---- liste ----
let delArm=null;
async function render(){
  drawMap();
  const el=$('#shots');if(!el)return;
  if(!shots.length){el.innerHTML='<p class="note">Ingen skud gemt endnu.</p>';return}
  el.innerHTML=shots.map(s=>`<div class="shot"><b>${s.state==='walk'?'Skud – venter på anskudssted':'Skud'}</b> · ${tfmt(s.t)}<br><span class="note">${s.dist!=null?`Skudafstand ${m(s.dist)} mod ${compass(s.dir)}`:(s.state==='walk'?'Gå til anskudsstedet og tryk ANSKUD':'Anskudssted uden GPS-position')}${s.hit&&s.hit.acc?` · GPS ±${Math.round(s.hit.acc)} m`:''}</span>
    <div class="imgs" data-imgs="${s.id}"></div>
    <div class="tools"><button class="btn" data-map="${s.id}">Vis på kort</button>${s.hit?`<a class="btn" style="display:inline-flex;align-items:center;text-decoration:none" href="https://www.google.com/maps/dir/?api=1&destination=${s.hit.lat},${s.hit.lon}&travelmode=walking" target="_blank" rel="noopener">Rute</a>`:''}${s.state==='done'?`<button class="btn" data-more="${s.id}">+ Billede</button>`:''}<button class="btn" data-del="${s.id}">${delArm===s.id?'Bekræft':'Slet'}</button></div></div>`).join('');
  shots.forEach(s=>{if(s.hit&&!mapBlobs[s.id])ensureMap(s)});
  for(const s of shots){
    const box=el.querySelector(`[data-imgs="${s.id}"]`);if(!box)continue;
    if(s.hit){const mb=await ensureMap(s);if(mb){if(!urls[s.mapPid])urls[s.mapPid]=URL.createObjectURL(mb);const i=document.createElement('img');i.src=urls[s.mapPid];i.alt='Kort over skuddet';i.dataset.pid=s.mapPid;i.className='mapimg';box.appendChild(i)}}
    for(const pid of s.photos){const u=await photoUrl(pid);if(u){const i=document.createElement('img');i.src=u;i.alt='Anskudssted';i.dataset.pid=pid;box.appendChild(i)}}
  }
}
$('#shots').addEventListener('click',async e=>{
  const t=e.target;
  if(t.dataset.map)showOnMap(t.dataset.map);
  if(t.dataset.more){pendingPhotoFor=t.dataset.more;$('#cam').value='';$('#cam').click()}
  if(t.dataset.pid){$('#photoBody').innerHTML=`<img src="${await photoUrl(t.dataset.pid)}" alt="Anskudssted">`;$('#photoDlg').showModal()}
  if(t.dataset.del){const id=t.dataset.del;if(delArm===id){const s=shots.find(x=>x.id===id);for(const p of (s?.photos||[]))await delPhoto(p);if(s?.mapPid)await delPhoto(s.mapPid);shots=shots.filter(x=>x.id!==id);save();delArm=null;fabState();render()}else{delArm=id;render();setTimeout(()=>{if(delArm===id){delArm=null;render()}},4000)}}
});
$('#photoX').onclick=()=>$('#photoDlg').close();
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
fabState();render();
}
