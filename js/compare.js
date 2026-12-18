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
;(()=>{
 const head=document.querySelector('.headline')
 const fit=()=>{
  if(document.documentElement.dataset.study!=='D')return
  const limit=Math.min(head.clientWidth,innerWidth<=620?Infinity:head.parentElement.clientWidth*.68)
  for(const line of head.children){
   line.style.setProperty('--fit',Math.min(1.1,(limit-2)/line.offsetWidth))
  }
 }
 document.fonts.ready.then(fit)
 if('ResizeObserver' in window)new ResizeObserver(fit).observe(head)
 window.addEventListener('resize',fit)
 fit()
})()

;(()=>{
 const form=document.querySelector('#form')
 if(!form || typeof HTMLDialogElement==='undefined' || !HTMLDialogElement.prototype.showModal)return
 const dialog=document.createElement('dialog')
 dialog.id='brief'
 dialog.setAttribute('aria-labelledby','formT')
 const close=document.createElement('button')
 close.className='closeBrief'
 close.type='button'
 close.setAttribute('aria-label',({uk:'Закрити форму',pl:'Zamknij formularz',en:'Close form'})[document.documentElement.lang]||'Close')
 close.innerHTML='<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 4L16 16M4 16L16 4"/></svg>'
 dialog.append(close)
 document.body.append(dialog)
 const slot=document.createElement('div')
 form.before(slot)
 const launchers=document.querySelectorAll('a[href="#form"]')
 for(const a of launchers){
  a.setAttribute('aria-haspopup','dialog')
  a.addEventListener('click',e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.defaultPrevented)return
   e.preventDefault()
   if(dialog.open)return
   slot.style.height=form.offsetHeight+'px'
   dialog.append(form)
   dialog.showModal()
   dialog.scrollTop=0
  })
 }
 close.addEventListener('click',()=>dialog.close())
 dialog.addEventListener('close',()=>{
   if(dialog.open)return
   slot.after(form)
   slot.style.height=''
 })
})()
