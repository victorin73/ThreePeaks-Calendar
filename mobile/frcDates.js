// Same public feed and local calendar dates as SportsCalendar-Connectors.
const endpoint = 'https://federatiadeciclism.ro/wp-json/tribe/events/v1/events';

function day(value) {
  const date = value?.slice(0, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date) throw Error('Data FRC invalida.');
  return date;
}

export async function fetchSeason(year, signal, fetcher = fetch) {
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw Error('An invalid.');
  const rows = new Map();
  let pages = 1, total;
  for (let page = 1; page <= pages; page++) {
    const url = endpoint + '?start_date=' + year + '-01-01&end_date=' + year + '-12-31&per_page=50&page=' + page;
    const response = await fetcher(url, { signal, headers: { 'Cache-Control': 'no-cache' } });
    if (!response.ok) throw Error('FRC HTTP ' + response.status);
    const data = await response.json();
    if (page === 1) {
      pages = data.total_pages;
      total = data.total;
    }
    if (!Array.isArray(data.events) || !Number.isInteger(pages) || pages < 1 || pages > 100 ||
        !Number.isInteger(total) || total < 1 || total !== data.total || pages !== data.total_pages)
      throw Error('Calendar FRC gol sau incomplet. Reincearca mai tarziu.');
    for (const event of data.events) {
      const id = String(event.id);
      const start = day(event.start_date);
      const end = day(event.end_date ?? event.start_date);
      if (!Number.isSafeInteger(event.id) || event.id < 1 || rows.has(id) || !event.title?.trim() ||
          end < start || start > year + '-12-31' || end < year + '-01-01')
        throw Error('Competitie FRC invalida sau duplicata.');
      rows.set(id, { id, title: event.title.trim(), start_date: start, end_date: end });
    }
  }
  if (rows.size !== total) throw Error('Lipsesc competitii din raspunsul FRC.');
  return [...rows.values()];
}

export function reviewDates(incoming, local, year) {
  const linked = new Map();
  const report = { changes: [], unmatched: [], missing: [], same: 0 };
  for (const row of local) {
    if (row.source !== 'frc' || !row.source_id) continue;
    const key = String(row.source_id);
    if (linked.has(key)) throw Error('ID FRC duplicat in calendar: ' + key);
    linked.set(key, row);
  }
  for (const next of incoming) {
    const current = linked.get(next.id);
    if (!current) { report.unmatched.push(next); continue; }
    linked.delete(next.id);
    if (current.start_date === next.start_date && (current.end_date || current.start_date) === next.end_date)
      report.same++;
    else report.changes.push({ current, next });
  }
  report.missing = [...linked.values()].filter(row => row.start_date <= year + '-12-31' &&
    (row.end_date || row.start_date) >= year + '-01-01');
  return report;
}

export async function applyDates(db, { current, next }) {
  if (current.source !== 'frc' || !current.source_id || String(current.source_id) !== next.id)
    throw Error('Asociere FRC invalida.');
  let query = db.from('competitions').update({ start_date: next.start_date, end_date: next.end_date })
    .eq('id', current.id).eq('source', 'frc').eq('source_id', current.source_id)
    .eq('start_date', current.start_date);
  query = current.end_date == null ? query.is('end_date', null) : query.eq('end_date', current.end_date);
  const { data, error } = await query.select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw Error('Cursa s-a schimbat sau nu ai acces. Verifica din nou.');
}
