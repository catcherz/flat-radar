let scheduled=false
function collect(){
 if(scheduled)return
 scheduled=true
 setTimeout(async()=>{
   scheduled=false
   const rows=parseListings(document,location.href)
   if(!rows.length)return
   const prior=await chrome.storage.local.get(rows.map(x=>x.url))
   for(const x of rows)x.images=[...new Set([...x.images,...(prior[x.url]?.images||[])].filter(photoURL))].slice(0,8)
   const changed=rows.filter(x=>JSON.stringify(prior[x.url])!==JSON.stringify(x))
   if(changed.length)await chrome.storage.local.set(Object.fromEntries(changed.map(x=>[x.url,x])))
 },900)
}
new MutationObserver(collect).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src','srcset','data-src','data-srcset','data-original','data-lazy-src']})
collect()
