import {limit,boss,mine,parse,number,usd,totals,at,today,time,range,shift,list,save,remove} from './ledger.js';

const $=s=>document.querySelector(s),root=$('#app');
const tabs=['Inicio','Carreras','Gastos','Balance'],icons=['home','route','wallet','chart'];
const labels=['Carrera','Gasolina','Comida','Bebida','Taller','Otro'];
const images=['scooter','gas','food','drink','repair','other'];
const hints=['','Tanque lleno','Almuerzo','Agua','Cambio de aceite','Escribe el concepto'];
let tab=0,day=today(),known=day,period=0,max=25,rows=[],entry=null,revision=0,busy=false,dirty=false,scrollAt=0;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const icon=(id,size=22)=>`<svg width="${size}" height="${size}" aria-hidden="true"><use href="#i-${id}"></use></svg>`;
const pic=(id,cls='')=>`<img class="${cls}" alt="" src="./img/${id}.png">`;
const tile=k=>`<span class="tile t${k}">${pic(images[k])}</span>`;
const btn=(a,text,cls='',attr='')=>`<button type="button" class="${cls}" data-act="${a}" ${attr}>${text}</button>`;
const round=(a,id,name,attr='')=>btn(a,icon(id),'round',`aria-label="${name}" ${attr}`);
const count=(n,word)=>n+' '+word+(n===1?'':'s');
const stat=(label,n)=>`<div><small>${label}</small><strong>${usd(n)}</strong></div>`;
const pair=(label,n,cls='')=>`<div class="pair ${cls}"><span>${label}</span><b>${usd(n)}</b></div>`;
const cash=n=>`<div class="cash">${pic('cash')}<div>Adelantos en efectivo<small>Fuera del reparto</small></div><b>${usd(n)}</b></div>`;
const months='enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
function dateLabel(s,year=false,long=false){
  const d=at(s);const m=months[d.getMonth()];
  return d.getDate()+' '+(long?m:m.slice(0,3))+(year?' '+d.getFullYear():'');
}
function title(){
 const current=day===today();
 return `<header><h1>${tab?tabs[tab]:icon('mark',30)+'Mi Ruta'}</h1>
  <label class="date">${icon('cal',18)}${current?'Hoy, ':''}${dateLabel(day,day.slice(0,4)!==today().slice(0,4))}
    <input type="date" id="date" aria-label="Elegir fecha" value="${day}" min="1900-01-01" max="${today()}">
  </label></header>
  ${!current&&!period?'<div class="return">Viendo otra fecha'+btn('today','Volver a hoy','small')+'</div>':''}`;
}
const nav=()=>`<nav aria-label="Secciones">${tabs.map((t,i)=>btn('tab:'+i,icon(icons[i])+t,'',i===tab?'aria-current="page"':'')).join('')}</nav>`;
function overview(t){
 return `<section class="hero"><div class="hero-top"><div>Mi ganancia
 <strong class="total ${t.net<0?'red':''}">${usd(t.net)}</strong><span class="pill">${count(t.rides,'carrera')}</span></div>
 ${pic('scooter','scooter')}</div>
 <div class="stats">${stat('Carreras',t.fares)}${stat('Jefe · 25 %',t.share)}${stat('Gastos',t.expenses)}</div></section>
 <div class="actions">${btn('new:0',icon('plus',20)+'Carrera','primary')+btn('new:1',icon('plus',20)+'Gasto','primary mint')}</div>
 ${t.cash?cash(t.cash):''}`;
}
function categories(t){
 return t.by.map((n,i)=>n?`<div class="catrow">${pic(images[i])}<span>${labels[i]}</span><b>${usd(n)}</b></div>`:'').join('');
}
function summary(t){
 return (tab===1?`<section class="summary">Total de carreras<strong class="total">${usd(t.fares)}</strong><hr>
 ${pair('Mi parte · 75 %',t.fares-t.share,'green')+pair('Jefe · 25 %',t.share)}</section>
 ${t.cash?cash(t.cash):''}`:
 `<section class="summary"><div class="expense"><div>Gastos personales<strong class="total">${usd(t.expenses)}</strong></div>${pic('other')}</div>
 ${t.costs?'<hr>'+categories(t):''}</section>`)+btn(tab===1?'new:0':'new:1',icon('plus',20)+(tab===1?'Nueva carrera':'Nuevo gasto'),'primary wide');
}
function movements(){
 const entries=rows.filter(e=>!tab||(tab===1?e.kind===0:e.kind>0));
 const head=`<h2>${['Movimientos','Mis carreras','Mis gastos'][tab]}<span class="badge">${entries.length}</span></h2>`;
 if(!entries.length)return head+`<section class="empty boxed">${tab?pic(tab===1?'scooter':'other'):tile(5)}
 <b>${['Aún no hay movimientos','Sin carreras este día','Sin gastos este día'][tab]}</b>
 <span>${['Registra tu primera carrera o gasto para ver aquí el detalle.','Aquí podrás abrir cada carrera y añadir observaciones.','Tus gastos se descuentan de tu parte.'][tab]}</span></section>`;
 return head+entries.slice(0,max).map(e=>{
  const ride=!e.kind;
  return btn('edit:'+e.id,`${tile(e.kind)}
    <span class="mid"><b>${ride?esc(e.address):labels[e.kind]}</b>
    <small>${e.time}${e.detail?' · '+esc(e.detail):''}</small>
    ${e.note?`<small class="note">${icon('note',14)} ${esc(e.note)}</small>`:''}
    ${e.advance?`<small>Adelanto ${usd(e.advance)}</small>`:''}</span>
    <span class="amount ${ride?'':'red'}">${usd(ride?e.amount:-e.amount)}
    ${ride?`<small>Para mí ${usd(mine(e.amount))}</small>${tab===1?`<small>Jefe ${usd(boss(e.amount))}</small>`:''}`:''}</span>${icon('right',16)}`,'movement');
 }).join('')+(entries.length>max?btn('more','Ver más','primary mint wide'):'');
}
function balance(t,from,to){
 const periodText=[dateLabel(day,true,true),dateLabel(from)+' – '+dateLabel(to,true),months[at(day).getMonth()]+' '+day.slice(0,4)][period];
 return `<div class="segments">${['Día','Semana','Mes','Todo'].map((p,i)=>btn('period:'+i,p,'',`aria-pressed="${i===period}"`)).join('')}</div>
 ${period!==3?`<div class="period">${round('shift:-1','left','Anterior')}${periodText}${round('shift:1','right','Siguiente',to>=today()?'disabled':'')}</div>`:''}
 <section class="net">Mi ganancia neta<strong class="total">${usd(t.net)}</strong>${count(t.rides,'carrera')} &nbsp; · &nbsp; ${count(t.costs,'gasto')}</section>
 <section class="boxed breakdown">${pair('Carreras',t.fares)+pair('Jefe · 25 %',-t.share)}<hr>
 ${pair('Mi parte · 75 %',t.fares-t.share,'green')+pair('Gastos personales',-t.expenses,t.expenses?'red':'')}<hr>
 ${pair('Me queda',t.net,'result '+(t.net<0?'red':'green'))}</section>${cash(t.cash)}
 ${t.costs?'<h2>Gastos por categoría</h2><div class="summary">'+categories(t)+'</div>':''}
 <p class="hint">El 25 % del jefe se redondea al centavo en cada carrera. Los adelantos no afectan tu ganancia.</p>`;
}
async function draw(y=0){
 const version=++revision;
 const [from,to]=range(day,period);
 try{
  const entries=await list(from,to);
  if(version!==revision||entry)return;
  rows=entries;
  const t=totals(rows);
  root.innerHTML=title()+(tab===3?balance(t,from,to):(tab?summary(t):overview(t))+movements())+nav();
  adapt();window.scrollTo(0,y);
 }catch(err){
  if(entry||version!==revision)return;
  root.innerHTML='<h1>Mi Ruta</h1><p>No se pudo abrir el almacenamiento local. Revisa el espacio libre y permite guardar datos en el dispositivo.</p>'+btn('reload','Reintentar','primary wide');
 }
}
function field(id,ic,label,hint,value,multi=false){
 const attr=`id="${id}" placeholder="${hint}" autocomplete="off"`;
 return `<label class="field">${icon(ic)}<span>${label}${multi?`<textarea ${attr} maxlength="1200" rows="1">${esc(value)}</textarea>`:`<input ${attr} maxlength="240" value="${esc(value)}">`}</span></label>`;
}
function money(id,label,n){
 const opt=id==='advance'?[5,10,15,20,25]:[1,2,3,5,10];
 return `<section class="money"><label for="${id}">${label}<small>± $0,25</small></label>
 <div class="stepper">${round('step:'+id+':-25','minus','Restar 25 centavos · '+label)}
 <label class="digits">$<input id="${id}" autocomplete="off" type="text" inputmode="decimal" placeholder="0,00" value="${n?number(n):''}" aria-label="${label} en dólares"></label>
 ${round('step:'+id+':25','plus','Sumar 25 centavos · '+label)}</div>
 <div class="quick">${opt.map(n=>btn('set:'+id+':'+n*100,'$'+n,'',`aria-label="${label}, ${n} dólares"`)).join('')}</div></section>`;
}
function form(e){
 const ride=!e.kind;
 const title=e.id?(ride?'Editar carrera':'Editar gasto'):(ride?'Nueva carrera':'Nuevo gasto');
 root.innerHTML=`<form id="record" novalidate>
 <header>${round('back','back','Volver')}<div><h1>${title}</h1><small>${dateLabel(e.day,true)}${e.id?' · '+e.time:''}</small></div>
 ${e.id?round('delete','trash','Eliminar'):'<span id="category">'+tile(e.kind)+'</span>'}</header>
 ${ride?`<section class="boxed fields">${field('address','pin','Ubicación del pedido','Calle, número o referencia',e.address)}
 <label class="field">${icon('bill')}<span>¿Adelantaste efectivo?<select id="yes"><option value="0">No</option><option value="1" ${e.advance?'selected':''}>Sí, pagué el pedido</option></select></span>${icon('down',20)}</label></section>
 <div id="cashbox" ${e.advance?'':'hidden'}>${money('advance','Efectivo adelantado',e.advance)}</div>`:
 `<h2>¿En qué gastaste?</h2><div class="choices">${labels.map((n,i)=>i?btn('cat:'+i,tile(i)+n,'',`aria-pressed="${i===e.kind}"`):'').join('')}</div>
 <section class="boxed fields">${field('detail','edit','Detalle · opcional','',e.detail)}</section>`}
 ${money('price',ride?'Precio de la carrera':'Monto del gasto',e.amount)}
 ${ride?'<section class="split" aria-live="polite"></section>':'<p class="explain">Este gasto se descuenta de tu 75 %.</p>'}
 <section class="boxed fields notes">${field('note','note','Observaciones · opcional',ride?'Ej. El cliente no pagó':'Añadir una nota',e.note,true)}</section>
 ${ride&&e.id?'<p class="hint">Las observaciones no cambian los importes.</p>':''}
 <footer><button class="primary" type="submit">${icon('check',20)}${e.id?'Guardar cambios':ride?'Guardar carrera':'Guardar gasto'}</button></footer></form>`;
 if(ride)split();else selectKind(e.kind);
 adapt();grow();window.scrollTo(0,0);
}
function adapt(){
  document.querySelectorAll('.total,.stats strong').forEach(n=>n.classList.toggle('long',n.textContent.length>8));
  document.querySelectorAll('.digits input').forEach(n=>{n.style.width=(Math.max(4,n.value.length)+0.1)+'ch'});
}
function grow(){
 const el=$('#note');el.style.height='auto';el.style.height=Math.max(el.scrollHeight,28)+'px';
}
function selectKind(k){
 entry.kind=k;
 document.querySelectorAll('.choices button').forEach((b,i)=>b.setAttribute('aria-pressed',String(k===i+1)));
 if($('#category'))$('#category').innerHTML=tile(k);
 $('#detail').placeholder=(k===5?'':'Ej. ')+hints[k];
}
function split(){
 const n=Math.max(0,parse($('#price').value));
 $('.split').innerHTML=stat('Para mí · 75 %',mine(n))+stat('Jefe · 25 %',boss(n));
}
let timer;
function notify(s){
 const n=$('#notice');n.textContent=s;clearTimeout(timer);timer=setTimeout(()=>n.textContent='',2800);
}
function ask(title,message,action,cancel,ok){
 const dlg=$('#question');
 dlg.innerHTML=`<h2 id="question-title">${title}</h2><p>${esc(message)}</p><div class="actions">${btn('stay',cancel,'small')+btn('confirm',action,'small danger')}</div>`;
 dlg.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  dlg.close();if(b.dataset.act==='confirm')ok();
 };
 dlg.showModal();
}
function openForm(e){
 scrollAt=scrollY;dirty=false;entry={...e};++revision;
 history.pushState({editing:true},'');form(entry);
}
function closeForm(){
 entry=null;dirty=false;
 if(history.state?.editing)history.back();else draw(scrollAt);
}
function back(){
 if(dirty)ask('¿Salir sin guardar?','Se perderán los cambios de este formulario.','Descartar','Seguir editando',closeForm);
 else closeForm();
}
history.replaceState(null,'');
window.addEventListener('popstate',()=>{
 if(entry){history.pushState({editing:true},'');if(!busy)back();return}
 if(history.state?.editing)history.replaceState(null,'');
 draw(scrollAt);
});
async function commit(e,del=false){
 if(busy)return;
 busy=true;
 try{
  if(del)await remove(e.id);else await save(e);
  if(!e.id&&!del)scrollAt=0;
  closeForm();
  notify(del?'Registro eliminado':e.id?'Cambios guardados':e.kind?'Gasto guardado':'Carrera guardada');
 }catch(err){notify('No se pudo guardar. Revisa el espacio libre.')}
 finally{busy=false}
}
function error(id,text){
 const el=$('#'+id);el.focus();el.scrollIntoView({block:'center'});notify(text);
}
root.addEventListener('submit',ev=>{
 ev.preventDefault();
 const ride=!entry.kind, address=$('#address')?.value.trim()||'';
 const yes=$('#yes')?.value==='1',advance=yes?parse($('#advance').value):0,amount=parse($('#price').value);
 if(ride&&!address)return error('address','Escribe la ubicación del pedido');
 if(yes&&advance<=0)return error('advance','Indica cuánto adelantaste');
 if(amount<=0)return error('price','Indica un monto mayor que cero');
 commit({...entry,address,detail:$('#detail')?.value.trim()||'',amount,advance,note:$('#note').value.trim(),time:entry.time||time()});
});
root.addEventListener('input',ev=>{
 if(!entry)return;
 dirty=true;
 const el=ev.target;
 if(el.id==='note')grow();
 if(el.id==='price'||el.id==='advance'){
  if(parse(el.value)<0){el.value=el.dataset.prev||'';notify('Usa hasta 6 cifras y 2 decimales')}
  else el.dataset.prev=el.value;
  adapt();if(!entry.kind)split();
 }
});
root.addEventListener('focusin',ev=>{
 const el=ev.target;
 if(el.closest('.digits')){el.dataset.prev=el.value;requestAnimationFrame(()=>el.select())}
});
root.addEventListener('change',ev=>{
 const el=ev.target;
 if(el.id==='date'&&el.value&&el.validity.valid){
  day=el.value;if(period===3)period=0;max=25;draw();
 }else if(el.id==='yes'){dirty=true;$('#cashbox').hidden=el.value!=='1'}
});
root.addEventListener('click',e=>{
 const button=e.target.closest('button[data-act]');if(!button||busy)return;
 const [a,p,q]=button.dataset.act.split(':'),n=+p;
 if(a==='tab'){
   if(tab===n||period)day=today();
   period=0;tab=n;max=25;draw();
 }else if(a==='today'){day=today();max=25;draw()}
 else if(a==='period'){period=n;draw()}
 else if(a==='shift'){const next=shift(day,n,period);day=next>today()?today():next;draw()}
 else if(a==='more'){max+=25;draw(scrollY)}
 else if(a==='new'){checkDay();openForm({kind:n,day,amount:0,advance:0})}
 else if(a==='edit'){const e=rows.find(x=>x.id===n);if(e)openForm(e)}
 else if(a==='cat'){dirty=true;selectKind(n)}
 else if(a==='back')back();
 else if(a==='delete')ask(entry.kind?'¿Eliminar gasto?':'¿Eliminar carrera?',(entry.address||labels[entry.kind])+' · '+usd(entry.amount)+'. Se actualizarán los totales.','Eliminar','Cancelar',()=>commit(entry,true));
 else if(a==='step'||a==='set'){
  const input=$('#'+p),value=a==='set'?+q:parse(input.value)+Number(q);
  input.value=number(Math.max(0,Math.min(limit,value)));input.dataset.prev=input.value;
  dirty=true;adapt();if(!entry.kind)split();
 }else if(a==='reload')location.reload();
});
function checkDay(){
 const current=today();
 if(current!==known&&!entry){if(day===known)day=current;known=current;draw()}
}
window.addEventListener('pageshow',()=>{if(!entry){checkDay();draw(scrollY)}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!entry){checkDay();draw(scrollY)}});
draw();
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{
    if(navigator.onLine&&!navigator.serviceWorker.controller)notify('Modo sin conexión no disponible en este navegador');
 });
}
