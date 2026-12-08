// Testes locais sem acesso ao Neon. Executar: npm run check
'use strict';
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const adminPage=fs.readFileSync('admin.html','utf8');
const server=fs.readFileSync('server.js','utf8');
let count=0;
for(const file of fs.readdirSync('.').filter(x=>x.endsWith('.js'))){
 cp.execFileSync(process.execPath,['--check',file],{stdio:'pipe'});count++;
}
const links=[...(html+adminPage).matchAll(/<(?:link|script)[^>]+(?:href|src)=["']([^"']+)["']/gi)].map(m=>m[1]).filter(x=>!x.startsWith('data:')&&!x.startsWith('https:')&&!x.startsWith('http:')&&!x.startsWith('#'));
for(const link of links){
 const name=link.split(/[?#]/)[0];
 assert(fs.existsSync(name),`Recurso referenciado mas inexistente: ${name}`);
 assert(server.includes("'"+name+"'"),`Ficheiro não autorizado no servidor: ${name}`);
}
for(const asset of ['booking-whatsapp.css']){
 assert(server.includes("'"+asset+"'"),`Recurso não permitido: ${asset}`);
}
assert(server.includes('ipz_audit_log'),'Falta a tabela de auditoria');
assert(server.includes('ipz_bookings_request_id'),'Falta idempotência das reservas');
assert(html.includes('wa.me')||fs.readFileSync('script.js','utf8').includes('wa.me'),'Falta fluxo do WhatsApp');
console.log(`OK: ${count} ficheiros JS válidos, ${links.length} referências HTML verificadas, recursos públicos e verificações básicas da API.`);

assert(server.includes("/api/admin/reports/export"),'Falta exportação mensal');
assert(server.includes("allowedReportMonth"),'Falta limite de retenção de relatórios');
const client=fs.readFileSync('script.js','utf8');
assert(client.includes('admin-relatorios'),'Falta navegação Relatórios');
assert(client.includes('ipzCreatedThisMonth'),'Falta reinício visual mensal');

const path = require("node:path");
// Verificações de publicação: nenhuma demonstração deve ser criada nem aparecer na interface.
const publicationServer=fs.readFileSync(path.join(__dirname,'server.js'),'utf8');
const publicationHTML=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
if(publicationServer.includes('seedDemoTournaments()'))throw Error('O servidor ainda inicializa torneios de demonstração');
if(/\[por preencher\]|PRODUTOS E PREÇOS DE EXEMPLO|\[Texto editável/.test(publicationHTML))throw Error('Existem textos provisórios no website');

// V34 — regressões de rotas e interface, sem modificar dados Neon.
const calendarClient=fs.readFileSync('admin-calendar.js','utf8');
const calendarCSS=fs.readFileSync('admin-calendar.css','utf8');
assert(adminPage.includes('admin-calendar.js?v=56')&&adminPage.includes('admin-calendar.css?v=34'),'O calendário não está ligado ao HTML');
assert(client.includes('admin-calendario')&&client.includes('window.IPZCalendar.render()'),'Falta navegação para Calendário');
for(const token of ['/api/admin/calendar','ipz_court_blocks','rescheduleBooking','createCourtBlock','deleteCourtBlock','blockConflicts']){
 assert(server.includes(token),'Falta funcionalidade no servidor: '+token);
}
for(const token of ['dayGrid','weekGrid','monthGrid','data-cal-reschedule','data-cal-status','wa.me/','data-cal-block']){
 assert(calendarClient.includes(token),'Falta funcionalidade no calendário: '+token);
}
assert(calendarCSS.includes('#CFF902'),'Cor institucional do calendário incorrecta');
console.log('OK: testes de estrutura da V34, rotas de calendário, bloqueios, reagendamento e WhatsApp.');

// V35 — Verifica que a gestão de painéis é autorizada no servidor e está ligada ao menu.
const permissionsClient=fs.readFileSync('admin-panels.js','utf8');
for(const token of ['ipz_access_panels','ipz_staff_users','hashPassword','verifyPassword','normalizePermissions','requireAccess','/api/admin/switch-panel','/api/admin/staff','/api/admin/panels']){
 assert(server.includes(token),'Falta segurança/funcionalidade de perfis: '+token);
}
for(const token of ['data-profile-toggle','admin-gerir-paineis','profileMenu','IPZ_PANELS']){
 assert(client.includes(token),'Falta menu do utilizador: '+token);
}
for(const token of ['ipz-profile-form','create-panel','create-user','data-delete-panel','data-delete-staff','permEditor','data-edit-toggle','data-select-profile','data-profile-tab']){
 assert(permissionsClient.includes(token),'Falta gestão de painéis/utilizadores: '+token);
}
assert(adminPage.includes('admin-panels.js?v=55')&&adminPage.includes('admin-panels.css?v=37'),'Os ficheiros V36 não estão ligados ao HTML');
assert(server.includes("requireAccess(s,c+'.edit')"),'As alterações de estado devem validar permissões no servidor');
assert(server.includes("requireAccess(s,sm[1]+'.view')"),'Os dados privados devem verificar permissões');
console.log('OK: V36 — grelha de avatares circulares, botões de rodapé, formulários de permissões e rotas protegidas.');

// V37: um painel criado deve gerar credenciais de login na mesma transacção.
assert(server.includes('function validateStaffPassword('),'Falta validação de palavra-passe no servidor');
assert(server.includes('await tx(async db=>{')&&server.includes('username,hashPassword(pw),[id]'),'Criação atómica de painel e login em falta');
assert(permissionsClient.includes('name="username"')&&permissionsClient.includes('name="email"')&&permissionsClient.includes('name="password"'),'O formulário do painel requer nome de utilizador, email e senha');
assert(client.includes('ipz-profile-initial-only'),'Falta menu de utilizador compacto');
assert(!client.includes('Trocar painel'),'A opção Trocar painel não deve aparecer');
assert(!client.includes('data-panel-switch'),'A troca de painel deve ter sido removida do menu');
console.log('OK: V37 — credenciais por painel e menu apenas com a inicial.');

// V38: criação de torneios exclusiva do Admin, capa vinculada à foto existente e galeria editorial.
const community=fs.readFileSync('community.js','utf8');
const communityCSS=fs.readFileSync('community.css','utf8');
assert(!html.includes('id="ipz-tournament-public"'),'Formulário público de torneios ainda presente');
assert(!html.includes('data-create-tournament'),'Botão público de criação de torneios ainda presente');
assert(server.includes("if(r==='/api/tournaments'&&m==='POST')return error(res,403"),'POST público não está bloqueado');
assert(server.includes("requireAccess(s,'tournaments.edit')"),'Autorização para gestão de torneios em falta');
assert(server.includes("/cover$/")&&server.includes("tournament_id=$1"),'Endpoint de capa não encontrado');
assert(community.includes('ipz-editorial-gallery')&&communityCSS.includes('ipz-editorial-photo:hover figcaption'),'Galeria editorial ou hover em falta');
assert(community.includes('ipz-tournament-cover')&&community.includes('data-tournament-cover'),'Cartão com capa ou selector de capa em falta');
console.log('OK: V38 — galeria editorial, capas de torneios e criação restrita aos painéis.');
// V47: static regression checks for catalog removal and unified admin styles.
const unified=fs.readFileSync('admin-unified.css','utf8');
assert(adminPage.includes('admin-unified.css?v=57'));
assert(client.includes('data-delete-product'));
assert(client.includes("method:'DELETE'"));
assert(server.includes("requireAccess(s,'products.edit')"));
assert(server.includes('"deleted":true,"pub":false'));
assert(server.includes("data->>'deleted' IS DISTINCT FROM 'true'"));
assert(client.includes('ids.has(p.id)'));
assert(unified.includes('input[type=checkbox]:checked'));
assert(unified.includes('.ipz-state-buttons'));
console.log('OK: V47 — verificações estáticas de eliminação, sincronização e estilos do Admin.');
// V48: regression and executable isolated color validation.
const vm48=require('node:vm');
const colorFn=server.slice(server.indexOf('function productColors('),server.indexOf('const courts='));
const normalize48=vm48.runInNewContext(colorFn+';productColors',{bad:m=>{throw Error(m)}});
assert.equal(JSON.stringify(normalize48([' Azul ','azul','Preto'])),JSON.stringify(['Azul','Preto']));
assert.throws(()=>normalize48(['']));assert.throws(()=>normalize48(Array(31).fill('Azul')));
assert(server.includes('CREATE TABLE IF NOT EXISTS ipz_categories'));
assert(server.includes("requireAccess(s,'products.edit');const b=await parse(req),name="));
assert(server.includes('categories:await categories()'));
assert(server.includes('validateVariant(product,it)'));
assert(client.includes('data-color=')&&client.includes('color:x.color')&&client.includes('data-pf=')&&client.includes('|colors'));
assert(client.includes('category-form')&&unified.includes('select:hover:not(:disabled)'));
console.log('OK: V48 — validação de cores e verificações estáticas de categorias, pedidos e dropdowns.');

// V49: separação da entrada administrativa e monitor externo.
assert(!/href=["'][^"']*(?:admin\.html|#admin)/i.test(html));
assert(!html.includes('id="adm"'));
assert(!/src=["']admin-/.test(html));
assert(adminPage.includes('id="adm"') && adminPage.includes('noindex'));
assert(client.includes('ADMIN_PAGE=location.pathname==="/admin.html"'));
assert(client.includes('if(!ADMIN_PAGE)return;var el=$("#adm")'));
assert(server.includes("r==='/keep-alive'"));
if(fs.existsSync('.github/workflows/keep-alive.yml'))assert(fs.readFileSync('.github/workflows/keep-alive.yml','utf8').includes("*/5 * * * *"));
console.log('OK: verificações estáticas V49.');
// V50: executable isolated validations (no database needed).
const v50vm=require('node:vm');
const slot=v50vm.runInNewContext(server.slice(server.indexOf('function validDay('),server.indexOf('function validHours('))+server.slice(server.indexOf('function futureSlot('),server.indexOf('async function submitBooking('))+';futureSlot');
assert(slot('2027-01-01','10:00',Date.parse('2027-01-01T07:59:00Z')));
assert(!slot('2027-01-01','10:00',Date.parse('2027-01-01T08:00:00Z')));
assert(!slot('2027-02-30','10:00',0));
const payment=v50vm.runInNewContext(server.slice(server.indexOf('function validPayment('),server.indexOf('async function manualPayment('))+';validPayment');
assert(payment(100.25,200));assert(payment(0,200));assert(!payment(-1,200));assert(!payment(201,200));assert(!payment(1.234,200));assert(!payment('100',200));
assert(server.includes("requireAccess(s,'panels.manage');return json(res,200,await operations())"));
assert(server.includes("requireAccess(s,'panels.manage');return json(res,200,await manualPayment"));
assert(adminPage.includes('operations-v50.js')&&!html.includes('operations-v50.js'));
console.log('OK: V50 — validações de horário e pagamento; verificações estáticas de acesso.');

// V51: regression checks for private catalog, operations dependency injection and URL reference integrity.
const ops51=fs.readFileSync('operations-v50.js','utf8');
assert(client.includes('window.IPZOperations.render(el,request,function()'));
assert(!/\bAH\b/.test(ops51));
assert(adminPage.indexOf('operations-v50.js')<adminPage.indexOf('script.js?v=56'));
assert(server.includes("requireAccess(s,'products.view');return json(res,200,{docs:await snapshot('products',true)"));
assert(server.includes(`privateCatalog?"":" AND data->>'pub' IS DISTINCT FROM 'false'"`));
assert(client.includes('var PR=[], catalogReady=false'));
assert(!client.includes('[por confirmar]'));
assert(server.includes('{...patch,ref:id}'));
assert(server.includes('current.manualReceived||0)>(end-start)*bookingPrice'));
assert(client.includes('if(!active||busyPoll)return'));
assert(ops51.includes('{tab,query:search.value}'));
assert(server.includes('if(!validDay(date)||(court'));
assert(server.includes('futureSlot(date,start)?courts.filter'));
// Execute the actual snapshot function with an isolated database mock, verifying SQL visibility constraints.
const sql51=[];
const snapshot51=v50vm.runInNewContext(server.slice(server.indexOf('async function snapshot('),server.indexOf('async function getDoc('))+';snapshot',{recordTables:{products:'ipz_products'},pool:{query:async sql=>{sql51.push(sql);return {rows:[]}}},publicProduct:x=>x});
(async()=>{await snapshot51('products');await snapshot51('products',true);assert(sql51[0].includes("data->>'pub' IS DISTINCT FROM 'false'"));assert(!sql51[1].includes("data->>'pub'"));assert(sql51.every(x=>x.includes("data->>'deleted' IS DISTINCT FROM 'true'")));console.log('OK: V51 — catálogo público/privado (SQL simulado), integração Operações e regressões estáticas.');})().catch(e=>{console.error(e);process.exitCode=1});

// V52: mobile navigation, assets restricted to admin entry.
const mobileJS=fs.readFileSync('admin-mobile.js','utf8');
const mobileCSS=fs.readFileSync('admin-mobile.css','utf8');
assert(adminPage.includes('admin-mobile.js?v=53')&&adminPage.includes('admin-mobile.css?v=53'));
assert(!html.includes('admin-mobile.js')&&!html.includes('admin-mobile.css'));
assert(mobileJS.includes("['admin','Home','home']")&&mobileJS.includes('showModal()'));
assert(mobileJS.includes("links.some(a=>a.getAttribute('href')===href)"));
assert(mobileCSS.includes('repeat(5,minmax(0,1fr))')&&mobileCSS.includes('safe-area-inset-bottom'));
console.log('OK: V52 mobile navigation assets, permission-aware links and app shell.');

// V53: actual sale function with transaction mock; authentication/stock guards.
assert(server.includes("requireAccess(s,'sales.create');return json(res,201"));
assert(server.includes("requireAccess(s,'panels.manage');const b=await parse(req);const target="));
assert(server.includes("user?.password_hash?verifyPassword"));
assert(adminPage.includes('admin-sales.js?v=55')&&!html.includes('admin-sales.js'));
const saleCode=server.slice(server.indexOf('const saleSizes='),server.indexOf('async function submitWhatsAppOrder'))+';physicalSale';
let stock53=3,orders53=[],audit53=0;
const sale53=v50vm.runInNewContext(saleCode,{cut:(v,n)=>String(v??'').trim().slice(0,n),bad:(m)=>{throw Error(m)},phoneValid:()=>true,normalizePhone:x=>x,ref:()=> 'PED-TEST',tx:async fn=>{let pending=stock53;const result=await fn({query:async(sql,args)=>{if(sql.includes('SELECT data FROM ipz_orders'))return {rows:orders53.map(data=>({data}))};if(sql.includes('SELECT data FROM ipz_products'))return {rows:[{data:{id:'P1',n:'Raquete',p:100,s:stock53,c:0,colors:[]}}]};if(sql.startsWith('UPDATE ipz_products'))pending=JSON.parse(args[1]).s;if(sql.startsWith('INSERT INTO ipz_orders'))orders53.push(JSON.parse(args[1]));if(sql.startsWith('INSERT INTO ipz_audit_log'))audit53++;return {rows:[]};}});stock53=pending;return result;}});
(async()=>{const input={requestId:'12345678-1234-1234-1234-123456789012',method:'cash',items:[{id:'P1',q:2,sz:'',color:''}]},actor={email:'test@idpz.com',role:'admin'};const result=await sale53(input,actor);assert.equal(result.total,200);assert.equal(result.manualReceived,200);assert.equal(stock53,1);await sale53(input,actor);assert.equal(stock53,1);assert.equal(orders53.length,1);assert.equal(audit53,1);orders53=[];await assert.rejects(()=>sale53({...input,items:[{id:'P1',q:2}]},actor),/Stock insuficiente/);assert.equal(stock53,1);console.log('OK: V53 — venda simulada, stock, pagamento, repetição e permissões estáticas.');})().catch(e=>{console.error(e);process.exitCode=1});
// V54: stock por combinação e fecho no dia 15.
const v54=v50vm.runInNewContext(server.slice(server.indexOf('const saleSizes='),server.indexOf('async function physicalSale'))+';({normalizeVariants,variantStock,moveStock,validateVariant})',{bad:m=>{throw Error(m)}});
const p54={n:'Teste',s:5,sizes:['42','43'],colors:['Preto'],variants:v54.normalizeVariants([{sz:'42',color:'Preto',q:2},{sz:'43',color:'Preto',q:3}])};
assert.equal(v54.variantStock(p54,{sz:'42',color:'Preto'}),2);assert.throws(()=>v54.moveStock(p54,{sz:'42',color:'Preto'},-3));v54.moveStock(p54,{sz:'42',color:'Preto'},-2);assert.equal(p54.s,3);v54.moveStock(p54,{sz:'42',color:'Preto'},1);assert.equal(p54.s,4);assert.throws(()=>v54.normalizeVariants([{sz:'42',color:'Preto',q:1},{sz:'42',color:'preto',q:1}]));
const cycle54=v50vm.runInNewContext(server.slice(server.indexOf('const MONTH_ZONE='),server.indexOf('async function excelReport'))+';({cycleParts,monthlyWindow})');assert.equal(cycle54.cycleParts(new Date('2026-12-14T21:59:59Z')).month,11);assert.equal(cycle54.cycleParts(new Date('2026-12-14T22:00:00Z')).month,12);assert.equal(cycle54.monthlyWindow(2026,12).end.toISOString(),'2027-01-14T22:00:00.000Z');assert(client.includes('ORD.filter(ipzCreatedThisMonth)')&&client.includes('BKG.filter(ipzCreatedThisMonth)'));assert(server.includes("requireAccess(s,'panels.manage');const b=await parse(req);if(typeof b.price"));assert(client.includes('258863987584'));console.log('OK: V54 — variantes, movimentos de stock isolados, fronteira mensal de Maputo e rotas estáticas.');

// V55 — exercise real promise lifecycle, including background and failures.
const motionSrc=fs.readFileSync('motion-v55.js','utf8');
for(const page of [html,adminPage]){assert(page.indexOf('motion-v55.js')<page.indexOf('script.js?v=56'));assert(page.includes('motion-v55.css'));}
assert(fs.readFileSync('motion-v55.css','utf8').includes('prefers-reduced-motion'));
assert(client.includes("request(url,undefined,previous!=='')"));
(async()=>{
 const queue=[];
 const win={fetch:()=>new Promise((resolve,reject)=>queue.push({resolve,reject})),document:{body:null,readyState:'loading',addEventListener(){},querySelector(){return null}},location:{href:'https://idpz.test/admin.html',origin:'https://idpz.test'},matchMedia:()=>({matches:false}),addEventListener(){}};
 v50vm.runInNewContext(motionSrc,{window:win,URL,setTimeout,clearTimeout,Date,Promise,queueMicrotask});
 const motion=win.IPZMotion;
 const a=motion.fetch('/api/login',{method:'POST'}),b=motion.fetch('/api/admin/physical-sale',{method:'POST'}),poll=motion.fetch('/api/snapshot/products',{},true);
 assert.equal(motion.pending,2);
 queue[0].resolve(new Response('{"ok":true}'));const res=await a;assert.equal(motion.pending,2);assert.equal((await res.json()).ok,true);assert.equal(motion.pending,1);
 queue[1].reject(Error('network'));await assert.rejects(b,/network/);assert.equal(motion.pending,0);
 queue[2].resolve(new Response('{}'));await poll;assert.equal(motion.pending,0);
 const error=motion.fetch('/api/admin/password',{method:'POST'});queue[3].resolve(new Response('bad json',{status:500}));const badResponse=await error;assert.equal(badResponse.status,500);await assert.rejects(badResponse.json());assert.equal(motion.pending,0);
 const report=motion.fetch('/api/admin/reports/export');queue[4].resolve(new Response('excel'));assert.equal(await (await (await report).blob()).text(),'excel');assert.equal(motion.pending,0);
 await assert.rejects(motion.run('Local',async()=>{throw Error('local');}),/local/);assert.equal(motion.pending,0);
 console.log('OK: V55 — pedidos concorrentes, leitura do corpo, falha de rede, JSON inválido, exportação, processamento local e polling silencioso.');
})().catch(e=>{console.error(e);process.exitCode=1;});
assert(server.includes('CREATE TABLE IF NOT EXISTS ipz_notifications'));
assert(server.includes('scope=ANY($1::text[])')&&server.includes('/api/admin/customer-history'));
assert(server.includes('/api/admin/whatsapp-number')&&server.includes('whatsappNumber:await whatsappNumber()'));
assert(fs.readFileSync('script.js','utf8').includes('data-current-state')&&fs.readFileSync('script.js','utf8').includes('/api/admin/notifications?limit=5'));
assert(fs.readFileSync('operations-v50.js','utf8').includes('/api/admin/customer-history'));
console.log('OK: V56 — verificações estáticas de notificações, histórico, estados e WhatsApp.');

// V57: selection palette and preserved PostgreSQL hotfix.
const css57=fs.readFileSync('admin-unified.css','utf8');
assert(css57.includes('button[aria-pressed="true"]:hover'));
assert(css57.includes('background:#CFF902!important; border-color:#CFF902!important'));
assert(css57.includes('button[data-current-state="true"][aria-pressed="false"]'));
assert(!server.includes('END; $$ LANGUAGE plpgsql'));
console.log('OK: V57 — selection palette and PostgreSQL hotfix checks.');
