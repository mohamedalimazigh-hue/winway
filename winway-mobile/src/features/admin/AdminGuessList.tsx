import React, {useEffect, useState, useCallback} from 'react';
import {View, StyleSheet, ScrollView, Alert} from 'react-native';
import {AdminLayout} from './components/AdminLayout';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {useNavigation} from '@react-navigation/native';
import {SERVER_URL} from '../../config';
import {io} from 'socket.io-client';
import * as Linking from 'expo-linking';

type LiveItem = { id: string; question: string; answer: string };

export function AdminGuessList() {
  const nav = useNavigation<any>();
  const [items, setItems] = useState<LiveItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [socket, setSocket] = useState<any>(null);

  useEffect(() => {
    const s = io(`${SERVER_URL}/guess`);
    s.on('connect', () => setSocketConnected(true));
    s.on('disconnect', () => setSocketConnected(false));
    setSocket(s);
    return () => { s.disconnect(); };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${SERVER_URL}/live/questions`);
      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setItems([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openBigScreen() {
    Linking.openURL(`${SERVER_URL}/screen.html?mode=guess`);
  }

  async function start(item: LiveItem) {
    if (!socketConnected) {
      Alert.alert('غير متصل', 'تأكد من اتصال السيرفر');
      return;
    }
    socket?.emit('admin_start_game', { question: item.question, answer: item.answer });
    Alert.alert('تم البدء', 'انطلقت الجولة وسيعرض السؤال في الشاشة الكبيرة والموبايل');
  }

  function stopRound() {
    if (!socketConnected) {
      Alert.alert('غير متصل', 'تأكد من اتصال السيرفر');
      return;
    }
    socket?.emit('admin_stop_game');
  }

  function resetRound() {
    if (!socketConnected) {
      Alert.alert('غير متصل', 'تأكد من اتصال السيرفر');
      return;
    }
    socket?.emit('admin_reset_game');
  }

  async function del(id: string) {
    Alert.alert('تأكيد', 'حذف هذا العنصر؟', [
      {text: 'إلغاء', style: 'cancel'},
      {text: 'حذف', style: 'destructive', onPress: async () => {
        await fetch(`${SERVER_URL}/live/questions/${id}`, {method: 'DELETE'});
        await load();
      }},
    ]);
  }

  function renderRow(item: LiveItem) {
    return (
      <View key={item.id} style={styles.row}>
        <View style={{flex: 1}}>
          <Text style={styles.rowTitle}>{item.question}</Text>
          <Text style={styles.rowSub}>الإجابة: {item.answer}</Text>
        </View>
        <View style={styles.rowActions}>
          <Button title="فتح" onPress={() => nav.navigate('AdminGuessEditor', {id: item.id})} size="small" />
          <Button title="بدء الجولة" onPress={() => start(item)} size="small" style={{marginLeft: 8}} />
          <Button title="حذف" onPress={() => del(item.id)} size="small" variant="danger" style={{marginLeft: 8}} />
        </View>
      </View>
    );
  }

  return (
    <AdminLayout activeId="live_guess" title="Live Guess" subtitle="إدارة الأسئلة والتلميحات">
      <View style={styles.statusBox}>
        <Text>الحالة: {socketConnected ? '🟢 متصل' : '🔴 غير متصل'}</Text>
      </View>
      <View style={styles.header}>
        <Button title="+ إضافة عنصر" onPress={() => nav.navigate('AdminGuessEditor')} />
        <Button title="تحديث القائمة" onPress={load} variant="secondary" style={{marginLeft: 10}} />
        <Button title="فتح الشاشة الكبيرة" onPress={openBigScreen} variant="secondary" style={{marginLeft: 10}} />
        <Button title="إيقاف الجولة" onPress={stopRound} variant="danger" style={{marginLeft: 10}} />
        <Button title="إعادة ضبط" onPress={resetRound} variant="secondary" style={{marginLeft: 10}} />
      </View>
      <ScrollView style={styles.table}>
        {loading ? (
          <View style={styles.loadingBox}><Text>جاري التحميل...</Text></View>
        ) : (
          <View>
            {items.map(renderRow)}
            {items.length === 0 && (
              <View style={styles.loadingBox}><Text>لا توجد عناصر</Text></View>
            )}
          </View>
        )}
      </ScrollView>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  statusBox: { padding: 12, backgroundColor: '#e2e8f0', borderRadius: 8, marginBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  table: { backgroundColor: '#fff', borderRadius: 8 },
  loadingBox: { padding: 20, alignItems: 'center' },
  row: { flexDirection: 'row', padding: 12, borderBottomWidth: 1, borderBottomColor: '#eee', alignItems: 'center' },
  rowTitle: { fontSize: 16, fontWeight: 'bold', color: '#0f172a' },
  rowSub: { fontSize: 12, color: '#64748b', marginTop: 4 },
  rowActions: { flexDirection: 'row', alignItems: 'center' },
});
