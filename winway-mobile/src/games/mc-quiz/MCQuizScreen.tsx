import React, {useState, useEffect} from 'react';
import {Text} from '@components/Text';
import {View, StyleSheet, TouchableOpacity, StatusBar} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {useDispatch} from 'react-redux';
import {setBestScore} from '@features/games/gamesSlice';
import {callGrantGameReward} from '@services/local/functions';
import {getUserProfile, upsertUserProfile, syncUserFromCloud} from '@services/sync/userSync';
import {getCurrentUid} from '@services/local/functions';
import {getMCQQuestions, MCQQuestion} from '@services/local/admin/mcq';
import {LinearGradient} from 'expo-linear-gradient';
import {Ionicons} from '@expo/vector-icons';
import {t} from '@app/i18n';

// Removed unused width

// --- Sub-Component: Game View ---
function GameView({
  question,
  onAnswer,
  userCoins,
  questionNumber,
}: {
  question: MCQQuestion;
  onAnswer: (isCorrect: boolean) => void;
  userCoins: number;
  questionNumber: number;
}) {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isChecked, setIsChecked] = useState(false);

  // Reset state when question changes
  useEffect(() => {
    setSelectedOption(null);
    setIsChecked(false);
  }, [question]);

  function handleSelect(index: number) {
    if (isChecked) {return;}
    setSelectedOption(index);
    setIsChecked(true);

    const isCorrect = index === question.correctIndex;

    // Wait a bit to show result then callback
    setTimeout(() => {
        onAnswer(isCorrect);
    }, 1500);
  }

  return (
    <View style={styles.gameContainer}>
        {/* Header */}
        <View style={styles.header}>
            <View style={styles.glassBadge}>
                <Ionicons name="help-circle-outline" size={18} color="#fff" style={{marginRight: 5}} />
                <Text style={styles.badgeText}>Question {questionNumber}</Text>
            </View>
            <View style={styles.glassBadge}>
                <Text style={{marginRight: 5, fontSize: 16}}>🪙</Text>
                <Text style={styles.coinsText}>{userCoins}</Text>
            </View>
        </View>

        {/* Question Card */}
        <View style={styles.questionCard}>
            <View style={styles.questionIcon}>
                <Ionicons name="help" size={40} color="#8b5cf6" />
            </View>
            <Text style={styles.questionText}>{question.question}</Text>
        </View>

        {/* Options */}
        <View style={styles.optionsContainer}>
            {question.options.map((opt, idx) => {
                let gradientColors: [string, string] = ['#fff', '#f8fafc'];
                let borderColor = 'transparent';
                let textColor = '#334155';
                let iconName = 'ellipse-outline';
                let iconColor = '#94a3b8';

                if (isChecked) {
                    if (idx === question.correctIndex) {
                        gradientColors = ['#22c55e', '#16a34a'];
                        textColor = '#fff';
                        iconName = 'checkmark-circle';
                        iconColor = '#fff';
                    } else if (idx === selectedOption) {
                        gradientColors = ['#ef4444', '#dc2626'];
                        textColor = '#fff';
                        iconName = 'close-circle';
                        iconColor = '#fff';
                    }
                } else if (selectedOption === idx) {
                     gradientColors = ['#e0e7ff', '#c7d2fe'];
                     borderColor = '#6366f1';
                     iconName = 'radio-button-on';
                     iconColor = '#6366f1';
                }

                return (
                    <TouchableOpacity
                        key={idx}
                        onPress={() => handleSelect(idx)}
                        disabled={isChecked}
                        activeOpacity={0.9}
                        style={{width: '100%'}}
                    >
                        <LinearGradient
                            colors={gradientColors}
                            style={[styles.optionBtn, {borderColor}]}
                        >
                            <View style={styles.optionContent}>
                                 <Ionicons name={iconName as any} size={24} color={iconColor} />
                                 <Text style={[styles.optionText, {color: textColor}]}>{opt}</Text>
                            </View>
                        </LinearGradient>
                    </TouchableOpacity>
                );
            })}
        </View>
    </View>
  );
}

