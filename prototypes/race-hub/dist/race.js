'use strict';
const $ = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];
const paths = {
 share:'M8 11l8-5M8 13l8 5 M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
 plus:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-8 3v5m-2.5-2.5h5',
 flag:'M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 route:'M7 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M7 6h11a3 3 0 0 1 0 6H6a3 3 0 0 0 0 6h11m5 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 cup:'M7 3h10v6a5 5 0 0 1-10 0zM7 5H2q0 6 5 6m10-6h5q0 6-5 6m-5 3v6m-5 1h10',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.4',
 change:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5', close:'M5 5l14 14M5 19 19 5'
};
all('[data-i]').forEach(i => i.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[i.dataset.i]+'"/></svg>');
const races = {
 U17:{time:'10:00', utc:'070000Z', gate:'Poarta A · Poiana de Jos', laps:3},
 U19:{time:'11:30', utc:'083000Z', gate:'Poarta B · Poiana de Sus', laps:4}
};
const schedule = [
 ['07:30','Ridicare pachete','Centrul de concurs · pana la 09:00'],
 ['09:00','Recunoastere traseu','Circuit XCO · pana la 09:40'],
 ...Object.entries(races).map(([cat,r])=>[r.time,'Start '+cat,r.gate,cat]),
 ['14:00','Festivitate de premiere','Scena principala']
];
const points=[[111,164],[80,150],[58,125],[67,105],[48,88],[66,67],[99,74],[126,43],[158,38],[171,62],[202,51],[225,33],[247,42],[240,60],[267,74],[305,62],[345,76],[353,97],[323,112],[336,138],[306,154],[269,136],[243,153],[219,142],[191,166],[156,153],[134,174],[111,164]];
const heights=[1030,1042,1055,1064,1070,1084,1092,1107,1098,1091,1106,1121,1118,1100,1095,1086,1072,1085,1080,1064,1052,1063,1051,1045,1035,1042,1038,1030];
const gain=heights.reduce((n,h,i)=>n+Math.max(0,h-(heights[i-1]??h)),0);
let length=0;
points.slice(1).forEach(([x,y],i)=>length+=Math.hypot(x-points[i][0],y-points[i][1]));
const scale=4200/length;
function routeMap(category){
 let contours='';
 for(let i=0;i<42;i++){
   const y=i*8-80;
   contours+='<path d="M-10 '+y+'q65 '+(30+18*Math.sin(i/6))+' 110 0t100 0t105 -8t120 8"/>';
 }
 return '<svg class="map" role="img" aria-label="Schema demonstrativa a circuitului, 4,2 kilometri" viewBox="0 0 400 210">'+
 '<path fill="#c6dfbd" d="M0 0H172L127 34 137 70 98 105 53 89 0 138ZM400 21L312 38 282 91 314 123 287 148 311 210H400Z"/>'+
 '<path fill="#d2e6c6" d="M0 158L72 174 125 102 161 107 202 86 269 100 253 145 197 167 215 210H0Z"/>'+
 '<g fill="none" stroke="#718767" opacity=".27" stroke-width=".8" transform="rotate(-14 200 105)">'+contours+'</g>'+
 '<path fill="none" stroke="#a9d8e5" stroke-width="4" d="M265 -5Q271 67 210 89T122 218"/>'+
 '<path fill="none" stroke="white" stroke-width="5" d="M-5 191L91 151 139 130 175 87 213 99 300 44 311 -5M174 87L148 22 101 -4M214 98L283 182 413 136"/>'+
 '<polyline fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round" points="'+points.join(' ')+'"/>'+
 '<polyline fill="none" stroke="#ec571d" stroke-width="4" stroke-linejoin="round" points="'+points.join(' ')+'"/>'+
 '<circle cx="111" cy="164" r="7" stroke="white" stroke-width="3" fill="#10483a"/><rect x="83" y="130" width="56" height="23" rx="6" fill="#10483a"/><text x="111" y="146" text-anchor="middle" fill="white" font-size="12" font-weight="bold">START</text>'+
 (category==='toate'?'':'<rect x="138" y="156" width="93" height="23" rx="6" fill="#10483a"/><text x="184" y="172" text-anchor="middle" fill="white" font-size="12">'+races[category].gate.split(' · ')[0]+' · '+category+'</text>')+
 '<text x="390" y="200" text-anchor="end" fill="#284635" font-size="12">Schema demo</text></svg>';
}

