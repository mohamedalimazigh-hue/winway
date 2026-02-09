import React, {useEffect, useState, useCallback} from 'react';
import {View, StyleSheet, ScrollView, Alert} from 'react-native';
import {AdminLayout} from './components/AdminLayout';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {Input} from '@components/Input';
import {useNavigation} from '@react-navigation/native';
import {getChallenges, addChallenge, deleteChallenge, PeoplesChoiceChallenge} from '@services/local/admin/peoplesChoice';

export function AdminPeoplesChoiceList() {
  const nav = useNavigation<any>();
  const [loading, setLoading] = useState(false);
  const [challenges, setChallenges] = useState<PeoplesChoiceChallenge[]>([]);
  const [newTitle, setNewTitle] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const data = await getChallenges();
    setChallenges(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAdd() {
    if (!newTitle.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }
    await addChallenge(newTitle.trim());
    setNewTitle('');
    await load();
  }

  async function handleDelete(id: string) {
    Alert.alert('Confirm', 'Delete this challenge?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: async () => {
        await deleteChallenge(id);
        await load();
      }},
    ]);
  }

  function renderChallengeRow(c: PeoplesChoiceChallenge) {
    return (
      <View key={c.id} style={styles.row}>
        <View style={{flex: 1}}>
          <Text style={styles.rowTitle}>{c.title}</Text>
          <Text style={styles.rowSub}>{c.questions.length} questions</Text>
        </View>
        <View style={styles.rowActions}>
          <Button title="Open" onPress={() => nav.navigate('AdminPeoplesChoiceEditor', {challengeId: c.id})} size="small" />
          <Button title="Delete" onPress={() => handleDelete(c.id)} variant="danger" size="small" style={{marginLeft: 8}} />
        </View>
      </View>
    );
  }

  return (
    <AdminLayout activeId="peoples_choice" title="People's Choice" subtitle="Manage challenges and questions">
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Add New Challenge</Text>
        <View style={styles.addRow}>
          <View style={{flex: 1}}>
            <Input value={newTitle} onChangeText={setNewTitle} placeholder="Challenge title" />
          </View>
          <Button title="Add" onPress={handleAdd} style={{marginLeft: 10}} />
        </View>
      </View>

      <Text style={styles.sectionTitle}>Challenges</Text>
      <ScrollView style={styles.table}>
        <View style={styles.headerRow}>
          <Text style={[styles.cell, styles.headerCell, {flex: 2}]}>Title</Text>
          <Text style={[styles.cell, styles.headerCell, {flex: 1, textAlign: 'center'}]}>Questions</Text>
          <Text style={[styles.cell, styles.headerCell, {width: 160}]}>Actions</Text>
        </View>
        {loading ? (
          <View style={styles.loadingBox}>
            <Text>Loading...</Text>
          </View>
        ) : (
          <View>
            {challenges.map(renderChallengeRow)}
          </View>
        )}
      </ScrollView>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  card: { padding: 15, backgroundColor: '#fff', borderRadius: 12, marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  addRow: { flexDirection: 'row', alignItems: 'center' },
  table: { backgroundColor: '#fff', borderRadius: 12, maxHeight: 600 },
  headerRow: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#e5e7eb', backgroundColor: '#f8fafc' },
  row: { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', alignItems: 'center' },
  cell: { paddingHorizontal: 10, fontSize: 14 },
  headerCell: { fontWeight: 'bold', color: '#334155' },
  rowTitle: { fontSize: 16, fontWeight: '600', color: '#111827' },
  rowSub: { fontSize: 12, color: '#6b7280' },
  rowActions: { flexDirection: 'row' },
  loadingBox: { padding: 20, alignItems: 'center' },
});
