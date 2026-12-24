import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchSeason, reviewDates, applyDates } from './frcDates.js';

const row = { id: 25379, title: 'Peak Performance', start_date: '2027-04-24 00:00:00', end_date: '2027-04-24' };
const local = { id: 'existing', source: 'frc', source_id: '25379', start_date: '2027-05-08', end_date: null };
const feed = (events, total = events.length, total_pages = 1) => async () =>
  ({ ok: true, json: async () => ({ events, total, total_pages }) });

test('all pages, dates local to Romania and stable IDs', async () => {
  const events = await fetchSeason(2027, null, url => feed([{...row, id: url.endsWith('page=2') ? 25390 : 25379}], 2, 2)());
  const report = reviewDates(events, [local, {...local, source:'manual', source_id:'25390'}, {...local, source_id:'42'}], 2027);
  assert.equal(report.changes.length, 1);
  assert.equal(report.changes[0].next.start_date, '2027-04-24');
  assert.equal(report.unmatched[0].id, '25390');
  assert.equal(report.missing[0].source_id, '42');
  assert.equal(reviewDates(events, [{...local, start_date:'2027-04-24'}], 2027).same, 1);
});

test('reject incomplete, duplicate, empty and invalid responses', async () => {
  for (const fetcher of [feed([row],2),feed([row,row]),feed([]),feed([{...row,start_date:'2027-02-29'}]),
    async () => ({ok:false,status:503})]) await assert.rejects(fetchSeason(2027,null,fetcher));
});

test('only dates change, old interval and both IDs must match', async () => {
  const [next] = await fetchSeason(2027,null,feed([row]));
  const filters = {};
  const db = {
    from(table) { assert.equal(table,'competitions'); return this; },
    update(data) { assert.deepEqual(data,{start_date:'2027-04-24',end_date:'2027-04-24'});return this; },
    eq(key,value) { filters[key]=value;return this; },
    is(key,value) { assert.equal(value,null);return this.eq(key,value); },
    select() { return this; }, maybeSingle() { return {data:{id:'existing'}}; },
  };
  await applyDates(db,{current:local,next});
  assert.deepEqual(filters,local);
  db.maybeSingle = () => ({data:null});
  await assert.rejects(applyDates(db,{current:local,next}),/schimbat/);
  await assert.rejects(applyDates(db,{current:{...local,source:'manual'},next}),/invalida/);
});
