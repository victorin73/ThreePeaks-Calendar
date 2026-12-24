import { useEffect, useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { applyDates, fetchSeason, reviewDates } from './frcDates';
import { supabase } from './supabase';

const date = value => value.split('-').reverse().join('.');
const interval = row => date(row.start_date) + (row.end_date && row.end_date !== row.start_date ? ' – ' + date(row.end_date) : '');

function Action({ label, press, disabled }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={press}
    style={[styles.button, disabled && { opacity: 0.5 }]}><Text style={styles.white}>{label}</Text></Pressable>;
}

export default function FrcReview({ initialYear, close }) {
  const [year, setYear] = useState(initialYear);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const request = useRef(null);
  const lock = useRef(false);

  function cancel() {
    request.current?.abort();
    request.current = null;
  }

  async function check(season) {
    if (lock.current) return;
    cancel();
    const controller = new AbortController();
    request.current = controller;
    const timer = setTimeout(() => controller.abort(), 60000);
    setBusy('Se verifica FRC…');
    setReport(null);
    setError('');
    try {
      const incoming = await fetchSeason(season, controller.signal);
      const result = await supabase.from('competitions')
        .select('id,title,source,source_id,start_date,end_date', { count: 'exact' })
        .eq('source', 'frc').abortSignal(controller.signal);
      if (result.error) throw result.error;
      if (result.count !== result.data.length) throw Error('Lista locala este incompleta.');
      if (request.current === controller) setReport(reviewDates(incoming, result.data, season));
    } catch (problem) {
      if (request.current === controller) setError(controller.signal.aborted ? 'Verificarea a expirat.' : problem.message);
    } finally {
      clearTimeout(timer);
      if (request.current === controller) setBusy('');
    }
  }

  useEffect(() => { check(year); return cancel; }, [year]);

  async function save(change) {
    if (lock.current) return;
    lock.current = true;
    setBusy('Se salveaza…');
    setError('');
    try {
      await applyDates(supabase, change);
      setReport(previous => ({ ...previous, same: previous.same + 1,
        changes: previous.changes.filter(item => item !== change) }));
      Alert.alert('Data actualizata', change.current.title + '\n' + interval(change.next));
    } catch (problem) {
      Alert.alert('Actualizarea nu a fost confirmata', problem.message);
    } finally {
      lock.current = false;
      setBusy('');
    }
  }

  function dismiss() {
    if (!lock.current) { cancel(); close(); }
  }

  return <Modal visible animationType="slide" onRequestClose={dismiss}>
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f1f5f3' }}>
      <View style={styles.bar}>
        <Text style={styles.title}>Calendar FRC</Text>
        <Action label="Inchide" press={dismiss} disabled={lock.current} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <View style={styles.bar}>
          <Action label="An anterior" disabled={!!busy || year <= 2000} press={() => setYear(year - 1)} />
          <Text style={styles.title}>{year}</Text>
          <Action label="An urmator" disabled={!!busy || year >= 2100} press={() => setYear(year + 1)} />
        </View>
        <Text>Se compara doar datele. Alegi ce modificari salvezi pentru familie.</Text>
        <Action label={busy || 'Verifica din nou'} press={() => check(year)} disabled={!!busy} />
        {!!error && <Text style={{ color: '#992b19' }}>{error}</Text>}
        {report && <>
          <Text style={styles.title}>Date diferite ({report.changes.length})</Text>
          <Text>{report.same} cu aceleasi date · {report.unmatched.length} fara asociere · {report.missing.length} absente din FRC</Text>
          {report.changes.map(change => {
            const { current, next } = change;
            return <View style={styles.card} key={next.id}>
              <Text style={styles.title}>{current.title}</Text>
              <Text>FRC #{next.id} · {next.title}</Text>
              <Text>In aplicatie · {interval(current)}</Text>
              <Text style={{ fontWeight: '700', color: '#00696b' }}>FRC · {interval(next)}</Text>
              <Action label="Aplica data FRC" disabled={!!busy} press={() =>
                Alert.alert('Schimbi data pentru toata familia?', current.title + '\n' + interval(current) + ' → ' + interval(next) +
                  '\nAceasta actiune inlocuieste inclusiv o data editata manual.', [
                  { text: 'Renunta', style: 'cancel' }, { text: 'Actualizeaza', onPress: () => save(change) },
                ])} />
            </View>;
          })}
          {!!report.unmatched.length && <Text style={styles.title}>Fara asociere · nu se adauga automat</Text>}
          {report.unmatched.map(row => <Text key={'new' + row.id}>#{row.id} · {row.title} · {interval(row)}</Text>)}
          {!!report.missing.length && <Text style={styles.title}>Absente din FRC · se pastreaza</Text>}
          {report.missing.map(row => <Text key={'old' + row.id}>#{row.source_id} · {row.title} · {interval(row)}</Text>)}
        </>}
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  title: { color: '#123d42', fontSize: 18, fontWeight: '700' },
  white: { color: 'white', fontWeight: '600', textAlign: 'center' },
  button: { backgroundColor: '#007783', borderRadius: 10, padding: 12 },
  bar: { flexDirection: 'row', flexWrap: 'wrap', padding: 8, gap: 8, justifyContent: 'space-between', alignItems: 'center' },
  card: { backgroundColor: 'white', padding: 14, gap: 8, borderRadius: 14 },
});
