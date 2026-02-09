import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, LayoutAnimation, Platform, UIManager, Modal, Image, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { io } from 'socket.io-client';

import { RootState } from '@app/store';
import { SERVER_URL } from '../../config';
import { Screen } from '@components/Screen';
import { Text } from '@components/Text';
import { Button } from '@components/Button';
import { Jalal } from '@components/Jalal';
import { getImageSource } from '@services/imageRegistry';
import { SpaceBackground } from '@components/SpaceBackground';

if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

type Stage = {
  id: number;
  type: 'mcq';
  data: { question: string; options: string[] };
  timeLimit: number;
};

export function QuizGameScreen() {
  const nav = useNavigation();
  const uid = useSelector((s: RootState) => s.auth.uid);
  const profile = useSelector((s: RootState) => s.profile.profile);
  const defaultName = profile?.username || 'لاعب';

  const [socket, setSocket] = useState<any>(null);
  const [roomId, setRoomId] = useState('');
  const [gameState, setGameState] = useState<'lobby' | 'playing' | 'finished'>('lobby');
  const [currentStage, setCurrentStage] = useState<Stage | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [correctAnswerIndex, setCorrectAnswerIndex] = useState<number | null>(null);

  // Connection Effect
  useEffect(() => {
    const s = io(`${SERVER_URL}/challenge`, {
      transports: ['websocket', 'polling'],
      forceNew: true,
    });
    setSocket(s);

    s.on('connect', () => {
      console.log('Connected to Challenge Socket (Quiz Mode):', s.id);
    });

    s.on('game_started', () => {
      setGameState('playing');
      setScore(0);
    });

    s.on('stage_data', ({ stage }: { stage: Stage }) => {
      // Only handle MCQ for now, or fallback
      if (stage.type === 'mcq') {
        if (Platform.OS !== 'web') {
           LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        }
        setCurrentStage(stage);
        setTimeLeft(stage.timeLimit || 15);
        setSelectedOption(null);
        setIsCorrect(null);
        setCorrectAnswerIndex(null);
      } else {
        // Handle other types or skip
        console.log('Received non-MCQ stage in Quiz Mode:', stage.type);
      }
    });

    s.on('stage_result', (data: any) => {
      if (data?.correctAnswer !== undefined) {
         setCorrectAnswerIndex(data.correctAnswer);
      }
      
      // Update score from leaderboard if available
      if (data?.leaderboard) {
         const myId = uid || s.id;
         const me = data.leaderboard.find((p: any) => p.id === myId);
         if (me) setScore(me.score);
      }
    });

    s.on('game_finished', ({ leaderboard }: any) => {
        setGameState('finished');
        // Final score update
        const myId = uid || s.id;
        const me = leaderboard?.find((p: any) => p.id === myId);
        if (me) setScore(me.score);
    });

    return () => {
      s.disconnect();
    };
  }, [uid]);

  // Timer Effect
  useEffect(() => {
    if (!timeLeft || !currentStage || isCorrect !== null) return;
    const timer = setInterval(() => {
      setTimeLeft(t => {
          if (t <= 1) return 0;
          return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, currentStage, isCorrect]);

  function handleStart() {
    if (!socket || !socket.connected) return Alert.alert('خطأ', 'غير متصل بالسيرفر');
    
    // Auto Create Room
    socket.emit('create_room', { 
        userId: uid, 
        hostName: defaultName, 
        roomName: 'تحدي سريع',
        themeId: null // Random or Default
    }, (res: any) => {
        if (res?.success) {
            setRoomId(res.roomId);
            // Auto Start
            socket.emit('start_game', { roomId: res.roomId });
        } else {
            Alert.alert('خطأ', 'تعذّر بدء اللعبة');
        }
    });
  }

  function handleAnswer(index: number) {
    if (selectedOption !== null || !currentStage) return;
    setSelectedOption(index);
    
    socket.emit('submit_answer', { 
        roomId, 
        stageId: currentStage.id, 
        answer: index, 
        timeSpent: currentStage.timeLimit - timeLeft 
    });
  }

  // Render Helpers
  const renderOption = (opt: string, idx: number) => {
    let bgColors = ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)'];
    let borderColor = 'rgba(255,255,255,0.1)';
    let icon = null;
    let iconColor = '#fff';

    if (correctAnswerIndex !== null) {
        if (idx === correctAnswerIndex) {
            bgColors = ['rgba(34, 197, 94, 0.6)', 'rgba(21, 128, 61, 0.8)']; // Green
            borderColor = '#4ade80';
            icon = 'checkmark-circle';
        } else if (idx === selectedOption) {
            bgColors = ['rgba(239, 68, 68, 0.6)', 'rgba(185, 28, 28, 0.8)']; // Red
            borderColor = '#f87171';
            icon = 'close-circle';
        }
    } else if (selectedOption === idx) {
        bgColors = ['rgba(245, 158, 11, 0.4)', 'rgba(217, 119, 6, 0.6)']; // Amber waiting
        borderColor = '#fbbf24';
    }

    return (
      <TouchableOpacity
        key={idx}
        onPress={() => handleAnswer(idx)}
        activeOpacity={0.8}
        disabled={selectedOption !== null}
        style={{marginBottom: 12}}
      >
        <LinearGradient
            colors={bgColors}
            style={[styles.optionBtn, { borderColor }]}
            start={{x: 0, y: 0}} end={{x: 1, y: 0}}
        >
            <Text style={styles.optionText}>{opt}</Text>
            {icon && <Ionicons name={icon as any} size={24} color={iconColor} style={{position: 'absolute', right: 15}} />}
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  return (
    <View style={{flex: 1}}>
      <SpaceBackground>
        <Screen gradient={false} style={{backgroundColor: 'transparent', padding: 0}}>
          
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            
            {gameState === 'playing' && (
                <View style={styles.statsContainer}>
                    <LinearGradient colors={['rgba(251, 191, 36, 0.2)', 'rgba(217, 119, 6, 0.2)']} style={styles.statBox}>
                        <Ionicons name="time" size={18} color="#fbbf24" />
                        <Text style={styles.statText}>{timeLeft} ث</Text>
                    </LinearGradient>
                    <LinearGradient colors={['rgba(59, 130, 246, 0.2)', 'rgba(29, 78, 216, 0.2)']} style={styles.statBox}>
                        <Ionicons name="star" size={18} color="#60a5fa" />
                        <Text style={styles.statText}>{score}</Text>
                    </LinearGradient>
                </View>
            )}
          </View>

          <View style={styles.content}>
            {gameState === 'lobby' && (
                <View style={styles.lobbyContainer}>
                    <Jalal mood="excited" size={180} />
                    <View style={styles.glassCard}>
                        <Text style={styles.title}>تحدي المعلومات 🧠</Text>
                        <Text style={styles.subtitle}>هل أنت مستعد لاختبار معلوماتك؟</Text>
                        <Button 
                            title="ابدأ اللعب الآن 🚀" 
                            onPress={handleStart}
                            gradient={['#f59e0b', '#d97706']}
                            textStyle={{fontSize: 18, fontWeight: 'bold'}}
                            style={{width: '100%', marginTop: 20, height: 56, borderRadius: 16}}
                        />
                    </View>
                </View>
            )}

            {gameState === 'playing' && currentStage && (
                <View style={styles.gameContainer}>
                    <LinearGradient 
                        colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']} 
                        style={styles.questionBox}
                    >
                        <Text style={styles.questionText}>{currentStage.data.question}</Text>
                    </LinearGradient>

                    <ScrollView style={styles.optionsList} showsVerticalScrollIndicator={false}>
                        {currentStage.data.options.map((opt, i) => renderOption(opt, i))}
                    </ScrollView>
                </View>
            )}

            {gameState === 'finished' && (
                <View style={styles.lobbyContainer}>
                    <Jalal mood="celebrate" size={180} />
                    <LinearGradient 
                        colors={['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.05)']} 
                        style={styles.glassCard}
                    >
                        <Text style={styles.title}>انتهت اللعبة! 🎉</Text>
                        <Text style={styles.scoreLabel}>النتيجة النهائية</Text>
                        <Text style={styles.scoreText}>{score}</Text>
                        
                        <Button 
                            title="لعب مرة أخرى 🔄" 
                            onPress={handleStart}
                            gradient={['#22c55e', '#16a34a']}
                            style={{width: '100%', marginTop: 20, borderRadius: 16}}
                        />
                        <Button 
                            title="خروج 🏠" 
                            onPress={() => nav.goBack()}
                            variant="secondary"
                            style={{width: '100%', marginTop: 10, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.1)'}}
                            textStyle={{color: '#fff'}}
                        />
                    </LinearGradient>
                </View>
            )}
          </View>
        </Screen>
      </SpaceBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingTop: 40,
    justifyContent: 'space-between',
    zIndex: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  statBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  statText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  lobbyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  glassCard: {
    width: '100%',
    padding: 30,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.2,
    shadowRadius: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#cbd5e1',
    textAlign: 'center',
    lineHeight: 24,
  },
  scoreLabel: {
    fontSize: 16,
    color: '#94a3b8',
    marginTop: 10,
    fontWeight: '600',
  },
  scoreText: {
    fontSize: 64,
    fontWeight: '900',
    color: '#fbbf24',
    marginVertical: 10,
    textShadowColor: 'rgba(251, 191, 36, 0.3)',
    textShadowOffset: {width: 0, height: 4},
    textShadowRadius: 10,
  },
  gameContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  questionBox: {
    padding: 30,
    borderRadius: 24,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    minHeight: 150,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  questionText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    lineHeight: 34,
  },
  optionsList: {
    maxHeight: '50%',
  },
  optionBtn: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  optionText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
  },
});
