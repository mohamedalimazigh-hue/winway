import React, {useState} from 'react';
import {View, StyleSheet, FlatList, Alert} from 'react-native';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {Input} from '@components/Input';
import {AdminLayout} from './components/AdminLayout';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import {getMusicLevels, deleteMusicLevel, MusicLevel} from '@services/local/admin/music';

export function AdminMusicList() {
  const nav = useNavigation<any>();
  const [levels, setLevels] = useState<MusicLevel[]>([]);
  const [search, setSearch] = useState('');

  const load = React.useCallback(() => {
    let active = true;
    (async () => {
      const data = await getMusicLevels();
      if (active) {
        setLevels(data);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(load);

  async function remove(id: string) {
    Alert.alert('Confirm', 'Delete this song?', [
      {text: 'Cancel'},
      {text: 'Delete', style: 'destructive', onPress: async () => {
        await deleteMusicLevel(id);
        const data = await getMusicLevels();
        setLevels(data);
      }},
    ]);
  }

  const filtered = levels.filter(l =>
    l.correctAnswer.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout
      activeId="quiz_zone"
      title="Music Quiz"
      subtitle="Manage songs and questions"
      actions={
        <Button title="+ Add Song" onPress={() => nav.navigate('AdminMusicEditor')} size="small" />
      }
    >
      <Input
        value={search}
        onChangeText={setSearch}
        placeholder="Search songs..."
        style={{marginBottom: 15}}
      />

      <FlatList
        data={filtered}
        keyExtractor={i => i.id}
        renderItem={({item}) => (
          <View style={styles.row}>
            <View style={styles.iconBox}>
                <Text style={{fontSize: 20}}>🎵</Text>
            </View>
            <View style={{flex: 1, marginLeft: 10}}>
              <Text style={{fontWeight: 'bold', fontSize: 16}}>{item.correctAnswer}</Text>
              <Text style={{color: '#64748b', fontSize: 12}}>
                 {item.audioKey || 'Remote URL'} • {item.coins} Coins
              </Text>
            </View>
            <View style={{flexDirection: 'row', gap: 5}}>
              <Button title="Edit" onPress={() => nav.navigate('AdminMusicEditor', {level: item})} size="small" variant="secondary" />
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
