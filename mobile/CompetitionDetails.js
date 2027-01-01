import { useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
const describe = require('./competitionInfo');

function Button({label, action, selected=false}) {
  return <Pressable onPress={action} accessibilityRole="button" accessibilityState={{ selected }}
    style={[s.button, selected && s.selected]}><Text style={selected ? s.white : s.ink}>{label}</Text></Pressable>;
}

export default function CompetitionDetails({event, close, open, family, edit, editContent}) {
  const [tab, change] = useState(0);
  const [category, choose] = useState(null);
  const info = describe(event);
  const starts = info.starts.filter(row => !category || row.category === category);
  const calendar = info.calendar();
  const link = (label,url) => url ? <Button key={label} label={label} action={() => open(url)} /> : null;
  return <SafeAreaView style={s.screen}>
    <View style={s.bar}>
      <Text style={s.brand}>3PEAKS</Text>
      <Button label="Inchide" action={close} />
    </View>
    <ScrollView contentContainerStyle={s.body}>
      <View style={s.hero}>
        <Text style={s.accent}>{[event.discipline,event.competition_type,info.state].filter(Boolean).join(' · ')}</Text>
        <Text accessibilityRole="header" style={s.title}>{event.title}</Text>
        <Text style={s.white}>{info.interval}</Text>
        <Text style={s.white}>{event.location || 'Locatie neconfirmata'}</Text>
      </View>
      <View style={s.row}>
        {info.sections.map(({label},i)=><Button key={label} label={label} selected={i===tab} action={()=>change(i)} />)}
      </View>
      <View style={s.box}>
        {tab===0 && <>
          {!!event.organizer && <Text>Organizator · {event.organizer}</Text>}
          {!!info.categories.length && <View style={s.row}>{info.categories.map(c=>
            <Button key={c} label={c} selected={c===category} action={()=>choose(category===c?null:c)} />)}</View>}
          {starts.map((r,i)=><Text key={i} style={s.ink}>{[r.time,r.category,r.place].filter(Boolean).join(' · ')}</Text>)}
          {!starts.length && <Text>{category ? 'Ora neconfirmata pentru '+category : 'Program pe categorii nepublicat'}</Text>}
          {!!info.notes && <Text selectable>{info.notes}</Text>}
        </>}
        {tab===1 && <Text>{event.location || 'Locatie neconfirmata'}</Text>}
        {tab===1 && !info.sections[1].items.some(([k])=>k==='Traseu GPX') && <Text>Traseu GPX nepublicat</Text>}
        {tab===2 && !info.sections[2].items.length && <Text>Rezultatele si cronometrarea nu sunt publicate.</Text>}
        {info.sections[tab].items.map(([label,url])=>link(label,url))}
        {link('Sursa oficiala',info.source)}
      </View>
      {family && <View style={s.box}><Text style={s.heading}>Participare in familie</Text>{family}</View>}
      <View style={s.row}>
        <Button label="Distribuie cursa" action={()=>Share.share({ message: info.share }).catch(()=>Alert.alert('Distribuire indisponibila'))} />
        {link('Google Calendar',calendar)}
      </View>
      {editContent && <Button label="Editeaza continutul" action={editContent} selected />}
      {edit && <Button label="Editeaza competitia" action={edit} />}
    </ScrollView>
  </SafeAreaView>;
}

const s=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#f1f5f3'},
  bar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:12,backgroundColor:'white'},
  brand:{fontWeight:'900',fontStyle:'italic',fontSize:21,color:'#123d42'},
  body:{gap:14,padding:14,paddingBottom:32},
  hero:{backgroundColor:'#123d42',borderRadius:18,padding:20,gap:8},
  accent:{color:'#ffb079',fontWeight:'700'},title:{fontSize:25,fontWeight:'800',color:'white'},
  row:{flexDirection:'row',flexWrap:'wrap',gap:6},
  button:{paddingHorizontal:11,minHeight:44,borderRadius:10,justifyContent:'center',backgroundColor:'#e0ebe6'},
  selected:{backgroundColor:'#006b62'},white:{color:'white',fontSize:15,fontWeight:'600'},
  ink:{color:'#103c39',fontWeight:'700',fontSize:15},heading:{fontWeight:'700',fontSize:18,color:'#123d42'},
  box:{backgroundColor:'white',padding:15,gap:10,borderRadius:14}
});
