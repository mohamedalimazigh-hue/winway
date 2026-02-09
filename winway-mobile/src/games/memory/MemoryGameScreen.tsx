import React, {useEffect, useState} from 'react';
import {Text} from '@components/Text';
import {TouchableOpacity, View, StyleSheet, Alert, Modal, Dimensions, Image} from 'react-native';
import {useDispatch} from 'react-redux';
import {setBestScore} from '@features/games/gamesSlice';
import {useNavigation} from '@react-navigation/native';
import {LinearGradient} from 'expo-linear-gradient';
import {Ionicons} from '@expo/vector-icons';
import {getCurrentUid} from '@services/local/functions';
import {getUserProfile, upsertUserProfile, syncUserFromCloud} from '@services/sync/userSync';
import {getMemoryLevels, MemoryLevel, MEMORY_THEMES} from '@services/local/admin/memory';
import {Jalal} from '@components/Jalal';
import {isRTL} from '@app/i18n';
import {callGrantGameReward} from '@services/local/functions';

const {width} = Dimensions.get('window');

type Card = {id: number; content: string; matched: boolean; isFlipped: boolean}

function shuffle<T>(arr: T[]) {
  return arr.sort(() => Math.random() - 0.5);
}

function LevelCompleteModal({
  visible,
  onNext,
  score,
  levelNumber,
}: {
  visible: boolean;
  onNext: () => void;
  score: number;
  levelNumber: number;
}) {
  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Jalal context="win" mood="celebrate" lang={isRTL() ? 'ar' : 'fr'} style={{marginBottom: 10}} />
          <Text style={{fontSize: 60, marginBottom: 10}}>🎉</Text>
          <Text style={styles.modalTitle}>ممتاز!</Text>
          <Text style={styles.modalSubtitle}>لقد أكملت المستوى {levelNumber}</Text>

          <View style={styles.rewardBox}>
             <Text style={styles.rewardText}>+{score} 🪙</Text>
          </View>

          <TouchableOpacity onPress={onNext} style={{width: '100%'}}>
             <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.primaryBtn}>
                <Text style={{color: '#fff', fontWeight: 'bold', fontSize: 18}}>المستوى التالي ➡️</Text>
             </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

