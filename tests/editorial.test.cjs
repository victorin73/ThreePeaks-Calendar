const test=require('node:test');
const assert=require('node:assert/strict');
const ed=require('../mobile/editorial');
const info=require('../mobile/competitionInfo');
const event=Object.freeze({id:'c1',source:'frc',source_id:25379,start_date:'2027-04-24',end_date:'2027-04-25',
 description:'Ridicare kit\nStart U17: 10:00 | Ziua 1 · Nord\nGPX: https://example.org/c.gpx\nNavigatie: https://example.org/nav'});
function fake(data={id:'c1'}){
  return {filters:{},from(t){assert.equal(t,'competitions');return this},
    update(payload){this.payload=payload;return this},eq(k,v){this.filters[k]=v;return this},
    is(k,v){assert.equal(v,null);return this.eq(k,v)},select(k){assert.equal(k,'id');return this},
    maybeSingle(){return {data}}};
}
test('legacy races: import, append start, reopen and keep notes and map',()=>{
 const d=ed.read(event);assert.equal(d.starts[0].category,'U17');
 assert.equal(d.notes,'Ridicare kit');assert.equal(d.links.Navigatie,'https://example.org/nav');
 d.starts.push({category:'U19',day:'2',time:'11:30',place:'Sud'});
 d.links.Live='https://timing.example.org/live';
 const description=ed.encode(event,d);
 const view=info({...event,description});
 assert.equal(view.starts[1].place,'Ziua 2 · Sud');
 assert.deepEqual(ed.read({description}),d);
 assert.match(description,/Navigatie: https:\/\/example.org\/nav$/);
 assert.equal(view.sections[2].items[0][1],d.links.Live);
});
test('manual races: empty, add, remove and round trip',()=>{
 const manual={...event,source:'manual',end_date:null,description:null};
 const d=ed.read(manual);assert.equal(ed.encode(manual,d),'');
 d.starts=[{...ed.blank(),time:'09:45',category:'U19'}];d.notes='Kit';
 const next=ed.read({description:ed.encode(manual,d)});
 assert.deepEqual(next,d);next.starts=[];assert.equal(ed.encode(manual,next),'Kit');
});
test('reject invalid day/time, duplicate waves, unsafe links and multiline values',()=>{
 const d=ed.read(event);
 for(const patch of [{day:'3'},{time:'24:00'},{category:''},{place:'Nord\nLive: https://example.org'}]){
   assert.throws(()=>ed.encode(event,{...d,starts:[{...d.starts[0],...patch}]}));
 }
 assert.throws(()=>ed.encode(event,{...d,starts:[...d.starts,...d.starts]}));
 for(const url of ['javascript:alert(1)','https://name:password@example.org','bad','https://invalid test']){
   d.links.Live=url;assert.throws(()=>ed.encode(event,d));
 }
});
test('admin writes only description with stable id, date and content guards',async()=>{
 const d=ed.read(event), db=fake();d.notes='Nou';
 await ed.publish(db,'admin',event,d);
 assert.deepEqual(Object.keys(db.payload),['description']);
 assert.deepEqual(db.filters,{id:'c1',start_date:event.start_date,end_date:event.end_date,description:event.description});
 assert.equal(ed.read(db.payload).notes,'Nou');
});
test('members, visitors and unchanged submissions do not write',async()=>{
 const d=ed.read(event),db=fake();
 for(const role of ['member',null,'editor'])await assert.rejects(ed.publish(db,role,event,d),/ADMIN/);
 await assert.rejects(ed.publish(db,'admin',{...event,description:null},ed.read({})),/Nu exista/);
 assert.equal(db.payload,undefined);
});
test('concurrent changes are not retried or presented as success',async()=>{
 const d=ed.read(event);d.notes='Updated';
 const db=fake(null);
 await assert.rejects(ed.publish(db,'admin',{...event,end_date:null,description:null},d),/schimbat/);
 assert.equal(db.filters.description,null);assert.equal(db.filters.end_date,null);
});

test('an old multi-day start needs confirmation before publication',()=>{
 const d=ed.read({...event,description:'Start U17: 10:00 | Nord'});
 assert.equal(d.starts[0].day,'');assert.throws(()=>ed.encode(event,d),/Ziua/);
});
