import React, {useState, useEffect} from 'react';
import {Screen} from '@components/Screen';
import {Text} from '@components/Text';
import {View, StyleSheet, Image, TouchableOpacity, ScrollView, Alert, StatusBar, Modal} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Ionicons} from '@expo/vector-icons';
import {t} from '@app/i18n';
import {getImageSource} from '@services/imageRegistry';
import {showRewarded} from '@services/ads/rewarded';
// import {useDispatch} from 'react-redux';
// import {setBestScore} from '@features/games/gamesSlice';
import {callGrantGameReward} from '@services/local/functions';
import {useNavigation} from '@react-navigation/native';
import {getDailyQuizForDate, QuizStage, DailyQuizConfig} from '@services/local/dailyQuizData';
import AsyncStorage from '@react-native-async-storage/async-storage';


// --- Sub-Components for Stages ---

import {Jalal} from '@components/Jalal';

// --- Modal Component ---
function WrongAnswerModal({visible, onCancel, onWatchAd}: {visible: boolean, onCancel: () => void, onWatchAd: () => void}) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <LinearGradient
            colors={['#ffffff', '#f8fafc']}
            style={styles.modalCard}
        >
            <View style={{marginTop: -60, marginBottom: 10}}>
                <Jalal mood="encourage" context="lose" />
            </View>
            
            <Text style={styles.modalTitle}>لا تستسلم!</Text>
            <Text style={styles.modalSub}>
                "الخطأ هو بداية التعلم يا صديقي!
                {'\n'}
                شاهد إعلاناً صغيراً وحاول مرة أخرى، أنا واثق أنك ستعرف الحل!"
            </Text>
            
            <View style={styles.modalActions}>
                <TouchableOpacity onPress={onWatchAd} activeOpacity={0.8} style={{width: '100%'}}>
                    <LinearGradient
                        colors={['#f59e0b', '#d97706']}
                        start={{x: 0, y: 0}} end={{x: 1, y: 1}}
                        style={styles.modalBtnPrimary}
                    >
                        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                            <Text style={styles.modalBtnTextPrimary}>حاول مجدداً 📺</Text>
                        </View>
                        <View style={styles.shineEffect} />
                    </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity onPress={onCancel} activeOpacity={0.8} style={{width: '100%'}}>
                    <View style={styles.modalBtnSecondary}>
                        <Text style={styles.modalBtnTextSecondary}>سأحاول لاحقاً</Text>
                    </View>
                </TouchableOpacity>
            </View>
        </LinearGradient>
      </View>
    </Modal>
  );
}

