/* IDPZ V55 — real operation feedback, no simulated progress. */
(function(root){
 'use strict';
 const nativeFetch=root.fetch.bind(root), active=new Map();
 let next=0, showTimer, slowTimer, surface, lastCount=0;
 const doc=root.document;
 const reduced=()=>root.matchMedia('(prefers-reduced-motion: reduce)').matches;
 function describe(path,method){
  if(path.includes('/login'))return 'A iniciar sessão';
  if(path.includes('/logout'))return 'A terminar sessão';
  if(path.includes('/password'))return 'A actualizar palavra-passe';
  if(path.includes('/export'))return 'A preparar relatório';
  if(path.includes('/physical-sale'))return 'A registar venda';
  if(path.includes('/submit/bookings'))return 'A registar reserva';
  if(path.includes('/submit/orders'))return 'A registar pedido';
  if(path.includes('/submit/messages'))return 'A enviar mensagem';
  if(path.includes('/availability'))return 'A verificar disponibilidade';
  if(path.includes('/manual-payment'))return 'A guardar pagamento';
  if(path.includes('/booking-rate')&&method!=='GET')return 'A guardar tarifa';
  if(method!=='GET'&&method!=='HEAD')return 'A guardar alterações';
  return 'A carregar informações';
 }
 function update(){
  if(!doc.body)return;
  if(!surface){surface=doc.createElement('div');surface.id='ipz-operation-status';surface.hidden=true;surface.setAttribute('role','status');surface.setAttribute('aria-live','polite');surface.innerHTML='<span class="ipz-operation-track" aria-hidden="true"></span><span class="ipz-operation-pill"><span class="ipz-operation-spinner" aria-hidden="true"></span><span data-motion-label></span></span>';doc.body.append(surface);}
  const items=[...active.values()];
  const label=items.length>1?'A processar operações':items[0]?.label||'';
  const slow=items.some(x=>Date.now()-x.start>=8000);
  const text=label+(slow?' — está a demorar mais do que o habitual.':'…');
  surface.querySelector('[data-motion-label]').textContent=items.length?text:'';
  for(const dialog of doc.querySelectorAll('dialog[open]')){
   let local=dialog.querySelector(':scope > .ipz-dialog-progress');
   const relevant=items.some(x=>x.dialog===dialog);
   if(relevant&&!local){local=doc.createElement('div');local.className='ipz-dialog-progress';local.setAttribute('role','status');dialog.append(local);}
   if(local){local.hidden=!relevant||surface.hidden;local.textContent=relevant?text:'';}
  }
 }
 function changed(){
  if(active.size===0){clearTimeout(showTimer);clearTimeout(slowTimer);showTimer=slowTimer=undefined;if(surface)surface.hidden=true;update();lastCount=0;return;}
  if(lastCount===0){showTimer=setTimeout(()=>{if(!active.size)return;update();if(surface)surface.hidden=false;update();},160);slowTimer=setTimeout(update,8000);}
  lastCount=active.size;update();
 }
 function begin(label){const id=++next;active.set(id,{label,start:Date.now(),dialog:doc.querySelector('dialog[open]')});changed();return ()=>{if(active.delete(id))changed();};}
 function trackedFetch(input,opts,background=false){
  let url;try{url=new URL(typeof input==='string'?input:input.url||String(input),root.location.href);}catch{return nativeFetch(input,opts);}
  if(background||url.origin!==root.location.origin||!url.pathname.startsWith('/api/'))return nativeFetch(input,opts);
  const method=String(opts?.method||input?.method||'GET').toUpperCase();
  const finish=begin(describe(url.pathname,method));
  // Fetch resolves at headers; keep feedback active until JSON/blob/text is consumed.
  let pending;try{pending=nativeFetch(input,opts);}catch(error){finish();throw error;}
  return pending.then(response=>{
   const fallback=setTimeout(finish,1000);
   for(const name of ['json','blob','text','arrayBuffer','formData','bytes']){
    if(typeof response[name]!=='function')continue;
    const read=response[name].bind(response);
    try{Object.defineProperty(response,name,{configurable:true,value:function(...args){clearTimeout(fallback);try{return Promise.resolve(read(...args)).finally(finish);}catch(error){finish();throw error;}}});}catch{/* native response may be immutable */}
   }
   if(!response.body){clearTimeout(fallback);finish();}
   return response;
  },error=>{finish();throw error;});
 }
 root.IPZMotion={fetch:trackedFetch,async run(label,work){const finish=begin(label);try{return await work();}finally{finish();}},get pending(){return active.size;}};
 function dismissLoader(){const loader=doc.getElementById('ld');if(!loader)return;loader.classList.add('ipz-loader-done');loader.setAttribute('aria-hidden','true');if(reduced())loader.remove();else setTimeout(()=>loader.remove(),240);}
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',dismissLoader,{once:true});else dismissLoader();
 // Only animate controls that existing business logic actually disables after interaction.
 function watchControl(event){const target=event.type==='submit'?(event.submitter||event.target.querySelector('button[type=submit]')):event.target.closest?.('button,input[type=submit]');if(!target||target.disabled)return;queueMicrotask(()=>{if(!target.isConnected||!target.disabled)return;target.dataset.ipzPendingControl='1';const observer=new MutationObserver(()=>{if(!target.disabled){delete target.dataset.ipzPendingControl;observer.disconnect();}});observer.observe(target,{attributes:true,attributeFilter:['disabled']});});}
 doc.addEventListener('click',watchControl,true);doc.addEventListener('submit',watchControl,true);
 root.addEventListener('hashchange',()=>root.requestAnimationFrame(()=>{if(reduced())return;const target=doc.body.classList.contains('adm')?doc.querySelector('#adc'):doc.querySelector('.view.on');target?.animate?.([{opacity:.65},{opacity:1}],{duration:220,easing:'ease-out'});}));
})(window);
