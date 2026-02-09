import React, {useState, useEffect} from 'react';
import {useNavigation} from '@react-navigation/native';
import {Screen} from '@components/Screen';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {View, StyleSheet, TouchableOpacity, Image, ScrollView, Alert, Modal, Dimensions, StatusBar} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Ionicons} from '@expo/vector-icons';
import {t, isRTL} from '@app/i18n';
import type {Theme as ServerTheme} from '@services/api/admin/themes';
import {getImageSource} from '@services/imageRegistry';
import {getLevels, Level as ServerLevel} from '@services/local/admin/levels';
import {getThemes as getLocalThemes, Theme as LocalTheme} from '@services/local/admin/themes';
import {useDispatch, useSelector} from 'react-redux';
import {setBestScore} from '@features/games/gamesSlice';
import {callGrantGameReward} from '@services/api/rewards';
import {getUserProfile, upsertUserProfile} from '@services/sync/userSync';
import {getCurrentUid} from '@services/local/functions';
import {Jalal} from '@components/Jalal';
import {RootState} from '@app/store';
import {loadProfile, refreshProfile} from '@features/profile/profileSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';

const {width} = Dimensions.get('window');

// --- Error Boundary ---
class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean, error: string}> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: '' };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error: error.toString() };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20}}>
          <Text style={{fontSize: 18, color: 'red', marginBottom: 10}}>Something went wrong!</Text>
          <Text style={{marginBottom: 20}}>{this.state.error}</Text>
          <Button title="Try Again" onPress={() => this.setState({hasError: false})} />
        </View>
      );
    }
    return this.props.children;
  }
}

// --- Sub-Components ---

