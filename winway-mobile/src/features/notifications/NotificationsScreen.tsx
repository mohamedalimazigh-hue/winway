import React, {useEffect, useState} from 'react';
import {View, StyleSheet, ScrollView, TouchableOpacity, RefreshControl} from 'react-native';
import {Screen} from '@components/Screen';
import {Text} from '@components/Text';
import {Ionicons} from '@expo/vector-icons';
import {useNavigation} from '@react-navigation/native';
import {useSelector} from 'react-redux';
import {RootState} from '@app/store';
import {getUserNotifications, markNotificationRead, Notification, deleteNotification} from '@services/local/notifications';
import {LinearGradient} from 'expo-linear-gradient';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
dayjs.extend(relativeTime);

export function NotificationsScreen() {
  const nav = useNavigation();
  const uid = useSelector((s: RootState) => s.auth.uid)!;
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    const data = await getUserNotifications(uid);
    // Sort by date desc
    const sorted = data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    setNotifs(sorted);
    setLoading(false);
  }

  async function handlePress(item: Notification) {
    if (!item.read) {
      await markNotificationRead(uid, item.id);
      loadData(); // refresh UI
    }
    // If we have deep linking logic later, handle it here
  }

  async function handleDelete(id: string) {
      await deleteNotification(id);
      loadData();
  }

  return (
    <Screen>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <TouchableOpacity onPress={loadData}>
            <Ionicons name="refresh" size={24} color="#1e293b" />
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} />}
      >
        {notifs.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="notifications-off-outline" size={64} color="#cbd5e1" />
            <Text style={{marginTop: 20, color: '#94a3b8'}}>No notifications yet</Text>
          </View>
        ) : (
          notifs.map(item => (
            <TouchableOpacity 
                key={item.id} 
                style={[styles.card, !item.read && styles.unreadCard]}
                onPress={() => handlePress(item)}
            >
              <View style={[styles.iconBox, {backgroundColor: getIconColor(item.type)}]}>
                <Ionicons name={getIconName(item.type)} size={24} color="#fff" />
              </View>
              <View style={{flex: 1}}>
                <View style={{flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4}}>
                    <Text style={[styles.title, !item.read && {fontWeight: 'bold', color: '#0f172a'}]}>{item.title}</Text>
                    {!item.read && <View style={styles.dot} />}
                </View>
                <Text style={styles.msg}>{item.message}</Text>
                <Text style={styles.date}>{dayjs(item.createdAt).fromNow()}</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

function getIconColor(type: string) {
    switch (type) {
        case 'reward': return '#22c55e';
        case 'alert': return '#ef4444';
        case 'system': return '#3b82f6';
        default: return '#64748b';
    }
}

function getIconName(type: string): any {
    switch (type) {
        case 'reward': return 'gift';
        case 'alert': return 'warning';
        case 'system': return 'settings';
        default: return 'information-circle';
    }
}

const styles = StyleSheet.create({
  header: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f1f5f9'},
  headerTitle: {fontSize: 18, fontWeight: 'bold', color: '#1e293b'},
  backBtn: {padding: 8},
  list: {padding: 20},
  emptyState: {alignItems: 'center', marginTop: 100},
  card: {
      flexDirection: 'row', backgroundColor: '#fff', padding: 16, borderRadius: 16, marginBottom: 12,
      borderWidth: 1, borderColor: '#f1f5f9', alignItems: 'flex-start', gap: 16,
      elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, shadowOffset: {width:0, height:2}
  },
  unreadCard: {
      backgroundColor: '#f0f9ff', borderColor: '#bae6fd'
  },
  iconBox: {width: 48, height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center'},
  title: {fontSize: 16, color: '#334155', marginBottom: 2},
  msg: {fontSize: 14, color: '#64748b', lineHeight: 20},
  date: {fontSize: 12, color: '#94a3b8', marginTop: 8},
  dot: {width: 8, height: 8, borderRadius: 4, backgroundColor: '#3b82f6'}
});
