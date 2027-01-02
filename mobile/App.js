import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, FlatList, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import EditorialForm from './EditorialForm';
import CompetitionDetails from './CompetitionDetails';
import FrcReview from './FrcReview';
import CalendarOverview, { dateKey, memberColor, shiftMonth } from './CalendarOverview';
import { signIn, supabase } from './supabase';

const selectionKey = (competitionId, member) => competitionId + '|' + member;
const isActive = event => !['cancelled', 'postponed'].includes(event.status);


const answers = { none: 'Fara selectie', interested: 'Ma intereseaza', going: 'Particip', declined: 'Nu particip' };
const emptyReply = { intent: 'none', registered: false };
function readReply(row) {
  return { intent: row.selected ? 'going' : row.rsvp_other || 'none', registered: !!row.registered };
}
function writeReply({ intent, registered }) {
  return { selected: intent === 'going', rsvp_other: ['interested', 'declined'].includes(intent) ? intent : null, registered };
}
function matchesReply(reply, value) {
  return value === 'registered' ? reply.registered : value === 'pending'
    ? reply.intent === 'going' && !reply.registered : reply.intent === value;
}

const fields = [
  ['title', 'Denumire *'], ['start_date', 'Data start * (AAAA-LL-ZZ)'],
  ['end_date', 'Data final (AAAA-LL-ZZ)'], ['location', 'Locatie'], ['organizer', 'Organizator'],
  ['discipline', 'Disciplina *', ['Sosea','MTB XCO','MTB XCO / XCC','MTB XCM','MTB XCE','MTB','Ciclocros','Gravel','Pista','Triatlon','Duatlon','Cros Duatlon','Eveniment']],
  ['competition_type', 'Tip *', ['CN','CR','Amator','Balcanice','Europene','Mondiale','Eveniment']],
  ['categories', 'Categorii (ex. U17, U19)'], ['stage_number', 'Etapa CR'],
  ['status', 'Status', ['scheduled','postponed','cancelled']],
  ['source_url', 'Link oficial'], ['map', 'Link Google Maps / Waze'], ['description', 'Observatii'],
];
const statusNames = { scheduled: 'Programata', postponed: 'Amanata', cancelled: 'Anulata' };
const mapLine = /(?:^|\n)Navigatie: (https?:\/\/\S+)$/i;

function draftFor(event) {
  const values = Object.fromEntries(fields.map(([key]) => [key, String(event[key] ?? '')]));
  values.status ||= 'scheduled';
  values.categories = (event.categories ?? []).join(', ');
  values.map = values.description.match(mapLine)?.[1] ?? '';
  values.description = values.description.replace(mapLine, '');
  return values;
}

function racePayload(draft) {
  const data = Object.fromEntries(fields.map(([key]) => [key, draft[key].trim()]));
  const valid = value => /^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value;
  if (!data.title || !data.discipline || !data.competition_type) throw Error('Completeaza campurile obligatorii.');
  if (!valid(data.start_date) || (data.end_date && (!valid(data.end_date) || data.end_date < data.start_date)))
    throw Error('Verifica datele si ordinea lor. Exemplu 2027-04-24.');
  if (data.stage_number && !/^[1-9]\d*$/.test(data.stage_number)) throw Error('Etapa trebuie sa fie un numar pozitiv.');
  for (const link of [data.source_url, data.map]) {
    if (!link) continue;
    try {
      if (!/^https?:\/\/\S+$/i.test(link) || !new URL(link).hostname) throw Error();
    } catch { throw Error('Verifica linkurile. Foloseste https:// sau http://.'); }
  }
  // Keep navigation visible to web clients without requiring a new column.
  if (data.map) data.description = [data.description, 'Navigatie: ' + data.map].filter(Boolean).join('\n');
  delete data.map;
  data.end_date ||= null;
  data.source_url ||= null;
  data.stage_number = Number(data.stage_number) || null;
  data.categories = [...new Set(data.categories.split(',').map(s => s.trim()).filter(Boolean))];
  return data;
}

function warningsFor(events, data, id) {
  const normalize = value => value.trim().toLowerCase().replace(/\s+/g, ' ');
  return events.filter(e => e.id !== id && e.start_date <= (data.end_date || data.start_date)
    && data.start_date <= (e.end_date || e.start_date)).map(e =>
      (normalize(e.title) === normalize(data.title) ? 'Posibil duplicat' : 'Suprapunere') + ' • ' + e.title + ' • ' + e.start_date);
}

