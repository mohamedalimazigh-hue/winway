import React, { useState, useEffect } from 'react';
import { View, Modal, StyleSheet, Image, TouchableOpacity, ActivityIndicator, Alert, ScrollView, Dimensions } from 'react-native';
import { Text } from '@components/Text';
import { Button } from '@components/Button';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { DeliceQuestion } from '@services/api/admin/deliceQuiz';
// import { getRandomDeliceQuestion } from '@services/api/deliceQuiz';
import { Jalal } from '@components/Jalal';

const { width, height } = Dimensions.get('window');

interface BoosterQuizModalProps {
    visible: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export function BoosterQuizModal({ visible, onClose, onSuccess }: BoosterQuizModalProps) {
    const [question, setQuestion] = useState<DeliceQuestion | null>(null);
    const [loading, setLoading] = useState(false);
    const [selectedOption, setSelectedOption] = useState<number | null>(null);
    const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
    const [timeLeft, setTimeLeft] = useState(30);

    useEffect(() => {
        if (visible) {
            loadQuestion();
            setTimeLeft(30);
        } else {
            // Reset state on close
            setQuestion(null);
            setSelectedOption(null);
            setIsCorrect(null);
        }
    }, [visible]);

    // Timer Logic
    useEffect(() => {
        if (!visible || !question || selectedOption !== null) return;

        if (timeLeft <= 0) {
            handleTimeout();
            return;
        }

        const timer = setInterval(() => {
            setTimeLeft(t => t - 1);
        }, 1000);

        return () => clearInterval(timer);
    }, [visible, timeLeft, question, selectedOption]);

    const handleTimeout = () => {
        Alert.alert('انتهى الوقت!', 'لقد نفد الوقت للإجابة.', [
            { text: 'حسناً', onPress: onClose }
        ]);
    };

    const loadQuestion = async () => {
        setLoading(true);
        try {
            // Mock Delice Questions
            const mockQuestions: DeliceQuestion[] = [
                {
                    id: 'q1',
                    question: 'ما هو المكون الأساسي في عصير ديليس دان؟',
                    options: ['الحليب والفواكه', 'الشوكولاتة', 'الخضروات', 'الماء فقط'],
                    correctIndex: 0,
                    category: 'products'
                },
                {
                    id: 'q2',
                    question: 'أي من هذه المنتجات يعتبر زبادي للشرب؟',
                    options: ['ديليس دان', 'ديليس كريمي', 'ديليس جبن', 'ديليس ماء'],
                    correctIndex: 0,
                    category: 'products'
                },
                {
                    id: 'q3',
                    question: 'ما هو شعار ديليس؟',
                    options: ['الجودة والطعم', 'الصحة والحيوية', 'الأفضل دائماً', 'الطبيعة في علبة'],
                    correctIndex: 0, // Assuming first is generic placeholder
                    category: 'brand'
                },
                {
                    id: 'q4',
                    question: 'كم عدد نكهات ديليس دان؟',
                    options: ['أكثر من 5', 'واحدة فقط', 'اثنان', 'لا يوجد نكهات'],
                    correctIndex: 0,
                    category: 'products'
                }
            ];
            
            const randomQ = mockQuestions[Math.floor(Math.random() * mockQuestions.length)];
            setQuestion(randomQ);
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'Failed to load quiz');
            onClose();
        } finally {
            setLoading(false);
        }
    };

    const handleAnswer = (index: number) => {
        if (selectedOption !== null) return; // Prevent multiple clicks

        setSelectedOption(index);
        
        if (question && index === question.correctIndex) {
            setIsCorrect(true);
            setTimeout(() => {
                onSuccess();
            }, 1000);
        } else {
            setIsCorrect(false);
            setTimeout(() => {
                Alert.alert('خطأ', 'إجابة خاطئة! حاول مرة أخرى لاحقاً.', [
                    { text: 'حسناً', onPress: onClose }
                ]);
            }, 1000);
        }
    };

    if (!visible) return null;

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <View style={styles.overlay}>
                {/* Main Card Container */}
                <View style={styles.cardContainer}>
                    {/* Decorative Background */}
                    <LinearGradient
                        colors={['#fff', '#f0f9ff']}
                        style={StyleSheet.absoluteFill}
                    />

                    {/* Top Header Bar */}
                    <View style={styles.headerBar}>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="close" size={24} color="#fff" />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>سؤال التحدي</Text>
                        <View style={{ width: 40 }} /> 
                    </View>

                    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                        
                        {/* Logo & Branding */}
                        <View style={styles.brandingSection}>
                            <Image 
                                source={require('@assets/images/logodelicematch.png')}
                                style={styles.logo}
                                resizeMode="contain"
                            />
                            <Text style={styles.mainTitle}>أجب واربح مع ديليس!</Text>
                            <Text style={styles.subTitle}>
                                جاوب صح وخذ <Text style={{color: '#0ea5e9', fontWeight: 'bold'}}>+10 نقاط</Text> لكل مطابقة لمدة 5 حركات 🔥
                            </Text>
                        </View>

