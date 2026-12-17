import { Pressable, StyleSheet, Text, View } from 'react-native';

const weekdayLabels = ['Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sa', 'Du'];
const monthLabel = new Intl.DateTimeFormat('ro-RO', { month: 'long', year: 'numeric' });
const palette = ['#007783', '#a94600', '#3756a2', '#a42560', '#42732d', '#684692'];

export function memberColor(id, names) {
  return palette[Object.keys(names).indexOf(id) % palette.length] ?? palette[0];
}

export function dateKey(date) {
  const pad = number => String(number).padStart(2, '0');
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}

export function shiftMonth(date, offset) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1);
}

export default function CalendarOverview({ month, count, day, events, participants, names, onDay }) {
  return Array.from({ length: count }, (_, offset) => {
    const current = shiftMonth(month, offset);
    const blanks = (current.getDay() + 6) % 7;
    const days = new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate();
    const cells = Math.ceil((blanks + days) / 7) * 7;
    return (
      <View key={dateKey(current)} style={styles.month}>
        <Text style={styles.heading}>{monthLabel.format(current)}</Text>
        <View style={styles.grid}>
          {weekdayLabels.map(label => <Text key={label} style={styles.weekday}>{label}</Text>)}
          {Array.from({ length: cells }, (_, index) => {
            const number = index - blanks + 1;
            if (number < 1 || number > days) return <View key={index} style={styles.cell} />;
            const key = dateKey(new Date(current.getFullYear(), current.getMonth(), number));
            const races = events.filter(event => event.start_date <= key && key <= (event.end_date || event.start_date));
            const planned = races.filter(event => !['cancelled', 'postponed'].includes(event.status) && participants(event).length);
            const ids = [...new Set(planned.flatMap(participants))];
            const overlap = planned.length > 1;
            return (
              <Pressable key={index} style={[styles.cell, day === key && styles.selected]}
                accessibilityRole="button" accessibilityState={{ selected: day === key }}
                accessibilityLabel={key + ', ' + races.length + ' competitii' + (overlap ? ', suprapunere' : '')}
                onPress={() => onDay(key)}>
                <Text style={overlap ? styles.overlap : styles.number}>{number}{overlap ? '!' : ''}</Text>
                <View style={styles.dots}>
                  {ids.length ? ids.slice(0, 4).map(id => (
                    <View key={id} style={[styles.dot, { backgroundColor: memberColor(id, names) }]} />
                  )) : races.length > 0 && <View style={[styles.dot, styles.neutral]} />}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  });
}

const styles = StyleSheet.create({
  month: { backgroundColor: '#fff', borderRadius: 10, padding: 8, marginBottom: 8 },
  heading: { color: '#123d42', fontWeight: '700', marginBottom: 4, paddingLeft: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: '14.28%', textAlign: 'center', color: '#49636b', fontSize: 12, paddingVertical: 4 },
  cell: { width: '14.28%', minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 5 },
  selected: { backgroundColor: '#d8f4f4' },
  number: { color: '#19343b' },
  overlap: { color: '#a32b18', fontWeight: '700' },
  dots: { flexDirection: 'row', gap: 2, minHeight: 5, marginTop: 2 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  neutral: { backgroundColor: '#869699' },
});
