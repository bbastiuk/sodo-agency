(()=>{
 const root=document.documentElement, lead=document.getElementById('heroLead'), original=lead.textContent
 const group=document.querySelector('.compare')
 const select=(value,write)=>{
  root.dataset.study=value
  group.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.value===value)))
  lead.textContent=value==='D'?lead.dataset.short:original
  if(write){
    const u=new URL(location.href)
    u.searchParams.set('hero',value)
    history.replaceState(history.state,'',u)
    window.dispatchEvent(new Event('resize'))
  }
 }
 group.addEventListener('click',e=>{if(e.target.matches('button'))select(e.target.value,true)})
 select(new URLSearchParams(location.search).get('hero')==='E'?'E':'D',false)
})()