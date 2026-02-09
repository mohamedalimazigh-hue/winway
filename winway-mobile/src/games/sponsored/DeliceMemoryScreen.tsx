import React, {useEffect, useState} from 'react';
import {Screen} from '@components/Screen';
import {Text} from '@components/Text';
import {TouchableOpacity, View, StyleSheet, Alert, Modal, Image, ImageBackground, Dimensions} from 'react-native';
import {useDispatch} from 'react-redux';
import {setBestScore} from '@features/games/gamesSlice';
import {useNavigation, useRoute} from '@react-navigation/native';
import {getCurrentUid} from '@services/local/functions';
import {getUserProfile, upsertUserProfile} from '@services/sync/userSync';
import {MemoryLevel, MEMORY_THEMES} from '@services/local/admin/memory';
import {Button} from '@components/Button';
import {Jalal} from '@components/Jalal';
import {isRTL, t} from '@app/i18n';
import {LinearGradient} from 'expo-linear-gradient';
import {Ionicons} from '@expo/vector-icons';

type Card = {id: number; content: string | any; matched: boolean; isFlipped: boolean}

function shuffle<T>(arr: T[]) {
  return arr.sort(() => Math.random() - 0.5);
}

function generateDeliceLevels(maxLevels: number): MemoryLevel[] {
  const iconsCount = MEMORY_THEMES.delice.length;
  const maxPairs = Math.min(iconsCount, 12);
  const levels: MemoryLevel[] = [];
  for (let i = 0; i < maxLevels; i++) {
    const levelNum = i + 1;
    let pairs = 4;
    let time = 30;
    if (levelNum <= 10) {
      pairs = 4 + Math.floor((levelNum - 1) / 3);
      time = 30 + (pairs - 4) * 5;
    } else if (levelNum <= 20) {
      pairs = 6 + Math.floor((levelNum - 11) / 2);
      time = 40 + (pairs - 6) * 5;
    } else if (levelNum <= 30) {
      pairs = 8 + Math.floor((levelNum - 21) / 2);
      time = 50 + (pairs - 8) * 4;
    } else {
      pairs = 12;
      time = 60 - (levelNum - 31);
    }
    pairs = Math.max(2, Math.min(pairs, maxPairs));
    levels.push({
      id: `delice_mem_lvl_${levelNum}`,
      order: levelNum,
      pairsCount: pairs,
      timeLimit: Math.max(20, time),
      reward: 10 + Math.floor(levelNum / 5) * 5,
      theme: 'delice',
      isActive: true,
    });
  }
  return levels;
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
  if (!visible) return null;
  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Jalal context="win" mood="celebrate" lang={isRTL() ? 'ar' : 'fr'} style={{marginBottom: 10}} />
          <Text style={{fontSize: 60, marginBottom: 10}}>🎉</Text>
          <Text style={styles.modalTitle}>{t('gamePlay.winTitle')}</Text>
          <Text style={styles.modalSubtitle}>{t('gamePlay.winMsg')} {levelNumber}</Text>

          <View style={styles.rewardBox}>
             <Text style={styles.rewardText}>+{score} 🪙</Text>
          </View>

          <TouchableOpacity onPress={onNext} style={styles.modalBtn}>
            <LinearGradient colors={['#22c55e', '#15803d']} style={styles.modalBtnGradient}>
                <Text style={styles.modalBtnText}>المستوى التالي ➡️</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

function FailModal({
    visible,
    onRetry,
    onQuit,
}: {
    visible: boolean;
    onRetry: () => void;
    onQuit: () => void;
}) {
    if (!visible) return null;
    return (
        <Modal transparent visible={visible} animationType="fade">
            <View style={styles.modalOverlay}>
                <View style={styles.modalCard}>
                    <Text style={{fontSize: 60, marginBottom: 10}}>⏳</Text>
                    <Text style={[styles.modalTitle, {color: '#ef4444'}]}>انتهى الوقت!</Text>
                    <Text style={styles.modalSubtitle}>حاول أن تكون أسرع في المرة القادمة.</Text>

                    <View style={{flexDirection: 'row', gap: 10, marginTop: 20, width: '100%'}}>
                        <TouchableOpacity onPress={onQuit} style={[styles.modalBtn, {backgroundColor: '#f1f5f9', flex: 1}]}>
                            <View style={styles.modalBtnGradient}>
                                <Text style={[styles.modalBtnText, {color: '#64748b'}]}>خروج</Text>
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity onPress={onRetry} style={[styles.modalBtn, {flex: 1}]}>
                            <LinearGradient colors={['#3b82f6', '#1d4ed8']} style={styles.modalBtnGradient}>
                                <Text style={styles.modalBtnText}>إعادة 🔄</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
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
    timeLeft,
    setTimeLeft,
}: {
    level: MemoryLevel;
    onWin: (score: number) => void;
    onFail: () => void;
    userCoins: number;
    levelNumber: number;
    timeLeft: number;
    setTimeLeft: React.Dispatch<React.SetStateAction<number>>;
}) {
    const [cards, setCards] = useState<Card[]>([]);
    const [opened, setOpened] = useState<number[]>([]);
    
    const [isGameActive, setIsGameActive] = useState(true);

    useEffect(() => {
        // Prepare cards
        const themeIcons = MEMORY_THEMES.delice;
        const emojiFallback = ['🥛','🍓','🍑','🍦','🧃','🍪','🍫','🍬','🍯','🥧','🍭','🍮'];
        let selectedIcons = themeIcons.slice(0, level.pairsCount);
        if (selectedIcons.length < level.pairsCount) {
          const need = level.pairsCount - selectedIcons.length;
          selectedIcons = [...selectedIcons, ...emojiFallback.slice(0, need)];
        }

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
    }, [level]);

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
        if (!isGameActive) {return;}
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

                // Check Win
                if (newCards.every(c => c.matched)) {
                    setIsGameActive(false);
                    setTimeout(() => onWin(Math.max(0, timeLeft)), 500);
                }
            } else {
                // No Match - Flip back after delay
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
    
    // Optimize for grid symmetry
    if (totalCards === 8) { cols = 4; } // 4x2
    else if (totalCards === 6) { cols = 3; } // 3x2
    else if (totalCards === 12) { cols = 4; } // 4x3 (or 3x4)
    else if (totalCards === 10) { cols = 5; } // 5x2 (might be tight, but symmetric)
    else if (totalCards === 16) { cols = 4; } // 4x4
    else if (totalCards >= 20) { cols = 5; }

    // Fallback for odd distributions (like 14 cards -> 4,4,4,2)
    // Keep default 3 or 4 logic if not exact match above
    if (cols === 3 && totalCards > 12) cols = 4;

    const cardSize = `${(100 / cols) - 2}%`; // -2% for gap

    return (
        <View style={styles.gameContainer}>
            {/* Grid */}
            <View style={styles.gridContainer}>
                {cards.map((card, i) => (
                    <TouchableOpacity
                        key={i}
                        style={[
                            styles.card,
                            {flexBasis: cardSize, aspectRatio: 1} as any,
                            card.isFlipped || card.matched ? styles.cardOpen : styles.cardClosed,
                            card.matched && styles.cardMatched,
                        ]}
                        onPress={() => openCard(i)}
                        activeOpacity={0.8}
                    >
                        {(card.isFlipped || card.matched) ? (
                            typeof card.content === 'string' ? (
                              <Text style={{fontSize: 32}}>{card.content}</Text>
                            ) : (
                              <Image
                                source={card.content}
                                style={{width: '80%', height: '80%', resizeMode: 'contain'}}
                              />
                            )
                        ) : (
                            // Wooden back of card pattern
                            <View style={styles.cardBackPattern}>
                                <Ionicons name="leaf" size={24} color="rgba(255,255,255,0.3)" />
                            </View>
                        )}
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );
}

export function DeliceMemoryScreen() {
  const dispatch = useDispatch();
  const nav = useNavigation<any>();
  const route = useRoute<any>();

  // Hide standard Tab Bar
  React.useLayoutEffect(() => {
    const parent = nav.getParent();
    if (parent) {
      parent.setOptions({ tabBarStyle: { display: 'none' } });
    }
    return () => {
      if (parent) {
        parent.setOptions({
          tabBarStyle: {
            position: 'absolute',
            bottom: 20,
            left: 20,
            right: 20,
            elevation: 5,
            backgroundColor: '#ffffff',
            borderRadius: 15,
            height: 70,
            shadowColor: '#000',
            shadowOpacity: 0.1,
            shadowOffset: {width: 0, height: 5},
          }
        });
      }
    };
  }, [nav]);
  const { isFarmLevel } = route.params || {};

  const [levels, setLevels] = useState<MemoryLevel[]>([]);
  const [currentLevelIdx, setCurrentLevelIdx] = useState(0);
  const [userCoins, setUserCoins] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isComplete, setIsComplete] = useState(false);
  const [showLevelModal, setShowLevelModal] = useState(false);
  const [showFailModal, setShowFailModal] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [lastScore, setLastScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
      init();
  }, []);

  async function init() {
      setLoading(true);
      const uid = await getCurrentUid();
      let completed: string[] = [];
      if (uid) {
          const profile = await getUserProfile(uid);
          if (profile) {
              setUserCoins(profile.coins);
              completed = profile.completedLevels || [];
          }
      }

      const allLevels = generateDeliceLevels(30);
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
      const level = levels[currentLevelIdx];
      dispatch(setBestScore({gameId: 'deliceMemory', score}));
      setLastScore(score);

      // Save Progress
      const uid = await getCurrentUid();
      if (uid) {
          const profile = await getUserProfile(uid);
          if (profile) {
              const newCompleted = [...(profile.completedLevels || []), level.id];
              const uniqueCompleted = [...new Set(newCompleted)];
              upsertUserProfile({uid, completedLevels: uniqueCompleted}).catch(console.error);
          }
      }

      setShowLevelModal(true);
  }

  function handleNextLevel() {
      setShowLevelModal(false);
      if (typeof isFarmLevel !== 'undefined' && isFarmLevel) {
          nav.goBack();
          return;
      }
      if (currentLevelIdx + 1 < levels.length) {
          setCurrentLevelIdx(prev => prev + 1);
          setRetryKey(0);
      } else {
          setIsComplete(true);
      }
  }

  function handleFail() {
      setShowFailModal(true);
  }

  function handleRetry() {
      setShowFailModal(false);
      setRetryKey(k => k + 1);
  }

  function handleQuit() {
      setShowFailModal(false);
      nav.goBack();
  }

  if (loading) {return <Screen><View style={styles.center}><Text>Loading...</Text></View></Screen>;}

  if (isComplete) {
      return (
        <Screen>
            <ImageBackground source={require('@assets/images/delicememory.png')} style={StyleSheet.absoluteFill}>
                <View style={styles.center}>
                    <View style={styles.completeCard}>
                        <Text style={{fontSize: 60, marginBottom: 20}}>🏆</Text>
                        <Text style={styles.title}>Délice Master!</Text>
                        <Text style={styles.subtitle}>You've matched all the products.</Text>
                        <Button title="Back to Menu" onPress={() => nav.goBack()} style={{marginTop: 20, width: '100%'}} />
                    </View>
                </View>
            </ImageBackground>
        </Screen>
      );
  }

  return (
    <Screen>
        <ImageBackground 
            source={require('@assets/images/delicememory.png')} 
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
        >
            <View style={{flex: 1}}>
                {/* Brand Header - Custom Design Slots (Removed text as it's in BG) */}
                <View style={styles.headerSpacer} />
                
                {/* Stats Overlay - Absolute positioned to match background image slots */}
                <View style={styles.statsOverlay}>
                    {/* Timer - Top Left of board */}
                    <View style={styles.statPositionTimer}>
                        <Text style={styles.statText}>{timeLeft}s</Text>
                    </View>
                    
                    {/* Level - Top Center of board */}
                    <View style={styles.statPositionLevel}>
                        <Text style={styles.statText}>{t('common.level')} {currentLevelIdx + 1}</Text>
                    </View>

                    {/* Coins - Top Right of board */}
                    <View style={styles.statPositionCoins}>
                        <Text style={styles.statText}>{userCoins}</Text>
                    </View>
                </View>

                <GameView
                    key={`${levels[currentLevelIdx].id}-${retryKey}`}
                    level={levels[currentLevelIdx]}
                    onWin={handleWin}
                    onFail={handleFail}
                    userCoins={userCoins}
                    levelNumber={currentLevelIdx + 1}
                    timeLeft={timeLeft}
                    setTimeLeft={setTimeLeft}
                />

                {/* Bottom Back Button */}
                <View style={styles.bottomNav}>
                    <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
                         <Image source={require('@assets/images/back.png')} style={styles.backImg} resizeMode="contain" />
                    </TouchableOpacity>
                </View>

                {levels.length > 0 && (
                    <LevelCompleteModal
                        visible={showLevelModal}
                        onNext={handleNextLevel}
                        score={lastScore}
                        levelNumber={currentLevelIdx + 1}
                    />
                )}

                <FailModal
                    visible={showFailModal}
                    onRetry={handleRetry}
                    onQuit={handleQuit}
                />
            </View>
        </ImageBackground>
    </Screen>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20},
  modalCard: {backgroundColor: '#fff', borderRadius: 20, padding: 30, alignItems: 'center', width: '90%', elevation: 10},
  modalTitle: {fontSize: 28, fontWeight: 'bold', color: '#1e293b', marginBottom: 5},
  modalSubtitle: {fontSize: 16, color: '#64748b', marginBottom: 20},
  rewardBox: {backgroundColor: '#dcfce7', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 15, marginBottom: 20},
  rewardText: {fontSize: 20, fontWeight: 'bold', color: '#16a34a'},

  modalBtn: {width: '100%', borderRadius: 15, overflow: 'hidden', elevation: 3, shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.2, shadowRadius: 3},
  modalBtnGradient: {paddingVertical: 12, alignItems: 'center', justifyContent: 'center'},
  modalBtnText: {color: '#fff', fontSize: 16, fontWeight: 'bold'},

  center: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20},
  completeCard: {backgroundColor: '#fff', borderRadius: 20, padding: 30, alignItems: 'center', width: '100%', elevation: 5},
  title: {fontSize: 24, fontWeight: 'bold', color: '#1e293b', marginBottom: 10},
  subtitle: {fontSize: 16, color: '#64748b', textAlign: 'center'},

  // Farm Theme Styles
  gameContainer: {flex: 1, padding: 20, paddingTop: 20},
  
  // Header Stats
  statsOverlay: {
      position: 'absolute', top: 0, left: 0, right: 0,
      height: 200, zIndex: 20,
      // pointerEvents: 'none' // allow touch if needed? usually stats aren't touchable
  },
  statPositionTimer: {
      position: 'absolute', top: 50, left: 70,
      width: 80, alignItems: 'center'
  },
  statPositionLevel: {
      position: 'absolute', top: 40, alignSelf: 'center',
      width: 100, alignItems: 'center'
  },
  statPositionCoins: {
      position: 'absolute', top: 50, right: 70,
      width: 80, alignItems: 'center'
  },
  statText: {color: '#fff', fontWeight: 'bold', fontSize: 18, textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 3},

  headerSpacer: {height: 40},
  
  gridContainer: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 180}, // Pushed down to clear header

  // Wooden Card Styles
  card: {
      backgroundColor: '#fff', borderRadius: 12, 
      alignItems: 'center', justifyContent: 'center', 
      elevation: 4, 
      borderWidth: 3, borderColor: '#854d0e', 
      padding: 5,
      shadowColor: '#000', shadowOffset: {width:0, height:2}, shadowOpacity:0.3, shadowRadius:2
  },
  cardClosed: {
      backgroundColor: '#92400e', // Dark wood
      borderColor: '#78350f'
  },
  cardOpen: {
      backgroundColor: '#fef3c7', // Light wood/parchment
      borderColor: '#b45309'
  },
  cardMatched: {
      borderColor: '#16a34a', 
      backgroundColor: '#dcfce7', 
      opacity: 0.9
  },
  cardBackPattern: {
      width: '100%', height: '100%',
      justifyContent: 'center', alignItems: 'center',
      borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)',
      borderRadius: 8,
      borderStyle: 'dashed'
  },

  // Bottom Bar
  bottomNav: {
      position: 'absolute', bottom: 10, left: 10,
      zIndex: 999, elevation: 20,
  },
  backBtn: { width: 140, height: 140 },
  backImg: { width: '100%', height: '100%' },
});
