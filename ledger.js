// Los importes se representan en centavos, incluido el porcentaje por carrera.
export const limit=99999999;
export const boss=value=>Math.floor((value+2)/4);
export const mine=value=>value-boss(value);
export function parse(value){
  const s=String(value).trim().replace(',','.');
  if(!/^\d{0,6}(?:\.\d{0,2})?$/.test(s)) return -1;
  const [d,c='']=s.split('.');
  return Number(d)*100+Number(c.padEnd(2,'0'));
}
export const number=value=>Math.floor(Math.abs(value)/100)+','+String(Math.abs(value)%100).padStart(2,'0');
export const usd=value=>(value<0?'−':'')+'$'+number(value);
export function totals(entries){
  let fares=0,share=0,expenses=0,cash=0,rides=0,by=[0,0,0,0,0,0];
  for(const e of entries){
    if(e.kind===0){fares+=e.amount;share+=boss(e.amount);cash+=e.advance;rides++}
    else {expenses+=e.amount;by[e.kind]+=e.amount}
  }
  return {fares,share,expenses,net:fares-share-expenses,cash,rides,costs:entries.length-rides,by};
}
const pad=n=>String(n).padStart(2,'0');
export const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
export const today=()=>key(new Date());
export const at=s=>new Date(s+'T12:00:00');
export const time=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
export function shift(s,n,period){
  const d=at(s);
  if(period===2){
    d.setDate(1);d.setMonth(d.getMonth()+n);
    const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
    d.setDate(Math.min(at(s).getDate(),last));
  } else d.setDate(d.getDate()+n*(period===1?7:1));
  return key(d);
}
export function range(s,p){
  if(p===3)return ['0000-01-01','9999-12-31'];
  if(p===1){const from=shift(s,-((at(s).getDay()+6)%7),0);return [from,shift(from,6,0)]}
  if(p===2){const from=s.slice(0,8)+'01';return [from,shift(shift(from,1,2),-1,0)]}
  return [s,s];
}

let db;
async function database(){
  if(db)return db;
  db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('mi-ruta-diario',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('movimientos',{keyPath:'id',autoIncrement:true}).createIndex('day','day');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(new Error('blocked'));
  });
  db.onversionchange=()=>{db.close();db=null};
  db.onclose=()=>{db=null};
  return db;
}
async function run(mode,action){
  const conn=await database();
  return new Promise((resolve,reject)=>{
    const t=conn.transaction('movimientos',mode);
    const req=action(t.objectStore('movimientos'));
    t.oncomplete=()=>resolve(req.result);
    t.onabort=()=>reject(t.error);
  });
}
export async function list(from,to){
  const entries=await run('readonly',s=>s.index('day').getAll(IDBKeyRange.bound(from,to)));
  return entries.reverse();
}
export const save=entry=>run('readwrite',s=>s.put(entry));
export const remove=id=>run('readwrite',s=>s.delete(id));
