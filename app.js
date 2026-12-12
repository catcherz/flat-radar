const $=s=>document.querySelector(s)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
const paths=['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z','M21 11a9 9 0 0 1-12 9l-6 1 1-6A9 9 0 1 1 21 11Z','M3 6h18v4H3zM5 10v11h14V10M10 14h4']
const labels=['Active','Saved','Contacted','Archive','Messaged','Called','Suitable','Not suitable','Unreviewed','To validate','Budget review','Previous 1-bed']
paths.push(paths[2],'M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4Q5 22 3 4Z','M4 12l5 5L20 6','M6 6l12 12M18 6 6 18','M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l3 2')
paths.push(paths[8],paths[8],paths[3])
const fields={parking:{'':'Unknown',yes:'Available',included:'Included',extra:'Extra cost',no:'No parking'},furniture:{'':'Unknown',yes:'Furnished',partial:'Partly furnished',no:'Unfurnished'}}
function options(key,current,filter=false){
 const name=key==='parking'?'Parking':'Furniture'
 return (filter?'<option value="">'+name+'</option>':'')+Object.entries(fields[key]).map(([v,label])=>'<option value="'+(filter&&!v?'unknown':v)+'" '+(!filter&&v===current?'selected':'')+'>'+label+'</option>').join('')
}
for(const k of Object.keys(fields))$('#'+k).innerHTML=options(k,'',true)
const cities=['Oviedo','Gijón']
const sites=['Idealista','Fotocasa']
const source=x=>sites[+x.url.includes('fotocasa.es/')]
const extension=!!globalThis.chrome?.storage?.local
const links=['oviedo','gijon'].map((c,i)=>'<div class="row"><b>'+cities[i]+'</b></div><div class="row"><a target="_blank" rel="noreferrer" href="https://www.idealista.com/alquiler-viviendas/'+c+'-asturias/con-precio-hasta_1100,de-dos-dormitorios,de-tres-dormitorios,de-cuatro-cinco-habitaciones-o-mas/">Idealista ↗</a><a target="_blank" rel="noreferrer" href="https://www.fotocasa.es/es/alquiler/viviendas/'+c+'/todas-las-zonas/l?minRooms=2&amp;maxPrice=1100">Fotocasa ↗</a></div>').join('')
$('#links').innerHTML=$('#searches').innerHTML=links
$('#price').innerHTML='<option value="1100">Any rent</option>'+[1050,1000,950,900,850,800,750,700,650,600].map(p=>'<option value="'+p+'">Up to €'+p+'</option>').join('')
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
let tab=0,all=[],selected='',db
const record=()=>all.find(x=>x.url===selected)
const validPhone=v=>typeof v==='string'&&/^\+?\d{7,15}$/.test(v)
const validImage=v=>typeof v==='string'&&/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(v)
const validURL=v=>/^https:\/\/www\.(idealista\.com\/inmueble\/\d+\/|fotocasa\.es\/(?:es\/alquiler\/vivienda|en\/rental\/home)\/(oviedo|gijon)\/[^/?#]+\/\d+\/d)$/.test(v)
function check(x){
 if(typeof x.url!=='string'||!validURL(x.url)||![-1,0,1].includes(x.c)||typeof x.title!=='string'||!Number.isInteger(x.rooms)||x.rooms<0||!Number.isFinite(x.price)||x.price<0||x.price>1100||!Number.isFinite(x.area)||!/^\d{4}-\d\d-\d\d$/.test(x.seen))throw Error('Invalid rental data')
 return x
}
function enrich(x){
 const info=classify([x.title,x.tag,x.terms,x.url.includes('fotocasa')?x.url.split('/').at(-3):''].join(' '))
 x.reasons=[...new Set([...(x.reasons||[]),...info.reasons])]
 if(x.limited&&!x.reasons.length)x.reasons.push('Restricted rental period')
 x.limited=!!x.reasons.length
 if(!x.reviewed&&x.limited)x.fit='no'
 x.parking=x.parking??info.parking
 x.furniture=x.furniture??info.furniture
 x.images=[...new Set([...(x.images||[]),...(portalImages[x.url]||[])])].filter(photoURL).slice(0,8)
 return x
}
function fresh(x,old={}){
 check(x)
 const prices=[...(old.prices||[])]
 if(old.price&&old.price!==x.price&&x.price)prices.push({price:old.price,date:old.seen})
 const phones=(x.portalPhones||[]).filter(validPhone).filter(p=>!old.ignored?.includes(p))
 return enrich({...x,prices:prices.slice(-30),firstSeen:old.firstSeen||old.seen||x.seen,images:[...(x.images||[]),...(old.images||[])],terms:x.terms??old.terms,
  parking:old.manualParking?old.parking:x.parking||old.parking,manualParking:old.manualParking,
  furniture:old.manualFurniture?old.furniture:x.furniture||old.furniture,manualFurniture:old.manualFurniture,
  reviewed:old.reviewed,flag:old.flag||{},fit:old.reviewed?old.fit:'',phones:[...new Set([...(old.phones||[]),...phones])],ignored:old.ignored||[],photos:old.photos||[],comments:old.comments||[]})
}
function openDB(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('flat-radar-v2',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('rentals',{keyPath:'url'})
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
}
function update(fn){
 if(cloud.active)return cloud.update(fn)
 return localUpdate(fn)
}
function localUpdate(fn){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('rentals','readwrite'),store=tx.objectStore('rentals'),q=store.getAll()
  let rows,problem
  q.onsuccess=()=>{
   try{
    const map=new Map(q.result.map(x=>[x.url,x]))
    fn(map,x=>{map.set(x.url,x);store.put(x)})
    rows=[...map.values()]
   }catch(e){problem=e;tx.abort()}
  }
  tx.onabort=()=>reject(problem||tx.error)
  tx.oncomplete=()=>{if(!cloud.active)all=rows;resolve()}
 }).then(()=>{render();if($('#detail').open)detail()})
}
function change(url,fn){
 return update((map,put)=>{const x=map.get(url);fn(x);put(x)})
}
function fail(e){
 const msg='Could not save or load data. '+e.message
 $('#notice').textContent=msg
 $('#feedback').textContent=msg
 $('#importer [role=status]').textContent=msg
}
window.addEventListener('unhandledrejection',e=>fail(e.reason))
function outside(x){
 return [x.rooms===1?'1 bedroom':'',x.price>1000?'€'+(x.price-1000)+' over budget':''].filter(Boolean).join(' · ')
}
function needsReview(x){return x.rooms!==1&&!x.fit&&x.price>1000}
function matches(x,i){
 const f=x.flag
 if(i===11)return x.rooms===1
 if(x.rooms===1)return false
 if(i===3)return !!f[3]
 if(f[3])return false
 if(i===2)return f[2]||f[4]||f[5]
 if(i===10)return needsReview(x)
 if(i===8&&needsReview(x))return false
 if(i===9)return x.limited&&!x.reviewed
 if(i>=6)return x.fit===['yes','no',''][i-6]
 return i?f[i]:x.fit!=='no'&&!needsReview(x)
}
function render(){
 $('#scopeHint').hidden=tab!==10
 $('nav').innerHTML=[0,10,9,7,6,1,2,4,5,8,3,11].filter(i=>i!==11||all.some(x=>x.rooms===1)).map(i=>'<button data-tab="'+i+'" class="'+(tab===i?'active':'')+'">'+icon(paths[i])+labels[i]+'<span>'+all.filter(x=>matches(x,i)).length+'</span></button>').join('')
 const latest=all.map(x=>x.seen).sort().pop()
 $('#date').textContent='Last import · '+latest.split('-').reverse().join('.')+(cloud.active?' · Shared workspace':' · Local database')+(extension?' · Chrome':'')
 const rows=all.filter(x=>matches(x,tab)&&Object.keys(fields).every(k=>!$('#'+k).value||$('#'+k).value===(x[k]||'unknown'))&&($('#city').value===''||x.c===+$('#city').value)&&(tab===11||x.rooms>=+$('#rooms').value||(!x.rooms&&+$('#rooms').value<=2))&&x.price<=+$('#price').value&&(!$('#source').value||source(x)===$('#source').value)&&(!$('#limit').checked||!x.limited)&&norm([x.title,x.zone,cities[x.c],...x.phones,...x.comments.map(n=>n.text)].join(' ')).includes(norm($('#q').value.trim())))
 rows.sort([(a,b)=>b.seen.localeCompare(a.seen)||listings.findIndex(v=>v.url===a.url)-listings.findIndex(v=>v.url===b.url),(a,b)=>a.price-b.price,(a,b)=>b.area-a.area][$('#sort').selectedIndex])
 $('#count').textContent=rows.length+' '+(rows.length===1?'rental':'rentals')
 $('#grid').innerHTML=rows.map(x=>{
 const s=source(x)
 const recent=x.firstSeen&&Date.now()-Date.parse(x.firstSeen+'T00:00:00Z')<48*3600000&&Date.now()>=Date.parse(x.firstSeen+'T00:00:00Z')&&!listings.some(seed=>seed.url===x.url)
 const button=(i,title,label)=>'<button aria-label="'+title+'" title="'+title+'" aria-pressed="'+!!x.flag[i]+'" class="'+(x.flag[i]?'active':'')+'" data-flag="'+i+'">'+(label||icon(paths[i]))+'</button>'
 return `<article data-url="${esc(x.url)}">
 ${x.photos.length||x.images.length?'<img loading="lazy" referrerpolicy="no-referrer" class="cover" alt="View rental photos" src="'+esc(x.photos[0]||x.images[0])+'">':''}<div class="row spread"><strong class="price">${x.price?'€'+x.price:'Rent unknown'} <small>/ month</small></strong><span class="badge ${s[0].toLowerCase()}">${s}</span></div>
 <div><h2>${esc(x.title)}</h2><p>${cities[x.c]||'City unknown'}${x.zone?' · '+esc(x.zone):''}</p></div>
 <div class="facts">${recent?'<span class="badge i">NEW</span>':''}<span>${icon('M2 19V6M2 16h20v3M2 12h20v4M5 12V8h6v4')}${x.rooms?x.rooms+(x.rooms===1?' bed':' beds'):'Beds unknown'}</span>
 ${x.area?'<span>'+icon('M3 3h18v18H3zM3 12h8V3M15 15h6')+x.area+' m²</span>':''}
 ${x.tag?'<span class="tag '+(x.limited?'warn':'')+'">'+esc(x.tag)+'</span>':''}</div>
 ${x.photos.length||x.phones.length||x.comments.length?'<div class="quick">'+(x.photos.length?'<button class="preview" data-detail><img alt="View photos" src="'+x.photos[0]+'"></button>':'')+(x.phones.length?phoneLink(x.phones[0]):'')+(x.comments.length?'<span>'+esc(x.comments.at(-1).text.slice(0,90))+'</span>':'')+'</div>':''}
 ${x.prices?.length?'<small>Previous rent · €'+esc(x.prices.at(-1).price)+'</small>':''}
 <div class="amenities">${Object.keys(fields).map(k=>'<label>'+(k==='parking'?'Parking':'Furniture')+'<select data-field="'+k+'">'+options(k,x[k])+'</select></label>').join('')}</div>
 ${outside(x)?'<div class="row spread review"><span>'+outside(x)+'</span>'+(needsReview(x)?'<button data-validate>Review</button>':'')+'</div>':''}
 ${x.limited&&!x.reviewed?'<div class="row spread review"><span>Auto · '+esc(x.reasons.join(' · '))+'</span><button data-validate>Validate</button></div>':''}
 <div class="controls">${button(4,'Messaged','Messaged')}${button(5,'Called','Called')}${x.flag[2]?button(2,'Clear old contact mark','Contacted ×'):''}
 <select aria-label="Suitability" class="${x.fit}">${[['','Unreviewed'],['yes','Suitable'],['no','Not suitable']].map(([v,l])=>'<option value="'+v+'" '+(v===x.fit?'selected':'')+'>'+l+'</option>').join('')}</select></div>
 <footer>${button(1,x.flag[1]?'Unsave':'Save')}${button(3,x.flag[3]?'Restore':'Archive')}<button data-detail title="Comments, photos and phone numbers">Details · ${x.comments.length}</button><a class="go" href="${esc(x.url)}" target="_blank" rel="noreferrer">Open ↗</a></footer></article>`
 }).join('')||'<div class="empty">No matching rentals. Try another filter or list.</div>'
}
$('nav').onclick=e=>{let b=e.target.closest('button');if(b){tab=+b.dataset.tab
 if(tab===10){$('#price').value='1100';$('#rooms').value='2'}
 render()}}
$('#grid').onchange=e=>change(e.target.closest('article').dataset.url,x=>{
 const k=e.target.dataset.field
 if(k){x[k]=e.target.value;x[k==='parking'?'manualParking':'manualFurniture']=true}
 else{x.fit=e.target.value;x.reviewed=true}
})
document.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.hidden=true},true)
$('#grid').onclick=e=>{
 const b=e.target.closest('button,.cover')
 if(!b)return
 const url=b.closest('article').dataset.url,i=b.dataset.flag
 if(i)return change(url,x=>x.flag[i]=!x.flag[i])
 selected=url
 $('#photoState').textContent=''
 $('#comment').value=$('#phone').value=$('#feedback').textContent=''
 detail()
 $('#detail').showModal()
 $('#detail').scrollTop=0
}
document.querySelectorAll('.tools select,.tools input,#limit,#sort').forEach(el=>el.oninput=render)
const phoneLink=p=>'<a href="tel:'+p+'">'+p+'</a>'
function detail(){
 const x=record()
 $('#name').textContent=x.title
 $('#summary').innerHTML='<p>'+[cities[x.c],x.price?'€'+x.price+' / month':'',x.rooms?x.rooms+(x.rooms===1?' bedroom':' bedrooms'):''].filter(Boolean).join(' · ')+'</p>'
 if(Array.isArray(x.prices)&&x.prices.length)$('#summary').innerHTML+='<p>Rent history · '+x.prices.map(p=>esc(p.date)+' €'+esc(p.price)).join(' → ')+' → €'+x.price+'</p>'
 $('#validation').innerHTML=needsReview(x)?'<b>'+outside(x)+'</b><p>Outside the main search. Include this rental?</p><div class="row spread"><a target="_blank" rel="noreferrer" href="'+esc(x.url)+'">Check listing ↗</a><button data-decision="no">Not suitable</button><button data-decision="yes">Suitable</button></div>':x.limited?'<b>'+esc(x.reasons.join(' · '))+'</b><p>'+esc(x.terms||x.tag||'Check the original terms.')+'</p><div class="row spread"><a target="_blank" rel="noreferrer" href="'+esc(x.url)+'">Check listing ↗</a>'+(x.reviewed?'Reviewed':'<button data-decision="no">Confirm rejection</button><button data-decision="yes">Suitable</button>')+'</div>':''
 $('#remote').innerHTML=x.images.length?'<div class="row">'+x.images.map((url,i)=>'<img referrerpolicy="no-referrer" data-photo="'+i+'" src="'+esc(url)+'" alt="Portal photo '+(i+1)+'">').join('')+'</div><button id="copyPhotos">Copy portal photos</button>':'<button id="copyPhotos">Look for portal photos</button>'
 $('#numbers').innerHTML=x.phones.map((p,i)=>'<div class="row spread">'+phoneLink(p)+'<button data-index="'+i+'">Remove</button></div>').join('')
 $('#gallery').innerHTML=x.photos.map((v,i)=>'<div><button data-show="'+i+'"><img alt="Photo '+(i+1)+'" src="'+v+'"></button><button data-remove="'+i+'">Remove</button></div>').join('')
 $('#history').innerHTML=x.comments.map((n,i)=>'<section><div class="row spread"><small>'+new Date(n.time).toLocaleString('en-GB')+'</small><button data-index="'+i+'" aria-label="Delete comment">Delete</button></div><p>'+esc(n.text)+'</p></section>').reverse().join('')
}
$('#done').onclick=()=>$('#detail').close()
$('#commentForm').onsubmit=async e=>{
 e.preventDefault()
 const text=$('#comment').value.trim(),url=selected
 if(!text)return
 const comment={text,time:Date.now()}
 if(cloud.active)await cloud.update((map,put)=>{
  const x=map.get(url)
  if(!x.comments.some(n=>n.time===comment.time&&n.text===text))x.comments.push(comment)
  put(x)
 },true)
 else await change(url,x=>x.comments.push(comment))
 if(url===selected&&$('#comment').value.trim()===text)$('#comment').value=''
}
$('#history').onclick=e=>{
 const i=e.target.dataset.index
 if(i!==undefined&&confirm('Delete this comment?'))change(selected,x=>x.comments.splice(+i,1))
}
$('#phoneForm').onsubmit=async e=>{
 e.preventDefault()
 const p=$('#phone').value.replace(/[ ().-]/g,'')
 if(!validPhone(p))return alert('Enter 7–15 digits, optionally starting with +.')
 await change(selected,x=>{if(!x.phones.includes(p))x.phones.push(p)})
 $('#phone').value=''
}
$('#numbers').onclick=e=>{
 const i=e.target.dataset.index
 if(i!==undefined)change(selected,x=>x.ignored.push(...x.phones.splice(+i,1)))
}
$('#upload').onclick=()=>$('#photos').click()
function readPhoto(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onerror=()=>reject(reader.error)
  reader.onload=()=>validImage(reader.result)?resolve(reader.result):reject(Error('Use JPEG, PNG or WebP.'))
  reader.readAsDataURL(file)
 })
}
$('#photos').onchange=async e=>{
 const files=[...e.target.files],url=selected
 e.target.value=''
 if(files.some(f=>f.size>10*1024*1024))return alert('Choose photos up to 10 MB each.')
 const photos=await Promise.all(files.map(readPhoto))
 await change(url,x=>x.photos.push(...photos))
}
$('#gallery').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.show!==undefined){
  $('#large').hidden=false;$('#large').src=record().photos[+b.dataset.show]
  $('#viewer').showModal()
 }else if(confirm('Remove this photo?'))change(selected,x=>x.photos.splice(+b.dataset.remove,1))
}
$('#closePhoto').onclick=()=>$('#viewer').close()
$('#viewer').onclose=()=>$('#large').removeAttribute('src')
$('#add').onclick=()=>{$('#importer [role=status]').textContent='';$('#importer').showModal();$('#importer textarea').focus()}
$('#close').onclick=()=>$('#importer').close()
function matching(map,url){
 return map.get(url)||[...map.values()].find(x=>rentalKey(x.url)===rentalKey(url))
}
function upsert(map,put,x){
 const old=matching(map,x.url)
 if(x.rooms===1&&!old)return
 put(fresh(old?{...x,url:old.url}:x,old))
}
function merge(rows){
 return update((map,put)=>{for(const x of rows)upsert(map,put,x)})
}
$('#importer textarea').onpaste=async e=>{
 e.preventDefault()
 const t=document.createElement('template')
 t.innerHTML=e.clipboardData.getData('text/html')
 const rows=parseListings(t.content)
 await merge(rows)
 $('#importer [role=status]').textContent=rows.length?'Added or updated '+rows.length+' rentals. Budget review: '+all.filter(x=>matches(x,10)).length+'.':'No matches. Copy formatted results including links, rent and bedrooms.'
}
$('#backup').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify({version:2,rows:all})],{type:'application/json'}))
 link.download='flat-radar-'+new Date().toISOString().slice(0,10)+'.json'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function validateBackup(data){
 if(data.version!==2||!Array.isArray(data.rows))throw Error('Invalid backup')
 for(const x of data.rows){
  check(x)
  if(typeof x.title!=='string'||(x.images&&!Array.isArray(x.images))||(x.reasons&&!Array.isArray(x.reasons))||!['yes','no',''].includes(x.fit)||!x.flag||!x.phones.every(validPhone)||!x.ignored.every(validPhone)||!x.photos.every(validImage)||!x.comments.every(n=>typeof n.text==='string'&&Number.isFinite(n.time)))throw Error('Invalid details')
 }
 return data.rows.map(x=>enrich({...x,reviewed:x.reviewed??!!x.fit}))
}
function mergeShared(current,incoming){
 if(!current)return incoming
 const x=structuredClone(current)
 const notes=new Map([...x.comments,...incoming.comments].map(n=>[JSON.stringify([n.time,n.text]),n]))
 x.comments=[...notes.values()].sort((a,b)=>a.time-b.time)
 for(const k of ['photos','phones','images'])x[k]=[...new Set([...x[k],...(incoming[k]||[])])]
 x.phones=x.phones.filter(p=>!x.ignored.includes(p))
 for(const k of [1,2,3,4,5])if(x.flag[k]===undefined&&incoming.flag[k])x.flag[k]=true
 if(!x.reviewed&&incoming.reviewed){x.reviewed=true;x.fit=incoming.fit}
 for(const [k,manual] of [['parking','manualParking'],['furniture','manualFurniture']]){
  if(!x[manual]&&incoming[manual]){x[k]=incoming[k];x[manual]=true}
 }
 return x
}
$('#restore').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 const rows=validateBackup(JSON.parse(await file.text()))
 if(cloud.active){
  if(confirm('Merge '+rows.length+' rentals into the shared collection? Both members will see the imported data. Existing shared decisions take priority.'))await update((map,put)=>rows.forEach(x=>put(mergeShared(matching(map,x.url),x))))
  return
 }
 if(confirm('Restore '+rows.length+' rentals? Matching records, including comments and photos, will be replaced. Other rentals will stay.'))await update((map,put)=>rows.forEach(put))
}
async function start(){
 db=await openDB()
 const flags=JSON.parse(localStorage.getItem('flatFlags')||'{}')
 const extra=extension?await chrome.storage.local.get(null):JSON.parse(localStorage.getItem('flatExtra')||'{}')
 await update((map,put)=>{
  for(const x of map.values())if(!x.reasons||!x.images)put(enrich({...x,reviewed:x.reviewed??!!x.fit}))
  for(const x of [...listings,...Object.values(extra)]){
   if(x.rooms===1&&!matching(map,x.url))continue
   if(!map.has(x.url)&&matching(map,x.url))upsert(map,put,x)
   else if(!map.has(x.url))put(fresh(extra[x.url]||x,{flag:flags[x.url]}))
   else if(extra[x.url]===x&&x.seen===map.get(x.url).seen&&x.portalPhones?.length)put(fresh(x,map.get(x.url)))
   else if(extra[x.url]===x&&x.seen>map.get(x.url).seen)put(fresh(x,map.get(x.url)))
  }
 })
 if(extension)chrome.storage.onChanged.addListener(async changes=>{
  const rows=Object.values(changes).map(c=>c.newValue).filter(x=>x&&x.rooms>=2&&validURL(x.url))
  if(!rows.length)return
  await localUpdate((map,put)=>rows.forEach(x=>upsert(map,put,x)))
  if(cloud.active&&$('#autoCollect').checked)await cloud.update((map,put)=>{
   for(const x of rows)if(!matching(map,x.url))upsert(map,put,x)
  },true)
 })
 window.addEventListener('focus',()=>{if(!document.querySelector('dialog[open]'))update(()=>{})})
}
$('#validation').onclick=async e=>{
 const decision=e.target.dataset.decision
 if(!decision)return
 await change(selected,x=>{x.fit=decision;x.reviewed=true})
 $('#detail').close()
}
function canonical(value){
 const u=new URL(value)
 if(!/^https?:$/.test(u.protocol)||!/^((www|m)\.)?(idealista\.com|fotocasa\.es)$/.test(u.hostname))throw Error('Use an Idealista or Fotocasa rental link.')
 const ideal=u.hostname.endsWith('idealista.com')
 const path=u.pathname.replace(/^\/(?:en|fr|de|it|pt|ru)\/inmueble\//,'/inmueble/').replace(/\/?$/,ideal?'/':'')
 const url='https://www.'+(ideal?'idealista.com':'fotocasa.es')+path
 if(!validURL(url))throw Error('Paste a direct Idealista listing or a Fotocasa rental in Oviedo or Gijón.')
 return url
}
async function portalPage(url){
 if(!validURL(url))throw Error('Unsupported address')
 const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)})
 if(!res.ok)throw Error('Portal unavailable')
 const template=document.createElement('template')
 template.innerHTML=await res.text()
 const root=template.content
 const terms=root.querySelector('meta[name="description"]')?.content||''
 return {images:pictures(root),terms,title:root.querySelector('h1')?.textContent.trim().slice(0,160)}
}
function openLink(x){
 $('#linkForm').reset()
 $('#address').readOnly=!!x
 $('#address').value=x?.url||''
 $('#street').value=x?.title||''
 $('#town').value=cities[x?.c]?x.c:''
 $('#cost').value=x?.price||''
 $('#beds').min=x?.rooms===1?'1':'2'
 $('#beds').value=x?.rooms||''
 $('#size').value=x?.area||''
 $('#terms').value=x?.terms||''
 $('#linkDialog h2').textContent=x?'Edit rental':'Add a rental'
 $('#linkForm [role=status]').textContent=''
 $('#linkDialog').showModal()
}
$('#addLink').onclick=()=>openLink()
$('#editLink').onclick=()=>openLink(record())
$('#cancelLink').onclick=()=>$('#linkDialog').close()
$('#linkForm').onsubmit=async e=>{
 e.preventDefault()
 const status=$('#linkForm [role=status]')
 try{
  if(+$('#beds').value===1&&!$('#address').readOnly)throw Error('Choose at least two bedrooms.')
  const url=canonical($('#address').value.trim())
  const prior=all.find(x=>rentalKey(x.url)===rentalKey(url))
  if(prior&&!$('#address').readOnly){
   $('#linkDialog').close()
   openLink(prior)
   status.textContent='Already saved. You can edit the existing listing.'
   return
  }
  $('#saveLink').disabled=true
  status.textContent='Checking public listing details…'
  const page=prior||await portalPage(url).catch(()=>({}))
  if(!$('#linkDialog').open)return
  const terms=$('#terms').value.trim()||page.terms||''
  const title=$('#street').value.trim()||page.title||source({url})+' #'+url.match(/\d+(?=\/(?:d)?$)/)[0]
  const c=$('#town').value!==''?+$('#town').value:url.includes('/oviedo/')?0:url.includes('/gijon/')?1:-1
  const row={...prior,url,title,c,terms,images:page.images||[],price:+$('#cost').value,rooms:+$('#beds').value,area:+$('#size').value,seen:new Date().toLocaleDateString('sv-SE'),...classify(terms+' '+title)}
  if(prior?.limited&&!row.reasons.length)row.reasons=prior.reasons
  if(!row.parking)delete row.parking
  if(!row.furniture)delete row.furniture
  await merge([row])
  $('#linkDialog').close()
  if(prior&&prior.rooms===1&&row.rooms!==1){tab=0;render()}
  if(!prior){
   selected=url
   const x=record()
   tab=x.fit==='no'?9:needsReview(x)?10:0
   for(const el of document.querySelectorAll('.tools select,#sort'))el.selectedIndex=0
   $('#q').value=''
   $('#limit').checked=false
   render()
   $('#comment').value=$('#phone').value=''
   $('#photoState').textContent=x.images.length?'':'No portal photos available. Add photos manually or paste a copied image.'
   detail()
   $('#detail').showModal()
  }
 }catch(err){status.textContent=err.message}
 finally{$('#saveLink').disabled=false}
}
$('#remote').onclick=async e=>{
 const x=record()
 if(e.target.dataset.photo!==undefined){
  $('#large').hidden=false
  $('#large').src=x.images[+e.target.dataset.photo]
  $('#viewer').showModal()
  return
 }
 if(e.target.id!=='copyPhotos')return
 e.target.disabled=true
 $('#photoState').textContent='Checking available photos…'
 const links=x.images.length?x.images:(await portalPage(x.url).catch(()=>({images:[]}))).images
 const copied=[]
 for(const link of links.filter(photoURL)){
  try{
   const res=await fetch(link,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(5000)})
   if(!res.ok)continue
   const blob=await res.blob()
   if(blob.size<=10485760)copied.push(await readPhoto(blob))
  }catch{}
 }
 await change(x.url,r=>{r.images=links;r.photos=[...new Set([...r.photos,...copied])]})
 if(selected===x.url)$('#photoState').textContent=copied.length?'Photos copied or already saved · '+copied.length:'Could not copy photos from this portal. Paste a copied image here or use Add photos.'
}
$('#detail').addEventListener('paste',async e=>{
 const files=[...e.clipboardData.files].filter(f=>f.type.startsWith('image/'))
 if(!files.length)return
 e.preventDefault()
 const url=selected
 if(files.some(f=>f.size>10485760))return alert('Choose photos up to 10 MB each.')
 const photos=await Promise.all(files.map(readPhoto))
 await change(url,x=>x.photos.push(...photos))
})

start().then(()=>cloud.init()).catch(e=>{
 all=listings.map(x=>fresh(x))
 render()
 $('#notice').textContent='Read-only preview. Local database unavailable. Open in a regular Chrome window with storage enabled. '+e.message
})
