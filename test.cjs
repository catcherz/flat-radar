const assert=require('node:assert/strict'),fs=require('fs')
const cloud={active:false},nodes={},document={addEventListener(){},querySelector:s=>nodes[s]??={addEventListener(){},value:'',selectedIndex:0},querySelectorAll:()=>[],createTreeWalker:box=>({nextNode(){this.currentNode={nodeValue:box.text};return box.text&&!this.used++},used:0})},window={addEventListener(){}},confirm=()=>true
let disk=new Map()
const mock={transaction(){
 const tx={objectStore:()=>({getAll(){const q={result:structuredClone([...disk.values()])};queueMicrotask(()=>{q.onsuccess();tx.oncomplete()});return q},put(x){disk.set(x.url,structuredClone(x))}})}
 return tx
}}
eval(['listings','parser','app'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n').split('start().then')[0]+`
;(async()=>{
db=mock
$('#price').value=1000;$('#rooms').value='2'
await merge(listings)
function count(n){render();assert.equal($('#count').textContent,n+(n===1?' rental':' rentals'))}
count(12);$('#city').value='0';count(5);$('#source').value='Fotocasa';count(1);$('#city').value=$('#source').value=''
selected=all[0].url
$('#detail').open=true
for(const text of ['Test','Another <comment>']){
 $('#comment').value=text;await $('#commentForm').onsubmit({preventDefault(){}})
}
assert.equal(record().comments.length,2)
assert($('#history').innerHTML.includes('&lt;comment&gt;'))
$('#phone').value='+34 600 000 000'
await $('#phoneForm').onsubmit({preventDefault(){}})
await change(selected,x=>{x.flag[4]=x.flag[5]=true;x.fit='yes';x.reviewed=true;x.photos.push('data:image/jpeg;base64,YQ==')})
await merge([{...listings[0],price:825}])
assert.equal(record().phones[0],'+34600000000')
assert.equal(record().price,825)
assert.equal(record().comments.length,2)
for(tab of [2,4,5,6])count(1)
tab=8;count(11);tab=9;count(3);tab=7;count(3)
assert.equal(all.filter(x=>x.images.length).length,6)
assert.equal(classify('Sin amueblar, garaje incluido').furniture,'no')
assert.equal(classify('No se admiten estudiantes').reasons.length,0)
assert.equal(classify('alquiler de temporada').reasons.length,1)
assert.equal(canonical('https://idealista.com/inmueble/123?utm=abc'),'https://www.idealista.com/inmueble/123/')
const restricted=all.at(-1)
await change(restricted.url,x=>{x.reviewed=true;x.fit='yes';x.parking='no';x.manualParking=true})
await merge([listings.at(-1)])
count(2);tab=9;count(2)
assert.equal(all.at(-1).parking,'no')
tab=0;count(13)
await merge([{url:canonical('https://idealista.com/inmueble/123'),price:0,rooms:0,area:0,c:-1,title:'New',seen:'2026-12-12'}])
count(14)
const copy=validateBackup(JSON.parse(JSON.stringify({version:2,rows:all})))
assert.deepEqual(copy[0].photos,record().photos)
copy[0].photos.push('bad');assert.throws(()=>validateBackup({version:2,rows:copy}))
const a={text:'900 €/mes 2 hab. 80 m²',textContent:'Piso en Centro, Oviedo',querySelectorAll:s=>s.includes('tel:')?[{getAttribute:()=> 'tel:+34 600 000 000'}]:[],getAttribute:k=>k==='href'?selected:null}
assert.equal(parseListings({querySelectorAll:()=>[a]})[0].portalPhones[0],'+34600000000')
const common=structuredClone(record())
const other=structuredClone(common)
other.fit='no';other.comments.push({text:'Shared comment',time:Date.now()+1});other.flag[1]=true
const combined=mergeShared(common,other)
assert.equal(combined.fit,'yes')
assert.equal(combined.comments.length,common.comments.length+1)
assert.equal(combined.flag[1],true)
assert.equal(mergeShared(combined,other).comments.length,combined.comments.length)
console.log('PASS')
})()
`)
