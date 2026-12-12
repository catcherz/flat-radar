const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
let state={revision:0,rentals:[]}
const photos=new Map()
async function fetchModel(path,init){
 const url=new URL(path),body=init.body&&JSON.parse(init.body)
 let result
 if(url.pathname.includes('token'))result={access_token:'access',refresh_token:'refresh',expires_in:3600}
 else{
  assert.equal(init.headers.Authorization,'Bearer access')
  if(url.pathname.endsWith('flat_photos')){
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
 const env={console,crypto,structuredClone,TextEncoder,AbortSignal,URL,fetch:fetchModel,document:{addEventListener(){},querySelector:()=>null},window:{addEventListener(){}},sessionStorage:{getItem(){},setItem(){},removeItem(){}},setInterval(){},$,all:[],tab:0,selected:'',render(){},listings:[{url:'demo',photos:[],comments:[]}],fresh:x=>structuredClone(x),validateBackup:x=>x.rows,validImage:x=>x.startsWith('data:image/')}
 vm.runInNewContext(fs.readFileSync('cloud.js','utf8')+';this.client=cloud',env)
 return {env,$,async connect(){await env.client.init();$('#login').onclick();await $('#credentials').onsubmit({preventDefault(){}});assert(env.client.active)},write:fn=>env.client.update((map,put)=>{let x=map.get('demo');fn(x);put(x)}),read:()=>$('#syncNow').onclick()}
}
;(async()=>{
 const a=device(),b=device()
 await a.connect();await b.connect()
 await a.write(x=>{x.comments.push('Test');x.photos.push('data:image/png;base64,YQ==')})
 assert.equal(photos.size,1)
 await assert.rejects(b.write(x=>x.comments.push('stale')),/shared collection changed/)
 assert.equal(b.env.all[0].comments[0],'Test')
 assert.equal(b.env.all[0].photos[0],a.env.all[0].photos[0])
 await b.write(x=>x.comments.push('Second'))
 await a.read()
 assert.equal(a.env.all[0].comments[1],'Second')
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
 console.log('PASS · two simulated devices, revision conflict, photo round trip')
})()
