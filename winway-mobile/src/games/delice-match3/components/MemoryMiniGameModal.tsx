import React, { useState, useEffect, useRef } from 'react';
import { View, Modal, StyleSheet, Image, TouchableOpacity, Alert, Dimensions, Animated } from 'react-native';
import { Text } from '@components/Text';
import { Button } from '@components/Button';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getImageSource } from '@services/imageRegistry';

const { width } = Dimensions.get('window');

// 10 distinct images for 20 cards
const MEMORY_IMAGES = [
    'delice_lait',
    'delice_yaourt',
    'delice_danao',
    'delice_lben',
    'delice_raieb',
    'delice_boire',
    'delice_max_fruits',
    'delice_max_vanille',
    'delice_delisso',
    'delice_mamzouj'
];

interface Card {
    id: string;
    imageKey: string;
    isFlipped: boolean;
    isMatched: boolean;
}

interface MemoryMiniGameModalProps {
    visible: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export function MemoryMiniGameModal({ visible, onClose, onSuccess }: MemoryMiniGameModalProps) {
    const [cards, setCards] = useState<Card[]>([]);
    const [timeLeft, setTimeLeft] = useState(60);
    const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [gameState, setGameState] = useState<'playing' | 'won' | 'lost'>('playing');

    // Timer
    useEffect(() => {
        if (!visible || gameState !== 'playing') return;

        if (timeLeft <= 0) {
            setGameState('lost');
            Alert.alert('انتهى الوقت!', 'حظ أوفر في المرة القادمة.', [
                { text: 'إغلاق', onPress: onClose }
            ]);
            return;
        }

        const timer = setInterval(() => {
            setTimeLeft(t => t - 1);
        }, 1000);

        return () => clearInterval(timer);
    }, [visible, timeLeft, gameState]);

    // Init Game
    useEffect(() => {
        if (visible) {
            startNewGame();
        } else {
            // Reset
            setCards([]);
            setFlippedIndices([]);
            setGameState('playing');
        }
    }, [visible]);

    const startNewGame = () => {
        // Create pairs
        let newCards: Card[] = [];
        MEMORY_IMAGES.forEach((img) => {
            newCards.push({ id: Math.random().toString(), imageKey: img, isFlipped: false, isMatched: false });
            newCards.push({ id: Math.random().toString(), imageKey: img, isFlipped: false, isMatched: false });
        });

        // Shuffle
        newCards = newCards.sort(() => Math.random() - 0.5);
        setCards(newCards);
        setTimeLeft(60);
        setFlippedIndices([]);
        setIsProcessing(false);
        setGameState('playing');
    };

    const handleCardPress = (index: number) => {
        if (isProcessing || gameState !== 'playing') return;
        if (cards[index].isFlipped || cards[index].isMatched) return;

        // Flip card
        const newCards = [...cards];
        newCards[index].isFlipped = true;
        setCards(newCards);

        const newFlipped = [...flippedIndices, index];
        setFlippedIndices(newFlipped);

        if (newFlipped.length === 2) {
            setIsProcessing(true);
            checkForMatch(newFlipped[0], newFlipped[1]);
        }
    };

    const checkForMatch = (idx1: number, idx2: number) => {
        const card1 = cards[idx1];
        const card2 = cards[idx2];

        if (card1.imageKey === card2.imageKey) {
            // Match!
            setTimeout(() => {
                const newCards = [...cards];
                newCards[idx1].isMatched = true;
                newCards[idx2].isMatched = true;
                setCards(newCards);
                setFlippedIndices([]);
                setIsProcessing(false);
                
                // Check Win
                if (newCards.every(c => c.isMatched)) {
                    setGameState('won');
                    setTimeout(() => {
                        Alert.alert('مبروك! 🎉', 'لقد ربحت 5 حركات إضافية!', [
                            { text: 'رائع!', onPress: onSuccess }
                        ]);
                    }, 500);
                }
            }, 500);
        } else {
            // No Match
            setTimeout(() => {
                const newCards = [...cards];
                newCards[idx1].isFlipped = false;
                newCards[idx2].isFlipped = false;
                setCards(newCards);
                setFlippedIndices([]);
                setIsProcessing(false);
            }, 1000);
        }
    };

    if (!visible) return null;

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <View style={styles.overlay}>
                <View style={styles.cardContainer}>
                     <LinearGradient
                        colors={['#fff', '#f0f9ff']}
                        style={StyleSheet.absoluteFill}
                    />
                    
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="close" size={24} color="#fff" />
                        </TouchableOpacity>
                        <Text style={styles.title}>ذاكرة ديليس 🧠</Text>
                        <View style={{ width: 40 }} />
                    </View>

                    {/* Stats Bar */}
                    <View style={styles.statsBar}>
                        <View style={styles.timerBadge}>
                            <Ionicons name="time" size={20} color={timeLeft <= 10 ? "#ef4444" : "#64748b"} />
                            <Text style={[styles.timerText, timeLeft <= 10 && { color: '#ef4444' }]}>
                                {timeLeft}s
                            </Text>
                        </View>
                        <Text style={styles.instruction}>طابق جميع الصور لتربح +5 حركات!</Text>
                    </View>

                    {/* Grid */}
                    <View style={styles.gridContainer}>
                        {cards.map((card, index) => (
                            <TouchableOpacity
                                key={card.id}
                                style={[styles.cardWrapper]}
                                onPress={() => handleCardPress(index)}
                                activeOpacity={0.8}
                            >
                                <View style={[
                                    styles.cardInner, 
                                    (card.isFlipped || card.isMatched) ? styles.cardFlipped : styles.cardBack,
                                    card.isMatched && styles.cardMatched
                                ]}>
                                    {(card.isFlipped || card.isMatched) ? (
                                        <Image 
                                            source={getImageSource(card.imageKey)}
                                            style={styles.cardImage}
                                            resizeMode="contain"
                                        />
                                    ) : (
                                        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', width: '100%', height: '100%'}}>
                                            <Image 
                                                source={require('@assets/images/logodelicematch.png')}
                                                style={{width: '80%', height: '80%', opacity: 0.9}}
                                                resizeMode="contain"
                                            />
                                        </View>
                                    )}
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>

                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 10,
    },
    cardContainer: {
        width: '100%',
        maxWidth: 500,
        backgroundColor: '#fff',
        borderRadius: 24,
        overflow: 'hidden',
        paddingBottom: 20,
        maxHeight: '90%',
    },
    header: {
        height: 60,
        backgroundColor: '#0284c7',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        elevation: 4,
    },
    title: {
        fontSize: 20,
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
    statsBar: {
        flexDirection: 'column',
        alignItems: 'center',
        padding: 15,
        gap: 10,
    },
    timerBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f1f5f9',
        paddingHorizontal: 16,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    timerText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#64748b',
        marginLeft: 6,
    },
    instruction: {
        fontSize: 14,
        color: '#64748b',
        textAlign: 'center',
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 10,
        paddingHorizontal: 15,
        marginBottom: 20,
    },
    cardWrapper: {
        width: (width > 500 ? 460 : width - 60) / 4 - 8, // 4 columns with gap logic
        aspectRatio: 1, // Square
        margin: 0,
    },
    cardInner: {
        width: '100%',
        height: '100%',
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 3,
        backgroundColor: '#fff',
    },
    cardBack: {
        backgroundColor: '#fff', // White background for logo
        borderColor: '#0284c7',
        borderWidth: 2,
        borderBottomWidth: 4, // 3D effect
    },
    cardFlipped: {
        backgroundColor: '#fff',
        borderColor: '#cbd5e1',
        borderBottomWidth: 4,
    },
    cardMatched: {
        borderColor: '#22c55e',
        backgroundColor: '#dcfce7',
        opacity: 0.8,
        transform: [{scale: 0.95}]
    },
    cardImage: {
        width: '75%',
        height: '75%',
    },
    cardBackImage: {
        width: '60%',
        height: '60%',
        tintColor: 'rgba(255,255,255,0.9)',
    },
});
