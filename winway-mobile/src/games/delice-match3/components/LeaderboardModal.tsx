import React, { useEffect, useState } from 'react';
import { View, Modal, StyleSheet, FlatList, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { Text } from '@components/Text';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getAllUsers } from '@services/local/users';
import { UserProfile } from '@services/local/users';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LEVELS } from '../data/levels';

interface LeaderboardModalProps {
    visible: boolean;
    onClose: () => void;
}

export function LeaderboardModal({ visible, onClose }: LeaderboardModalProps) {
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (visible) {
            loadLeaderboard();
        }
    }, [visible]);

    const loadLeaderboard = async () => {
        setLoading(true);
        try {
            // Get all local users for now (or switch to API if online)
            const allUsers = await getAllUsers();
            
            // Calculate delice score for each user (max level + total stars)
            // Note: In a real backend, this would be aggregated on the server.
            // For local/mock, we might only have the current user's full details in AsyncStorage
            // unless we store a "leaderboard" object.
            
            // For now, let's mock a leaderboard mixed with real user data if available
            // or just use the current user's data to show them in the list.
            
            // 1. Get current user stats
            const currentUid = (await AsyncStorage.getItem('user_uid')) || 'guest';
            
            let stars = 0;
            let levelsCompleted = 0;
            for (const l of LEVELS) {
                const s = await AsyncStorage.getItem(`delice_stars_${l.id}`);
                const starVal = s ? parseInt(s, 10) : 0;
                stars += starVal;
                if (starVal > 0) levelsCompleted++;
            }

            // 2. Mock other players
            const mockPlayers = [
                { uid: 'm1', username: 'Ahmed', delice_levels_done: 45, delice_stars: 120 },
                { uid: 'm2', username: 'Sarah', delice_levels_done: 32, delice_stars: 95 },
                { uid: 'm3', username: 'Youssef', delice_levels_done: 28, delice_stars: 80 },
                { uid: 'm4', username: 'Amira', delice_levels_done: 20, delice_stars: 60 },
                { uid: 'm5', username: 'Karim', delice_levels_done: 15, delice_stars: 45 },
            ];

            // 3. Add current user
            const currentUser = {
                uid: currentUid,
                username: 'أنت', // "You"
                delice_levels_done: levelsCompleted,
                delice_stars: stars,
                isCurrentUser: true
            };

            const allPlayers = [...mockPlayers, currentUser];

            // 4. Sort by stars descending
            allPlayers.sort((a, b) => b.delice_stars - a.delice_stars);

            setUsers(allPlayers);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    if (!visible) return null;

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <View style={styles.overlay}>
                <View style={styles.card}>
                    <LinearGradient
                        colors={['#fff', '#f0f9ff']}
                        style={StyleSheet.absoluteFill}
                    />
                    
                    <View style={styles.header}>
                        <Text style={styles.title}>🏆 ترتيب الأبطال</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="close" size={24} color="#64748b" />
                        </TouchableOpacity>
                    </View>

                    {loading ? (
                        <ActivityIndicator size="large" color="#0ea5e9" style={{ marginTop: 20 }} />
                    ) : (
                        <FlatList
                            data={users}
                            keyExtractor={(item) => item.uid}
                            contentContainerStyle={{ paddingBottom: 20 }}
                            renderItem={({ item, index }) => (
                                <View style={[styles.row, item.isCurrentUser && styles.currentUserRow]}>
                                    <View style={[
                                        styles.rankBadge, 
                                        index === 0 && styles.goldRank,
                                        index === 1 && styles.silverRank,
                                        index === 2 && styles.bronzeRank
                                    ]}>
                                        <Text style={[styles.rankText, index < 3 && { color: '#fff' }]}>{index + 1}</Text>
                                    </View>
                                    <View style={styles.userInfo}>
                                        <Text style={styles.username}>{item.username}</Text>
                                        <Text style={styles.levelInfo}>{item.delice_levels_done} مستوى مكتمل</Text>
                                    </View>
                                    <View style={styles.scoreInfo}>
                                        <Text style={styles.scoreText}>{item.delice_stars}</Text>
                                        <Ionicons name="star" size={16} color="#fbbf24" />
                                    </View>
                                </View>
                            )}
                            ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 20, color: '#64748b' }}>لا يوجد لاعبين حتى الآن</Text>}
                        />
                    )}
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        padding: 20,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 20,
        height: '70%',
        elevation: 10,
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
        paddingBottom: 10,
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#0f172a',
    },
    closeBtn: {
        padding: 5,
        backgroundColor: '#f1f5f9',
        borderRadius: 20,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 12,
        marginBottom: 8,
        elevation: 2,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowOffset: { width: 0, height: 2 },
        borderWidth: 1,
        borderColor: 'transparent',
    },
    currentUserRow: {
        backgroundColor: '#fffbeb',
        borderColor: '#fcd34d',
        elevation: 4,
    },
    rankBadge: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#f1f5f9',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    goldRank: {
        backgroundColor: '#fbbf24',
    },
    silverRank: {
        backgroundColor: '#94a3b8',
    },
    bronzeRank: {
        backgroundColor: '#b45309',
    },
    rankText: {
        fontWeight: 'bold',
        color: '#64748b',
        fontSize: 16,
    },
    userInfo: {
        flex: 1,
    },
    username: {
        fontWeight: 'bold',
        fontSize: 16,
        color: '#334155',
        textAlign: 'left',
    },
    levelInfo: {
        fontSize: 12,
        color: '#94a3b8',
        textAlign: 'left',
    },
    scoreInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fffbeb',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    scoreText: {
        fontWeight: 'bold',
        color: '#d97706',
        marginRight: 4,
    },
});
