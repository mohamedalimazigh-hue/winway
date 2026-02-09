import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert, Image } from 'react-native';
import { Text } from '@components/Text';
import { Button } from '@components/Button';
import { AdminLayout } from './components/AdminLayout';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getPuzzleLevels, deletePuzzleLevel, PuzzleLevel, PUZZLE_THEMES } from '@services/local/admin/puzzle';
import { getImageSource } from '@services/imageRegistry';

export function AdminPuzzleList() {
  const nav = useNavigation<any>();
  const [levels, setLevels] = useState<PuzzleLevel[]>([]);

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  async function load() {
    const data = await getPuzzleLevels();
    setLevels(data);
  }

  function handleDelete(id: string) {
    Alert.alert('Delete', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await deletePuzzleLevel(id);
        load();
      }}
    ]);
  }

  function renderItem({ item }: { item: PuzzleLevel }) {
    const theme = PUZZLE_THEMES.find(t => t.id === item.theme);
    const themeName = theme?.title.ar || item.theme;

    return (
      <View style={styles.card}>
        <Image 
          source={getImageSource(item.imageKey)} 
          style={styles.thumb} 
          resizeMode="cover" 
        />
        <View style={styles.info}>
            <Text style={styles.title}>{themeName} - {item.gridSize}x{item.gridSize}</Text>
            <Text style={styles.sub}>{item.timeLimit}s | {item.rewardCoins} 🪙</Text>
        </View>
        <View style={styles.actions}>
            <Button 
                title="✏️" 
                onPress={() => nav.navigate('AdminPuzzleEditor', { level: item })} 
                size="small" 
                style={styles.actionBtn}
            />
            <Button 
                title="🗑️" 
                onPress={() => handleDelete(item.id)} 
                size="small" 
                variant="secondary"
                style={styles.actionBtn} 
            />
        </View>
      </View>
    );
  }

  return (
    <AdminLayout 
        activeId="puzzle_game" 
        title="Puzzle Game Levels" 
        subtitle="Manage puzzle images and difficulty"
    >
        <View style={styles.header}>
            <Button title="+ Add New Level" onPress={() => nav.navigate('AdminPuzzleEditor')} />
        </View>

        <FlatList
            data={levels}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            contentContainerStyle={{ paddingBottom: 20 }}
        />
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 20, alignItems: 'flex-end' },
  card: { 
    flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 10, marginBottom: 10,
    alignItems: 'center', elevation: 2 
  },
  thumb: { width: 60, height: 60, borderRadius: 8, marginRight: 10, backgroundColor: '#eee' },
  info: { flex: 1 },
  title: { fontWeight: 'bold', fontSize: 16 },
  sub: { color: '#666', fontSize: 12 },
  actions: { flexDirection: 'row', gap: 5 },
  actionBtn: { minWidth: 40, paddingHorizontal: 0 }
});
