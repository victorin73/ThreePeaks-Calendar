import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const adminScript = html.slice(html.indexOf('let editingId='), html.indexOf('const canEdit='));
const fieldNames = [...html.matchAll(/<(?:input|select|textarea) name="([^"]+)"/g)].map(match => match[1]);

function setup(role = 'admin', writeError = null) {
  const elements = new Map();
  const writes = [];
  const existing = { id: 'existing-id', source: 'frc', source_id: null, title: 'Race', start_date: '2027-01-03' };
  const lookup = id => {
    if (!elements.has(id)) elements.set(id, {
      value: '', options: [],
      replaceChildren() { this.options = []; this.value = ''; },
      add(option) {
        if (!this.options.length) this.value = option.value;
        this.options.push(option);
      },
    });
    return elements.get(id);
  };
  const form = lookup('adminForm');
  form.elements = Object.fromEntries(fieldNames.map(name => [name, lookup(name)]));
  form.reset = () => Object.values(form.elements).forEach(field => { field.value = ''; });
  form.querySelectorAll = () => Object.values(form.elements);
  form.querySelector = lookup;
  function write(method, payload) {
    const filters = [];
    writes.push({ method, payload, filters });
    return {
      eq(key, value) { filters.push(['eq', key, value]); return this; },
      is(key, value) { filters.push(['is', key, value]); return this; },
      select() { return this; },
      async single() { return { error: writeError }; },
    };
  }
  runInNewContext(adminScript, {
    $: lookup, authorized: true, member: { role }, defs: [[0, 0, []], [0, 0, []]],
    events: [{ record: existing }],
    Option: class { constructor(text, value) { Object.assign(this, { text, value }); } },
    FormData: class { get(key) { const field = form.elements[key]; return field?.disabled ? null : field?.value; } },
    db: { from: table => {
      assert.equal(table, 'competitions');
      return { insert: payload => write('insert', payload), update: payload => write('update', payload) };
    } },
    loadCalendar: async () => {},
  });
  const candidate = { source: 'frc', source_id: '17', title: 'Race', start_date: '2027-01-03' };
  return {
    existing, lookup, writes,
    async load(status) {
      lookup('frcReport').files = [{ text: async () => JSON.stringify({
        proposals: [{ status, incoming: candidate, candidate_ids: [existing.id] }],
      }) }];
      await lookup('frcReport').onchange();
    },
    review() { lookup('reviewFrcCandidate').onclick(); },
    save() { return form.onsubmit({ preventDefault() {} }); },
  };
}

test('loads a new FRC proposal and writes only after save', async () => {
  const app = setup();
  await app.load('NEW');
  app.review();
  assert.equal(app.writes.length, 0);
  await app.save();
  assert.equal(app.writes.length, 1);
  assert.equal(app.writes[0].method, 'insert');
  assert.equal(app.writes[0].payload.source, 'frc');
  assert.equal(app.writes[0].payload.source_id, '17');
});

test('links a reviewed legacy row with a conditional ID-only update', async () => {
  const app = setup();
  await app.load('REVIEW');
  app.lookup('frcMatch').value = app.existing.id;
  app.review();
  await app.save();
  assert.equal(app.writes.length, 1);
  const [{ method, payload, filters }] = app.writes;
  assert.equal(method, 'update');
  assert.deepEqual({ ...payload }, { source_id: '17' });
  assert.deepEqual(filters, [
    ['eq', 'id', app.existing.id], ['eq', 'source', 'frc'], ['is', 'source_id', null],
  ]);
});

test('keeps the form open with a clear message on a duplicate ID', async () => {
  const app = setup('admin', { code: '23505', message: 'duplicate' });
  await app.load('NEW');
  app.review();
  await app.save();
  assert.equal(app.lookup('adminForm').hidden, false);
  assert.match(app.lookup('adminStatus').textContent, /exista deja/);
});

test('blocks proposal review and save for a non-admin', async () => {
  const app = setup('member');
  await app.load('NEW');
  app.review();
  await app.save();
  assert.equal(app.writes.length, 0);
  assert.equal(app.lookup('frcCandidate').options.length, 0);
});
