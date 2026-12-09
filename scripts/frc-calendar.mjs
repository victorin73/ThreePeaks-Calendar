// Read-only FRC calendar connector. Node.js 20+.
const endpoint='https://federatiadeciclism.ro/wp-json/tribe/events/v1/events';
export async function fetchCalendar(year=2027, fetcher=fetch){
 if(!Number.isInteger(year)||year<2000||year>2100)throw Error('Invalid year');
 const rows=[];let total, pages;
 for(let page=1;page<=(pages??1);page++){
  const url=new URL(endpoint);url.search=new URLSearchParams({start_date:year+'-01-01',end_date:year+'-12-31',per_page:'50',page:String(page)});
  const res=await fetcher(url,{signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw Error('FRC HTTP '+res.status);
  const data=await res.json();
  if(!Array.isArray(data.events)||!Number.isInteger(data.total)||!Number.isInteger(data.total_pages)||data.total_pages<0||data.total_pages>100)throw Error('Invalid FRC response');
  if(page===1){total=data.total;pages=data.total_pages;}else if(total!==data.total||pages!==data.total_pages)throw Error('Calendar changed during pagination');
  rows.push(...data.events);
 }
 if(rows.length!==total||new Set(rows.map(e=>e.id)).size!==rows.length)throw Error('Incomplete or duplicate FRC snapshot');
 return rows.map(normalize);
}
function decode(s){return String(s??'').replace(/&amp;/g,'&').replace(/&#8211;|&ndash;/g,'–').replace(/&#8217;/g,"'").trim();}
export function normalize(e){
 if(!Number.isInteger(e.id)||!e.title||!/^\d{4}-\d{2}-\d{2}/.test(e.start_date??''))throw Error('Invalid event');
 const date=e.start_date.slice(0,10), end=e.end_date?.slice(0,10)||date;
 if(end<date)throw Error('Invalid date range '+e.id);
 return {source:'frc',source_id:String(e.id),title:decode(e.title),start_date:date,end_date:end,source_url:e.url||null,source_modified_at:e.modified_utc?e.modified_utc.replace(' ','T')+'Z':null,organizer:(Array.isArray(e.organizer)?e.organizer:[]).map(o=>decode(o.organizer)).filter(Boolean).join(', ')||null,location:decode(e.venue?.venue)||null,description:e.description||'',source_categories:(e.categories||[]).map(c=>decode(c.name)),source_status:e.status||null};
}
export function compare(incoming,existing,fields=['title','start_date','end_date','organizer','location','description','source_url']){
 const byId=new Map(existing.filter(e=>e.source==='frc'&&e.source_id).map(e=>[String(e.source_id),e]));
 const seen=new Set();const result=[];
 for(const row of incoming){
  seen.add(row.source_id);const old=byId.get(row.source_id);
  if(!old){
   const candidateIds=existing.filter(e=>e.source==='frc'&&!e.source_id &&
    (e.start_date===row.start_date||e.title.toLowerCase()===row.title.toLowerCase())).map(e=>e.id);
   result.push({status:candidateIds.length?'REVIEW':'NEW',incoming:row,candidate_ids:candidateIds});
   continue;
  }
  const changes=fields.filter(k=>(old[k]??'')!==(row[k]??'')).map(k=>({field:k,before:old[k],after:row[k]}));
  result.push({status:changes.length?'UPDATED':'UNCHANGED',competition_id:old.id,incoming:row,changes});
 }
 for(const [id,old] of byId)if(!seen.has(id))result.push({status:'MISSING',competition_id:old.id,source_id:id});
 return result;
}

export function reviewSnapshot(snapshot, competitions) {
 const scope = snapshot?.scope;
 if (snapshot?.sourceId !== 'frc' || snapshot.status !== 'complete' || !Array.isArray(snapshot.events) ||
     snapshot.diagnostics?.length !== 0 ||
     !/^\d{4}-01-01$/.test(scope?.start) || scope.end !== scope.start.slice(0, 4) + '-12-31' ||
     !Array.isArray(competitions)) {
  throw new Error('Expected a complete annual FRC snapshot and a competitions array');
 }

 const ids = new Set();
 const incoming = snapshot.events.map(event => {
  if (event.sourceId !== 'frc' || !/^[1-9]\d*$/.test(event.externalId) || ids.has(event.externalId)) {
   throw new Error('Invalid or duplicate FRC event ID');
  }
  ids.add(event.externalId);
  return normalize({
   id: Number(event.externalId),
   title: event.title,
   start_date: event.start,
   end_date: event.end,
   url: event.sourceUrl,
   venue: { venue: event.location?.name },
   categories: (event.sourceData?.categories ?? []).map(name => ({ name })),
   status: event.sourceData?.status,
  });
 });
 if (snapshot.counts?.total !== ids.size || snapshot.counts?.rowsReceived !== ids.size ||
     snapshot.counts?.normalized !== ids.size || snapshot.counts?.uniqueIds !== ids.size ||
     snapshot.counts?.pagesExpected !== snapshot.counts?.pagesReceived) {
  throw new Error('Snapshot counts do not match its events');
 }

 const existing = competitions.filter(row =>
  row.source === 'frc' && (ids.has(String(row.source_id)) ||
   (row.start_date <= scope.end && (row.end_date || row.start_date) >= scope.start))
 );
 return compare(incoming, existing, ['title', 'start_date', 'end_date', 'location', 'source_url'])
  .map(({ incoming: event, ...entry }) => {
   if (!event) return entry;
   const { organizer, description, source_modified_at, ...candidate } = event;
   return { ...entry, incoming: candidate };
  });
}
