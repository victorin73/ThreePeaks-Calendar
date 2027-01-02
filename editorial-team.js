'use strict';
async function openEditorialTeam({db,records,reload,active}) {
  if(!active())return;
  const dialog=document.createElement('dialog');
  dialog.className='editorialDialog';
  dialog.setAttribute('aria-label','Echipa editoriala');
  function add(tag,text,parent=dialog){
    const el=document.createElement(tag);
    el.textContent=text;
    parent.append(el);
    return el;
  }
  add('h2','Echipa editoriala');
  const message=add('p','Se incarca...');
  message.setAttribute('role','status');
  const body=add('div','');
  let busy=false;
  async function rpc(action,args={}){
    if(!active()||!dialog.open)throw Error('Sesiune inchisa.');
    const {data,error}=await db.rpc('editorial_team',{p_action:action,...args});
    if(error)throw Error(error.code==='PGRST202'?'Modulul editorial nu este activat in baza de date.':error.message);
    return data;
  }
  function button(parent,label,fn){
    const b=add('button',label,parent);
    b.type='button';
    b.onclick=async()=>{
      if(busy)return;
      busy=true;b.disabled=true;
      try{await fn()}
      catch(e){message.textContent=e.message;dialog.scrollTop=0}
      finally{busy=false;b.disabled=false}
    };
  }
  async function change(action,args,notice){
    await rpc(action,args);
    body.replaceChildren();
    message.textContent=notice;
    if(action==='approve')await reload();
    await refresh(notice);
  }
  async function refresh(notice=''){
    const {admin,items}=await rpc('list');
    if(!active()||!dialog.open)return;
    message.textContent=notice;
    body.replaceChildren();
    if(admin){
      add('p','Alege o competitie si un colaborator care s-a conectat deja. Poate doar propune modificari pentru acea competitie.',body);
      const select=add('select','',add('label','Competitie',body));
      add('option','Alege competitia',select).value='';
      for(const row of records())add('option',row.start_date+' · '+row.title,select).value=row.id;
      const email=add('input','',add('label','Email confirmat',body));
      email.type='email';email.required=true;
      button(body,'Atribuie competitia',async()=>{
        if(!select.value)throw Error('Alege competitia.');
        if(email.reportValidity())await change('assign',{p_email:email.value,p_race:select.value},'Acces acordat.');
      });
    }
    add('h3',admin?'Alocari si propuneri':'Competitiile mele',body);
    if(!items.length)add('p','Nicio competitie atribuita.',body);
    for(const item of items){
      const event=records().find(r=>String(r.id)===item.race);
      const card=add('article','',body);
      add('h4',event?event.start_date+' · '+event.title:'Reincarca pentru a vedea competitia',card);
      const args={p_race:item.race,p_editor:item.editor,p_revision:item.revision};
      if(admin)add('p',item.email,card);
      if(item.revision){
        add('strong','In asteptare · '+new Date(item.submitted).toLocaleString('ro-RO'),card);
        if(event){
          add('h4','Continut actual',card);
          add('pre',event.description||'Fara continut',card);
        }
        add('h4','Propunere',card);
        add('pre',item.text,card);
        if(admin){
          if(event && Object.keys(item.base).every(k=>(event[k]??null)===item.base[k])){
            button(card,'Aproba si publica',async()=>{
              if(confirm('Ai verificat informatiile si linkurile? Publici propunerea integral?'))
                await change('approve',args,'Propunere publicata.');
            });
          }else add('p','Competitie modificata. Solicita o noua propunere.',card);
          button(card,'Respinge',async()=>{if(confirm('Respingi propunerea?'))await change('reject',args,'Propunere respinsa.')});
        }
      }else if(!admin && event){
        button(card,'Propune modificari',()=>editCompetitionContent({
          event,role:()=>active()?'editor':null,
          submitProposal:text=>rpc('submit',{p_race:item.race,p_text:text,p_base:{
            start_date:event.start_date,end_date:event.end_date??null,description:event.description??null
          }}),
          updated:()=>refresh('Propunere trimisa.').catch(()=>{message.textContent='Propunere trimisa. Redeschide pentru actualizare.'})
        }));
      }else add('p','Fara propuneri in asteptare.',card);
      if(admin)button(card,'Retrage accesul',async()=>{
        if(confirm('Retragi accesul si stergi eventuala propunere in asteptare?'))await change('revoke',args,'Acces retras.');
      });
    }
    dialog.scrollTop=0;
  }
  add('button','Inchide').onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);dialog.showModal();
  try{await refresh()}catch(e){message.textContent=e.message}
}
