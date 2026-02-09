import React, {useState, useEffect} from 'react';
import {View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator} from 'react-native';
import {Text} from '@components/Text';
import {Input} from '@components/Input';
import {AdminLayout} from './components/AdminLayout';
import {Ionicons} from '@expo/vector-icons';
import {useRoute, useNavigation} from '@react-navigation/native';
import {getUserProfile} from '@services/api/users';
import {getUserActivity, ActivityLog} from '@services/local/userActivity';
import dayjs from 'dayjs';

export function AdminActivityTracker() {
  const route = useRoute<any>();
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [userName, setUserName] = useState('');
  const [search, setSearch] = useState('');
  
  const uid = route.params?.uid;

  useEffect(() => {
    loadData();
  }, [uid]);

  async function loadData() {
    setLoading(true);
    if (uid) {
      const user = await getUserProfile(uid);
      setUserName(user?.username || 'Unknown User');
      const logs = await getUserActivity(uid);
      setActivities(logs);
    }
    setLoading(false);
  }

  return (
    <AdminLayout 
      activeId="users" 
      title="Activity Tracker" 
      subtitle={`Tracking for ${userName}`}
      showBack
    >
      <View style={styles.container}>
        {/* Header Actions */}
        <View style={styles.topBar}>
          <View style={styles.searchBox}>
            <Input 
              placeholder="Search details..." 
              value={search} 
              onChangeText={setSearch}
              style={{backgroundColor: '#fff', borderColor: '#e2e8f0'}}
            />
          </View>
          <View style={styles.topActions}>
             <TouchableOpacity style={styles.refreshBtn} onPress={loadData}>
               <Ionicons name="refresh" size={20} color="#fff" />
             </TouchableOpacity>
          </View>
        </View>

        {/* Table */}
        <ScrollView horizontal contentContainerStyle={{minWidth: '100%'}}>
          <View style={styles.table}>
            {/* Table Head */}
            <View style={styles.thead}>
              <Text style={[styles.th, {width: 150}]}>Type</Text>
              <Text style={[styles.th, {width: 300}]}>Details</Text>
              <Text style={[styles.th, {width: 100}]}>Coins</Text>
              <Text style={[styles.th, {width: 180}]}>Date</Text>
            </View>

            {/* Table Body */}
            {loading ? (
              <ActivityIndicator size="large" color="#3b82f6" style={{margin: 40}} />
            ) : activities.length === 0 ? (
                <View style={{padding: 40, alignItems: 'center'}}>
                    <Text style={{color: '#94a3b8'}}>No activity recorded yet.</Text>
                </View>
            ) : (
              activities
                .filter(a => a.details.toLowerCase().includes(search.toLowerCase()))
                .map((item) => (
                <View key={item.id} style={styles.tr}>
                  <Text style={[styles.td, {width: 150, color: '#64748b'}]}>{item.type}</Text>
                  <Text style={[styles.td, {width: 300, fontWeight: '500'}]}>{item.details}</Text>
                  
                  <View style={[styles.cell, {width: 100}]}>
                      <Text style={{
                          fontWeight: 'bold', 
                          color: item.coinsChange > 0 ? '#22c55e' : item.coinsChange < 0 ? '#ef4444' : '#94a3b8'
                      }}>
                          {item.coinsChange > 0 ? '+' : ''}{item.coinsChange}
                      </Text>
                  </View>

                  <Text style={[styles.td, {width: 180, fontSize: 12}]}>
                      {dayjs(item.timestamp).format('YYYY-MM-DD HH:mm')}
                  </Text>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      </View>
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
  thead: { flexDirection: 'row', backgroundColor: '#f8fafc', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingVertical: 16, paddingHorizontal: 16 },
  th: { fontWeight: 'bold', color: '#64748b', fontSize: 14 },
  
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingVertical: 16, paddingHorizontal: 16, alignItems: 'center', height: 60 },
  td: { fontSize: 14 },
  cell: {},

  pagination: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20 },
  pageBtn: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center', borderRadius: 4, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0' },
  pageActive: { backgroundColor: '#f43f5e', borderColor: '#f43f5e' },
});
