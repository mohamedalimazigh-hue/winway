import React from 'react';
import {Screen} from '@components/Screen';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {useDispatch, useSelector} from 'react-redux';
import {claimDailyReward} from '@features/rewards/rewardsSlice';
import {RootState} from '@app/store';
import {t} from '@app/i18n';
import {View, StyleSheet, ScrollView, Image} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {SpaceBackground} from '@components/SpaceBackground';
import {Ionicons} from '@expo/vector-icons';

export function RewardsScreen() {
  const dispatch = useDispatch<any>();
  const uid = useSelector((s: RootState) => s.auth.uid);
  const streak = useSelector((s: RootState) => s.rewards.streak);
  const profile = useSelector((s: RootState) => s.profile.profile);

  // Mock certificates for display
  const certificates = [
    { id: 1, title: 'مبتدئ المعرفة', date: '2023-10-01', icon: 'school', color: '#3b82f6' },
    { id: 2, title: 'خبير الألغاز', date: '2023-11-15', icon: 'extension-puzzle', color: '#8b5cf6' },
    { id: 3, title: 'بطل التحدي', date: '2023-12-20', icon: 'trophy', color: '#eab308' },
  ];

  return (
    <View style={{flex: 1}}>
      <SpaceBackground>
        <Screen gradient={false} style={{backgroundColor: 'transparent', padding: 0}}>
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <View style={styles.headerIconContainer}>
                <LinearGradient
                  colors={['#f59e0b', '#d97706']}
                  style={styles.headerIconBg}
                >
                  <Ionicons name="gift" size={32} color="#fff" />
                </LinearGradient>
              </View>
              <Text style={styles.headerTitle}>الجوائز والمكافآت</Text>
              <Text style={styles.headerSubtitle}>اجمع المكافآت وحقق الإنجازات</Text>
            </View>

            {/* Daily Reward Section */}
            <View style={styles.section}>
              <LinearGradient 
                colors={['rgba(245, 158, 11, 0.15)', 'rgba(217, 119, 6, 0.1)']} 
                style={styles.glassCard}
              >
                <View style={styles.cardHeader}>
                    <View style={styles.iconBox}>
                      <Ionicons name="calendar" size={24} color="#fbbf24" />
                    </View>
                    <View style={{flex: 1}}>
                      <Text style={styles.cardTitle}>{t('rewards.dailyTitle')}</Text>
                      <Text style={styles.cardSubtitle}>سجّل دخولك يومياً لربح المزيد</Text>
                    </View>
                </View>
                
                <View style={styles.streakContainer}>
                   <View style={styles.streakBadge}>
                       <Ionicons name="flame" size={28} color="#f59e0b" />
                       <Text style={styles.streakInfo}>{streak}</Text>
                       <Text style={styles.streakUnit}>أيام</Text>
                   </View>
                   <Text style={styles.streakLabel}>{t('rewards.streak')}</Text>
                </View>

                <Button
                  title={t('rewards.claim')}
                  onPress={() => uid && dispatch(claimDailyReward(uid))}
                  style={styles.claimBtn}
                  textStyle={{color: '#fff', fontWeight: 'bold', fontSize: 16}}
                  gradient={['#f59e0b', '#d97706']}
                />
              </LinearGradient>
            </View>

            {/* Stats Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>إحصائياتك</Text>
              <View style={styles.statsRow}>
                 <LinearGradient colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.03)']} style={styles.statBox}>
                   <View style={[styles.iconCircle, {backgroundColor: 'rgba(250, 204, 21, 0.2)'}]}>
                       <Ionicons name="cash" size={24} color="#facc15" />
                   </View>
                   <Text style={styles.statVal}>{profile?.coins || 0}</Text>
                   <Text style={styles.statLabel}>عملات</Text>
                 </LinearGradient>
                 
                 <LinearGradient colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.03)']} style={styles.statBox}>
                   <View style={[styles.iconCircle, {backgroundColor: 'rgba(59, 130, 246, 0.2)'}]}>
                       <Ionicons name="star" size={24} color="#60a5fa" />
                   </View>
                   <Text style={styles.statVal}>{profile?.totalScore || 0}</Text>
                   <Text style={styles.statLabel}>نقاط</Text>
                 </LinearGradient>
              </View>
            </View>

            {/* Certificates Section */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>الشهادات والإنجازات</Text>
                <Ionicons name="ribbon-outline" size={20} color="#94a3b8" />
              </View>
              
              {certificates.map((cert) => (
                <LinearGradient 
                  key={cert.id}
                  colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)']} 
                  style={styles.certCard}
                >
                  <View style={[styles.certIconBox, {backgroundColor: `${cert.color}20`}]}>
                    <Ionicons name={cert.icon as any} size={28} color={cert.color} />
                  </View>
                  <View style={styles.certInfo}>
                    <Text style={styles.certTitle}>{cert.title}</Text>
                    <Text style={styles.certDate}>تم الحصول عليها: {cert.date}</Text>
                  </View>
                  <Ionicons name="chevron-back" size={20} color="#64748b" />
                </LinearGradient>
              ))}
            </View>

          </ScrollView>
        </Screen>
      </SpaceBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {paddingBottom: 100},
  header: {
    paddingTop: 40,
    paddingBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIconContainer: {
    marginBottom: 16,
    shadowColor: '#f59e0b',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  headerIconBg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  headerTitle: {fontSize: 28, fontWeight: '800', color: '#fff', textAlign: 'center', marginBottom: 4},
  headerSubtitle: {fontSize: 14, color: '#94a3b8', textAlign: 'center'},
  
  section: {paddingHorizontal: 20, marginBottom: 24},
  
  glassCard: {
    padding: 24, 
    borderRadius: 24, 
    borderWidth: 1, 
    borderColor: 'rgba(251, 191, 36, 0.3)',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  cardHeader: {flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 24},
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.2)',
  },
  cardTitle: {color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 2},
  cardSubtitle: {color: '#cbd5e1', fontSize: 13},
  
  streakContainer: {
    alignItems: 'center', 
    marginBottom: 24,
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  streakBadge: {
      flexDirection: 'row', 
      alignItems: 'center', 
      gap: 8,
  },
  streakInfo: {color: '#fbbf24', fontSize: 32, fontWeight: '900'},
  streakUnit: {color: '#fbbf24', fontSize: 16, fontWeight: '600', marginTop: 8},
  streakLabel: {color: '#94a3b8', fontSize: 14, marginTop: 4},
  
  claimBtn: {width: '100%', borderRadius: 16, height: 56},
  
  sectionHeaderRow: {
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 16,
    paddingHorizontal: 4
  },
  sectionTitle: {fontSize: 18, fontWeight: 'bold', color: '#e2e8f0', textAlign: 'right'},
  
  statsRow: {flexDirection: 'row', gap: 16},
  statBox: {
      flex: 1, 
      padding: 20, 
      borderRadius: 24, 
      alignItems: 'center', 
      borderWidth: 1, 
      borderColor: 'rgba(255,255,255,0.1)',
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.1,
      shadowRadius: 4,
  },
  iconCircle: {
      width: 48, 
      height: 48, 
      borderRadius: 24, 
      alignItems: 'center', 
      justifyContent: 'center', 
      marginBottom: 12
  },
  statVal: {fontSize: 24, fontWeight: '900', color: '#fff', marginBottom: 4},
  statLabel: {color: '#94a3b8', fontWeight: '600', fontSize: 14},

  certCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  certIconBox: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  certInfo: {flex: 1},
  certTitle: {color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 4, textAlign: 'left'},
  certDate: {color: '#64748b', fontSize: 12, textAlign: 'left'},
});
