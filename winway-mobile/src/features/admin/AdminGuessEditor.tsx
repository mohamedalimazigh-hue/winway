import React, {useEffect, useState} from 'react';
import {View, StyleSheet, ScrollView, Alert} from 'react-native';
import {AdminLayout} from './components/AdminLayout';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {Input} from '@components/Input';
import {useNavigation, useRoute} from '@react-navigation/native';
import {SERVER_URL} from '../../config';

export function AdminGuessEditor() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const {id} = route.params || {};
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function load() {
      if (!id) return;
      setLoading(true);
      try {
        const res = await fetch(`${SERVER_URL}/live/questions`);
        const data = await res.json();
        const item = Array.isArray(data) ? data.find((x: any) => x.id === id) : null;
        if (item) {
          setQuestion(item.question || '');
          setAnswer(item.answer || '');
        }
      } catch {}
      setLoading(false);
    }
    load();
  }, [id]);

  async function save() {
    if (!question.trim() || !answer.trim()) {
      Alert.alert('خطأ', 'أكمل الحقول');
      return;
    }
    setLoading(true);
    try {
      await fetch(`${SERVER_URL}/live/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, question: question.trim(), answer: answer.trim() }),
      });
      Alert.alert('تم الحفظ', 'تم حفظ العنصر');
      nav.goBack();
    } catch {
      Alert.alert('خطأ', 'تعذر الحفظ');
    }
    setLoading(false);
  }

  return (
    <AdminLayout activeId="live_guess" title={id ? 'تعديل عنصر' : 'إضافة عنصر'} subtitle="التلميح ومعرفة الشخصية" showBack>
      <ScrollView contentContainerStyle={styles.form}>
        <Text style={styles.label}>نص التلميح</Text>
        <Input value={question} onChangeText={setQuestion} placeholder="مثال: فنان تونسي مشهور..." />
        <Text style={styles.label}>الإجابة الصحيحة</Text>
        <Input value={answer} onChangeText={setAnswer} placeholder="اسم الشخصية" />
        <Button title={loading ? 'جاري الحفظ...' : 'حفظ'} onPress={save} style={{marginTop: 20}} />
      </ScrollView>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  form: { padding: 12 },
  label: { fontSize: 14, fontWeight: 'bold', color: '#64748b', marginBottom: 6, marginTop: 12, textAlign: 'left' },
});
