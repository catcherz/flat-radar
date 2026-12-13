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
{
 assert(rejectionReasons.includes('Listing unavailable'))
 assert.equal(madridDay(new Date('2026-12-12T23:15:00Z')),'2026-12-13')
 assert.equal(madridDay(new Date('2026-06-02T22:15:00Z')),'2026-06-03')
 const day='2026-12-13'
 const sample=fresh({...listings[0],seen:'2026-12-10'})
 const again=fresh({...listings[0],seen:day},sample)
 assert.equal(again.firstSeen,'2026-12-10')
 assert.equal(again.seen,day)
 assert.equal(fresh({...listings[0],seen:'2026-12-11'},again).seen,day)
 assert.equal(firstDay({seen:day,prices:[{date:'2026-12-07'}]}),'2026-12-07')
 assert(addedLabel({seen:day},day).includes('Added today'))
 assert(addedLabel({seen:'2026-12-12'},day).includes('Added yesterday'))
 assert(addedLabel({seen:'2025-12-12'},day).includes('12 Dec 2025'))
 assert(addedLabel({},day).includes('Date unknown'))
 assert(!inDateRange(again,'3',day))
 assert(inDateRange(again,'7',day))
 assert(inDateRange({seen:'2026-12-11'},'3',day))
 assert(!inDateRange({seen:'2026-12-14'},'7',day))
 const savedRows=all
 all=[{...sample,title:'First item',firstSeen:'2025-11-30'},{...sample,title:'Second item',firstSeen:madridDay(),touched:true}]
 $('#addedRange').value='1';count(1)
 $('#addedRange').value='';$('#sort').selectedIndex=3;count(2)
 assert($('#grid').innerHTML.indexOf('First item')>$('#grid').innerHTML.indexOf('Second item'))
 $('#sort').selectedIndex=4;render()
 assert($('#grid').innerHTML.indexOf('First item')<$('#grid').innerHTML.indexOf('Second item'))
 all=savedRows;$('#sort').selectedIndex=0;render()
}
function count(n){render();assert.equal($('#count').textContent,n+(n===1?' rental':' rentals'))}
count(12)
{
 const row=all.find(x=>matches(x,0)&&x.price<=1000&&x.rooms>=2)
 assert.equal(row.bidet,'')
 $('#bidet').value='unknown';count(12)
 const editBidet=value=>$('#grid').onchange({target:{value,dataset:{field:'bidet'},closest:()=>({dataset:{url:row.url}})}})
 await editBidet('yes')
 $('#bidet').value='yes';count(1)
 await editBidet('no')
 count(0)
 $('#bidet').value='no';count(1)
 const changed=all.find(x=>x.url===row.url)
 assert.equal(fresh(row,changed).bidet,'no')
 assert.equal(mergeShared(row,changed).bidet,'no')
 await editBidet('')
 $('#bidet').value='';count(12)
}
$('#city').value='0';count(5);$('#source').value='Fotocasa';count(1);$('#city').value=$('#source').value=''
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
count(13)
assert(matches(all.at(-1),15)&&matches(all.at(-1),18))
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
tab=0;count(13)
const previous=fresh({...both,rooms:1,url:'https://www.idealista.com/inmueble/777/'})
previous.comments.push({text:'Preserved',time:Date.now()})
await update((map,put)=>put(previous))
count(13);tab=11;count(1);assert.equal(all.at(-1).comments[0].text,'Preserved')
tab=0
await merge([{...expensive,price:995}])
count(14)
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
assert.equal(fotoCard('aviles','600').town,'Avilés')
assert.equal(fotoCard('oviedo','1.290'),undefined)
const es={...en,url:en.url.replace('en/rental/home','es/alquiler/vivienda').replace('lift-furnished','ascensor-amueblado')}
await merge([es])
await change(es.url,x=>x.comments.push({text:'Keep',time:Date.now()}))
await merge([en])
assert.equal(all.filter(x=>rentalKey(x.url)===rentalKey(es.url)).length,1)
assert.equal(all.find(x=>x.url===es.url).comments[0].text,'Keep')
const target=all[1].url
const now=()=>all.find(x=>x.url===target)
const ev=(kind,call=true,when='')=>({kind,call,when,at:Date.now(),id:crypto.randomUUID(),note:'Test'})
await change(target,x=>{x.flag[4]=true;x.todo=true})
assert(matches(now(),12)&&matches(now(),4)&&!matches(now(),5))
for(let i=0;i<2;i++)await change(target,x=>logEvent(x,ev('missed')))
assert.equal(logged(now()),2)
assert(matches(now(),12)&&matches(now(),4)&&matches(now(),5))
await change(target,x=>logEvent(x,ev('retry',true,'2027-01-03T11:00')))
assert.equal(now().callback,'2027-01-03T11:00')
await merge([listings[1]])
assert.equal(logged(now()),3)
await change(target,x=>logEvent(x,ev('declined')))
assert(matches(now(),14)&&!matches(now(),0)&&!matches(now(),12)&&!matches(now(),7))
assert(matches(now(),4))
await change(target,x=>logEvent(x,ev('reopen',false)))
assert(matches(now(),0))
await change(target,x=>logEvent(x,ev('visit',true,'2027-01-04T14:00')))
assert.equal(logged(now()),5)
assert(matches(now(),13)&&!matches(now(),12))
await change(target,x=>logEvent(x,ev('reschedule',false,'2027-01-05T14:00')))
assert.equal(logged(now()),5)
assert.equal(now().viewing,'2027-01-05T14:00')
await change(target,x=>logEvent(x,ev('done',false)))
assert(!matches(now(),13))
await change(target,x=>logEvent(x,ev('reject',false)))
assert(matches(now(),7)&&!matches(now(),14))
const restored=validateBackup(JSON.parse(JSON.stringify({version:2,rows:[now()]})))[0]
assert.equal(logged(restored),5)
assert.equal(mergeShared(now(),restored).activity.length,now().activity.length)
const older=fresh(listings[0]);older.flag[5]=true
assert.equal(logged(older),1)
logEvent(older,ev('spoke'));assert.equal(logged(older),2)
const byText=fresh(listings[1]);logEvent(byText,ev('visit',false,'2027-02-01T10:00'))
assert(matches(byText,13)&&!matches(byText,5))
assert(calendarFile(byText).includes('DTSTART:20270201T090000Z'))
assert(calendarFile({...byText,viewing:'2027-07-01T10:00'}).includes('DTSTART:20270701T080000Z'))
const chat=fresh(listings[0])
assert(isUntouched(chat))
logEvent(chat,ev('sent',false))
assert(!isUntouched(chat)&&matches(chat,2)&&matches(chat,4)&&logged(chat)===0)
chat.todo=true
logEvent(chat,ev('reply',false))
assert(matches(chat,12)&&matches(chat,2)&&logged(chat)===0)
logEvent(chat,ev('waiting',false,'2027-07-02T10:00'))
assert(!chat.todo&&matches(chat,0)&&logged(chat)===0)
logEvent(chat,ev('visit',false,'2027-07-03T11:00'))
assert(!matches(chat,0)&&matches(chat,13)&&logged(chat)===0)
logEvent(chat,{...ev('declined',false),reason:'Already rented'})
assert(matches(chat,16)&&matches(chat,14)&&!matches(chat,13)&&logged(chat)===0)
assert(historyBlock(chat).includes('Already rented'))
const edited=fresh({...en,manualTown:true,town:'Luanco',c:-1})
assert.equal(townOf(fresh(en,edited)),'Luanco')
assert.equal(detectTown('https://www.idealista.com/inmueble/123/','Flat in Calle Oviedo, Lugones'),'Lugones')
assert.equal(detectTown('https://www.idealista.com/inmueble/123/','Calle Oviedo, 10'),'')
navigate(0)
assert.equal($('nav').innerHTML.split('data-tab').length,6)
assert($('#grid').innerHTML.indexOf('>New <')>=0&&$('#grid').innerHTML.indexOf('>New <')<$('#grid').innerHTML.indexOf('>In progress <'))
const untouched=all.find(x=>matches(x,0)&&isUntouched(x))
const key=untouched.url
const before=all.filter(x=>matches(x,0)&&matches(x,17)).length
sub=17;count(before)
await change(key,x=>x.flag[1]=true);await change(key,x=>x.flag[1]=false)
await merge([untouched]);count(before)
assert(isUntouched(all.find(x=>x.url===key)))
const secondPhoto='https://static.fotocasa.es/images/anuncio/2026/12/08/123/456.jpg?rule=web_948x542_ar'
assert(photoURL(secondPhoto))
assert(!photoURL(secondPhoto.replace('static.fotocasa.es','example.org')))
const elem={getAttribute:k=>k==='data-src'?secondPhoto:null}
const article={querySelectorAll:s=>s==='a[href]'?[{getAttribute:()=>en.url}]:[elem]}
assert.deepEqual(resultPhotos({querySelectorAll:()=>[]},{closest:()=>article},en.url),[secondPhoto])
assert.deepEqual(resultPhotos({querySelectorAll:()=>[]},{closest:()=>article},listings[0].url),[])
const priorPhotos=fresh(es);priorPhotos.comments.push({text:'Keep notes',time:4})
const photoMap=new Map([[es.url,priorPhotos]])
let writes=0
function photoPut(x){photoMap.set(x.url,x);writes++}
for(let i=0;i<2;i++)assert(addMissingPictures(photoMap,photoPut,{...en,images:[secondPhoto]}))
assert.equal(writes,1)
assert.deepEqual(photoMap.get(es.url),{...priorPhotos,images:[secondPhoto]})
assert.equal(detailURL('https://www.idealista.com/en/inmueble/97534843/?x=1'),'https://www.idealista.com/inmueble/97534843/')
assert.equal(detailURL('https://www.idealista.com/en/areas/alquiler-viviendas/'),'')
assert.equal(detailURL(en.url+'?x=3'),en.url)
const galleryRoot={querySelector:()=>({href:es.url}),querySelectorAll:()=>[{...elem,tagName:'IMG',alt:'Photo 1 of flat',closest:()=>null}]}
assert.deepEqual(listingGallery(galleryRoot,en.url),[secondPhoto])
assert.deepEqual(listingGallery(galleryRoot,en.url.replace('191637395','191637398')),[])
assert.deepEqual(listingGallery({...galleryRoot,querySelectorAll:()=>[{...elem,tagName:'IMG',alt:'Photo 1 of flat',closest:()=>true}]},en.url),[])
const sharedSample=all.find(x=>matches(x,0)&&isUntouched(x))
const link=secondPhoto
cloud.active=true
cloud.archiveLinks=r=>r.url===sharedSample.url?[link]:r.images
cloud.isArchived=v=>v===link
cloud.archivedPhoto=async v=>'data:image/jpeg;base64,YQ=='
navigate(0)
assert($('#grid').innerHTML.includes('data-archived="'+link+'"'))
assert(isUntouched(sharedSample))
selected=sharedSample.url
detail()
assert($('#remote').innerHTML.includes('1 of 1 saved in shared database'))
const testImage={isConnected:true,dataset:{archived:link}}
await loadSaved(testImage)
assert.equal(testImage.src,'data:image/jpeg;base64,YQ==')
cloud.active=false
assert(!photoAttr(link).includes('data-archived'))
const closedSample=fresh({...listings[0],price:1090})
closedSample.fit='no';closedSample.reviewed=true
closedSample.comments=[{text:' SO – so. ',time:1},{text:'Keep my parking note',time:2}]
closedSample.activity=[ev('missed'),{...ev('reject',false),note:'so-so'}]
assert(migrateDecision(closedSample))
assert(!migrateDecision(closedSample))
assert.deepEqual(closedSample.comments,[{text:'Keep my parking note',time:2}])
assert.equal(closedSample.activity[0].note,'Test')
assert.equal(closedSample.activity[1].note,'')
assert(matches(closedSample,19)&&matches(closedSample,0)&&!matches(closedSample,16)&&!isUntouched(closedSample))
assert(fresh(listings[0],closedSample).maybe)
const refused=fresh(listings[1])
refused.comments=[{text:'so-so',time:1}]
logEvent(refused,ev('declined'))
assert(!migrateDecision(refused))
assert.equal(refused.comments.length,1)
const oldFlag=fresh(listings[0])
oldFlag.fit='no';oldFlag.comments=[{text:'Fake!',time:1}]
assert(migrateDecision(oldFlag))
assert(matches(oldFlag,21)&&matches(oldFlag,16)&&!matches(oldFlag,7))
assert.equal(oldFlag.comments[0].text,'Fake!')
const adA=profileFromLink('/pro/demo-agent/alquiler-viviendas/',oldFlag.url,'Demo')
assert.equal(adA.key,'idealista:demo-agent')
assert(!profileFromLink('https://www.fotocasa.es/es/pro/demo-agent/',oldFlag.url))
const adB=profileFromLink('/es/pro/demo-agent/',en.url,'Demo')
const ref={...oldFlag,advertiser:adA}
const same={...fresh(listings[1]),advertiser:adA}
const different={...fresh(en),advertiser:adB}
all=[ref,same,different]
assert.equal(watchedBy(same),ref)
assert(matches(same,15)&&matches(same,20)&&!matches(same,0))
assert(!watchedBy(different))
assert(!watchedBy(fresh(listings[1])))
same.trustedProfile=adA.key
assert(matches(same,0))
same.trustedProfile=''
ref.watch=false
assert(matches(same,0))
ref.watch=true
assert.equal(fresh(listings[0],ref).advertiser.key,adA.key)
const anchor=href=>({getAttribute:()=>href,textContent:'Agent'})
assert.equal(advertiserFrom({querySelectorAll:()=>[anchor('/pro/demo-agent/')]},oldFlag.url).key,adA.key)
assert.equal(advertiserFrom({querySelectorAll:()=>[anchor('/pro/demo-agent/'),anchor('/pro/other/')]},oldFlag.url),null)
logEvent(ref,ev('reopen',false))
assert(!migrateDecision(ref)&&!ref.fake)
markMaybe(ref,true)
assert(ref.maybe)
logEvent(ref,ev('visit',false,'2027-01-05T17:00'))
assert(!ref.maybe&&matches(ref,13))
const historical=fresh(listings[0])
historical.fit='no';historical.comments=[{text:'so-so'+String.fromCharCode(10)+'Keep my note',time:2}]
assert(migrateDecision(historical))
assert.equal(historical.comments[0].text,'Keep my note')
assert.equal(decisionMarker('not fake'), '')
const flagged=fresh(listings[0])
markFake(flagged);all=[flagged,same];same.trustedProfile=''
const previousPage=portalPage
window.fetch=()=>{}
portalPage=async url=>({advertiser:adA})
cloud.active=true
cloud.update=async fn=>fn(new Map(all.map(x=>[x.url,x])),row=>{all=all.map(x=>row.url===x.url?row:x)})
await findFakeProfiles()
assert.equal(advertiser(all[0]).key,adA.key)
assert.equal(sectionOf(same),15)
assert.equal(matches(same,20),true)
assert.equal(matches(same,21),false)
assert.equal(isUntouched(same),true)
portalPage=previousPage
{
 cloud.active=false
 const rental=all[0]
 disk.set(rental.url,structuredClone(rental))
 $('#eventDialog').showModal=()=>{}
 $('#eventDialog').close=()=>{}
 const choose=reason=>$('#reasonChoices').onclick({target:{dataset:{reason},setAttribute(){}}})
 openEvent(rental,'reject')
 choose('Poor condition');choose('No bidet')
 $('#eventNote').value='Bathroom'
 await $('#eventForm').onsubmit({preventDefault(){}})
 const saved=disk.get(rental.url)
 assert.equal(saved.fit,'no')
 assert.equal(saved.activity.at(-1).note,'Bathroom')
 assert.equal(saved.activity.at(-1).reason,'Poor condition · No bidet')
 assert(activityCard(saved,()=> '').includes('Poor condition · No bidet'))
 logEvent(saved,{id:'undo1',kind:'reopen',at:Date.now()})
 assert(!activityCard(saved,()=> '').includes('Poor condition'))
 assert(historyBlock(saved).includes('Poor condition'))
 openEvent(saved,'reject')
 assert.equal(selectedReasons.size,0)
 choose('Fake')
 assert.equal($('#saveEvent').textContent,'Mark as fake')
 await $('#eventForm').onsubmit({preventDefault(){}})
 assert.equal(disk.get(rental.url).fake,true)
 assert.equal(disk.get(rental.url).watch,true)
}
{
 const sample=fresh(listings[0])
 assert(activityCard(sample).includes('data-action="maybe"'))
 assert(activityCard({...sample,fit:'yes',reviewed:true}).includes('data-action="maybe"'))
 assert(activityCard({...sample,manualBidet:true}).includes('data-action="maybe"'))
 logEvent(sample,ev('sent',false))
 assert.equal(contactState(sample).title,'Waiting for reply')
 assert(!activityCard(sample).includes('Maybe'))
 assert(!activityCard(sample).includes('Mark fake'))
 logEvent(sample,ev('missed'))
 logEvent(sample,ev('missed',true,'2027-01-03T11:00'))
 logEvent(sample,ev('reply',false))
 assert.equal(contactState(sample).title,'Call again')
 assert(activityCard(sample).includes('2 unanswered calls'))
 assert(activityCard(sample).includes('Reply received'))
 assert(activityCard(sample).includes('11:00'))
 assert(!activityCard(sample).includes('Maybe'))
 logEvent(sample,ev('waiting'))
 assert.equal(contactState(sample).title,'Waiting for their call')
 logEvent(sample,ev('visit',false,'2027-02-01T10:00'))
 assert(activityCard(sample).includes('Manage viewing'))
 assert(activityCard(sample).includes('Add to calendar'))
 assert(!activityCard(sample).includes('Maybe'))
 logEvent(sample,ev('cancel',false))
 logEvent(sample,{...ev('reject',false),reason:'Poor condition'})
 assert(activityCard(sample).includes('Poor condition'))
 assert(!activityCard(sample).includes('Maybe'))
}
{
 const kept=all,oldTab=tab,oldSub=sub
 const english='https://www.fotocasa.es/en/rental/home/castrillon/furnished/191600001/d'
 const spanish='https://www.fotocasa.es/es/alquiler/vivienda/castrillon/amueblado/191600001/d'
 const one=fresh({...listings[0],url:spanish,c:-1,town:'Castrillón',seen:'2026-12-10',images:[secondPhoto]})
 assert.equal(detectTown(english,'Fotocasa'),'Castrillón')
 assert.equal(rentalKey(canonical(english)),rentalKey(spanish))
 assert(lookupInput(english+'?from=mail')(one))
 assert(lookupInput('191600001')(one))
 one.touched=true;one.manualParking=true;one.manualBidet=true;one.flag[1]=true
 one.comments=[{text:'Review',time:4}]
 assert(isUntouched(one)&&canDefer(one))
 one.flag[3]=true
 all=[one];tab=0;sub=17
 $('#q').value=english;$('#city').value='1'
 render()
 assert($('#grid').innerHTML.includes('Found in · Archive'))
 $('#city').value='';$('#q').value=''
 one.flag[3]=false
 const two=fresh({...listings[0],url:english.replace('191600001','191600002'),c:-1,town:one.town,images:[secondPhoto.split('?')[0]],seen:'2026-12-12'})
 all=[one,two]
 assert.equal(returnSignal(two).prior,one)
 assert(matches(two,22)&&matches(two,15))
 assert(!returnSignal(one))
 assert(!returnSignal({...two,area:two.area+1}))
 assert(!returnSignal({...two,images:[]}))
 assert(!returnSignal({...two,url:english}))
 assert(!returnSignal({...two,dismissedReturn:returnSignal(two).key}))
 assert(returnPanel({...two,relistedFrom:one.url}).includes('Earlier listing'))
 const rejection={...ev('reject',false),at:Date.now()-10000,reason:'Listing unavailable'}
 logEvent(one,rejection)
 assert(!returnSignal(one))
 const repeat=fresh({...one,resultAt:rejection.at-1},one)
 assert(!returnSignal(repeat))
 const back=fresh({...one,resultAt:Date.now()},one)
 assert(matches(back,22)&&matches(back,16)&&matches(back,15))
 assert.equal(firstDay(back),'2026-12-10')
 assert.equal(back.comments.length,1)
 back.dismissedReturn=returnSignal(back).key
 assert(!returnSignal(back))
 all=kept;tab=oldTab;sub=oldSub
}
{
 for(const msg of ['Ideal para docentes, estudiantes o familias','Students and families welcome','No se alquila a estudiantes','Not only for students','Se alquila a estudiantes o familias','Suitable for teachers, students or families with children','Cerca del campus de estudiantes']){
  assert(!classify(msg).reasons.includes('Student rental'),msg)
 }
 for(const msg of ['Solo para estudiantes','Alquiler para estudiantes','EXCLUSIVAMENTE ESTUDIANTES','Students only','ONLY STUDENTS','curso académico 2027/28']){
  assert(classify(msg).reasons.includes('Student rental'),msg)
 }
 const prev={...fresh(listings[0]),reviewed:false,fit:'no',terms:'Ideal para estudiantes y familias',reasons:['Student rental'],tag:'Check rental terms',limited:true}
 assert(correctStudentFlag(prev))
 assert.equal(prev.fit,'')
 assert.equal(prev.tag,'')
 assert(!correctStudentFlag(prev))
 const only={...prev,...classify('only students'),limited:true,fit:'no',terms:''}
 assert(!correctStudentFlag(only))
 const old={...prev,fit:'no',reasons:['Student rental'],terms:'',limited:true}
 assert(correctStudentFlag(old))
 assert.equal(old.fit,'')
 for(const extra of [{reviewed:true},{fake:true},{declined:true},{activity:[{kind:'reject'}]},{terms:'Alquiler de temporada'},{terms:'MIR 2027-28'}]){
  const saved={...prev,fit:'no',reasons:['Student rental'],limited:true,...extra}
  correctStudentFlag(saved)
  assert.equal(saved.fit,'no')
 }
}
{
 const auto=fresh(card('800 €/month 2 bed. Alquiler de temporada'))
 assert.equal(decisionType(auto),'auto')
 assert(matches(auto,23)&&!matches(auto,24))
 assert(activityCard(auto).includes('Alquiler de temporada'))
 assert(activityCard(auto).includes('Auto-rejected by Flat Radar'))
 const accept=structuredClone(auto)
 reviewAuto(accept,'keepActive',1,'a')
 assert.equal(accept.fit,'yes')
 assert.equal(decisionType(accept),'')
 reviewAuto(auto,'confirmAuto',1,'b')
 assert(matches(auto,24)&&!matches(auto,23))
 assert(decisionBox(auto).includes('Confirmed after automatic review'))
 assert(decisionBox(auto).includes('Short-term rental'))
 const legacy={...auto,activity:[]}
 assert(matches(legacy,25)&&!matches(legacy,24))
 assert(decisionBox(legacy).includes('Reason not recorded'))
 assert.equal(decisionType({...legacy,declined:true}),'declined')
 assert(cardNote({...auto,comments:[{text:'<b>hi</b>',time:1}]}).includes('&lt;b&gt;'))
 const data={realEstateAdDetailEntityV2:{propertyId:12345678,creationDate:'2024-01-03T19:20:00'},initialSearch:{result:{resultsV2:{items:[{propertyId:12345678,publicationDate:'2024-01-05T16:00:00'},{propertyId:23456789,publicationDate:'2023-12-20'}]}}}}
 const dates=portalDates({querySelector:()=>({textContent:JSON.stringify(data)}),querySelectorAll:()=>[]})
 assert.deepEqual(dates.get('fotocasa:12345678'),{publishedDay:'2024-01-05',createdDay:'2024-01-03'})
 const old={...fresh(en),comments:[{text:'keep',time:4}],fit:'no',reviewed:true,firstSeen:'2025-01-01'}
 const batch=parseDateBatch('f191637395_20240105_20240103_20240108.i191637395_20240101__')
 const [updated]=dateUpdates([old],batch)
 assert.equal(updated.createdDay,'2024-01-03')
 assert.equal(updated.alertDay,'2024-01-08')
 assert.equal(updated.publishedDay,'2024-01-05')
 assert.equal(updated.firstSeen,old.firstSeen)
 assert.equal(updated.comments[0].text,'keep')
 assert.equal(updated.fit,'no')
 assert.equal(dateUpdates([updated],batch).length,0)
 assert.equal(fresh(en,updated).publishedDay,updated.publishedDay)
 assert.equal(mergeShared(updated,old).alertDay,updated.alertDay)
 assert.equal(originDay('2025-02-31'),'')
 assert.equal(originDay('2099-01-01'),'')
 assert(originLabel(updated).includes('Published'))
 assert(originLabel({alertDay:'2024-01-08'}).includes('Email alert'))
 assert(datePanel(updated).includes('Created on Fotocasa'))
}
console.log('PASS')
})()
`)
