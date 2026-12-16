import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { signIn, supabase } from './supabase';

const people = ['Vic', 'Cata', 'Mihai', 'Ana'];
const selectionKey = (competitionId, member) => competitionId + '|' + member;
const isActive = event => !['cancelled', 'postponed'].includes(event.status);

function Calendar() {
  const [session, setSession] = useState(null);
  const [member, setMember] = useState(null);
  const [events, setEvents] = useState([]);
  const [selections, setSelections] = useState({});
  const [query, setQuery] = useState('');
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
    setSelections({});
    refresh();
    return () => { request.current++; };
  }, [refresh]);

  async function toggle(event, person) {
    const memberId = person.toLowerCase();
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
  const filtered = events.filter(event =>
    [event.title, event.discipline, event.location].some(value => value?.toLowerCase().includes(search)) || !search);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.heading}>3PEAKS Calendar</Text>
        <Pressable onPress={authenticate} disabled={signingIn || saving} accessibilityRole="button">
          <Text style={styles.link}>{signingIn ? 'Se conecteaza…' : session ? 'Deconectare' : 'Conectare cu Google'}</Text>
        </Pressable>
        {session && !member && !refreshing && !error && <Text>Contul asteapta activarea profilului.</Text>}
        {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
        <TextInput value={query} onChangeText={setQuery} placeholder="Cauta o cursa, disciplina sau locatie"
          accessibilityLabel="Cauta in calendar" style={styles.search} />
      </View>
      <FlatList data={filtered} keyExtractor={event => event.id} refreshing={refreshing} onRefresh={refresh}
        contentContainerStyle={styles.list}
        ListEmptyComponent={refreshing ? null : <Text>Nicio competitie gasita.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.date}>{item.start_date}{item.end_date && item.end_date !== item.start_date ? ' – ' + item.end_date : ''}</Text>
            <Text style={styles.title}>{item.title}</Text>
            <Text>{[item.discipline, item.location].filter(Boolean).join(' · ')}</Text>
            {!isActive(item) && <Text style={styles.error}>{item.status === 'cancelled' ? 'Anulata' : 'Amanata'}</Text>}
            {member && <View style={styles.people}>{people.map(person => {
              const id = person.toLowerCase();
              const checked = Boolean(selections[selectionKey(item.id, id)]);
              const disabled = refreshing || saving || !isActive(item) || (member.role !== 'admin' && member.member_id !== id);
              return <Pressable key={person} accessibilityRole="checkbox" accessibilityLabel={person + ', ' + item.title}
                accessibilityState={{ checked, disabled }} disabled={disabled} onPress={() => toggle(item, person)}
                style={[styles.chip, checked && styles.checked, disabled && styles.disabled]}>
                <Text style={checked ? styles.checkedText : null}>{person}</Text>
              </Pressable>;
            })}</View>}
          </View>
        )} />
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><Calendar /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f1f5f3' },
  header: { padding: 18, gap: 12, backgroundColor: '#fff' },
  heading: { fontSize: 26, fontWeight: '700', color: '#123d42' },
  link: { color: '#176b65', fontWeight: '600', minHeight: 40, textAlignVertical: 'center' },
  search: { backgroundColor: '#eef3f1', borderRadius: 8, padding: 12, color: '#19343b' },
  list: { padding: 14, gap: 10 },
  card: { backgroundColor: '#fff', padding: 14, borderRadius: 12, gap: 6 },
  date: { color: '#176b65', fontWeight: '600' },
  title: { fontSize: 17, fontWeight: '600', color: '#19343b' },
  error: { color: '#a32b18' },
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 10, borderRadius: 8, backgroundColor: '#eef3f1' },
  checked: { backgroundColor: '#176b65' },
  checkedText: { color: '#fff' },
  disabled: { opacity: 0.62 },
});
