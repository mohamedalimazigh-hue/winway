import React, {useState, useEffect} from 'react';
import {Text} from '@components/Text';
import {Input} from '@components/Input';
import {View, StyleSheet, Alert, ActivityIndicator, ScrollView, TouchableOpacity, Image, Modal} from 'react-native';
import {getAllUsers, searchUsers, upsertUserProfile, UserProfile} from '@services/api/users';
import {getCurrentUid} from '@services/local/functions';
import {AdminLayout} from './components/AdminLayout';
import {Ionicons} from '@expo/vector-icons';
import {LinearGradient} from 'expo-linear-gradient';
import {useNavigation} from '@react-navigation/native';

export function AdminUsersScreen() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [currentAdminUid, setCurrentAdminUid] = useState<string | null>(null);

  // Edit Modal State
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editForm, setEditForm] = useState({ coins: '0', mobile: '', status: 'active' });

  const nav = useNavigation<any>();

  useEffect(() => {
    loadUsers();
    getCurrentUid().then(setCurrentAdminUid);
  }, []);

  async function loadUsers() {
    setLoading(true);
    try {
      const data = await getAllUsers();
      setUsers(data);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(text: string) {
    setSearch(text);
    if (!text.trim()) {
      loadUsers();
      return;
    }
    setLoading(true);
    try {
      const data = await searchUsers(text);
      setUsers(data);
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  function formatDate(ts: any) {
    if (!ts) return '-';
    const d = new Date(ts);
    return d.toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  function openEdit(user: UserProfile) {
    setEditingUser(user);
    const u: any = user;
    setEditForm({
      coins: String(user.coins || 0),
      mobile: u.mobile || '',
      status: u.status || 'active'
    });
    setEditModalVisible(true);
  }

  async function saveEdit() {
    if (!editingUser) return;
    try {
      await upsertUserProfile({
        uid: editingUser.uid,
        coins: parseInt(editForm.coins) || 0,
      });
      setEditModalVisible(false);
      loadUsers();
      Alert.alert('Success', 'User updated');
    } catch (e) {
      Alert.alert('Error', 'Failed to update user');
    }
  }

  return (
    <AdminLayout activeId="users" title="Users Details" subtitle="View / Update">
      <View style={styles.container}>
        {/* Header Actions */}
        <View style={styles.topBar}>
          <View style={styles.searchBox}>
            <Input 
              placeholder="Search..." 
              value={search} 
              onChangeText={handleSearch}
              style={{backgroundColor: '#fff', borderColor: '#e2e8f0'}}
            />
          </View>
          <View style={styles.topActions}>
             <TouchableOpacity style={styles.refreshBtn} onPress={loadUsers}>
               <Ionicons name="refresh" size={20} color="#fff" />
             </TouchableOpacity>
             <TouchableOpacity style={styles.exportBtn}>
               <Ionicons name="download-outline" size={20} color="#fff" />
             </TouchableOpacity>
          </View>
        </View>

        {/* Table */}
        <ScrollView horizontal contentContainerStyle={{minWidth: '100%'}}>
          <View style={styles.table}>
            {/* Table Head */}
            <View style={styles.thead}>
              <Text style={[styles.th, {width: 60}]}>ID</Text>
              <Text style={[styles.th, {width: 80}]}>Profile</Text>
              <Text style={[styles.th, {width: 150}]}>Name</Text>
              <Text style={[styles.th, {width: 200}]}>Email</Text>
              <Text style={[styles.th, {width: 120}]}>Mobile</Text>
              <Text style={[styles.th, {width: 60}]}>Type</Text>
              <Text style={[styles.th, {width: 80}]}>Coins</Text>
              <Text style={[styles.th, {width: 100}]}>Status</Text>
              <Text style={[styles.th, {width: 180}]}>Register Date</Text>
              <Text style={[styles.th, {width: 200}]}>Operate</Text>
            </View>

            {/* Table Body */}
            {loading ? (
              <ActivityIndicator size="large" color="#3b82f6" style={{margin: 40}} />
            ) : (
              users.map((user, index) => {
                const loginType: any = (user as any).loginType;
                const status: any = (user as any).status || 'active';
                const isMe = user.uid === currentAdminUid;
                return (
                  <View key={user.uid} style={styles.tr}>
                    <Text style={[styles.td, {width: 60, color: '#64748b'}]}>#{index + 1}</Text>
                    
                    <View style={[styles.cell, {width: 80, justifyContent: 'center'}]}>
                      {user.avatar ? (
                        <Image source={{uri: user.avatar}} style={styles.avatar} />
                      ) : (
                        <View style={[styles.avatar, styles.avatarPlaceholder]}>
                          <Text style={{color: '#fff', fontWeight: 'bold'}}>{user.username.charAt(0).toUpperCase()}</Text>
                        </View>
                      )}
                    </View>

                    <View style={[styles.cell, {width: 150}]}>
                      <Text style={styles.userName}>{user.username}</Text>
                      {isMe && <Text style={{fontSize: 10, color: '#3b82f6'}}>(You)</Text>}
                    </View>

                    <Text style={[styles.td, {width: 200, fontSize: 13}]}>{(user as any).email || user.uid.substring(0, 15) + '...'}</Text>
                    
                    <Text style={[styles.td, {width: 120, fontSize: 13}]}>{(user as any).mobile || 'XXX-XX-XXXX'}</Text>
                    
                    <View style={[styles.cell, {width: 60, justifyContent: 'center'}]}>
                      <View style={[styles.typeIcon, loginType === 'google' ? {backgroundColor: '#db4437'} : loginType === 'apple' ? {backgroundColor: '#000'} : {backgroundColor: '#3b82f6'}]}>
                         <Ionicons name={loginType === 'apple' ? 'logo-apple' : loginType === 'google' ? 'logo-google' : 'mail'} size={14} color="#fff" />
                      </View>
                    </View>

                    <Text style={[styles.td, {width: 80, fontWeight: 'bold', color: '#f59e0b'}]}>{user.coins}</Text>

                    <View style={[styles.cell, {width: 100}]}>
                        <View style={[styles.statusBadge, status === 'banned' ? {backgroundColor: '#ef4444'} : {backgroundColor: '#22c55e'}]}>
                            <Text style={styles.statusText}>{status === 'banned' ? 'Banned' : 'Active'}</Text>
                        </View>
                    </View>

                    <Text style={[styles.td, {width: 180, fontSize: 12}]}>{formatDate((user as any).createdAt)}</Text>

                    <View style={[styles.cell, {width: 200, flexDirection: 'row', gap: 6}]}>
                        <TouchableOpacity style={[styles.opBtn, {backgroundColor: '#f43f5e'}]} onPress={() => openEdit(user)}>
                            <Ionicons name="create-outline" size={16} color="#fff" />
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.opBtn, {backgroundColor: '#22c55e'}]}>
                            <Ionicons name="grid-outline" size={16} color="#fff" />
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={[styles.opBtn, {backgroundColor: '#3b82f6'}]}
                            onPress={() => nav.navigate('AdminActivityTracker', {uid: user.uid})}
                        >
                            <Ionicons name="pie-chart-outline" size={16} color="#fff" />
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={[styles.opBtn, {backgroundColor: '#f59e0b'}]}
                            onPress={() => nav.navigate('AdminUserStatsScreen', {uid: user.uid})}
                        >
                            <Ionicons name="bar-chart-outline" size={16} color="#fff" />
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.opBtn, {backgroundColor: '#0ea5e9'}]}>
                            <Ionicons name="layers-outline" size={16} color="#fff" />
                        </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      </View>

      {/* Edit Modal */}
      <Modal visible={editModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
                <Text style={styles.modalTitle}>Edit User</Text>
                
                <Text style={styles.label}>Coins</Text>
                <Input value={editForm.coins} onChangeText={t => setEditForm({...editForm, coins: t})} keyboardType="numeric" />

                <Text style={styles.label}>Mobile</Text>
                <Input value={editForm.mobile} onChangeText={t => setEditForm({...editForm, mobile: t})} placeholder="Phone number" />

                <Text style={styles.label}>Status</Text>
                <View style={{flexDirection: 'row', gap: 10, marginBottom: 20}}>
                    <TouchableOpacity 
                        onPress={() => setEditForm({...editForm, status: 'active'})}
                        style={[styles.statusOption, editForm.status === 'active' && {backgroundColor: '#22c55e', borderColor: '#22c55e'}]}
                    >
                        <Text style={[styles.statusOptionText, editForm.status === 'active' && {color: '#fff'}]}>Active</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                        onPress={() => setEditForm({...editForm, status: 'banned'})}
                        style={[styles.statusOption, editForm.status === 'banned' && {backgroundColor: '#ef4444', borderColor: '#ef4444'}]}
                    >
                        <Text style={[styles.statusOptionText, editForm.status === 'banned' && {color: '#fff'}]}>Banned</Text>
                    </TouchableOpacity>
                </View>

                <View style={{flexDirection: 'row', justifyContent: 'flex-end', gap: 10}}>
                    <TouchableOpacity onPress={() => setEditModalVisible(false)} style={[styles.modalBtn, {backgroundColor: '#94a3b8'}]}>
                        <Text style={{color: '#fff'}}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={saveEdit} style={[styles.modalBtn, {backgroundColor: '#3b82f6'}]}>
                        <Text style={{color: '#fff'}}>Save</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
      </Modal>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginBottom: 20, gap: 10 },
  searchBox: { width: 300 },
  topActions: { flexDirection: 'row', gap: 8 },
  refreshBtn: { width: 40, height: 40, backgroundColor: '#f43f5e', borderRadius: 4, justifyContent: 'center', alignItems: 'center' },
  exportBtn: { width: 40, height: 40, backgroundColor: '#f43f5e', borderRadius: 4, justifyContent: 'center', alignItems: 'center' },
  
  table: { backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden', elevation: 2 },
  thead: { flexDirection: 'row', backgroundColor: '#f8fafc', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingVertical: 12, paddingHorizontal: 16 },
  th: { fontWeight: 'bold', color: '#64748b', fontSize: 14 },
  
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center', height: 60 },
  td: { color: '#334155', fontSize: 14 },
  cell: {},
  
  avatar: { width: 36, height: 36, borderRadius: 4 },
  avatarPlaceholder: { backgroundColor: '#3b82f6', justifyContent: 'center', alignItems: 'center' },
  userName: { fontWeight: '600', color: '#334155' },
  
  typeIcon: { width: 24, height: 24, borderRadius: 4, justifyContent: 'center', alignItems: 'center' },
  
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  statusText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  
  opBtn: { width: 28, height: 28, borderRadius: 4, justifyContent: 'center', alignItems: 'center' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { backgroundColor: '#fff', borderRadius: 12, padding: 24, width: 400 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
  label: { fontSize: 14, color: '#64748b', marginBottom: 6 },
  statusOption: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 6, borderWidth: 1, borderColor: '#e2e8f0' },
  statusOptionText: { fontWeight: 'bold', color: '#64748b' },
  modalBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 6 },
});
