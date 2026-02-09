import React, {useState} from 'react';
import {Screen} from '@components/Screen';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {View, StyleSheet, TouchableOpacity, Image, ImageBackground} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {useDispatch} from 'react-redux';
import {setBestScore} from '@features/games/gamesSlice';
import {callGrantGameReward} from '@services/local/functions';
import {useNavigation} from '@react-navigation/native';
import {t} from '@app/i18n';

const QUESTIONS = [
  {
    id: 1,
    question: 'ما هو أفضل شيء تشربه قبل اللعب؟',
    options: [
      {id: 'a', text: 'ماء Delice 💧', isCorrect: true, color: ['#3b82f6', '#2563eb']},
      {id: 'b', text: 'قازوزة 🥤', isCorrect: false, color: ['#ef4444', '#dc2626']},
      {id: 'c', text: 'عصير ليمون 🍋', isCorrect: false, color: ['#f59e0b', '#d97706']},
    ],
  },
];

export function DeliceQuizScreen({route}: any) {
  const dispatch = useDispatch();
  const nav = useNavigation();
  const { levelId, config, isFarmLevel } = route.params || {};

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

  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

  // Use config question if available, else default
  const questionData = (isFarmLevel && config) ? {
      id: levelId || 1,
      question: config.question || 'Question?',
      options: config.options.map((opt: string, i: number) => ({
          id: String(i),
          text: opt,
          isCorrect: opt === config.answer,
          color: ['#3b82f6', '#2563eb']
      }))
  } : QUESTIONS[currentQ];

  const q = questionData;

  function handleSelect(optId: string, isCorrect: boolean) {
    if (isAnswered) {return;}
    setSelected(optId);
    setIsAnswered(true);
    setFeedback(isCorrect ? 'correct' : 'wrong');

    if (isCorrect) {
      callGrantGameReward('delice_quiz', 1, 100);
      dispatch(setBestScore({gameId: 'delice', score: 100}));
    }
  }

  function next() {
    nav.goBack();
  }

  return (
    <Screen>
        <ImageBackground 
            source={require('@assets/images/fro1.png')} 
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
        >
            {/* Header Spacer */}
            <View style={{height: 40}} />

            {/* Header with Logo (Optional or removed if using background) */}
            <View style={styles.header}>
                <View style={styles.logoContainer}>
                    <Text style={styles.logoText}>Délice</Text>
                    <Text style={styles.logoSub}>DANONE</Text>
                </View>
            </View>

            <View style={styles.content}>
                <View style={styles.questionCard}>
                    <Text style={styles.questionText}>{q.question}</Text>
                </View>

                <View style={styles.optionsGrid}>
                {q.options.map((opt: {id: string; text: string; isCorrect: boolean; color: [string, string]}) => (
                    <TouchableOpacity
                    key={opt.id}
                    activeOpacity={0.8}
                    onPress={() => handleSelect(opt.id, opt.isCorrect)}
                    style={styles.optWrapper}
                    >
                    <View
                        style={[styles.optCard, isAnswered && selected !== opt.id && {opacity: 0.5}]}
                    >
                        {/* Option content styling */}
                        <View style={styles.circle}>
                            <Text style={styles.circleText}>{opt.id}</Text>
                        </View>
                        <Text style={styles.optText}>{opt.text}</Text>
                        {isAnswered && opt.isCorrect && <Text style={styles.check}>✅</Text>}
                        {isAnswered && selected === opt.id && !opt.isCorrect && <Text style={styles.check}>❌</Text>}
                    </View>
                    </TouchableOpacity>
                ))}
                </View>

                {isAnswered && (
                <View style={styles.footer}>
                    <Text style={[styles.feedback, {color: feedback === 'correct' ? '#16a34a' : '#dc2626'}]}>
                    {feedback === 'correct' ? t('gamePlay.winTitle') : t('gamePlay.loseMsg')}
                    </Text>
                    <Button title={t('common.next')} onPress={next} style={styles.nextBtn} />
                </View>
                )}
            </View>

            {/* Back Button */}
            <TouchableOpacity style={styles.backBtn} onPress={() => nav.goBack()}>
                <Image source={require('@assets/images/back.png')} style={styles.backImg} resizeMode="contain" />
            </TouchableOpacity>
        </ImageBackground>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {alignItems: 'center', marginTop: 10, marginBottom: 20},
  logoContainer: {
    backgroundColor: '#fff', paddingHorizontal: 20, paddingVertical: 10,
    borderRadius: 50, elevation: 5, alignItems: 'center', borderWidth: 2, borderColor: '#3b82f6',
  },
  logoText: {fontSize: 24, fontWeight: '900', color: '#1e3a8a', fontStyle: 'italic'},
  logoSub: {fontSize: 12, fontWeight: 'bold', color: '#1e3a8a', letterSpacing: 2},
  
  content: {flex: 1, paddingHorizontal: 10, justifyContent: 'center', marginTop: -60},
  
  questionCard: {
    backgroundColor: '#fef3c7', // Parchment color
    padding: 20, borderRadius: 16, marginBottom: 30,
    borderWidth: 4, borderColor: '#78350f', // Wood border
    elevation: 4,
    minHeight: 120, justifyContent: 'center', alignItems: 'center'
  },
  questionText: {fontSize: 22, fontWeight: 'bold', color: '#78350f', textAlign: 'center'},
  
  optionsGrid: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 15},
  optWrapper: {width: '45%', aspectRatio: 2.5, marginBottom: 10}, // Wider buttons
  optCard: {
    flex: 1, borderRadius: 12, padding: 5, alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: '#fff', 
    backgroundColor: 'rgba(255,255,255,0.9)', // Glassy white
    elevation: 3,
  },
  
  circle: {
    width: 24, height: 24, borderRadius: 12, backgroundColor: '#3b82f6',
    alignItems: 'center', justifyContent: 'center', position: 'absolute', left: 5,
  },
  circleText: {color: '#fff', fontWeight: 'bold', fontSize: 12},
  
  optText: {color: '#1e3a8a', fontWeight: 'bold', textAlign: 'center', fontSize: 16},
  
  check: {position: 'absolute', right: 5, fontSize: 18},
  
  footer: {marginTop: 40, alignItems: 'center'},
  feedback: {fontSize: 22, fontWeight: 'bold', marginBottom: 10, textShadowColor:'rgba(255,255,255,0.8)', textShadowRadius:2},
  nextBtn: {width: 200, backgroundColor: '#16a34a'},

  backBtn: { position: 'absolute', bottom: 10, left: 10, width: 140, height: 140, zIndex: 20 },
  backImg: { width: '100%', height: '100%' },
});
