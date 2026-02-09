import React from 'react';
import { View, StyleSheet, Modal, TouchableOpacity, Text, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

interface LevelResultModalProps {
    visible: boolean;
    levelId: number | null;
    stars: number;
    onClose: () => void;
    onReplay: () => void;
}

export function LevelResultModal({ visible, levelId, stars, onClose, onReplay }: LevelResultModalProps) {
    if (!visible || levelId === null) return null;

    return (
        <Modal
            transparent
            visible={visible}
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.container}>
                    {/* Header Decoration */}
                    <View style={styles.headerDeco}>
                        <LinearGradient
                            colors={['#29ABE2', '#0071BC']}
                            style={styles.headerGradient}
                        />
                        <View style={styles.starContainer}>
                            <Ionicons name="star" size={50} color="#fbbf24" style={styles.mainStar} />
                            {stars >= 2 && <Ionicons name="star" size={40} color="#fbbf24" style={[styles.sideStar, styles.leftStar]} />}
                            {stars >= 3 && <Ionicons name="star" size={40} color="#fbbf24" style={[styles.sideStar, styles.rightStar]} />}
                        </View>
                    </View>

                    <View style={styles.content}>
                        <Text style={styles.title}>Niveau {levelId} Terminé !</Text>
                        <Text style={styles.scoreText}>Vous avez gagné {stars} Étoiles</Text>
                        
                        <View style={styles.divider} />

                        <View style={styles.actions}>
                            <TouchableOpacity style={styles.actionBtn} onPress={onClose}>
                                <Ionicons name="close-circle-outline" size={40} color="#ef4444" />
                                <Text style={styles.actionText}>Fermer</Text>
                            </TouchableOpacity>
                            
                            <TouchableOpacity style={styles.actionBtn} onPress={onReplay}>
                                <Ionicons name="play-circle" size={50} color="#0071BC" />
                                <Text style={[styles.actionText, { color: '#0071BC', fontWeight: 'bold' }]}>Rejouer</Text>
                            </TouchableOpacity>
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
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    container: {
        width: width * 0.85,
        backgroundColor: '#fff',
        borderRadius: 24,
        overflow: 'hidden',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    headerDeco: {
        height: 120,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    headerGradient: {
        position: 'absolute',
        top: -60,
        left: -50,
        right: -50,
        height: 180,
        borderRadius: 100,
        transform: [{ scaleX: 1.5 }],
    },
    starContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        marginTop: 20,
    },
    mainStar: {
        marginBottom: 10,
        zIndex: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 2,
    },
    sideStar: {
        opacity: 0.9,
    },
    leftStar: {
        marginRight: -10,
        transform: [{ rotate: '-15deg' }],
    },
    rightStar: {
        marginLeft: -10,
        transform: [{ rotate: '15deg' }],
    },
    content: {
        paddingHorizontal: 24,
        paddingBottom: 24,
        alignItems: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#1e293b',
        marginBottom: 8,
    },
    scoreText: {
        fontSize: 16,
        color: '#64748b',
        marginBottom: 20,
    },
    divider: {
        height: 1,
        width: '100%',
        backgroundColor: '#e2e8f0',
        marginBottom: 20,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        width: '100%',
    },
    actionBtn: {
        alignItems: 'center',
        gap: 4,
    },
    actionText: {
        fontSize: 14,
        color: '#64748b',
    },
});