                        {/* Timer Badge */}
                        <View style={[
                            styles.timerBadge,
                            timeLeft <= 10 && { backgroundColor: '#fee2e2', borderColor: '#ef4444' }
                        ]}>
                            <Ionicons name="time" size={24} color={timeLeft <= 10 ? "#ef4444" : "#64748b"} />
                            <Text style={[styles.timerText, timeLeft <= 10 && { color: '#ef4444' }]}>
                                00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}
                            </Text>
                        </View>

                        {loading ? (
                            <View style={{ padding: 40, alignItems: 'center' }}>
                                <ActivityIndicator size="large" color="#0ea5e9" />
                                <Text style={{ marginTop: 10, color: '#64748b' }}>جاري تحميل السؤال...</Text>
                            </View>
                        ) : question ? (
                            <View style={styles.quizBody}>
                                {/* Question Box */}
                                <View style={styles.questionBox}>
                                    <Text style={styles.questionText}>{question.question}</Text>
                                </View>

                                {/* Options */}
                                <View style={styles.optionsList}>
                                    {question.options.map((opt, index) => {
                                        let btnColors = ['#fff', '#f8fafc'];
                                        let borderColor = '#e2e8f0';
                                        let textColor = '#334155';
                                        let iconName = 'radio-button-off';
                                        let iconColor = '#cbd5e1';

                                        if (selectedOption === index) {
                                            if (isCorrect === true) {
                                                btnColors = ['#22c55e', '#16a34a'];
                                                borderColor = '#15803d';
                                                textColor = '#fff';
                                                iconName = 'checkmark-circle';
                                                iconColor = '#fff';
                                            } else if (isCorrect === false) {
                                                btnColors = ['#ef4444', '#dc2626'];
                                                borderColor = '#b91c1c';
                                                textColor = '#fff';
                                                iconName = 'close-circle';
                                                iconColor = '#fff';
                                            } else {
                                                // Waiting state
                                                btnColors = ['#0ea5e9', '#0284c7'];
                                                borderColor = '#0369a1';
                                                textColor = '#fff';
                                                iconName = 'radio-button-on';
                                                iconColor = '#fff';
                                            }
                                        } else if (selectedOption !== null && index === question.correctIndex && isCorrect === false) {
                                             // Show correct answer if user missed
                                             btnColors = ['#dcfce7', '#bbf7d0'];
                                             borderColor = '#86efac';
                                             textColor = '#166534';
                                             iconName = 'checkmark-circle';
                                             iconColor = '#166534';
                                        }

                                        return (
                                            <TouchableOpacity 
                                                key={index}
                                                activeOpacity={0.9}
                                                onPress={() => handleAnswer(index)}
                                                disabled={selectedOption !== null}
                                                style={[styles.optionWrapper, { borderColor }]}
                                            >
                                                <LinearGradient
                                                    colors={btnColors}
                                                    style={styles.optionGradient}
                                                    start={{x: 0, y: 0}} end={{x: 0, y: 1}}
                                                >
                                                    <View style={styles.optionContent}>
                                                        <Text style={[styles.optionText, { color: textColor }]}>{opt}</Text>
                                                        <Ionicons name={iconName as any} size={24} color={iconColor} />
                                                    </View>
                                                </LinearGradient>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            </View>
                        ) : (
                            <View style={{ padding: 20, alignItems: 'center' }}>
                                <Text style={{ color: '#64748b' }}>لا توجد أسئلة متاحة حالياً.</Text>
                                <Button title="إغلاق" onPress={onClose} style={{ marginTop: 20 }} />
                            </View>
                        )}
                    </ScrollView>

                    {/* Footer / Mascot Decoration (Optional) */}
                    <View style={styles.mascotContainer} pointerEvents="none">
                         {/* We can put a small Jalal here if we want, but might overlay content. 
                             Let's keep it clean or put it at the top. */}
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.85)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 15,
    },
    cardContainer: {
        width: '100%',
        maxWidth: 500,
        maxHeight: '85%',
        backgroundColor: '#fff',
        borderRadius: 24,
        overflow: 'hidden',
        elevation: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 15,
    },
    headerBar: {
        height: 60,
        backgroundColor: '#0284c7',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        elevation: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
    },
    closeBtn: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 20,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    brandingSection: {
        alignItems: 'center',
        marginBottom: 20,
    },
    logo: {
        width: 160,
        height: 80,
        marginBottom: 10,
    },
    mainTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: '#1e293b',
        textAlign: 'center',
        marginBottom: 5,
    },
    subTitle: {
        fontSize: 14,
        color: '#64748b',
        textAlign: 'center',
        lineHeight: 22,
        paddingHorizontal: 10,
    },
    timerBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        backgroundColor: '#f1f5f9',
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 30,
        borderWidth: 2,
        borderColor: '#e2e8f0',
        marginBottom: 25,
    },
    timerText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#64748b',
        marginLeft: 8,
        fontVariant: ['tabular-nums'],
    },
    quizBody: {
        width: '100%',
    },
    questionBox: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
    },
    questionText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#334155',
        textAlign: 'center',
        lineHeight: 28,
    },
    optionsList: {
        gap: 12,
    },
    optionWrapper: {
        borderRadius: 16,
        borderWidth: 2, // Thicker border for button feel
        backgroundColor: '#fff',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        overflow: 'hidden',
    },
    optionGradient: {
        padding: 16,
    },
    optionContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    optionText: {
        fontSize: 16,
        fontWeight: '700',
        flex: 1,
        textAlign: 'right',
        marginRight: 10,
    },
    mascotContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
    }
});