function RaceEditor({ event, events, close, done }) {
  const [draft, setDraft] = useState(() => draftFor(event));
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const editing = event.id != null;

  async function persist(data) {
    if (lock.current || (editing && event.source !== 'manual')) return;
    lock.current = true;
    setBusy(true);
    try {
      const table = supabase.from('competitions');
      const query = editing
        ? (data ? table.update(data) : table.delete()).eq('id', event.id).eq('source', 'manual')
        : table.insert({ ...data, source: 'manual' });
      const guarded = editing && data ? require('./editorial').guard(query,event) : query;
      const result = await guarded.select('id').single();
      if (result.error) throw result.error;
      done(data ? 'Competitie salvata' : 'Competitie stearsa');
    } catch (error) {
      Alert.alert('Operatia nu a fost confirmata', error.message + '\nVerifica lista inainte sa reincerci.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function save() {
    let data;
    try { data = racePayload(draft); }
    catch (error) { Alert.alert('Verifica formularul', error.message); return; }
    const warnings = warningsFor(events, data, event.id);
    if (!warnings.length) return persist(data);
    Alert.alert('Verifica alte curse din interval', warnings.join('\n'), [
      { text: 'Inapoi', style: 'cancel' }, { text: 'Salveaza oricum', onPress: () => persist(data) },
    ]);
  }

  return <Modal visible animationType="slide" onRequestClose={() => { if (!lock.current) close(); }}>
    <SafeAreaView style={styles.screen}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.detail}>
      <Text style={styles.title}>{editing ? 'Editare competitie' : 'Adauga competitie'}</Text>
      {fields.map(([key, label, options]) => <View key={key}>
        <Text style={styles.date}>{label}</Text>
        {options ? <View style={styles.people}>{[...new Set([...options, draft[key]].filter(Boolean))].map(value =>
          <Pressable key={value} disabled={busy} accessibilityRole="button" accessibilityState={{ selected: draft[key] === value }}
            style={[styles.chip, draft[key] === value && styles.checked]}
            onPress={() => setDraft({ ...draft, [key]: value })}>
            <Text style={draft[key] === value && styles.checkedText}>{statusNames[value] || value}</Text>
          </Pressable>)}</View> :
          <TextInput value={draft[key]} editable={!busy} accessibilityLabel={label} multiline={key === 'description'}
            placeholder={key === 'description' ? 'Start U17: 10:00 | Poarta A\nGPX: https://...\nRezultate: https://...' : undefined}
            maxLength={key === 'title' ? 250 : undefined} autoCapitalize="none" autoCorrect={false}
            style={{ borderWidth: 1, borderColor: '#98adb1', borderRadius: 8, padding: 10, color: '#14343b', backgroundColor: 'white' }}
            onChangeText={value => setDraft(previous => ({ ...previous, [key]: value }))} />}
      </View>)}
      <Pressable accessibilityRole="button" disabled={busy} style={[styles.chip, styles.checked]} onPress={save}>
        <Text style={styles.checkedText}>{busy ? 'Se proceseaza…' : 'Salveaza'}</Text>
      </Pressable>
      <Pressable disabled={busy} style={styles.chip} onPress={close}><Text>Renunta</Text></Pressable>
      {editing && <Pressable disabled={busy} style={styles.chip} onPress={() =>
        Alert.alert('Stergi competitia?', event.title + '\nSelectiile familiei pot fi pierdute.', [
          { text: 'Renunta', style: 'cancel' }, { text: 'Sterge', style: 'destructive', onPress: () => persist(null) },
        ])}><Text style={styles.error}>Sterge competitia</Text></Pressable>}
    </ScrollView>
  </SafeAreaView></Modal>;
}

function Calendar() {
  const [showFrc, setShowFrc] = useState(false);
  const [editor, setEditor] = useState(null);
  const [session, setSession] = useState(null);
  const [member, setMember] = useState(null);
  const [names, setNames] = useState({});
  const [rosterReady, setRosterReady] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [events, setEvents] = useState([]);
  const [selections, setSelections] = useState({});
  const [query, setQuery] = useState('');
  const [view, setView] = useState('Lista');
  const [showFilters, setShowFilters] = useState(false);
  const [draftFilters, setDraftFilters] = useState({});
  const [picker, setPicker] = useState(null);
  const [extended, setExtended] = useState(false);
  const [filters, setFilters] = useState({});
  const [showProfile, setShowProfile] = useState(false);
  const [months, setMonths] = useState(1);
  const [month, setMonth] = useState(() => new Date(Math.max(2027, new Date().getFullYear()), new Date().getFullYear() < 2027 ? 0 : new Date().getMonth(), 1));
  const [day, setDay] = useState(null);
  const [editorial, setEditorial] = useState(null);
  const [detail, setDetail] = useState(null);
  const [showOverlaps, setShowOverlaps] = useState(false);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const request = useRef(0);
  const userId = session?.user.id;

  const accountRef = useRef(null);
  const clearFamily = useCallback(() => {
    setEditorial(null);
    setEditor(null);
    setShowFrc(false);
    setDraftFilters({});
    setShowProfile(false);
    setShowOverlaps(false);
    setMember(null);
    setNames({});
    setRosterReady(false);
    setNameDraft('');
    setPicker(null);
    setExtended(false);
    setFilters({});
    setShowFilters(false);
    setSelections({});
  }, []);
  const refresh = useCallback(async () => {
    if (savingRef.current) return;
    const current = ++request.current;
    setError('');
    setRefreshing(true);
    try {
      const calendar = await supabase.from('competitions').select('*').order('start_date').order('id');
      if (calendar.error) throw calendar.error;
      if (current !== request.current) return;
      setEvents(calendar.data);
      setDetail(previous => previous ? calendar.data.find(row => row.id === previous.id) || null : null);
      if (!userId) return;
      const profile = await supabase.from('family_users').select('member_id,role').eq('user_id', userId).maybeSingle();
      if (profile.error) throw profile.error;
      if (current !== request.current) return;
      if (!profile.data || !['admin','member'].includes(profile.data.role)) {
        clearFamily();
        return;
      }
      const roster = await supabase.rpc('calendar_family_members');
      if (current !== request.current) return;
      if (roster.error || !roster.data?.some(row => row.member_id === profile.data.member_id))
        throw Error('Lista familiei este indisponibila.');
      const profiles = Object.fromEntries(roster.data.map(row => [row.member_id, row.display_name]));
      const columns = 'race_id,competition_id,member_id,selected';
      let choices = await supabase.from('race_selections').select(columns + ',rsvp_other,registered');
      const available = !['42703','PGRST204'].includes(choices.error?.code);
      if (!available) choices = await supabase.from('race_selections').select(columns);
      if (current !== request.current) return;

      if (choices.error) throw choices.error;
      if (current !== request.current) return;
      setMember(profile.data);
      setRosterReady(true);
      setNames(profiles);
      setExtended(available);
      const legacyIds = new Map(calendar.data.filter(event => event.legacy_key).map(event => [event.legacy_key, event.id]));
      setSelections(Object.fromEntries(choices.data.filter(row => Object.prototype.hasOwnProperty.call(profiles,row.member_id)).map(row => [
        selectionKey(row.competition_id ?? legacyIds.get(row.race_id) ?? row.race_id, row.member_id), readReply(row),
      ])));
    } catch (problem) {
      if (current === request.current) { clearFamily(); setError(problem.message); }
    } finally {
      if (current === request.current) setRefreshing(false);
    }
  }, [userId, clearFamily]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      const id = next?.user.id ?? null;
      if (accountRef.current !== id) {
        accountRef.current = id;
        request.current++;
        savingRef.current = false;
        setSaving(false);
        clearFamily();
        setDetail(null);
        setEvents([]);
        setError('');
      }
      setSession(next);
    });
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') supabase.auth.startAutoRefresh();
      else supabase.auth.stopAutoRefresh();
    });
    if (AppState.currentState === 'active') supabase.auth.startAutoRefresh();
    return () => {
      subscription.unsubscribe();
      appState.remove();
      supabase.auth.stopAutoRefresh();
    };
  }, [clearFamily]);

  useEffect(() => {
    clearFamily();
    setDetail(null);
    refresh();
    const active = AppState.addEventListener('change', state => {
      if (state === 'active' && accountRef.current === (userId ?? null)) refresh();
    });
    return () => { request.current++; active.remove(); };
  }, [refresh, clearFamily, userId]);

  async function saveReply(event, memberId, reply) {
    if (savingRef.current || refreshing || !isActive(event) ||
        !member || (member.role !== 'admin' && member.member_id !== memberId)) return;
    savingRef.current = true;
    setSaving(true);
    setError('');
    const key = selectionKey(event.id, memberId);
    const generation = request.current;
    try {
      const { error: saveError } = await supabase.from('race_selections').upsert({
        race_id: event.legacy_key || event.id,
        competition_id: event.id,
        member_id: memberId,
        ...(extended ? writeReply(reply) : { selected: reply.intent === 'going' }),
      });
      if (saveError) throw saveError;
      if (generation !== request.current) return;
      setPicker(null);
      setSelections(previous => ({ ...previous, [key]: reply }));
    } catch (problem) {
      if (generation === request.current) Alert.alert('Participarea nu a fost salvata', problem.message);
    } finally {
      if (generation === request.current) { savingRef.current = false; setSaving(false); }
    }
  }

  async function rename() {
    const generation = request.current;
    const name = nameDraft.trim();
    if (!member || !name || savingRef.current || refreshing) return;
    savingRef.current = true;
    setSaving(true);
    setError('');
    try {
      const { error: renameError } = await supabase.rpc('calendar_set_display_name', { new_name: name });
      if (generation !== request.current) return;
      if (renameError) throw renameError;
      setNames(previous => ({ ...previous, [member.member_id]: name }));
      setNameDraft('');
    } catch (problem) {
      if (generation === request.current) setError(problem.message);
    } finally {
      if (generation === request.current) { savingRef.current = false; setSaving(false); }
    }
  }

  async function authenticate() {
    setSigningIn(true);
    setError('');
    try {
      if (session) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) throw signOutError;
      } else {
        await signIn();
      }
    } catch (problem) {
      setError(problem.message);
    } finally {
      setSigningIn(false);
    }
  }

  const search = query.trim().toLowerCase();
  const replyOf = (event, id) => selections[selectionKey(event.id, id)] || emptyReply;
  const participants = event => Object.keys(names).filter(id => replyOf(event, id).intent === 'going');
  const statusOptions = { ...answers, registered: 'Inscris', pending: 'Particip, neinscris' };
  const filterFields = [['competition_type', 'Tip'], ['discipline', 'Disciplina'], ['member', 'Sportiv']];
  if (extended && member) filterFields.push(['reply', 'Participare']);
  const filtered = events.filter(event => {
    if (search && ![event.title, event.discipline, event.location].some(value => value?.toLowerCase().includes(search))) return false;
    if (view !== 'Lista') return true;
    if (filters.competition_type && event.competition_type !== filters.competition_type) return false;
    if (filters.discipline && event.discipline !== filters.discipline) return false;
    if (filters.reply) return (filters.member ? [filters.member] : Object.keys(names))
      .some(id => matchesReply(replyOf(event, id), filters.reply));
    return !filters.member || participants(event).includes(filters.member);
  });
  const planned = events.filter(event => isActive(event) && participants(event).length);
  const today = dateKey(new Date());
  const next = planned.find(event => (event.end_date || event.start_date) >= today);
  const periodStart = dateKey(month);
  const periodEnd = dateKey(shiftMonth(month, months));
  const overlapDays = [];
  if (showOverlaps && view === 'Calendar') {
    for (const date = new Date(month); dateKey(date) < periodEnd; date.setDate(date.getDate() + 1)) {
      const key = dateKey(date);
      if (filtered.filter(event => isActive(event) && participants(event).length &&
          event.start_date <= key && key <= (event.end_date || event.start_date)).length > 1) overlapDays.push(key);
    }
  }
  const visibleDay = day && periodStart <= day && day < periodEnd ? day : null;
  const dayEvents = visibleDay ? filtered.filter(event => event.start_date <= day && day <= (event.end_date || event.start_date)) : [];
  const dayOverlap = dayEvents.filter(event => isActive(event) && participants(event).length).length > 1;
  const filterCount = Object.values(filters).filter(Boolean).length;
  function participation(item, compact) {
    return member && <View style={styles.people}>{Object.entries(names).map(([id, person]) => {
      const reply = replyOf(item, id);
      const going = reply.intent === 'going';
      const disabled = refreshing || saving || !isActive(item) || (member.role !== 'admin' && member.member_id !== id);
      if (compact && reply.intent === 'none' && !reply.registered && id !== member.member_id) return null;
      const label = person + (reply.intent === 'none' ? (disabled ? '' : ' +') : ' · ' + answers[reply.intent])
        + (reply.registered ? ' · Inscris' : '');
      return <Pressable key={id} accessibilityRole="button" accessibilityLabel={label + ', ' + item.title}
        accessibilityState={{ disabled }} disabled={disabled}
        onPress={() => extended ? setPicker({ item, id, reply }) :
          saveReply(item, id, { intent: going ? 'none' : 'going', registered: false })}
        style={[styles.chip, going && { backgroundColor: memberColor(id, names) }, disabled && styles.disabled]}>
        <Text style={going ? styles.checkedText : null}>{label}</Text>
      </Pressable>;
    })}</View>;
  }

  function openLink(url) {
    Linking.openURL(url).catch(() => Alert.alert('Linkul nu s-a putut deschide.'));
  }

  function chip(label, checked, onPress, key = label) {
    return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: checked }} onPress={onPress}
      style={[styles.chip, checked && styles.checked]}>
      <Text style={checked ? styles.checkedText : null}>{label}</Text>
    </Pressable>;
  }

  return (
    <SafeAreaView style={styles.screen}>
      <FlatList data={view === 'Calendar' ? dayEvents : filtered} keyExtractor={event => String(event.id)}
        refreshing={refreshing} onRefresh={refresh} keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListHeaderComponent={<>
      <LinearGradient colors={['#007d88', '#00a9b5', '#f28a00', '#ef304b']}
        locations={[0, 0.23, 0.52, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.35 }}
        style={styles.brandHeader}>
        <View style={styles.brandPanel}>
          <View style={styles.brandTitle}>
            <Image source={require('./assets/header-mark.png')} style={styles.brandMark} />
            <Text accessibilityRole="header" style={styles.heading}>
              <Text style={styles.paths}>3</Text><Text style={styles.peaks}>PEAKS</Text> Calendar
            </Text>
          </View>
          <Text style={styles.tagline}>
            2027 · <Text style={styles.paths}>3 PATHS.</Text>{' '}
            <Text style={styles.one}>ONE</Text>{' '}<Text style={styles.passion}>PASSION.</Text>
          </Text>
        </View>
      </LinearGradient>
      <View style={styles.header}>
        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>{next ? 'Urmatoarea cursa selectata' : 'Calendar competitii'}</Text>
          <Text style={styles.summaryText} numberOfLines={2}>{next ? next.start_date + ' · ' + next.title : events.length + ' competitii'}</Text>
          {member && <Text style={styles.onDark}>{planned.length} curse selectate</Text>}
        </View>
        <View style={styles.controls}>
        <Pressable onPress={authenticate} disabled={signingIn || saving} accessibilityRole="button">
          <Text style={styles.link}>{signingIn ? 'Se conecteaza…' : session ? 'Deconectare' : 'Conectare cu Google'}</Text>
        </Pressable>
        {member && rosterReady && <Pressable onPress={() => setShowProfile(current => !current)} accessibilityRole="button">
          <Text style={styles.link}>Profil</Text>
        </Pressable>}
        </View>
        {session && !member && !refreshing && !error && <Text style={styles.onDark}>Calendar public</Text>}
        {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
        {member && rosterReady && showProfile && <View style={styles.nameRow}>
          <TextInput value={nameDraft} onChangeText={setNameDraft} maxLength={32}
            placeholder={names[member.member_id] ?? 'Nume afisat'} placeholderTextColor="#49636b"
            accessibilityLabel="Nume afisat" style={[styles.search, styles.nameField]} />
          <Pressable onPress={rename} disabled={!nameDraft.trim() || saving || refreshing}
            accessibilityRole="button" style={styles.nameButton}>
            <Text style={styles.nameButtonText}>Salveaza numele</Text>
          </Pressable>
        </View>}
        <TextInput value={query} onChangeText={setQuery} placeholder="Cauta o cursa, disciplina sau locatie"
          accessibilityLabel="Cauta in calendar" style={styles.search} />
        <View style={styles.controls}>
          {member?.role === 'admin' && !saving && !refreshing && chip('Actualizare calendar FRC', false, () => setShowFrc(true))}
          {member?.role === 'admin' && !saving && !refreshing && chip('+ Adauga competitie', true, () => setEditor({}))}
          {['Lista', 'Detalii', 'Calendar'].map(mode => chip(mode, view === mode, () => { setShowFilters(false); setView(mode); }))}
          {view === 'Lista' && chip('Filtre' + (filterCount ? ' (' + filterCount + ')' : ''), showFilters, () => {
            setDraftFilters(filters);
            setShowFilters(current => !current);
          })}
        </View>
        {view === 'Lista' && showFilters && <>
          {filterFields.filter(([key]) => key !== 'member' || member).map(([key, title]) => {
            const values = key === 'member' ? Object.keys(names) : key === 'reply' ? Object.keys(statusOptions)
              : [...new Set(events.map(event => event[key]).filter(Boolean))].sort();
            return <View key={key}>
              <Text style={styles.onDark}>{title}</Text>
              <View style={styles.controls}>{[null, ...values].map(value =>
                chip(value === null ? 'Toate' : key === 'member' ? names[value] : key === 'reply' ? statusOptions[value] : value,
                  (draftFilters[key] ?? null) === value, () => setDraftFilters(current => ({ ...current, [key]: value })), value ?? 'all'))}</View>
            </View>;
          })}
          <View style={styles.controls}>
            {chip('Aplica filtre', true, () => { setFilters(draftFilters); setShowFilters(false); })}
            {chip('Reseteaza filtre', false, () => { setFilters({}); setDraftFilters({}); setShowFilters(false); })}
          </View>
        </>}
      </View>
      {view === 'Calendar' && <>
        <View style={styles.controls}>
          {chip('‹', false, () => { setMonth(current => shiftMonth(current, -months)); setDay(null); })}
          {[1, 2, 3].map(count => chip(count === 1 ? '1 luna' : count + ' luni', months === count, () => setMonths(count)))}
          {chip('›', false, () => { setMonth(current => shiftMonth(current, months)); setDay(null); })}
        </View>
        {member && <View style={styles.controls}>
          {chip('Suprapuneri', showOverlaps, () => setShowOverlaps(current => !current))}
          {showOverlaps && (overlapDays.length
            ? overlapDays.map(date => chip(date.slice(8) + '.' + date.slice(5, 7), visibleDay === date, () => setDay(date), date))
            : <Text style={styles.dayLabel}>Nicio suprapunere in interval.</Text>)}
        </View>}
        <CalendarOverview month={month} count={months} day={visibleDay} events={filtered} participants={participants} names={names} onDay={setDay} />
        {visibleDay && <Text style={styles.dayLabel}>{visibleDay}{dayOverlap ? ' · Curse selectate in aceeasi zi' : ''}</Text>}
      </>}
      </>}
        ListEmptyComponent={refreshing ? null : <Text style={styles.dayLabel}>{view === 'Calendar' && !visibleDay ? 'Alege o zi pentru a vedea cursele.' : 'Nicio competitie gasita.'}</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.date}>{item.start_date}{item.end_date && item.end_date !== item.start_date ? ' – ' + item.end_date : ''}</Text>
            <Pressable onPress={() => setDetail(item)} accessibilityRole="button" accessibilityLabel={'Detalii ' + item.title}>
              <Text style={styles.title}>{item.title}</Text>
            </Pressable>
            <Text>{[item.discipline, item.location].filter(Boolean).join(' · ')}</Text>
            {!isActive(item) && <Text style={styles.error}>{item.status === 'cancelled' ? 'Anulata' : 'Amanata'}</Text>}
            {participation(item, view === 'Lista')}
          </View>
        )} />
      {picker && member && <Modal transparent animationType="fade" onRequestClose={() => !saving && setPicker(null)}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 22, backgroundColor: '#001c24aa' }}>
          <ScrollView style={{ flexGrow: 0, borderRadius: 16, backgroundColor: 'white' }} contentContainerStyle={styles.detail}>
            <Text style={styles.title}>{names[picker.id]} · {picker.item.title}</Text>
            <Text>Participare</Text>
            {Object.entries(answers).map(([intent, label]) => chip(label, picker.reply.intent === intent,
              () => !saving && setPicker({ ...picker, reply: { ...picker.reply, intent } })))}
            <Text>Inscrierea se face la organizator.</Text>
            {chip(picker.reply.registered ? '✓ Inscris' : 'Marcheaza ca inscris', picker.reply.registered,
              () => !saving && setPicker({ ...picker, reply: { ...picker.reply, registered: !picker.reply.registered } }))}
            <View style={styles.people}>
              {chip(saving ? 'Se salveaza…' : 'Salveaza', true, () => saveReply(picker.item, picker.id, picker.reply))}
              {chip('Renunta', false, () => !saving && setPicker(null))}
            </View>
          </ScrollView>
        </View>
      </Modal>}
      {showFrc && member?.role === 'admin' && <FrcReview initialYear={month.getFullYear()}
        close={() => { setShowFrc(false); refresh(); }} />}
      {editor && member?.role === 'admin' && <RaceEditor event={editor} events={events}
        close={() => setEditor(null)} done={message => {
          setEditor(null);
          refresh();
          Alert.alert(message);
        }} />}
      {editorial && member?.role==='admin' && <EditorialForm event={editorial} role={member.role}
        close={()=>setEditorial(null)} done={()=>{
          setEditorial(null);setDetail(null);refresh();Alert.alert('Continut publicat');
        }} />}
      <Modal visible={Boolean(detail) && !picker && !editorial} animationType="slide" onRequestClose={() => setDetail(null)}>
        {detail && <CompetitionDetails key={detail.id} event={detail} close={() => setDetail(null)}
          editContent={member?.role==='admin' && !saving && !refreshing ? ()=>setEditorial(detail) : null}
          family={participation(detail, false)} open={openLink}
          edit={member?.role === 'admin' && detail.source === 'manual' && !saving && !refreshing
            ? () => { setEditor(detail); setDetail(null); } : null} />}
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><Calendar /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f1f5f3' },
  header: { padding: 10, gap: 6, backgroundColor: '#123d42' },
  brandHeader: { padding: 16, borderBottomWidth: 5, borderBottomColor: '#ef304b' },
  brandPanel: { alignSelf: 'flex-start', maxWidth: '100%', padding: 12, borderRadius: 14, backgroundColor: 'rgba(9,30,40,0.30)' },
  brandTitle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandMark: { width: 48, height: 30, resizeMode: 'contain' },
  tagline: { marginTop: 6, color: '#fff', fontSize: 13, fontWeight: '700' },
  paths: { color: '#43e4ef' },
  peaks: { color: '#ff5158' },
  one: { color: '#ffba45' },
  passion: { color: '#ff6577' },
  onDark: { color: '#fff' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nameField: { flex: 1 },
  nameButton: { backgroundColor: '#ffb338', borderRadius: 8, padding: 10 },
  nameButtonText: { color: '#123d42', fontWeight: '700' },
  heading: { flexShrink: 1, fontSize: 23, fontWeight: '800', color: '#fff' },
  link: { color: '#56e4eb', fontWeight: '600', minHeight: 40, textAlignVertical: 'center' },
  search: { backgroundColor: '#eef3f1', borderRadius: 8, padding: 12, color: '#19343b' },
  list: { padding: 8, gap: 5 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5, paddingVertical: 3 },
  summary: { paddingVertical: 3 },
  summaryTitle: { color: '#a1eff2', fontSize: 12, fontWeight: '700' },
  summaryText: { color: '#fff', fontWeight: '700' },
  participant: { color: '#fff', fontSize: 12, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  dayLabel: { color: '#123d42', padding: 6, fontWeight: '600' },
  detail: { padding: 16, gap: 12 },
  card: { backgroundColor: '#fff', padding: 8, borderRadius: 8, gap: 3 },
  date: { color: '#176b65', fontWeight: '600' },
  title: { fontSize: 15, fontWeight: '700', color: '#19343b' },
  error: { color: '#a32b18', backgroundColor: '#fff0ed', borderRadius: 6, padding: 5 },
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 2 },
  chip: { paddingHorizontal: 10, paddingVertical: 10, borderRadius: 8, backgroundColor: '#eef3f1' },
  checked: { backgroundColor: '#007783' },
  checkedText: { color: '#fff' },
  disabled: { opacity: 0.62 },
});

