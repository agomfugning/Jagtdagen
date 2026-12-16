// Fanen "Fugle": BirdNET-genkendelse af fuglestemmer via mikrofonen.
{
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.PATH_PREFIX='fugle/';
let det=null,ac=null,stream=null,node=null,listening=false,wake=null;
let log={};try{log=JSON.parse(localStorage.getItem('fugleLog')||'{}')}catch(e){}
const saveLog=()=>{try{localStorage.setItem('fugleLog',JSON.stringify(log))}catch(e){}};
const status=t=>$('#fgStatus').textContent=t;
const prog=(p)=>{const b=$('#fgProg');if(p==null){b.hidden=true;return}b.hidden=false;b.querySelector('i').style.width=Math.round(p*100)+'%'};
async function getDet(){
  if(det)return det;
  await import('./fugle/js/birdnet/detector.js');
  det=window.BirdNETDetector;
  det.onStatus=s=>{
    if(s.state==='loading'){const mb=x=>(x/1048576).toFixed(0);status(`Henter ${s.part==='geo'?'kort over arternes udbredelse':'genkendelsesmodellen'}: ${mb(s.loaded)} af ${mb(s.total)} MB`);prog(s.total?s.loaded/s.total:0)}
    else if(s.state==='ready'){prog(null)}
    else if(s.state==='error'){prog(null);status('Kunne ikke starte genkendelsen: '+s.message)}
  };
  det.onResult=({detections})=>show(detections);
  return det;
}
function geo(){
  let p=null;try{p=JSON.parse(localStorage.getItem('pos')||'null')}catch(e){}
  return p;
}
async function start(){
  $('#fgBtn').disabled=true;
  try{
    status('Beder om adgang til mikrofonen …');
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    const d=await getDet();
    status('Gør genkendelsen klar …');
    await d.load();
    await d.setLabelLang('da');
    const p=geo();
    if($('#fgGeo').checked&&p){await d.setLocation(p.lat,p.lon);d.setGeoFilter(true)}else{d.clearLocation()}
    ac=new (window.AudioContext||window.webkitAudioContext)();
    await ac.audioWorklet.addModule('fugle/js/audio-processor.js');
    const src=ac.createMediaStreamSource(stream);
    node=new AudioWorkletNode(ac,'audio-processor');
    const mute=ac.createGain();mute.gain.value=0;
    src.connect(node);node.connect(mute);mute.connect(ac.destination);
    node.port.onmessage=e=>d.push(e.data);
    d.start(ac.sampleRate);
    listening=true;
    try{wake=await navigator.wakeLock?.request('screen')}catch(e){}
    status('Lytter … hold telefonen stille og pej mod lyden.');
    $('#fgBtn').textContent='Stop lytning';
  }catch(err){
    status(err&&err.name==='NotAllowedError'?'Du har ikke givet adgang til mikrofonen. Tillad den i telefonens indstillinger for browseren.':'Kunne ikke starte: '+(err&&err.message||err));
    stop(true);
  }
  $('#fgBtn').disabled=false;
}
function stop(silent){
  listening=false;
  try{det&&det.stop()}catch(e){}
  try{node&&node.disconnect()}catch(e){}
  try{ac&&ac.close()}catch(e){}
  stream&&stream.getTracks().forEach(t=>t.stop());
  try{wake&&wake.release()}catch(e){}
  ac=node=stream=wake=null;
  $('#fgBtn').textContent='Start lytning';
  if(!silent)status('Stoppet.');
}
function show(list){
  const birds=list.filter(x=>!x.isSound);
  const now=new Date();
  for(const x of birds){
    const k=x.scientificName;const e=log[k]||(log[k]={n:x.commonNameI18n,s:k,first:now.getTime(),best:0,count:0});
    e.n=x.commonNameI18n;e.last=now.getTime();e.best=Math.max(e.best,x.confidence);e.count++;
  }
  if(birds.length)saveLog();
  const row=x=>`<div class="fg"><div class="nm">${esc(x.n)}<small>${esc(x.s)}</small></div><div class="pc">${Math.round(x.c*100)} %<div class="bar"><i style="left:0;width:${Math.round(x.c*100)}%"></i></div></div></div>`;
  $('#fgNow').innerHTML=list.length?list.map(x=>row({n:x.isSound?x.commonNameI18n+' (ikke fugl)':x.commonNameI18n,s:x.scientificName,c:x.confidence})).join(''):'<p class="note">Ingen arter lige nu.</p>';
  renderLog();
}
function renderLog(){
  const L=Object.values(log).sort((a,b)=>b.last-a.last);
  const t=ms=>new Date(ms).toLocaleTimeString('da-DK',{hour:'2-digit',minute:'2-digit'});
  $('#fgLog').innerHTML=L.length?L.map(e=>`<div class="fg"><div class="nm">${esc(e.n)}<small>${esc(e.s)}</small></div><div class="pc">${Math.round(e.best*100)} %<br><span class="note">${t(e.first)}${e.last-e.first>6e4?'–'+t(e.last):''}</span></div></div>`).join(''):'<p class="note">Arter du hører, samles her.</p>';
}
$('#fgBtn').onclick=()=>listening?stop():start();
$('#fgClear').onclick=()=>{log={};saveLog();renderLog()};
$('#fgGeo').onchange=async()=>{if(!det)return;const p=geo();if($('#fgGeo').checked&&p){await det.setLocation(p.lat,p.lon);det.setGeoFilter(true)}else det.clearLocation()};
if(!window.AudioWorkletNode||!navigator.mediaDevices){status('Din browser kan ikke optage lyd her. Prøv en nyere Safari eller Chrome.');$('#fgBtn').disabled=true}
renderLog();
}
