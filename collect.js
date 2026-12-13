const observed=new Map()
let scheduled=false, sentGallery=''
function collect(){
 if(scheduled)return
 scheduled=true
 setTimeout(async()=>{
   scheduled=false
   const url=detailURL(location.href)
   if(url){
    const images=listingGallery(document,url)
    const advertiser=advertiserFrom(document,url)
    const dates=portalDates(document).get(rentalKey(url))
    const key=JSON.stringify([url,images,advertiser,dates])
    if((images.length||advertiser||dates)&&key!==sentGallery){
     sentGallery=key
     try{await chrome.runtime.sendMessage({type:'rental-gallery',url,images,advertiser,dates})}catch{sentGallery=''}
    }
    return
   }
   if(!/\/(?:alquiler-viviendas|alquiler\/viviendas|rental\/homes)\//.test(location.pathname))return
   const rows=parseListings(document,location.href)
   if(!rows.length)return
   for(const row of rows){
    if(!observed.has(row.url))observed.set(row.url,row.resultAt)
    row.resultAt=observed.get(row.url)
   }
   const prior=await chrome.storage.local.get(rows.map(x=>x.url))
   for(const x of rows)x.images=[...new Set([...x.images,...(prior[x.url]?.images||[])].filter(photoURL))].slice(0,8)
   const changed=rows.filter(x=>JSON.stringify(prior[x.url])!==JSON.stringify(x))
   if(changed.length)await chrome.storage.local.set(Object.fromEntries(changed.map(x=>[x.url,x])))
 },900)
}
new MutationObserver(collect).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src','srcset','data-src','data-srcset','data-original','data-lazy-src']})
collect()