// 1. MCQ Stage
function StageMCQ({stage, onComplete}: {stage: QuizStage; onComplete: () => void}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [showModal, setShowModal] = useState(false);

  function handleSelect(optId: string, isCorrect: boolean) {
    if (isAnswered) {return;}
    setSelected(optId);
    setIsAnswered(true);
    if (isCorrect) {
      setTimeout(onComplete, 1000);
    } else {
      setTimeout(() => setShowModal(true), 1000);
    }
  }

  return (
    <View style={styles.stageContainer}>
      <WrongAnswerModal 
         visible={showModal} 
         onCancel={() => setShowModal(false)}
         onWatchAd={async () => {
             const watched = await showRewarded();
             if (watched) {
                 setIsAnswered(false);
                 setSelected(null);
                 setShowModal(false);
             } else {
                  Alert.alert('عفواً', 'لم يتم مشاهدة الإعلان كاملاً.');
             }
         }}
      />
      <Text style={styles.questionText}>{stage.question}</Text>
      <View style={styles.optionsGrid}>
        {stage.options?.map((opt, idx) => (
          <TouchableOpacity
            key={opt.id}
            onPress={() => handleSelect(opt.id, !!opt.isCorrect)}
            style={styles.optWrapper}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={
                 isAnswered && selected === opt.id
                   ? (opt.isCorrect ? ['#22c55e', '#16a34a'] : ['#ef4444', '#dc2626'])
                   : ['#f8fafc', '#e2e8f0']
              }
              style={[styles.optCard, isAnswered && selected === opt.id && {borderColor: 'transparent'}]}
            >
              <View style={[
                  styles.optIcon, 
                  isAnswered && selected === opt.id ? {backgroundColor: 'rgba(255,255,255,0.2)'} : {backgroundColor: '#e2e8f0'}
              ]}>
                  <Text style={[
                      styles.optLetter,
                      isAnswered && selected === opt.id && {color: '#fff'}
                  ]}>{['أ', 'ب', 'ج', 'د'][idx] || (idx + 1)}</Text>
              </View>
              <Text style={[
                  styles.optText,
                  isAnswered && selected === opt.id ? {color: '#fff'} : {color: '#334155'}
              ]}>{opt.text}</Text>
            </LinearGradient>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// 2. Image + Letters Stage
function StageImageLetters({stage, onComplete}: {stage: QuizStage; onComplete: () => void}) {
  const answer = stage.answer || '';
  const isArabic = /[\u0600-\u06FF]/.test(answer);
  
  // Initialize with spaces pre-filled
  const [input, setInput] = useState<string[]>(() => {
    return answer.split('').map(c => c === ' ' ? ' ' : '');
  });
  
  const [shuffled, setShuffled] = useState<string[]>([]);
  const [isLocked, setIsLocked] = useState(false);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    // Shuffle answer letters (excluding spaces) + some random ones
    const answerNoSpaces = answer.replace(/ /g, '');
    const alphabet = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
    const answerChars = answerNoSpaces.split('');
    
    // Ensure answer chars are included
    const remainingCount = Math.max(0, 12 - answerChars.length);
    const randomChars = [];
    for (let i = 0; i < remainingCount; i++) {
        randomChars.push(alphabet[Math.floor(Math.random() * alphabet.length)]);
    }
    
    const combined = [...answerChars, ...randomChars].sort(() => 0.5 - Math.random());
    setShuffled(combined);
    setIsLocked(false);
  }, [answer]);

  function addChar(char: string) {
    if (isLocked) {
        setShowModal(true);
        return;
    }
    const idx = input.findIndex(c => c === '');
    if (idx === -1) {return;}
    const next = [...input];
    next[idx] = char;
    setInput(next);

    if (next.join('') === answer) {
      setTimeout(onComplete, 500);
    } else if (next.every(c => c !== '')) {
       // Full but wrong
       setIsLocked(true);
       setTimeout(() => {
         setShowModal(true);
       }, 500);
    }
  }

  function resetInput() {
      if (isLocked) {
          setShowModal(true);
          return;
      }
      setInput(answer.split('').map(c => c === ' ' ? ' ' : ''));
  }

  return (
    <View style={styles.stageContainer}>
      <WrongAnswerModal 
         visible={showModal} 
         onCancel={() => setShowModal(false)}
         onWatchAd={async () => {
             const watched = await showRewarded();
             if (watched) {
                 setIsLocked(false);
                 setShowModal(false);
                 // Reset input automatically after watching
                 setInput(answer.split('').map(c => c === ' ' ? ' ' : ''));
             } else {
                  Alert.alert('عفواً', 'لم يتم مشاهدة الإعلان كاملاً.');
             }
         }}
      />
      {stage.image && (
          <View style={styles.imageWrapper}>
            <Image source={getImageSource(stage.image)} style={styles.stageImage} resizeMode="contain" />
          </View>
      )}
      <View style={[styles.slotsRow, isArabic && {flexDirection: 'row-reverse'}]}>
        {input.map((char, i) => {
            if (answer[i] === ' ') {
                return <View key={i} style={{width: 20}} />;
            }
            return (
              <View key={i} style={styles.slot}>
                <Text style={styles.slotText}>{char}</Text>
              </View>
            );
        })}
      </View>
      <View style={styles.keyboard}>
        {shuffled.map((char, i) => (
          <TouchableOpacity key={i} onPress={() => addChar(char)} style={styles.key}>
            <Text style={styles.keyText}>{char}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity 
        onPress={resetInput} 
        style={styles.clearBtn}
      >
          <Ionicons name="backspace-outline" size={20} color="#fff" />
          <Text style={{color: '#fff', fontWeight: 'bold'}}>{t('dailyQuiz.clear')}</Text>
      </TouchableOpacity>
    </View>
  );
}

// 3. Image + Words Stage
function StageImageWords({stage, onComplete}: {stage: QuizStage; onComplete: () => void}) {
  const [currentOrder, setCurrentOrder] = useState<string[]>([]);
  const [availableWords, setAvailableWords] = useState<string[]>(stage.words || []);
  const [isLocked, setIsLocked] = useState(false);
  const [showModal, setShowModal] = useState(false);

  function pickWord(word: string) {
    if (isLocked) {
        setShowModal(true);
        return;
    }
    const next = [...currentOrder, word];
    setCurrentOrder(next);
    setAvailableWords(availableWords.filter(w => w !== word));

    if (next.length === stage.correctOrder?.length) {
      if (JSON.stringify(next) === JSON.stringify(stage.correctOrder)) {
        setTimeout(onComplete, 500);
      } else {
         setIsLocked(true);
         setTimeout(() => {
           setShowModal(true);
         }, 500);
      }
    }
  }

  function resetWords() {
      if (isLocked) {
          setShowModal(true);
          return;
      }
      setCurrentOrder([]); 
      setAvailableWords(stage.words || []);
  }

  return (
    <View style={styles.stageContainer}>
      <WrongAnswerModal 
         visible={showModal} 
         onCancel={() => setShowModal(false)}
         onWatchAd={async () => {
             const watched = await showRewarded();
             if (watched) {
                 setIsLocked(false);
                 setShowModal(false);
                 // Reset
                 setCurrentOrder([]);
                 setAvailableWords(stage.words || []);
             } else {
                  Alert.alert('عفواً', 'لم يتم مشاهدة الإعلان كاملاً.');
             }
         }}
      />
      {stage.image && (
          <View style={styles.imageWrapper}>
             <Image source={getImageSource(stage.image)} style={styles.stageImage} resizeMode="contain" />
          </View>
      )}
      <Text style={{fontSize: 18, marginBottom: 15, fontWeight: 'bold', color: '#334155'}}>{stage.question}</Text>

      <View style={styles.sentenceBox}>
         {currentOrder.map((w, i) => (
           <View key={i} style={styles.wordChipSelected}>
             <Text style={styles.wordTextSelected}>{w}</Text>
           </View>
         ))}
      </View>

      <View style={styles.wordsPool}>
        {availableWords.map((w, i) => (
          <TouchableOpacity key={i} onPress={() => pickWord(w)} style={styles.wordChip}>
            <Text style={styles.wordText}>{w}</Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <TouchableOpacity 
        onPress={resetWords} 
        style={styles.clearBtn}
      >
          <Ionicons name="refresh-outline" size={20} color="#fff" />
          <Text style={{color: '#fff', fontWeight: 'bold'}}>{t('common.retry')}</Text>
      </TouchableOpacity>
    </View>
  );
}

// --- Main Screen ---

export function DailyQuizScreen() {
  const nav = useNavigation();
  const [currentStageIdx, setCurrentStageIdx] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [quiz, setQuiz] = useState<DailyQuizConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];
      const q = await getDailyQuizForDate(today);
      setQuiz(q);
      setLoading(false);

      if (q) {
        const saved = await AsyncStorage.getItem('daily_quiz_progress_' + q.date);
        if (saved) {
            const idx = parseInt(saved, 10);
            if (idx >= (q.stages.length || 5)) {
            setCompleted(true);
            } else {
            setCurrentStageIdx(idx);
            }
        }
      }
    })();
  }, []);

  async function handleStageComplete() {
    if (!quiz) return;
    const nextIdx = currentStageIdx + 1;
    const stage = quiz.stages[currentStageIdx];

    // Grant reward
    if (stage) {
      await callGrantGameReward('daily_quiz', nextIdx, stage.reward);
    }

    if (nextIdx >= (quiz.stages.length || 0)) {
      setCompleted(true);
      await AsyncStorage.setItem('daily_quiz_progress_' + quiz.date, nextIdx.toString());
    } else {
      setCurrentStageIdx(nextIdx);
      await AsyncStorage.setItem('daily_quiz_progress_' + quiz.date, nextIdx.toString());
    }
  }

  if (loading) {
      return (
          <View style={{flex:1, justifyContent:'center', alignItems:'center', backgroundColor: '#4c1d95'}}>
              <Text style={{color: '#fff'}}>Loading...</Text>
          </View>
      );
  }

  if (!quiz) {return <Screen><Text>No Quiz Today</Text></Screen>;}

  if (completed) {
    return (
      <View style={{flex: 1}}>
        <LinearGradient colors={['#4c1d95', '#8b5cf6']} style={{flex: 1}}>
        <View style={styles.center}>
          <View style={styles.successCard}>
              <Text style={{fontSize: 80}}>🎉</Text>
              <Text style={{fontSize: 28, fontWeight: '900', marginVertical: 20, color: '#10b981'}}>أحسنت!</Text>
              <Text style={{fontSize: 18, color: '#64748b', textAlign: 'center', marginBottom: 30}}>لقد أكملت جميع مراحل اليوم بنجاح.</Text>
              <TouchableOpacity onPress={() => nav.goBack()} style={{width: '100%'}}>
                 <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.primaryBtn}>
                    <Text style={{color: '#fff', fontWeight: 'bold', fontSize: 18}}>عودة للرئيسية</Text>
                 </LinearGradient>
              </TouchableOpacity>
          </View>
        </View>
        </LinearGradient>
      </View>
    );
  }

  const currentStage = quiz.stages[currentStageIdx];

  return (
    <View style={{flex: 1}}>
    <LinearGradient colors={['#4c1d95', '#8b5cf6']} style={{flex: 1}}>
       <StatusBar barStyle="light-content" />
       {/* Header & Progress */}
       <View style={styles.header}>
         <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20}}>
             <TouchableOpacity onPress={() => nav.goBack()} style={styles.glassBadgeIcon}>
                 <Ionicons name="arrow-back" size={24} color="#fff" />
             </TouchableOpacity>
             <Text style={styles.headerTitle}>Daily Quiz</Text>
             <View style={styles.glassBadge}>
                 <Text style={{color: '#fbbf24', fontWeight: 'bold'}}>+{currentStage.reward} 🪙</Text>
             </View>
         </View>
         
         <View style={styles.progressContainer}>
           <View style={styles.progressBarBg}>
             <LinearGradient 
                colors={['#fbbf24', '#d97706']} 
                start={{x: 0, y: 0}} end={{x: 1, y: 0}}
                style={[styles.progressBarFill, {width: `${(currentStageIdx / quiz.stages.length) * 100}%`}]} 
             />
           </View>
           <View style={styles.stagesRow}>
            {quiz.stages.map((stage, i) => (
              <View key={i} style={[styles.stageDot, i <= currentStageIdx ? styles.stageDotActive : null]}>
                 {i < currentStageIdx ? (
                     <Ionicons name="checkmark" size={12} color="#fff" />
                 ) : (
                     <Text style={[styles.stageDotText, i <= currentStageIdx ? {color:'#fff'} : null]}>{i + 1}</Text>
                 )}
               </View>
             ))}
             <Ionicons name="trophy" size={20} color="#fbbf24" style={{marginLeft: 10}} />
           </View>
         </View>
       </View>

       <ScrollView contentContainerStyle={styles.content}>
         <View style={styles.card}>
            <View style={styles.stageLabel}>
              <Text style={{color: '#fff', fontWeight: 'bold', fontSize: 14}}>{t('dailyQuiz.stage')} {currentStage.id}</Text>
            </View>
            
            {currentStage.type === 'mcq' && <StageMCQ stage={currentStage} onComplete={handleStageComplete} />}
            {currentStage.type === 'image_letters' && <StageImageLetters stage={currentStage} onComplete={handleStageComplete} />}
            {currentStage.type === 'image_words' && <StageImageWords stage={currentStage} onComplete={handleStageComplete} />}
         </View>
       </ScrollView>
    </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20},
  successCard: {backgroundColor: '#fff', borderRadius: 30, padding: 40, alignItems: 'center', width: '100%', elevation: 10},
  
  header: {padding: 20, paddingTop: StatusBar.currentHeight || 40},
  headerTitle: {fontSize: 24, fontWeight: '900', color: '#fff', fontStyle: 'italic'},
  glassBadge: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  glassBadgeIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },

  progressContainer: {marginTop: 10},
  progressBarBg: {height: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 4, marginBottom: 15, marginHorizontal: 5, overflow: 'hidden'},
  progressBarFill: {height: 8, borderRadius: 4},
  stagesRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 5},
  stageDot: {
      width: 24, height: 24, borderRadius: 12, 
      backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', 
      borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)'
  },
  stageDotActive: {backgroundColor: '#fbbf24', borderColor: '#d97706'},
  stageDotText: {color: 'rgba(255,255,255,0.7)', fontWeight: 'bold', fontSize: 10},

  content: {padding: 20, paddingTop: 10, paddingBottom: 120},
  card: {
      backgroundColor: '#fff', borderRadius: 30, padding: 25, 
      elevation: 8, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: {width: 0, height: 4},
      minHeight: 400
  },
  stageLabel: {
      position: 'absolute', top: 0, right: 0, 
      backgroundColor: '#8b5cf6', paddingHorizontal: 20, paddingVertical: 6, 
      borderTopRightRadius: 30, borderBottomLeftRadius: 20
  },

  stageContainer: {marginTop: 30, alignItems: 'center', width: '100%'},
  questionText: {fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginBottom: 30, color: '#1e293b'},
  
  optionsGrid: {width: '100%', gap: 15},
  optWrapper: {width: '100%'},
  optCard: {
      flexDirection: 'row', alignItems: 'center', padding: 15, borderRadius: 16, 
      borderWidth: 1, borderColor: '#e2e8f0',
      elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 2
  },
  optIcon: {
      width: 36, height: 36, borderRadius: 18, marginRight: 15, 
      justifyContent: 'center', alignItems: 'center'
  },
  optLetter: {fontSize: 16, fontWeight: 'bold', color: '#64748b'},
  optText: {fontSize: 18, fontWeight: '600', flex: 1},

  imageWrapper: {
      width: '100%', height: 200, borderRadius: 20, overflow: 'hidden', marginBottom: 20,
      elevation: 5, backgroundColor: '#f1f5f9'
  },
  stageImage: {width: '100%', height: '100%'},
  
  slotsRow: {flexDirection: 'row', gap: 8, marginBottom: 30, flexWrap: 'wrap', justifyContent: 'center'},
  slot: {
    width: 48, height: 54, borderRadius: 14, backgroundColor: '#f1f5f9',
    alignItems: 'center', justifyContent: 'center',
    borderBottomWidth: 4, borderBottomColor: '#cbd5e1',
    elevation: 2
  },
  slotText: {fontSize: 26, fontWeight: 'bold', color: '#334155'},
  
  keyboard: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center'},
  key: {
    width: 44, height: 48, backgroundColor: '#fff', borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    elevation: 3, shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, shadowRadius: 2,
    borderBottomWidth: 1, borderBottomColor: '#e2e8f0'
  },
  keyText: {fontSize: 20, fontWeight: 'bold', color: '#1e293b'},

  sentenceBox: {
      flexDirection: 'row', flexWrap: 'wrap', gap: 8, minHeight: 80, width: '100%', 
      backgroundColor: '#f8fafc', padding: 15, borderRadius: 16, marginBottom: 30,
      borderWidth: 2, borderColor: '#e2e8f0', borderStyle: 'dashed'
  },
  wordChipSelected: {
      backgroundColor: '#3b82f6', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12,
      elevation: 2
  },
  wordTextSelected: {color: '#fff', fontWeight: 'bold', fontSize: 16},
  
  wordsPool: {flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center'},
  wordChip: {
      backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16, 
      borderWidth: 1, borderColor: '#e2e8f0',
      elevation: 2
  },
  wordText: {fontSize: 16, fontWeight: '600', color: '#475569'},

  primaryBtn: {padding: 18, borderRadius: 20, alignItems: 'center', justifyContent: 'center'},
  clearBtn: {
      marginTop: 30, flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: '#ef4444', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 25,
      elevation: 4
  },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 20
  },
  modalCard: {
    borderRadius: 30, padding: 30, paddingTop: 50, width: '100%', maxWidth: 340, alignItems: 'center', elevation: 20,
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 15, shadowOffset: {width: 0, height: 10}
  },
  iconCircle: {
      width: 80, height: 80, borderRadius: 40, backgroundColor: '#fef2f2',
      justifyContent: 'center', alignItems: 'center', marginBottom: 20,
      borderWidth: 4, borderColor: '#fff', shadowColor: '#ef4444', shadowOpacity: 0.1, shadowRadius: 10, elevation: 5
  },
  modalTitle: {
    fontSize: 26, fontWeight: '900', color: '#1e293b', marginBottom: 10, letterSpacing: 0.5
  },
  modalSub: {
    fontSize: 16, color: '#64748b', textAlign: 'center', marginBottom: 30, lineHeight: 24, paddingHorizontal: 10
  },
  modalActions: {width: '100%', gap: 12},
  modalBtnPrimary: {
    paddingVertical: 16, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#d97706', shadowOpacity: 0.4, shadowRadius: 8, elevation: 6, overflow: 'hidden'
  },
  modalBtnTextPrimary: {
    color: '#fff', fontWeight: '900', fontSize: 18, letterSpacing: 0.5
  },
  modalBtnSecondary: {
    paddingVertical: 16, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0'
  },
  modalBtnTextSecondary: {
    color: '#64748b', fontWeight: '800', fontSize: 16
  }
});
