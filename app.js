const $=s=>document.querySelector(s)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
const paths=['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z','M21 11a9 9 0 0 1-12 9l-6 1 1-6A9 9 0 1 1 21 11Z','M3 6h18v4H3zM5 10v11h14V10M10 14h4']
const labels=['Active','Saved','Contacted','Archive','Messaged','Called','Suitable','Not suitable','Unreviewed','To validate','Budget review','Previous 1-bed']
paths.push(paths[2],'M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4Q5 22 3 4Z','M4 12l5 5L20 6','M6 6l12 12M18 6 6 18','M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l3 2')
paths.push(paths[8],paths[8],paths[3])
const fields={parking:{'':'Unknown',yes:'Available',included:'Included',extra:'Extra cost',no:'No parking'},furniture:{'':'Unknown',yes:'Furnished',partial:'Partly furnished',no:'Unfurnished'},bidet:{'':'Unknown',yes:'Yes',no:'No'}}
const fieldLabel=k=>k[0].toUpperCase()+k.slice(1)
function options(key,current,filter=false){
 const name=fieldLabel(key)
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
const validURL=v=>/^https:\/\/www\.(idealista\.com\/inmueble\/\d+\/|fotocasa\.es\/(?:es\/alquiler\/vivienda|en\/rental\/home)\/([a-z0-9-]+)\/[^/?#]+\/\d+\/d)$/.test(v)
function check(x){
 if((x.town!=null&&typeof x.town!=='string')||typeof x.url!=='string'||!validURL(x.url)||![-1,0,1].includes(x.c)||typeof x.title!=='string'||!Number.isInteger(x.rooms)||x.rooms<0||!Number.isFinite(x.price)||x.price<0||x.price>1100||!Number.isFinite(x.area)||!/^\d{4}-\d\d-\d\d$/.test(x.seen))throw Error('Invalid rental data')
 return x
}
function enrich(x){
 backfillDay(x)
 correctStudentFlag(x)
 const info=classify([x.title,x.tag,x.terms,x.url.includes('fotocasa')?x.url.split('/').at(-3):''].join(' '))
 x.reasons=[...new Set([...(x.reasons||[]),...info.reasons])]
 if(x.limited&&!x.reasons.length)x.reasons.push('Restricted rental period')
 x.limited=!!x.reasons.length
 if(!x.reviewed&&x.limited)x.fit='no'
 x.parking=x.parking??info.parking
 x.furniture=x.furniture??info.furniture
 x.bidet??=''
 x.images=[...new Set([...(x.images||[]),...(portalImages[x.url]||[])])].filter(photoURL).slice(0,8)
 return x
}
function fresh(x,old={}){
 check(x)
 if(old.manualTown&&!x.editTown)x={...x,c:old.c,town:old.town,manualTown:true}
 else if(!x.editTown&&x.c===-1&&!x.town&&old.url)x={...x,c:old.c,town:old.town}
 delete x.editTown
 const prices=[...(old.prices||[])]
 if(old.price&&old.price!==x.price&&x.price)prices.push({price:old.price,date:old.seen})
 const phones=(x.portalPhones||[]).filter(validPhone).filter(p=>!old.ignored?.includes(p))
 return enrich({...x,...mergeDates(old,x),addedAt:old.addedAt||(old.url?undefined:Date.now()),resultAt:Math.max(old.resultAt||0,x.resultAt||0),relistedFrom:old.relistedFrom||x.relistedFrom,dismissedReturn:old.dismissedReturn||x.dismissedReturn,mailImport:old.mailImport||x.mailImport,seen:old.seen>x.seen?old.seen:x.seen,advertiser:advertiser(old)||advertiser(x),fake:old.fake??x.fake,watch:old.watch??x.watch,maybe:old.maybe??x.maybe,trustedProfile:old.trustedProfile??x.trustedProfile,touched:!!(old.touched||x.touched),activity:old.activity||[],todo:!!old.todo,viewing:old.viewing||'',callback:old.callback||'',declined:!!old.declined,legacyCall:old.legacyCall,prices:prices.slice(-30),firstSeen:firstDay(old)||firstDay(x),images:[...(x.images||[]),...(old.images||[])],terms:x.terms??old.terms,
  bidet:old.bidet??x.bidet??'',manualBidet:old.manualBidet??x.manualBidet,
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
 return update((map,put)=>{const x=map.get(url);fn(x);x.touched=true;put(x)})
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
function needsReview(x){return !x.maybe&&x.rooms!==1&&!x.fit&&x.price>1000}
labels.push('Need to call','Viewings','They declined')
const calendarPath='M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2'
paths.push(paths[5],calendarPath,paths[7])
const outcomes={sent:'Message sent',reply:'Reply received',waiting:'They’ll call us',missed:'No answer',retry:'Call back',spoke:'Spoke',declined:'They declined',visit:'Viewing booked',reschedule:'Viewing rescheduled',cancel:'Viewing cancelled',done:'Viewing completed',reopen:'Reopened',reject:'Rejected by us'}
const timeline=x=>x.activity||[]
const attempts=x=>timeline(x).filter(a=>a.call)
const logged=x=>attempts(x).length+Number(x.legacyCall??(!!x.flag[5]&&!attempts(x).length))
function displaySlot(value){
 if(!value)return ''
 const [date,time]=value.split('T')
 return new Date(date+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'})+' · '+time
}
function stamp(ms){
 return new Date(ms).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Madrid'})
}
function setFit(x,value){
 x.fit=value;x.reviewed=true;x.maybe=false
 if(value!=='no'&&x.fake)x.fake=false
 if(value==='no'){x.todo=false;x.viewing='';x.callback=''}
}
function logEvent(x,event){
 if(!Object.hasOwn(outcomes,event.kind))throw Error('Choose an outcome.')
 if(['visit','reschedule'].includes(event.kind)&&!event.when)throw Error('Choose a viewing time.')
 if(timeline(x).some(e=>e.id===event.id))return
 x.legacyCall??=!!x.flag[5]&&!attempts(x).length
 x.activity=[...timeline(x),event]
 if(event.call||['sent','reply','waiting'].includes(event.kind))x.maybe=false
 if(event.call)x.flag[5]=true
 if(['sent','reply'].includes(event.kind))x.flag[4]=true
 if(event.kind==='waiting'&&!event.call)x.flag[4]=true
 if(event.kind==='waiting'){x.todo=false;x.callback=''}
 if(event.call||event.kind==='visit'||event.kind==='reschedule'){
  x.todo=['missed','retry'].includes(event.kind)
  x.callback=x.todo?event.when:''
 }
 if(event.kind==='declined'||event.kind==='reject'){
  x.declined=event.kind==='declined'
  setFit(x,'no')
  if(event.kind==='reject'&&event.reason?.split(' · ').includes('Fake'))markFake(x)
 }else if(event.kind==='reopen'){
  x.declined=false;setFit(x,'')
 }else if(['visit','reschedule'].includes(event.kind)){
  x.viewing=event.when;x.declined=false;setFit(x,'yes')
 }else if(['cancel','done'].includes(event.kind)){
  x.viewing=''
 }
}
function calendarFile(x){
 const start=new Date(x.viewing+'Z')
 const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 const local=d=>fmt.format(d).replace(' ','T')
 start.setTime(start.getTime()*2-Date.parse(local(start)+'Z'))
 if(local(start)!==x.viewing)throw Error('Check the viewing time in Spain.')
 const date=d=>d.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 const clean=s=>s.replace(/\\/g,'\\\\').replace(/[;,]/g,'\\$&').replace(/\r?\n|\r/g,'\\n')
 const fold=s=>{
  const enc=new TextEncoder()
  let out='',length=0
  for(const ch of s){
   const size=enc.encode(ch).length
   if(size+length>74){out+='\r\n ';length=1}
   out+=ch;length+=size
  }
  return out
 }
 const id=timeline(x).filter(e=>e.kind==='visit').at(-1)?.id||x.url
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Flat Radar//Viewing//EN','BEGIN:VEVENT',
 'UID:'+clean(String(id))+'@flat-radar','DTSTAMP:'+date(new Date()),'SEQUENCE:'+timeline(x).length,
 'DTSTART:'+date(start),'DURATION:PT30M','SUMMARY:Flat viewing · '+clean(x.title),
 'LOCATION:'+clean([x.title,townOf(x)].filter(Boolean).join(', ')),'URL:'+x.url,'DESCRIPTION:'+clean(x.url),
 'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n')
}
function downloadVisit(x){
 try{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([calendarFile(x)],{type:'text/calendar;charset=utf-8'}))
  a.download='viewing-'+x.viewing.slice(0,10)+'.ics'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch(e){alert(e.message)}
}
function advertiser(x){return x?.advertiser?.url?profileFromLink(x.advertiser.url,x.url,x.advertiser.name):null}
function watchedBy(x){
 const key=advertiser(x)?.key
 if(!key||x.fake||x.trustedProfile===key)return null
 return all.find(r=>r.fake&&r.watch!==false&&advertiser(r)?.key===key)||null
}
function markFake(x){
 setFit(x,'no')
 x.fake=true;x.watch=true;x.maybe=false;x.declined=false;x.trustedProfile=''
}
function markMaybe(x,on){
 if(x.declined||x.viewing||x.fake)return
 setFit(x,'')
 x.maybe=on;x.touched=true;x.flag[3]=false
}
function decisionPanel(x){
 const ad=advertiser(x),ref=watchedBy(x)
 const button=(act,title)=>'<button data-action="'+act+'">'+title+'</button>'
 const profile=ad?'<a target="_blank" rel="noreferrer" href="'+esc(ad.url)+'">'+esc(ad.name||ad.key)+' ↗</a>':'Advertiser unknown'
 if(x.fake)return '<div class="radarFlag"><b>Fake · Flagged by us</b><div>'+profile+'</div><div class="row">'+(ad?button('watch',x.watch===false?'Watch advertiser':'Stop watching advertiser'):button('lookup','Check advertiser'))+'</div></div>'
 if(ref)return '<div class="radarFlag"><b>Flagged advertiser</b><div>'+profile+'</div><small>Same profile as <a href="'+esc(ref.url)+'" target="_blank" rel="noreferrer">'+esc(ref.title)+'</a></small><div class="row">'+button('trust','Keep this listing')+button('fake','Confirm fake')+button('unwatch','Stop watching advertiser')+'</div></div>'
 return ''
}
async function rememberProfile(url,ad,shared){
 if(shared!==cloud.active||!ad)return
 const save=(map,put)=>{
  const x=map.get(url)
  if(!x||advertiser(x))return
  const checked=profileFromLink(ad.url,x.url,ad.name)
  if(checked)put({...x,advertiser:checked})
 }
 await (shared?cloud.update(save,true):localUpdate(save))
}
async function lookupAdvertiser(url,manual=false){
 const shared=cloud.active
 let ad
 try{ad=(await portalPage(url)).advertiser}catch{}
 if(shared!==cloud.active)return
 if(ad)await rememberProfile(url,ad,shared)
 else if(manual)alert('No unique profile found. Open the listing with Flat Radar for Chrome, or add its advertiser profile link in Details.')
}
const lookupAttempts=new Set()
let findingProfiles=false
async function findFakeProfiles(){
 if(findingProfiles||!cloud.active||typeof window.fetch!=='function')return
 findingProfiles=true
 try{
  const optedIn=extension&&$('#autoCollect').checked
  const queue=all.filter(x=>!advertiser(x)&&(x.fake||optedIn&&x.mailImport&&x.fit!=='no'))
  for(const x of queue.sort((a,b)=>Number(!!b.fake)-Number(!!a.fake))){
   if(!cloud.active)break
   if(!x.fake&&(!$('#autoCollect').checked||!all.some(y=>y.fake&&y.watch!==false&&advertiser(y)&&source(y)===source(x))))continue
   if(lookupAttempts.has(x.url))continue
   lookupAttempts.add(x.url)
   await lookupAdvertiser(x.url)
  }
 }finally{findingProfiles=false}
}
function advertiserDetails(x){
 const ad=advertiser(x)
 return '<h3>Advertiser</h3><div class="row">'+(ad?'<a href="'+esc(ad.url)+'" target="_blank" rel="noreferrer">'+esc(ad.name||ad.key)+' ↗</a>':'<small>Unknown</small><button data-lookup>Check advertiser</button>')+'<button data-profile>'+(ad?'Edit profile link':'Add profile link')+'</button></div>'
}
$('#advertiserInfo').onclick=e=>{
 const x=record()
 if(e.target.closest('[data-lookup]'))return lookupAdvertiser(x.url,true).catch(fail)
 if(!e.target.closest('[data-profile]'))return
 const raw=prompt('Paste the advertiser’s /pro/ profile link from the same portal. Leave blank to clear it.',advertiser(x)?.url||'')
 if(raw===null)return
 const ad=profileFromLink(raw.trim(),x.url)
 if(raw.trim()&&!ad)return alert('Use a profile link from this listing’s portal.')
 change(x.url,r=>{r.advertiser=ad;r.trustedProfile=''})
}

function canDefer(x){
 return !hasContact(x)&&!x.maybe&&!x.fake&&!x.flag[3]&&x.fit!=='no'&&x.rooms!==1&&!watchedBy(x)
}
function decisionType(x){
 if(x.declined)return 'declined'
 if(x.fake)return 'fake'
 if(x.fit!=='no')return ''
 const last=timeline(x).filter(e=>['reject','declined','reopen'].includes(e.kind)).at(-1)
 if(last?.kind==='reject')return 'manual'
 if(x.limited&&!x.reviewed)return 'auto'
 return 'legacy'
}
function decisionInfo(x){
 const type=decisionType(x)
 if(!type)return null
 const last=timeline(x).filter(e=>['reject','declined','reopen'].includes(e.kind)).at(-1)
 let label={auto:'Auto-rejected by Flat Radar',manual:'Rejected by us',fake:'Marked fake by us',declined:'They declined',legacy:'Closed · Earlier record'}[type]
 const tone={auto:'gold',manual:'red',fake:'red',declined:'blue',legacy:'neutral'}[type]
 const reason=type==='auto'?x.reasons?.join(' · '):type==='fake'?(last?.kind==='reject'&&last.reason?last.reason:'Fake'):type==='legacy'?'':last?.reason
 const lines=[]
 if(type==='auto'){
  const text=[x.terms,x.title,x.tag==='Check rental terms'?'':x.tag].filter(Boolean).join(' ')
  const quotes=Array.isArray(x.screenEvidence)&&x.screenEvidence.length?x.screenEvidence:evidenceFor(text,x.reasons||[])
  if(quotes.length)lines.push(...quotes.map(q=>'“'+q+'”'))
  else lines.push('Original wording unavailable · Check the listing')
 }else if(type==='legacy')lines.push('Decision source unavailable')
 else if(last&&last.kind!=='reopen'){
  lines.push((last.confirmedAuto?'Confirmed after automatic review · ':last.call?'Phone call · ':'')+stamp(last.at))
  if(last.note)lines.push(last.note)
 }
 return {type,label,tone,reason:reason||'Reason not recorded',lines}
}
function decisionBox(x,detail=false){
 const d=decisionInfo(x)
 if(!d)return ''
 const button=(act,label)=>'<button type="button" data-action="'+act+'">'+label+'</button>'
 const controls=d.type==='auto'?'<div class="row">'+button('keepActive','Keep active')+button('confirmAuto','Confirm rejection')+'</div>':''
 return '<div class="decisionBox '+d.tone+'"><strong>'+esc(d.label)+'</strong><b>'+esc(d.reason)+'</b>'+d.lines.map(line=>'<p>'+esc(line)+'</p>').join('')+controls+'</div>'
}
function reviewAuto(x,action,at,id){
 if(decisionType(x)!=='auto')return
 if(action==='keepActive')setFit(x,'yes')
 else if(action==='confirmAuto')logEvent(x,{kind:'reject',reason:x.reasons?.join(' · ')||'Restricted rental period',confirmedAuto:true,call:false,at,id})
}
function updateReview(url,action){
 const at=Date.now(),id=crypto.randomUUID()
 return change(url,x=>reviewAuto(x,action,at,id))
}
function cardNote(x){
 const latest=x.comments.at(-1)
 if(!latest)return ''
 return '<button class="commentPreview" data-comments><span>'+icon(paths[2])+' Comments · '+x.comments.length+'<small>'+stamp(latest.time)+'</small></span><span class="noteText">'+esc(latest.text)+'</span></button>'
}
function originLabel(x){
 const dates=mergeDates(x)
 const k=dateFields.find(field=>dates[field])
 const title={publishedDay:'Published',createdDay:'Created',alertDay:'Email alert'}[k]
 const label=k?title+' '+dateText(dates[k],dates[k].slice(0,4)!==madridDay().slice(0,4)):x.mailImport?'Via email':'Publication date unknown'
 return '<span class="portalDate">'+esc(label)+'</span>'
}
function datePanel(x){
 const dates=mergeDates(x)
 const row=(name,value)=>'<dt>'+esc(name)+'</dt><dd>'+dateText(value)+'</dd>'
 return '<dl class="listingDates">'+row('Published on '+source(x),dates.publishedDay)+
 (dates.createdDay&&dates.createdDay!==dates.publishedDay?row('Created on '+source(x),dates.createdDay):'')+
 (dates.alertDay?row('Email alert received',dates.alertDay):'')+
 row('Added to Flat Radar',firstDay(x))+row('Last imported',x.seen)+'</dl>'
}
function dateKey(x){return (source(x)==='Idealista'?'i':'f')+listingId(x.url)}
function dateUpdates(rows,batch){
 const changes=[]
 for(const x of rows){
  const incoming=batch[dateKey(x)]
  if(!incoming)continue
  const dates=mergeDates(x,incoming)
  if(Object.keys(dates).some(k=>dates[k]!==x[k]))changes.push({...x,...dates})
 }
 return changes
}
function parseDateBatch(value){
 if(!value||value.length>24000)return {}
 const out={}
 for(const entry of value.split('.')){
  const [key,...parts]=entry.split('_')
  if(!/^[if]\d{6,12}$/.test(key)||parts.length!==3)continue
  const dates={}
  parts.forEach((v,i)=>{
   if(!/^\d{8}$/.test(v))return
   const day=originDay(v.slice(0,4)+'-'+v.slice(4,6)+'-'+v.slice(6))
   if(day)dates[dateFields[i]]=day
  })
  out[key]=dates
 }
 return out
}
async function requestDates(value){
 const batch=parseDateBatch(value)
 const rows=dateUpdates(all,batch)
 if(!rows.length){alert('No matching dates to add. Check that you are in the correct shared workspace.');return}
 if(!confirm('Add portal and email dates to '+rows.length+' saved listings? No listings, comments or decisions will be replaced.'))return
 await cloud.update((map,put)=>dateUpdates([...map.values()],batch).forEach(put),true)
 alert('Dates saved to the shared workspace.')
}
function contactState(x){
 const events=timeline(x),last=events.at(-1),calls=attempts(x),call=calls.at(-1)
 const message=events.filter(e=>['sent','reply'].includes(e.kind)).at(-1)
 const msg=message?outcomes[message.kind]+' · '+stamp(message.at):x.flag[4]?'Messaged':''
 const count=logged(x)
 const callText=count?count+(count===1?' call':' calls')+(call?' · '+outcomes[call.kind]+' · '+stamp(call.at):' · Earlier call'):''
 const state=(title,lines=[],style='mint',symbol=paths[6])=>({title,lines:lines.filter(Boolean),style,symbol})
 if(x.fit==='no'||x.declined||x.fake){
  const decision=events.filter(e=>['reject','declined','reopen'].includes(e.kind)).at(-1)
  const reason=decision?.kind===(x.declined?'declined':'reject')?decision.reason:''
  return state(x.declined?'They declined':x.fake?'Fake':x.reviewed?'Rejected by us':'Not suitable',[reason],'red',paths[7])
 }
 if(x.viewing)return state('Viewing booked',[displaySlot(x.viewing)+' · Spain'],'mint',calendarPath)
 if(x.todo){
  let misses=0
  for(let i=calls.length-1;i>=0&&calls[i].kind==='missed';i--)misses++
  const detail=misses?misses+(misses===1?' unanswered call':' unanswered calls')+' · Last '+stamp(call.at):callText
  return state(misses?'Call again':call?.kind==='retry'?'Call back':'Need to call',[x.callback?'Call back · '+displaySlot(x.callback):'',detail,msg,!detail&&!msg?'No calls yet':''],'gold',paths[5])
 }
 if(x.maybe)return state('Maybe',['Saved for later'],'gold',paths[1])
 if(last?.kind==='waiting')return state('Waiting for their call',[last.when?'Follow up · '+displaySlot(last.when):stamp(last.at)],'gold',paths[5])
 if(last?.kind==='sent'||(!last&&msg))return state('Waiting for reply',[msg],'blue',paths[2])
 if(last?.kind==='reply'||last?.kind==='spoke')return state('In conversation',[last.kind==='reply'?msg:callText],'blue',paths[2])
 if(last)return state(outcomes[last.kind],[stamp(last.at)])
 if(count||x.flag[2])return state('In touch',[callText],'blue',paths[2])
 if(isUntouched(x)&&!x.fit)return state('New listing',['No contact yet'])
 return state(x.fit==='yes'?'Suitable':'In progress',['No contact yet'])
}
function resultDay(x){
 const when=x.resultAt
 return Number.isFinite(when)&&when>0&&when<=Date.now()+60000?madridDay(new Date(when)):''
}
function photoKeys(x){
 return (cloud.active&&cloud.archiveLinks?cloud.archiveLinks(x):(x.images||[])).filter(photoURL).map(v=>{
  const u=new URL(v)
  return u.hostname.endsWith('.idealista.com')?'idealista:'+u.pathname.split('/id.pro.es.image.').at(-1):'fotocasa:'+u.pathname
 })
}
function returnSignal(x){
 if(x.fake||x.flag[3]||x.rooms===1||x.declined)return null
 if(x.fit==='no'){
  const last=timeline(x).filter(e=>['reject','reopen','declined'].includes(e.kind)).at(-1)
  if(last?.kind!=='reject'||!last.reason?.split(' · ').includes('Listing unavailable'))return null
  const key='back:'+last.at
  if(x.dismissedReturn===key)return null
  const day=resultDay(x)
  if(day&&x.resultAt>last.at)return {key,day}
  if(x.mailImport&&x.seen>madridDay(new Date(last.at)))return {key,day:x.seen}
  return null
 }
 if(x.relistedFrom||!x.area||!x.rooms||!townOf(x)||!firstDay(x))return null
 const keys=new Set(photoKeys(x))
 if(!keys.size)return null
 const prior=all.filter(y=>y!==x&&source(y)===source(x)&&rentalKey(y.url)!==rentalKey(x.url)&&
  y.area===x.area&&y.rooms===x.rooms&&townKey(townOf(y))===townKey(townOf(x))&&firstDay(y)&&
  (firstDay(y)<firstDay(x)||firstDay(y)===firstDay(x)&&y.addedAt&&x.addedAt&&y.addedAt<x.addedAt)&&
  photoKeys(y).some(k=>keys.has(k))).sort(orderAdded)[0]
 if(!prior)return null
 const key='new:'+rentalKey(prior.url)
 return key===x.dismissedReturn?null:{key,day:firstDay(x),prior}
}
function returnPanel(x){
 const signal=returnSignal(x)
 if(!signal){
  const prior=x.relistedFrom&&all.find(y=>y.url===x.relistedFrom)
  return prior?'<div class="returnPanel"><b>Relisted · '+dateText(firstDay(x))+'</b><button data-action="previous">Earlier listing & history</button></div>':''
 }
 const y=signal.prior
 const head=y?'Possible relisting':'Possibly back online'
 const reason=y?'Different ID, same photo, town, size and bedroom count.':'Seen again after you marked it unavailable. Check the listing before reopening.'
 const compare=y?'<details><summary>Compare with earlier listing</summary>'+esc(y.title)+' · €'+esc(y.price)+' · '+dateText(firstDay(y))+'<br><button data-action="previous">Earlier listing & history</button></details>':''
 return '<div class="returnPanel"><b>'+head+' · '+dateText(signal.day)+'</b><small>'+reason+'</small>'+compare+'<div class="row">'+(y?'<button data-action="confirmReturn">Confirm relisting</button>':'')+'<button data-action="dismissReturn">Dismiss</button></div></div>'
}
function listingId(url){return url.match(/\/(\d+)\/(?:d)?$/)?.[1]}
function lookupInput(value){
 const q=value.trim()
 if(!q)return null
 if(/^\d{7,12}$/.test(q))return x=>listingId(x.url)===q
 try{
  const key=rentalKey(canonical(q))
  return x=>rentalKey(x.url)===key
 }catch{return null}
}
function revealRental(x){
 selected=x.url
 for(const el of document.querySelectorAll('.tools select,#sort'))el.selectedIndex=0
 $('#q').value=''
 $('#limit').checked=false
 navigate(sectionOf(x))
 $('#comment').value=$('#phone').value=$('#feedback').textContent=$('#photoState').textContent=''
 detail()
 if(!$('#detail').open)$('#detail').showModal()
 $('#detail').scrollTop=0
 const card=Array.from(document.querySelectorAll('#grid article')).find(a=>a.dataset.url===x.url)
 card?.scrollIntoView({block:'center'})
}
function openRequested(){
 const params=new URLSearchParams(location.hash.slice(1))
 if(params.has('dates')){
  if(!cloud.active){if(!$('#auth').open)$('#login').click();return}
  history.replaceState(null,'',location.pathname+location.search)
  requestDates(params.get('dates')).catch(fail)
  return
 }
 if(!params.has('listing'))return
 let url
 try{url=canonical(params.get('listing'))}catch{return}
 if(!cloud.active){
  if(!$('#auth').open)$('#login').click()
  return
 }
 history.replaceState(null,'',location.pathname+location.search)
 const saved=all.find(lookupInput(url))
 if(saved)return revealRental(saved)
 openLink()
 $('#address').value=url
 for(const field of ['street','town','cost','size','terms'])if(params.has(field))$('#'+field).value=params.get(field).slice(0,160)
 if(params.get('beds')==='2+'){
  $('#beds').value='2'
  $('#beds').dataset.minimum='2'
 }
 $('#linkForm [role=status]').textContent='Not found in the shared collection. Check the details and choose Save listing to add it.'
}
function activityCard(x){
 const closed=x.fit==='no'||x.declined||x.fake
 const state=contactState(x)
 const action=(key,label,primary=false)=>'<button data-action="'+key+'"'+(primary?' class="primary"':'')+'>'+label+'</button>'
 const message=action('update','Log message',!x.todo)
 const call=action('call','Log call',x.todo)
 const queue=action('queue',x.todo?'Remove from call list':'Need to call')
 let buttons,more=''
 if(closed)buttons=decisionType(x)==='auto'?'':action('reopen','Reopen',true)
 else if(x.viewing){
  buttons=action('visit','Manage viewing',true)+action('ics','Add to calendar')
  more=action('update','Log message')+call
 }else if(x.maybe)buttons=action('active','Move to active',true)
 else{
  buttons=x.todo?call+message:canDefer(x)?message+queue+action('maybe','Maybe')+call:message+call+queue
  more=(x.todo?queue:'')+action('visit','Book viewing')
 }
 const archive=x.flag[3]?'Restore':'Archive'
 return '<div class="next">'+decisionPanel(x)+returnPanel(x)+
 (closed?decisionBox(x):'<div class="contactState '+state.style+'">'+icon(state.symbol)+'<div><b>'+esc(state.title)+'</b>'+state.lines.map(t=>'<small>'+esc(t)+'</small>').join('')+'</div></div>')+
 (buttons?'<div class="contactActions">'+buttons+'</div>':'')+'</div>'+
 '<footer><button data-detail>Details ↗</button><button data-add-comment>＋ Add comment</button>'+
 '<details class="moreActions"><summary>More</summary><div>'+more+'<button data-flag="3">'+archive+'</button></div></details>'+
 (closed?'':action('reject','Reject'))+'</footer>'
}
function historyBlock(x){
 const legacy=x.legacyCall??(x.flag[5]&&!attempts(x).length)
 return '<div class="row spread"><h3>Contact history · '+logged(x)+(logged(x)===1?' call':' calls')+'</h3>'+(x.fit!=='no'?'<button data-log>Log call</button>':'')+'</div>'+
 [...timeline(x)].reverse().map(e=>'<section><div class="row spread"><b>'+(e.call?'Call · ':'')+esc(outcomes[e.kind])+(e.reason?' · '+esc(e.reason):'')+'</b><small>'+stamp(e.at)+'</small></div>'+(e.when?'<strong>'+esc(displaySlot(e.when))+'</strong>':'')+(e.note?'<p>'+esc(e.note)+'</p>':'')+'</section>').join('')+
 (legacy?'<section>Earlier call · Date and outcome unknown</section>':'')+(x.flag[2]?'<section>Previously contacted · Channel unknown</section>':'')
}
let eventUrl='',eventMode=''
const rejectionReasons=['Fake','Listing unavailable','Poor condition','Outdated interior','Too expensive','Bad location','Awkward layout','Too small','No parking','No bidet','Short-term only','Other']
const selectedReasons=new Set()
function renderReasons(){
 $('#reasonChoices').innerHTML=rejectionReasons.map(r=>'<button type="button" data-reason="'+r+'" aria-pressed="'+selectedReasons.has(r)+'">'+r+'</button>').join('')
}
$('#reasonChoices').onclick=e=>{
 const r=e.target.dataset.reason
 if(!rejectionReasons.includes(r))return
 if(selectedReasons.has(r))selectedReasons.delete(r)
 else selectedReasons.add(r)
 e.target.setAttribute('aria-pressed',String(selectedReasons.has(r)))
 eventOptions()
}
function eventOptions(){
 const k=$('#eventKind').value
 const viewing=['visit','reschedule'].includes(k)
 const retry=['retry','missed','waiting'].includes(k)
 $('#rejectWrap').hidden=k!=='reject'
 $('#reasonWrap').hidden=k!=='declined'
 $('#reason').required=k==='declined'
 $('#whenWrap').hidden=!viewing&&!retry
 $('#when').required=viewing
 $('#timeLabel').textContent=viewing?'Viewing time · Spain':k==='waiting'?'Follow up if no reply · Spain (optional)':'Call back · Spain (optional)'
 $('#saveEvent').textContent=eventMode==='call'?'Save call':eventMode==='reject'?(selectedReasons.has('Fake')?'Mark as fake':'Reject listing'):'Save'
 if(k==='reject')$('#eventHelp').textContent=selectedReasons.has('Fake')?'Move to Fake. Other listings from the same advertiser will be flagged for review if we can identify their profile.':'Move to Not suitable. You can reopen it later.'
}
function openEvent(x,mode,initial=''){
 selectedReasons.clear()
 if(initial)selectedReasons.add(initial)
 if(mode==='reject')renderReasons()
 eventUrl=x.url;eventMode=mode
 const kinds=mode==='update'?['sent','reply','waiting','declined',x.viewing?'reschedule':'visit']:mode==='call'?['missed','retry','spoke','waiting','declined',x.viewing?'reschedule':'visit']:mode==='reject'?['reject']:x.viewing?['reschedule','done','cancel']:['visit']
 $('#reason').value=''
 $('#eventTitle').textContent=mode==='update'?'Log message or outcome':mode==='call'?'Log a call':mode==='reject'?'Reject this listing?':x.viewing?'Manage viewing':'Schedule viewing'
 $('#eventProperty').textContent=x.title
 $('#eventPhones').innerHTML=mode==='call'?x.phones.map(phoneLink).join(' · '):''
 $('#eventKind').innerHTML=kinds.map(k=>'<option value="'+k+'">'+outcomes[k]+'</option>').join('')
 $('#eventKind').value=kinds[0]
 $('#kindWrap').hidden=kinds.length===1
 $('#eventNote').value=''
 $('#eventError').textContent=''
 $('#when').value=mode==='visit'?x.viewing||'':''
 $('#eventHelp').textContent=mode==='update'?'Record a message or an outcome. No call will be logged.':mode==='call'?'No answer and Call back keep this rental in Need to call.':''
 eventOptions()
 $('#eventDialog').showModal()
}
$('#eventKind').onchange=eventOptions
$('#closeEvent').onclick=()=>$('#eventDialog').close()
$('#eventForm').onsubmit=async e=>{
 e.preventDefault()
 if($('#saveEvent').disabled)return
 const kind=$('#eventKind').value
 const event={id:crypto.randomUUID(),kind,reason:kind==='declined'?$('#reason').value:kind==='reject'?[...selectedReasons].join(' · '):'',call:eventMode==='call',at:Date.now(),when:$('#whenWrap').hidden?'':$('#when').value,note:$('#eventNote').value.trim()}
 $('#saveEvent').disabled=true
 try{
  const url=eventUrl
  await change(url,x=>logEvent(x,event))
  $('#eventDialog').close()
  if(kind==='reject'&&!cloud.active&&extension&&event.reason.split(' · ').includes('Fake'))lookupAdvertiser(url).catch(fail)
 }catch(err){$('#eventError').textContent=err.message}
 finally{$('#saveEvent').disabled=false}
}
$('#activity').onclick=e=>{if(e.target.closest('[data-log]'))openEvent(record(),'call')}
$('#fitDetail').onchange=e=>{
 if(e.target.value==='no'){
  const x=record()
  e.target.value=x.maybe?'maybe':x.fit
  return openEvent(x,'reject')
 }
 return change(selected,x=>{
 if(e.target.value==='maybe')return markMaybe(x,true)
 if(x.declined&&e.target.value!=='no')logEvent(x,{kind:'reopen',at:Date.now(),id:crypto.randomUUID()})
 setFit(x,e.target.value)
 })
}

const townOf=x=>cities[x.c]||x.town||''
function hasContact(x){
 return !!(x.todo||x.viewing||x.declined||x.flag[2]||x.flag[4]||x.flag[5]||x.legacyCall||
  timeline(x).some(e=>e.call||!['reject','reopen'].includes(e.kind)))
}
function isUntouched(x){
 return !hasContact(x)&&!x.maybe&&!x.fake&&!x.flag[3]&&x.fit!=='no'
}
function sectionOf(x){
 if(x.rooms===1||x.flag[3])return 3
 if(x.fake||x.declined||x.fit==='no')return 16
 if(x.viewing)return 13
 if(watchedBy(x))return 15
 if(x.maybe)return 0
 if(needsReview(x)||!townOf(x))return 15
 return 0
}
const groups=[0,15,13,16,3]
const groupTitles={0:'Active',15:'To review',13:'Viewings',16:'Closed',3:'Archive'}
const views={0:[[17,'New'],[2,'In touch'],[12,'Need to call'],[19,'Maybe']],15:[[10,'Budget'],[9,'Rental terms'],[18,'Check city'],[20,'Flagged advertisers'],[22,'Relisted']],13:[],16:[[23,'Auto-rejected'],[24,'Rejected by us'],[14,'They declined'],[21,'Fake'],[25,'Earlier records']],3:[[11,'Previous 1-bed']]}
let sub=0
function inGroup(x,i){
 if(i===15&&returnSignal(x))return true
 if(i===15&&watchedBy(x)&&x.fit!=='no'&&!x.flag[3]&&x.rooms!==1)return true
 if(i===15&&x.limited&&!x.reviewed&&!x.flag[3]&&x.rooms!==1)return true
 return sectionOf(x)===i
}
function matches(x,i){
 const f=x.flag
 if(groups.includes(i))return inGroup(x,i)
 if(i===11)return x.rooms===1
 if(i===19)return !!x.maybe
 if(i===22)return !!returnSignal(x)
 if(i===20)return !!watchedBy(x)
 if(i>=23&&i<=25)return decisionType(x)===['auto','manual','legacy'][i-23]
 if(i===21)return !!x.fake
 if(i===17)return isUntouched(x)
 if(i===18)return !townOf(x)
 if(i===12)return !!x.todo&&x.fit!=='no'
 if(i===14)return !!x.declined
 if(i===7&&(x.declined||x.fake))return false
 if(i===2)return f[2]||f[4]||f[5]||logged(x)>0
 if(i===10)return needsReview(x)
 if(i===8&&(x.maybe||needsReview(x)))return false
 if(i===9)return x.limited&&!x.reviewed
 if(i>=6)return x.fit===['yes','no',''][i-6]
 return !!f[i]
}
function navigate(i,j=0){
 tab=i;sub=j
 $('#statusFilter').value=''
 if(tab!==0){$('#price').value='1100';$('#rooms').value='2';$('#limit').checked=false}
 render()
}
const photoLinks=x=>cloud.active?cloud.archiveLinks(x):x.images
function photoAttr(src){
 return cloud.active&&cloud.isArchived(src)?'data-archived="'+esc(src)+'"':'src="'+esc(src)+'"'
}
const lazyCovers=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
  lazyCovers.unobserve(entry.target)
  loadSaved(entry.target)
 }
},{rootMargin:'350px'})
async function loadSaved(img){
 const src=img.dataset.archived
 if(!src)return
 const data=await cloud.archivedPhoto(src)
 if(img.isConnected&&img.dataset.archived===src)img.src=data
}
function activateSaved(selector,observer){
 observer?.disconnect()
 for(const img of document.querySelectorAll(selector+' img[data-archived]')){
  if(observer)observer.observe(img)
  else loadSaved(img)
 }
}
function dateText(day,year=true){
 if(!Number.isFinite(dayNumber(day)))return 'Unknown'
 return new Date(day+'T00:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',...(year?{year:'numeric'}:{})})
}
function addedLabel(x,today){
 const day=firstDay(x)
 const age=dayNumber(today)-dayNumber(day)
 const label=!day?'Date unknown':age===0?'Added today':age===1?'Added yesterday':'Added '+dateText(day,day.slice(0,4)!==today.slice(0,4))
 return '<span class="addedDate'+(age===0?' today':'')+'" title="Added to Flat Radar · '+dateText(day)+'">'+(day?'<time datetime="'+day+'">'+label+'</time>':label)+'</span>'
}
let renderedDay=''
function checkMidnight(){
 if(renderedDay&&renderedDay!==madridDay())render()
}
document.addEventListener('visibilitychange',checkMidnight)
window.addEventListener('focus',checkMidnight)
function render(){
 const today=renderedDay=madridDay()
 $('#scopeHint').hidden=!(tab===15&&sub===10)
 $('nav').innerHTML=groups.map(i=>'<button data-tab="'+i+'" class="'+(tab===i?'active':'')+'">'+icon(paths[i===15?8:i===16?7:i])+groupTitles[i]+'<span>'+all.filter(x=>matches(x,i)).length+'</span></button>').join('')
 const selectedCity=$('#city').value
 const towns=[...new Set(all.map(townOf).filter(t=>t&&!cities.includes(t)))].sort()
 $('#city').innerHTML='<option value="">All cities</option>'+[...cities,...towns].map((t,i)=>'<option value="'+(i<2?i:esc(t))+'">'+esc(t)+'</option>').join('')
 $('#city').value=selectedCity
 const latest=all.map(x=>x.seen).sort().pop()||''
 $('#date').textContent='Last import · '+latest.split('-').reverse().join('.')+(cloud.active?' · Shared workspace':' · Local database')+(extension?' · Chrome':'')
 const status=+$('#statusFilter').value
 const lookup=lookupInput($('#q').value)
 const base=lookup?all.filter(lookup):all.filter(x=>inDateRange(x,$('#addedRange').value,today)&&matches(x,tab)&&(!status||matches(x,status))&&Object.keys(fields).every(k=>!$('#'+k).value||$('#'+k).value===(x[k]||'unknown'))&&(!$('#city').value||$('#city').value===(cities[x.c]?String(x.c):townOf(x)))&&(tab===11||tab===3&&x.rooms===1||x.rooms>=+$('#rooms').value||(!x.rooms&&+$('#rooms').value<=2))&&x.price<=+$('#price').value&&(!$('#source').value||source(x)===$('#source').value)&&(!$('#limit').checked||!x.limited)&&norm([x.title,x.zone,townOf(x),...x.phones,...x.comments.map(n=>n.text)].join(' ')).includes(norm($('#q').value.trim())))
 const tabs=views[tab]||[]
 $('#quickTabs').innerHTML=tabs.length?[[0,'All'],...tabs].map(([i,title])=>'<button data-sub="'+i+'" aria-pressed="'+(sub===i)+'">'+title+' · '+(i?base.filter(x=>matches(x,i)).length:base.length)+'</button>').join(''):''
 const rows=lookup?base:base.filter(x=>!sub||matches(x,sub))
 const sortIndex=$('#sort').selectedIndex
 rows.sort([orderAdded,(a,b)=>a.price-b.price,(a,b)=>b.area-a.area,orderAdded,(a,b)=>orderAdded(a,b,true)][sortIndex])
 if(!lookup&&!sortIndex&&tab===13)rows.sort((a,b)=>a.viewing.localeCompare(b.viewing))
 if(!lookup&&!sortIndex&&sub===12)rows.sort((a,b)=>(a.callback||'9999').localeCompare(b.callback||'9999'))
 $('#count').textContent=rows.length+' '+(rows.length===1?'rental':'rentals')+(lookup?' · All lists':'')
 function card(x){
 const cover=x.photos[0]||photoLinks(x)[0]
 const s=source(x)
 const badge='<span class="badge '+s[0].toLowerCase()+'">'+s+'</span>'
 const budget=x.price>1000?(needsReview(x)?'<button data-validate class="budget">'+outside(x)+' · Review</button>':'<span class="budget">€'+(x.price-1000)+' over budget</span>'):''
 return `<article data-url="${esc(x.url)}">
 ${cover?'<div class="propertyPhoto"><img loading="lazy" referrerpolicy="no-referrer" class="cover" alt="View rental photos" '+photoAttr(cover)+'>'+badge+'</div>':''}
 <div class="cardhead"><div><strong class="price">${x.price?'€'+x.price:'Rent unknown'} <small>/ month</small></strong>${budget}</div><div>
 <button aria-label="${x.flag[1]?'Unsave':'Save'}" aria-pressed="${!!x.flag[1]}" class="${x.flag[1]?'active':''}" data-flag="1">${icon(paths[1])}</button>
 <a class="openLink" href="${esc(x.url)}" target="_blank" rel="noreferrer">Open ↗</a></div></div>
 <div><h2>${esc(x.title)}</h2><p>${esc(townOf(x))||'Check city'}${x.zone?' · '+esc(x.zone):''}</p></div>
 <div class="facts">${cover?'':badge}<span>${icon('M2 19V6M2 16h20v3M2 12h20v4M5 12V8h6v4')}${x.rooms?x.rooms+(x.roomsMinimum?'+':'')+(x.rooms===1?' bed':' beds'):'Beds unknown'}</span>
 ${x.area?'<span>'+icon('M3 3h18v18H3zM3 12h8V3M15 15h6')+x.area+' m²</span>':''}

 ${x.tag&&x.tag!=='Check rental terms'?'<span class="tag '+(x.limited?'warn':'')+'">'+esc(x.tag)+'</span>':''}</div>
 <div class="datePair">${icon(calendarPath)}${originLabel(x)}${addedLabel(x,today)}</div>
 ${x.phones.length?'<div class="quick">'+phoneLink(x.phones[0])+'</div>':''}
 ${cardNote(x)}
 ${x.prices?.length?'<small>Previous rent · €'+esc(x.prices.at(-1).price)+'</small>':''}
 <div class="amenities">${Object.keys(fields).map(k=>'<label>'+fieldLabel(k)+'<select data-field="'+k+'">'+options(k,x[k])+'</select></label>').join('')}</div>
 ${lookup?'<small>Found in · '+groupTitles[sectionOf(x)]+'</small>':''}
 ${activityCard(x)}</article>`
 }
 function block(name,items){
  return items.length?'<h2 class="divider">'+name+' <span>'+items.length+'</span></h2>'+items.map(card).join(''):''
 }
 $('#mobileCount').textContent=$('#count').textContent
 const filters=['q','city','addedRange','statusFilter','parking','furniture','bidet','source'].filter(k=>$('#'+k).value).length+Number(!!$('#limit').checked)+Number(+$('#rooms').value>2)+Number(+$('#price').value<1100)+Number($('#sort').selectedIndex>0)
 $('#filtersToggle').textContent='Filters & sort'+(filters?' · '+filters:'')
 $('#grid').innerHTML=(!lookup&&tab===0&&!sub&&!sortIndex?block('New',rows.filter(isUntouched))+block('In progress',rows.filter(x=>!isUntouched(x)&&!x.maybe))+block('Maybe',rows.filter(x=>x.maybe)):rows.map(card).join(''))||'<div class="empty">'+(sub===17&&!base.some(isUntouched)?'No new rentals match these filters.':'No matching rentals. Try another filter or list.')+'</div>'
 activateSaved('#grid',lazyCovers)
}
for(const [control,panel] of [['#mapsToggle','#areaBar'],['#filtersToggle','#filters']]){
 $(control).onclick=()=>$(control).setAttribute('aria-expanded',String($(panel).classList.toggle('expanded')))
}
$('nav').onclick=e=>{const b=e.target.closest('button');if(b)navigate(+b.dataset.tab)}
$('#quickTabs').onclick=e=>{const b=e.target.closest('button');if(b){sub=+b.dataset.sub;render()}}
$('#grid').onchange=e=>change(e.target.closest('article').dataset.url,x=>{
 const k=e.target.dataset.field
 if(k){x[k]=e.target.value;x['manual'+fieldLabel(k)]=true}
 else setFit(x,e.target.value)
})
document.addEventListener('error',e=>{
 const img=e.target
 if(img.tagName!=='IMG')return
 if(img.dataset.archived&&img.src.startsWith('data:')){
  img.src=img.dataset.archived
  return
 }
 if(img.classList.contains('cover')){
  const x=all.find(r=>r.url===img.closest('article')?.dataset.url)
  if(x){
   const next=Number(img.dataset.attempt||0)+1
   const url=[...x.photos,...photoLinks(x)][next]
   if(url){
    img.dataset.attempt=String(next)
    if(cloud.active&&cloud.isArchived(url)){img.dataset.archived=url;loadSaved(img)}
    else{delete img.dataset.archived;img.src=url}
    return
   }
  }
 }
 img.hidden=true
},true)
document.addEventListener('click',e=>{
 for(const menu of document.querySelectorAll('.moreActions[open]'))if(!menu.contains(e.target)||e.target.closest('button'))menu.open=false
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')for(const menu of document.querySelectorAll('.moreActions[open]'))menu.open=false
})
$('#grid').onclick=e=>{
 const b=e.target.closest('button,.cover')
 if(!b)return
 const url=b.closest('article').dataset.url,i=b.dataset.flag
 const action=b.dataset.action
 if(['keepActive','confirmAuto'].includes(action))return updateReview(url,action)
 if(action==='previous'){
  const x=all.find(r=>r.url===url)
  const prior=returnSignal(x)?.prior||all.find(y=>y.url===x.relistedFrom)
  if(prior)revealRental(prior)
  return
 }
 if(action==='confirmReturn'||action==='dismissReturn')return change(url,x=>{
  const signal=returnSignal(x)
  if(!signal)return
  if(action==='dismissReturn')x.dismissedReturn=signal.key
  else if(signal.prior)x.relistedFrom=signal.prior.url
 })
 if(action==='maybe'||action==='active')return change(url,x=>{
  if(action==='maybe'&&!canDefer(x))return
  markMaybe(x,action==='maybe')
  if(action==='maybe'&&advertiser(x))x.trustedProfile=advertiser(x).key
 })
 if(action==='fake')return openEvent(all.find(x=>x.url===url),'reject','Fake')
 if(action==='trust')return change(url,x=>{x.trustedProfile=advertiser(x)?.key})
 if(action==='lookup')return lookupAdvertiser(url,true).catch(fail)
 if(action==='watch'||action==='unwatch')return update((map,put)=>{
  const row=map.get(url),key=advertiser(row)?.key
  if(!key)return
  const watch=action==='watch'&&row.watch===false
  for(const other of map.values())if(other.fake&&advertiser(other)?.key===key){other.watch=watch;put(other)}
 })
 if(action==='ics')return downloadVisit(all.find(x=>x.url===url))
 if(action==='queue')return change(url,x=>{
  x.todo=!x.todo
  if(x.todo)x.maybe=false
  if(!x.todo)x.callback=''
 })
 if(action==='reopen')return change(url,x=>{if(x.fake)x.trustedProfile=advertiser(x)?.key;logEvent(x,{kind:'reopen',at:Date.now(),id:crypto.randomUUID()})})
 if(action)return openEvent(all.find(x=>x.url===url),action)
 if(i)return change(url,x=>{
  x.flag[i]=!x.flag[i]
  if(i==='4'&&x.flag[4]&&!x.viewing&&x.fit!=='no')logEvent(x,{kind:'sent',call:false,at:Date.now(),id:crypto.randomUUID()})
 })
 selected=url
 $('#photoState').textContent=''
 $('#comment').value=$('#phone').value=$('#feedback').textContent=''
 detail()
 $('#detail').showModal()
 $('#detail').scrollTop=0
 if(b.hasAttribute('data-comments')||b.hasAttribute('data-add-comment')){
  $('#commentTitle').scrollIntoView({block:'start'})
  if(b.hasAttribute('data-add-comment'))$('#comment').focus()
 }
}
$('#decisionInfo').onclick=e=>{
 const action=e.target.dataset.action
 if(['keepActive','confirmAuto'].includes(action))return updateReview(selected,action)
}
document.querySelectorAll('.tools select,.tools input,#limit,#sort').forEach(el=>el.oninput=render)
const phoneLink=p=>'<a href="tel:'+p+'">'+p+'</a>'
function detail(){
 const x=record()
 $('#name').textContent=x.title
 $('#advertiserInfo').innerHTML=advertiserDetails(x)
 $('#fitDetail').value=x.maybe?'maybe':x.fit
 const option=$('#fitDetail option[value=maybe]')
 if(option)option.hidden=option.disabled=!x.maybe&&!canDefer(x)
 $('#activity').innerHTML=historyBlock(x)
 $('#summary').innerHTML='<p>'+[esc(townOf(x)),x.price?'€'+x.price+' / month':'',x.rooms?x.rooms+(x.roomsMinimum?'+':'')+(x.rooms===1?' bedroom':' bedrooms'):''].filter(Boolean).join(' · ')+'</p>'
 $('#summary').innerHTML+='<p>'+source(x)+' #'+esc(listingId(x.url))+' · '+groupTitles[sectionOf(x)]+'</p>'
 $('#summary').innerHTML+=datePanel(x)
 $('#decisionInfo').innerHTML=decisionBox(x,true)
 $('#commentTitle').textContent='Comments · '+x.comments.length
 if(Array.isArray(x.prices)&&x.prices.length)$('#summary').innerHTML+='<p>Rent history · '+x.prices.map(p=>esc(p.date)+' €'+esc(p.price)).join(' → ')+' → €'+x.price+'</p>'
 $('#validation').innerHTML=needsReview(x)?'<b>'+outside(x)+'</b><p>Outside the main search. Include this rental?</p><div class="row spread"><a target="_blank" rel="noreferrer" href="'+esc(x.url)+'">Check listing ↗</a><button data-decision="no">Not suitable</button><button data-decision="yes">Suitable</button></div>':''
 const links=photoLinks(x)
 const saved=links.filter(link=>cloud.active&&cloud.isArchived(link)).length
 $('#remote').innerHTML=(links.length?'<div class="row">'+links.map((url,i)=>'<img referrerpolicy="no-referrer" data-photo="'+i+'" '+photoAttr(url)+' alt="Portal photo '+(i+1)+'">').join('')+'</div>':'')+
  (saved?'<small>'+saved+' of '+links.length+' saved in shared database</small>':'')+
  (saved&&saved===links.length?'':'<button id="copyPhotos">'+(links.length?'Copy portal photos':'Look for portal photos')+'</button>')
 activateSaved('#remote')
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
  x.touched=true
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
$('#viewer').onclose=()=>{delete $('#large').dataset.archived;$('#large').removeAttribute('src')}
$('#add').onclick=()=>{$('#importer [role=status]').textContent='';$('#importer').showModal();$('#importer textarea').focus()}
$('#close').onclick=()=>$('#importer').close()
function matching(map,url){
 return map.get(url)||[...map.values()].find(x=>rentalKey(x.url)===rentalKey(url))
}
function addMissingPictures(map,put,x){
 const old=matching(map,x.url)
 if(!old)return false
 const images=[...new Set([...(old.images||[]),...(x.images||[])].filter(photoURL))].slice(0,8)
 const profile=advertiser(old)||advertiser(x)
 const dates=mergeDates(old,x)
 if(Object.keys(dates).some(k=>dates[k]!==old[k])||images.length>(old.images||[]).length||profile&&!advertiser(old))put({...old,...dates,images,...(profile?{advertiser:profile}:{})})
 return true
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
  if(x.activity!==undefined&&(!Array.isArray(x.activity)||x.activity.some(e=>!e||!Object.hasOwn(outcomes,e.kind)||!Number.isFinite(e.at))))throw Error('Invalid call history')
  for(const time of [x.viewing,x.callback,...timeline(x).map(a=>a.when)])if(time&&!/^\d{4}-\d{2}-\d{2}T\d\d:\d\d$/.test(time))throw Error('Invalid appointment time')
  if(typeof x.title!=='string'||(x.images&&!Array.isArray(x.images))||(x.reasons&&!Array.isArray(x.reasons))||!['yes','no',''].includes(x.fit)||!x.flag||!x.phones.every(validPhone)||!x.ignored.every(validPhone)||!x.photos.every(validImage)||!x.comments.every(n=>typeof n.text==='string'&&Number.isFinite(n.time)))throw Error('Invalid details')
 }
 return data.rows.map(x=>{migrateDecision(x);return enrich({...x,reviewed:x.reviewed??!!x.fit})})
}
function mergeShared(current,incoming){
 if(!current)return incoming
 const x={...structuredClone(current),...mergeDates(current,incoming)}
 x.resultAt=Math.max(x.resultAt||0,incoming.resultAt||0)
 if(!x.relistedFrom&&incoming.relistedFrom)x.relistedFrom=incoming.relistedFrom
 if(!x.dismissedReturn&&incoming.dismissedReturn)x.dismissedReturn=incoming.dismissedReturn
 x.firstSeen=[firstDay(x),firstDay(incoming)].filter(Boolean).sort()[0]||''
 if(incoming.seen>x.seen)x.seen=incoming.seen
 x.touched=!!(x.touched||incoming.touched)
 if(incoming.manualTown&&!x.manualTown){x.manualTown=true;x.town=incoming.town;x.c=incoming.c}
 if(!advertiser(x)&&advertiser(incoming))x.advertiser=advertiser(incoming)
 const events=new Map([...timeline(x),...timeline(incoming)].map(a=>[a.id,a]))
 if(!timeline(x).length&&!x.todo&&!x.reviewed){
  for(const k of ['todo','viewing','callback','declined','legacyCall'])if(incoming[k]!==undefined)x[k]=incoming[k]
 }
 x.activity=[...events.values()].sort((a,b)=>a.at-b.at)
 const notes=new Map([...x.comments,...incoming.comments].map(n=>[JSON.stringify([n.time,x.maybe?withoutMaybe(n.text):n.text]),n]))
 x.comments=[...notes.values()].sort((a,b)=>a.time-b.time)
 for(const k of ['photos','phones','images'])x[k]=[...new Set([...x[k],...(incoming[k]||[])])]
 x.phones=x.phones.filter(p=>!x.ignored.includes(p))
 for(const k of [1,2,3,4,5])if(x.flag[k]===undefined&&incoming.flag[k])x.flag[k]=true
 if(!x.reviewed&&incoming.reviewed){
  setFit(x,incoming.fit)
  for(const k of ['maybe','fake','trustedProfile','watch'])if(incoming[k]!==undefined)x[k]=incoming[k]
 }
 if(x.maybe){
  x.comments=x.comments.map(n=>({...n,text:withoutMaybe(n.text)})).filter(n=>n.text)
  for(const e of x.activity)if(e.kind==='reject'&&e.note)e.note=withoutMaybe(e.note)
 }
 for(const [k,manual] of Object.keys(fields).map(k=>[k,'manual'+fieldLabel(k)])){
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
   else if(extra[x.url]===x&&(x.seen>map.get(x.url).seen||x.resultAt>(map.get(x.url).resultAt||0)))put(fresh(x,map.get(x.url)))
   else if(x.images?.length||x.advertiser)addMissingPictures(map,put,x)
  }
  for(const row of map.values()){const dated=backfillDay(row),decision=migrateDecision(row);if(correctStudentFlag(row)||decision||dated)put(row)}
 })
 if(extension)$('#autoCollect').addEventListener('change',()=>findFakeProfiles().catch(fail))
 if(extension)chrome.runtime.onMessage.addListener((msg,sender)=>{
  if(sender.id!==chrome.runtime.id||msg?.type!=='rental-gallery'||!msg.url||msg.url!==detailURL(sender.url)||!validURL(msg.url)||!Array.isArray(msg.images))return
  const x={url:msg.url,images:msg.images.slice(0,8).filter(photoURL),...mergeDates(msg.dates),advertiser:msg.advertiser}
  if((!x.images.length&&!advertiser(x))||!matching(new Map(all.map(r=>[r.url,r])),x.url))return
  const save=(map,put)=>addMissingPictures(map,put,x)
  if(cloud.active){if($('#autoCollect').checked)cloud.update(save,true).catch(fail)}
  else localUpdate(save).catch(fail)
 })
 if(extension)chrome.storage.onChanged.addListener(async changes=>{
  const rows=Object.values(changes).map(c=>c.newValue).filter(x=>x&&x.rooms>=2&&validURL(x.url))
  if(!rows.length)return
  await localUpdate((map,put)=>rows.forEach(x=>upsert(map,put,x)))
  if(cloud.active&&$('#autoCollect').checked)await cloud.update((map,put)=>{
   for(const x of rows){
    if(!addMissingPictures(map,put,x))upsert(map,put,x)
    else{
     const existing=matching(map,x.url)
     if(existing.seen<x.seen||x.resultAt>(existing.resultAt||0))put({...existing,firstSeen:firstDay(existing)||firstDay(x),seen:existing.seen>x.seen?existing.seen:x.seen,resultAt:Math.max(existing.resultAt||0,x.resultAt||0)})
    }
   }
  },true)
 })
 window.addEventListener('focus',()=>{if(!document.querySelector('dialog[open]'))update(()=>{})})
}
$('#validation').onclick=async e=>{
 const decision=e.target.dataset.decision
 if(!decision)return
 if(decision==='no')return openEvent(record(),'reject')
 await change(selected,x=>setFit(x,decision))
 $('#detail').close()
}
function canonical(value){
 const u=new URL(value)
 if(!/^https?:$/.test(u.protocol)||!/^((www|m)\.)?(idealista\.com|fotocasa\.es)$/.test(u.hostname))throw Error('Use an Idealista or Fotocasa rental link.')
 const ideal=u.hostname.endsWith('idealista.com')
 const path=u.pathname.replace(/^\/(?:en|fr|de|it|pt|ru)\/inmueble\//,'/inmueble/').replace(/\/?$/,ideal?'/':'')
 const url='https://www.'+(ideal?'idealista.com':'fotocasa.es')+path
 if(!validURL(url))throw Error('Paste a direct Idealista listing or a Fotocasa rental.')
 return url
}
async function portalPage(url){
 if(!validURL(url))throw Error('Unsupported address')
 const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)})
 if(!res.ok||rentalKey(detailURL(res.url))!==rentalKey(url))throw Error('Portal unavailable')
 const template=document.createElement('template')
 template.innerHTML=await res.text()
 const root=template.content
 const terms=root.querySelector('meta[name="description"]')?.content||''
 return {...portalDates(root).get(rentalKey(url)),advertiser:advertiserFrom(root,url),images:pictures(root),terms,title:root.querySelector('h1')?.textContent.trim().slice(0,160)}
}
function openLink(x){
 $('#linkForm').reset()
 $('#beds').dataset.minimum=x?.roomsMinimum?String(x.rooms):''
 $('#address').readOnly=!!x
 $('#address').value=x?.url||''
 $('#street').value=x?.title||''
 $('#town').value=x?townOf(x):''
 $('#places').innerHTML=localTowns.map(t=>'<option>'+esc(t)+'</option>').join('')
 $('#cost').value=x?.price||''
 $('#beds').min=x?.rooms===1?'1':'2'
 $('#beds').value=x?.rooms||''
 $('#size').value=x?.area||''
 $('#terms').value=x?.terms||''
 $('#linkDialog h2').textContent=x?'Edit rental':'Add a rental'
 $('#linkForm [role=status]').textContent=''
 $('#linkDialog').showModal()
}
$('#beds').oninput=()=>{delete $('#beds').dataset.minimum}
$('#addLink').onclick=()=>openLink()
$('#editLink').onclick=()=>openLink(record())
$('#cancelLink').onclick=()=>$('#linkDialog').close()
$('#linkForm').onsubmit=async e=>{
 e.preventDefault()
 const status=$('#linkForm [role=status]')
 try{
  const url=canonical($('#address').value.trim())
  const prior=all.find(x=>rentalKey(x.url)===rentalKey(url))
  if(prior&&!$('#address').readOnly){
   $('#linkDialog').close()
   revealRental(prior)
   return
  }
  if(+$('#beds').value===1&&!prior)throw Error('Choose at least two bedrooms.')
  $('#saveLink').disabled=true
  status.textContent='Checking public listing details…'
  const page=prior||await portalPage(url).catch(()=>({}))
  if(!$('#linkDialog').open)return
  const terms=$('#terms').value.trim()||page.terms||''
  const title=$('#street').value.trim()||page.title||source({url})+' #'+url.match(/\d+(?=\/(?:d)?$)/)[0]
  const manual=$('#town').value.trim()
  const town=localTowns.find(t=>manual&&townKey(t)===townKey(manual))||manual||detectTown(url,title)
  const c=cities.indexOf(town)
  const row={...prior,...mergeDates(page),touched:true,url,title,advertiser:page.advertiser,c,town,manualTown:!!manual,editTown:true,terms,images:page.images||[],price:+$('#cost').value,rooms:+$('#beds').value,roomsMinimum:!!$('#beds').dataset.minimum,area:+$('#size').value,seen:prior?.seen||madridDay(),...classify(terms+' '+title)}
  if(prior?.limited&&!row.reasons.length)row.reasons=prior.reasons.filter(r=>r!=='Student rental')
  row.limited=!!row.reasons.length
  if(prior)delete row.screenEvidence
  if(!row.limited&&row.tag==='Check rental terms')row.tag=''
  if(!row.parking)delete row.parking
  if(!row.furniture)delete row.furniture
  await merge([row])
  $('#linkDialog').close()
  const saved=all.find(lookupInput(url))
  if(saved)revealRental(saved)
 }catch(err){status.textContent=err.message}
 finally{$('#saveLink').disabled=false}
}
$('#remote').onclick=async e=>{
 const x=record()
 if(e.target.dataset.photo!==undefined){
  $('#large').hidden=false
  const url=photoLinks(x)[+e.target.dataset.photo]
  const large=$('#large')
  large.referrerPolicy='no-referrer'
  if(cloud.active&&cloud.isArchived(url)){
   large.dataset.archived=url
   loadSaved(large)
  }else large.src=url
  $('#viewer').showModal()
  return
 }
 if(e.target.id!=='copyPhotos')return
 e.target.disabled=true
 $('#photoState').textContent='Checking available photos…'
 const links=[...new Set([...x.images,...(await portalPage(x.url).catch(()=>({images:[]}))).images])].slice(0,8)
 const copied=[]
 for(const link of links.filter(photoURL)){
  if(cloud.active&&cloud.isArchived(link))continue
  try{
   const res=await fetch(link,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(5000)})
   if(!res.ok)continue
   const blob=await res.blob()
   if(blob.size<=10485760)copied.push(await readPhoto(blob))
  }catch{}
 }
 await change(x.url,r=>{r.images=[...new Set([...r.images,...links])].slice(0,8);r.photos=[...new Set([...r.photos,...copied])]})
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

window.addEventListener('hashchange',openRequested)
$('#auth').addEventListener('close',()=>{if(cloud.active)openRequested()})
start().then(()=>{setInterval(checkMidnight,60000);return cloud.init()}).then(openRequested).catch(e=>{
 all=listings.map(x=>fresh(x))
 render()
 $('#notice').textContent='Read-only preview. Local database unavailable. Open in a regular Chrome window with storage enabled. '+e.message
})
