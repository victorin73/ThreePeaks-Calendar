const test = require('node:test');
const assert = require('node:assert/strict');
const describe = require('../mobile/competitionInfo.js');
const event = {
  title:'Test',start_date:'2027-04-24',end_date:'2027-04-25',status:'scheduled',
  categories:['U17'], member_id:'private-member', registered:true,
  description:'Start U17: 10:00 | Nord\nStart U19: 11:30 | Sud\nGPX: https://example.org/a.gpx\nRezultate: https://example.org/top\nNavigatie: https://example.org/nav',
};
test('category starts, official resources and existing navigation line',()=>{
  const d=describe(event);
  assert.deepEqual(d.categories,['U17','U19']);
  assert.deepEqual(d.starts[1],{category:'U19',time:'11:30',place:'Sud'});
  assert.equal(d.sections[1].items.length,2);
  assert.equal(d.sections[2].items[0][1],'https://example.org/top');
  assert.match(d.calendar(),/20270424\/20270426/);
  assert.equal(d.share,'Test\nProgramata\n24.04.2027 – 25.04.2027');
});
test('unsafe links, missing data and cancelled events',()=>{
  const d=describe({...event,source_url:'javascript:alert(1)',description:'GPX: data:text/test\nStart U19: 25:00',status:'cancelled'});
  assert.equal(d.source,'');assert.equal(d.calendar(),'');
  assert.equal(d.starts.length,0);assert.equal(d.sections.flatMap(s=>s.items).length,0);
  assert.equal(describe({start_date:'2027-04-24'}).interval,'24.04.2027');
});
test('normal description preserved, no event or selection mutation',()=>{
  const input=Object.freeze({...event,description:'<p>Ridicare kit</p>Ora 8', latitude:45,longitude:25});
  const d=describe(input);
  assert.equal(d.notes,'Ridicare kit\nOra 8');
  assert.equal(d.sections[1].items.length,2);
  assert.equal(input.registered,true);
});