all('.metrics').forEach(el=>el.innerHTML='<div><strong>4,2 km</strong><small>Distanta / tur</small></div><div><strong>+'+gain+' m</strong><small>Urcare / tur</small></div><div><strong>Mediu</strong><small>Dificultate</small></div>');
$('elevation').innerHTML='<svg viewBox="0 0 540 110" preserveAspectRatio="none" role="img" aria-label="Altitudine intre 1030 si 1121 metri"><polygon points="0,110 '+heights.map((h,i)=>i*20+','+(1130-h)).join(' ')+' 540,110" fill="#dbede5" stroke="#17644a" stroke-width="2"/></svg>';
let cat='toate',screen='program',resultCat='U17';
function active(selector,key,value){all(selector).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===value)))}
function render(){
 $('smallmap').innerHTML=$('largemap').innerHTML=routeMap(cat);
 $('gate').textContent=cat==='toate'?'Acces la start · U17 prin Poarta A, U19 prin Poarta B':cat+' · '+races[cat].gate;

 active('[data-screen]','screen',screen);active('[data-cat]','cat',cat);
 all('#workspace > *').forEach(el=>el.hidden=el.id!==screen);
 $('timeline').innerHTML=schedule.filter(row=>!row[3]||cat==='toate'||row[3]===cat).map(([t,name,place,c])=>
 '<div class="event '+(c?'racing':'')+'"><time>'+t+'</time><span class="dot"></span><div>'+(c?'<em>'+races[c].laps+' ture</em>':'')+'<strong>'+name+'</strong><small>'+place+'</small></div></div>').join('');
 $('laps').textContent=Object.entries(races).filter(([c])=>cat==='toate'||cat===c).map(([c,r])=>c+' · '+r.laps+' ture · '+(4.2*r.laps).toFixed(1).replace('.',',')+' km').join('   /   ');
}
function navigate(page,category=cat){
 screen=page;cat=category;
 const u=new URL(location.href);u.searchParams.set('categorie',cat);u.searchParams.set('sectiune',screen);
 if(screen==='rezultate')u.searchParams.set('clasament',resultCat);else u.searchParams.delete('clasament');
 if(location.protocol!=='file:')history.pushState(null,'',u.href);
 render();
}
function readUrl(){
 const q=new URLSearchParams(location.search);
 cat=['U17','U19'].includes(q.get('categorie'))?q.get('categorie'):'toate';
 screen=['program','traseu','rezultate','info'].includes(q.get('sectiune'))?q.get('sectiune'):'program';
 resultCat=q.get('clasament')==='U19'?'U19':'U17';
 render();setupResults();
}
function jump(page,c=cat){if(page==='rezultate' && c!=='toate'){resultCat=c;setupResults()}navigate(page,c);document.querySelector('nav').scrollIntoView()}
all('[data-screen]').forEach(b=>b.onclick=()=>jump(b.dataset.screen));
all('[data-cat]').forEach(b=>b.onclick=()=>navigate('program',b.dataset.cat));
$('more').onclick=$('expand').onclick=()=>jump('traseu');
$('news').onclick=$('source').onclick=()=>jump('info');
const modal=$('modal');
$('close').onclick=()=>modal.close();
function show(title,html){
 $('modalTitle').textContent=title;$('body').innerHTML=html;modal.showModal();
}
function choose(callback){
 show('Alege categoria',Object.entries(races).map(([c,r])=>'<button class="outline wide" id="pick'+c+'">'+c+' · '+r.time+' · '+r.gate+'</button>').join(''));
 Object.keys(races).forEach(c=>$('pick'+c).onclick=()=>{modal.close();callback(c)});
}
$('start').onclick=()=>choose(c=>{jump('program',c);const row=document.querySelector('.racing');row.tabIndex=-1;row.focus({preventScroll:true});row.scrollIntoView({block:'center'})});
function download(name,type,content){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([content],{type}));document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function makeCalendar(c){
 const r=races[c];
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//3PEAKS//Race Hub Demo//RO','BEGIN:VEVENT','UID:piatra-verde-2027-'+c+'@demo.invalid','DTSTAMP:20270102T080000Z','DTSTART:20270424T'+r.utc,'SUMMARY:[DEMO] Cupa Piatra Verde '+c,'LOCATION:'+r.gate,'DESCRIPTION:Exemplu fictiv. Ora Romaniei.','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
$('save').onclick=()=>choose(c=>{navigate(screen,c);download('Demo-'+c+'.ics','text/calendar',makeCalendar(c))});
function makeGpx(){
 return '<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1" creator="3PEAKS Demo"><trk><name>DEMO - nu folosi pentru navigatie</name><trkseg>'+
 points.map(([x,y],i)=>'<trkpt lat="'+(45.59+(164-y)*scale/111100).toFixed(6)+'" lon="'+(25.55+(x-111)*scale/77900).toFixed(6)+'"><ele>'+heights[i]+'</ele></trkpt>').join('')+'</trkseg></trk></gpx>';
}
$('gpx').onclick=()=>download('Circuit-DEMO-v2.gpx','application/gpx+xml',makeGpx());
$('share').onclick=()=>{
 show('Distribuie pagina','<p>Linkul pastreaza sectiunea si categoria selectata. Accesul la acest preview este privat.</p><input aria-label="Link pagina" id="link" readonly><button id="copy" class="orange wide">Copiaza linkul</button>');
 $('link').value=location.href;
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('link').value);$('copy').textContent='Link copiat'}catch{$('link').select();$('copy').textContent='Copiaza manual textul selectat'}};
};
$('report').onclick=()=>{
 show('Semnaleaza o eroare','<p>In demo poti descarca sesizarea pentru editor. Nu se trimite nimic automat.</p><textarea id="note" aria-label="Corectie propusa" placeholder="Ce informatie trebuie corectata?" rows="4" maxlength="800"></textarea><button class="orange wide" id="export">Descarca sesizarea</button>');
 $('export').onclick=()=>{if(!$('note').value.trim())return $('note').focus();download('Corectie-demo.txt','text/plain','Cupa Piatra Verde 2027 · '+cat+'\n'+$('note').value.trim());modal.close()};
};
const splits={U17:[[766,770,751],[773,752,783],[781,762,771],[770,792,784]],U19:[[700,698,712,701],[692,714,695,708],[716,717,697,709],[720,701,711,711]]};
function setupResults(){
 active('[data-result]','result',resultCat);
 $('lap').innerHTML=splits[resultCat][0].map((_,i,a)=>'<option value="'+(i+1)+'">'+(i+1)+(i===a.length-1?' · Final':'')+'</option>').join('');
 $('lap').value=String(races[resultCat].laps);rank();
}
function rank(){
 const n=Number($('lap').value);
 const rows=splits[resultCat].map((times,i)=>({bib:(resultCat==='U17'?100:200)+i+1,total:times.slice(0,n).reduce((a,b)=>a+b,0)})).sort((a,b)=>a.total-b.total);
 const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
 $('results').innerHTML='<table><thead><tr><th>Loc</th><th>Numar</th><th>Timp</th><th>Diferenta</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>#'+r.bib+'</td><td>'+fmt(r.total)+'</td><td>'+(i?'+'+fmt(r.total-rows[0].total):'—')+'</td></tr>').join('')+'</tbody></table>';
}
$('lap').onchange=rank;
all('[data-result]').forEach(b=>b.onclick=()=>{resultCat=b.dataset.result;navigate('rezultate');setupResults()});
window.onpopstate=readUrl;readUrl();
