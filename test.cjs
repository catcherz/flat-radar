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
const card=(text,id=777)=>parseListings({querySelectorAll:()=>[{...a,text,textContent:'Flat in Gijón',getAttribute:k=>k==='href'?'/en/inmueble/'+id+'/':null}]})[0]
const one=card('750€/month Parking included 1 bed. 50 m²')
assert.equal(one,undefined)
const expensive=card('1,100 €/month 2 bed. 73 m²',778)
const both=card('1.001 €/mes 2 hab. 45 m²',779)
assert(!card('1,101€/month 2 beds'))
assert(!card('800€/month 0 beds'))
assert(!needsReview(fresh(card('1.000 €/mes 2 hab.'))))
const student=fresh(card('1,100€/month 2 bed. ONLY STUDENTS'))
assert(matches(student,7)&&matches(student,9)&&!matches(student,10))
await merge([expensive,both])
tab=10;$('#price').value='1100';$('#rooms').value='2';count(2)
assert($('#grid').innerHTML.includes('€1 over budget'))
tab=0;count(14)
const previous=fresh({...both,rooms:1,url:'https://www.idealista.com/inmueble/777/'})
previous.comments.push({text:'Preserved',time:Date.now()})
await update((map,put)=>put(previous))
count(14);tab=11;count(1);assert.equal(all.at(-1).comments[0].text,'Preserved')
tab=0
await merge([{...expensive,price:995}])
count(15)
assert.equal(all.find(x=>x.url===expensive.url).prices[0].price,1100)
tab=10;count(1)
assert.equal(validateBackup({version:2,rows:all}).filter(needsReview).length,1)
const fotoCard=(city,price)=>parseListings({querySelectorAll:()=>[{...a,text:'New '+price+' € /month 2 rooms·2 bath·75 m²·2nd floor',textContent:'Flat with elevator in Calle Valdés Salas, Oviedo',getAttribute:k=>k==='href'?'/en/rental/home/'+city+'/air-conditioning-lift-furnished-pets-not-allowed/191637395/d?from=list':null}]})[0]
const en=fotoCard('oviedo','600')
assert.equal(en.rooms,2);assert.equal(en.area,75);assert.equal(en.price,600)
assert.equal(en.furniture,'yes')
assert.equal(canonical(en.url+'?from=list'),en.url)
assert.equal(card('1.000 €/mes 1 hab.'),undefined)
assert.equal(card('650 €/month 1 room'),undefined)
assert.equal(fotoCard('aviles','600'),undefined)
assert.equal(fotoCard('oviedo','1.290'),undefined)
const es={...en,url:en.url.replace('en/rental/home','es/alquiler/vivienda').replace('lift-furnished','ascensor-amueblado')}
await merge([es])
await change(es.url,x=>x.comments.push({text:'Keep',time:Date.now()}))
await merge([en])
assert.equal(all.filter(x=>rentalKey(x.url)===rentalKey(es.url)).length,1)
assert.equal(all.find(x=>x.url===es.url).comments[0].text,'Keep')
console.log('PASS')
})()
`)
