import React, {useEffect, useState, useCallback} from 'react';
import {View, StyleSheet, ScrollView, Alert} from 'react-native';
import {AdminLayout} from './components/AdminLayout';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {Input} from '@components/Input';
import {useNavigation, useRoute} from '@react-navigation/native';
import {getChallenge, addQuestion, updateQuestion, deleteQuestion, PeoplesChoiceQuestion} from '@services/local/admin/peoplesChoice';
import {Picker} from '@react-native-picker/picker';
import {SERVER_URL} from '../../config';
import {io} from 'socket.io-client';

export function AdminPeoplesChoiceEditor() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const {challengeId} = route.params || {};
  const [title, setTitle] = useState('');
  const [questions, setQuestions] = useState<PeoplesChoiceQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [socket, setSocket] = useState<any>(null);
  const [connected, setConnected] = useState(false);

  const [newQ, setNewQ] = useState({text: '', A: '', B: ''});
  const [newLang, setNewLang] = useState<'ar'|'fr'|'tn'>('tn');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState({text: '', A: '', B: '', language: 'tn' as 'ar'|'fr'|'tn'});

  const load = useCallback(async () => {
    if (!challengeId) return;
    setLoading(true);
    const challenge = await getChallenge(challengeId);
    setTitle(challenge?.title || '');
    setQuestions(challenge?.questions || []);
    setLoading(false);
  }, [challengeId]);

  useEffect(() => {
    load();
    const s = io(`${SERVER_URL}/peoples`);
    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    setSocket(s);
    return () => { s.disconnect(); };
  }, [load]);

  async function handleAdd() {
    if (!newQ.text.trim() || !newQ.A.trim() || !newQ.B.trim()) {
      Alert.alert('Error', 'Fill all fields');
      return;
    }
    await addQuestion(challengeId, {text: newQ.text.trim(), A: newQ.A.trim(), B: newQ.B.trim(), isActive: true, language: newLang});
    setNewQ({text: '', A: '', B: ''});
    setNewLang('tn');
    await load();
  }

  function startEdit(q: PeoplesChoiceQuestion) {
    setEditingId(q.id);
    setEditData({text: q.text, A: q.A, B: q.B, language: q.language as 'ar'|'fr'|'tn'});
  }

  async function confirmEdit() {
    if (!editingId) return;
    await updateQuestion(challengeId, editingId, {text: editData.text.trim(), A: editData.A.trim(), B: editData.B.trim(), language: editData.language});
    setEditingId(null);
    await load();
  }

  async function handleDelete(id: string) {
    Alert.alert('Confirm', 'Delete this question?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: async () => {
        await deleteQuestion(challengeId, id);
        await load();
      }},
    ]);
  }

  function renderHeader() {
    return (
      <View style={styles.headerRow}>
        <Text style={[styles.cell, styles.headerCell, {width: 60, textAlign: 'center'}]}>#</Text>
        <Text style={[styles.cell, styles.headerCell, {flex: 2}]}>Question</Text>
        <Text style={[styles.cell, styles.headerCell, {flex: 1}]}>Option A</Text>
        <Text style={[styles.cell, styles.headerCell, {flex: 1}]}>Option B</Text>
        <Text style={[styles.cell, styles.headerCell, {width: 80, textAlign: 'center'}]}>Lang</Text>
        <Text style={[styles.cell, styles.headerCell, {width: 180}]}>Actions</Text>
      </View>
    );
  }

  function renderRow(q: PeoplesChoiceQuestion, idx: number) {
    const isEditing = editingId === q.id;
    return (
      <View key={q.id} style={[styles.row, idx % 2 === 0 ? styles.rowAlt : null]}>
        <Text style={[styles.cell, {width: 60, textAlign: 'center'}]}>{idx + 1}</Text>
        <View style={[styles.cell, {flex: 2}]}>
          {isEditing ? (
            <Input value={editData.text} onChangeText={t => setEditData({...editData, text: t})} />
          ) : (
            <Text style={styles.qText}>{q.text}</Text>
          )}
        </View>
        <View style={[styles.cell, {flex: 1}]}>
          {isEditing ? (
            <Input value={editData.A} onChangeText={t => setEditData({...editData, A: t})} />
          ) : (
            <Text style={styles.optText}>{q.A}</Text>
          )}
        </View>
        <View style={[styles.cell, {flex: 1}]}>
          {isEditing ? (
            <Input value={editData.B} onChangeText={t => setEditData({...editData, B: t})} />
          ) : (
            <Text style={styles.optText}>{q.B}</Text>
          )}
        </View>
        <Text style={[styles.cell, {width: 80, textAlign: 'center'}]}>{q.language}</Text>
        <View style={[styles.cell, {width: 260}]}>
          {isEditing ? (
            <View style={{flexDirection: 'row'}}>
              <Button title="Save" onPress={confirmEdit} size="small" />
              <Button title="Cancel" onPress={() => setEditingId(null)} size="small" variant="secondary" style={{marginLeft: 8}} />
            </View>
          ) : (
            <View style={{flexDirection: 'row'}}>
              <Button title="Edit" onPress={() => startEdit(q)} size="small" />
              <Button title="Delete" onPress={() => handleDelete(q.id)} size="small" variant="danger" style={{marginLeft: 8}} />
              <Button
                title="Start Round"
                onPress={() => {
                  if (!socket || !connected) {
                    Alert.alert('غير متصل', 'تأكد من اتصال السيرفر');
                    return;
                  }
                  socket.emit('admin_start_voting', { question: q.text, optionA: q.A, optionB: q.B });
                  Alert.alert('تم البدء', 'انطلقت جولة تصويت لهذا السؤال');
                }}
                size="small"
                variant="secondary"
                style={{marginLeft: 8}}
              />
            </View>
          )}
        </View>
      </View>
    );
  }

  return (
    <AdminLayout activeId="peoples_choice" title={title} subtitle="Manage questions in this challenge" showBack>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Add Question</Text>
        <View style={{flexDirection: 'row', gap: 10}}>
          <View style={{flex: 2}}>
            <Input value={newQ.text} onChangeText={t => setNewQ({...newQ, text: t})} placeholder="Question text" />
          </View>
          <View style={{flex: 1}}>
            <Input value={newQ.A} onChangeText={t => setNewQ({...newQ, A: t})} placeholder="Option A" />
          </View>
          <View style={{flex: 1}}>
            <Input value={newQ.B} onChangeText={t => setNewQ({...newQ, B: t})} placeholder="Option B" />
          </View>
          <View style={{width: 120}}>
            <Picker selectedValue={newLang} onValueChange={(v) => setNewLang(v)}>
              <Picker.Item label="AR" value="ar" />
              <Picker.Item label="FR" value="fr" />
              <Picker.Item label="TN" value="tn" />
            </Picker>
          </View>
          <Button title="Add" onPress={handleAdd} />
        </View>
      </View>

      <ScrollView style={styles.table}>
        {renderHeader()}
        {loading ? (
          <View style={styles.loadingBox}>
            <Text>Loading...</Text>
          </View>
        ) : (
          <View>
            {questions.map(renderRow)}
          </View>
        )}
      </ScrollView>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  card: { padding: 15, backgroundColor: '#fff', borderRadius: 12, marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  table: { backgroundColor: '#fff', borderRadius: 12, maxHeight: 700 },
  headerRow: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#e5e7eb', backgroundColor: '#f8fafc' },
  row: { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', alignItems: 'center' },
  rowAlt: { backgroundColor: '#fcfcfc' },
  cell: { paddingHorizontal: 10, fontSize: 14 },
  headerCell: { fontWeight: 'bold', color: '#334155' },
  qText: { fontSize: 14, fontWeight: '600', color: '#111827' },
  optText: { fontSize: 14, color: '#374151' },
  loadingBox: { padding: 20, alignItems: 'center' },
});
