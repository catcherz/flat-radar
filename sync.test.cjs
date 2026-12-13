const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
let state={revision:0,rentals:[]}
const photos=new Map()
const src='https://static.fotocasa.es/images/ads/removed'
let archiveReads=0,broken=false
const file={image:'data:image/png;base64,YQ==',digest:require('node:crypto').createHash('sha256').update('a').digest('hex')}
async function fetchModel(path,init){
 const url=new URL(path),body=init.body&&JSON.parse(init.body)
 let result
 if(url.pathname.includes('token'))result={access_token:'access',refresh_token:'refresh',expires_in:3600}
 else{
  assert.equal(init.headers.Authorization,'Bearer access')
  if(url.pathname.endsWith('flat_portal_files')){
   assert.equal(init.method,'GET')
   if(url.searchParams.has('id')){
    assert.equal(url.searchParams.get('id'),'eq.456')
    archiveReads++
    result=[broken?{...file,digest:'wrong'}:file]
   }else result=[{id:456,source:src,listing_urls:['demo']}]
  }else if(url.pathname.endsWith('flat_photos')){
   if(body)photos.set(body.digest,body.image)
   else result=[{image:photos.get(url.searchParams.get('digest').slice(3))}]
  }else if(init.method==='PATCH'){
   if(url.searchParams.get('revision')==='eq.'+state.revision){
    state=body;result=[{revision:state.revision}]
   }else result=[]
  }else result=[state]
 }
 return {ok:true,text:async()=>JSON.stringify(result)||''}
}
function device(){
 const nodes={},$=key=>nodes[key]??={value:'',open:false,close(){this.open=false},showModal(){this.open=true}}
 const env={console,crypto,atob,photoURL:s=>s===src,structuredClone,TextEncoder,AbortSignal,URL,fetch:fetchModel,document:{addEventListener(){},querySelector:()=>null},window:{addEventListener(){}},sessionStorage:{getItem(){},setItem(){},removeItem(){}},setInterval(){},$,all:[],tab:0,selected:'',render(){},listings:[{url:'demo',photos:[],comments:[]}],fresh:x=>structuredClone(x),validateBackup:x=>x.rows,validImage:x=>x.startsWith('data:image/')}
 vm.runInNewContext(fs.readFileSync('parser.js','utf8')+'\n'+fs.readFileSync('cloud.js','utf8')+';this.client=cloud',env)
 return {env,$,async connect(){await env.client.init();$('#login').onclick();await $('#credentials').onsubmit({preventDefault(){}});assert(env.client.active)},write:fn=>env.client.update((map,put)=>{let x=map.get('demo');fn(x);put(x)}),read:()=>$('#syncNow').onclick()}
}
;(async()=>{
 const a=device(),b=device()
 await a.connect();await b.connect()
 assert.equal(archiveReads,0)
 const rental={url:'demo',images:[]}
 assert.equal(a.env.client.archiveLinks(rental)[0],src)
 assert.equal(a.env.client.isArchived(src),true)
 assert.equal(await a.env.client.archivedPhoto(src),file.image)
 assert.equal(await a.env.client.archivedPhoto(src),file.image)
 assert.equal(archiveReads,1)
 broken=true
 assert.equal(await b.env.client.archivedPhoto(src),src)
 broken=false
 assert.equal(await b.env.client.archivedPhoto(src),file.image)
 assert.equal(archiveReads,3)
 assert.equal(rental.images.length,0)
 await a.write(x=>{x.comments.push('Test');x.photos.push('data:image/png;base64,YQ==')})
 assert.equal(photos.size,1)
 await assert.rejects(b.write(x=>x.comments.push('stale')),/shared collection changed/)
 assert.equal(b.env.all[0].comments[0],'Test')
 assert.equal(b.env.all[0].photos[0],a.env.all[0].photos[0])
 await b.write(x=>{x.comments.push('Second');x.bidet='yes';x.manualBidet=true;x.activity=[{kind:'reject',reason:'Too small · No parking',at:42}]})
 await a.read()
 assert.equal(a.env.all[0].comments[1],'Second')
 assert.equal(a.env.all[0].bidet,'yes')
 assert.equal(a.env.all[0].activity[0].reason,'Too small · No parking')
 await a.write(x=>x.photos=[])
 await b.read()
 assert.equal(b.env.all[0].photos.length,0)
 await a.write(x=>x.comments.push('Together A'))
 await b.env.client.update((map,put)=>{const x=map.get('demo');x.comments.push('Together B');put(x)},true)
 await a.read()
 assert.equal(a.env.all[0].comments.slice(-2).join(','),'Together A,Together B')
 await a.write(x=>{x.touched=true;x.activity=[{kind:'reply',call:false}]})
 await b.read()
 assert.equal(b.env.all[0].touched,true)
 assert.equal(b.env.all[0].activity[0].kind,'reply')
 state.rentals.push({url:'mixed',tag:'Check rental terms',photos:[],fit:'no',reviewed:false,flag:{},comments:[{text:'Keep notes',time:4}],limited:true,reasons:['Student rental'],terms:'Ideal para familias y estudiantes'})
 state.rentals.push({url:'old',seen:'2026-12-13',prices:[{date:'2026-12-02'}],fit:'no',reviewed:true,flag:{},comments:[{text:'so-so',time:1},{text:'Keep',time:2}],photos:[],activity:[{kind:'reject',note:'so so'}]})
 state.rentals.push({url:'fraud',fit:'no',flag:{},comments:[],photos:[],activity:[{kind:'reject',note:'fake'}]})
 state.revision++
 const prior=state.revision
 await a.read()
 await b.read()
 assert.equal(state.revision,prior+1)
 assert.equal(b.env.all.find(x=>x.url==='old').maybe,true)
 const mixed=b.env.all.find(x=>x.url==='mixed')
 assert.equal(mixed.fit,'')
 assert.equal(mixed.limited,false)
 assert.equal(mixed.comments[0].text,'Keep notes')
 assert.equal(state.rentals.find(x=>x.url==='old').comments.length,1)
 assert.equal(state.rentals.find(x=>x.url==='old').comments[0].text,'Keep')
 assert.equal(state.rentals.find(x=>x.url==='old').activity[0].note,'')
 assert.equal(b.env.all.find(x=>x.url==='fraud').fake,true)
 assert.equal(state.rentals.find(x=>x.url==='old').firstSeen,'2026-12-02')
 const key='flat-radar-session-v1'
 function store(){
  const m=new Map()
  return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}
 }
 const persistent=store()
 const reopen=()=>{
  const d=device()
  d.env.localStorage=persistent
  d.env.sessionStorage=store()
  d.env.location={reload(){}}
  return d
 }
 const first=reopen()
 first.$('#password').value='not-saved'
 await first.connect()
 assert(!persistent.getItem(key).includes('not-saved'))
 const next=reopen()
 await next.env.client.init()
 assert(next.env.client.active)
 const old=JSON.parse(persistent.getItem(key))
 persistent.setItem(key,JSON.stringify({...old,expires_at:1}))
 const refreshed=reopen()
 await refreshed.env.client.init()
 assert(refreshed.env.client.active)
 assert(JSON.parse(persistent.getItem(key)).expires_at>1)
 const offline=reopen()
 offline.env.fetch=async()=>{throw Error('offline')}
 await offline.env.client.init()
 assert(!offline.env.client.active)
 assert(persistent.getItem(key))
 await refreshed.$('#logout').onclick()
 assert(!persistent.getItem(key))
 const after=reopen()
 await after.env.client.init()
 assert(!after.env.client.active)
 const legacy=reopen()
 legacy.env.sessionStorage.setItem(key,JSON.stringify(old))
 await legacy.env.client.init()
 assert(legacy.env.client.active)
 assert(persistent.getItem(key))
 assert(!legacy.env.sessionStorage.getItem(key))
 console.log('PASS · backfill, persistent login, refresh, temporary outage, sign out and legacy session')
 console.log('PASS · two devices, photo round trip, private archive, integrity failure and retry')
})()
