const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const read=f=>fs.readFileSync(require('node:path').join(__dirname,'..',f),'utf8');
class Element {
  constructor(tag){this.tag=tag;this.children=[];this.elements={discipline:{add(){}},competition_type:{add(){}}};this.dataset={};this.style={};}
  get childElementCount(){return this.children.length}
  append(...els){this.children.push(...els)}
  add(el){this.append(el)}
  setAttribute(k,v){this[k]=v}
  replaceChildren(...els){this.children=els}
  addEventListener(){}
  querySelectorAll(s){return this.children.flatMap(e=>e instanceof Element?[e,...e.querySelectorAll(s)]:[])}
  showModal(){this.open=true}
  remove(){this.removed=true}
  close(){this.open=false;this.onclose()}
  focus(){}
}
test('real web script, detail dialog and existing permission gates with synthetic data',async()=>{
 const nodes=new Map();
 const element=id=>{if(!nodes.has(id))nodes.set(id,new Element('node'));return nodes.get(id)};
 const ctx={URL,URLSearchParams,console,Option:class{},location:new URL('https://example.org/page?secret=x'),
  history:{replaceState(a,b,url){ctx.location=new URL(url)}},saved:[],matchMedia:()=>({addEventListener(){}}),
  document:{body:new Element('body'),getElementById:element,createElement:t=>new Element(t),querySelectorAll:()=>[],createTextNode:t=>t},
  addEventListener(){},setTimeout,clearTimeout};
 ctx.window=ctx;
 vm.createContext(ctx);
 const run=script=>vm.runInContext(script,ctx);
 run(read('mobile/competitionInfo.js'));run(read('mobile/editorial.js'));run(read('editorial-form.js'));run(read('competition-details.js'));
 const html=read('index.html');
 const js=html.split('<script>').pop().split('</script>')[0];
 new vm.Script(js);
 run(js.slice(0,js.lastIndexOf('render();initCloud()')));
 run(`events=[eventRow({id:'c1',legacy_key:'stable',title:'Test',discipline:'MTB XCO',categories:['U17','U19'],start_date:'2027-04-24',status:'scheduled',description:'Start U17: 10:00 | Nord\\nStart U19: 11:30 | Sud'})];
 render=()=>detailsView.sync();db={from:()=>({upsert:async data=>{saved.push(data);return {error:null}}})};
 detailsView.open(events[0],null);`);
 const dialog=ctx.document.body.children.find(e=>e.id==='competitionSheet');
 const elements=()=>dialog.querySelectorAll('*');
 const enabled=()=>elements().filter(el=>el.tag==='select'&&!el.disabled);
 assert.equal(elements().filter(e=>e.tag==='select').length,0);
 elements().find(e=>e.textContent==='U19').onclick();
 assert.match(ctx.location.href,/categorie=U19/);assert.doesNotMatch(ctx.location.href,/secret/);
 assert.ok(elements().some(e=>e.textContent?.includes('11:30')));
 assert.ok(!elements().some(e=>e.textContent?.includes('10:00')));
 run("roster(['owner','one','two','three'].map(member_id=>({member_id,display_name:'Test '+member_id})));authorized=true;member={role:'member',member_id:'one'};extended=true;detailsView.sync()");
 assert.equal(enabled().length,1);
 assert.ok(!elements().some(e=>e.textContent==='Editeaza continutul'));
 const select=enabled()[0]; select.value='interested';await select.onchange();
 assert.equal(ctx.saved[0].race_id,'stable');assert.equal(ctx.saved[0].member_id,'one');
 assert.equal(ctx.saved[0].rsvp_other,'interested');
 run("member={role:'admin',member_id:'owner'};detailsView.sync()");
 assert.equal(enabled().length,4);
 run("loadCalendar=async()=>{}; db.from=()=>({update(v){saved.push(v);return this},eq(){return this},is(){return this},select(){return this},async maybeSingle(){return {data:{id:'c1'}}}})");
 elements().find(e=>e.textContent==='Editeaza continutul').onclick();
 const editor=ctx.document.body.children.at(-1);
 const fields=()=>editor.querySelectorAll('*');
 assert.equal(fields().filter(e=>e.tag==='fieldset').length,2);
 fields().find(e=>e.textContent==='+ Adauga start').onclick();
 assert.equal(fields().filter(e=>e.tag==='fieldset').length,3);
 fields().find(e=>e.textContent==='Previzualizeaza').onclick();
 assert.ok(fields().some(e=>e.role==='alert'&&e.textContent.includes('Start 3')));
 assert.equal(ctx.saved.length,1);
 const wave=fields().filter(e=>e.tag==='fieldset').at(-1);
 const inputs=wave.querySelectorAll('*').filter(e=>e.tag==='input');
 for(const [i,v] of ['Elite','15:00','Finish'].entries()){inputs[i].value=v;inputs[i].oninput();}
 fields().find(e=>e.textContent==='Previzualizeaza').onclick();
 assert.equal(ctx.saved.length,1);
 await fields().find(e=>e.textContent==='Publica in calendar').onclick();
 assert.equal(ctx.saved.length,2);
 assert.deepEqual(Object.keys(ctx.saved[1]),['description']);
 assert.match(ctx.saved[1].description,/Start Elite: 15:00/);
 assert.equal(run("replies.c1.one.rsvp_other"),'interested');
 run("authorized=false;member=null;detailsView.sync()");
 assert.equal(enabled().length,0);
});

test('private roster is session-scoped, identical labels preserve IDs and late responses cannot restore it',async()=>{
 const nodes=new Map();
 const element=id=>{if(!nodes.has(id))nodes.set(id,new Element('node'));return nodes.get(id)};
 const ctx={Option:class{},matchMedia:()=>({addEventListener(){}}),
  document:{getElementById:element,createElement:t=>new Element(t),querySelectorAll:()=>[]}};
 ctx.window=ctx;
 vm.createContext(ctx);
 const run=script=>vm.runInContext(script,ctx);
 const js=read('index.html').split('<script>').pop().split('</script>')[0];
 run(js.slice(0,js.lastIndexOf('render();initCloud()')));
 run(`render=()=>{};
   let reads=0, deferred, profile={role:'member',member_id:'ID-X'}, available=true;
   db={from:table=>table==='family_users'?{select(){return this},eq(){return this},maybeSingle:async()=>({data:profile})}:
   {select:async()=>{reads++;return {data:[{competition_id:'A',member_id:'ID-X',selected:true}]}}},
   rpc:async()=>available?{data:['ID-X','ID-Y'].map(member_id=>({member_id,display_name:'Same'}))}:{error:{}},
   channel:()=>({on(){return this},subscribe(){return {}}}),removeChannel:async()=>{}};
   session={user:{id:'test'}};`);
 await run('refresh()');
 assert.equal(run("canEdit('ID-X') && !canEdit('ID-Y') && selected({id:'A'})[0]==='ID-X'"),true);
 assert.equal(run("labels.size"),2);
 await run('available=false;refresh()');
 assert.equal(run('authorized||labels.size||Object.keys(state).length'),0);
 await run("profile=null;refresh()");
 assert.equal(run('reads'),1);
 run("profile={role:'member',member_id:'ID-X'};db.rpc=()=>new Promise(resolve=>deferred=resolve)");
 const pending=run("refresh()");
 await new Promise(resolve=>setImmediate(resolve));
 await run('connect(null)');
 run("deferred({data:[{member_id:'ID-X',display_name:'Test'}]})");
 await pending;
 assert.equal(run('authorized||people.length||reads!==1'),false);
});
