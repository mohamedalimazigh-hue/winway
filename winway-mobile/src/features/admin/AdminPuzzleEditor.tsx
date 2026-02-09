import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, Image } from 'react-native';
import { Text } from '@components/Text';
import { Button } from '@components/Button';
import { Input } from '@components/Input';
import { AdminLayout } from './components/AdminLayout';
import { useNavigation, useRoute } from '@react-navigation/native';
import { savePuzzleLevel, PuzzleLevel, PUZZLE_THEMES } from '@services/local/admin/puzzle';
import { ImageSelector } from './components/ImageSelector';
import { Picker } from '@react-native-picker/picker';

export function AdminPuzzleEditor() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const editingLevel = route.params?.level as PuzzleLevel | undefined;

  const [form, setForm] = useState({
    theme: 'animals',
    imageKey: 'cheval',
    gridSize: '3',
    timeLimit: '60',
    rewardCoins: '50',
    isActive: true,
  });

  useEffect(() => {
    if (editingLevel) {
      setForm({
        theme: editingLevel.theme,
        imageKey: editingLevel.imageKey,
        gridSize: editingLevel.gridSize.toString(),
        timeLimit: editingLevel.timeLimit.toString(),
        rewardCoins: editingLevel.rewardCoins.toString(),
        isActive: editingLevel.isActive,
      });
    }
  }, [editingLevel]);

  async function save() {
    if (!form.imageKey) {
      Alert.alert('Error', 'Please select an image');
      return;
    }

    const level: PuzzleLevel = {
      id: editingLevel?.id || Date.now().toString(),
      theme: form.theme,
      imageKey: form.imageKey,
      gridSize: parseInt(form.gridSize) || 3,
      timeLimit: parseInt(form.timeLimit) || 60,
      rewardCoins: parseInt(form.rewardCoins) || 50,
      isActive: form.isActive,
      order: editingLevel?.order || Date.now(),
    };

    await savePuzzleLevel(level);
    Alert.alert('Success', 'Level saved');
    nav.goBack();
  }

  return (
    <AdminLayout 
        activeId="puzzle_game" 
        title={editingLevel ? "Edit Puzzle" : "New Puzzle"} 
        showBack
    >
      <ScrollView contentContainerStyle={{ paddingBottom: 50 }}>
        
        <Text style={styles.label}>Theme</Text>
        <View style={styles.pickerContainer}>
            <Picker
                selectedValue={form.theme}
                onValueChange={(v) => setForm({ ...form, theme: v })}
            >
                {PUZZLE_THEMES.map(t => (
                    <Picker.Item key={t.id} label={t.title.ar + ' / ' + t.title.en} value={t.id} />
                ))}
            </Picker>
        </View>

        <Text style={styles.label}>Image</Text>
        <ImageSelector 
            selectedKey={form.imageKey} 
            onSelect={(k) => setForm({ ...form, imageKey: k })} 
        />

        <Text style={styles.label}>Grid Size (e.g. 3 for 3x3)</Text>
        <Input 
            value={form.gridSize} 
            onChangeText={t => setForm({ ...form, gridSize: t })} 
            keyboardType="numeric" 
            placeholder="3" 
        />

        <Text style={styles.label}>Time Limit (Seconds)</Text>
        <Input 
            value={form.timeLimit} 
            onChangeText={t => setForm({ ...form, timeLimit: t })} 
            keyboardType="numeric" 
            placeholder="60" 
        />

        <Text style={styles.label}>Reward (Coins)</Text>
        <Input 
            value={form.rewardCoins} 
            onChangeText={t => setForm({ ...form, rewardCoins: t })} 
            keyboardType="numeric" 
            placeholder="50" 
        />

        <Button title="Save Level" onPress={save} style={{ marginTop: 20 }} />
      </ScrollView>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 16, fontWeight: 'bold', marginBottom: 5, marginTop: 15, color: '#333' },
  pickerContainer: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, backgroundColor: '#fff' },
});
