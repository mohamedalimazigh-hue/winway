import React, { useState, useEffect } from 'react';
import { View, Modal, StyleSheet, Image, TouchableOpacity, Alert, Dimensions } from 'react-native';
import { Text } from '@components/Text';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getImageSource } from '@services/imageRegistry';
import { PRODUCTS } from '../data/products';

const { width } = Dimensions.get('window');

interface PuzzleMiniGameModalProps {
    visible: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

const GRID_SIZE = 3;
const TILE_COUNT = GRID_SIZE * GRID_SIZE;

export function PuzzleMiniGameModal({ visible, onClose, onSuccess }: PuzzleMiniGameModalProps) {
    // State
    const [tiles, setTiles] = useState<(number | null)[]>([]); // Array of 9, values 0-8 (8 is empty)
    const [emptyIndex, setEmptyIndex] = useState<number>(8);
    const [gameState, setGameState] = useState<'playing' | 'won' | 'lost'>('playing');
    const [targetImage, setTargetImage] = useState<any>(null);

    // Layout constants
    const containerWidth = Math.min(width - 60, 300);
    const BORDER_WIDTH = 2;
    const tileSize = (containerWidth - (BORDER_WIDTH * 2)) / GRID_SIZE;

    // Init Game
    useEffect(() => {
        if (visible) {
            startNewGame();
        } else {
            setGameState('playing');
            setTiles([]);
        }
    }, [visible]);

    const startNewGame = () => {
        // Pick random product image
        const randomProduct = PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)];
        
        // Ensure we have a valid image source, fallback to logo if not
        const source = getImageSource(randomProduct.imageKey);
        setTargetImage(source || require('@assets/images/logodelicematch.png'));

        // Create solved state: [0, 1, 2, ..., 8] (8 is empty)
        let newTiles = Array.from({ length: TILE_COUNT }, (_, i) => i);
        let currentEmpty = TILE_COUNT - 1; // Last one is empty

        // Shuffle by simulating valid moves to ensure solvability
        // 100 random moves should be enough
        let lastMove = -1;
        for (let i = 0; i < 150; i++) {
            const neighbors = getNeighbors(currentEmpty);
            // Avoid undoing the last move immediately if possible
            const validNeighbors = neighbors.filter(n => n !== lastMove);
            const move = validNeighbors.length > 0 
                ? validNeighbors[Math.floor(Math.random() * validNeighbors.length)]
                : neighbors[Math.floor(Math.random() * neighbors.length)];
            
            // Swap
            newTiles[currentEmpty] = newTiles[move];
            newTiles[move] = TILE_COUNT - 1; // 8
            
            lastMove = currentEmpty;
            currentEmpty = move;
        }

        setTiles(newTiles);
        setEmptyIndex(currentEmpty);
        setGameState('playing');
    };

    const getNeighbors = (index: number) => {
        const row = Math.floor(index / GRID_SIZE);
        const col = index % GRID_SIZE;
        const neighbors = [];

        if (row > 0) neighbors.push(index - GRID_SIZE); // Up
        if (row < GRID_SIZE - 1) neighbors.push(index + GRID_SIZE); // Down
        if (col > 0) neighbors.push(index - 1); // Left
        if (col < GRID_SIZE - 1) neighbors.push(index + 1); // Right

        return neighbors;
    };

    const handleTilePress = (index: number) => {
        if (gameState !== 'playing') return;

        // Check if adjacent to empty
        const neighbors = getNeighbors(emptyIndex);
        if (neighbors.includes(index)) {
            // Swap
            const newTiles = [...tiles];
            newTiles[emptyIndex] = newTiles[index];
            newTiles[index] = TILE_COUNT - 1; // Empty value
            
            setTiles(newTiles);
            setEmptyIndex(index);

            // Check Win
            checkWin(newTiles);
        }
    };

    const checkWin = (currentTiles: number[]) => {
        // Check if tiles are in order [0, 1, 2, ..., 8]
        const isWin = currentTiles.every((val, index) => val === index);
        if (isWin) {
            setGameState('won');
            setTimeout(() => {
                Alert.alert('أحسنت! 🎉', 'لقد أتممت الصورة بنجاح!', [
                    { text: 'تم', onPress: onSuccess }
                ]);
            }, 300);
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
                        <Text style={styles.title}>ركّب الصورة 🧩</Text>
                        <View style={{ width: 40 }} />
                    </View>

                    {/* Stats Bar */}
                    <View style={styles.statsBar}>
                        <Text style={styles.instruction}>رتب القطع لتكوين الصورة!</Text>
                    </View>

                    {/* Puzzle Area */}
                    <View style={styles.puzzleWrapper}>
                        {/* Reference Image (Small) */}
                        <View style={styles.refImageContainer}>
                            <Text style={styles.refLabel}>الهدف:</Text>
                            {targetImage && (
                                <Image source={targetImage} style={styles.refImage} resizeMode="stretch" />
                            )}
                        </View>

                        {/* Grid */}
                        <View style={[styles.grid, { width: containerWidth, height: containerWidth }]}>
                            {tiles.length > 0 && tiles.map((tileVal, index) => {
                                // If tileVal is 8 (last one), it's the empty slot visually (transparent)
                                if (tileVal === TILE_COUNT - 1) {
                                    return <View key={`empty-${index}`} style={{ width: tileSize, height: tileSize }} />;
                                }

                                // Calculate original position of this tile content
                                const originRow = Math.floor(tileVal! / GRID_SIZE);
                                const originCol = tileVal! % GRID_SIZE;

                                return (
                                    <TouchableOpacity
                                        key={`tile-${tileVal}`}
                                        style={[
                                            styles.tile,
                                            { width: tileSize, height: tileSize }
                                        ]}
                                        onPress={() => handleTilePress(index)}
                                        activeOpacity={0.9}
                                    >
                                        <View style={{ width: tileSize, height: tileSize, overflow: 'hidden' }}>
                                            <Image 
                                                source={targetImage}
                                                style={{
                                                    width: containerWidth - (BORDER_WIDTH * 2), // Match content width
                                                    height: containerWidth - (BORDER_WIDTH * 2),
                                                    transform: [
                                                        { translateX: -originCol * tileSize },
                                                        { translateY: -originRow * tileSize }
                                                    ]
                                                }}
                                                resizeMode="stretch"
                                            />
                                        </View>
                                        {/* Border/Grid lines */}
                                        <View style={styles.tileBorder} />
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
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
        maxWidth: 400,
        backgroundColor: '#fff',
        borderRadius: 24,
        overflow: 'hidden',
        paddingBottom: 20,
    },
    header: {
        height: 60,
        backgroundColor: '#f59e0b', // Orange for Puzzle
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
    puzzleWrapper: {
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    refImageContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
        backgroundColor: '#fff',
        padding: 5,
        borderRadius: 8,
        elevation: 2,
    },
    refLabel: {
        fontSize: 14,
        color: '#64748b',
        marginRight: 10,
        fontWeight: 'bold',
    },
    refImage: {
        width: 60,
        height: 60,
        borderRadius: 4,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        backgroundColor: '#e2e8f0',
        borderWidth: 2,
        borderColor: '#cbd5e1',
        borderRadius: 4,
    },
    tile: {
        overflow: 'hidden',
    },
    tileBorder: {
        ...StyleSheet.absoluteFillObject,
        borderWidth: 1,
        borderColor: '#fff',
        opacity: 0.5,
    }
});
