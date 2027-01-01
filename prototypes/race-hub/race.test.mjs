import {readFileSync,existsSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const file = name=>new URL('./dist/'+name,import.meta.url);
const html=readFileSync(file('index.html'),'utf8');
const code=readFileSync(file('race.js'),'utf8');
function app(search='') {
 const ids=new Map([...html.matchAll(/ id="([^"]+)"/g)].map(([,id])=>[id,{id}]));
 const nodes=[...html.matchAll(/data-(cat|screen|result|i)="([^"]+)"/g)].map(([,key,value])=>({dataset:{[key]:value},setAttribute(){}}));
 const location=new URL('https://demo.invalid/edition/'+search);
 const document={getElementById(id){assert.ok(ids.has(id),id);return ids.get(id)},querySelectorAll(s){
   if(s==='#workspace > *')return ['program','traseu','rezultate','info'].map(id=>ids.get(id));
   return nodes.filter(n=>Object.keys(n.dataset).some(k=>'[data-'+k+']'===s));
 }};
 const context={document,window:{},location,URL,URLSearchParams,history:{pushState(a,b,url){location.href=url}}};
 vm.runInNewContext(code,context);
 return {...context,el:id=>ids.get(id)};
}
test('assets and privacy',()=>{
 for(const f of ['ride.webp','style.css','race.js'])assert.ok(existsSync(file(f)));
 assert.doesNotMatch(html+code,/supabase|family_users|fetch\(|analytics|athleteos/i);
});
test('category URL round trip and gates',()=>{
 const a=app();
 for(const [cat,other,gate,time] of [['U17','U19','A','10:00'],['U19','U17','B','11:30']]){
  a.navigate('program',cat);
  const b=app(a.location.search);
  const line=b.el('timeline').innerHTML;
  assert.ok(line.includes(time)&&line.includes('Poarta '+gate)&&!line.includes(other));
  assert.ok(b.el('gate').textContent.includes(cat));
 }
 assert.ok(app('?categorie=invalid&sectiune=invalid').el('timeline').innerHTML.includes('U17'));
});
test('calendar UTC to Bucharest and date',()=>{
 const a=app();
 for(const [c,local] of [['U17','10:00'],['U19','11:30']]){
  const ics=a.makeCalendar(c);
  const [,hour,min]=ics.match(/DTSTART:20270424T(\d\d)(\d\d)00Z/);
  const dt=new Date('2027-04-24T'+hour+':'+min+'Z');
  assert.equal(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Bucharest',hour:'2-digit',minute:'2-digit'}).format(dt),local);
  assert.ok(ics.includes('DEMO'));
 }
});
test('closed synthetic GPX loop with elevations',()=>{
 const gpx=app().makeGpx();
 const pts=gpx.match(/<trkpt .+?<\/trkpt>/g);
 assert.equal(pts.length,28);assert.equal(pts[0],pts.at(-1));assert.doesNotMatch(gpx,/undefined|NaN/);
});
test('split standings change between laps',()=>{
 const a=app('?sectiune=rezultate&clasament=U19');
 const result=a.el('results').innerHTML;
 a.el('lap').value='1';a.rank();
 assert.ok(result.includes('#201'));assert.notEqual(result,a.el('results').innerHTML);
});
