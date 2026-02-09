import React, {useState, useCallback} from 'react';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {View, StyleSheet, FlatList, Image, Alert} from 'react-native';
// import {getLevels, deleteLevel, Level} from '@services/local/admin/levels';
import {getLevels, deleteLevel, Level} from '@services/api/admin/levels';
import {useNavigation, useRoute, useFocusEffect} from '@react-navigation/native';
import {AdminLayout} from './components/AdminLayout';

import {getImageSource} from '@services/imageRegistry';

export function AdminLevelsScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const {themeId} = route.params;
  const [levels, setLevels] = useState<Level[]>([]);

  const load = useCallback(async () => {
    try {
      const data = await getLevels(themeId);
      setLevels(data);
    } catch (e) {
      console.error(e);
    }
  }, [themeId]);

  // Force refresh when screen comes into focus to catch updates from Editor
  useFocusEffect(
    React.useCallback(() => {
      console.log('[AdminLevelsScreen] Focused, refreshing levels...');
      load();
      return () => {
          // Cleanup if needed
      };
    }, [load])
  );



  async function remove(id: string) {
    Alert.alert('Confirm', 'Delete this level?', [
      {text: 'Cancel'},
      {text: 'Delete', style: 'destructive', onPress: async () => {
        await deleteLevel(id);
        load();
      }},
    ]);
  }

  return (
    <AdminLayout
      activeId="image_word"
      title="Levels Management"
      subtitle={`Managing levels for Theme ID: ${themeId}`}
      actions={
        <Button title="+ New Level" onPress={() => nav.navigate('AdminLevelEditor', {themeId})} size="small" />
      }
    >
      <FlatList
        data={levels}
        keyExtractor={i => i.id}
        contentContainerStyle={{paddingBottom: 20}}
        renderItem={({item}) => (
          <View style={styles.row}>
            {item.imageKey || item.imageUrl ? (
                <Image 
                    source={getImageSource(item.imageKey) || {uri: item.imageUrl}} 
                    style={styles.thumb} 
                    resizeMode="contain"
                />
            ) : (
                <View style={[styles.thumb, {justifyContent: 'center', alignItems: 'center'}]}>
                    <Text>🖼️</Text>
                </View>
            )}
            <View style={{flex: 1, marginLeft: 10}}>
              <Text style={{fontWeight: 'bold'}}>Lvl {item.levelNumber}: {item.correctAnswer}</Text>
              <Text style={{color: '#64748b'}}>{item.rewardCoins} coins • {item.difficulty}</Text>
            </View>
            <View style={{flexDirection: 'row', gap: 5}}>
              <Button title="Edit" onPress={() => nav.navigate('AdminLevelEditor', {themeId, level: item})} size="small" variant="secondary" />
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
  thumb: {width: 50, height: 50, borderRadius: 5, backgroundColor: '#f1f5f9'},
});
