import React, {useEffect, useMemo, useState} from 'react';
import {Screen} from '@components/Screen';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {useDispatch, useSelector} from 'react-redux';
import {View, StyleSheet, ScrollView, TouchableOpacity} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {loadLeaderboards} from './leaderboardSlice';
import {RootState} from '@app/store';
import {t} from '@app/i18n';
import {SpaceBackground} from '@components/SpaceBackground';

export function LeaderboardScreen() {
  const dispatch = useDispatch<any>();
  const {global, weekly} = useSelector((s: RootState) => s.leaderboard);
  const [tab, setTab] = useState<'global' | 'weekly'>('global');
  const data = tab === 'global' ? global : weekly;
  const podiumOrderStyles = [styles.podium1, styles.podium2, styles.podium3];

  const top3 = useMemo(() => {
    const sorted = [...data].sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0));
    const first = sorted[0];
    const second = sorted[1];
    const third = sorted[2];
    
    // Podium order: 2nd, 1st, 3rd
    const podium: (typeof first | undefined)[] = [];
    if (second) podium.push(second); // Left
    if (first) podium.push(first);   // Center
    if (third) podium.push(third);   // Right
    
    return podium;
  }, [data]);

  const rest = useMemo(() => {
    const sorted = [...data].sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0));
    return sorted.slice(3);
  }, [data]);

  useEffect(() => {
    dispatch(loadLeaderboards());
  }, [dispatch]);

  return (
    <View style={{flex: 1}}>
      <SpaceBackground>
        <Screen gradient={false} style={{backgroundColor: 'transparent', padding: 0}}>
          <View style={styles.header}>
            <Text style={styles.headerEmoji}>🏆</Text>
            <Text style={styles.headerTitle}>ترتيب المتصدرين</Text>
            <View style={styles.tabs}>
              <TouchableOpacity
                onPress={() => setTab('global')}
                style={[styles.tabBtn, tab === 'global' ? styles.tabActive : styles.tabInactive]}
              >
                <Text style={[styles.tabText, tab === 'global' ? styles.tabTextActive : styles.tabTextInactive]}>العام</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setTab('weekly')}
                style={[styles.tabBtn, tab === 'weekly' ? styles.tabActive : styles.tabInactive]}
              >
                <Text style={[styles.tabText, tab === 'weekly' ? styles.tabTextActive : styles.tabTextInactive]}>الأسبوعي</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            {/* Top 3 Podium */}
            <View style={styles.podium}>
              {top3.map((u, idx) => {
                 if (!u) return null;
                 
                 // Determine actual rank based on position in podium array (2nd, 1st, 3rd)
                 let rank = 0;
                 if (top3.length === 1) rank = 1;
                 else if (top3.length === 2) rank = idx === 0 ? 2 : 1;
                 else rank = idx === 0 ? 2 : idx === 1 ? 1 : 3;

                 const isFirst = rank === 1;
                 const podiumStyle = isFirst ? styles.podium1 : (rank === 2 ? styles.podium2 : styles.podium3);
                 
                 const rankColors = {
                     1: ['#fbbf24', '#d97706'], // Gold
                     2: ['#94a3b8', '#475569'], // Silver
                     3: ['#b45309', '#78350f']  // Bronze
                 };
                 
                 const colors = rankColors[rank as keyof typeof rankColors] || rankColors[3];
                 const borderColor = colors[0];

                 return (
                    <LinearGradient
                      key={u.uid || idx}
                      colors={['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.05)']}
                      style={[
                          styles.podiumItem, 
                          podiumStyle, 
                          { 
                              borderColor, 
                              height: isFirst ? 180 : 150,
                              transform: [{translateY: isFirst ? -20 : 0}] 
                          }
                      ]}
                    >
                      <View style={styles.medalBadge}>
                          <Text style={styles.medal}>{rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}</Text>
                      </View>
                      
                      <View style={[
                          styles.avatar, 
                          { 
                              borderColor: borderColor, 
                              width: isFirst ? 70 : 56, 
                              height: isFirst ? 70 : 56,
                              borderRadius: isFirst ? 35 : 28,
                              borderWidth: 2
                          }
                      ]}>
                        <Text style={{fontSize: isFirst ? 24 : 18, fontWeight: 'bold', color: '#fff'}}>
                            {(u.username || 'P').slice(0, 1).toUpperCase()}
                        </Text>
                      </View>
                      
                      <Text style={[styles.username, {fontSize: isFirst ? 15 : 13}]} numberOfLines={1}>
                          {u.username || 'لاعب'}
                      </Text>
                      
                      <LinearGradient
                        colors={colors}
                        style={styles.scorePill}
                        start={{x: 0, y: 0}} end={{x: 1, y: 0}}
                      >
                        <Text style={styles.scoreText}>{u.totalScore ?? 0}</Text>
                      </LinearGradient>
                    </LinearGradient>
                 );
              })}
            </View>

            {/* List */}
            <View style={styles.list}>
              {rest.map((u, i) => (
                <LinearGradient
                  key={u.uid || i}
                  colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
                  style={styles.row}
                >
                  <View style={styles.rankCircle}>
                    <Text style={styles.rankText}>{i + 4}</Text>
                  </View>
                  <View style={{flex: 1, marginHorizontal: 12}}>
                    <Text style={styles.rowName}>{u.username || 'لاعب'}</Text>
                    <View style={styles.progressBg}>
                      <View style={[styles.progressFill, {width: `${Math.min(100, ((u.totalScore || 0) / Math.max(1, (top3[0]?.totalScore || 1))) * 100)}%`}]} />
                    </View>
                  </View>
                  <View style={styles.rowScore}>
                    <Text style={styles.rowScoreText}>{u.totalScore ?? 0}</Text>
                    <Text style={[styles.rowCoin, { fontSize: 10, color: '#94a3b8' }]}>نقطة</Text>
                  </View>
                </LinearGradient>
              ))}
              {data.length === 0 && (
                <View style={styles.empty}>
                  <Text style={{color: '#94a3b8', fontSize: 16}}>لا يوجد بيانات ترتيب حالياً</Text>
                </View>
              )}
            </View>
          </ScrollView>
        </Screen>
      </SpaceBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 60,
    paddingBottom: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerEmoji: {fontSize: 40},
  headerTitle: {fontSize: 22, fontWeight: '900', color: '#fff', marginTop: 6},
  tabs: {flexDirection: 'row', gap: 10, marginTop: 16},
  tabBtn: {minWidth: 100, borderRadius: 9999, paddingVertical: 8, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)'},
  tabActive: {backgroundColor: '#fff', elevation: 2},
  tabInactive: {backgroundColor: 'rgba(255,255,255,0.1)'},
  tabText: {fontSize: 14, fontWeight: '700'},
  tabTextActive: {color: '#3b82f6'},
  tabTextInactive: {color: '#cbd5e1'},

  scroll: {padding: 16, paddingBottom: 160},

  podium: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginTop: 10,
    marginBottom: 30,
    gap: 12,
    height: 220, // Reserve space
  },
  podiumItem: {
    alignItems: 'center',
    padding: 10,
    borderRadius: 20,
    width: '30%',
    borderWidth: 1,
    justifyContent: 'flex-end',
    paddingBottom: 15,
  },
  podium1: {zIndex: 10},
  podium2: {zIndex: 1},
  podium3: {zIndex: 1},
  medalBadge: {
      position: 'absolute',
      top: -15,
      backgroundColor: '#fff',
      borderRadius: 20,
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
      elevation: 5,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.2,
      shadowRadius: 4
  },
  medal: {fontSize: 24},
  avatar: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  username: {fontSize: 13, fontWeight: '700', color: '#fff', textAlign: 'center', marginBottom: 8},
  scorePill: {
      paddingHorizontal: 12, 
      paddingVertical: 6, 
      borderRadius: 12,
      minWidth: 60,
      alignItems: 'center'
  },
  scoreBadge: {backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8}, // Legacy
  scoreText: {fontSize: 12, fontWeight: 'bold', color: '#fff'},

  list: {marginTop: 24},
  row: {
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  rankCircle: {width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center'},
  rankText: {fontWeight: '800', color: '#fff'},
  rowName: {fontSize: 14, fontWeight: '700', color: '#fff'},
  progressBg: {height: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 6, marginTop: 6, overflow: 'hidden'},
  progressFill: {height: 6, backgroundColor: '#22c55e'},
  rowScore: {alignItems: 'center', justifyContent: 'center'},
  rowScoreText: {fontSize: 14, fontWeight: '800', color: '#fff'},
  rowCoin: {fontSize: 16, marginTop: 2},

  empty: {padding: 20, alignItems: 'center', justifyContent: 'center'},
});
