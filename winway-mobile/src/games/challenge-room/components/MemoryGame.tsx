import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { MemoryLevel, MEMORY_THEMES } from '@services/local/admin/memory';

const { width } = Dimensions.get('window');

type Card = {
    id: number;
    content: string; // Emoji or Image Source (handled as string/object)
    matched: boolean;
    isFlipped: boolean;
}

export function MemoryGame({
    level,
    onComplete
}: {
    level: MemoryLevel;
    onComplete: () => void;
}) {
    const [cards, setCards] = useState<Card[]>([]);
    const [opened, setOpened] = useState<number[]>([]);
    const [isSolved, setIsSolved] = useState(false);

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
        setOpened([]);
        setIsSolved(false);
    }, [level]);

    function shuffle(array: any[]) {
        let currentIndex = array.length, randomIndex;
        while (currentIndex !== 0) {
            randomIndex = Math.floor(Math.random() * currentIndex);
            currentIndex--;
            [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
        }
        return array;
    }

    function handleCardPress(idx: number) {
        if (isSolved) return;
        if (cards[idx].isFlipped || cards[idx].matched) return;
        if (opened.length >= 2) return; // Prevent opening more than 2

        // Flip card
        const newCards = [...cards];
        newCards[idx].isFlipped = true;
        setCards(newCards);

        const newOpened = [...opened, idx];
        setOpened(newOpened);

        if (newOpened.length === 2) {
            const firstIdx = newOpened[0];
            const secondIdx = newOpened[1];

            if (cards[firstIdx].content === cards[secondIdx].content) {
                // Match!
                setTimeout(() => {
                    const matchedCards = [...newCards];
                    matchedCards[firstIdx].matched = true;
                    matchedCards[secondIdx].matched = true;
                    setCards(matchedCards);
                    setOpened([]);
                    checkWin(matchedCards);
                }, 500);
            } else {
                // No Match
                setTimeout(() => {
                    const resetCards = [...newCards];
                    resetCards[firstIdx].isFlipped = false;
                    resetCards[secondIdx].isFlipped = false;
                    setCards(resetCards);
                    setOpened([]);
                }, 1000);
            }
        }
    }

    function checkWin(currentCards: Card[]) {
        if (currentCards.every(c => c.matched)) {
            setIsSolved(true);
            onComplete();
        }
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>لوج على خوه!</Text>
            <View style={styles.grid}>
                {cards.map((card, i) => (
                    <TouchableOpacity
                        key={i}
                        style={[
                            styles.card,
                            card.isFlipped || card.matched ? styles.cardOpen : styles.cardClosed,
                            card.matched && styles.cardMatched
                        ]}
                        onPress={() => handleCardPress(i)}
                        activeOpacity={0.8}
                    >
                        {(card.isFlipped || card.matched) && (
                            <Text style={styles.cardContent}>
                                {typeof card.content === 'string' ? card.content : '🖼️'}
                            </Text>
                        )}
                        {!(card.isFlipped || card.matched) && (
                            <Text style={styles.cardBack}>?</Text>
                        )}
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, alignItems: 'center', width: '100%' },
    title: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 20, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 5 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
    card: {
        width: 60, height: 60, borderRadius: 12, justifyContent: 'center', alignItems: 'center',
        shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, elevation: 5
    },
    cardClosed: { backgroundColor: '#3b82f6', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
    cardOpen: { backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 2, borderColor: '#22d3ee' },
    cardMatched: { borderColor: '#4ade80', backgroundColor: 'rgba(34, 197, 94, 0.2)' },
    cardContent: { fontSize: 30 },
    cardBack: { fontSize: 30, color: '#fff', fontWeight: 'bold' }
});
