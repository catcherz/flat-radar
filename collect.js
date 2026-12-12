let timer
function collect(){
 clearTimeout(timer)
 timer=setTimeout(()=>{
   const rows=parseListings(document,location.href)
   if(rows.length)chrome.storage.local.set(Object.fromEntries(rows.map(x=>[x.url,x])))
 },800)
}
new MutationObserver(collect).observe(document.body,{childList:true,subtree:true})
collect()