// --- Main Screen ---
export function MCQuizScreen() {
  const nav = useNavigation();
  const dispatch = useDispatch();

  const [questions, setQuestions] = useState<MCQQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userCoins, setUserCoins] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    init();
  }, []);

  async function init() {
    setLoading(true);
    // 1. Load User Profile
    const uid = await getCurrentUid();
    let completed: string[] = [];
    if (uid) {
        // Sync
        await syncUserFromCloud(uid);
        const profile = await getUserProfile(uid);
        if (profile) {
            setUserCoins(profile.coins);
            completed = profile.completedLevels || [];
            // track completed locally if needed
        }
    }

    // 2. Load Questions
    const allQuestions = await getMCQQuestions();
    const activeQuestions = allQuestions.filter(q => q.isActive);

    // 3. Filter completed
    const remaining = activeQuestions.filter(q => !completed.includes(q.id));

    // Shuffle remaining questions to make it interesting
    const shuffled = remaining.sort(() => 0.5 - Math.random());

    if (shuffled.length === 0) {
        setIsComplete(true);
    } else {
        setQuestions(shuffled);
        setCurrentIdx(0);
    }
    setLoading(false);
  }

  async function handleAnswer(isCorrect: boolean) {
    const currentQ = questions[currentIdx];

    if (isCorrect) {
        // Reward
        callGrantGameReward('mc_quiz', 1, currentQ.reward);
        dispatch(setBestScore({gameId: 'mcQuiz', score: currentQ.reward}));
        setUserCoins(prev => prev + currentQ.reward);

        // Save Progress
        const uid = await getCurrentUid();
        if (uid) {
            const profile = await getUserProfile(uid);
            if (profile) {
                const newCompleted = [...(profile.completedLevels || []), currentQ.id];
                const uniqueCompleted = [...new Set(newCompleted)];
                await upsertUserProfile({uid, completedLevels: uniqueCompleted});
            }
        }
    }

    // Always move to next question automatically (whether correct or wrong)
    nextQuestion();
  }

  const [retryKey, setRetryKey] = useState(0);

  function nextQuestion() {
      if (currentIdx + 1 < questions.length) {
          setCurrentIdx(prev => prev + 1);
          setRetryKey(0);
      } else {
          setIsComplete(true);
      }
  }

  if (loading) {
      return (
          <View style={{flex: 1, backgroundColor: '#4c1d95', justifyContent: 'center', alignItems: 'center'}}>
              <Text style={{color: '#fff'}}>{t('common.loading')}</Text>
          </View>
      );
  }

  if (isComplete) {
      return (
        <View style={{flex: 1}}>
        <LinearGradient colors={['#4c1d95', '#8b5cf6']} style={{flex: 1}}>
            <View style={styles.center}>
                <View style={styles.successCard}>
                    <Text style={{fontSize: 80, marginBottom: 20}}>🏆</Text>
                    <Text style={styles.title}>{t('gamePlay.completedTitle')}</Text>
                    <Text style={styles.subtitle}>{t('gamePlay.completedMsg')}</Text>
                    <Text style={{marginVertical: 20, color: '#64748b'}}>...</Text>
                    <TouchableOpacity onPress={() => nav.goBack()} style={{width: '100%'}}>
                        <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.primaryBtn}>
                            <Text style={{color: '#fff', fontWeight: 'bold', fontSize: 18}}>{t('gamePlay.backToMenu')}</Text>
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
    <LinearGradient colors={['#4c1d95', '#8b5cf6']} style={{flex: 1}}>
        <StatusBar barStyle="light-content" />

        {/* Back Button */}
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <GameView
            key={`${questions[currentIdx].id}-${retryKey}`}
            question={questions[currentIdx]}
            onAnswer={handleAnswer}
            userCoins={userCoins}
            questionNumber={currentIdx + 1}
        />
    </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
      position: 'absolute', top: StatusBar.currentHeight ? StatusBar.currentHeight + 10 : 40, left: 20, zIndex: 10, 
      width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)',
      justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  center: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20},
  successCard: {backgroundColor: '#fff', borderRadius: 30, padding: 40, alignItems: 'center', width: '100%', elevation: 10},
  title: {fontSize: 28, fontWeight: '900', color: '#1e293b', marginBottom: 10},
  subtitle: {fontSize: 16, color: '#64748b', textAlign: 'center'},
  primaryBtn: {padding: 18, borderRadius: 20, alignItems: 'center', justifyContent: 'center'},

  gameContainer: {flex: 1, padding: 20, paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 60 : 80},
  header: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30},
  
  glassBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  badgeText: {color: '#fff', fontWeight: 'bold'},
  coinsText: {color: '#fbbf24', fontWeight: 'bold'},

  questionCard: {
      backgroundColor: '#fff', padding: 30, borderRadius: 30, 
      elevation: 8, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: {width: 0, height: 4},
      marginBottom: 30, minHeight: 180, justifyContent: 'center', alignItems: 'center',
      position: 'relative', marginTop: 20
  },
  questionIcon: {
      position: 'absolute', top: -30, width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff',
      justifyContent: 'center', alignItems: 'center', elevation: 5,
      borderWidth: 4, borderColor: '#8b5cf6'
  },
  questionText: {fontSize: 22, fontWeight: 'bold', color: '#1e293b', textAlign: 'center', lineHeight: 32, marginTop: 10},

  optionsContainer: {gap: 15},
  optionBtn: {
      borderRadius: 20, borderWidth: 2, 
      elevation: 3, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 3, shadowOffset: {width: 0, height: 2}
  },
  optionContent: {
      flexDirection: 'row', alignItems: 'center', padding: 18, gap: 15
  },
  optionText: {fontSize: 18, fontWeight: 'bold', flex: 1, textAlign: 'right'},
});