function GameView({
    level,
    onWin,
    onFail,
    userCoins,
    levelNumber,
    onDeductCoins,
}: {
    level: MemoryLevel;
    onWin: (score: number) => void;
    onFail: () => void;
    userCoins: number;
    levelNumber: number;
    onDeductCoins: (amount: number) => Promise<boolean>;
}) {
    const [cards, setCards] = useState<Card[]>([]);
    const [opened, setOpened] = useState<number[]>([]);
    const [timeLeft, setTimeLeft] = useState(level.timeLimit);
    const [isGameActive, setIsGameActive] = useState(true);
    const [combo, setCombo] = useState(0);
    const [scoreMultiplier, setScoreMultiplier] = useState(1);
    const [isPeeking, setIsPeeking] = useState(false);

    useEffect(() => {
        // Prepare cards
        const themeIcons = MEMORY_THEMES[level.theme] || MEMORY_THEMES.fruits;
        // Select needed icons (pairsCount)
        const selectedIcons = themeIcons.slice(0, level.pairsCount);

        // Create pairs
        const deck = [...selectedIcons, ...selectedIcons].map((content, idx) => ({
            id: idx,
            content,
            matched: false,
            isFlipped: false,
        }));

        setCards(shuffle(deck));
        setTimeLeft(level.timeLimit);
        setIsGameActive(true);
        setOpened([]);
        setCombo(0);
        setScoreMultiplier(1);
    }, [level]);

    async function handlePeek() {
        if (!isGameActive || isPeeking) return;
        
        const success = await onDeductCoins(50);
        if (!success) {
            Alert.alert('عفواً', 'لا تملك عملات كافية (50 🪙)!');
            return;
        }

        setIsPeeking(true);
        // Flip all cards
        setCards(prev => prev.map(c => ({...c, isFlipped: true})));

        // Flip back after 2 seconds
        setTimeout(() => {
            setCards(prev => prev.map(c => ({...c, isFlipped: false})));
            setIsPeeking(false);
        }, 2000);
    }

    useEffect(() => {
        if (!isGameActive) {return;}

        if (timeLeft > 0) {
            const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
            return () => clearInterval(timer);
        } else {
            // Time up
            setIsGameActive(false);
            onFail();
        }
    }, [timeLeft, isGameActive, onFail]);

    function openCard(index: number) {
        if (!isGameActive || isPeeking) {return;}
        if (opened.includes(index)) {return;} // Already selecting
        if (cards[index].matched || cards[index].isFlipped) {return;} // Already matched or flipped

        // Flip card
        const newCards = [...cards];
        newCards[index].isFlipped = true;
        setCards(newCards);

        const newOpened = [...opened, index];
        setOpened(newOpened);

        if (newOpened.length === 2) {
            const [idx1, idx2] = newOpened;
            if (newCards[idx1].content === newCards[idx2].content) {
                // Match!
                newCards[idx1].matched = true;
                newCards[idx2].matched = true;
                setCards(newCards);
                setOpened([]);
                
                // Combo Logic
                const newCombo = combo + 1;
                setCombo(newCombo);
                if (newCombo > 1) {
                    // Visual feedback could be added here
                }

                // Check Win
                if (newCards.every(c => c.matched)) {
                    setIsGameActive(false);
                    // Score Calculation: TimeLeft * 10 + (Combo * 5)
                    const baseScore = Math.max(0, timeLeft) * 10;
                    const comboBonus = newCombo * 20; 
                    const totalScore = baseScore + comboBonus;
                    setTimeout(() => onWin(totalScore), 500);
                }
            } else {
                // No Match - Flip back after delay
                setCombo(0); // Reset combo
                setTimeout(() => {
                    setCards(prev => prev.map((c, i) =>
                        (i === idx1 || i === idx2) ? {...c, isFlipped: false} : c
                    ));
                    setOpened([]);
                }, 800);
            }
        }
    }

    // Calculate grid dimensions
    const totalCards = level.pairsCount * 2;
    let cols = 3;
    if (totalCards >= 12) {cols = 4;}
    if (totalCards >= 20) {cols = 5;}

    const gap = 10;
    const padding = 15;
    const availableWidth = width - (padding * 2) - ((cols - 1) * gap);
    const cardSize = availableWidth / cols;

    return (
        <View style={styles.gameContainer}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerItem}>
                    <Text style={styles.headerLabel}>الوقت</Text>
                    <LinearGradient colors={timeLeft < 10 ? ['#ef4444', '#b91c1c'] : ['#3b82f6', '#1d4ed8']} style={styles.glassBadge}>
                        <Ionicons name="time" size={16} color="#fff" />
                        <Text style={styles.glassText}>{timeLeft}s</Text>
                    </LinearGradient>
                </View>

                <View style={styles.headerItem}>
                    <Text style={styles.headerLabel}>المستوى</Text>
                    <LinearGradient colors={['#8b5cf6', '#6d28d9']} style={styles.glassBadge}>
                        <Ionicons name="flag" size={16} color="#fff" />
                        <Text style={styles.glassText}>{levelNumber}</Text>
                    </LinearGradient>
                </View>

                <View style={styles.headerItem}>
                    <Text style={styles.headerLabel}>العملات</Text>
                    <LinearGradient colors={['#f59e0b', '#d97706']} style={styles.glassBadge}>
                        <Text style={{fontSize: 14}}>🪙</Text>
                        <Text style={styles.glassText}>{userCoins}</Text>
                    </LinearGradient>
                </View>
            </View>

            {/* Combo Indicator */}
            {combo > 1 && (
                <View style={styles.comboContainer}>
                    <Text style={styles.comboText}>🔥 Combo x{combo}!</Text>
                </View>
            )}

            {/* Grid */}
            <View style={[styles.gridContainer, {gap}]}>
                {cards.map((card, i) => (
                    <TouchableOpacity
                        key={i}
                        style={[
                            styles.card,
                            {width: cardSize, height: cardSize},
                            card.matched && styles.cardMatched,
                        ]}
                        onPress={() => openCard(i)}
                        activeOpacity={0.8}
                        disabled={card.matched || card.isFlipped}
                    >
                        {(!card.isFlipped && !card.matched) ? (
                            <LinearGradient colors={['#fbbf24', '#d97706']} style={styles.cardFace}>
                                <Image 
                                    source={require('@assets/images/logo.png')} 
                                    style={{width: '60%', height: '60%', opacity: 0.9}} 
                                    resizeMode="contain"
                                />
                            </LinearGradient>
                        ) : (
                            <View style={[styles.cardFace, {backgroundColor: '#fff'}]}>
                                <Text style={{fontSize: cardSize * 0.5}}>{card.content}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                ))}
            </View>

            {/* Boosters Footer */}
            <View style={styles.footer}>
                <TouchableOpacity onPress={handlePeek} disabled={isPeeking || userCoins < 50} style={styles.boosterBtn}>
                    <LinearGradient 
                        colors={userCoins >= 50 ? ['#10b981', '#059669'] : ['#94a3b8', '#64748b']} 
                        style={styles.boosterGradient}
                    >
                        <Ionicons name="eye" size={24} color="#fff" />
                        <View>
                            <Text style={styles.boosterTitle}>كشف</Text>
                            <Text style={styles.boosterCost}>50 🪙</Text>
                        </View>
                    </LinearGradient>
                </TouchableOpacity>
            </View>
        </View>
    );
}

export function MemoryGameScreen() {
  const dispatch = useDispatch();
  const nav = useNavigation();

  const [levels, setLevels] = useState<MemoryLevel[]>([]);
  const [currentLevelIdx, setCurrentLevelIdx] = useState(0);
  const [userCoins, setUserCoins] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isComplete, setIsComplete] = useState(false);
  const [showLevelModal, setShowLevelModal] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [lastScore, setLastScore] = useState(0);

  useEffect(() => {
      init();
  }, []);

  async function init() {
      setLoading(true);
      const uid = await getCurrentUid();
      let completed: string[] = [];
      if (uid) {
          // Sync
          await syncUserFromCloud(uid);
          const profile = await getUserProfile(uid);
          if (profile) {
              setUserCoins(profile.coins);
              completed = profile.completedLevels || [];
          }
      }

      const allLevels = await getMemoryLevels();
      const activeLevels = allLevels.filter(l => l.isActive);

      // Filter completed
      const remaining = activeLevels.filter(l => !completed.includes(l.id));

      if (remaining.length === 0) {
          setIsComplete(true);
      } else {
          setLevels(remaining);
          setCurrentLevelIdx(0);
      }
      setLoading(false);
  }

  async function handleWin(score: number) {
        console.log('handleWin called', score);
        const level = levels[currentLevelIdx];

        // Reward
        callGrantGameReward('memory', 1, score);
        dispatch(setBestScore({gameId: 'memory', score}));
        setUserCoins(prev => prev + score);
        setLastScore(score);

        // Show Modal immediately to prevent UI lag
        setShowLevelModal(true);

        // Save Progress (Background)
        const uid = await getCurrentUid();
        if (uid) {
            const profile = await getUserProfile(uid);
            if (profile) {
                const newCompleted = [...(profile.completedLevels || []), level.id];
                const uniqueCompleted = [...new Set(newCompleted)];
                upsertUserProfile({uid, completedLevels: uniqueCompleted}).catch(err => 
                    console.error("Failed to save progress", err)
                );
            }
        }
    }

  function handleNextLevel() {
      setShowLevelModal(false);
      // Next Level
      if (currentLevelIdx + 1 < levels.length) {
          setCurrentLevelIdx(prev => prev + 1);
          setRetryKey(0);
      } else {
          setIsComplete(true);
      }
  }

  function handleFail() {
      Alert.alert("Time's Up! ⏳", 'Try again?', [
          {text: 'Retry', onPress: () => setRetryKey(k => k + 1)},
          {text: 'Quit', style: 'cancel', onPress: () => nav.goBack()},
      ]);
  }

  if (loading) {
      return (
          <View style={{flex: 1, backgroundColor: '#4c1d95', justifyContent: 'center', alignItems: 'center'}}>
              <Text style={{color: '#fff'}}>Loading...</Text>
          </View>
      );
  }

  if (isComplete) {
      return (
        <View style={{flex: 1}}>
        <LinearGradient colors={['#4c1d95', '#8b5cf6']} style={{flex: 1}}>
            <View style={styles.center}>
                <View style={styles.completeCard}>
                    <Text style={{fontSize: 60, marginBottom: 20}}>🧠</Text>
                    <Text style={styles.title}>Memory Master!</Text>
                    <Text style={styles.subtitle}>You've completed all memory levels.</Text>
                    <TouchableOpacity onPress={() => nav.goBack()} style={{width: '100%', marginTop: 20}}>
                        <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.primaryBtn}>
                            <Text style={{color: '#fff', fontWeight: 'bold', fontSize: 18}}>Back to Menu</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </View>
        </LinearGradient>
        </View>
      );
  }

  return (
    <View style={{flex: 1}}>
      <LinearGradient colors={['#1e1b4b', '#4c1d95']} style={{flex: 1}}>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#334155" />
        </TouchableOpacity>

        <GameView
            key={`${levels[currentLevelIdx].id}-${retryKey}`}
            level={levels[currentLevelIdx]}
            onWin={handleWin}
            onFail={handleFail}
            userCoins={userCoins}
            levelNumber={currentLevelIdx + 1}
        />

        {levels.length > 0 && (
            <LevelCompleteModal
                visible={showLevelModal}
                onNext={handleNextLevel}
                score={lastScore}
                levelNumber={currentLevelIdx + 1}
            />
        )}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center', padding: 20},
  modalCard: {backgroundColor: '#fff', borderRadius: 24, padding: 30, alignItems: 'center', width: '90%', elevation: 10, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10},
  modalTitle: {fontSize: 28, fontWeight: '900', color: '#1e293b', marginBottom: 5},
  modalSubtitle: {fontSize: 16, color: '#64748b', marginBottom: 20, textAlign: 'center'},
  rewardBox: {backgroundColor: '#dcfce7', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 15, marginBottom: 20, borderWidth: 1, borderColor: '#86efac'},
  rewardText: {fontSize: 20, fontWeight: 'bold', color: '#166534'},
  primaryBtn: {padding: 15, borderRadius: 15, alignItems: 'center', justifyContent: 'center'},

  backButton: {position: 'absolute', top: 50, left: 20, zIndex: 10, padding: 10, backgroundColor: '#fff', borderRadius: 12, elevation: 3},
  center: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20},
  completeCard: {backgroundColor: '#fff', borderRadius: 24, padding: 30, alignItems: 'center', width: '100%', elevation: 5},
  title: {fontSize: 24, fontWeight: 'bold', color: '#1e293b', marginBottom: 10},
  subtitle: {fontSize: 16, color: '#64748b', textAlign: 'center'},

  gameContainer: {flex: 1, padding: 20, paddingTop: 100},
  header: {
      flexDirection: 'row', 
      justifyContent: 'space-between', 
      alignItems: 'center', 
      marginBottom: 20,
      backgroundColor: 'rgba(255,255,255,0.1)',
      padding: 15,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.1)'
  },
  headerItem: {alignItems: 'center', gap: 5},
  headerLabel: {color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: 'bold'},
  glassBadge: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12,
    gap: 6, minWidth: 60
  },
  glassText: {fontWeight: 'bold', fontSize: 14, color: '#fff'},

  gridContainer: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center'},

  card: {
    borderRadius: 16,
    elevation: 8, shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.3, shadowRadius: 5,
    backgroundColor: '#fff',
    overflow: 'hidden'
  },
  cardFace: {
    width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center',
  },
  cardMatched: {
    opacity: 0.5, transform: [{scale: 0.9}]
  },

  // Combo & Boosters
  comboContainer: {
      position: 'absolute', top: 180, alignSelf: 'center', zIndex: 20,
      backgroundColor: 'rgba(255, 150, 0, 0.9)', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 20,
      transform: [{rotate: '-5deg'}]
  },
  comboText: {color: '#fff', fontWeight: '900', fontSize: 24, textShadowColor: 'rgba(0,0,0,0.3)', textShadowRadius: 4},
  
  footer: {
      position: 'absolute', bottom: 30, left: 0, right: 0,
      alignItems: 'center', justifyContent: 'center'
  },
  boosterBtn: {
      elevation: 5, shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.3, shadowRadius: 5,
      borderRadius: 30
  },
  boosterGradient: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      paddingHorizontal: 20, paddingVertical: 12, borderRadius: 30
  },
  boosterTitle: {color: '#fff', fontWeight: 'bold', fontSize: 16},
  boosterCost: {color: 'rgba(255,255,255,0.8)', fontSize: 12}
});
