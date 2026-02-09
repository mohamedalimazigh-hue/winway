import React, {useEffect} from 'react';
import {Screen} from '@components/Screen';
import {Text} from '@components/Text';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import {t} from '@app/i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';
import dayjs from 'dayjs';
import {useDispatch, useSelector} from 'react-redux';
import {RootState} from '@app/store';
import {loadProfile} from '@features/profile/profileSlice';
// import {callBindDevice} from '@services/firebase/functions';
import {callBindDevice} from '@services/local/functions';
import {getImageSource} from '@services/imageRegistry';
import {AdsBanner} from '@components';
import {View, ScrollView, StyleSheet, TouchableOpacity, Image, ImageBackground} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Ionicons} from '@expo/vector-icons';
import {SHOW_LIVE_EVENT} from '../../config';
import {SERVER_URL} from '../../config';
import {useState} from 'react';
import {io} from 'socket.io-client';

import {getSponsorGames, SponsorGame} from '@services/local/admin/sponsors';
import { SpaceBackground } from '@components/SpaceBackground';

export function HomeScreen() {
  const nav = useNavigation<any>();
  const dispatch = useDispatch<any>();
  const uid = useSelector((s: RootState) => s.auth.uid)!;
  const profile = useSelector((s: RootState) => s.profile.profile);
  const [liveEnabled, setLiveEnabled] = useState<boolean>(SHOW_LIVE_EVENT);
  const [liveMode, setLiveMode] = useState<'guess' | 'peoples'>('guess');
  const [peoplesSocket, setPeoplesSocket] = useState<any>(null);
  const [sponsorGames, setSponsorGames] = useState<SponsorGame[]>([]);

  useEffect(() => {
    dispatch(loadProfile(uid))
    ;(async () => {
      const id = 'expo-go';
      await callBindDevice(id).catch(() => {});
    })()
    ;(async () => {
      const last = await AsyncStorage.getItem('lastDailySeen');
      const today = dayjs().format('YYYY-MM-DD');
      if (last !== today) {
        nav.navigate('DailyReward');
      }
    })();
    ;(async () => {
      const flag = await AsyncStorage.getItem('show_live_event');
      if (flag === '1') {setLiveEnabled(true);}
      if (flag === '0') {setLiveEnabled(false);}
      const mode = await AsyncStorage.getItem('live_event_mode');
      if (mode === 'peoples') setLiveMode('peoples');
      else setLiveMode('guess');
    })();
    
    // Load Sponsor Games
    const unsub = nav.addListener('focus', async () => {
        const games = await getSponsorGames();
        setSponsorGames(games.filter(g => g.isActive));
    });
    return unsub;
  }, [nav, dispatch, uid]);

  useEffect(() => {
    const s = io(`${SERVER_URL}/peoples`);
    s.on('game_state', (st: any) => {
      if (st && st.status && st.status !== 'idle') {
        setLiveEnabled(true);
        const m = st.status === 'scheduled'
          ? (st.scheduledMode === 'vote' ? 'peoples' : 'guess')
          : (st.mode === 'vote' ? 'peoples' : 'guess');
        setLiveMode(m);
      }
    });
    setPeoplesSocket(s);
    return () => { s.disconnect(); };
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      let mounted = true;
      (async () => {
        const flag = await AsyncStorage.getItem('show_live_event');
        if (!mounted) return;
        if (flag === '1') setLiveEnabled(true);
        else if (flag === '0') setLiveEnabled(false);
        else setLiveEnabled(SHOW_LIVE_EVENT);
        const mode = await AsyncStorage.getItem('live_event_mode');
        if (!mounted) return;
        if (mode === 'peoples') setLiveMode('peoples');
        else setLiveMode('guess');
      })();
      return () => { mounted = false; };
    }, [])
  );

  const games = [
    {id: 'ImageWord', title: 'إقرا بعينك', icon: 'eye', color: ['#EC4899', '#BE185D'] as const},
    {id: 'Memory', title: 'قوّي ذاكرتك', icon: 'extension-puzzle', color: ['#8B5CF6', '#6D28D9'] as const},
    {id: 'MusicQuiz', title: 'سمّعها يا فنان', icon: 'musical-notes', color: ['#F59E0B', '#D97706'] as const},
    {id: 'MCQuiz', title: 'للمثقفين فقط', icon: 'school', color: ['#10B981', '#059669'] as const},
    {id: 'Puzzle', title: 'ركّب الصورة', icon: 'grid', color: ['#6366f1', '#4f46e5'] as const},
    {id: 'DeliceMatch3Map', title: 'Delice Match', icon: 'cube', color: ['#db2777', '#be185d'] as const},
    {id: 'ChallengeRoom', title: 'راس راس', icon: 'flash', color: ['#ef4444', '#dc2626'] as const},
    {id: 'PeoplesChoice', title: 'كيف الناس', icon: 'people', color: ['#f59e0b', '#d97706'] as const},
  ];

  return (
    <View style={{flex: 1}}>
      <SpaceBackground>
        <Screen gradient={false} style={{backgroundColor: 'transparent', padding: 0}}>
          <ScrollView contentContainerStyle={styles.scroll}>
            
            {/* App Header */}
            <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20}}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                    <Image source={getImageSource('logo')} style={{width: 40, height: 40, resizeMode: 'contain'}} />
                    <Text style={{color: '#fff', fontSize: 22, fontWeight: '900'}}>WinWay</Text>
                </View>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                    <TouchableOpacity onPress={() => nav.navigate('Notifications')}>
                        <Ionicons name="notifications-outline" size={24} color="#fff" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => nav.navigate('Settings')}>
                        <Ionicons name="settings-outline" size={24} color="#fff" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Header Design */}
            <View style={styles.headerContainer}>
           <LinearGradient
             colors={['#F59E0B', '#B45309']}
             start={{x: 0, y: 0}}
             end={{x: 1, y: 1}}
             style={styles.statCard}
           >
              <View style={styles.iconCircleGlass}>
                <Ionicons name="wallet" size={28} color="#fff" />
              </View>
              <View>
                <Text style={styles.statLabelWhite}>رصيدك</Text>
                <Text style={styles.statValueWhite}>{profile?.coins || 0}</Text>
              </View>
              <Ionicons name="wallet" size={80} color="rgba(255,255,255,0.1)" style={styles.bgIcon} />
           </LinearGradient>

           <LinearGradient
             colors={['#8B5CF6', '#5B21B6']}
             start={{x: 0, y: 0}}
             end={{x: 1, y: 1}}
             style={styles.statCard}
           >
              <View style={styles.iconCircleGlass}>
                <Ionicons name="trophy" size={28} color="#fff" />
              </View>
              <View>
                <Text style={styles.statLabelWhite}>ترتيبك</Text>
                <Text style={styles.statValueWhite}>#{profile?.rank || '-'}</Text>
              </View>
              <Ionicons name="trophy" size={80} color="rgba(255,255,255,0.1)" style={styles.bgIcon} />
           </LinearGradient>
        </View>

        {/* Delice Farm Adventure Card - Hero Style */}
        <TouchableOpacity 
            style={styles.heroCard} 
            onPress={() => nav.navigate('DeliceLanding')}
            activeOpacity={0.9}
        >
            <View style={{flex: 1, borderRadius: 24, overflow: 'hidden'}}>
                {/* Background Image Absolute */}
                <Image
                    source={require('@assets/images/frooo.png')}
                    style={StyleSheet.absoluteFill}
                    resizeMode="cover"
                />
                
                {/* Gradient Overlay */}
                <LinearGradient
                    colors={['rgba(34,197,94,0.85)', 'rgba(21,128,61,0.6)']}
                    style={styles.heroGradientOverlay}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 0}}
                >
                    <View style={styles.heroContent}>
                        <Text style={styles.heroTitle}>مغامرة مزرعة ديليس</Text>
                        <Text style={styles.heroSub}>استكشف المزرعة واربح الجوائز</Text>
                        
                        <View style={styles.heroPlayBtn}>
                             <LinearGradient
                                colors={['#F59E0B', '#D97706']}
                                style={styles.heroPlayGradient}
                                start={{x: 0, y: 0}}
                                end={{x: 0, y: 1}}
                             >
                                <Text style={styles.heroPlayText}>العب</Text>
                                <Ionicons name="play" size={20} color="#fff" style={{marginLeft: 5}} />
                             </LinearGradient>
                        </View>
                    </View>
                    
                    <View style={styles.heroImageContainer}>
                         <Image 
                            source={require('@assets/images/jalel_farmer.png')}
                            style={styles.heroCharacter}
                            resizeMode="contain"
                         />
                    </View>
                    
                    {/* Sparkles/Decorations */}
                    <Ionicons name="star" size={20} color="#FCD34D" style={{position: 'absolute', top: 20, right: '45%', opacity: 0.8}} />
                    <Ionicons name="star" size={14} color="#FCD34D" style={{position: 'absolute', top: 40, right: '40%', opacity: 0.6}} />
                </LinearGradient>
            </View>
        </TouchableOpacity>

        {/* Daily Quiz Card */}
        <TouchableOpacity style={styles.dailyQuizCard} onPress={() => nav.navigate('DailyQuiz')}>
          <LinearGradient colors={['#8b5cf6', '#6d28d9']} style={styles.dailyQuizGradient} start={{x:0, y:0}} end={{x:1, y:1}}>
             <View style={{flex: 1}}>
               <Text style={styles.dailyQuizTitle}>Daily Quiz 📅</Text>
               <Text style={styles.dailyQuizSub}>5 مراحل جديدة كل يوم!</Text>
               <View style={styles.progressBarBg}>
                  <View style={[styles.progressBarFill, {width: '20%'}]} />
               </View>
             </View>
             <View style={styles.playIcon}>
                <Text style={{fontSize: 24, color: '#8b5cf6'}}>▶</Text>
             </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Sponsored Event Cards (Dynamic) - REMOVED */}
        {/* {sponsorGames.map(game => (
            <TouchableOpacity 
                key={game.id}
                style={styles.sponsoredCard} 
                onPress={() => {
                    if (game.type === 'quiz') nav.navigate('DeliceQuiz');
                    else if (game.type === 'memory') nav.navigate('DeliceMemory');
                    // Add other types mapping here
                }}
            >
               <LinearGradient 
                    colors={game.type === 'memory' ? ['#ef4444', '#b91c1c'] : ['#3b82f6', '#1e40af']} 
                    style={styles.sponsoredGradient} 
                    start={{x:0, y:0}} 
                    end={{x:1, y:1}}
                >
                 <View style={styles.sponsoredContent}>
                   <Text style={styles.sponsoredTag}>SPONSORED</Text>
                   <Text style={styles.sponsoredTitle}>{game.name}</Text>
                   <Text style={styles.sponsoredSub}>
                       {game.type === 'memory' ? 'تحدى ذاكرتك! 🧠' : 'اربح جوائز قيمة! 🎁'}
                   </Text>
                 </View>
                 <View style={styles.sponsoredLogo}>
                    <Text style={{fontSize: 24}}>{game.type === 'memory' ? '🧩' : '🥛'}</Text>
                 </View>
               </LinearGradient>
            </TouchableOpacity>
        ))} */}

        {/* Live Event Game Card */}
        {liveEnabled && (
          <TouchableOpacity
            style={styles.sponsoredCard}
            onPress={() => nav.navigate(liveMode === 'peoples' ? 'PeoplesChoice' : 'LiveGame')}
          >
             <LinearGradient colors={['#10b981', '#047857']} style={styles.sponsoredGradient} start={{x:0, y:0}} end={{x:1, y:1}}>
               <View style={styles.sponsoredContent}>
                 <Text style={styles.sponsoredTag}>LIVE EVENT 🔴</Text>
                 <Text style={styles.sponsoredTitle}>{liveMode === 'peoples' ? 'كيف الناس 🗳️' : 'خمّم وقلّها 🎤'}</Text>
                 <Text style={styles.sponsoredSub}>
                   {liveMode === 'peoples' ? 'صوّت الآن في تحدّي الجمهور!' : 'شارك الآن في العرض المباشر!'}
                 </Text>
               </View>
               <View style={styles.sponsoredLogo}>
                  <Text style={{fontSize: 24}}>🎪</Text>
               </View>
             </LinearGradient>
          </TouchableOpacity>
        )}

        <Text style={styles.sectionTitle}>{t('home.games')}</Text>
        <View style={styles.grid}>
          {games.map(g => (
            <TouchableOpacity key={g.id} style={styles.cardWrapper} onPress={() => nav.navigate(g.id)}>
              <LinearGradient colors={g.color} style={styles.card} start={{x: 0, y: 0}} end={{x: 1, y: 1}}>
                <View style={styles.cardIconContainer}>
                  <Ionicons name={g.icon as any} size={32} color="#fff" />
                </View>
                <Text style={styles.cardTitle}>{g.title}</Text>
                <Ionicons name={g.icon as any} size={80} color="rgba(255,255,255,0.15)" style={styles.cardBgIcon} />
                <View style={styles.playBtn}>
                   <Ionicons name="play" size={14} color={g.color[1]} />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </View>
        <AdsBanner />
          </ScrollView>
        </Screen>
      </SpaceBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {padding: 20, paddingBottom: 160},
  
  topHeader: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20
  },
  appName: {fontSize: 22, fontWeight: '900', color: '#1e293b'},
  greeting: {fontSize: 14, color: '#64748b'},
  notifBtn: {
      width: 44, height: 44, borderRadius: 12, backgroundColor: '#fff', 
      justifyContent: 'center', alignItems: 'center',
      borderWidth: 1, borderColor: '#e2e8f0', elevation: 2
  },
  badge: {
      position: 'absolute', top: 10, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: '#ef4444'
  },

  // Header Styles
  headerContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 25,
  },
  statCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  iconCircleGlass: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  statLabelWhite: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '700',
    marginBottom: 2,
    letterSpacing: 0.5,
  },
  statValueWhite: {
    fontSize: 22,
    fontWeight: '900',
    color: '#ffffff',
    textShadowColor: 'rgba(0,0,0,0.1)',
    textShadowOffset: {width: 0, height: 1},
    textShadowRadius: 2,
  },
  bgIcon: {
    position: 'absolute',
    right: -20,
    bottom: -20,
    transform: [{rotate: '-15deg'}],
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    marginBottom: 2
  },
  statValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0f172a'
  },

  // Hero Card (Delice Farm)
  heroCard: {
    width: '100%',
    height: 180,
    borderRadius: 24,
    marginBottom: 24,
    elevation: 8,
    shadowColor: '#16a34a',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  heroBg: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
  },
  heroGradientOverlay: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  heroContent: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 10,
    zIndex: 10,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 8,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowRadius: 4,
    textAlign: 'left', // Ensure LTR text alignment looks good, or RTL if app is RTL
  },
  heroSub: {
    fontSize: 13,
    color: '#dcfce7',
    fontWeight: '600',
    marginBottom: 16,
    lineHeight: 18,
    textAlign: 'left',
  },
  heroPlayBtn: {
    alignSelf: 'flex-start',
    borderRadius: 25,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
  },
  heroPlayGradient: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroPlayText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  heroImageContainer: {
    width: 140,
    height: 190,
    justifyContent: 'flex-end',
    marginBottom: -20, // Push image down slightly
    marginRight: -10,
    zIndex: 5,
  },
  heroCharacter: {
    width: '100%',
    height: '100%',
  },

  // Cards
  dailyQuizCard: {marginBottom: 16, borderRadius: 16, overflow: 'hidden', elevation: 6, shadowColor: '#000', shadowOffset: {width:0, height:3}, shadowOpacity:0.3, shadowRadius:4},
  dailyQuizGradient: {flexDirection: 'row', padding: 20, alignItems: 'center'},
  dailyQuizTitle: {color: '#fff', fontSize: 22, fontWeight: '900', marginBottom: 4},
  dailyQuizSub: {color: '#ddd6fe', fontSize: 14, marginBottom: 10},
  playIcon: {width: 50, height: 50, borderRadius: 25, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginLeft: 15},
  progressBarBg: {height: 6, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 3, width: '100%'},
  progressBarFill: {height: 6, backgroundColor: '#fff', borderRadius: 3},
  sponsoredCard: {marginBottom: 24, borderRadius: 16, overflow: 'hidden', elevation: 6, shadowColor: '#000', shadowOffset: {width:0, height:3}, shadowOpacity:0.3, shadowRadius:4},
  sponsoredGradient: {flexDirection: 'row', padding: 20, alignItems: 'center', justifyContent: 'space-between'},
  sponsoredContent: {flex: 1},
  sponsoredTag: {color: '#93c5fd', fontSize: 10, fontWeight: '900', letterSpacing: 1, marginBottom: 4},
  sponsoredTitle: {color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 4},
  sponsoredSub: {color: '#dbeafe', fontSize: 14},
  sponsoredLogo: {width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center'},
  sectionTitle: {fontSize: 20, fontWeight: '700', color: '#fff', marginBottom: 16, marginLeft: 4},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 12},
  cardWrapper: {width: '48%', aspectRatio: 1.1},
  card: {
    flex: 1, 
    borderRadius: 24, 
    justifyContent: 'center', 
    alignItems: 'center', 
    padding: 12, 
    shadowColor: '#000', 
    shadowOffset: {width: 0, height: 4}, 
    shadowOpacity: 0.3, 
    shadowRadius: 5, 
    elevation: 6,
    overflow: 'hidden',
    position: 'relative'
  },
  cardIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)'
  },
  cardTitle: {
    color: '#fff', 
    fontSize: 15, 
    fontWeight: '800', 
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.1)',
    textShadowOffset: {width: 0, height: 1},
    textShadowRadius: 2
  },
  cardBgIcon: {
    position: 'absolute',
    right: -20,
    bottom: -20,
    transform: [{rotate: '-15deg'}]
  },
  playBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.9
  }
});
