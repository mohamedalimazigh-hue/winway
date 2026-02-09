import React, {useState, useEffect, useRef} from 'react';
import {Text} from '@components/Text';
import {View, StyleSheet, TouchableOpacity, Alert, Modal, Animated, Easing, StatusBar, Platform} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Ionicons} from '@expo/vector-icons';
import {useNavigation} from '@react-navigation/native';
import {useDispatch} from 'react-redux';
import {setBestScore} from '@features/games/gamesSlice';
import {callGrantGameReward} from '@services/local/functions';
import {getUserProfile, upsertUserProfile, syncUserFromCloud} from '@services/sync/userSync';
import {getCurrentUid} from '@services/local/functions';
import {Audio} from 'expo-av';
import {getMusicLevels, MusicLevel} from '@services/local/admin/music';
import {getAudioSource} from '@services/audioRegistry';
import {showAdWithCallback} from '@services/ads';
import {t} from '@app/i18n';

// --- Components ---

function FailModal({
  visible,
  reason,
  userCoins,
  onPayRetry,
  onWatchAdRetry,
  onQuit,
}: {
  visible: boolean;
  reason: 'timeout' | 'wrong' | null;
  userCoins: number;
  onPayRetry: () => void;
  onWatchAdRetry: () => void;
  onQuit: () => void;
}) {
  if (!visible || !reason) return null;

  const title = reason === 'timeout' ? t('musicQuiz.timeoutTitle') : t('musicQuiz.wrongTitle');
  const message = reason === 'timeout' ? t('musicQuiz.timeoutMsg') : t('musicQuiz.wrongMsg');
  const canPay = userCoins >= 20;

  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalEmoji}>{reason === 'timeout' ? '⏳' : '❌'}</Text>
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalMessage}>{message}</Text>

          <View style={styles.modalButtons}>
            {/* Pay to Retry */}
            <TouchableOpacity onPress={onPayRetry} style={[styles.modalBtn, !canPay && styles.modalBtnDisabled]}>
              <LinearGradient
                colors={canPay ? ['#f59e0b', '#d97706'] : ['#9ca3af', '#6b7280']}
                style={styles.modalBtnGradient}
              >
                <Text style={styles.modalBtnText}>
                   {t('musicQuiz.payRetry')} {canPay ? '✓' : ''}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* Watch Ad */}
            <TouchableOpacity onPress={onWatchAdRetry} style={styles.modalBtn}>
              <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.modalBtnGradient}>
                <Text style={styles.modalBtnText}>{t('musicQuiz.watchRetry')}</Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* Quit */}
            <TouchableOpacity onPress={onQuit} style={styles.modalBtnTextOnly}>
              <Text style={styles.modalBtnTextLink}>{t('musicQuiz.quit')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// --- Visualizer Component ---
function AudioPulse({isPlaying, onPress}: {isPlaying: boolean; onPress: () => void}) {
  const anim = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === 'web') return;

    if (isPlaying) {
      Animated.loop(
        Animated.timing(anim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        })
      ).start();
      Animated.loop(
        Animated.timing(rotate, {
          toValue: 1,
          duration: 4000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      anim.setValue(0);
      rotate.setValue(0);
    }
  }, [isPlaying, anim, rotate]);

  const scale1 = anim.interpolate({inputRange: [0, 1], outputRange: [1, 1.8]});
  const opacity1 = anim.interpolate({inputRange: [0, 0.5, 1], outputRange: [0.8, 0.4, 0]});

  const scale2 = anim.interpolate({inputRange: [0, 1], outputRange: [1, 1.4]});
  const opacity2 = anim.interpolate({inputRange: [0, 0.5, 1], outputRange: [0.6, 0.2, 0]});

  const spin = rotate.interpolate({inputRange: [0, 1], outputRange: ['0deg', '360deg']});

  return (
    <View style={styles.visualizerContainer}>
      {/* Pulse Waves */}
      {isPlaying && (
        <>
          <Animated.View style={[styles.pulseRing, {transform: [{scale: scale1}], opacity: opacity1, borderColor: '#f472b6'}]} />
          <Animated.View style={[styles.pulseRing, {transform: [{scale: scale2}], opacity: opacity2, borderColor: '#22d3ee'}]} />
          {/* Rotating Dashed Ring */}
          <Animated.View style={[styles.dashedRing, {transform: [{rotate: spin}]}]} />
        </>
      )}

      {/* Main Button */}
      <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
        <LinearGradient
          colors={isPlaying ? ['#ec4899', '#8b5cf6'] : ['#3b82f6', '#1d4ed8']}
          style={styles.playButtonMain}
        >
          <Ionicons name={isPlaying ? "pause" : "play"} size={32} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
}

// --- Sub-Component: Game View ---
function GameView({
  level,
  onWin,
  onFail,
  userCoins,
  levelNumber,
}: {
  level: MusicLevel;
  onWin: () => void;
  onFail: (reason: 'timeout' | 'wrong') => void;
  userCoins: number;
  levelNumber: number;
}) {
  const [sound, setSound] = useState<Audio.Sound>();
  const [isPlaying, setIsPlaying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [shuffledOptions, setShuffledOptions] = useState<string[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);

  useEffect(() => {
    let createdSound: Audio.Sound | undefined;
    async function init() {
      try {
        const source = getAudioSource(level.audioKey || level.audioUrl);
        if (!source) {return;}
        const {sound: newSound} = await Audio.Sound.createAsync(source);
        createdSound = newSound;
        setSound(newSound);
        if (Platform.OS !== 'web') {
          await newSound.playAsync();
          setIsPlaying(true);
        }
        newSound.setOnPlaybackStatusUpdate((status) => {
            if (status.isLoaded && status.didJustFinish) {
                setIsPlaying(false);
            }
        });
      } catch (e) {
        console.error('Failed to load sound', e);
      }
    }
    const opts = [...level.options].sort(() => 0.5 - Math.random());
    setShuffledOptions(opts);
    setTimeLeft(30);
    setIsAnswerChecked(false);
    setSelectedOption(null);
    setIsPlaying(false);
    init();
    return () => {
      try { createdSound?.unloadAsync(); } catch {}
    };
  }, [level]);

  useEffect(() => {
    // Timer
    if (timeLeft > 0 && !isAnswerChecked) {
      const timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0 && !isAnswerChecked) {
        setIsAnswerChecked(true);
        if (sound) {
          sound.stopAsync();
          setIsPlaying(false);
        }
        setTimeout(() => onFail('timeout'), 1000);
    }
  }, [timeLeft, isAnswerChecked, onFail, sound]);

  async function togglePlay() {
      if (!sound) {return;}
      if (isPlaying) {
          await sound.pauseAsync();
          setIsPlaying(false);
      } else {
          await sound.playAsync();
          setIsPlaying(true);
      }
  }

  function handleSelect(option: string) {
      if (isAnswerChecked) {return;}

      setSelectedOption(option);
      setIsAnswerChecked(true);

      // Stop sound if playing
      if (sound) {
          sound.stopAsync();
          setIsPlaying(false);
      }

      if (option === level.correctAnswer) {
          setTimeout(onWin, 1500);
      } else {
          setTimeout(() => onFail('wrong'), 1500);
      }
  }

  return (
    <View style={styles.gameContainer}>
        {/* Header: Timer & Level */}
            <View style={styles.header}>
                <View style={styles.glassBadge}>
                    <Ionicons name={timeLeft < 10 ? "alarm" : "time-outline"} size={18} color={timeLeft < 10 ? '#fca5a5' : '#fff'} style={{marginRight: 5}} />
                    <Text style={[styles.timerText, timeLeft < 10 && styles.redText]}>{timeLeft}s</Text>
                </View>

            <View style={styles.glassBadge}>
                <Ionicons name="musical-notes-outline" size={18} color="#fff" style={{marginRight: 5}} />
                <Text style={styles.levelText}>{levelNumber}</Text>
            </View>

            <View style={styles.glassBadge}>
                <Text style={{marginRight: 5, fontSize: 16}}>🪙</Text>
                <Text style={styles.coinsText}>{userCoins}</Text>
            </View>
        </View>

        {/* Player Section */}
        <View style={styles.playerSection}>
            <Text style={styles.gameTitle}>{t('musicQuiz.title')}</Text>
            <AudioPulse isPlaying={isPlaying} onPress={togglePlay} />
            <Text style={styles.questionText}>{t('musicQuiz.question')}</Text>
        </View>

        {/* Options */}
        <View style={styles.optionsContainer}>
            {shuffledOptions.map((opt, idx) => {
                let gradientColors: [string, string] = ['#fff', '#f8fafc'];
                let borderColor = 'transparent';
                let textColor = '#374151';

                if (isAnswerChecked) {
                    if (opt === level.correctAnswer) {
                        gradientColors = ['#22c55e', '#16a34a'];
                        textColor = '#fff';
                    } else if (opt === selectedOption) {
                        gradientColors = ['#ef4444', '#dc2626'];
                        textColor = '#fff';
                    }
                } else if (isAnswerChecked && opt !== level.correctAnswer && opt !== selectedOption) {
                     // Dimmed
                }

                const isDim = (isAnswerChecked && opt !== level.correctAnswer && opt !== selectedOption);
                return (
                    <TouchableOpacity
                        key={idx}
                        onPress={() => handleSelect(opt)}
                        disabled={isAnswerChecked}
                        activeOpacity={0.9}
                        style={{width: '100%', opacity: isDim ? 0.5 : 1}}
                    >
                        <LinearGradient
                            colors={gradientColors}
                            style={[styles.optionBtn, {borderColor}]}
                        >
                            <Text style={[styles.optionText, {color: textColor}]}>{opt}</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                );
            })}
        </View>

        {/* Feedback Overlay */}
        {isAnswerChecked && (
             <View style={styles.feedbackContainer}>
                 {selectedOption === level.correctAnswer ? (
                     <Text style={styles.feedbackEmoji}>🎉</Text>
                 ) : (
                     <Text style={styles.feedbackEmoji}>❌</Text>
                 )}
             </View>
        )}
    </View>
  );
}

// --- Main Screen ---
export function MusicQuizScreen() {
  const nav = useNavigation();
  const dispatch = useDispatch();

  const [levels, setLevels] = useState<MusicLevel[]>([]);
  const [currentLevelIdx, setCurrentLevelIdx] = useState(0);
  const [userCoins, setUserCoins] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isComplete, setIsComplete] = useState(false);
  const [allLevelsCount, setAllLevelsCount] = useState(0);

  // Modal State
  const [failModalVisible, setFailModalVisible] = useState(false);
  const [failReason, setFailReason] = useState<'timeout' | 'wrong' | null>(null);

  useEffect(() => {
    init();
  }, []);

  async function init() {
    setLoading(true);
    // 1. Load User Profile
    const uid = await getCurrentUid();
    let completed: string[] = [];
    if (uid) {
        // Try sync from cloud first
        await syncUserFromCloud(uid);
        const profile = await getUserProfile(uid);
        if (profile) {
            setUserCoins(profile.coins);
            completed = profile.completedLevels || []; // reusing generic field, or create specific musicCompleted
            // Note: In a real app we might want separate fields, but for this demo reusing is fine if IDs are unique.
            // But Music IDs are 'm1', 'm2' and Image IDs are 'l1', 'l2', 'c1'. So unique enough.
        }
    }

    // 2. Load Levels
    const allLevels = await getMusicLevels();
    const activeLevels = allLevels.filter(l => l.isActive);
    setAllLevelsCount(activeLevels.length);

    // 3. Filter completed
    const remaining = activeLevels.filter(l => !completed.includes(l.id));

    if (remaining.length === 0) {
        setIsComplete(true);
    } else {
        setLevels(remaining);
        setCurrentLevelIdx(0);
    }
    setLoading(false);
  }

  async function handleWin() {
    const level = levels[currentLevelIdx];

    // Reward
    callGrantGameReward('music_quiz', currentLevelIdx + 1, level.coins);
    dispatch(setBestScore({gameId: 'musicQuiz', score: level.coins}));
    setUserCoins(prev => prev + level.coins);

    // Save Progress
    const uid = await getCurrentUid();
    if (uid) {
        const profile = await getUserProfile(uid);
        if (profile) {
             // We use the same 'completedLevels' array.
             // Ensure IDs don't clash. Music IDs start with 'm'.
            const newCompleted = [...(profile.completedLevels || []), level.id];
            const uniqueCompleted = [...new Set(newCompleted)];
            await upsertUserProfile({uid, completedLevels: uniqueCompleted});
        }
    }

    nextLevel();
  }

  async function handleDeductCoins(amount: number): Promise<boolean> {
    const uid = await getCurrentUid();
    if (!uid) {return false;}

    const profile = await getUserProfile(uid);
    if (!profile || profile.coins < amount) {return false;}

    profile.coins -= amount;
    await upsertUserProfile(profile);
    setUserCoins(profile.coins);
    return true;
  }

  function handleFail(reason: 'timeout' | 'wrong') {
    setFailReason(reason);
    setFailModalVisible(true);
  }

  async function onPayRetry() {
    if (userCoins >= 20) {
      const success = await handleDeductCoins(20);
      if (success) {
        setFailModalVisible(false);
        setRetryKey(k => k + 1);
      } else {
        Alert.alert('Error', 'Failed to deduct coins');
      }
    } else {
      Alert.alert('Not enough coins', 'Watch an ad instead?', [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Watch Ad', onPress: onWatchAdRetry},
      ]);
    }
  }

  function onWatchAdRetry() {
    setFailModalVisible(false); // Hide modal while ad plays (or keep it and show loading?)
    // Actually, usually we hide it.
    showAdWithCallback(
      () => {
        // On Reward
        setRetryKey(k => k + 1);
      },
      () => {
        // On Cancel/Fail
        // Re-show modal if they cancelled
        setFailModalVisible(true);
      }
    );
  }

  function onQuit() {
    setFailModalVisible(false);
    nav.goBack();
  }

  const [retryKey, setRetryKey] = useState(0);

  function nextLevel() {
      if (currentLevelIdx + 1 < levels.length) {
          setCurrentLevelIdx(prev => prev + 1);
          setRetryKey(0);
      } else {
          setIsComplete(true);
      }
  }

  if (loading) {
      return (
          <View style={{flex: 1, backgroundColor: '#4c1d95', justifyContent: 'center', alignItems: 'center'}}>
              <Text style={{color: '#fff'}}>{t('musicQuiz.loading')}</Text>
          </View>
      );
  }

  if (isComplete) {
      return (
        <View style={{flex: 1}}>
        <LinearGradient colors={['#4c1d95', '#8b5cf6']} style={{flex: 1}}>
            <View style={styles.center}>
                <View style={styles.successCard}>
                    <Text style={styles.bigEmoji}>🎵</Text>
                    <Text style={styles.title}>{t('musicQuiz.completedTitle')}</Text>
                    <Text style={styles.subtitle}>{t('musicQuiz.completedSub')}</Text>
                    <Text style={styles.waitText}>{t('musicQuiz.waitUpdate')}</Text>
                    <TouchableOpacity onPress={() => nav.goBack()} style={{width: '100%'}}>
                        <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.primaryBtn}>
                            <Text style={{color: '#fff', fontWeight: 'bold', fontSize: 18}}>{t('musicQuiz.backMenu')}</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </View>
        </LinearGradient>
        </View>
      );
  }

  // Calculate global level number
  // Total Active = allLevelsCount
  // Remaining = levels.length
  // Current relative = currentLevelIdx
  // Completed count = allLevelsCount - levels.length
  // Current Global = Completed count + currentLevelIdx + 1
  const globalLevelNum = (allLevelsCount - levels.length) + currentLevelIdx + 1;

  return (
    <View style={{flex: 1}}>
    <LinearGradient colors={['#4c1d95', '#8b5cf6']} style={{flex: 1}}>
        <StatusBar barStyle="light-content" />

        {/* Back Button */}
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <GameView
            key={`${levels[currentLevelIdx].id}-${retryKey}`} // Force reset on level change or retry
            level={levels[currentLevelIdx]}
            onWin={handleWin}
            onFail={handleFail}
            userCoins={userCoins}
            levelNumber={globalLevelNum}
        />

        <FailModal
          visible={failModalVisible}
          reason={failReason}
          userCoins={userCoins}
          onPayRetry={onPayRetry}
          onWatchAdRetry={onWatchAdRetry}
          onQuit={onQuit}
        />
    </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
    center: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20},
    gameContainer: {flex: 1, paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 60 : 80, paddingHorizontal: 20},
    header: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 40},
    
    glassBadge: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
    },
    
    timerText: {color: '#fff', fontWeight: 'bold', fontSize: 16},
    redText: {color: '#fca5a5'},
    levelText: {color: '#fff', fontWeight: 'bold', fontSize: 16},
    coinsText: {color: '#fbbf24', fontWeight: 'bold', fontSize: 16},
    
    playerSection: {alignItems: 'center', marginVertical: 20},
    gameTitle: {fontSize: 24, fontWeight: '900', color: '#fff', marginBottom: 40, fontStyle: 'italic'},
    
    // Visualizer Styles
    visualizerContainer: {width: 140, height: 140, justifyContent: 'center', alignItems: 'center', marginBottom: 20},
    playButtonMain: {width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', shadowColor: '#ec4899', shadowOffset: {width: 0, height: 0}, shadowOpacity: 0.5, shadowRadius: 20, elevation: 10, borderWidth: 2, borderColor: '#fff'},
    pulseRing: {position: 'absolute', width: 80, height: 80, borderRadius: 40, borderWidth: 4},
    dashedRing: {position: 'absolute', width: 110, height: 110, borderRadius: 55, borderWidth: 2, borderColor: '#8b5cf6', borderStyle: 'dashed'},

    questionText: {fontSize: 20, color: 'rgba(255,255,255,0.8)', marginTop: 20, fontWeight: '600'},
    
    optionsContainer: {gap: 15, marginTop: 20},
    optionBtn: {padding: 18, borderRadius: 20, borderWidth: 1, borderColor: 'transparent', shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, shadowRadius: 3, elevation: 2},
    optionText: {fontSize: 18, textAlign: 'center', fontWeight: 'bold'},
    
    feedbackContainer: {position: 'absolute', top: '40%', alignSelf: 'center', padding: 20, backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 30, shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.2, shadowRadius: 10, elevation: 10},
    feedbackEmoji: {fontSize: 60},
    
    successCard: {backgroundColor: '#fff', borderRadius: 30, padding: 40, alignItems: 'center', width: '100%', elevation: 10},
    bigEmoji: {fontSize: 80, marginBottom: 20},
    title: {fontSize: 24, fontWeight: 'bold', color: '#1f2937', marginBottom: 8, textAlign: 'center'},
    subtitle: {fontSize: 16, color: '#6b7280', marginBottom: 24, textAlign: 'center'},
    waitText: {fontSize: 14, color: '#9ca3af', marginBottom: 24},
    
    primaryBtn: {padding: 18, borderRadius: 20, alignItems: 'center', justifyContent: 'center'},
    
    backButton: {
        position: 'absolute', top: StatusBar.currentHeight ? StatusBar.currentHeight + 10 : 40, left: 20, zIndex: 10, 
        width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
    },

    // Modal Styles
    modalOverlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center', padding: 20},
    modalCard: {backgroundColor: '#fff', borderRadius: 30, padding: 30, width: '100%', maxWidth: 350, alignItems: 'center', shadowColor: '#000', shadowOffset: {width: 0, height: 10}, shadowOpacity: 0.25, shadowRadius: 20, elevation: 10},
    modalEmoji: {fontSize: 60, marginBottom: 16},
    modalTitle: {fontSize: 24, fontWeight: '900', color: '#1f2937', marginBottom: 8, textAlign: 'center'},
    modalMessage: {fontSize: 16, color: '#6b7280', marginBottom: 24, textAlign: 'center'},
    modalButtons: {width: '100%', gap: 12},
    modalBtn: {width: '100%', borderRadius: 16, overflow: 'hidden', shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3},
    modalBtnDisabled: {opacity: 0.6},
    modalBtnGradient: {paddingVertical: 16, alignItems: 'center'},
    modalBtnText: {color: '#fff', fontSize: 16, fontWeight: '700'},
    modalBtnTextOnly: {paddingVertical: 12, alignItems: 'center'},
    modalBtnTextLink: {color: '#6b7280', fontSize: 16, fontWeight: '600'},
});
