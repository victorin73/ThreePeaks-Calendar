import assert from 'node:assert/strict';
import test from 'node:test';
import { reviewSnapshot } from './frc-calendar.mjs';

const snapshot = {
  sourceId: 'frc', status: 'complete', scope: { start: '2027-01-01', end: '2027-12-31' },
  counts: { total: 1, rowsReceived: 1, uniqueIds: 1, normalized: 1, pagesExpected: 1, pagesReceived: 1 },
  diagnostics: [],
  events: [{ sourceId: 'frc', externalId: '1', title: 'Race', start: '2027-02-01' }],
};
const existing = { id: 8, source: 'frc', source_id: '1', title: 'Race', start_date: '2027-02-01', end_date: '2027-02-01', organizer: 'Club' };

test('retains existing IDs and ignores fields unavailable in the connector', () => {
  const [row] = reviewSnapshot(snapshot, [existing]);
  assert.equal(row.status, 'UNCHANGED');
  assert.equal(row.competition_id, 8);
  assert.equal(Object.hasOwn(row.incoming, 'organizer'), false);
});

test('flags missing rows only in the requested year and rejects partial snapshots', () => {
  const rows = reviewSnapshot(snapshot, [
    { ...existing, source_id: '2' },
    { ...existing, source_id: '3', start_date: '2026-02-01', end_date: '2026-02-01' },
  ]);
  assert.deepEqual(rows.filter(row => row.status === 'MISSING').map(row => row.source_id), ['2']);
  assert.throws(() => reviewSnapshot({ ...snapshot, status: 'partial' }, []));
});

test('asks for manual linkage only when a legacy row is a candidate', () => {
  const legacy = { ...existing, source_id: null };
  assert.deepEqual(reviewSnapshot(snapshot, [legacy])[0].candidate_ids, [8]);
  assert.equal(reviewSnapshot(snapshot, [legacy])[0].status, 'REVIEW');
  const unrelated = { ...legacy, title: 'Other race', start_date: '2027-03-01', end_date: '2027-03-01' };
  assert.equal(reviewSnapshot(snapshot, [unrelated])[0].status, 'NEW');
});
