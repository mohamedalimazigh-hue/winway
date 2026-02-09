import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Alert, TextInput } from 'react-native';
import { Text } from '@components/Text';
import { AdminLayout } from './components/AdminLayout';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@components/Button';
import { Input } from '@components/Input';
import * as titlesApi from '@services/api/titles';
import { Title } from '@features/titles/titlesSlice';

export function AdminTitlesScreen({ navigation }: any) {
  const [titles, setTitles] = useState<Title[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Title | null>(null);

  // Form State
  const [form, setForm] = useState({
      name_ar: '',
      name_fr: '',
      category: 'progress',
      icon: '',
      color: '#3b82f6',
      conditions: '{}',
      is_active: true
  });

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await titlesApi.fetchAllTitles();
      setTitles(res);
    } catch (e) {
      Alert.alert('Error', 'Failed to load titles');
    } finally {
      setLoading(false);
    }
  }

  function handleEdit(t: Title) {
      setEditing(t);
      setForm({
          name_ar: t.name_ar,
          name_fr: t.name_fr || '',
          category: t.category,
          icon: t.icon || '',
          color: t.color || '#3b82f6',
          conditions: JSON.stringify(t.conditions),
          is_active: t.is_active
      });
  }

  function handleNew() {
      setEditing(null);
      setForm({
          name_ar: '',
          name_fr: '',
          category: 'progress',
          icon: 'ribbon',
          color: '#3b82f6',
          conditions: JSON.stringify({type: 'manual'}),
          is_active: true
      });
  }

  async function handleSave() {
      try {
          const payload = {
              ...form,
              conditions: JSON.parse(form.conditions)
          };
          
          if (editing) {
              await titlesApi.updateTitle(editing.id, payload);
          } else {
              await titlesApi.createTitle(payload);
          }
          setEditing(null);
          handleNew();
          load();
          Alert.alert('Success', 'Title saved');
      } catch (e) {
          Alert.alert('Error', 'Invalid JSON or Save Failed');
      }
  }
  
  async function handleDelete(id: string) {
      try {
          await titlesApi.deleteTitle(id);
          load();
      } catch (e) {
          Alert.alert('Error', 'Delete failed');
      }
  }

  return (
    <AdminLayout title="Titles & Badges">
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
            <Text style={styles.title}>Manage Titles</Text>
            <Button title="New Title" onPress={handleNew} size="small" />
        </View>

        <View style={styles.formCard}>
            <Text style={styles.subTitle}>{editing ? 'Edit Title' : 'New Title'}</Text>
            <Input label="Name (AR)" value={form.name_ar} onChangeText={t => setForm({...form, name_ar: t})} />
            <Input label="Name (FR)" value={form.name_fr} onChangeText={t => setForm({...form, name_fr: t})} />
            
            <View style={styles.row}>
                <View style={{flex: 1, marginRight: 5}}>
                    <Text style={styles.label}>Category</Text>
                    <TextInput style={styles.input} value={form.category} onChangeText={t => setForm({...form, category: t})} placeholder="jalel, progress, game..." />
                </View>
                <View style={{flex: 1, marginLeft: 5}}>
                     <Text style={styles.label}>Icon (Ionicons)</Text>
                     <TextInput style={styles.input} value={form.icon} onChangeText={t => setForm({...form, icon: t})} />
                </View>
            </View>
            
            <View style={styles.row}>
                <View style={{flex: 1, marginRight: 5}}>
                    <Text style={styles.label}>Color (Hex)</Text>
                    <TextInput style={styles.input} value={form.color} onChangeText={t => setForm({...form, color: t})} />
                </View>
                <View style={{flex: 1, marginLeft: 5, justifyContent: 'center'}}>
                     <TouchableOpacity onPress={() => setForm({...form, is_active: !form.is_active})}>
                         <Text style={{fontWeight: 'bold', color: form.is_active ? 'green' : 'red'}}>
                             {form.is_active ? 'Active' : 'Inactive'}
                         </Text>
                     </TouchableOpacity>
                </View>
            </View>

            <Text style={styles.label}>Conditions (JSON)</Text>
            <TextInput 
                style={[styles.input, {height: 60}]} 
                multiline 
                value={form.conditions} 
                onChangeText={t => setForm({...form, conditions: t})} 
            />

            <Button title="Save" onPress={handleSave} style={{marginTop: 10}} />
        </View>

        <Text style={styles.subTitle}>Existing Titles</Text>
        {titles.map(t => (
            <View key={t.id} style={styles.itemCard}>
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                    <Ionicons name={(t.icon as any) || 'ribbon'} size={24} color={t.color} />
                    <View style={{marginLeft: 10, flex: 1}}>
                        <Text style={{fontWeight: 'bold'}}>{t.name_ar}</Text>
                        <Text style={{fontSize: 10, color: '#666'}}>{t.category}</Text>
                    </View>
                    <View style={{flexDirection: 'row'}}>
                        <Button title="Edit" onPress={() => handleEdit(t)} size="small" variant="secondary" />
                        <Button title="X" onPress={() => handleDelete(t.id)} size="small" variant="danger" style={{marginLeft: 5}} />
                    </View>
                </View>
            </View>
        ))}
      </ScrollView>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 24, fontWeight: 'bold' },
  subTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, marginTop: 20 },
  formCard: { backgroundColor: '#fff', padding: 15, borderRadius: 10, elevation: 2 },
  itemCard: { backgroundColor: '#fff', padding: 10, borderRadius: 8, marginBottom: 10, elevation: 1 },
  row: { flexDirection: 'row', marginBottom: 10 },
  label: { fontSize: 12, color: '#666', marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 8, backgroundColor: '#f9f9f9' }
});
