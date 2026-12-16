(() => {
'use strict';
const $ = id => document.getElementById(id);
const key = 'canvas-pocket-cache-v1';
let canvas = null, meta = {}, token = '', installPrompt = null;
const defaultColors = ['#718aa8','#469484','#be8f4d','#8773a8','#6f9e75'];
const obsidianColors = {'1':'#ed7785','2':'#e9a46b','3':'#e9cb69','4':'#7abd8c','5':'#77b5d7','6':'#a993e4'};
function clean(text){return String(text || '').replace(/^\s*#{1,6}\s+/gm,'').replace(/^\s*[-*]\s+\[[ xX]\]\s*/gm,'').replace(/\*\*|__|\x60/g,'').trim();}
function el(tag,klass,txt){const e=document.createElement(tag);if(klass)e.className=klass;if(txt!==undefined)e.textContent=txt;return e;}
function validate(d){if(!d||!Array.isArray(d.nodes)||!Array.isArray(d.edges))throw new Error('Not a valid Obsidian Canvas file.');if(d.nodes.length>10000)throw new Error('Canvas is too large for this viewer.');return d;}
function color(n,i){const c=String(n.color||'');return /^#[0-9a-f]{6}$/i.test(c)?c:obsidianColors[c]||defaultColors[i%defaultColors.length];}
function groups(d){const all=d.nodes.filter(n=>n.type==='group').sort((a,b)=>a.x-b.x || a.y-b.y);return all.map((g,i)=>{const inside=d.nodes.filter(n=>n.type==='text'&&n.x+n.width/2>=g.x&&n.x+n.width/2<=g.x+g.width&&n.y+n.height/2>=g.y&&n.y+n.height/2<=g.y+g.height).sort((a,b)=>a.y-b.y||a.x-b.x);const hints=inside.filter(n=>/^hint[-_]/i.test(n.id));return {id:g.id,label:g.label||'Column '+(i+1),color:color(g,i),hint:hints.map(n=>clean(n.text)).join('\n'),cards:inside.filter(n=>!/^hint[-_]/i.test(n.id))};});}
function render(){
 if(!canvas){$('board').hidden=true;$('laneNav').hidden=true;$('empty').hidden=false;$('openCount').textContent='—';$('doneCount').textContent='—';$('lastSync').textContent='No board loaded';$('footerSource').textContent='Local device only';$('boardName').textContent='Personal Kanban';$('boardSubtitle').textContent='Your tasks, wherever you are.';return;}
 const lanes=groups(canvas);if(!lanes.length){showNotice('No group columns were found in this Canvas.','error');}
 const heading=canvas.nodes.find(n=>n.type==='text'&&/heading|title/i.test(n.id));const headingLines=heading?clean(heading.text).split('\n').filter(s=>s.trim()):[];
 $('boardName').textContent=(headingLines[0]||'Personal Kanban').replace(/\bbacklog\b/ig,'Kanban');$('boardSubtitle').textContent=headingLines.slice(1).join(' · ')||'Your tasks, wherever you are.';
 const done=lanes.filter(l=>/^(done|completed|complete|closed)$/i.test(l.label.trim())).reduce((s,l)=>s+l.cards.length,0);
 const total=lanes.reduce((s,l)=>s+l.cards.length,0);$('openCount').textContent=String(total-done);$('doneCount').textContent=String(done);
 $('empty').hidden=true;$('board').hidden=false;$('laneNav').hidden=false;
 const q=$('searchInput').value.trim().toLowerCase();
 const lastDate=meta.at?new Date(meta.at):null;
 $('lastSync').textContent=lastDate?'Loaded '+lastDate.toLocaleString():'Board loaded';$('footerSource').textContent=meta.kind==='github'?'Private GitHub copy':'Imported Canvas';
 $('board').replaceChildren();$('laneNav').replaceChildren();
 for(const lane of lanes){
 const laneEl=el('section','lane');laneEl.style.setProperty('--lane',lane.color);laneEl.setAttribute('aria-label',lane.label);
 const filtered=lane.cards.filter(n=>!q||String(n.text||'').toLowerCase().includes(q));
 const label=el('div','lane-label');label.append(el('h2','',lane.label),el('b','',String(filtered.length)));
 const head=el('div','lane-head');head.append(label);if(lane.hint)head.append(el('p','hint',lane.hint));laneEl.append(head);
 const list=el('div','cards');if(!filtered.length)list.append(el('div','lane-empty',q?'No matching tasks':'Nothing here yet'));
 for(const n of filtered){const text=clean(n.text);let lines=text.split('\n');const title=lines.shift()||'Untitled task';const card=el('article','task');card.append(el('h3','',title));const rest=lines.join('\n').trim();if(rest)card.append(el('p','',rest));list.append(card);}
 laneEl.append(list);$('board').append(laneEl);
 const btn=el('button','',lane.label+' · '+filtered.length);btn.style.setProperty('--lane',lane.color);btn.prepend(el('i'));btn.addEventListener('click',()=>laneEl.scrollIntoView({behavior:'smooth',block:'nearest',inline:'start'}));$('laneNav').append(btn);
 }
}
function showNotice(message,kind=''){const n=$('notice');n.hidden=!message;n.textContent=message;n.className='notice '+kind;}
function setFeedback(message,error=false){$('sourceFeedback').textContent=message;$('sourceFeedback').className='feedback'+(error?' error':'');}
function cache(d,m){canvas=validate(d);meta={...m,at:new Date().toISOString()};try{localStorage.setItem(key,JSON.stringify({canvas,meta}));showNotice('');}catch{showNotice('Device storage is unavailable. This copy will not persist offline.','error');}render();}
function readCache(){try{const raw=localStorage.getItem(key);if(raw){const saved=JSON.parse(raw);canvas=validate(saved.canvas);meta=saved.meta||{};}}catch{showNotice('The cached board could not be opened. Load a fresh copy.','error');}}
function network(){const online=navigator.onLine;$('netStatus').classList.toggle('offline',!online);$('netStatus').lastChild.textContent=online?' Online':' Offline';$('refreshBtn').disabled=!online;}
const defaultRepo='cryogenized-spec/personal-backlog', defaultPath='Personal Backlog.canvas';
function showSourceName(){$('sourceRepository').textContent=$('repoInput').value.trim()||defaultRepo;}
function openSettings(){$('repoInput').value=meta.repo||defaultRepo;$('pathInput').value=meta.path||defaultPath;showSourceName();$('tokenInput').value='';setFeedback('');$('settings').showModal();}
$('repoInput').addEventListener('input',showSourceName);
async function loadRemote(repo,path,auth){
 if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo))throw new Error('Enter a repository as owner/name.');
 if(!path||path.split('/').some(s=>!s||s==='..'||s==='.'))throw new Error('Enter a valid Canvas file path.');
 if(!auth)throw new Error('Enter your GitHub access token.');
 const endpoint='https://api.github.com/repos/'+repo.split('/').map(encodeURIComponent).join('/')+'/contents/'+path.split('/').map(encodeURIComponent).join('/');
 const r=await fetch(endpoint,{headers:{Accept:'application/vnd.github.raw+json',Authorization:'Bearer '+auth,'X-GitHub-Api-Version':'2022-11-28'},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
 if(!r.ok)throw new Error(r.status===404?'Repository or file not found, or access was not granted.':'GitHub returned HTTP '+r.status+'. Check token access and try again.');
 const d=validate(await r.json());cache(d,{kind:'github',repo,path});token=auth;$('refreshBtn').hidden=false;
}
$('settingsBtn').addEventListener('click',openSettings);$('emptyConnect').addEventListener('click',openSettings);
$('searchInput').addEventListener('input',render);
$('connectBtn').addEventListener('click',async()=>{const b=$('connectBtn');b.disabled=true;setFeedback('Loading from GitHub…');try{await loadRemote($('repoInput').value.trim(),$('pathInput').value.trim(),$('tokenInput').value.trim());$('tokenInput').value='';$('settings').close();}catch(e){setFeedback(e.message,true);}finally{b.disabled=false;}});
$('refreshBtn').addEventListener('click',async()=>{if(!token){openSettings();return;}const b=$('refreshBtn');b.disabled=true;try{await loadRemote(meta.repo,meta.path,token);}catch(e){showNotice(e.message+' Your cached board is unchanged.','error');}finally{b.disabled=false;}});
$('fileInput').addEventListener('change',async()=>{const f=$('fileInput').files[0];if(!f)return;try{if(f.size>10000000)throw new Error('Canvas file is too large.');cache(validate(JSON.parse(await f.text())),{kind:'file',name:f.name});token='';$('refreshBtn').hidden=true;$('tokenInput').value='';$('settings').close();}catch(e){setFeedback(e.message,true);}finally{$('fileInput').value='';}});
$('clearBtn').addEventListener('click',()=>{try{localStorage.removeItem(key);}catch{}canvas=null;meta={};token='';$('tokenInput').value='';$('repoInput').value=defaultRepo;$('pathInput').value=defaultPath;showSourceName();$('refreshBtn').hidden=true;showNotice('');render();$('settings').close();});
window.addEventListener('online',network);window.addEventListener('offline',network);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('installBtn').hidden=false;});
$('installBtn').addEventListener('click',async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$('installBtn').hidden=true;}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>showNotice('Offline app installation is unavailable in this browser.','error'));
readCache();network();render();if(meta.kind==='github')$('refreshBtn').hidden=false;
})();