function ThemeCard({theme, onPress}: {theme: any; onPress: () => void}) {
  const title = theme.title?.ar || theme.title?.fr || theme.title?.en || 'تصنيف';
  const icon = theme.icon || '❓';
  
  return (
    <TouchableOpacity style={styles.themeCard} onPress={onPress} activeOpacity={0.9}>
      <LinearGradient 
        colors={['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.05)']} 
        style={styles.themeGradient}
      >
        <View style={styles.iconContainer}>
          <Text style={styles.themeIcon}>{icon}</Text>
        </View>
        <Text style={styles.themeTitle}>{title}</Text>
        <View style={styles.playButton}>
           <Ionicons name="play" size={16} color="#fff" />
           <Text style={{color: '#fff', fontWeight: 'bold', fontSize: 12}}>العب</Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

function GameView({
  level,
  onWin,
  onBack,
  userCoins,
  onDeductCoins,
  levelNumber,
}: {
  level: ServerLevel;
  onWin: () => void;
  onBack: () => void;
  userCoins: number;
  onDeductCoins: (amount: number) => Promise<boolean>;
  levelNumber: number;
}) {
  if (!level || !level.correctAnswer) {
    return (
      <View style={styles.gameContainer}>
        <Text style={{textAlign: 'center', marginTop: 50, color: '#fff'}}>{t('common.error')}: {t('common.loading')}</Text>
        <Button title={t('common.back')} onPress={onBack} />
      </View>
    );
  }

  const [shuffled, setShuffled] = useState<string[]>([]);
  const [slots, setSlots] = useState<string[]>(Array(level.correctAnswer.length).fill(''));
  const [feedback, setFeedback] = useState<'none' | 'success' | 'error'>('none');
  const [lockedIndices, setLockedIndices] = useState<number[]>([]);
  const [showWinModal, setShowWinModal] = useState(false);

  useEffect(() => {
    let chars: string[];

    if (level.letters && level.letters.length > 0) {
      // Use Admin provided letters
      chars = [...level.letters].sort(() => 0.5 - Math.random());
    } else {
      // Fallback: Generate based on language
      const alphabet = level.language === 'fr'
        ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
        : 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';

      // Ensure answer characters are included
      const answerChars = level.correctAnswer.split('').filter((c: string) => c !== ' ');
      const remainingCount = Math.max(0, 12 - answerChars.length);

      const randomChars = Array(remainingCount).fill('').map(() =>
        alphabet[Math.floor(Math.random() * alphabet.length)]
      );

      chars = [...answerChars, ...randomChars].sort(() => 0.5 - Math.random());
    }

    setShuffled(chars);
    // Initialize slots: Fill spaces with ' ' automatically
    const initialSlots = level.correctAnswer.split('').map(c => c === ' ' ? ' ' : '');
    setSlots(initialSlots);
    setFeedback('none');
    setLockedIndices([]);
    setShowWinModal(false);
  }, [level]);

  function addChar(char: string) {
    if (feedback !== 'none') {return;}
    // Find first empty slot that is not a space
    const idx = slots.findIndex(c => c === '');
    if (idx === -1) {return;}

    const next = [...slots];
    next[idx] = char;
    setSlots(next);

    checkWin(next);
  }

  function checkWin(currentSlots: string[]) {
    if (currentSlots.every(c => c !== '')) {
      if (currentSlots.join('') === level.correctAnswer) {
        setFeedback('success');
        setTimeout(() => setShowWinModal(true), 1500);
      } else {
        setFeedback('error');
        setTimeout(() => {
          setFeedback('none');
          // Only clear unlocked slots
          setSlots(prev => prev.map((char, i) => lockedIndices.includes(i) ? char : ''));
        }, 1000);
      }
    }
  }

  function handleNext() {
    setShowWinModal(false);
    onWin();
  }

  function removeChar(idx: number) {
    if (feedback !== 'none') {return;}
    if (lockedIndices.includes(idx)) {return;} // Cannot remove locked/hinted letters
    if (slots[idx] === ' ') {return;} // Cannot remove space

    const next = [...slots];
    next[idx] = '';
    setSlots(next);
  }

  async function handleHint() {
    if (feedback !== 'none') {return;}

    // Check if full and correct already (sanity check)
    if (slots.join('') === level.correctAnswer) {return;}

    if (userCoins < 20) {
      Alert.alert('عفواً', 'لا تملك عملات كافية (20 🪙)!');
      return;
    }

    const answerChars = level.correctAnswer.split('');
    // Find slots that are NOT locked and (Empty OR Wrong)
    const eligibleIndices = slots.map((char, idx) => ({char, idx}))
      .filter(({char, idx}) => !lockedIndices.includes(idx) && char !== answerChars[idx])
      .map(({idx}) => idx);

    if (eligibleIndices.length === 0) {
      // Should not happen if checkWin works correctly, but good for safety
      return;
    }

    const success = await onDeductCoins(20);
    if (success) {
      // Pick random eligible slot
      const randomIdx = eligibleIndices[Math.floor(Math.random() * eligibleIndices.length)];
      const correctChar = answerChars[randomIdx];

      const nextSlots = [...slots];
      nextSlots[randomIdx] = correctChar;
      setSlots(nextSlots);
      setLockedIndices(prev => [...prev, randomIdx]);

      // Check win immediately
      checkWin(nextSlots);
    }
  }

  return (
    <View style={styles.gameContainer}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.glassBadgeIcon}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={styles.glassBadge}>
            <Ionicons name="flag-outline" size={18} color="#fff" style={{marginRight: 5}} />
            <Text style={{color: '#fff', fontWeight: 'bold', fontSize: 16}}>{levelNumber}</Text>
        </View>

        <View style={styles.glassBadge}>
            <Text style={{fontSize: 16, marginRight: 5}}>🪙</Text>
            <Text style={{color: '#fbbf24', fontWeight: 'bold', fontSize: 16}}>{userCoins}</Text>
        </View>
      </View>

      {/* Image */}
      <View style={styles.imageWrapper}>
         <Image
            source={getImageSource(level.imageKey || level.imageUrl)}
            style={styles.gameImage}
            resizeMode="contain"
         />
         <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.6)']} style={styles.imageOverlay} />
         <View style={styles.rewardBadge}>
            <Text style={styles.rewardText}>+{level.rewardCoins}</Text>
         </View>
      </View>

      {/* Slots */}
      <View style={[styles.slotsRow, {flexDirection: 'row-reverse'}]}>
        {slots.map((char, i) => {
          // If it is a space, render a gap
          if (level.correctAnswer[i] === ' ') {
             return <View key={i} style={{width: 10}} />; // Space Gap
          }

          return (
          <TouchableOpacity
            key={i}
            onPress={() => removeChar(i)}
            style={[
              styles.slot,
              feedback === 'success' && styles.slotSuccess,
              feedback === 'error' && !lockedIndices.includes(i) && styles.slotError,
              lockedIndices.includes(i) && styles.slotLocked,
            ]}
            disabled={lockedIndices.includes(i)}
          >
             <Text style={[styles.slotText, lockedIndices.includes(i) && styles.slotTextLocked]}>{char}</Text>
          </TouchableOpacity>
        );})}
      </View>

      {/* Controls: Keyboard + Hint */}
      <View style={styles.controlsRow}>
        <View style={styles.keyboard}>
          {shuffled.map((char, i) => (
            <TouchableOpacity key={i} onPress={() => addChar(char)} style={styles.key}>
              <Text style={styles.keyText}>{char}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Hint Button */}
        <TouchableOpacity style={styles.hintBtn} onPress={handleHint}>
            <LinearGradient colors={['#fbbf24', '#d97706']} style={styles.hintGradient}>
                <Ionicons name="bulb" size={24} color="#fff" />
                <Text style={styles.hintCost}>20</Text>
            </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Win Modal (Jalal) */}
      <Modal visible={showWinModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
           <View style={styles.modalCard}>
             <Jalal context="win" mood="celebrate" lang={isRTL() ? 'ar' : 'fr'} style={{marginBottom: 20}} />
             <Text style={styles.modalTitle}>أحسنت!</Text>
             <Text style={styles.modalSub}>إجابة صحيحة، استمر في التقدم.</Text>
             <View style={styles.rewardRow}>
                <Text style={{fontSize: 24, fontWeight: 'bold', color: '#d97706'}}>+{level.rewardCoins}</Text>
                <Text style={{fontSize: 24}}>🪙</Text>
             </View>
             <TouchableOpacity onPress={handleNext} style={{width: '100%'}}>
                <LinearGradient colors={['#10b981', '#059669']} style={styles.nextBtn}>
                    <Text style={{color: '#fff', fontSize: 18, fontWeight: 'bold'}}>المستوى التالي</Text>
                    <Ionicons name="arrow-forward" size={24} color="#fff" />
                </LinearGradient>
             </TouchableOpacity>
           </View>
        </View>
      </Modal>
    </View>
  );
}

// --- Main Screen ---

export function ImageWordScreen() {
  const navigation = useNavigation();
  const dispatch = useDispatch<any>();
  const userProfile = useSelector((state: RootState) => state.profile.profile);
  const authUid = useSelector((state: RootState) => state.auth.uid);

  const [themes, setThemes] = useState<Array<ServerTheme | LocalTheme>>([]);
  const [selectedTheme, setSelectedTheme] = useState<ServerTheme | LocalTheme | null>(null);
  const [levels, setLevels] = useState<ServerLevel[]>([]);
  const [allThemeLevels, setAllThemeLevels] = useState<ServerLevel[]>([]);
  const [currentLevelIdx, setCurrentLevelIdx] = useState(0);
  const [userCoins, setUserCoins] = useState(0);
  const [isCategoryComplete, setIsCategoryComplete] = useState(false);
  const [isWaitingForMore, setIsWaitingForMore] = useState(false);

  useEffect(() => {
    loadData();
    if (authUid) {
        dispatch(refreshProfile(authUid));
    }
  }, [authUid]);

  useEffect(() => {
    if (userProfile) {
        setUserCoins(userProfile.coins);
    }
  }, [userProfile]);

  async function loadData() {
    // In local dev mode, we use local/admin/themes instead of imageWordData
    try {
        const local = await getLocalThemes();
        setThemes(local);
    } catch (e) {
        console.error('Failed to load themes', e);
    }
  }

  async function handleThemeSelect(theme: any) {
    setSelectedTheme(theme);
    setIsWaitingForMore(false);
    setIsCategoryComplete(false);

    const completed = userProfile?.completedLevels || [];

    // Load levels for this theme from local admin
    try {
        const themeLevels = await getLevels(theme.id);
        const activeLevels = themeLevels.filter(l => l.isActive);
        setAllThemeLevels(activeLevels);

        // Filter out completed levels
        const remainingLevels = activeLevels.filter(l => !completed.includes(l.id));

        if (remainingLevels.length === 0) {
            setIsWaitingForMore(true);
            setLevels([]);
        } else {
            setLevels(remainingLevels);
            setCurrentLevelIdx(0);
        }
    } catch (e) {
        console.error('Failed to load levels', e);
        Alert.alert('Error', 'Failed to load levels');
    }
  }

  async function handleDeductCoins(amount: number): Promise<boolean> {
    if (!authUid) {return false;}
    const currentCoins = userProfile?.coins || 0;
    if (currentCoins < amount) {return false;}

    // Optimistic update
    setUserCoins(prev => prev - amount);
    
    try {
        await upsertUserProfile({uid: authUid, coins: currentCoins - amount});
        dispatch(loadProfile(authUid));
        return true;
    } catch (e) {
        setUserCoins(currentCoins); // Revert
        return false;
    }
  }

  async function handleWin() {
    if (!selectedTheme || levels.length === 0) {return;}
    const level = levels[currentLevelIdx];

    dispatch(setBestScore({gameId: 'imageWord', score: level.rewardCoins}));

    // Optimistically update coins
    const newCoins = userCoins + level.rewardCoins;
    setUserCoins(newCoins);

    // Save Progress to Server (Background)
    if (authUid) {
        const newCompleted = [...(userProfile?.completedLevels || []), level.id];
        const uniqueCompleted = [...new Set(newCompleted)];
        
        upsertUserProfile({
            uid: authUid, 
            completedLevels: uniqueCompleted,
            coins: newCoins
        }).then(() => {
             // Reload profile to ensure sync
             dispatch(loadProfile(authUid));
        }).catch(e => {
            console.error('Failed to save progress to server', e);
        });
    }

    // Next Level
    if (currentLevelIdx + 1 < levels.length) {
      setCurrentLevelIdx(currentLevelIdx + 1);
    } else {
      setIsCategoryComplete(true);
    }
  }

  if (isWaitingForMore && selectedTheme) {
    const themeName = selectedTheme.title?.ar || selectedTheme.title?.fr || 'هذا التصنيف';
    return (
      <View style={{flex: 1}}>
        <LinearGradient colors={['#4c1d95', '#8b5cf6']} style={{flex: 1}}>
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20}}>
           <View style={{backgroundColor: '#fff', borderRadius: 24, padding: 30, alignItems: 'center', width: '100%', elevation: 5}}>
              <Text style={{fontSize: 60, marginBottom: 20}}>⏳</Text>
              <Text style={{fontSize: 24, fontWeight: 'bold', color: '#334155', marginBottom: 10}}>انتظر قليلاً!</Text>
              <Text style={{fontSize: 16, color: '#64748b', textAlign: 'center', marginBottom: 20}}>
                لقد أنهيت جميع الأسئلة المتاحة حالياً في تصنيف "{themeName}".
                {'\n'}
                نحن نعمل على إضافة أسئلة جديدة قريباً!
              </Text>
              <Button
                title="العودة للقائمة"
                onPress={() => {
                  setIsWaitingForMore(false);
                  setSelectedTheme(null);
                  setLevels([]);
                }}
                style={{marginTop: 20, width: '100%'}}
              />
           </View>
        </View>
        </LinearGradient>
      </View>
    );
  }

  if (isCategoryComplete && selectedTheme) {
    const themeName = selectedTheme.title?.ar || selectedTheme.title?.fr || 'هذا التصنيف';
    return (
      <View style={{flex: 1}}>
        <LinearGradient colors={['#4c1d95', '#8b5cf6']} style={{flex: 1}}>
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20}}>
           <View style={{backgroundColor: '#fff', borderRadius: 24, padding: 30, alignItems: 'center', width: '100%', elevation: 5}}>
              <Text style={{fontSize: 60, marginBottom: 20}}>🏆</Text>
              <Text style={{fontSize: 24, fontWeight: 'bold', color: '#334155', marginBottom: 10}}>مبروك!</Text>
              <Text style={{fontSize: 16, color: '#64748b', textAlign: 'center', marginBottom: 20}}>
                لقد أتممت جميع أسئلة تصنيف "{themeName}" بنجاح.
              </Text>
              <Button
                title="اختيار تصنيف آخر"
                onPress={() => {
                  setIsCategoryComplete(false);
                  setSelectedTheme(null);
                  setLevels([]);
                  setCurrentLevelIdx(0);
                }}
                style={{marginTop: 20, width: '100%'}}
              />
           </View>
        </View>
        </LinearGradient>
      </View>
    );
  }

  if (selectedTheme) {
    if (levels.length === 0) {
      return (
        <View style={{flex: 1, backgroundColor: '#4c1d95', justifyContent: 'center', alignItems: 'center'}}>
             <Text style={{color: '#fff'}}>Loading levels...</Text>
             <Button title="Back" onPress={() => setSelectedTheme(null)} style={{marginTop: 20}} />
        </View>
      );
    }

    const currentLevel = levels[currentLevelIdx];

    return (
      <View style={{flex: 1}}>
        <LinearGradient colors={['#4c1d95', '#8b5cf6']} style={{flex: 1}}>
        <ErrorBoundary>
          <GameView
            level={currentLevel}
            onWin={handleWin}
            onBack={() => {
                setSelectedTheme(null);
                setLevels([]);
            }}
            userCoins={userCoins}
            onDeductCoins={handleDeductCoins}
            levelNumber={allThemeLevels.length > 0 ? (allThemeLevels.length - levels.length + currentLevelIdx + 1) : (currentLevelIdx + 1)}
          />
        </ErrorBoundary>
        </LinearGradient>
      </View>
  );
}

  return (
    <View style={{flex: 1}}>
    <LinearGradient colors={['#4c1d95', '#8b5cf6']} style={{flex: 1}}>
      <View style={styles.screenHeader}>
         {/* Top Bar with Back Button */}
         <View style={{flexDirection: 'row', alignItems: 'center', width: '100%', paddingHorizontal: 20, marginTop: 40, justifyContent: 'space-between'}}>
             <TouchableOpacity onPress={() => navigation.goBack()} style={styles.glassBadgeIcon}>
                <Ionicons name="arrow-back" size={24} color="#fff" />
             </TouchableOpacity>

             <View style={styles.glassBadge}>
                <Text style={{fontWeight: 'bold', color: '#fbbf24', fontSize: 16}}>{userCoins} 🪙</Text>
             </View>
         </View>

         <View style={{width: '100%', alignItems: 'center', marginBottom: 15, marginTop: 10}}>
             <Text style={styles.title}>{t('games.imageWord')}</Text>
             <Text style={styles.subtitle}>اختر التصنيف لتبدأ اللعب</Text>
         </View>
         
         <View style={{flexDirection: 'row', justifyContent: 'center', width: '100%', alignItems: 'center', paddingHorizontal: 20}}>
             <TouchableOpacity 
                onPress={async () => {
                    Alert.alert('Reset', 'Re-loading data...', [], {cancelable: false});
                    try {
                        await AsyncStorage.removeItem('LOCAL_THEMES');
                        await AsyncStorage.removeItem('LOCAL_LEVELS');
                        await AsyncStorage.removeItem('LOCAL_MEMORY_LEVELS');
                        const local = await getLocalThemes();
                        setThemes(local);
                        Alert.alert('Success', 'Data reset complete. ' + local.length + ' themes loaded.');
                    } catch (e) {
                        Alert.alert('Error', 'Reset failed');
                    }
                }}
                style={[styles.glassBadge, {flexDirection: 'row', gap: 5}]}
             >
                 <Ionicons name="refresh" size={16} color="#fff" />
                 <Text style={{color: '#fff', fontSize: 12}}>تحديث البيانات</Text>
             </TouchableOpacity>
         </View>
      </View>

      <ScrollView contentContainerStyle={styles.grid}>
        {themes.map(theme => (
          <ThemeCard
            key={theme.id}
            theme={theme}
            onPress={() => handleThemeSelect(theme)}
          />
        ))}

        <View style={{width: '100%', marginTop: 30, padding: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)', alignItems: 'center'}}>
            <Text style={{fontSize: 12, color: 'rgba(255,255,255,0.6)', marginBottom: 10}}>أدوات المطور (إصلاح المشاكل)</Text>
            <Button 
                title="مسح الذاكرة المؤقتة (إصلاح)" 
                variant="danger"
                onPress={() => {
                    Alert.alert(
                        'تأكيد',
                        'هل أنت متأكد من مسح جميع البيانات؟ سيتم تسجيل الخروج وفقدان التقدم المحلي.',
                        [
                            {text: 'إلغاء', style: 'cancel'},
                            {text: 'نعم، امسح', style: 'destructive', onPress: async () => {
                                try {
                                    await AsyncStorage.clear();
                                    // Also reload profile to clear state
                                    dispatch(loadProfile('guest'));
                                    // Force reload themes
                                    const local = await getLocalThemes();
                                    setThemes(local);
                                    Alert.alert('تم', 'تم مسح الذاكرة. يرجى إعادة تشغيل التطبيق.', [{text: 'OK'}]);
                                } catch (e) {
                                    Alert.alert('خطأ', 'فشل مسح الذاكرة');
                                }
                            }}
                        ]
                    );
                }}
            />
        </View>
      </ScrollView>
    </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  screenHeader: {paddingBottom: 10, alignItems: 'center'},
  title: {fontSize: 32, fontWeight: '900', color: '#fff', marginBottom: 5},
  subtitle: {fontSize: 16, color: 'rgba(255,255,255,0.8)'},
  
  grid: {padding: 15, flexDirection: 'row', flexWrap: 'wrap', gap: 15, justifyContent: 'center', paddingBottom: 50},

  // Theme Card
  themeCard: {
    width: (width - 45) / 2, 
    aspectRatio: 1, 
    borderRadius: 24, 
    elevation: 8, 
    shadowColor: '#000', 
    shadowOpacity: 0.3, 
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 4},
    marginBottom: 5
  },
  themeGradient: {
    flex: 1, 
    borderRadius: 24, 
    alignItems: 'center', 
    justifyContent: 'center', 
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)'
  },
  iconContainer: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center', marginBottom: 10
  },
  themeIcon: {fontSize: 30},
  themeTitle: {fontSize: 16, fontWeight: 'bold', color: '#fff', textAlign: 'center', marginBottom: 10},
  playButton: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15
  },

  // Game View
  gameContainer: {flex: 1, padding: 20, paddingTop: StatusBar.currentHeight || 40},
  header: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: 20},
  glassBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  glassBadgeIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },

  imageWrapper: {
    width: '100%', height: 240, backgroundColor: '#fff', borderRadius: 24,
    marginBottom: 30, elevation: 8, shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.2, shadowRadius: 8,
    padding: 5, alignItems: 'center', justifyContent: 'center', overflow: 'hidden'
  },
  gameImage: {width: '100%', height: '100%', borderRadius: 20},
  imageOverlay: {position: 'absolute', bottom: 0, left: 0, right: 0, height: 60, borderBottomLeftRadius: 20, borderBottomRightRadius: 20},
  rewardBadge: {
    position: 'absolute', top: 15, right: 15,
    backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
    elevation: 4
  },
  rewardText: {fontWeight: 'bold', color: '#d97706'},

  slotsRow: {flexDirection: 'row', gap: 8, marginBottom: 40, flexWrap: 'wrap', justifyContent: 'center', minHeight: 60},
  slot: {
    width: 48, height: 54, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center', justifyContent: 'center',
    elevation: 3, shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, shadowRadius: 2
  },
  slotSuccess: {backgroundColor: '#dcfce7', borderWidth: 2, borderColor: '#22c55e'},
  slotError: {backgroundColor: '#fee2e2', borderWidth: 2, borderColor: '#ef4444'},
  slotLocked: {backgroundColor: '#e0e7ff', borderWidth: 2, borderColor: '#6366f1'},
  slotText: {fontSize: 26, fontWeight: 'bold', color: '#334155'},
  slotTextLocked: {color: '#4338ca'},

  controlsRow: {width: '100%', alignItems: 'center', gap: 20},
  keyboard: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', width: '100%'},
  key: {
    width: 44, height: 48, backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    elevation: 2, shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, shadowRadius: 2
  },
  keyText: {fontSize: 20, fontWeight: 'bold', color: '#1e293b'},

  hintBtn: {marginTop: 10, borderRadius: 25, elevation: 4},
  hintGradient: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 20, paddingVertical: 10, borderRadius: 25
  },
  hintCost: {fontWeight: 'bold', color: '#fff', fontSize: 18},

  // Modal Styles
  modalOverlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center', padding: 20},
  modalCard: {backgroundColor: '#fff', borderRadius: 30, padding: 30, width: '100%', maxWidth: 350, alignItems: 'center', elevation: 10},
  modalTitle: {fontSize: 32, fontWeight: '900', color: '#10b981', marginBottom: 10},
  modalSub: {fontSize: 18, color: '#64748b', textAlign: 'center', marginBottom: 20},
  rewardRow: {flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#fff7ed', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, marginBottom: 20},
  nextBtn: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 15, borderRadius: 20, width: '100%'}
});
