import React, {useState, useEffect} from 'react';
import {View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions} from 'react-native';
import {Text} from '@components/Text';
import {AdminLayout} from './components/AdminLayout';
import {Ionicons} from '@expo/vector-icons';
import {useRoute, useNavigation} from '@react-navigation/native';
import {getUserProfile} from '@services/api/users';
import {getUserActivity, getUserStatsFromActivity} from '@services/local/userActivity';
import {LinearGradient} from 'expo-linear-gradient';
import dayjs from 'dayjs';

const {width} = Dimensions.get('window');

// Mock Data for fallback
const MOCK_STATS = {
  totalCoins: 0,
  totalScore: 0,
  gamesPlayed: 0,
  winRate: '0%',
  rank: '-',
  activityData: [0,0,0,0,0,0,0], // Last 7 days activity
  categoryStats: [
    {name: 'Quiz', value: 0, color: '#3b82f6'},
    {name: 'Memory', value: 0, color: '#22c55e'},
    {name: 'Puzzle', value: 0, color: '#f59e0b'},
    {name: 'Music', value: 0, color: '#ec4899'},
  ]
};

export function AdminUserStatsScreen() {
  const route = useRoute<any>();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState(MOCK_STATS);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);

  const uid = route.params?.uid;

  useEffect(() => {
    loadData();
  }, [uid]);

  async function loadData() {
    setLoading(true);
    if (uid) {
      const u = await getUserProfile(uid);
      setUser(u);

      const activityStats = await getUserStatsFromActivity(uid);
      const logs = await getUserActivity(uid);
      setRecentActivity(logs.slice(0, 10)); // Top 10

      // Calculate simple activity data (last 7 days count)
      const days = Array(7).fill(0);
      logs.forEach(l => {
          const diff = dayjs().diff(dayjs(l.timestamp), 'day');
          if (diff >= 0 && diff < 7) {
              days[6 - diff]++;
          }
      });

      // Calculate category stats
      const categories: any = {};
      logs.forEach(l => {
          if (l.type === 'game_played' && l.gameId) {
             categories[l.gameId] = (categories[l.gameId] || 0) + 1;
          }
      });
      const catStats = Object.keys(categories).map((k, i) => ({
          name: k,
          value: categories[k],
          color: ['#3b82f6', '#22c55e', '#f59e0b', '#ec4899', '#8b5cf6'][i % 5]
      }));

      setStats({
          ...MOCK_STATS,
          gamesPlayed: activityStats.gamesPlayed,
          winRate: activityStats.winRate,
          activityData: days,
          categoryStats: catStats.length > 0 ? catStats : MOCK_STATS.categoryStats
      });
    }
    setLoading(false);
  }

  if (loading) {
    return (
      <AdminLayout activeId="users" showBack title="User Statistics">
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
          <ActivityIndicator size="large" color="#3b82f6" />
        </View>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout 
      activeId="users" 
      title="User Statistics" 
      subtitle={`Stats for ${user?.username || 'User'}`}
      showBack
    >
      <ScrollView contentContainerStyle={styles.container}>
        
        {/* Top Cards */}
        <View style={styles.grid}>
          <View style={styles.card}>
            <View style={[styles.iconBox, {backgroundColor: 'rgba(59, 130, 246, 0.1)'}]}>
              <Ionicons name="wallet" size={24} color="#3b82f6" />
            </View>
            <Text style={styles.cardLabel}>Total Coins</Text>
            <Text style={styles.cardValue}>{user?.coins || 0}</Text>
          </View>

          <View style={styles.card}>
            <View style={[styles.iconBox, {backgroundColor: 'rgba(34, 197, 94, 0.1)'}]}>
              <Ionicons name="trophy" size={24} color="#22c55e" />
            </View>
            <Text style={styles.cardLabel}>Total Score</Text>
            <Text style={styles.cardValue}>{user?.totalScore || 0}</Text>
          </View>

          <View style={styles.card}>
            <View style={[styles.iconBox, {backgroundColor: 'rgba(245, 158, 11, 0.1)'}]}>
              <Ionicons name="game-controller" size={24} color="#f59e0b" />
            </View>
            <Text style={styles.cardLabel}>Games Played</Text>
            <Text style={styles.cardValue}>{stats.gamesPlayed}</Text>
          </View>

          <View style={styles.card}>
            <View style={[styles.iconBox, {backgroundColor: 'rgba(236, 72, 153, 0.1)'}]}>
              <Ionicons name="trending-up" size={24} color="#ec4899" />
            </View>
            <Text style={styles.cardLabel}>Win Rate</Text>
            <Text style={styles.cardValue}>{stats.winRate}</Text>
          </View>
        </View>

        {/* Charts Section */}
        <View style={styles.chartsRow}>
          
          {/* Activity Chart (Visual) */}
          <View style={[styles.chartCard, {flex: 2}]}>
            <Text style={styles.chartTitle}>Activity (Last 7 Days)</Text>
            <View style={styles.barChart}>
              {stats.activityData.map((val, idx) => {
                 const max = Math.max(...stats.activityData, 1);
                 const h = (val / max) * 100;
                 return (
                    <View key={idx} style={styles.barWrapper}>
                    <View style={[styles.bar, {height: `${Math.max(h, 5)}%`}]}>
                        <LinearGradient
                        colors={['#3b82f6', '#60a5fa']}
                        style={{flex: 1, borderRadius: 4}}
                        />
                    </View>
                    <Text style={styles.barLabel}>{dayjs().subtract(6 - idx, 'day').format('DD/MM')}</Text>
                    </View>
                 );
              })}
            </View>
          </View>

          {/* Category Pie (Visual) */}
          <View style={[styles.chartCard, {flex: 1}]}>
            <Text style={styles.chartTitle}>Played Categories</Text>
            <View style={styles.pieContainer}>
               <View style={styles.pieCircle}>
                 <Text style={{fontSize: 24}}>📊</Text>
               </View>
               <View style={styles.legend}>
                 {stats.categoryStats.length === 0 && <Text style={{color:'#94a3b8'}}>No data</Text>}
                 {stats.categoryStats.map((cat, idx) => (
                   <View key={idx} style={styles.legendItem}>
                     <View style={[styles.dot, {backgroundColor: cat.color}]} />
                     <Text style={styles.legendText}>{cat.name} ({cat.value})</Text>
                   </View>
                 ))}
               </View>
            </View>
          </View>

        </View>

        {/* Recent History List */}
        <View style={styles.historyCard}>
          <Text style={styles.chartTitle}>Recent Activity</Text>
          {recentActivity.length === 0 ? (
              <Text style={{color: '#94a3b8', textAlign: 'center', padding: 20}}>No recent activity found.</Text>
          ) : (
            recentActivity.map((item, i) => (
                <View key={i} style={styles.historyRow}>
                <Ionicons 
                    name={item.type === 'game_played' ? 'game-controller-outline' : 'wallet-outline'} 
                    size={20} 
                    color="#64748b" 
                />
                <View style={{flex: 1, marginLeft: 10}}>
                    <Text style={{fontWeight: 'bold', color: '#334155'}}>{item.details}</Text>
                    <Text style={{fontSize: 12, color: '#94a3b8'}}>
                        {item.type} • {item.gameId || 'System'}
                    </Text>
                </View>
                <View style={{alignItems: 'flex-end'}}>
                     <Text style={{
                        fontWeight: 'bold', 
                        color: item.coinsChange > 0 ? '#22c55e' : item.coinsChange < 0 ? '#ef4444' : '#64748b'
                    }}>
                        {item.coinsChange > 0 ? '+' : ''}{item.coinsChange}
                    </Text>
                    <Text style={{color: '#94a3b8', fontSize: 10}}>
                        {dayjs(item.timestamp).format('MM-DD HH:mm')}
                    </Text>
                </View>
                </View>
            ))
          )}
        </View>

      </ScrollView>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, marginBottom: 20 },
  card: { flex: 1, minWidth: 200, backgroundColor: '#fff', padding: 20, borderRadius: 12, elevation: 2 },
  iconBox: { width: 48, height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  cardLabel: { fontSize: 14, color: '#64748b', marginBottom: 4 },
  cardValue: { fontSize: 24, fontWeight: 'bold', color: '#1e293b' },

  chartsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, marginBottom: 20 },
  chartCard: { backgroundColor: '#fff', padding: 20, borderRadius: 12, elevation: 2, minWidth: 300 },
  chartTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 20 },
  
  barChart: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 200, paddingBottom: 20 },
  barWrapper: { alignItems: 'center', flex: 1 },
  bar: { width: 20, backgroundColor: '#e2e8f0', borderRadius: 4, overflow: 'hidden' },
  barLabel: { fontSize: 12, color: '#94a3b8', marginTop: 8 },

  pieContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  pieCircle: { width: 120, height: 120, borderRadius: 60, borderWidth: 20, borderColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
  legend: { gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  legendText: { color: '#64748b', fontWeight: '600' },

  historyCard: { backgroundColor: '#fff', padding: 20, borderRadius: 12, elevation: 2 },
  historyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
});
