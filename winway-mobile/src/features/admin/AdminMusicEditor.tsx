import React, {useState, useEffect} from 'react';
import {View, StyleSheet, ScrollView, Alert} from 'react-native';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {Input} from '@components/Input';
import {AdminLayout} from './components/AdminLayout';
import {useNavigation, useRoute} from '@react-navigation/native';
import {addMusicLevel, updateMusicLevel, MusicLevel} from '@services/local/admin/music';
import {getAvailableAudio} from '@services/audioRegistry';
import {Picker} from '@react-native-picker/picker';

export function AdminMusicEditor() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const editingLevel = route.params?.level as MusicLevel | undefined;

  const [form, setForm] = useState({
    correctAnswer: '',
    wrong1: '',
    wrong2: '',
    audioKey: 'song1',
    coins: '20',
    language: 'ar',
  });

  const availableAudio = getAvailableAudio();

  useEffect(() => {
    if (editingLevel) {
      setForm({
        correctAnswer: editingLevel.correctAnswer,
        wrong1: editingLevel.options.find(o => o !== editingLevel.correctAnswer) || '',
        wrong2: editingLevel.options.filter(o => o !== editingLevel.correctAnswer)[1] || '',
        audioKey: editingLevel.audioKey || 'song1',
        coins: editingLevel.coins.toString(),
        language: editingLevel.language,
      });
    }
  }, [editingLevel]);

  async function save() {
    if (!form.correctAnswer || !form.wrong1 || !form.wrong2) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    const options = [form.correctAnswer, form.wrong1, form.wrong2];

    const data = {
      correctAnswer: form.correctAnswer,
      options,
      audioKey: form.audioKey,
      coins: parseInt(form.coins) || 20,
      language: form.language as 'ar'|'fr',
      isActive: true,
    };

    if (editingLevel) {
      await updateMusicLevel(editingLevel.id, data);
    } else {
      await addMusicLevel(data);
    }

    nav.goBack();
  }

  return (
    <AdminLayout
      activeId="quiz_zone"
      title={editingLevel ? 'Edit Song' : 'New Song'}
      showBack
    >
      <ScrollView contentContainerStyle={styles.form}>

        <Text style={styles.label}>Audio File (Local)</Text>
        <View style={styles.pickerContainer}>
            <Picker
                selectedValue={form.audioKey}
                onValueChange={(v) => setForm({...form, audioKey: v})}
            >
                {availableAudio.map(k => <Picker.Item key={k} label={k} value={k} />)}
            </Picker>
        </View>

        <Text style={styles.label}>Correct Answer (Song Name)</Text>
        <Input
            value={form.correctAnswer}
            onChangeText={t => setForm({...form, correctAnswer: t})}
            placeholder="e.g. Shape of You"
        />

        <Text style={styles.label}>Wrong Option 1</Text>
        <Input
            value={form.wrong1}
            onChangeText={t => setForm({...form, wrong1: t})}
            placeholder="Distractor 1"
        />

        <Text style={styles.label}>Wrong Option 2</Text>
        <Input
            value={form.wrong2}
            onChangeText={t => setForm({...form, wrong2: t})}
            placeholder="Distractor 2"
        />

        <Text style={styles.label}>Coins Reward</Text>
        <Input
            value={form.coins}
            onChangeText={t => setForm({...form, coins: t})}
            keyboardType="numeric"
        />

        <Button title="Save Song" onPress={save} style={{marginTop: 20}} />
      </ScrollView>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  form: {padding: 10},
  label: {fontSize: 14, fontWeight: 'bold', color: '#64748b', marginBottom: 5, marginTop: 15},
  pickerContainer: {backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0'},
});
