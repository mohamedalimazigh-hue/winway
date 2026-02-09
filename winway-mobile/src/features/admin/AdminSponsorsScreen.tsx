import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, ScrollView, TouchableOpacity, Modal } from 'react-native';
import { Text } from '@components/Text';
import { Button } from '@components/Button';
import { Input } from '@components/Input';
import { AdminLayout } from './components/AdminLayout';
import { Ionicons } from '@expo/vector-icons';
import { getSponsorGames, saveSponsorGame, createSponsorGame, deleteSponsorGame, SponsorGame } from '@services/local/admin/sponsors';
import { LinearGradient } from 'expo-linear-gradient';

import { useNavigation } from '@react-navigation/native';

export function AdminSponsorsScreen() {
  const nav = useNavigation<any>();
  const [games, setGames] = useState<SponsorGame[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingGame, setEditingGame] = useState<SponsorGame | null>(null);
  
  // Form State
  const [name, setName] = useState('');
  const [type, setType] = useState<SponsorGame['type']>('memory');
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    loadGames();
  }, []);

  async function loadGames() {
    setLoading(true);
    const list = await getSponsorGames();
    setGames(list);
    setLoading(false);
  }

  function handleAdd() {
    setEditingGame(null);
    setName('');
    setType('memory');
    setIsActive(false);
    setModalVisible(true);
  }

  function handleEdit(game: SponsorGame) {
    setEditingGame(game);
    setName(game.name);
    setType(game.type);
    setIsActive(game.isActive);
    setModalVisible(true);
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('Error', 'Name is required');
      return;
    }

    try {
      if (editingGame) {
        // Update
        const updated = { ...editingGame, name, type, isActive };
        await saveSponsorGame(updated);
      } else {
        // Create
        const newGame = await createSponsorGame(name, type);
        // Apply active state immediately if checked
        if (isActive) {
            newGame.isActive = true;
            await saveSponsorGame(newGame);
        }
      }
      setModalVisible(false);
      loadGames();
    } catch (e) {
      Alert.alert('Error', 'Failed to save game');
    }
  }

  async function handleDelete(id: string) {
    Alert.alert('Confirm Delete', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive', 
        onPress: async () => {
          await deleteSponsorGame(id);
          loadGames();
        } 
      }
    ]);
  }

  async function togglePublish(game: SponsorGame) {
    const updated = { ...game, isActive: !game.isActive };
    await saveSponsorGame(updated);
    loadGames();
  }

  function handleContentEdit(game: SponsorGame) {
    if (game.type === 'memory') {
        nav.navigate('AdminSponsorGameEditor', { gameId: game.id });
    } else {
        Alert.alert('Info', 'Content editing not available for this type yet');
    }
  }

  return (
    <AdminLayout activeId="sponsors" title="Sponsor Games" subtitle="Manage branded mini-games">
      <View style={styles.header}>
        <Button title="+ New Game" onPress={handleAdd} />
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {games.map(game => (
          <View key={game.id} style={styles.card}>
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitle}>{game.name}</Text>
              <View style={{flexDirection: 'row', gap: 8, marginTop: 4}}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{game.type.toUpperCase()}</Text>
                  </View>
                  <View style={[styles.badge, game.isActive ? styles.badgeActive : styles.badgeInactive]}>
                    <Text style={styles.badgeText}>{game.isActive ? 'PUBLISHED' : 'HIDDEN'}</Text>
                  </View>
              </View>
            </View>
            
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => handleContentEdit(game)} style={[styles.iconBtn, {backgroundColor: '#eff6ff', borderRadius: 8}]}>
                <Ionicons name="images-outline" size={20} color="#3b82f6" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => togglePublish(game)} style={styles.iconBtn}>
                <Ionicons name={game.isActive ? "eye" : "eye-off"} size={20} color="#64748b" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleEdit(game)} style={styles.iconBtn}>
                <Ionicons name="create-outline" size={20} color="#3b82f6" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDelete(game.id)} style={styles.iconBtn}>
                <Ionicons name="trash-outline" size={20} color="#ef4444" />
              </TouchableOpacity>
            </View>
          </View>
        ))}
        {games.length === 0 && (
            <Text style={{textAlign: 'center', color: '#94a3b8', marginTop: 40}}>No sponsor games yet.</Text>
        )}
      </ScrollView>

      {/* Edit/Create Modal */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
                <Text style={styles.modalTitle}>{editingGame ? 'Edit Game' : 'New Sponsor Game'}</Text>
                
                <Text style={styles.label}>Game Name</Text>
                <Input value={name} onChangeText={setName} placeholder="e.g. Delice Memory" />

                <Text style={styles.label}>Game Type</Text>
                <View style={styles.typeRow}>
                    {(['memory', 'quiz', 'puzzle'] as const).map(t => (
                        <TouchableOpacity 
                            key={t} 
                            onPress={() => setType(t)}
                            style={[styles.typeBtn, type === t && styles.typeBtnSelected]}
                        >
                            <Text style={[styles.typeText, type === t && {color: '#fff'}]}>{t.toUpperCase()}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <View style={styles.switchRow}>
                    <Text style={styles.label}>Publish Immediately?</Text>
                    <TouchableOpacity onPress={() => setIsActive(!isActive)}>
                        <Ionicons name={isActive ? "checkbox" : "square-outline"} size={24} color={isActive ? "#22c55e" : "#94a3b8"} />
                    </TouchableOpacity>
                </View>

                <View style={styles.modalActions}>
                    <Button title="Cancel" onPress={() => setModalVisible(false)} variant="secondary" />
                    <Button title="Save" onPress={handleSave} />
                </View>
            </View>
        </View>
      </Modal>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 20 },
  list: { paddingBottom: 40 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', elevation: 2 },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, backgroundColor: '#f1f5f9' },
  badgeActive: { backgroundColor: '#dcfce7' },
  badgeInactive: { backgroundColor: '#f1f5f9' },
  badgeText: { fontSize: 10, fontWeight: 'bold', color: '#475569' },
  actions: { flexDirection: 'row', gap: 12 },
  iconBtn: { padding: 8 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 24, width: '90%', maxWidth: 500 },
  modalTitle: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, color: '#1e293b' },
  label: { fontWeight: '600', marginBottom: 8, color: '#64748b' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 24 },
  
  typeRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  typeBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#cbd5e1' },
  typeBtnSelected: { backgroundColor: '#3b82f6', borderColor: '#3b82f6' },
  typeText: { fontWeight: 'bold', color: '#64748b' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
});
