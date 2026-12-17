import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, FlatList, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import CalendarOverview, { dateKey, memberColor, shiftMonth } from './CalendarOverview';
import { signIn, supabase } from './supabase';

const defaultNames = { vic: 'Vic', cata: 'Cata', mihai: 'Mihai', ana: 'Ana' };
const selectionKey = (competitionId, member) => competitionId + '|' + member;
const isActive = event => !['cancelled', 'postponed'].includes(event.status);

function Calendar() {
  const [session, setSession] = useState(null);
  const [member, setMember] = useState(null);
  const [names, setNames] = useState(defaultNames);
  const [rosterReady, setRosterReady] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [events, setEvents] = useState([]);
  const [selections, setSelections] = useState({});
  const [query, setQuery] = useState('');
  const [view, setView] = useState('Lista');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({});
  const [showProfile, setShowProfile] = useState(false);
  const [months, setMonths] = useState(1);
  const [month, setMonth] = useState(() => new Date(Math.max(2027, new Date().getFullYear()), new Date().getFullYear() < 2027 ? 0 : new Date().getMonth(), 1));
  const [day, setDay] = useState(null);
  const [detail, setDetail] = useState(null);
  const [showOverlaps, setShowOverlaps] = useState(false);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const request = useRef(0);
  const userId = session?.user.id;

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
      if (!userId) return;
      const profile = await supabase.from('family_users').select('member_id,role').eq('user_id', userId).maybeSingle();
      if (profile.error) throw profile.error;
      if (current !== request.current) return;
      setMember(profile.data);
      if (!profile.data) return;
      const roster = await supabase.rpc('calendar_family_members');
      if (current !== request.current) return;
      if (!roster.error) {
        setRosterReady(true);
        setNames({ ...defaultNames, ...Object.fromEntries(roster.data.map(row => [row.member_id, row.display_name])) });
      } else if (roster.error.code !== 'PGRST202') {
        throw roster.error;
      }
      const choices = await supabase.from('race_selections').select('race_id,competition_id,member_id,selected');
      if (choices.error) throw choices.error;
      if (current !== request.current) return;
      const legacyIds = new Map(calendar.data.filter(event => event.legacy_key).map(event => [event.legacy_key, event.id]));
      setSelections(Object.fromEntries(choices.data.map(row => [
        selectionKey(row.competition_id ?? legacyIds.get(row.race_id) ?? row.race_id, row.member_id), row.selected,
      ])));
    } catch (problem) {
      if (current === request.current) setError(problem.message);
    } finally {
      if (current === request.current) setRefreshing(false);
    }
  }, [userId]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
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
  }, []);

  useEffect(() => {
    setMember(null);
    setNames(defaultNames);
    setRosterReady(false);
    setNameDraft('');
    setSelections({});
    refresh();
    return () => { request.current++; };
  }, [refresh]);

  async function toggle(event, memberId) {
    if (savingRef.current || refreshing || !isActive(event) ||
        !member || (member.role !== 'admin' && member.member_id !== memberId)) return;
    savingRef.current = true;
    setSaving(true);
    setError('');
    const key = selectionKey(event.id, memberId);
    const selected = !selections[key];
    try {
      const { error: saveError } = await supabase.from('race_selections').upsert({
        race_id: event.legacy_key || event.id,
        competition_id: event.id,
        member_id: memberId,
        selected,
      });
      if (saveError) throw saveError;
      setSelections(previous => ({ ...previous, [key]: selected }));
    } catch (problem) {
      setError(problem.message);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function rename() {
    const name = nameDraft.trim();
    if (!member || !name || savingRef.current || refreshing) return;
    savingRef.current = true;
    setSaving(true);
    setError('');
    try {
      const { error: renameError } = await supabase.rpc('calendar_set_display_name', { new_name: name });
      if (renameError) throw renameError;
      setNames(previous => ({ ...previous, [member.member_id]: name }));
      setNameDraft('');
    } catch (problem) {
      setError(problem.message);
    } finally {
      savingRef.current = false;
      setSaving(false);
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

  const participants = event => Object.keys(names).filter(id => selections[selectionKey(event.id, id)]);
  const filterFields = [['competition_type', 'Tip'], ['discipline', 'Disciplina'], ['member', 'Sportiv']];
  const search = query.trim().toLowerCase();
  const filtered = events.filter(event =>
    (!search || [event.title, event.discipline, event.location].some(value => value?.toLowerCase().includes(search))) &&
    filterFields.every(([key]) => !filters[key] || (key === 'member' ? participants(event).includes(filters[key]) : event[key] === filters[key])));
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
  const destination = detail?.latitude != null && detail?.longitude != null &&
    Math.abs(Number(detail.latitude)) <= 90 && Math.abs(Number(detail.longitude)) <= 180
    ? encodeURIComponent(detail.latitude + ',' + detail.longitude) : null;

  function openLink(url) {
    Linking.openURL(url).catch(() => setError('Linkul nu s-a putut deschide.'));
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
        {session && !member && !refreshing && !error && <Text style={styles.onDark}>Contul asteapta activarea profilului.</Text>}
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
          {['Lista', 'Detalii', 'Calendar'].map(mode => chip(mode, view === mode, () => setView(mode)))}
          {chip('Filtre' + (filterCount ? ' · ' + filterCount : ''), showFilters, () => setShowFilters(current => !current))}
        </View>
        {filterCount > 0 && <View style={styles.controls}>
          {filterFields.filter(([key]) => filters[key]).map(([key]) =>
            chip((key === 'member' ? names[filters[key]] : filters[key]) + ' ×', true,
              () => setFilters(current => ({ ...current, [key]: null })), key))}
        </View>}
        {showFilters && filterFields.filter(([key]) => key !== 'member' || member).map(([key, title]) => {
          const values = key === 'member' ? Object.keys(names) : [...new Set(events.map(event => event[key]).filter(Boolean))].sort();
          return <View key={key}>
            <Text style={styles.onDark}>{title}</Text>
            <View style={styles.controls}>{[null, ...values].map(value =>
              chip(value === null ? 'Toate' : key === 'member' ? names[value] : value,
                (filters[key] ?? null) === value, () => setFilters(current => ({ ...current, [key]: value })), value ?? 'all'))}</View>
          </View>;
        })}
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
            {member && view === 'Lista' && participants(item).length > 0 && <View style={styles.people}>
              {participants(item).map(id => <Text key={id} style={[styles.participant, { backgroundColor: memberColor(id, names) }]}>{names[id]}</Text>)}
            </View>}
            {member && view !== 'Lista' && <View style={styles.people}>{Object.entries(names).map(([id, person]) => {
              const checked = Boolean(selections[selectionKey(item.id, id)]);
              const disabled = refreshing || saving || !isActive(item) || (member.role !== 'admin' && member.member_id !== id);
              return <Pressable key={id} accessibilityRole="checkbox" accessibilityLabel={person + ', ' + item.title}
                accessibilityState={{ checked, disabled }} disabled={disabled} onPress={() => toggle(item, id)}
                style={[styles.chip, checked && { backgroundColor: memberColor(id, names) }, disabled && styles.disabled]}>
                <Text style={checked ? styles.checkedText : null}>{person}</Text>
              </Pressable>;
            })}</View>}
          </View>
        )} />
      <Modal visible={Boolean(detail)} animationType="slide" onRequestClose={() => setDetail(null)}>
        {detail && <SafeAreaView style={styles.screen}>
          <ScrollView contentContainerStyle={styles.detail}>
            <Text style={styles.title}>{detail.title}</Text>
            <Text>{[detail.start_date, detail.end_date !== detail.start_date && detail.end_date].filter(Boolean).join(' – ')}</Text>
            <Text>{[detail.discipline, detail.competition_type, detail.location].filter(Boolean).join(' · ')}</Text>
            <Text>{detail.description?.replace(/<[^>]*>/g, ' ').trim() || 'Program nepublicat'}</Text>
            {destination && <View style={styles.controls}>
              {chip('Google Maps', false, () => openLink('https://www.google.com/maps/dir/?api=1&destination=' + destination))}
              {chip('Waze', false, () => openLink('https://waze.com/ul?ll=' + destination + '&navigate=yes'))}
            </View>}
            {/^https?:\/\//i.test(detail.source_url ?? '') && chip('Sursa oficiala', false, () =>
              openLink(detail.source_url))}
            {chip('Inchide', false, () => setDetail(null))}
          </ScrollView>
        </SafeAreaView>}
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
