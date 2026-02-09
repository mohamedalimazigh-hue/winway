import React, {useState, useEffect} from 'react';
import {View, StyleSheet, ScrollView, Alert} from 'react-native';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {Input} from '@components/Input';
import {AdminLayout} from './components/AdminLayout';
import {useNavigation, useRoute} from '@react-navigation/native';
import {addMCQQuestion, updateMCQQuestion, MCQQuestion} from '@services/local/admin/mcq';
import {Picker} from '@react-native-picker/picker';

export function AdminMCQEditor() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const editingQuestion = route.params?.question as MCQQuestion | undefined;

  const [form, setForm] = useState({
    question: '',
    option1: '',
    option2: '',
    option3: '',
    option4: '',
    correctIndex: 0,
    reward: '10',
    isActive: true,
  });

  useEffect(() => {
    if (editingQuestion) {
      setForm({
        question: editingQuestion.question,
        option1: editingQuestion.options[0],
        option2: editingQuestion.options[1],
        option3: editingQuestion.options[2],
        option4: editingQuestion.options[3],
        correctIndex: editingQuestion.correctIndex,
        reward: editingQuestion.reward.toString(),
        isActive: editingQuestion.isActive,
      });
    }
  }, [editingQuestion]);

  async function save() {
    if (!form.question || !form.option1 || !form.option2 || !form.option3 || !form.option4) {
      Alert.alert('خطأ', 'الرجاء تعبئة جميع الحقول');
      return;
    }

    const options = [form.option1, form.option2, form.option3, form.option4];

    const data = {
      question: form.question,
      options,
      correctIndex: form.correctIndex,
      reward: parseInt(form.reward) || 10,
      isActive: form.isActive,
      order: 0, // Default
    };

    if (editingQuestion) {
      await updateMCQQuestion(editingQuestion.id, data);
    } else {
      await addMCQQuestion(data);
    }

    nav.goBack();
  }

  return (
    <AdminLayout
      activeId="quiz_zone"
      title={editingQuestion ? 'تعديل السؤال' : 'سؤال جديد'}
      showBack
    >
      <ScrollView contentContainerStyle={styles.form}>

        <Text style={styles.label}>نص السؤال</Text>
        <Input
            value={form.question}
            onChangeText={t => setForm({...form, question: t})}
            placeholder="أدخل السؤال هنا..."
            multiline
        />

        <Text style={styles.label}>الخيار الأول</Text>
        <Input
            value={form.option1}
            onChangeText={t => setForm({...form, option1: t})}
            placeholder="الخيار 1"
        />

        <Text style={styles.label}>الخيار الثاني</Text>
        <Input
            value={form.option2}
            onChangeText={t => setForm({...form, option2: t})}
            placeholder="الخيار 2"
        />

        <Text style={styles.label}>الخيار الثالث</Text>
        <Input
            value={form.option3}
            onChangeText={t => setForm({...form, option3: t})}
            placeholder="الخيار 3"
        />

        <Text style={styles.label}>الخيار الرابع</Text>
        <Input
            value={form.option4}
            onChangeText={t => setForm({...form, option4: t})}
            placeholder="الخيار 4"
        />

        <Text style={styles.label}>الإجابة الصحيحة</Text>
        <View style={styles.pickerContainer}>
            <Picker
                selectedValue={form.correctIndex}
                onValueChange={(v) => setForm({...form, correctIndex: v})}
            >
                <Picker.Item label={`الخيار 1: ${form.option1}`} value={0} />
                <Picker.Item label={`الخيار 2: ${form.option2}`} value={1} />
                <Picker.Item label={`الخيار 3: ${form.option3}`} value={2} />
                <Picker.Item label={`الخيار 4: ${form.option4}`} value={3} />
            </Picker>
        </View>

        <Text style={styles.label}>المكافأة (Coins)</Text>
        <Input
            value={form.reward}
            onChangeText={t => setForm({...form, reward: t})}
            keyboardType="numeric"
        />

        <Button title="حفظ السؤال" onPress={save} style={{marginTop: 20}} />
      </ScrollView>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  form: {padding: 10},
  label: {fontSize: 14, fontWeight: 'bold', color: '#64748b', marginBottom: 5, marginTop: 15, textAlign: 'left'},
  pickerContainer: {backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0'},
});
