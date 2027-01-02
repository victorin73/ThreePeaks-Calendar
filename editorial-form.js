'use strict';
function editCompetitionContent({event,role,db,updated,submitProposal}) {
  if(role()!==(submitProposal?'editor':'admin'))return;
  const model=window.calendarEditorial;
  const draft=model.read(event);
  const dialog=document.createElement('dialog');
  dialog.className='editorialDialog';
  dialog.setAttribute('aria-label','Editeaza continutul');
  let busy=false,preview=false;
  const original=JSON.stringify(draft);
  function node(tag,text,parent){
    const item=document.createElement(tag);
    if(text)item.textContent=text;
    parent?.append(item);
    return item;
  }
  function button(label,fn,parent=dialog){
    const b=node('button',label,parent);
    b.type='button'; b.onclick=fn;
    return b;
  }
  function field(parent,label,obj,key,placeholder,multi=false){
    const wrap=node('label',label,parent);
    const input=node(multi?'textarea':'input',null,wrap);
    input.value=obj[key];
    input.placeholder=placeholder;
    input.oninput=()=>{obj[key]=input.value};
    if(multi)input.rows=4;
    return input;
  }
  function exit(){
    if(!busy && (JSON.stringify(draft)===original || confirm('Abandonezi modificarile nesalvate?')))dialog.close();
  }
  function render(){
    dialog.replaceChildren();
    node('h2',preview?'Previzualizare':'Editeaza continutul',dialog);
    node('strong',event.title+' · '+competitionInfo(event).interval,dialog);
    node('p',submitProposal?'Propunerea va fi verificata de administrator.':'Continut vizibil in calendar. Nu include date private.',dialog);
    const message=node('p','',dialog);
    message.setAttribute('role','alert');
    function fail(e){message.textContent=e.message; dialog.scrollTop=0;}
    if(preview){
      const info=competitionInfo({...event,description:model.encode(event,draft)});
      node('h3','Program',dialog);
      node('p',info.notes||'Fara anunturi',dialog);
      if(!info.starts.length)node('p','Program pe categorii nepublicat',dialog);
      for(const row of info.starts)node('p',[row.time,row.category,row.place].filter(Boolean).join(' · '),dialog);
      for(const [key,label] of model.fields)if(draft.links[key].trim()){
        const a=node('a',label+' · '+draft.links[key].trim(),dialog);
        a.href=draft.links[key].trim();a.target='_blank';a.rel='noopener noreferrer';
      }
      const publish=button(submitProposal?'Trimite spre aprobare':'Publica in calendar',async()=>{
        if(busy)return;
        busy=true;publish.disabled=back.disabled=true;
        let description;
        try {
          if(submitProposal){
            description=model.encode(event,draft);
            await submitProposal(description);
          }else description=await model.publish(db,role(),event,draft);
        }
        catch(e){fail(e);return;}
        finally{busy=false;publish.disabled=back.disabled=false;}
        dialog.close();
        updated(event.id,description);
      });
      const back=button('Inapoi la editare',()=>{preview=false;render()});
    }else{
      field(dialog,'Anunturi si observatii',draft,'notes','Informatii de la organizator',true);
      node('h3','Starturi pe categorii',dialog);
      const rows=node('div','',dialog);
      function add(row){
        const line=node('fieldset','',rows);
        const first=field(line,'Categorie',row,'category','U17');
        if(model.days(event)>1||row.day!=='1')field(line,'Ziua competitiei',row,'day','1');
        field(line,'Ora locala',row,'time','10:00');
        field(line,'Punct de start',row,'place','Locul exact');
        button('Elimina startul',()=>{draft.starts=draft.starts.filter(r=>r!==row);line.remove()},line);
        return first;
      }
      draft.starts.forEach(add);
      button('+ Adauga start',()=>{const row=model.blank();draft.starts.push(row);add(row).focus()});
      node('h3','Linkuri oficiale',dialog);
      const links=node('div','',dialog);
      links.className='editorialLinks';
      for(const [key,label] of model.fields)field(links,label,draft.links,key,'https://');
      button('Previzualizeaza',()=>{
        try { model.encode(event,draft);preview=true;render(); }
        catch(e){fail(e)}
      });
      button('Renunta',exit);
    }
    dialog.scrollTop=0;
  }
  dialog.oncancel=e=>{e.preventDefault();exit()};
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);render();dialog.showModal();
}
