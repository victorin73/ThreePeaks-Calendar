const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const babel=require('@babel/core');
const describe=require('./competitionInfo');
const read=f=>fs.readFileSync(require('node:path').join(__dirname,f),'utf8');
test('real calendar and details JSX with stub hooks, family permissions and RSVP payload',async()=>{
 const state=[],saved=[];
 let i=0;
 const mock={StyleSheet:{create:x=>x},useRef:x=>({current:x}),useCallback:f=>f,useEffect:()=>{},
   useState:init=>{const k=i++;if(!(k in state))state[k]=typeof init==='function'?init():init;
     return [state[k],value=>state[k]=typeof value==='function'?value(state[k]):value]},
   dateKey:()=>'',shiftMonth:()=>new Date(),memberColor:()=>'green',
   supabase:{from:table=>({upsert:async data=>{saved.push({table,data});return {error:null}}})}};
 function compile(file,suffix=''){
   const src=read(file);
   const {code}=babel.transformSync(src,{plugins:['@babel/plugin-transform-react-jsx','@babel/plugin-transform-modules-commonjs'],configFile:false,babelrc:false});
   const context={exports:{},React:{createElement:(type,props,...children)=>({type,props,children})},
     require:id=>id==='./editorial'?require('./editorial'):id==='./competitionInfo'?describe:new Proxy(mock,{get:(t,k)=>t[k]??k})};
   vm.runInNewContext(code+suffix,context);
   return context;
 }
 const component=compile('CompetitionDetails.js').exports.default;
 const calendar=compile('App.js',';this.renderCalendar=Calendar').renderCalendar;
 const slots=[...read('App.js').split('function Calendar() {')[1].matchAll(/const \[(\w+), \w+\] = useState/g)].map(m=>m[1]);
 const set=(key,v)=>{assert.notEqual(slots.indexOf(key),-1);state[slots.indexOf(key)]=v};
 const event={id:'race',legacy_key:'stable',title:'Test',start_date:'2027-04-24',source:'manual',status:'scheduled'};
 function render(){i=0;return calendar()}
 function detail(){return render().children.at(-1).children[0].props}
 render();set('events',[event]);set('detail',event);set('extended',true);
 assert.equal(detail().family,null);
 assert.equal(Object.keys(state[slots.indexOf('names')]).length,0);
 set('names',{one:'Example',two:'Two',three:'Three',owner:'Owner'});
 const child={role:'member',member_id:'one'};
 set('member',child);
 const buttons=()=>detail().family.children[0].map(x=>x.props);
 assert.equal(buttons().filter(b=>!b.disabled).length,1);
 assert.equal(detail().edit,null);assert.equal(detail().editContent,null);
 buttons().find(b=>!b.disabled).onPress();
 assert.equal(state[slots.indexOf('picker')].id,'one');
 function action(name){
   const picker=render().children.find(c=>c?.props?.transparent);
   const visit=x=>Array.isArray(x)?x.map(visit).find(Boolean):
     x?.props?.onPress && x.children[0]?.children[0]===name?x.props.onPress:x?.children&&visit(x.children);
   return visit(picker)();
 }
 action('Ma intereseaza');action('Marcheaza ca inscris');await action('Salveaza');
 assert.equal(saved.length,1);
 assert.deepEqual(JSON.parse(JSON.stringify(saved[0])),{table:'race_selections',data:{race_id:'stable',competition_id:'race',member_id:'one',selected:false,rsvp_other:'interested',registered:true}});
 assert.ok(buttons().some(b=>b.accessibilityLabel.includes('Ma intereseaza · Inscris')));
 set('member',{role:'admin',member_id:'owner'});
 assert.equal(buttons().filter(b=>!b.disabled).length,4);
 assert.equal(typeof detail().edit,'function');
 assert.equal(typeof detail().editContent,'function');
 const form=compile('EditorialForm.js').exports.default;
 assert.equal(form({event,role:'member'}),null);
 set('detail',{...event,source:'frc',status:'cancelled'});
 assert.equal(typeof detail().editContent,'function');assert.equal(detail().edit,null);assert.ok(buttons().every(b=>b.disabled));
 set('detail',event);set('member',child);set('extended',false);
 await buttons().find(b=>!b.disabled).onPress();
 assert.equal(saved.length,2);
 assert.deepEqual(JSON.parse(JSON.stringify(saved[1].data)),{
   member_id:'one',competition_id:'race',race_id:'stable',selected:true
 });
 const effects=[];
 mock.useEffect=fn=>effects.push(fn);
 let authChanged;
 mock.supabase.auth={onAuthStateChange:fn=>{authChanged=fn;return {data:{subscription:{unsubscribe(){}}}}},stopAutoRefresh(){}};
 mock.AppState={addEventListener:()=>({remove(){}})};
 const props=detail();i=state.length;assert.ok(component(props));i=state.length;assert.ok(form({event,role:'admin'}));
 const dispose=effects[0]();
 authChanged('SIGNED_IN',{user:{id:'local'}});
 set('member',child);set('names',{one:'Example'});set('selections',{race:true});set('nameDraft','Example');
 authChanged('SIGNED_OUT',null);
 assert.equal(state[slots.indexOf('member')],null);
 assert.equal(state[slots.indexOf('nameDraft')],'');
 for(const key of ['names','selections'])assert.equal(Object.keys(state[slots.indexOf(key)]).length,0);
 dispose();
});

