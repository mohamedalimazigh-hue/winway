import React, { useEffect, useState } from 'react';
import { View, Modal, StyleSheet, FlatList, TouchableOpacity, Image, Alert, Linking } from 'react-native';
import { Text } from '@components/Text';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector, useDispatch } from 'react-redux';
import { upsertUserProfile } from '@services/local/users';
import { loadProfile } from '@features/profile/profileSlice';
import { SERVER_URL } from '../../../config';

interface MissionsModalProps {
    visible: boolean;
    onClose: () => void;
}

interface Mission {
    id: string;
    title: string;
    target: number;
    current: number;
    completed: boolean;
    claimed: boolean;
    reward: number;
    icon: string;
}

import { LEVELS } from '../data/levels';

export function MissionsModal({ visible, onClose }: MissionsModalProps) {
    const [missions, setMissions] = useState<Mission[]>([]);
    const [coins, setCoins] = useState(0);
    
    // Get user profile from Redux
    const { profile } = useSelector((state: any) => state.profile);
    const dispatch = useDispatch<any>();

    useEffect(() => {
        if (visible) {
            loadMissions();
        }
    }, [visible]);

    const loadMissions = async () => {
        try {
            // Load stats
            // Calculate max level reached (highest ID with stars) and total stars
            let maxLevel = 0;
            let stars = 0;
            for (const l of LEVELS) {
                const s = await AsyncStorage.getItem(`delice_stars_${l.id}`);
                const starVal = s ? parseInt(s, 10) : 0;
                stars += starVal;
                if (starVal > 0 && l.id > maxLevel) {
                    maxLevel = l.id;
                }
            }

            // Load claimed missions
            const claimedStr = await AsyncStorage.getItem('delice_claimed_missions');
            const claimedIds = claimedStr ? JSON.parse(claimedStr) : [];

            // Load Extra Stats
            const maxComboStr = await AsyncStorage.getItem('delice_max_combo');
            const maxCombo = maxComboStr ? parseInt(maxComboStr, 10) : 0;

            const totalCollectedStr = await AsyncStorage.getItem('delice_total_collected');
            const totalCollected = totalCollectedStr ? parseInt(totalCollectedStr, 10) : 0;

            // Load Daily Stats
            const today = new Date().toISOString().split('T')[0];
            const lastDate = await AsyncStorage.getItem('delice_last_play_date');
            
            let dailyPlays = 0;
            let dailyWins = 0;

            if (lastDate === today) {
                const playsStr = await AsyncStorage.getItem('delice_daily_plays');
                const winsStr = await AsyncStorage.getItem('delice_daily_wins');
                dailyPlays = playsStr ? parseInt(playsStr, 10) : 0;
                dailyWins = winsStr ? parseInt(winsStr, 10) : 0;
            }

            // Define all missions
            const allMissions = [
                // Daily Missions
                { id: `daily_login_${today}`, title: 'تسجيل دخول يومي', target: 1, type: 'daily_login', reward: 50, icon: 'calendar' },
                { id: `daily_play_${today}`, title: 'لعب 3 مراحل اليوم', target: 3, type: 'daily_play', reward: 100, icon: 'game-controller' },
                { id: `daily_win_${today}`, title: 'الفوز في مرحلة اليوم', target: 1, type: 'daily_win', reward: 200, icon: 'trophy' },
                
                // Social Missions
                { id: 'fb_follow', title: 'تابعنا على فيسبوك', target: 1, type: 'facebook_follow', reward: 200, icon: 'logo-facebook' },

                // Lifetime Missions
                { id: 'combo3', title: 'تحقيق كومبو 3x', target: 3, type: 'combo', reward: 50, icon: 'flash' },
                { id: 'combo5', title: 'تحقيق كومبو 5x', target: 5, type: 'combo', reward: 150, icon: 'flash' },
                { id: 'collect100', title: 'جمع 100 عنصر', target: 100, type: 'collect', reward: 100, icon: 'cube' },
                { id: 'collect500', title: 'جمع 500 عنصر', target: 500, type: 'collect', reward: 300, icon: 'cube' },
                { id: 'collect1000', title: 'جمع 1000 عنصر', target: 1000, type: 'collect', reward: 500, icon: 'cube' },
                { id: 'l5', title: 'الوصول للمستوى 5', target: 5, type: 'level', reward: 100, icon: 'flag' },
                { id: 'l10', title: 'الوصول للمستوى 10', target: 10, type: 'level', reward: 200, icon: 'trophy' },
                { id: 'l15', title: 'الوصول للمستوى 15', target: 15, type: 'level', reward: 300, icon: 'medal' },
                { id: 'l20', title: 'الوصول للمستوى 20', target: 20, type: 'level', reward: 500, icon: 'ribbon' },
                { id: 'l25', title: 'الوصول للمستوى 25', target: 25, type: 'level', reward: 600, icon: 'ribbon' },
                { id: 'l50', title: 'الوصول للمستوى 50', target: 50, type: 'level', reward: 1000, icon: 'ribbon' },
                { id: 'l100', title: 'الوصول للمستوى 100', target: 100, type: 'level', reward: 2000, icon: 'ribbon' },
                { id: 's20', title: 'جمع 20 نجمة', target: 20, type: 'stars', reward: 150, icon: 'star' },
                { id: 's50', title: 'جمع 50 نجمة', target: 50, type: 'stars', reward: 400, icon: 'star' },
                { id: 's100', title: 'جمع 100 نجمة', target: 100, type: 'stars', reward: 1000, icon: 'planet' },
                { id: 's200', title: 'جمع 200 نجمة', target: 200, type: 'stars', reward: 2000, icon: 'planet' },
                { id: 's300', title: 'جمع 300 نجمة', target: 300, type: 'stars', reward: 3000, icon: 'planet' },
            ];

            const newMissions: Mission[] = allMissions.map(m => {
                let current = 0;
                
                if (m.type === 'level') current = maxLevel;
                else if (m.type === 'stars') current = stars;
                else if (m.type === 'daily_login') current = 1; // Always true if viewing
                else if (m.type === 'daily_play') current = dailyPlays;
                else if (m.type === 'daily_win') current = dailyWins;
                else if (m.type === 'combo') current = maxCombo;
                else if (m.type === 'collect') current = totalCollected;
                else if (m.type === 'facebook_follow') current = profile?.facebook_follow_reward_claimed ? 1 : 0;

                const completed = current >= m.target;
                const claimed = m.type === 'facebook_follow' ? profile?.facebook_follow_reward_claimed : claimedIds.includes(m.id);
                return {
                    id: m.id,
                    title: m.title,
                    target: m.target,
                    current,
                    completed,
                    claimed,
                    reward: m.reward,
                    icon: m.icon
                };
            });

            setMissions(newMissions);
        } catch (e) {
            console.error(e);
        }
    };

    const handleFacebookFollow = async () => {
        // Open FB
        Linking.openURL('https://www.facebook.com/DeliceTunisie'); // Example URL
        
        // Show Alert
        Alert.alert(
            "متابعة فيسبوك",
            "هل قمت بمتابعة الصفحة؟",
            [
                { text: "ليس بعد", style: "cancel" },
                { text: "نعم، تحقق", onPress: verifyFacebookFollow }
            ]
        );
    };

    const verifyFacebookFollow = async () => {
        if (!profile?.uid) return;
        try {
            // Note: Use /users prefix if not included in SERVER_URL base, but here SERVER_URL is base
            // Route is defined in server.js as app.use('/users', usersRouter(app));
            // So full path is SERVER_URL + /users/:id/verify-facebook
            const res = await fetch(`${SERVER_URL}/users/${profile.uid}/verify-facebook`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            
            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                throw new Error(errorData.error || 'Server error');
            }

            const data = await res.json();
            if (data.success) {
                dispatch(loadProfile(profile.uid));
                Alert.alert("مبروك! 🎉", "تم تأكيد المتابعة وحصلت على المكافأة.");
                loadMissions(); // Refresh local list
            } else {
                 if (data.error === 'already_claimed') {
                     Alert.alert("تنبيه", "لقد حصلت على هذه المكافأة مسبقاً.");
                 } else {
                     Alert.alert("خطأ", "حدث خطأ أثناء التحقق.");
                 }
            }
        } catch (e: any) {
            console.error('Verify error:', e);
            if (e.message === 'already_claimed') {
                Alert.alert("تنبيه", "لقد حصلت على هذه المكافأة مسبقاً.");
            } else {
                Alert.alert("خطأ", "فشل الاتصال بالسيرفر. تأكد من اتصالك بالإنترنت.");
            }
        }
    };

    const handleClaim = async (mission: Mission) => {
        if (!mission.completed || mission.claimed) return;

        try {
            // Update claimed status locally
            const claimedStr = await AsyncStorage.getItem('delice_claimed_missions');
            const claimedIds = claimedStr ? JSON.parse(claimedStr) : [];
            const newClaimedIds = [...claimedIds, mission.id];
            await AsyncStorage.setItem('delice_claimed_missions', JSON.stringify(newClaimedIds));

            // Add coins to user profile
            if (profile && profile.uid) {
                const newCoins = (profile.coins || 0) + mission.reward;
                await upsertUserProfile({ 
                    uid: profile.uid, 
                    coins: newCoins 
                });
                
                // Refresh profile in Redux
                dispatch(loadProfile(profile.uid));
                
                Alert.alert("مبروك! 🎉", `تمت إضافة ${mission.reward} قطعة نقدية لرصيدك.`);
            }

            // Update local state
            setMissions(prev => prev.map(m => 
                m.id === mission.id ? { ...m, claimed: true } : m
            ));
        } catch (e) {
            console.error(e);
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
                        <Text style={styles.title}>📜 المهام</Text>
                        
                        {/* Current Coins Display */}
                        <View style={styles.coinBadge}>
                            <Text style={styles.coinText}>{profile?.coins || 0}</Text>
                            <Text style={styles.coinIcon}>🪙</Text>
                        </View>

                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="close" size={24} color="#64748b" />
                        </TouchableOpacity>
                    </View>

                    <FlatList
                        data={missions}
                        keyExtractor={(item) => item.id}
                        contentContainerStyle={{ paddingBottom: 20 }}
                        renderItem={({ item }) => (
                            <View style={[styles.row, item.claimed && styles.claimedRow]}>
                                <View style={[styles.iconBox, item.completed && styles.completedIconBox]}>
                                    <Ionicons name={item.completed ? "checkmark" : item.icon as any} size={24} color={item.completed ? "#fff" : "#0ea5e9"} />
                                </View>
                                <View style={styles.info}>
                                    <Text style={styles.missionTitle}>{item.title}</Text>
                                    <View style={styles.progressBar}>
                                        <View style={[styles.progressFill, { width: `${Math.min(100, (item.current / item.target) * 100)}%` }]} />
                                    </View>
                                    <View style={styles.metaRow}>
                                        <Text style={styles.progressText}>{item.current} / {item.target}</Text>
                                        <Text style={styles.rewardText}>+{item.reward} 🪙</Text>
                                    </View>
                                </View>
                                {item.id === 'fb_follow' && !item.completed ? (
                                    <TouchableOpacity style={[styles.claimBtn, {backgroundColor: '#1877F2'}]} onPress={handleFacebookFollow}>
                                         <Text style={styles.claimBtnText}>متابعة</Text>
                                    </TouchableOpacity>
                                ) : (
                                    item.completed && !item.claimed && (
                                        <TouchableOpacity style={styles.claimBtn} onPress={() => handleClaim(item)}>
                                            <Text style={styles.claimBtnText}>جمع</Text>
                                        </TouchableOpacity>
                                    )
                                )}
                                {item.claimed && (
                                    <View style={styles.claimedBadge}>
                                        <Text style={styles.claimedText}>تم الجمع</Text>
                                    </View>
                                )}
                            </View>
                        )}
                    />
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
        height: '60%',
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
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#0ea5e9',
        marginTop: 15,
        marginBottom: 10,
        marginLeft: 5,
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#0f172a',
    },
    coinBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fffbeb',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#fcd34d',
        gap: 5,
    },
    coinText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#d97706',
    },
    coinIcon: {
        fontSize: 16,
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
        padding: 15,
        borderRadius: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    completedRow: {
        borderColor: '#22c55e',
        backgroundColor: '#f0fdf4',
    },
    claimedRow: {
        borderColor: '#e2e8f0',
        backgroundColor: '#f8fafc',
        opacity: 0.7,
    },
    iconBox: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#e0f2fe',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    completedIconBox: {
        backgroundColor: '#22c55e',
    },
    info: {
        flex: 1,
        marginRight: 10,
    },
    missionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#334155',
        marginBottom: 8,
        textAlign: 'left',
    },
    progressBar: {
        height: 8,
        backgroundColor: '#e2e8f0',
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: 4,
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#0ea5e9',
        borderRadius: 4,
    },
    metaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    progressText: {
        fontSize: 12,
        color: '#64748b',
    },
    rewardText: {
        fontSize: 12,
        color: '#eab308',
        fontWeight: 'bold',
    },
    claimBtn: {
        backgroundColor: '#eab308',
        paddingHorizontal: 15,
        paddingVertical: 8,
        borderRadius: 20,
        elevation: 2,
    },
    claimBtnText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 12,
    },
    claimedBadge: {
        backgroundColor: '#cbd5e1',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 15,
    },
    claimedText: {
        color: '#64748b',
        fontSize: 10,
        fontWeight: 'bold',
    },
});
