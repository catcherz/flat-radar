const cloud=(()=>{
const base='https://iygphohniccxjkdnnipw.supabase.co',key='sb_publishable_0c7JOyMFQI4cV9QX50FQnw_hduAz8Z9'
const sessionKey='flat-radar-session-v1'
let auth=null,connected=false,rev=0,queue=Promise.resolve(),pending=0
let picturesById=new Map(),idsByData=new Map()
function status(msg,bad=false){
 $('#syncState').textContent=msg
 $('#syncState').className=bad?'error':''
}
function controls(){
 $('#login').hidden=connected
 $('#autoBox').hidden=!connected||!globalThis.chrome?.storage?.local
 if(!connected)$('#autoCollect').checked=false
 $('#login').disabled=false
 for(const sel of ['#syncNow','#logout','#move'])$(sel).hidden=!connected
}
async function request(path,method='GET',body,prefer){
 const headers={apikey:key,'Content-Type':'application/json'}
 if(prefer)headers.Prefer=prefer
 if(auth&& !path.startsWith('/auth/v1/token'))headers.Authorization='Bearer '+auth.access_token
 const r=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(45000)})
 const text=await r.text()
 if(!r.ok){
  if(path.includes('grant_type=password'))throw Error(r.status===429?'Too many attempts. Try later.':'Could not sign in. Check your Job Radar email and password.')
  if(path.includes('grant_type=refresh_token')&&[400,401,403].includes(r.status))throw Object.assign(Error('Session expired. Sign in again.'),{sessionExpired:true})
  if(r.status===401)throw Error('Access denied. Sign in again.')
  if(r.status===403)throw Error('No Flat Radar access for this account.')
  throw Error('Supabase request failed ('+r.status+'). Try Sync now.')
 }
 return text?JSON.parse(text):null
}
let persistent=false
function readLogin(){
 try{
  const saved=JSON.parse(localStorage.getItem(sessionKey)||'null')
  if(saved?.access_token&&saved.refresh_token&&Number.isFinite(saved.expires_at))return saved
 }catch{}
 return null
}
function remember(data,loginId=crypto.randomUUID()){
 auth={loginId,access_token:data.access_token,refresh_token:data.refresh_token,expires_at:data.expires_at||Date.now()/1000+data.expires_in}
 try{
  localStorage.setItem(sessionKey,JSON.stringify(auth))
  persistent=true
  try{sessionStorage.removeItem(sessionKey)}catch{}
 }catch{
  persistent=false
  try{sessionStorage.setItem(sessionKey,JSON.stringify(auth))}catch{}
 }
}
function clearLogin(){
 try{if(readLogin()?.loginId===auth?.loginId)localStorage.removeItem(sessionKey)}catch{}
 try{sessionStorage.removeItem(sessionKey)}catch{}
}
function loginLock(fn){
 const locks=globalThis.navigator?.locks
 return locks?locks.request(sessionKey,fn):fn()
}
async function refresh(){
 if(!auth)throw Error('Please sign in again.')
 if(auth.expires_at>Date.now()/1000+90)return
 await loginLock(async()=>{
  if(persistent){
   const latest=readLogin()
   if(!latest||latest.loginId!==auth?.loginId)throw Error('Sign-in changed. Reload Flat Radar.')
   auth=latest
  }
  if(auth.expires_at>Date.now()/1000+90)return
  const previous=auth
  try{
   const next=await request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:previous.refresh_token})
   if(auth===previous&&(!persistent||readLogin()?.refresh_token===previous.refresh_token))remember(next,previous.loginId)
   else throw Error('Sign-in changed. Reload Flat Radar.')
  }catch(e){
   if(e.sessionExpired&&auth===previous&&(!persistent||readLogin()?.refresh_token===previous.refresh_token)){
    clearLogin()
    if(connected)location.reload()
   }
   throw e
  }
 })
}
async function hash(data){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data))
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
async function storePhoto(data){
 if(idsByData.has(data))return idsByData.get(data)
 if(!validImage(data))throw Error('Unsupported photo.')
 const digest=await hash(data)
 await request('/rest/v1/flat_photos?on_conflict=owner,digest','POST',{digest,image:data},'resolution=ignore-duplicates,return=minimal')
 picturesById.set(digest,data);idsByData.set(data,digest)
 return digest
}
async function readPhotoById(id){
 if(!/^[a-f0-9]{64}$/.test(id))throw Error('Invalid photo ID.')
 if(picturesById.has(id))return picturesById.get(id)
 const [row]=await request('/rest/v1/flat_photos?select=image&digest=eq.'+id)
 if(!row||!validImage(row.image)||await hash(row.image)!==id)throw Error('A cloud photo could not be verified. Try Sync now.')
 picturesById.set(id,row.image);idsByData.set(row.image,id)
 return row.image
}
// The portal archive is independent of the editable rental JSON and user uploads.
let archiveIndex=new Map(),archiveByListing=new Map(),archiveChecked=0
const fileCache=new Map()
async function loadArchive(){
 const index=new Map(),byListing=new Map()
 try{
  for(let offset=0;;offset+=500){
   const files=await request('/rest/v1/flat_portal_files?select=id,source,listing_urls&order=id.asc&limit=500&offset='+offset)
   for(const f of files){
    if(!Number.isSafeInteger(f.id)||!photoURL(f.source))continue
    index.set(f.source,f.id)
    for(const url of f.listing_urls||[]){
     if(!byListing.has(url))byListing.set(url,[])
     byListing.get(url).push(f.source)
    }
   }
   if(files.length<500)break
  }
  const changed=index.size!==archiveIndex.size
  archiveIndex=index;archiveByListing=byListing;archiveChecked=Date.now()
  return changed
 }catch{
  // Metadata failure must not block shared comments or manual photos.
  archiveChecked=Date.now()-90000
  return false
 }
}
function archiveLinks(x){
 if(!connected)return x.images
 const links=[...new Set([...x.images,...(archiveByListing.get(x.url)||[])])]
 return links.sort((a,b)=>Number(archiveIndex.has(b))-Number(archiveIndex.has(a)))
}
function isArchived(src){return connected&&archiveIndex.has(src)}
async function archivedPhoto(src){
 const id=archiveIndex.get(src)
 if(!connected||!id)return src
 if(fileCache.has(id))return fileCache.get(id)
 const read=(async()=>{
  if(auth.expires_at<Date.now()/1000+90)await run(refresh)
  const [file]=await request('/rest/v1/flat_portal_files?select=image,digest&id=eq.'+id)
  if(!file||!/^data:image\/(jpeg|png|webp|avif);base64,[A-Za-z0-9+/]+=*$/.test(file.image))throw Error('Missing archived photo')
  const bytes=Uint8Array.from(atob(file.image.split(',')[1]),c=>c.charCodeAt(0))
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==file.digest)throw Error('Photo integrity check failed')
  return file.image
 })()
 fileCache.set(id,read)
 if(fileCache.size>70)fileCache.delete(fileCache.keys().next().value)
 try{return await read}catch{fileCache.delete(id);return src}
}
async function getWorkspace(full){
 const rows=await request('/rest/v1/flat_radar?select=revision'+(full?',rentals,idealista_search':''))
 if(rows.length!==1)throw Error('This account has no shared Flat Radar workspace.')
 return rows[0]
}
async function migrateShared(data){
 // Work directly on the stored rows so photo references and unrecognised fields survive intact.
 for(let attempt=0;attempt<3;attempt++){
  const rentals=structuredClone(data.rentals)
  let changed=false
  for(const x of rentals){if(backfillDay(x))changed=true;if(migrateDecision(x))changed=true;if(correctStudentFlag(x))changed=true}
  if(!changed)return data
  const result=await request('/rest/v1/flat_radar?revision=eq.'+data.revision+'&select=revision','PATCH',{revision:data.revision+1,rentals},'return=representation')
  if(result.length)return {...data,rentals,revision:result[0].revision}
  data=await getWorkspace(true)
 }
 throw Error('Concurrent edits during review. Please sync again.')
}
async function decode(data){
 const link=data.idealista_search
 const allowed=typeof link==='string'&&link.startsWith('https://www.idealista.com/en/areas/alquiler-viviendas/')
 $('#areaSearch').hidden=!allowed
 $('#areaSearch').href=allowed?link:''
 const rows=[]
 for(const x of data.rentals){
  const photos=[]
  for(const id of x.photos)photos.push(await readPhotoById(id))
  rows.push({...x,photos})
 }
 const saved=validateBackup({version:2,rows})
 const urls=new Set(saved.map(x=>x.url))
 return [...saved,...listings.filter(x=>!urls.has(x.url)).map(x=>fresh(x))]
}
function draw(){
 render()
 if($('#detail').open&&record())detail()
 $('#notice').textContent=''
 $('#feedback').textContent=''
 if(typeof findFakeProfiles==='function')findFakeProfiles().catch(fail)
 status((persistent?'':'Session only · Browser storage unavailable · ')+(rev?'Shared · Synced':'Shared workspace ready')+' · '+new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})+(rev?'':' · Import local data to bring over your changes'))
}
async function pull(force=false){
 await refresh()
 const photosChanged=(force||Date.now()-archiveChecked>120000)?await loadArchive():false
 if(photosChanged)draw()
 if(!force&&(await getWorkspace(false)).revision===rev){if($('#syncState').className==='error')status('Connected · Check any failed changes');return}
 const data=await migrateShared(await getWorkspace(true))
 const rows=await decode(data)
 rev=data.revision;all=rows
 const keep=new Set(data.rentals.flatMap(x=>x.photos))
 for(const [id,value] of picturesById)if(!keep.has(id)){picturesById.delete(id);idsByData.delete(value)}
 draw()
}
async function write(fn,retry=false){
 await refresh()
 const map=new Map(structuredClone(all).map(x=>[x.url,x]))
 let dirty=false
 fn(map,x=>{map.set(x.url,x);dirty=true})
 if(!dirty){await pull();return}
 status('Saving to Supabase…')
 const rows=[...map.values()],rentals=[]
 for(const x of rows){
  const photos=[]
  for(const data of x.photos)photos.push(await storePhoto(data))
  rentals.push({...x,photos})
 }
 const result=await request('/rest/v1/flat_radar?revision=eq.'+rev+'&select=revision','PATCH',{revision:rev+1,rentals},'return=representation')
 if(!result.length){
  await pull(true)
  if(retry)return write(fn,false)
  throw Error('The shared collection changed. The latest version is open. Please repeat your last edit.')
 }
 rev=result[0].revision
 const keep=new Set(rentals.flatMap(x=>x.photos))
 for(const [id,value] of picturesById)if(!keep.has(id)){picturesById.delete(id);idsByData.delete(value)}
 all=rows;draw()
}
function run(task){
 pending++
 const job=queue.then(task).catch(err=>{
  status('Not saved · '+err.message,true)
  render()
  throw err
 }).finally(()=>pending--)
 queue=job.catch(()=>{})
 return job
}
function forget(){
 auth=null;connected=false;rev=0
 $('#areaSearch').hidden=true
 $('#areaSearch').href=''
 picturesById.clear();idsByData.clear()
 archiveIndex.clear();archiveByListing.clear();fileCache.clear();archiveChecked=0
 persistent=false
}
async function connect(){
 status('Opening shared workspace…')
 $('#login').disabled=true
 const previous=all
 try{
  await refresh()
  const data=await migrateShared(await getWorkspace(true))
  const rows=await decode(data)
  await loadArchive()
  connected=true;rev=data.revision;all=rows
  tab=0;sub=0;selected=''
  controls();draw()
 }catch(e){
  forget();all=previous;controls();render();status('Local only · '+e.message,true);throw e
 }
}
async function importLocal(){
 const local=await new Promise((resolve,reject)=>{
  const q=db.transaction('rentals').objectStore('rentals').getAll()
  q.onsuccess=()=>resolve(q.result)
  q.onerror=()=>reject(q.error)
 })
 const compare=x=>JSON.stringify(x,(k,v)=>{
  if(['firstSeen','prices'].includes(k))return undefined
  if(k==='activity'&&!v.length)return undefined
  if(['touched','callback','viewing','declined','todo','legacyCall'].includes(k)&&!v)return undefined
  return v
 })
 const pristine=new Map(listings.map(x=>[x.url,compare(fresh(x))]))
 const changed=local.filter(x=>x.rooms!==1&&compare(x)!==pristine.get(x.url))
 if(!changed.length){status('No local changes to import.');return}
 if(!confirm('Upload '+changed.length+' local rentals with comments, phone numbers and photos? Both members will see them. Existing shared decisions take priority.'))return
 await write((map,put)=>changed.forEach(x=>put(mergeShared(matching(map,x.url),x))))
}
function poll(){
 if(connected&&!pending&&!document.hidden&&!document.querySelector('dialog[open]:not(#detail)'))run(()=>pull()).catch(()=>{})
}
async function init(){
 controls()
 $('#login').onclick=()=>{$('#loginError').textContent='';$('#auth').showModal()}
 $('#cancelAuth').onclick=()=>$('#auth').close()
 $('#auth').onclose=()=>{$('#password').value=''}
 $('#credentials').onsubmit=async e=>{
  e.preventDefault()
  $('#submitLogin').disabled=true
  $('#loginError').textContent='Signing in…'
  try{
   const data=await request('/auth/v1/token?grant_type=password','POST',{email:$('#email').value.trim(),password:$('#password').value})
   if(!$('#auth').open)return
   await loginLock(()=>remember(data))
   await connect()
   $('#auth').close()
  }catch(e){$('#loginError').textContent=e.message}
  finally{$('#password').value='';$('#submitLogin').disabled=false}
 }
 $('#syncNow').onclick=()=>run(()=>pull(true))
 $('#move').onclick=()=>run(importLocal)
 $('#logout').onclick=async()=>{
  if(pending){status('Wait for the current sync to finish.');return}
  $('body').inert=true
  status('Signing out…')
  await loginLock(async()=>{
   clearLogin()
   await request('/auth/v1/logout?scope=local','POST').catch(()=>{})
   forget()
  })
  location.reload()
 }
 window.addEventListener('storage',e=>{
  if(e.key!==sessionKey&&e.key!==null)return
  const latest=readLogin()
  if(latest&&latest.loginId===auth?.loginId){auth=latest;return}
  if(persistent||latest)location.reload()
 })
 window.addEventListener('beforeunload',e=>{if(pending){e.preventDefault();e.returnValue=''}})
 document.addEventListener('visibilitychange',poll)
 setInterval(poll,15000)
 try{
  let saved=readLogin()
  if(!saved){
   let legacy
   try{legacy=JSON.parse(sessionStorage.getItem(sessionKey)||'null')}catch{}
   if(legacy?.access_token&&legacy.refresh_token&&Number.isFinite(legacy.expires_at)){
    remember(legacy)
    saved=auth
   }
  }else{
   persistent=true
   try{sessionStorage.removeItem(sessionKey)}catch{}
  }
  if(saved){
   auth=saved
   $('main').inert=true
   try{await connect()}finally{$('main').inert=false}
  }
 }catch(e){forget();controls();status('Local only · '+e.message,true)}
}
return {init,archiveLinks,isArchived,archivedPhoto,get active(){return connected},update:(fn,retry=false)=>run(()=>write(fn,retry))}
})()
