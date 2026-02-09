import React, {useState} from 'react';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {Input} from '@components/Input';
import {View, StyleSheet, Alert} from 'react-native';
import dayjs from 'dayjs';
import {AdminLayout} from './components/AdminLayout';

// Mock types
type QuizStage = {id: number; type: string; question: string; reward: number};

export function AdminDailyQuiz() {
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [stages, setStages] = useState<QuizStage[]>([
    {id: 1, type: 'mcq', question: 'Question 1', reward: 10},
    {id: 2, type: 'image_letters', question: 'Image Question', reward: 20},
  ]);

  function addStage() {
    setStages([...stages, {id: stages.length + 1, type: 'mcq', question: '', reward: 10}]);
  }

  function updateStage(idx: number, field: string, val: string) {
    const next = [...stages];
    (next[idx] as any)[field] = val;
    setStages(next);
  }

  async function save() {
    // TODO: Save to Firestore collection `daily_quizzes` doc `YYYY-MM-DD`
    Alert.alert('Success', `Quiz for ${date} saved with ${stages.length} stages!`);
  }

  return (
    <AdminLayout
      activeId="daily_quiz"
      title="Daily Quiz Manager"
      subtitle="Configure questions for each day"
      actions={<Button title="Save Quiz" onPress={save} size="small" />}
    >
      <View style={styles.section}>
        <Text style={styles.label}>Date (YYYY-MM-DD):</Text>
        <Input value={date} onChangeText={setDate} placeholder="2025-01-01" />
      </View>

      <View style={styles.headerRow}>
        <Text style={styles.subTitle}>Stages ({stages.length})</Text>
        <Button title="+ Add Stage" onPress={addStage} variant="secondary" size="small" />
      </View>

      {stages.map((s, i) => (
        <View key={i} style={styles.card}>
            <Text style={styles.cardHeader}>Stage {s.id}</Text>
            <Text style={styles.label}>Type:</Text>
            <Input value={s.type} onChangeText={v => updateStage(i, 'type', v)} placeholder="mcq / image_letters / image_words" />

            <Text style={styles.label}>Question / Image URL:</Text>
            <Input value={s.question} onChangeText={v => updateStage(i, 'question', v)} />

            <Text style={styles.label}>Reward:</Text>
            <Input value={String(s.reward)} onChangeText={v => updateStage(i, 'reward', v)} keyboardType="numeric" />
        </View>
      ))}
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  subTitle: {fontSize: 20, fontWeight: 'bold', marginVertical: 15, color: '#1e293b'},
  section: {backgroundColor: '#fff', padding: 20, borderRadius: 16, marginBottom: 20, elevation: 1},
  card: {backgroundColor: '#fff', padding: 20, borderRadius: 16, marginBottom: 15, elevation: 2},
  cardHeader: {fontWeight: 'bold', fontSize: 16, marginBottom: 10, color: '#3b82f6'},
  label: {fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 6, marginTop: 10},
  headerRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10},
});
