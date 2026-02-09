import React, {useState} from 'react';
import {View, StyleSheet, FlatList, Alert} from 'react-native';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {Input} from '@components/Input';
import {AdminLayout} from './components/AdminLayout';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import {getMCQQuestions, deleteMCQQuestion, MCQQuestion} from '@services/local/admin/mcq';

export function AdminMCQList() {
  const nav = useNavigation<any>();
  const [questions, setQuestions] = useState<MCQQuestion[]>([]);
  const [search, setSearch] = useState('');

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  async function load() {
    const data = await getMCQQuestions();
    setQuestions(data);
  }

  async function remove(id: string) {
    Alert.alert('تأكيد', 'هل أنت متأكد من حذف هذا السؤال؟', [
      {text: 'إلغاء'},
      {text: 'حذف', style: 'destructive', onPress: async () => {
        await deleteMCQQuestion(id);
        load();
      }},
    ]);
  }

  const filtered = questions.filter(q =>
    q.question.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout
      activeId="quiz_zone"
      title="Quiz QCM"
      subtitle="إدارة الأسئلة والاختيارات"
      actions={
        <Button title="+ سؤال جديد" onPress={() => nav.navigate('AdminMCQEditor')} size="small" />
      }
    >
      <Input
        value={search}
        onChangeText={setSearch}
        placeholder="بحث عن سؤال..."
        style={{marginBottom: 15}}
      />

      <FlatList
        data={filtered}
        keyExtractor={i => i.id}
        renderItem={({item}) => (
          <View style={styles.row}>
            <View style={styles.iconBox}>
                <Text style={{fontSize: 20}}>❓</Text>
            </View>
            <View style={{flex: 1, marginLeft: 10}}>
              <Text style={{fontWeight: 'bold', fontSize: 16}} numberOfLines={1}>{item.question}</Text>
              <Text style={{color: '#64748b', fontSize: 12}}>
                 الإجابة: {item.options[item.correctIndex]} • {item.reward} عملة
              </Text>
            </View>
            <View style={{flexDirection: 'row', gap: 5}}>
              <Button title="تعديل" onPress={() => nav.navigate('AdminMCQEditor', {question: item})} size="small" variant="secondary" />
              <Button title="🗑️" onPress={() => remove(item.id)} size="small" variant="danger" />
            </View>
          </View>
        )}
      />
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 10, borderRadius: 10, marginBottom: 10, elevation: 2},
  iconBox: {width: 50, height: 50, borderRadius: 25, backgroundColor: '#e0e7ff', alignItems: 'center', justifyContent: 'center'},
});
