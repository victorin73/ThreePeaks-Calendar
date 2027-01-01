// The description remains readable by earlier app versions. No local or cloud draft storage.
(function(root) {
  const fields = [
    ['Program','Program complet'],['Regulament','Regulament'],['Inscrieri','Inscrieri'],
    ['GPX','Traseu GPX'],['Live','Cronometrare live'],['Rezultate','Rezultate oficiale'],
    ['Clasament','Clasament general'],['Navigatie','Navigatie la start']
  ];
  const valid = value => {
    if (!/^https?:\/\/[^\s<>\\]+$/i.test(value)) return false;
    try {
      const url = new URL(value);
      return !!url.hostname && !url.username && !url.password;
    } catch { return false; }
  };
  function days(event) {
    return 1 + (Date.parse(event.end_date || event.start_date)-Date.parse(event.start_date))/86400000;
  }
  function blank() { return {category:'', time:'', place:'', day:'1'}; }
  function read(event) {
    const draft = {notes:'',starts:[],links:Object.fromEntries(fields.map(([key])=>[key,'']))};
    const lines = [];
    for (const raw of String(event.description ?? '').split(/\r?\n/)) {
      const line=raw.trim();
      const start=/^Start\s+([^:]{1,48}):\s*([01]\d|2[0-3]):([0-5]\d)(?:\s*\|\s*(.+))?$/i.exec(line);
      if (start && !/[<>]/.test(line)) {
        const day=/^Ziua (\d+)(?: · |$)/.exec(start[4]||'');
        draft.starts.push({category:start[1].trim(),time:start[2]+':'+start[3],
          day:day?day[1]:(days(event)>1?'':'1'),place:(start[4]||'').slice(day?.[0].length||0)});
        continue;
      }
      const resource=/^([^:]+):\s*(\S+)$/.exec(line);
      const key=resource && fields.find(([k])=>k.toLowerCase()===resource[1].toLowerCase())?.[0];
      if (key && valid(resource[2]) && !draft.links[key]) draft.links[key]=resource[2];
      else lines.push(raw);
    }
    draft.notes=lines.join('\n');
    return draft;
  }
  function encode(event,draft) {
    const lines=draft.notes ? [draft.notes] : [];
    if (!Number.isInteger(days(event)) || days(event)<1) throw Error('Verifica intervalul competitiei.');
    const seen=new Set();
    for (const [i,row] of draft.starts.entries()) {
      const category=row.category.trim(), time=row.time.trim(), place=row.place.trim();
      const error=message=>{throw Error('Start '+(i+1)+' · '+message)};
      if (!category || category.length>48 || /[:<>\r\n]/.test(category)) error('Verifica numele categoriei.');
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) error('Foloseste ora in format HH:MM.');
      if (/[<>\r\n]/.test(place)) error('Verifica locul de start.');
      if (!/^[1-9]\d*$/.test(row.day) || !(Number(row.day)<=days(event))) error('Ziua este in afara competitiei.');
      const token=[category.toLowerCase(),row.day,time].join('|');
      if (seen.has(token)) error('Categorie si ora duplicate.');
      seen.add(token);
      const site=[days(event)>1?'Ziua '+row.day:'',place].filter(Boolean).join(' · ');
      lines.push('Start '+category+': '+time+(site?' | '+site:''));
    }
    for (const [key,label] of fields) {
      const value=draft.links[key].trim();
      if (!value) continue;
      if (!valid(value)) throw Error(label+' · Foloseste un link public http sau https, fara credentiale.');
      lines.push(key+': '+value);
    }
    return lines.join('\n');
  }
  function guard(query,event) {
    for (const key of ['start_date','end_date','description']) {
      query=event[key]==null ? query.is(key,null) : query.eq(key,event[key]);
    }
    return query;
  }
  async function publish(db,role,event,draft) {
    if (role!=='admin' || !event.id) throw Error('Acces ADMIN necesar.');
    const description=encode(event,draft);
    if (description===String(event.description??'')) throw Error('Nu exista modificari.');
    const query=db.from('competitions').update({description}).eq('id',event.id);
    const {data,error}=await guard(query,event).select('id').maybeSingle();
    if (error) throw error;
    if (!data) throw Error('Datele s-au schimbat sau lipseste permisiunea. Reincarca evenimentul inainte de a reincepe.');
    return description;
  }
  const api={fields,days,blank,read,encode,guard,publish};
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  else root.calendarEditorial=api;
})(globalThis);
