'use strict';
// Created once. The existing calendar owns authorization, writes and refresh.
function createCompetitionDetails({lookup, family, version, editContent}) {
  const box = document.createElement('dialog');
  box.id = 'competitionSheet';
  box.setAttribute('aria-labelledby','sheetTitle');
  document.body.append(box);
  let current = null, tab = 0, category = '', signature = '', opener;
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function button(label, fn, selected) {
    const node = el('button',label);
    node.type = 'button';
    node.onclick = fn;
    if (selected !== undefined) node.setAttribute('aria-pressed',String(selected));
    return node;
  }
  function link(label, url) {
    const node = el('a',label);
    node.href = url;
    node.target = '_blank';
    node.rel = 'noopener noreferrer';
    return node;
  }
  function address() {
    // Drop OAuth parameters and all personal filters.
    const u = new URL(location.pathname, location.origin);
    u.hash = new URLSearchParams({cursa:String(current), categorie:category, pagina:String(tab)}).toString();
    return u.href;
  }
  function updateAddress() { history.replaceState(null,'',address()); }
  function draw(event) {
    const c = event.record;
    const info = window.competitionInfo(c);
    if (!info.categories.includes(category)) category = '';
    const scroll = box.scrollTop;
    const focus = [...box.querySelectorAll('button,a,input,select')].indexOf(document.activeElement);
    const top = el('div',null,'sheetTop');
    top.append(el('strong','3PEAKS'),button('Inchide',()=>box.close()));
    const hero = el('div',null,'sheetHero');
    const title = el('h2',c.title);
    title.id = 'sheetTitle';
    hero.append(el('b',[c.discipline,c.competition_type,info.state].filter(Boolean).join(' · ')),
      title,el('div',info.interval),el('div',c.location || 'Locatie neconfirmata'));
    const tabs = el('div',null,'sheetRow');
    info.sections.forEach(({label},i)=>tabs.append(button(label,()=>{
      tab=i; updateAddress(); draw(event);
    },tab===i)));
    const panel = el('section');
    if (tab===0) {
      if (c.organizer) panel.append(el('p','Organizator · '+c.organizer));
      const filters = el('div',null,'sheetRow');
      for (const cat of info.categories) filters.append(button(cat,()=>{
        category=category===cat?'':cat; updateAddress(); draw(event);
      },category===cat));
      if (info.categories.length) panel.append(filters);
      const starts = info.starts.filter(s=>!category||s.category===category);
      for (const s of starts) panel.append(el('p',[s.time,s.category,s.place].filter(Boolean).join(' · '),'sheetStart'));
      if (!starts.length) panel.append(el('p',category?'Ora neconfirmata pentru '+category:'Program pe categorii nepublicat'));
      if (info.notes) panel.append(el('p',info.notes,'sheetNotes'));
    }
    const items = info.sections[tab].items;
    if (tab===1 && !items.some(([k])=>k==='Traseu GPX')) panel.append(el('p','Traseu GPX nepublicat'));
    if (tab===2 && !items.length) panel.append(el('p','Rezultatele si cronometrarea nu sunt publicate.'));
    const links = el('div',null,'sheetRow');
    for (const [label,url] of items) links.append(link(label,url));
    if (info.source) links.append(link('Sursa oficiala',info.source));
    panel.append(links);
    const members = el('section');
    members.append(el('h3','Participare in familie'));
    family(event,(name,fill)=>{
      const row = el('div',null,'sheetMember');
      row.append(el('strong',name));
      fill(row);
      members.append(row);
    });
    members.hidden=members.childElementCount===1;
    const actions=el('div',null,'sheetRow');
    const feedback=el('div');
    feedback.setAttribute('role','status');
    actions.append(button('Copiaza linkul cursei', async()=>{
      const url=address();
      try { await navigator.clipboard.writeText(url);feedback.textContent='Link copiat'; }
      catch { const input=el('input');input.readOnly=true;input.value=url;feedback.replaceChildren(input);input.select(); }
    }));
    if(editContent?.allowed())actions.append(button('Editeaza continutul',()=>editContent.open(c)));
    if (info.calendar()) actions.append(link('Google Calendar',info.calendar()));
    box.replaceChildren(top,hero,tabs,panel,members,actions,feedback);
    if (focus>=0) box.querySelectorAll('button,a,input,select')[focus]?.focus({preventScroll:true});
    box.scrollTop=scroll;
  }
  function sync() {
    if (current==null) return;
    const event=lookup(current);
    if (!event) { if (box.open) box.close();return; }
    const next=JSON.stringify([event.record,version(event)]);
    if (signature!==next) { signature=next; draw(event); }
    if (!box.open) { box.showModal();box.scrollTop=0; }
  }
  function fromHash() {
    const params=new URLSearchParams(location.hash.slice(1));
    if (!params.has('cursa')) { if (box.open) box.close();return; }
    current=params.get('cursa');
    category=params.get('categorie')||'';
    tab=['1','2'].includes(params.get('pagina'))?Number(params.get('pagina')):0;
    signature='';sync();
  }
  box.onclose=()=>{
    if (new URLSearchParams(location.hash.slice(1)).has('cursa')) history.replaceState(null,'',location.pathname+location.search);
    current=null;signature='';box.replaceChildren();
    opener?.focus({preventScroll:true});
  };
  window.addEventListener('hashchange',fromHash);
  fromHash();
  return {sync,open(event,trigger){
    opener=trigger;current=String(event.id);category='';tab=0;signature='';updateAddress();sync();
  }};
}
