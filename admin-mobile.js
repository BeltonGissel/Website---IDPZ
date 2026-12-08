/* V52 — navegação mobile baseada nas permissões da navegação original. */
(function(){'use strict';
 const mq=matchMedia('(max-width: 980px)');
 const primary=[['admin-pedidos','Compras','bag'],['admin-reservas','Reservas','check'],['admin','Home','home'],['admin-calendario','Calendário','calendar']];
 const paths={bag:'<path d="M4 7h16l-1 14H5L4 7Z M9 9V6a3 3 0 0 1 6 0v3"/>',check:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>',home:'<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-14 4h3m4 0h3m-10 4h3"/>',more:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',arrow:'<path d="m9 6 6 6-6 6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>'};
 function icon(n){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[n]+'</svg>';}
 function make(tag,cls){const e=document.createElement(tag);e.className=cls;return e;}
 function labelTables(root){root.querySelectorAll('.ipz-admin-state-table table').forEach(table=>{const heads=[...table.querySelectorAll('thead th')].map(x=>x.textContent.trim());table.querySelectorAll('tbody tr').forEach(row=>[...row.cells].forEach((cell,i)=>{if(cell.hasAttribute('data-mobile-label')||cell.colSpan>1)return;cell.dataset.mobileLabel=heads[i]||'';if(i<row.cells.length-1){const wrap=document.createElement('div');wrap.className='ipz-mobile-cell-value';while(cell.firstChild)wrap.append(cell.firstChild);cell.append(wrap);}}));});}
 function refresh(){
  const root=document.querySelector('#adm .ad-wrap');if(!root)return;
  labelTables(root);if(root.querySelector('.ipz-mobile-nav'))return;
  const sidebar=root.querySelector('.ad-sb');if(!sidebar)return;
  const links=Array.from(sidebar.querySelectorAll('a.nl[href]'));
  const active=sidebar.querySelector('a.nl.on')?.getAttribute('href');
  const nav=make('nav','ipz-mobile-nav');nav.setAttribute('aria-label','Navegação administrativa mobile');
  primary.forEach(([id,label,shape])=>{const href='#'+id,allowed=links.some(a=>a.getAttribute('href')===href);const a=make(allowed?'a':'span','ipz-mobile-item'+(id==='admin'?' ipz-mobile-home':'')+(active===href?' is-current':''));if(allowed)a.href=href;else a.setAttribute('aria-disabled','true');if(active===href)a.setAttribute('aria-current','page');a.innerHTML='<span class="ipz-mobile-symbol">'+icon(shape)+'</span><span>'+label+'</span>';nav.append(a);});
  const more=make('button','ipz-mobile-item ipz-mobile-more');more.type='button';more.setAttribute('aria-haspopup','dialog');more.setAttribute('aria-controls','ipz-mobile-menu');more.setAttribute('aria-expanded','false');more.innerHTML='<span class="ipz-mobile-symbol">'+icon('more')+'</span><span>Mais</span>';if(active&&!primary.some(([id])=>'#'+id===active)){more.classList.add('is-current');more.setAttribute('aria-current','page');}nav.append(more);
  const menu=make('dialog','ipz-mobile-menu');menu.id='ipz-mobile-menu';menu.setAttribute('aria-labelledby','ipz-mobile-title');menu.innerHTML='<div class="ipz-mobile-sheet-handle" aria-hidden="true"></div><header><h2 id="ipz-mobile-title">Mais</h2><button type="button" class="ipz-mobile-close" aria-label="Fechar menu">'+icon('close')+'</button></header><div class="ipz-mobile-menu-links"></div>';
  const list=menu.querySelector('.ipz-mobile-menu-links');links.filter(a=>!primary.some(([id])=>a.getAttribute('href')==='#'+id)).forEach(a=>{const item=make('a','ipz-mobile-menu-link');item.href=a.getAttribute('href');const text=document.createElement('span');text.textContent=Array.from(a.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim()||a.textContent.trim();item.append(text);if(item.getAttribute('href')===active)item.setAttribute('aria-current','page');const chevron=make('span','ipz-mobile-chevron');chevron.innerHTML=icon('arrow');item.append(chevron);list.append(item);});
  const exit=make('button','ipz-mobile-menu-link ipz-mobile-exit');exit.type='button';exit.textContent='Terminar sessão';exit.addEventListener('click',()=>{menu.close();root.querySelector('[data-logout]')?.click();});list.append(exit);
  root.append(nav,menu);
  more.addEventListener('click',()=>{if(!menu.open){menu.showModal();more.setAttribute('aria-expanded','true');}});
  menu.querySelector('.ipz-mobile-close').addEventListener('click',()=>menu.close());
  menu.addEventListener('click',e=>{if(e.target===menu||e.target.closest('a'))menu.close();});
  menu.addEventListener('close',()=>{more.setAttribute('aria-expanded','false');if(mq.matches&&more.isConnected)more.focus();});
 }
 function boot(){const adm=document.getElementById('adm');if(!adm)return;new MutationObserver(refresh).observe(adm,{childList:true,subtree:true});refresh();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
 mq.addEventListener('change',e=>{if(!e.matches)document.querySelector('.ipz-mobile-menu[open]')?.close();});
})();
