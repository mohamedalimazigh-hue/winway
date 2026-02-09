import React, {useState, useEffect} from 'react';
import {View, StyleSheet, ScrollView, TouchableOpacity, Alert, Image, ActivityIndicator} from 'react-native';
import {Text} from '@components/Text';
import {Input} from '@components/Input';
import {Button} from '@components/Button';
import {AdminLayout} from './components/AdminLayout';
import {Ionicons} from '@expo/vector-icons';
import {getAllUsers, searchUsers, UserProfile} from '@services/api/users';
import {sendNotification} from '@services/local/notifications';
import {Picker} from '@react-native-picker/picker';

export function AdminNotificationsScreen() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  // Form State
  const [targetType, setTargetType] = useState<'all' | 'selected'>('all');
  const [notifType, setNotifType] = useState('info');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [includeImage, setIncludeImage] = useState(false);

  useEffect(() => {
    loadUsers();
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

  function toggleSelectUser(uid: string) {
    if (selectedUsers.includes(uid)) {
      setSelectedUsers(prev => prev.filter(id => id !== uid));
    } else {
      setSelectedUsers(prev => [...prev, uid]);
    }
  }

  function toggleSelectAll() {
    if (selectAll) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(users.map(u => u.uid));
    }
    setSelectAll(!selectAll);
  }

  async function handleSend() {
    if (!title.trim() || !message.trim()) {
      return Alert.alert('Error', 'Title and Message are required');
    }

    if (targetType === 'selected' && selectedUsers.length === 0) {
        return Alert.alert('Error', 'Please select at least one user');
    }

    const recipients = targetType === 'all' ? 'All Users' : `${selectedUsers.length} Selected Users`;
    
    Alert.alert(
      'Confirm Send',
      `Send notification to ${recipients}?\n\nTitle: ${title}`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Send',
          onPress: async () => {
            try {
                if (targetType === 'all') {
                    // Send global notification (null target)
                    await sendNotification(title, message, null, notifType as any);
                } else {
                    // Send to each selected user
                    // In a real backend this would be a batch job. Here we loop.
                    for (const uid of selectedUsers) {
                        await sendNotification(title, message, uid, notifType as any);
                    }
                }
                Alert.alert('Success', 'Notification sent successfully!');
                setTitle('');
                setMessage('');
                setSelectedUsers([]);
                setSelectAll(false);
            } catch (e) {
                Alert.alert('Error', 'Failed to send notification');
            }
          }
        }
      ]
    );
  }

  return (
    <AdminLayout activeId="notifications" title="Send Notifications to Users" subtitle="To all or selected">
      <View style={styles.container}>
        
        {/* Left Column: Form */}
        <View style={styles.formColumn}>
          <View style={styles.card}>
            
            <Text style={styles.label}>Select Users</Text>
            <View style={styles.pickerContainer}>
                <Picker
                    selectedValue={targetType}
                    onValueChange={(itemValue) => setTargetType(itemValue)}
                    style={styles.picker}
                >
                    <Picker.Item label="All" value="all" />
                    <Picker.Item label="Selected Only" value="selected" />
                </Picker>
            </View>

            <Text style={styles.label}>Type *</Text>
            <View style={styles.pickerContainer}>
                <Picker
                    selectedValue={notifType}
                    onValueChange={(itemValue) => setNotifType(itemValue)}
                    style={styles.picker}
                >
                    <Picker.Item label="Default" value="Default" />
                    <Picker.Item label="Alert" value="Alert" />
                    <Picker.Item label="Promo" value="Promo" />
                </Picker>
            </View>

            <Text style={styles.label}>Title *</Text>
            <Input value={title} onChangeText={setTitle} placeholder="Notification Title" />

            <Text style={styles.label}>Message *</Text>
            <Input 
                value={message} 
                onChangeText={setMessage} 
                placeholder="Type your message here..." 
                multiline 
                numberOfLines={4}
                style={{height: 100, textAlignVertical: 'top'}} 
            />

            <TouchableOpacity 
                style={styles.checkboxRow} 
                onPress={() => setIncludeImage(!includeImage)}
            >
                <Ionicons name={includeImage ? "checkbox" : "square-outline"} size={24} color={includeImage ? "#3b82f6" : "#94a3b8"} />
                <Text style={{marginLeft: 8, color: '#64748b'}}>Include Image</Text>
            </TouchableOpacity>

            <View style={{alignItems: 'flex-end', marginTop: 20}}>
                <Button title="Submit" onPress={handleSend} style={{backgroundColor: '#f43f5e', paddingHorizontal: 30}} />
            </View>

          </View>
        </View>

        {/* Right Column: User List */}
        <View style={styles.listColumn}>
            <View style={styles.listHeader}>
                <Button title="Get Selected Users" size="small" style={{backgroundColor: '#f43f5e'}} onPress={() => Alert.alert('Selected', `${selectedUsers.length} users`)} />
                <View style={{flex: 1}} />
                <Input 
                    placeholder="Search" 
                    value={search} 
                    onChangeText={handleSearch} 
                    style={{width: 200, height: 40, backgroundColor: '#fff'}} 
                />
                <TouchableOpacity style={styles.refreshBtn} onPress={loadUsers}>
                    <Ionicons name="refresh" size={20} color="#fff" />
                </TouchableOpacity>
            </View>

            <View style={styles.tableCard}>
                <View style={styles.thead}>
                    <TouchableOpacity onPress={toggleSelectAll} style={{width: 40, alignItems: 'center'}}>
                        <Ionicons name={selectAll ? "checkbox" : "square-outline"} size={20} color="#64748b" />
                    </TouchableOpacity>
                    <Text style={[styles.th, {width: 60}]}>ID</Text>
                    <Text style={[styles.th, {flex: 1}]}>Name</Text>
                    <Text style={[styles.th, {flex: 1}]}>Email</Text>
                    <Text style={[styles.th, {width: 80}]}>Status</Text>
                </View>

                <ScrollView style={{maxHeight: 500}}>
                    {loading ? (
                        <ActivityIndicator size="large" color="#3b82f6" style={{margin: 20}} />
                    ) : (
                        users.map((user, idx) => (
                            <View key={user.uid} style={styles.tr}>
                                <TouchableOpacity onPress={() => toggleSelectUser(user.uid)} style={{width: 40, alignItems: 'center'}}>
                                    <Ionicons 
                                        name={selectedUsers.includes(user.uid) ? "checkbox" : "square-outline"} 
                                        size={20} 
                                        color={selectedUsers.includes(user.uid) ? "#3b82f6" : "#cbd5e1"} 
                                    />
                                </TouchableOpacity>
                                <Text style={[styles.td, {width: 60, color: '#64748b'}]}>#{idx + 1}</Text>
                                <Text style={[styles.td, {flex: 1, color: '#334155'}]}>{user.username}</Text>
                                <Text style={[styles.td, {flex: 1, fontSize: 12, color: '#64748b'}]}>{(user as any).email || '-'}</Text>
                                <View style={[styles.statusBadge, ((user as any).status === 'banned') ? {backgroundColor: '#ef4444'} : {backgroundColor: '#22c55e'}]}>
                                    <Text style={styles.statusText}>{((user as any).status === 'banned') ? 'Banned' : 'Active'}</Text>
                                </View>
                            </View>
                        ))
                    )}
                </ScrollView>
                
                <View style={styles.pagination}>
                    <Text style={{color: '#64748b', fontSize: 12}}>Showing {users.length} rows</Text>
                    <View style={{flexDirection: 'row', gap: 4}}>
                        <View style={[styles.pageBtn, styles.pageActive]}><Text style={{color:'#fff'}}>1</Text></View>
                        <View style={styles.pageBtn}><Text>2</Text></View>
                        <View style={styles.pageBtn}><Text>3</Text></View>
                    </View>
                </View>
            </View>
        </View>

      </View>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, flexDirection: 'row', gap: 20, flexWrap: 'wrap' },
  formColumn: { flex: 1, minWidth: 350 },
  listColumn: { flex: 1.5, minWidth: 450 },
  
  card: { backgroundColor: '#fff', borderRadius: 8, padding: 20, elevation: 2 },
  label: { fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 8, marginTop: 16 },
  pickerContainer: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, overflow: 'hidden', backgroundColor: '#fff' },
  picker: { height: 50, width: '100%' },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },

  listHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  refreshBtn: { width: 40, height: 40, backgroundColor: '#f43f5e', borderRadius: 4, justifyContent: 'center', alignItems: 'center' },
  
  tableCard: { backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden', elevation: 2 },
  thead: { flexDirection: 'row', backgroundColor: '#f8fafc', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingVertical: 12, alignItems: 'center' },
  th: { fontWeight: 'bold', color: '#64748b', fontSize: 13, paddingHorizontal: 8 },
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingVertical: 12, alignItems: 'center', height: 50 },
  td: { fontSize: 13, paddingHorizontal: 8 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12, marginRight: 16 },
  statusText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },

  pagination: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  pageBtn: { width: 28, height: 28, justifyContent: 'center', alignItems: 'center', borderRadius: 4, borderWidth: 1, borderColor: '#e2e8f0' },
  pageActive: { backgroundColor: '#f43f5e', borderColor: '#f43f5e' },
});
