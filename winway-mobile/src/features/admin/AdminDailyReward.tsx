import React, {useState, useEffect} from 'react';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {Input} from '@components/Input';
import {View, StyleSheet, Alert, TouchableOpacity, ScrollView, ActivityIndicator} from 'react-native';
import {AdminLayout} from './components/AdminLayout';
import {getWithdrawals, updateWithdrawalStatus, WithdrawalRequest} from '@services/local/admin/withdrawals';
import {Ionicons} from '@expo/vector-icons';

export function AdminDailyReward() {
  const [activeTab, setActiveTab] = useState<'config' | 'withdrawals'>('withdrawals');
  
  // Config State
  const [amount, setAmount] = useState('50');
  const [streakBonus, setStreakBonus] = useState('10');

  // Withdrawals State
  const [requests, setRequests] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeTab === 'withdrawals') {
      loadRequests();
    }
  }, [activeTab]);

  async function loadRequests() {
    setLoading(true);
    const data = await getWithdrawals();
    // Sort pending first, then by date
    const sorted = data.sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (a.status !== 'pending' && b.status === 'pending') return 1;
        return b.createdAt - a.createdAt;
    });
    setRequests(sorted);
    setLoading(false);
  }

  async function handleStatus(id: string, status: 'approved' | 'rejected') {
    Alert.alert(
        status === 'approved' ? 'Approve Request' : 'Reject Request',
        'Are you sure?',
        [
            {text: 'Cancel', style: 'cancel'},
            {
                text: 'Confirm', 
                style: status === 'rejected' ? 'destructive' : 'default',
                onPress: async () => {
                    await updateWithdrawalStatus(id, status);
                    loadRequests();
                }
            }
        ]
    );
  }

  async function saveConfig() {
    try {
      Alert.alert('Success', 'Configuration saved to Server (Mock)');
    } catch (e) {
      Alert.alert('Error', 'Failed to save');
    }
  }

  function formatDate(ts: number) {
      return new Date(ts).toLocaleDateString() + ' ' + new Date(ts).toLocaleTimeString();
  }

  return (
    <AdminLayout activeId="rewards" title="Rewards Management" subtitle="Daily Config & Withdrawals">
      
      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity 
            style={[styles.tab, activeTab === 'withdrawals' && styles.activeTab]} 
            onPress={() => setActiveTab('withdrawals')}
        >
            <Text style={[styles.tabText, activeTab === 'withdrawals' && styles.activeTabText]}>Withdrawal Requests</Text>
        </TouchableOpacity>
        <TouchableOpacity 
            style={[styles.tab, activeTab === 'config' && styles.activeTab]} 
            onPress={() => setActiveTab('config')}
        >
            <Text style={[styles.tabText, activeTab === 'config' && styles.activeTabText]}>Daily Bonus Config</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {activeTab === 'config' ? (
          <View style={styles.form}>
            <Text style={styles.label}>Base Coin Amount:</Text>
            <Input value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder="e.g. 50" />

            <Text style={styles.label}>Streak Bonus (per day):</Text>
            <Input value={streakBonus} onChangeText={setStreakBonus} keyboardType="numeric" placeholder="e.g. 10" />

            <Button title="Save Changes" onPress={saveConfig} style={{marginTop: 20}} />
          </View>
      ) : (
          <View style={styles.tableCard}>
              <View style={styles.thead}>
                  <Text style={[styles.th, {width: 150}]}>User</Text>
                  <Text style={[styles.th, {width: 100}]}>Amount</Text>
                  <Text style={[styles.th, {width: 100}]}>Method</Text>
                  <Text style={[styles.th, {flex: 1}]}>Details</Text>
                  <Text style={[styles.th, {width: 100}]}>Status</Text>
                  <Text style={[styles.th, {width: 150}]}>Date</Text>
                  <Text style={[styles.th, {width: 140}]}>Actions</Text>
              </View>

              <ScrollView>
                  {loading ? (
                      <ActivityIndicator size="large" color="#3b82f6" style={{margin: 20}} />
                  ) : (
                      requests.map(req => (
                          <View key={req.id} style={styles.tr}>
                              <Text style={[styles.td, {width: 150, fontWeight: 'bold'}]}>{req.userName}</Text>
                              <Text style={[styles.td, {width: 100, color: '#f59e0b', fontWeight: 'bold'}]}>{req.amount} DT</Text>
                              <Text style={[styles.td, {width: 100}]}>{req.method}</Text>
                              <Text style={[styles.td, {flex: 1, fontSize: 12, color: '#64748b'}]}>{req.details}</Text>
                              
                              <View style={[styles.cell, {width: 100}]}>
                                  <View style={[
                                      styles.badge, 
                                      req.status === 'approved' ? {backgroundColor: '#22c55e'} : 
                                      req.status === 'rejected' ? {backgroundColor: '#ef4444'} : 
                                      {backgroundColor: '#f59e0b'}
                                  ]}>
                                      <Text style={styles.badgeText}>{req.status.toUpperCase()}</Text>
                                  </View>
                              </View>

                              <Text style={[styles.td, {width: 150, fontSize: 12}]}>{formatDate(req.createdAt)}</Text>
                              
                              <View style={[styles.cell, {width: 140, flexDirection: 'row', gap: 8}]}>
                                  {req.status === 'pending' && (
                                      <>
                                        <TouchableOpacity onPress={() => handleStatus(req.id, 'approved')} style={[styles.actionBtn, {backgroundColor: '#22c55e'}]}>
                                            <Ionicons name="checkmark" size={16} color="#fff" />
                                        </TouchableOpacity>
                                        <TouchableOpacity onPress={() => handleStatus(req.id, 'rejected')} style={[styles.actionBtn, {backgroundColor: '#ef4444'}]}>
                                            <Ionicons name="close" size={16} color="#fff" />
                                        </TouchableOpacity>
                                      </>
                                  )}
                              </View>
                          </View>
                      ))
                  )}
                  {requests.length === 0 && !loading && (
                      <Text style={{textAlign: 'center', margin: 20, color: '#94a3b8'}}>No withdrawal requests yet.</Text>
                  )}
              </ScrollView>
          </View>
      )}

    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  form: {backgroundColor: '#fff', padding: 24, borderRadius: 16, elevation: 2, maxWidth: 600},
  label: {fontWeight: '600', marginBottom: 8, marginTop: 12, color: '#334155'},
  
  tabs: {flexDirection: 'row', marginBottom: 20, backgroundColor: '#e2e8f0', padding: 4, borderRadius: 12, alignSelf: 'flex-start'},
  tab: {paddingVertical: 8, paddingHorizontal: 20, borderRadius: 8},
  activeTab: {backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 2, elevation: 1},
  tabText: {fontWeight: '600', color: '#64748b'},
  activeTabText: {color: '#0f172a'},

  tableCard: { backgroundColor: '#fff', borderRadius: 12, overflow: 'hidden', elevation: 2, flex: 1 },
  thead: { flexDirection: 'row', backgroundColor: '#f8fafc', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingVertical: 12, paddingHorizontal: 16 },
  th: { fontWeight: 'bold', color: '#64748b', fontSize: 13 },
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingVertical: 16, paddingHorizontal: 16, alignItems: 'center' },
  td: { fontSize: 13, color: '#334155' },
  cell: {},
  
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, alignSelf: 'flex-start' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  
  actionBtn: { width: 32, height: 32, borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
});
