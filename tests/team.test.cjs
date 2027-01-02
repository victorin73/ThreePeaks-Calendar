const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
class NodeMock {
  constructor(tag){this.tag=tag;this.children=[]}
  setAttribute(){}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(){this.children=[]}
  showModal(){this.open=true}
  close(){this.open=false;this.onclose()}
  remove(){}
  all(){return [this,...this.children.flatMap(n=>n.all())]}
  click(label){return this.all().find(n=>n.tag==='button'&&n.textContent===label).onclick()}
}
test('external submission, admin review, safe text and session guard',async()=>{
  const body=new NodeMock('body');
  const ctx=vm.createContext({document:{body,createElement:t=>new NodeMock(t)},confirm:()=>true,URL,URLSearchParams});
  ctx.window=ctx;
  for(const name of ['mobile/competitionInfo','mobile/editorial','editorial-form','editorial-team'])
    vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'..',name+'.js'),'utf8'),ctx);
  const event={id:'a',title:'Test',start_date:'2027-01-02',description:'Original'};
  let admin=false,active=true,reloads=0,item={race:'a',editor:'e',email:'test@example.org'};
  const calls=[];
  const db={rpc:async(name,args)=>{
    assert.equal(name,'editorial_team');
    calls.push(args.p_action);
    if(args.p_action==='list')return {data:{admin,items:[item]}};
    if(args.p_action==='submit'){
      assert.equal(args.p_base.description,'Original');
      item={...item,text:args.p_text,base:args.p_base,revision:'r'};
    }
    if(args.p_action==='approve')assert.equal(args.p_revision,'r');
    return {data:{}};
  }};
  const open=()=>ctx.openEditorialTeam({db,records:()=>[event],reload:()=>reloads++,active:()=>active});
  await open();
  const team=body.children[0];
  await team.click('Propune modificari');
  const form=body.children[1];
  const notes=form.all().find(n=>n.tag==='textarea');
  notes.value='<img onerror=alert(1)> Test';notes.oninput();
  await form.click('Previzualizeaza');
  assert.ok(!form.all().some(n=>n.textContent==='Publica in calendar'));
  await form.click('Trimite spre aprobare');
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(calls,['list','submit','list']);
  assert.equal(event.description,'Original');
  assert.ok(!team.all().some(n=>n.textContent==='Aproba si publica'));
  admin=true;
  await open();
  const review=body.children[2];
  assert.ok(review.all().some(n=>n.tag==='pre'&&n.textContent===notes.value));
  await review.click('Aproba si publica');
  assert.equal(reloads,1);
  active=false;
  await review.click('Retrage accesul');
  assert.ok(!calls.includes('revoke'));
});
