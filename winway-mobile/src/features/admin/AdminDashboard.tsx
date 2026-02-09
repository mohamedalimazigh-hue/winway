import React, {useEffect, useState, useCallback} from 'react';
import {Screen} from '@components/Screen';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {View, StyleSheet, ActivityIndicator} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useNavigation} from '@react-navigation/native';
import {AdminLayout} from './components/AdminLayout';
import {StatCard} from './components/StatCard';
import {getThemes} from '@services/local/admin/themes';
import {getAllUsers, getUserProfile} from '@services/local/users';
import {getCurrentUid} from '@services/local/functions';

export function AdminDashboard() {
  const nav = useNavigation<any>();

  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [role, setRole] = useState<'user' | 'admin' | 'super_admin'>('user');
  const [liveEnabled, setLiveEnabled] = useState<boolean>(false);

  // Stats
  const [stats, setStats] = useState({
    users: 0,
    themes: 0,
    questions: 1909, // Mock for now
    online: 5, // Mock
  });

  const checkAdmin = useCallback(async () => {
    try {
      const uid = await getCurrentUid();
      if (!uid) {throw new Error('Not logged in');}
      const me = await getUserProfile(uid);
      const userRole = me?.role || 'user';
      if (userRole === 'admin' || userRole === 'super_admin') {
        setAuthorized(true);
        setRole(userRole);
      } else {
        nav.replace('AdminLogin');
      }
    } catch {
      nav.replace('AdminLogin');
    } finally {
      setLoading(false);
    }
  }, [nav]);

  const loadStats = useCallback(async () => {
    try {
      const themes = await getThemes();
      const users = await getAllUsers();
      setStats(prev => ({
        ...prev,
        themes: themes.length,
        users: users.length,
      }));
      const flag = await AsyncStorage.getItem('show_live_event');
      setLiveEnabled(flag === '1');
    } catch (e) {
      console.log('Failed to load stats', e);
    }
  }, []);

  useEffect(() => {
    checkAdmin();
    loadStats();
  }, [checkAdmin, loadStats]);



  if (loading) {
    return (
      <Screen>
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
          <ActivityIndicator size="large" color="#0000ff" />
          <Text>Verifying Admin Access...</Text>
        </View>
      </Screen>
    );
  }

  if (!authorized) {return null;}

  return (
    <AdminLayout activeId="dashboard" title="Dashboard" subtitle="Welcome back, Admin!">
      {/* Stats Row */}
      <View style={styles.statsGrid}>
        <StatCard
          title="Total Users"
          value={stats.users}
          icon="👥"
          colors={['#6366f1', '#4f46e5']}
        />
        <StatCard
          title="Active Themes"
          value={stats.themes}
          icon="📦"
          colors={['#f43f5e', '#e11d48']}
        />
        <StatCard
          title="Questions"
          value={stats.questions}
          icon="❓"
          colors={['#f59e0b', '#d97706']}
        />
        <StatCard
          title="Live Users"
          value={stats.online}
          icon="🟢"
          colors={['#22c55e', '#16a34a']}
        />
      </View>

      {/* Quick Actions (Mobile/Legacy View fallback or Quick Access) */}
      <Text style={styles.sectionTitle}>Game Zone</Text>
      <View style={styles.quickGrid}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🖼️ Image Word</Text>
          <Text style={styles.cardDesc}>Manage {stats.themes} themes</Text>
          <Button title="Open Menu" onPress={() => nav.navigate('AdminImageWordMenu')} size="small" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>🎮 Challenge Room</Text>
          <Text style={styles.cardDesc}>Manage Themes & Qs</Text>
          <Button title="Manage" onPress={() => nav.navigate('AdminChallengeThemes')} size="small" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>🎵 Music Quiz</Text>
          <Text style={styles.cardDesc}>Manage songs</Text>
          <Button title="Manage" onPress={() => nav.navigate('AdminMusicList')} size="small" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>📝 Quiz QCM</Text>
          <Text style={styles.cardDesc}>Manage MCQ</Text>
          <Button title="Manage" onPress={() => nav.navigate('AdminMCQList')} size="small" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>🧩 Memory Game</Text>
          <Text style={styles.cardDesc}>Manage Levels</Text>
          <Button title="Manage" onPress={() => nav.navigate('AdminMemoryList')} size="small" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>🧩 Puzzle Game</Text>
          <Text style={styles.cardDesc}>Manage Puzzles</Text>
          <Button title="Manage" onPress={() => nav.navigate('AdminPuzzleList')} size="small" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>🤝 Sponsors</Text>
          <Text style={styles.cardDesc}>Manage Sponsor Games</Text>
          <Button title="Manage" onPress={() => nav.navigate('AdminSponsorsScreen')} size="small" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>🗳️ People's Choice</Text>
          <Text style={styles.cardDesc}>Manage challenges and live control</Text>
          <Button title="Manage" onPress={() => nav.navigate('AdminPeoplesChoiceList')} size="small" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>📅 Daily Quiz</Text>
          <Text style={styles.cardDesc}>Update daily questions</Text>
          <Button title="Manage" onPress={() => nav.navigate('AdminDailyQuiz')} size="small" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>🎁 Rewards</Text>
          <Text style={styles.cardDesc}>Config coins</Text>
          <Button title="Manage" onPress={() => nav.navigate('AdminDailyReward')} size="small" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>👥 Users</Text>
          <Text style={styles.cardDesc}>Manage roles</Text>
          <Button
            title="Manage"
            disabled={role !== 'super_admin'}
            onPress={() => nav.navigate('AdminUsersScreen')}
            variant={role === 'super_admin' ? 'primary' : 'secondary'}
            size="small"
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>🔔 Notifications</Text>
          <Text style={styles.cardDesc}>Send alerts</Text>
          <Button title="Manage" onPress={() => nav.navigate('AdminNotificationsScreen')} size="small" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>🏅 Titles & Badges</Text>
          <Text style={styles.cardDesc}>Manage titles</Text>
          <Button title="Manage" onPress={() => nav.navigate('AdminTitlesScreen')} size="small" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>🔑 API Keys</Text>
          <Text style={styles.cardDesc}>Configure Keys</Text>
          <Button title="Manage" onPress={() => nav.navigate('AdminApiKeysScreen')} size="small" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>🥛 Delice Booster Quiz</Text>
          <Text style={styles.cardDesc}>Manage +10 Questions</Text>
          <Button title="Manage" onPress={() => nav.navigate('AdminDeliceQuizScreen')} size="small" />
        </View>
      </View>

      {/* Chart Placeholder (Visual only for now) */}
      <Text style={styles.sectionTitle}>User Registrations (2026)</Text>
      <View style={styles.chartContainer}>
          <View style={styles.chartBar}>
            <View style={[styles.barFill, {height: '80%'}]} />
            <Text style={styles.barLabel}>Jan</Text>
          </View>
          <View style={styles.chartBar}>
            <View style={[styles.barFill, {height: '40%'}]} />
            <Text style={styles.barLabel}>Feb</Text>
          </View>
          <View style={styles.chartBar}>
            <View style={[styles.barFill, {height: '60%'}]} />
            <Text style={styles.barLabel}>Mar</Text>
          </View>
          <View style={styles.chartBar}>
            <View style={[styles.barFill, {height: '30%'}]} />
            <Text style={styles.barLabel}>Apr</Text>
          </View>
          <View style={styles.chartBar}>
            <View style={[styles.barFill, {height: '90%'}]} />
            <Text style={styles.barLabel}>May</Text>
          </View>
      </View>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 20,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 15,
    marginBottom: 40,
  },
  card: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    elevation: 2,
    minWidth: 160,
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#1e293b',
  },
  cardDesc: {
    color: '#64748b',
    fontSize: 12,
    marginBottom: 15,
  },
  chartContainer: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    height: 300,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    elevation: 2,
  },
  chartBar: {
    width: 40,
    height: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barFill: {
    width: '100%',
    backgroundColor: '#f43f5e',
    borderRadius: 8,
    marginBottom: 10,
  },
  barLabel: {
    color: '#64748b',
    fontSize: 12,
  },
});
