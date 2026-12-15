// Kopierer web-appen til www/ som Capacitor pakker ind i den native app.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),out=path.join(root,'www');
const items=['index.html','app.js','jagttider.js','schweiss.js','skud.js','fugle.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','vendor','fugle','privatliv.html'];
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
for(const i of items){const s=path.join(root,i);if(fs.existsSync(s))fs.cpSync(s,path.join(out,i),{recursive:true})}
console.log('www klar');
