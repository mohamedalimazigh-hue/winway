import React, {useState} from 'react';
import {View, StyleSheet, FlatList, Alert} from 'react-native';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {AdminLayout} from './components/AdminLayout';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import {getMemoryLevels, deleteMemoryLevel, MemoryLevel} from '@services/local/admin/memory';

export function AdminMemoryList() {
  const nav = useNavigation<any>();
  const [levels, setLevels] = useState<MemoryLevel[]>([]);

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  async function load() {
    const data = await getMemoryLevels();
    setLevels(data);
  }

  async function remove(id: string) {
    Alert.alert('تأكيد', 'هل أنت متأكد من حذف هذا المستوى؟', [
      {text: 'إلغاء'},
      {text: 'حذف', style: 'destructive', onPress: async () => {
        await deleteMemoryLevel(id);
        load();
      }},
    ]);
  }

  return (
    <AdminLayout
      activeId="quiz_zone"
      title="Memory Game"
      subtitle="إدارة مستويات الذاكرة"
      actions={
        <Button title="+ مستوى جديد" onPress={() => nav.navigate('AdminMemoryEditor')} size="small" />
      }
    >
      <FlatList
        data={levels}
        keyExtractor={i => i.id}
        renderItem={({item}) => (
          <View style={styles.row}>
            <View style={styles.iconBox}>
                <Text style={{fontSize: 20}}>🧩</Text>
            </View>
            <View style={{flex: 1, marginLeft: 10}}>
              <Text style={{fontWeight: 'bold', fontSize: 16}}>Level {item.order}</Text>
              <Text style={{color: '#64748b', fontSize: 12}}>
                 {item.pairsCount} Pairs • {item.timeLimit}s • Theme: {item.theme}
              </Text>
            </View>
            <View style={{flexDirection: 'row', gap: 5}}>
              <Button title="تعديل" onPress={() => nav.navigate('AdminMemoryEditor', {level: item})} size="small" variant="secondary" />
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
