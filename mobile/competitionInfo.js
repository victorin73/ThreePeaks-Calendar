// One read-only adapter for the browser and React Native. No roster or RSVP fields.
(function (root) {
  function safeLink(value) {
    if (typeof value !== 'string' || !/^https?:\/\/[^\s]+$/i.test(value)) return '';
    try {
      const url = new URL(value);
      return url.hostname && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }
  function details(event) {
    const links = {};
    const starts = [];
    const notes = [];
    const raw = String(event.description || '').replace(/<br\s*\/?>|<\/p>/gi, '\n').replace(/<[^>]*>/g, ' ');
    for (const line of raw.split(/\r?\n/).map(x => x.trim()).filter(Boolean)) {
      const start = /^Start\s+([^:]{1,48}):\s*([01]\d|2[0-3]):([0-5]\d)(?:\s*\|\s*(.+))?$/i.exec(line);
      if (start) {
        starts.push({ category: start[1].trim(), time: start[2] + ':' + start[3], place: start[4] || '' });
        continue;
      }
      const resource = /^(Navigatie|Program|GPX|Regulament|Inscrieri|Live|Rezultate|Clasament):\s*(\S+)$/i.exec(line);
      if (resource && safeLink(resource[2]) && !links[resource[1].toLowerCase()]) {
        links[resource[1].toLowerCase()] = safeLink(resource[2]);
      } else notes.push(line);
    }
    const coords = [event.latitude, event.longitude];
    const valid = coords.every((v,i) => v != null && String(v).trim() && Math.abs(Number(v)) <= (i ? 180 : 90));
    const point = valid ? encodeURIComponent(coords.join(',')) : '';
    const place = String(event.location || '').trim();
    const destination = point || encodeURIComponent(place);
    const date = value => String(value).split('-').reverse().join('.');
    const interval = date(event.start_date) + (event.end_date && event.end_date !== event.start_date ? ' – ' + date(event.end_date) : '');
    const state = ({cancelled:'Anulata', postponed:'Amanata', scheduled:'Programata'})[event.status] || 'Status neconfirmat';
    const source = safeLink(event.source_url);
    const categories = [...new Set([...(event.categories || []), ...starts.map(s => s.category)].filter(Boolean))];
    const sections = [
      ['Program', [['Program complet',links.program],['Regulament',links.regulament],['Inscrieri',links.inscrieri]]],
      ['Traseu', [['Navigatie',links.navigatie], [point?'Google Maps':'Cauta localitatea',destination && 'https://www.google.com/maps/dir/?api=1&destination='+destination],['Waze',point && 'https://waze.com/ul?ll='+point+'&navigate=yes'],['Traseu GPX',links.gpx]]],
      ['Rezultate', [['Cronometrare live',links.live],['Rezultate',links.rezultate],['Clasament',links.clasament]]]
    ].map(([label, items]) => ({label, items:items.filter(item => item[1])}));
    return {
      interval, state, categories, starts, sections, notes: notes.join('\n'), source,
      share: [event.title, state, interval, place, source].filter(Boolean).join('\n'),
      calendar: function () {
        const end = new Date((event.end_date || event.start_date) + 'T00:00:00Z');
        if (event.status !== 'scheduled' || !Number.isFinite(end.getTime())) return '';
        end.setUTCDate(end.getUTCDate()+1);
        const dates = (event.start_date + '/' + end.toISOString().slice(0,10)).replace(/-/g,'');
        return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(event.title) +
          '&dates=' + dates + '&location=' + encodeURIComponent(place);
      }
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = details;
  else root.competitionInfo = details;
})(globalThis);
