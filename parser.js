const localTowns='Oviedo|Gijón|Avilés|Siero|Lugones|Pola de Siero|La Fresneda|El Berrón|Colloto|Noreña|Llanera|Posada de Llanera|Lugo de Llanera|Soto de Llanera|Corvera de Asturias|Las Vegas|Los Campos|Trasona|Castrillón|Salinas|Piedras Blancas|Soto del Barco|Carreño|Candás|Gozón|Luanco|Villaviciosa|Quintueles|Quintes|Argüero|Villaverde|Sariego|Bimenes|Nava|Langreo|La Felguera|Sama|Mieres|San Martín del Rey Aurelio|Sotrondio|El Entrego|Grado|Las Regueras|Morcín|Ribera de Arriba|Riosa|Santo Adriano|Pravia|Muros de Nalón|Cudillero|Llanes|Ribadesella|Colunga|Caravia|Parres|Cangas de Onís|Arriondas|Cangas del Narcea|Grau|Valdés|Luarca|Navia|Tapia de Casariego|Pola de Lena|Lena|Aller|Laviana|Pola de Laviana|Quirós|Teverga|Proaza|Salas|Tineo|Cabrales|Castropol|Coaña|El Franco|Vegadeo|Taramundi|Piloña|Infiesto|Cabranes|San Claudio|La Corredoria|La Manjoya|La Florida|La Fresneda de Siero'.split('|')
function townKey(t){return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-_]+/g,' ').trim()}
function detectTown(url,title){
 const lookup=t=>localTowns.find(n=>townKey(n)===townKey(t))
 if(url.includes('fotocasa.es/')){
  const slug=url.split('/')[6]
  const city=lookup(slug.replace(/-asturias$/,''))
  if(city)return city
 }
 const parts=title.split(/,| · | - |\s+(?:en|in)\s+/i).reverse()
 for(const piece of parts){
  const city=lookup(piece.replace(/\s*\(Asturias\)$/i,''))
  if(city)return city
 }
 return ''
}
function rentalKey(url){
 const match=url.match(/^https:\/\/www\.fotocasa\.es\/(?:en\/rental\/home|es\/alquiler\/vivienda)\/([a-z0-9-]+)\/[^/?#]+\/(\d+)\/d$/)
 return match?'fotocasa:'+match[2]:url
}
const madridClock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'})
const madridDay=(now=new Date())=>madridClock.format(now)
function dayNumber(value){
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\d$/.test(value))return NaN
 const ms=Date.parse(value+'T00:00:00Z')
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===value?ms/86400000:NaN
}
function firstDay(x){
 if(Number.isFinite(dayNumber(x.firstSeen)))return x.firstSeen
 return [x.seen,...(x.prices||[]).map(p=>p.date)].filter(d=>Number.isFinite(dayNumber(d))).sort()[0]||''
}
function backfillDay(x){
 const day=firstDay(x)
 if(!day||x.firstSeen===day)return false
 x.firstSeen=day
 return true
}
function inDateRange(x,days,today){
 if(!days)return true
 const age=dayNumber(today)-dayNumber(firstDay(x))
 return age>=0&&age<Number(days)
}
function orderAdded(a,b,oldest=false){
 const left=firstDay(a),right=firstDay(b)
 if(!left||!right)return Number(!left)-Number(!right)
 return oldest?left.localeCompare(right):right.localeCompare(left)
}
const dateFields=['publishedDay','createdDay','alertDay']
function originDay(value){
 const day=typeof value==='string'?value.slice(0,10):''
 return Number.isFinite(dayNumber(day))&&day>='1990-01-01'&&day<=madridDay()?day:''
}
function mergeDates(a,b){
 const dates={}
 for(const k of dateFields){
  const values=[originDay(a?.[k]),originDay(b?.[k])].filter(Boolean).sort()
  if(values.length)dates[k]=k==='publishedDay'?values.at(-1):values[0]
 }
 return dates
}
function portalDates(root){
 const dates=new Map()
 const put=(key,o)=>{
  const d=mergeDates(dates.get(key),o)
  if(Object.keys(d).length)dates.set(key,d)
 }
 const script=root.querySelector?.('script#__initial_props__')
 if(script?.textContent)try{
  const data=JSON.parse(script.textContent)
  const items=data.initialSearch?.result?.resultsV2?.items||[]
  for(const item of [data.realEstateAdDetailEntityV2,...items]){
   if(!/^\d+$/.test(item?.propertyId))continue
   put('fotocasa:'+item.propertyId,{publishedDay:item.publicationDate,createdDay:item.creationDate})
  }
 }catch{}
 for(const script of root.querySelectorAll('script[type="application/ld+json"]')){
  if(!script.textContent)continue
  try{
   const data=JSON.parse(script.textContent)
   for(const node of Array.isArray(data)?data:(data['@graph']||[data])){
    const url=detailURL(node?.url||node?.['@id'])
    if(url&&/^(RealEstateListing|Apartment|House|Offer|Product|WebPage)$/.test(node['@type']))put(rentalKey(url),{publishedDay:node.datePublished||node.datePosted,createdDay:node.dateCreated})
   }
  }catch{}
 }
 return dates
}
function evidenceFor(text,reasons){
 const result=[]
 const rule={'MIR':/\bmir\b/i,'Student rental':/estudiante|student|curso|academic year/i,'Short-term rental':/temporada|temporal|vacacional|seasonal|short.term|temporary|corta |por dias|por semanas|septiembre a junio/i}
 for(const reason of reasons){
  const match=rule[reason]?.exec(text)
  if(!match)continue
  const phrase=text.slice(Math.max(0,match.index-45),match.index+70).trim()
  if(!result.includes(phrase))result.push(phrase)
 }
 return result
}
function parseListings(root,base=''){
  const found=new Map(),dates=portalDates(root)
  for(const a of root.querySelectorAll('a[href]')){
    let u
    try{u=new URL(a.getAttribute('href'),base||(/^\/(?:en\/rental|es\/alquiler)\//.test(a.getAttribute('href'))?'https://www.fotocasa.es/':'https://www.idealista.com/'))}catch{continue}
    if(u.hostname.endsWith('idealista.com'))u.pathname=u.pathname.replace(/^\/en\/inmueble\//,'/inmueble/')
    const ideal=/^(www\.)?idealista\.com$/.test(u.hostname)&&/^\/inmueble\/\d+\/?$/.test(u.pathname)
    const foto=/^(www\.)?fotocasa\.es$/.test(u.hostname)&&/^\/(?:es\/alquiler\/vivienda|en\/rental\/home)\/([a-z0-9-]+)\/[^/]+\/\d+\/d\/?$/.test(u.pathname)
    if(!ideal&&!foto)continue
    const url='https://www.'+(ideal?'idealista.com':'fotocasa.es')+u.pathname.replace(/\/?$/,ideal?'/':'')
    const title=(a.getAttribute('title')||a.textContent).trim().replace(/\s+/g,' ').replace(/^(piso|ático|apartamento|dúplex) (de alquiler )?en /i,'')
    if(title.length<4||title.length>170||/^(image|foto|ver más|más detalles)/i.test(title))continue
    let box=a
    for(let i=0;i<10&&box;i++,box=box.parentElement){
      if(box.querySelectorAll('a[href]').length>70)break
      const walker=document.createTreeWalker(box,4)
      const parts=[]
      while(walker.nextNode()){
        const n=walker.currentNode
        if(!n.parentElement?.closest('style,script,svg'))parts.push(n.nodeValue)
      }
      const t=parts.join(' ').replace(/\s+/g,' ')
      const prices=[...t.matchAll(/(?:€\s*(\d[\d.,]*)|(\d[\d.,]*)\s*€)\s*(?:\/\s*|per\s+)(?:mes|month|mo)\b/gi)]
      const rooms=t.match(/(\d+)\+?\s*(?:hab(?:s|itaciones)?|rooms?|beds?|bedrooms?|bdrms?|br)\b/i)
      if(!prices.length||!rooms)continue
      if(foto&&prices.length>1&&box.querySelectorAll('h3').length<=1&&prices.every(m=>m[0]===prices[0][0]))prices.length=1
      if(prices.length>1||/\bventa\b/i.test(title))break
      const price=Number((prices[0][1]||prices[0][2]).replace(/[.,]/g,''))
      const town=detectTown(url,title)
      if(!price||price>1100||+rooms[1]<2)break
      const info=classify(t+(foto?' '+u.pathname.split('/').filter(Boolean).at(-3).replaceAll('-',' '):'')),limited=!!info.reasons.length
      const portalPhones=Array.from(box.querySelectorAll('a[href^="tel:"]'),link=>link.getAttribute('href').slice(4).replace(/[ ().-]/g,'')).filter(v=>/^(?:\+34)?[6789]\d{8}$/.test(v))
      found.set(rentalKey(url),{url,title,...info,...dates.get(rentalKey(url)),screenEvidence:evidenceFor(t,info.reasons),images:resultPhotos(box,a,url),advertiser:advertiserFrom(a.closest?.("article")||box,url),portalPhones,town,c:localTowns.slice(0,2).indexOf(town),rooms:+rooms[1],price,area:+(t.match(/(\d+)\s*m²/)?.[1]||0),resultAt:Date.now(),limited,tag:limited?'Check rental terms':'',seen:madridDay()})
      break
    }
  }
  return [...found.values()]
}

function studentOnly(text){
 const t=text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ')
 const restricted=/\b(?:(?:solo|solamente|exclusiv[oa]s?|exclusivamente|unicamente)\s+(?:(?:para|a)\s+)?estudiantes?|estudiantes?\s+(?:exclusivamente|unicamente)|(?:only|exclusively)(?: for)? students?|students?[- ]only|student (?:accommodation|housing|rental)|alquiler (?:para |a )?estudiantes?|se alquila (?:a|para) estudiantes?|(?:curso (?:academico|escolar|20\d\d)|academic year))\b/g
 return Array.from(t.matchAll(restricted)).some(m=>{
  if(/\b(?:no|not|no se|no es|no es un|no es una)\s*$/.test(t.slice(0,m.index)))return false
  if(/^(?:\s*[,]?\s*(?:o|y|and|or|&)\s+|\s*[,/]\s*)(?:a |para |for )?(?:familias?|families|workers?|trabajador\w*|profesional\w*|professionals?|teachers?|profesores?|maestr\w*|parejas?|couples?)\b/.test(t.slice(m.index+m[0].length)))return false
  return true
 })
}
function correctStudentFlag(x){
 if(!x.reasons?.includes('Student rental')||x.studentRestriction===true)return false
 const text=[x.title,x.terms,x.tag].filter(Boolean).join('. ')
 if(studentOnly(text)||/^Students? · (Jan|Sep)/i.test(x.tag||''))return false
 // Older result cards sometimes retained only the label. Never infer exclusivity from that label.
 const other=classify(text).reasons
 x.reasons=[...new Set([...x.reasons.filter(r=>r!=='Student rental'),...other])]
 x.limited=x.reasons.length>0
 if(!x.limited){
  if(x.tag==='Check rental terms')x.tag=''
  if(x.fit==='no'&&!x.reviewed&&!x.declined&&!x.fake&&!x.activity?.some(e=>e.kind==='reject'||e.kind==='declined'))x.fit=''
 }
 return true
}
function classify(text){
 const t=text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ')
 const reasons=[]
 if(/\bmir\b/.test(t)&&!/\bno (?:se (?:admiten|aceptan) )?mir\b/.test(t))reasons.push('MIR')
 if(studentOnly(t))reasons.push('Student rental')
 if(/\b(?:temporadas?|temporal|corta (?:duracion|estancia)|vacacional|seasonal rental|temporary rental|short[- ]term|por (?:dias|semanas)|septiembre a junio)\b/.test(t.replace(/\b(?:no (?:se alquila |alquiler )?(?:por |de )?|fuera de |larga )temporadas?\b/g,'')))reasons.push('Short-term rental')
 const furniture=/\b(?:sin (?:amueblar|muebles)|no[- ]amueblado|unfurnished|not furnished|without furniture)\b/.test(t)?'no':/\b(?:semi[- ]?amueblad[oa]|parcialmente amueblad[oa])\b/.test(t)?'partial':/\b(?:amueblad[oa]|con muebles|furnished)\b/.test(t)?'yes':''
 const parking=/\b(?:sin|no (?:hay|tiene|dispone de)) (?:plaza de )?(?:garaje|parking)/.test(t)?'no':/(?:garaje|parking) (?:opcional|opc\.|aparte|por \d+)/.test(t)?'extra':/(?:garaje|parking) incluid[ao]|parking included/.test(t)?'included':/\b(?:garaje|parking)\b/.test(t)?'yes':''
 return {reasons,furniture,parking,studentRestriction:reasons.includes('Student rental')}
}
function photoURL(v){
 try{
  const u=new URL(v)
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&
    ((/^img\d*\.idealista\.com$/.test(u.hostname)&&/\/id\.pro\.es\.image\./.test(u.pathname))||
    (u.hostname==='static.fotocasa.es'&&/^\/images\/(ads|anuncio)\//.test(u.pathname)))
 }catch{return false}
}
function pictures(box){
 const sources=[]
 for(const el of box.querySelectorAll('img,source[srcset],meta[property="og:image"]')){
  for(const name of ['src','data-src','data-original','data-lazy-src','content'])sources.push(el.getAttribute(name))
  sources.push(el.currentSrc)
  for(const name of ['srcset','data-srcset']){
   for(const candidate of (el.getAttribute(name)||'').split(','))sources.push(candidate.trim().split(/\s+/)[0])
  }
 }
 return [...new Set(sources.filter(Boolean).map(s=>s.startsWith('//')?'https:'+s:s).filter(photoURL))].slice(0,6)
}
function resultPhotos(box,link,url){
 const direct=pictures(box)
 if(direct.length)return direct
 const article=link.closest?.('article')
 if(!article)return []
 const ids=new Set([...article.querySelectorAll('a[href]')].map(a=>a.getAttribute('href').match(/(?:inmueble|home\/[^/]+\/[^/]+|vivienda\/[^/]+\/[^/]+)\/(\d+)/)?.[1]).filter(Boolean))
 if(ids.size!==1||!url.includes('/'+[...ids][0]+'/'))return []
 return pictures(article)
}

function detailURL(href){
 try{
  const {origin,pathname}=new URL(href)
  if(origin==='https://www.idealista.com'&&/^\/(?:en\/)?inmueble\/\d+\/?$/.test(pathname))return origin+pathname.replace('/en/','/').replace(/\/?$/,'/')
  if(origin==='https://www.fotocasa.es'&&/^\/(?:es\/alquiler\/vivienda|en\/rental\/home)\/[a-z0-9-]+\/[^/]+\/\d+\/d\/?$/.test(pathname))return origin+pathname.replace(/\/$/,'')
 }catch{}
 return ''
}
function listingGallery(root,url){
 if(!url)return []
 const canonical=root.querySelector('link[rel="canonical"]')?.href
 if(canonical&&rentalKey(detailURL(canonical))!==rentalKey(url))return []
 const ideal=url.startsWith('https://www.idealista.com/')
 const nodes=[...root.querySelectorAll('meta[property="og:image"],img')].filter(el=>{
  if(el.tagName==='META')return true
  if(el.closest('article,aside,[class*="recommend"],[class*="similar"]'))return false
  if(!ideal)return /^(Photo|Foto) \d+ /i.test(el.alt||'')
  return !!el.closest('#main-multimedia, #multimedia-container, .detail-multimedia, .multimedia-container, [class*="gallery"], [class*="Gallery"]')
 })
 return pictures({querySelectorAll:()=>nodes}).filter(u=>new URL(u).hostname.endsWith(ideal?'.idealista.com':'.fotocasa.es'))
}

// A profile key belongs to one portal. Never infer identity from a display name.
function profileFromLink(value,listing,name=''){
 try{
  const base=new URL(listing), u=new URL(value,base)
  if(u.protocol!=='https:'||u.hostname.replace(/^www\./,'')!==base.hostname.replace(/^www\./,''))return null
  const m=u.pathname.match(/^\/(?:[a-z]{2}\/)?pro\/([a-z0-9][a-z0-9_-]{1,119})(?:\/|$)/i)
  if(!m)return null
  const slug=m[1].toLowerCase()
  const ideal=base.hostname.endsWith('.idealista.com')
  return {key:(ideal?'idealista:':'fotocasa:')+slug,url:base.origin+(ideal?'/pro/':'/es/pro/')+slug+'/',name:String(name||'').trim().replace(/\s+/g,' ').slice(0,100)}
 }catch{return null}
}
function advertiserFrom(root,url){
 if(!root?.querySelectorAll)return null
 if(root.nodeType===1){
  const ids=new Set()
  for(const a of root.querySelectorAll('a[href]')){
   try{const id=detailURL(new URL(a.getAttribute('href'),url).href);if(id)ids.add(rentalKey(id))}catch{}
  }
  if(ids.size>1||ids.size===1&&!ids.has(rentalKey(url)))return null
 }
 const canonical=root.querySelector?.('link[rel="canonical"]')?.getAttribute('href')
 if(canonical){
  try{if(rentalKey(detailURL(new URL(canonical,url).href))!==rentalKey(url))return null}catch{return null}
 }
 const found=new Map()
 for(const a of root.querySelectorAll('a[href*="/pro/"]')){
  if(a.closest?.('footer,nav,[class*="recommend"],[class*="similar"],[class*="related"]'))continue
  if(root.nodeType===9||root.nodeType===11){
   if(!a.closest?.('[class*="advertiser" i],[class*="agency" i],[class*="contact" i],[class*="professional" i],[class*="publisher" i],[class*="provider" i],[class*="seller" i],[data-testid*="advertiser" i],[data-testid*="agency" i],[data-testid*="contact" i],#contact-container,.professional-name'))continue
  }
  const ad=profileFromLink(a.getAttribute('href'),url,a.querySelector?.('img[alt]')?.getAttribute('alt')||a.textContent)
  if(ad&&(!found.has(ad.key)||!found.get(ad.key).name))found.set(ad.key,ad)
 }
 return found.size===1?[...found.values()][0]:null
}
function decisionMarker(value){
 const t=typeof value==='string'?value.trim():''
 if(/^so(?:\s*[-‐‑‒–—]+\s*|\s+)so[.!]*$/i.test(t))return 'maybe'
 if(/^fake[.!]*$/i.test(t))return 'fake'
 return ''
}
function withoutMaybe(text){
 if(typeof text!=='string')return text
 const kept=text.split(/\r?\n/).filter(line=>decisionMarker(line)!=='maybe')
 return kept.length===text.split(/\r?\n/).length?text:kept.join('\n').trim()
}
function migrateDecision(x){
 if(!x||!x.flag||!Array.isArray(x.comments))return false
 const events=x.activity||[]
 const last=[...events].reverse().find(e=>['reject','reopen','visit','declined'].includes(e.kind))
 const notes=[...x.comments.map(n=>n.text),...(last?.kind==='reject'?[last.note]:[])].flatMap(t=>String(t||'').split(/\r?\n/))
 if(x.fake===undefined&&notes.some(n=>decisionMarker(n)==='fake')&&!x.declined&&!x.viewing&&last?.kind!=='reopen'){
  x.fake=true;x.watch=true;x.maybe=false;x.fit='no';x.reviewed=true;x.todo=false;x.callback='';x.touched=true
  return true
 }
 if(x.fake||x.declined||x.viewing||x.rooms===1||x.fit!=='no'||!notes.some(n=>decisionMarker(n)==='maybe'))return false
 x.comments=x.comments.map(n=>({...n,text:withoutMaybe(n.text)})).filter(n=>n.text)
 for(const e of events)if(e.kind==='reject'&&e.note)e.note=withoutMaybe(e.note)
 x.maybe=true;x.fit='';x.reviewed=true;x.touched=true;x.flag[3]=false
 return true
}
