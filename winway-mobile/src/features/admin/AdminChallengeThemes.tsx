import React, {useState, useEffect} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Alert, FlatList} from 'react-native';
import {AdminLayout} from './components/AdminLayout';
import {Input} from '@components/Input';
import {Button} from '@components/Button';
import {useNavigation} from '@react-navigation/native';
import {SERVER_URL} from '../../config';

export function AdminChallengeThemes() {
  const nav = useNavigation<any>();
  const [themes, setThemes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
        const res = await fetch(`${SERVER_URL}/image-word/themes`);
        const data = await res.json();
        setThemes(Array.isArray(data) ? data : []);
    } catch (e) {
        Alert.alert('Error', 'Failed to load themes from server');
    } finally {
        setLoading(false);
    }
  }

  async function handleAdd() {
    if (!name) return Alert.alert('Error', 'Name required');
    try {
        console.log('[Theme] Adding theme:', name);
        const payload = {
            name: name,
            language: 'ar',
            isActive: true,
            is_premium: false,
            sort_order: themes.length + 1
        };
        
        const res = await fetch(`${SERVER_URL}/image-word/themes`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(payload)
        });
        
        console.log('[Theme] Add result:', res.status);
        if (res.ok) {
            const json = await res.json();
            console.log('[Theme] Added:', json);
            setName('');
            load();
            Alert.alert('Success', 'Theme added');
        } else {
            const txt = await res.text();
            console.error('[Theme] Add failed:', txt);
            Alert.alert('Error', 'Failed to add theme: ' + txt);
        }
    } catch (e: any) {
        console.error('[Theme] Network error:', e);
        Alert.alert('Error', 'Network request failed: ' + e.message);
    }
  }
  
  async function handleDelete(id: string) {
      try {
          await fetch(`${SERVER_URL}/image-word/themes/${id}`, {method: 'DELETE'});
          load();
      } catch (e) {
          Alert.alert('Error', 'Failed to delete');
      }
  }

  return (
    <AdminLayout activeId="challenge" title="Challenge Themes" subtitle="Manage themes for Challenge Room">
      <View style={styles.card}>
        <Text style={styles.title}>Add New Theme</Text>
        <View style={{flexDirection: 'row', gap: 10}}>
            <View style={{flex: 1}}>
                <Input value={name} onChangeText={setName} placeholder="Theme Name" />
            </View>
            <Button title="Add" onPress={handleAdd} style={{width: 80}} />
        </View>
      </View>

      <FlatList
        data={themes}
        keyExtractor={item => item.id}
        renderItem={({item}) => (
            <View style={styles.row}>
                <Text style={styles.rowTitle}>{item.name || item.title?.ar || 'Unnamed'}</Text>
                <View style={{flexDirection: 'row', gap: 5}}>
                    <Button 
                        title="Questions" 
                        size="small" 
                        variant="secondary"
                        onPress={() => nav.navigate('AdminChallengeQuestions', {themeId: item.id})} 
                    />
                    <Button 
                        title="Delete" 
                        size="small" 
                        variant="danger"
                        onPress={() => handleDelete(item.id)} 
                    />
                </View>
            </View>
        )}
      />
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  card: {backgroundColor: '#fff', padding: 15, borderRadius: 10, marginBottom: 20},
  title: {fontWeight: 'bold', marginBottom: 10, color: '#333'},
  row: {backgroundColor: '#fff', padding: 15, borderRadius: 10, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  rowTitle: {fontWeight: 'bold', fontSize: 16},
});