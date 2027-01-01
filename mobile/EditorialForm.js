import {useRef,useState} from 'react';
import {Alert,Modal,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {supabase} from './supabase';
const editor=require('./editorial');
const describe=require('./competitionInfo');

export default function EditorialForm({event,role,close,done}) {
  const [draft,setDraft]=useState(()=>editor.read(event));
  const [preview,setPreview]=useState(null);
  const [saving,setSaving]=useState(false);
  const lock=useRef(false);
  const scroll=useRef(null);
  function stage(value){setPreview(value);scroll.current?.scrollTo({y:0,animated:false});}
  function leave(){
    if(lock.current)return;
    if(preview)return stage(null);
    if(JSON.stringify(draft)===JSON.stringify(editor.read(event)))return close();
    Alert.alert('Abandonezi modificarile?', 'Modificarile nesalvate se pierd.',[
      {text:'Continua editarea',style:'cancel'},{text:'Abandoneaza',onPress:close,style:'destructive'}]);
  }
  function action(label,fn,primary=false){
    return <Pressable accessibilityRole="button" disabled={saving} onPress={fn} style={[s.action,primary&&s.primary]}>
      <Text style={{fontWeight:'700',color:primary?'white':'#134439'}}>{label}</Text></Pressable>;
  }
  function field(label,value,onChangeText,placeholder,multiline=false){
    return <View style={s.group}><Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} editable={!saving} value={value} onChangeText={onChangeText}
        autoCapitalize="none" autoCorrect={false} multiline={multiline} placeholder={placeholder}
        placeholderTextColor="#687675" style={[s.input,multiline&&{minHeight:90}]} /></View>;
  }
  function review(){
    try {stage(describe({...event,description:editor.encode(event,draft)}));}
    catch(e){Alert.alert('Verifica formularul',e.message);}
  }
  async function publish(){
    if(lock.current||!preview)return;
    lock.current=true;setSaving(true);
    try {await editor.publish(supabase,role,event,draft);done();}
    catch(e){Alert.alert('Publicarea nu a fost confirmata',e.message);}
    finally{lock.current=false;setSaving(false);}
  }
  if(role!=='admin')return null;
  return <Modal visible animationType="slide" onRequestClose={leave}>
    <SafeAreaView style={{flex:1,backgroundColor:'#f2f6f4'}}>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}>
        <Text style={s.title}>{preview?'Previzualizare':'Editeaza continutul'}</Text>
        <Text style={s.label}>{event.title} · {describe(event).interval}</Text>
        <Text>Informatii vizibile in calendar. Nu include date private.</Text>
        {preview ? <>
          <View style={s.box}>
            <Text style={s.title}>Program</Text>
            <Text>{preview.notes||'Fara anunturi'}</Text>
            {!preview.starts.length && <Text>Program pe categorii nepublicat</Text>}
            {preview.starts.map((r,i)=><Text key={i}>{[r.time,r.category,r.place].filter(Boolean).join(' · ')}</Text>)}
            {editor.fields.map(([k,label])=>draft.links[k].trim()?<Text key={k} selectable>{label+' · '+draft.links[k]}</Text>:null)}
          </View>
          {action(saving?'Se publica…':'Publica in calendar',publish,true)}
        </> : <>
          {field('Anunturi si observatii',draft.notes,notes=>setDraft({...draft,notes}),'Informatii de la organizator',true)}
          <Text style={s.title}>Starturi pe categorii</Text>
          {draft.starts.map((row,i)=>{
            const change=k=>v=>setDraft({...draft,starts:draft.starts.map((r,j)=>i===j?{...r,[k]:v}:r)});
            return <View style={s.box} key={i}>
              {field('Categorie',row.category,change('category'),'U17')}
              {(editor.days(event)>1||row.day!=='1')&&field('Ziua competitiei',row.day,change('day'),'1')}
              {field('Ora locala',row.time,change('time'),'10:00')}
              {field('Punct de start',row.place,change('place'),'Locul exact')}
              {action('Elimina startul',()=>setDraft({...draft,starts:draft.starts.filter((_,j)=>i!==j)}))}
            </View>;
          })}
          {action('+ Adauga start',()=>setDraft({...draft,starts:[...draft.starts,editor.blank()]}))}
          <Text style={s.title}>Linkuri oficiale</Text>
          {editor.fields.map(([k,label])=><View key={k}>{field(label,draft.links[k],v=>setDraft({...draft,links:{...draft.links,[k]:v}}),'https://')}</View>)}
          {action('Previzualizeaza',review,true)}
        </>}
        {action(preview?'Inapoi la editare':'Renunta',leave)}
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}
const s=StyleSheet.create({
 body:{padding:18,gap:15},title:{fontSize:21,fontWeight:'800',color:'#123d42'},
 label:{color:'#19433f',fontWeight:'700'},group:{gap:6},
 input:{backgroundColor:'white',borderRadius:9,padding:12,borderWidth:1,borderColor:'#9db6ac',color:'#123d42'},
 box:{backgroundColor:'white',padding:14,borderRadius:14,gap:12},
 action:{minHeight:46,justifyContent:'center',alignItems:'center',backgroundColor:'#deebe6',borderRadius:10},
 primary:{backgroundColor:'#006b62'}
});
