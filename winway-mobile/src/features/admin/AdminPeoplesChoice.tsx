import React, { useState } from 'react';
import { View, StyleSheet, Alert, Modal } from 'react-native';
import { Text } from '@components/Text';
import { Button } from '@components/Button';
import { AdminLayout } from './components/AdminLayout';
import { io } from 'socket.io-client';
import { SERVER_URL } from '../../config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getChallenges, getChallenge } from '@services/local/admin/peoplesChoice';
import * as Linking from 'expo-linking';
import {Picker} from '@react-native-picker/picker';

export function AdminPeoplesChoice() {
  const [socket, setSocket] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [gameState, setGameState] = useState<any>(null);
  const [liveEnabled, setLiveEnabled] = useState<boolean>(false);
  const [scheduleDate, setScheduleDate] = useState<string>('');
  const [scheduleTime, setScheduleTime] = useState<string>('');
  const [challengeTitle, setChallengeTitle] = useState<string>('People’s Choice');
  const [challenges, setChallenges] = useState<any[]>([]);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>('');
  const [showDateModal, setShowDateModal] = useState(false);
  const now = new Date();
  const [year, setYear] = useState<number>(now.getFullYear());
  const [month, setMonth] = useState<number>(now.getMonth() + 1);
  const [day, setDay] = useState<number>(now.getDate());
  const [hour, setHour] = useState<number>(now.getHours());
  const [minute, setMinute] = useState<number>(0);

  React.useEffect(() => {
    const s = io(`${SERVER_URL}/peoples`);
    s.on('connect', () => setIsConnected(true));
    s.on('disconnect', () => setIsConnected(false));
    s.on('game_state', setGameState);
    s.on('vote_update', (data) => console.log('Votes:', data));
    setSocket(s);
    (async () => {
      const flag = await AsyncStorage.getItem('show_live_event');
      setLiveEnabled(flag === '1');
      const list = await getChallenges();
      setChallenges(list);
      setSelectedChallengeId(list[0]?.id || '');
      setChallengeTitle(list[0]?.title || 'People’s Choice');
    })();
    return () => { s.disconnect(); };
  }, []);

  function openDatePicker() {
    if (scheduleDate && scheduleTime) {
      const partsD = scheduleDate.split('-').map(Number);
      const partsT = scheduleTime.split(':').map(Number);
      if (partsD.length === 3 && partsT.length === 2) {
        setYear(partsD[0]);
        setMonth(partsD[1]);
        setDay(partsD[2]);
        setHour(partsT[0]);
        setMinute(partsT[1]);
      }
    } else {
      const d = new Date();
      setYear(d.getFullYear());
      setMonth(d.getMonth() + 1);
      setDay(d.getDate());
      setHour(d.getHours());
      setMinute(0);
    }
    setShowDateModal(true);
  }

  function daysInMonth(y: number, m: number) {
    return new Date(y, m, 0).getDate();
  }

  function confirmDateTime() {
    const dd = String(day).padStart(2, '0');
    const mm = String(month).padStart(2, '0');
    const HH = String(hour).padStart(2, '0');
    const MM = String(minute).padStart(2, '0');
    setScheduleDate(`${year}-${mm}-${dd}`);
    setScheduleTime(`${HH}:${MM}`);
    setShowDateModal(false);
  }

  async function launchChallenge() {
    await AsyncStorage.setItem('show_live_event', '1');
    await AsyncStorage.setItem('live_event_mode', 'peoples');
    setLiveEnabled(true);
    let firstQ = null as any;
    let questionsPayload: any[] = [];
    if (selectedChallengeId) {
      const ch = await getChallenge(selectedChallengeId);
      if (ch && ch.questions && ch.questions.length > 0) {
        const q = ch.questions[0];
        firstQ = { text: q.text, A: q.A, B: q.B };
        questionsPayload = ch.questions.map((qq: any) => ({ text: qq.text, A: qq.A, B: qq.B }));
      }
    }
    if (!firstQ) {
      Alert.alert('اختر محوراً صالحاً', 'يجب أن يحتوي المحور على سؤال واحد على الأقل');
      return;
    }
    let scheduledAt = 0;
    if (scheduleDate && scheduleTime) {
      const iso = `${scheduleDate}T${scheduleTime}:00`;
      const ts = new Date(iso).getTime();
      if (isNaN(ts)) {
        Alert.alert('تاريخ/وقت غير صالح', 'تحقق من التنسيق (YYYY-MM-DD و HH:mm)');
        return;
      }
      scheduledAt = ts;
    }
    if (scheduledAt && scheduledAt > Date.now() + 5000) {
      socket?.emit('admin_schedule_event', {
        title: challengeTitle,
        mode: 'vote',
        scheduledAt,
        firstQ,
        questions: questionsPayload
      });
      Alert.alert('تمت الجدولة', 'سيبدأ العدّ التنازلي الآن ويظهر للمستخدمين والشاشة الكبيرة');
    } else {
      if (questionsPayload.length > 0) {
        socket?.emit('admin_start_sequence', { questions: questionsPayload });
        Alert.alert('تم البدء', 'انطلقت سلسلة التصويت الآن');
      } else {
        socket?.emit('admin_start_voting', {
          question: firstQ.text,
          optionA: firstQ.A,
          optionB: firstQ.B
        });
        Alert.alert('تم البدء', 'انطلقت جولة التصويت الآن');
      }
    }
  }

  function openBigScreen() {
    Linking.openURL(`${SERVER_URL}/screen.html?mode=peoples`);
  }

  return (
    <AdminLayout activeId="peoples_choice" title="People's Choice (Live)" subtitle="Control the crowd voting game">
      <Text style={styles.sectionTitle}>عرض/إخفاء في التطبيق</Text>
      <View style={styles.card}>
        <Text style={{marginBottom: 10}}>الحالة الحالية: {liveEnabled ? 'معروض' : 'مخفي'}</Text>
        <View style={{flexDirection: 'row', gap: 10}}>
          <Button title="عرض" variant="success" size="small" onPress={async () => {await AsyncStorage.setItem('show_live_event', '1'); setLiveEnabled(true);}} />
          <Button title="إخفاء" variant="danger" size="small" onPress={async () => {await AsyncStorage.setItem('show_live_event', '0'); setLiveEnabled(false);}} />
          <Button title="فتح الشاشة الكبيرة" size="small" variant="secondary" onPress={openBigScreen} />
        </View>
      </View>

      <Text style={styles.sectionTitle}>وحدة الإعداد وإطلاق التحدّي</Text>
      <View style={styles.card}>
        <View style={{flexDirection: 'column', gap: 10}}>
          <View style={{flexDirection: 'row', gap: 10}}>
            <Button title="اختيار الموعد" size="small" onPress={openDatePicker} />
            <Text style={{fontWeight: 'bold'}}>
              {scheduleDate && scheduleTime ? `الموعد: ${scheduleDate} ${scheduleTime}` : 'بدون موعد – يبدأ فوراً'}
            </Text>
          </View>
          <View style={{flexDirection: 'row', gap: 8}}>
            <Button title="الوضع: كيف الناس (تصويت)" size="small" variant="success" onPress={() => {}} />
          </View>
          <Text style={{fontWeight: 'bold'}}>اختر محور الأسئلة:</Text>
          <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
            {challenges.map((c) => (
              <Button
                key={c.id}
                title={c.title}
                size="small"
                variant={selectedChallengeId === c.id ? 'success' : 'secondary'}
                onPress={() => { setSelectedChallengeId(c.id); setChallengeTitle(c.title); }}
              />
            ))}
          </View>
          <Button title="إطلاق التحدّي" variant="success" onPress={launchChallenge} style={{marginTop: 10}} />
          <Text>عند الإطلاق: تُعرض اللعبة في التطبيق وتعمل الشاشة الكبيرة مع رسالة ترحيبية وعدّ تنازلي.</Text>
        </View>
      </View>
      <View style={styles.statusBox}>
        <Text style={{fontWeight: 'bold'}}>Status: {isConnected ? '🟢 Connected' : '🔴 Disconnected'}</Text>
        <Text>Game State: {gameState?.status || 'Unknown'}</Text>
      </View>

      <Modal visible={showDateModal} transparent animationType="fade" onRequestClose={() => setShowDateModal(false)}>
        <View style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20}}>
          <View style={{backgroundColor: '#fff', borderRadius: 12, width: '100%', maxWidth: 500, padding: 16}}>
            <Text style={{fontWeight: 'bold', marginBottom: 10}}>اختيار التاريخ والوقت</Text>
            <View style={{flexDirection: 'row', gap: 10}}>
              <View style={{flex: 1}}>
                <Text>السنة</Text>
                <Picker selectedValue={year} onValueChange={(v) => setYear(v)}>
                  <Picker.Item label={`${now.getFullYear()}`} value={now.getFullYear()} />
                  <Picker.Item label={`${now.getFullYear() + 1}`} value={now.getFullYear() + 1} />
                </Picker>
              </View>
              <View style={{flex: 1}}>
                <Text>الشهر</Text>
                <Picker selectedValue={month} onValueChange={(v) => {
                  setMonth(v);
                  const dim = daysInMonth(year, v);
                  if (day > dim) {
                    setDay(dim);
                  }
                }}>
                  {Array.from({length: 12}, (_, i) => i + 1).map(m => (
                    <Picker.Item key={m} label={`${m}`} value={m} />
                  ))}
                </Picker>
              </View>
              <View style={{flex: 1}}>
                <Text>اليوم</Text>
                <Picker selectedValue={day} onValueChange={(v) => setDay(v)}>
                  {Array.from({length: daysInMonth(year, month)}, (_, i) => i + 1).map(d => (
                    <Picker.Item key={d} label={`${d}`} value={d} />
                  ))}
                </Picker>
              </View>
            </View>
            <View style={{flexDirection: 'row', gap: 10}}>
              <View style={{flex: 1}}>
                <Text>الساعة</Text>
                <Picker selectedValue={hour} onValueChange={(v) => setHour(v)}>
                  {Array.from({length: 24}, (_, i) => i).map(h => (
                    <Picker.Item key={h} label={`${h}`} value={h} />
                  ))}
                </Picker>
              </View>
              <View style={{flex: 1}}>
                <Text>الدقيقة</Text>
                <Picker selectedValue={minute} onValueChange={(v) => setMinute(v)}>
                  {Array.from({length: 12}, (_, i) => i * 5).map(mn => (
                    <Picker.Item key={mn} label={`${String(mn).padStart(2, '0')}`} value={mn} />
                  ))}
                </Picker>
              </View>
            </View>
            <View style={{flexDirection: 'row', justifyContent: 'flex-end', gap: 10}}>
              <Button title="إلغاء" variant="secondary" size="small" onPress={() => setShowDateModal(false)} />
              <Button title="تأكيد" variant="success" size="small" onPress={confirmDateTime} />
            </View>
          </View>
        </View>
      </Modal>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  statusBox: { padding: 15, backgroundColor: '#e2e8f0', borderRadius: 8, marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginVertical: 10 },
  card: { padding: 15, backgroundColor: '#fff', borderRadius: 8, marginBottom: 20 },
  qRow: { flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderBottomColor: '#eee', backgroundColor: '#fff' }
});
