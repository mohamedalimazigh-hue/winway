import React, {useState, useEffect} from 'react';
import {View, StyleSheet, ScrollView, Alert} from 'react-native';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {Input} from '@components/Input';
import {AdminLayout} from './components/AdminLayout';
import {useNavigation, useRoute} from '@react-navigation/native';
import {addMemoryLevel, updateMemoryLevel, MemoryLevel} from '@services/local/admin/memory';
import {Picker} from '@react-native-picker/picker';

export function AdminMemoryEditor() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const editingLevel = route.params?.level as MemoryLevel | undefined;

  const [form, setForm] = useState({
    order: '1',
    pairsCount: '4',
    timeLimit: '30',
    reward: '10',
    theme: 'fruits',
  });

  useEffect(() => {
    if (editingLevel) {
      setForm({
        order: editingLevel.order.toString(),
        pairsCount: editingLevel.pairsCount.toString(),
        timeLimit: editingLevel.timeLimit.toString(),
        reward: editingLevel.reward.toString(),
        theme: editingLevel.theme,
      });
    }
  }, [editingLevel]);

  async function save() {
    if (!form.order || !form.pairsCount || !form.timeLimit) {
      Alert.alert('خطأ', 'الرجاء تعبئة جميع الحقول');
      return;
    }

    const data = {
      order: parseInt(form.order),
      pairsCount: parseInt(form.pairsCount),
      timeLimit: parseInt(form.timeLimit),
      reward: parseInt(form.reward),
      theme: form.theme as any,
      isActive: true,
    };

    if (editingLevel) {
      await updateMemoryLevel(editingLevel.id, data);
    } else {
      await addMemoryLevel(data);
    }

    nav.goBack();
  }

  return (
    <AdminLayout
      activeId="quiz_zone"
      title={editingLevel ? 'تعديل المستوى' : 'مستوى جديد'}
      showBack
    >
      <ScrollView contentContainerStyle={styles.form}>

        <Text style={styles.label}>رقم المستوى (Order)</Text>
        <Input
            value={form.order}
            onChangeText={t => setForm({...form, order: t})}
            keyboardType="numeric"
        />

        <Text style={styles.label}>عدد الأزواج (Pairs)</Text>
        <Text style={styles.hint}>مثال: 4 أزواج = 8 بطاقات</Text>
        <Input
            value={form.pairsCount}
            onChangeText={t => setForm({...form, pairsCount: t})}
            keyboardType="numeric"
        />

        <Text style={styles.label}>الوقت (ثانية)</Text>
        <Input
            value={form.timeLimit}
            onChangeText={t => setForm({...form, timeLimit: t})}
            keyboardType="numeric"
        />

        <Text style={styles.label}>المكافأة (Coins)</Text>
        <Input
            value={form.reward}
            onChangeText={t => setForm({...form, reward: t})}
            keyboardType="numeric"
        />

        <Text style={styles.label}>نوع الصور (Theme)</Text>
        <View style={styles.pickerContainer}>
            <Picker
                selectedValue={form.theme}
                onValueChange={(v) => setForm({...form, theme: v})}
            >
                <Picker.Item label="فواكه (Fruits) 🍎" value="fruits" />
                <Picker.Item label="حيوانات (Animals) 🐶" value="animals" />
                <Picker.Item label="رياضة (Sports) ⚽" value="sports" />
                <Picker.Item label="أشياء (Objects) ⌚" value="objects" />
                <Picker.Item label="أعلام (Flags) 🇹🇳" value="flags" />
            </Picker>
        </View>

        <Button title="حفظ المستوى" onPress={save} style={{marginTop: 20}} />
      </ScrollView>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  form: {padding: 10},
  label: {fontSize: 14, fontWeight: 'bold', color: '#64748b', marginBottom: 5, marginTop: 15, textAlign: 'left'},
  hint: {fontSize: 12, color: '#94a3b8', marginBottom: 5, textAlign: 'left'},
  pickerContainer: {backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0'},
});
