import React, { useCallback, useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions, Animated, ImageBackground, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { RootState } from '@app/store';
import { Screen } from '@components/Screen';
import { Text } from '@components/Text';
import { LEVELS, LevelCategory, LevelConfig } from './data/levels';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MissionsModal } from './components/MissionsModal';

const { width } = Dimensions.get('window');

// Category Configuration
const CATEGORY_CONFIG: Record<LevelCategory, { name: string; colors: string[]; icon: keyof typeof Ionicons.glyphMap }> = {
    juice: { 
        name: 'Jus et Boissons', 
        colors: ['#FF9966', '#FF5E62'], // Orange/Red gradient
        icon: 'nutrition' 
    },
    dairy: { 
        name: 'Produits Laitiers', 
        colors: ['#4FACFE', '#00F2FE'], // Blue/Cyan gradient
        icon: 'water' 
    },
    cheese: { 
        name: 'Fromage', 
        colors: ['#F6D365', '#FDA085'], // Yellow/Orange gradient
        icon: 'pizza' 
    },
    water: { 
        name: 'Eau Délice', 
        colors: ['#89F7FE', '#66A6FF'], // Light Blue gradient
        icon: 'water-outline' 
    },
    dessert: { 
        name: 'Desserts', 
        colors: ['#ff9a9e', '#fecfef'], // Pink/Pastel gradient
        icon: 'ice-cream' 
    },
    yogurt: { 
        name: 'Yaourt', 
        colors: ['#a18cd1', '#fbc2eb'], // Purple/Pink gradient
        icon: 'nutrition-outline' 
    }
};

// Helper to generate a consistent random-looking offset based on index
const getXOffset = (index: number) => {
    return Math.sin(index * 0.8) * (width * 0.25);
};

import { DeliceMapBackground } from './components/DeliceMapBackground';

import { QRScannerModal } from './components/QRScannerModal';
import { LevelResultModal } from './components/LevelResultModal';
import { SERVER_URL } from '../../config';

export function DeliceMatch3LevelSelect() {
    const nav = useNavigation<any>();
    const route = useRoute<any>();
    const { category } = route.params || { category: 'juice' }; // Default to juice if missing
    
    // Use Redux for reliable UID access
    const userUid = useSelector((state: RootState) => state.auth.uid);

    const [maxLevel, setMaxLevel] = useState(1);
    const [unlockedLevels, setUnlockedLevels] = useState<{id: number, expiresAt: number}[]>([]);
    const [starsData, setStarsData] = useState<{[key: number]: number}>({});
    const scrollViewRef = useRef<ScrollView>(null);
    
    const [showLeaderboard, setShowLeaderboard] = useState(false);
    const [showMissions, setShowMissions] = useState(false);
    const [showScanner, setShowScanner] = useState(false);
    const [showResult, setShowResult] = useState(false);
    const [scannerLoading, setScannerLoading] = useState(false);
    const [pendingLevelId, setPendingLevelId] = useState<number | null>(null);

    // Animation for current level
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.1,
                    duration: 1000,
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 1000,
                    useNativeDriver: true,
                }),
            ])
        ).start();
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadProgress();
            // Save as last played category
            AsyncStorage.setItem('delice_last_category', category).catch(console.error);
        }, [category])
    );

    const loadProgress = async () => {
        try {
            console.log('[DeliceLevelSelect] Loading progress for category:', category);
            // Determine start ID for this category
            const categoryLevels = LEVELS.filter(l => l.category === category);
            const startId = categoryLevels.length > 0 ? categoryLevels[0].id : 1;

            // Load category specific max level
            const saved = await AsyncStorage.getItem(`delice_max_level_${category}`);
            if (saved) {
                setMaxLevel(parseInt(saved, 10));
            } else {
                // Default to the first level of this category
                setMaxLevel(startId);
            }

            // Load stars
            const starsMap: {[key: number]: number} = {};
            await Promise.all(LEVELS.map(async (l) => {
                const s = await AsyncStorage.getItem(`delice_stars_${l.id}`);
                if (s) starsMap[l.id] = parseInt(s, 10);
            }));
            setStarsData(starsMap);

            // Load QR Unlocks
            const uid = userUid || await AsyncStorage.getItem('user_uid');
            if (uid) {
                console.log('[DeliceLevelSelect] Fetching unlocks for user:', uid);
                const res = await fetch(`${SERVER_URL}/delice-qr/unlocks/${uid}`);
                const data = await res.json();
                console.log('[DeliceLevelSelect] All unlocks:', data);
                if (res.ok && Array.isArray(data)) {
                    // Filter unlocks for this category and map to level IDs
                    const myUnlocks = data
                        .filter((u: any) => u.category === category && u.level_id)
                        .map((u: any) => ({
                            id: parseInt(u.level_id, 10),
                            expiresAt: parseInt(u.unlocked_until, 10)
                        }));
                    console.log('[DeliceLevelSelect] Filtered unlocks for', category, ':', myUnlocks);
                    setUnlockedLevels(myUnlocks);
                }
            }
        } catch (e) {
            console.error('[DeliceLevelSelect] Error loading progress:', e);
        }
    };

    const handleScan = async (data: string) => {
        if (!pendingLevelId) return;
        setScannerLoading(true);
        try {
            const uid = userUid || await AsyncStorage.getItem('user_uid');
            if (!uid) {
                Alert.alert(
                    "Login Required",
                    "يرجى تسجيل الدخول أولاً لتتمكن من مسح الرمز وفتح المستويات.",
                    [
                        { text: "Cancel", style: "cancel" },
                        { text: "Login", onPress: () => {
                            setScannerLoading(false);
                            // We need to navigate to Auth, but Auth is in the root navigator.
                            // If we are here, we might be in MainTabNavigator.
                            // Usually navigating to 'Auth' works if it's in the hierarchy or we can reset.
                            // However, AppNavigator switches between Auth and Main based on uid in Redux.
                            // If uid is missing in AsyncStorage but we are here, it implies inconsistent state 
                            // or we are in a mode where we can access this screen without login (unlikely if guarded by AppNavigator).
                            
                            // BUT, wait. If uid is null, AppNavigator shows Auth screen ONLY. 
                            // How did the user get here if !uid?
                            // Maybe they are logged in via Redux but AsyncStorage is empty? Or vice versa?
                            // Or maybe we are in development mode bypassing auth?
                            
                            // Let's assume we can navigate to 'Auth' if it exists in the stack, 
                            // or we might need to dispatch a logout action to reset the state.
                            
                            // For now, let's try to navigate to 'Auth' if possible, or tell them to restart.
                            // Actually, if they are here, they MUST be logged in according to AppNavigator logic (uid ? Main : Auth).
                            // So if AsyncStorage.getItem('user_uid') is null, it means Redux has uid but AsyncStorage doesn't?
                            // Or maybe they are testing in a way that bypasses the root navigator?
                            
                            // Let's try to just alert them for now, or maybe navigate to "Auth" if it's registered.
                            // But wait, if !uid in AppNavigator, 'Main' is not rendered.
                            
                            // Re-reading AppNavigator:
                            // !uid ? Auth : Main
                            
                            // So if the user is seeing DeliceMatch3LevelSelect (which is inside Main -> HomeStack),
                            // then `uid` in Redux MUST be present.
                            
                            // If `AsyncStorage.getItem('user_uid')` is null, that's the discrepancy.
                            // We should probably rely on the Redux state or ensure AsyncStorage is synced.
                            // But here we are using AsyncStorage directly.
                            
                            // Let's just guide them to re-login.
                             nav.reset({
                                index: 0,
                                routes: [{ name: 'Auth' }],
                            });
                        }}
                    ]
                );
                setScannerLoading(false);
                return;
            }

            const res = await fetch(`${SERVER_URL}/delice-qr/scan`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    token: data, 
                    user_id: uid,
                    level_id: pendingLevelId,
                    category: category // Send current category to ensure match
                })
            });
            
            const result = await res.json();
            
            if (res.ok) {
                // Optimistic Update
                if (pendingLevelId) {
                    const newUnlock = {
                        id: pendingLevelId,
                        expiresAt: Date.now() + 24 * 60 * 60 * 1000 // 24h from now
                    };
                    setUnlockedLevels(prev => {
                        // Avoid duplicates
                        const filtered = prev.filter(u => u.id !== pendingLevelId);
                        return [...filtered, newUnlock];
                    });
                }

                // Success - Friendly Message
                const levelToPlay = pendingLevelId;
                Alert.alert(
                    "مبروك! 🎉",
                    "تم فتح المرحلة بنجاح! استمتع باللعب 🎮",
                    [{ 
                        text: "لعب الآن", 
                        onPress: () => {
                            if (levelToPlay) nav.navigate('DeliceMatch3Game', { levelId: levelToPlay });
                        } 
                    }, {
                        text: "شكراً",
                        style: 'cancel'
                    }]
                );
                setShowScanner(false);
                setPendingLevelId(null);
                loadProgress(); // Refresh from server to be sure
            } else {
                // Error Handling
                if (result.error && result.error.includes('already used')) {
                    Alert.alert(
                        "عذراً ⚠️",
                        "لقد استخدمت هذا الرمز من قبل! جرب رمزاً آخر 😉",
                        [{ text: "حسناً" }]
                    );
                } else if (result.error && (result.error.includes('Invalid') || result.error.includes('expired'))) {
                     Alert.alert(
                        "خطأ ❌",
                        "الرمز غير صالح أو منتهي الصلاحية. تأكد من الرمز وحاول مجدداً.",
                        [{ text: "حسناً" }]
                    );
                } else {
                     Alert.alert(
                        "خطأ",
                        `حدث خطأ ما: ${result.error || 'غير معروف'}`,
                        [{ text: "حسناً" }]
                    );
                }
            }
        } catch (e) {
            Alert.alert('خطأ', 'حدث خطأ في الاتصال بالسيرفر');
        } finally {
            setScannerLoading(false);
        }
    };

    const handleLevelPress = (levelId: number) => {
        // Strict QR Lock Logic with Expiry
        const unlockInfo = unlockedLevels.find(u => u.id === levelId);
        // Determine start ID again (or move startId to component scope if needed, but it's derived from levels which is derived from category)
        const categoryLevels = LEVELS.filter(l => l.category === category);
        const startId = categoryLevels.length > 0 ? categoryLevels[0].id : 1;
        const isFirstLevel = levelId === startId;
        
        const isQrUnlocked = (unlockInfo && Date.now() < unlockInfo.expiresAt) || isFirstLevel;
        const isPlayed = (starsData[levelId] || 0) > 0;

        if (isPlayed) {
            setPendingLevelId(levelId);
            setShowResult(true);
        } else if (isQrUnlocked) {
            nav.navigate('DeliceMatch3Game', { levelId });
        } else {
             Alert.alert(
                "Locked Level",
                "Scan a QR code to unlock this level for 24 hours!",
                [
                    { text: "Cancel", style: "cancel" },
                    { text: "Scan QR", onPress: () => {
                        setPendingLevelId(levelId);
                        setShowScanner(true);
                    }}
                ]
            );
        }
    };

    // Filter levels for this category
    const categoryLevels = LEVELS.filter(l => l.category === category);
    
    // Reverse levels to sort descending if needed, or keep ascending
    // User asked for a "Tableau" (Grid)
    // We will render them in a grid, e.g. 4 columns
    const levels = [...categoryLevels]; 

    // Find start ID for this category to calculate relative display number
    const startId = levels.length > 0 ? levels[0].id : 1;

    const config = CATEGORY_CONFIG[category as LevelCategory];

    const renderLevelItem = (level: LevelConfig) => {
        const unlockInfo = unlockedLevels.find(u => u.id === level.id);
        const isFirstLevel = level.id === startId;
        const isQrUnlocked = (unlockInfo && Date.now() < unlockInfo.expiresAt) || isFirstLevel;
        const isPlayed = (starsData[level.id] || 0) > 0;
        
        const displayNumber = level.id - startId + 1; // 1-50

        // Button Base Colors & Styles
        let gradientColors = ['#e2e8f0', '#94a3b8']; // Default Locked (Grey/Silver)
        let borderColor = '#64748b';
        let shadowColor = '#475569';
        let textColor = 'rgba(255,255,255,0.5)';
        let buttonStyle = styles.gridItemLocked;

        if (isPlayed) {
            gradientColors = ['#29ABE2', '#0071BC']; // Delice Blue
            borderColor = '#005a9e';
            shadowColor = '#004080';
            textColor = '#ffffff';
            buttonStyle = styles.gridItemPlayed;
        } else if (isQrUnlocked) {
            gradientColors = ['#facc15', '#ea580c']; // Gold/Orange (Amber)
            borderColor = '#c2410c';
            shadowColor = '#7c2d12';
            textColor = '#ffffff';
            buttonStyle = styles.gridItemUnlocked;
        }

        return (
            <TouchableOpacity
                key={level.id}
                activeOpacity={0.7}
                onPress={() => handleLevelPress(level.id)}
                style={[
                    styles.gridItemContainer,
                    isQrUnlocked && !isPlayed && { transform: [{ scale: 1.05 }] }
                ]}
            >
                {/* 3D Button Structure */}
                <View style={[
                    styles.gridItem3D,
                    { 
                        backgroundColor: borderColor, // The "side" of the 3D button
                        shadowColor: shadowColor,
                    }
                ]}>
                    <LinearGradient
                        colors={gradientColors}
                        style={styles.gridItemSurface}
                        start={{x: 0, y: 0}} end={{x: 0, y: 1}}
                    >
                        {/* Inner Highlight/Gloss */}
                        <LinearGradient
                            colors={['rgba(255,255,255,0.7)', 'rgba(255,255,255,0)']}
                            style={styles.gridItemGloss}
                            start={{x: 0.5, y: 0}} end={{x: 0.5, y: 1}}
                        />

                        {/* Content */}
                        <View style={styles.gridItemContent}>
                            {(!isPlayed && !isQrUnlocked) ? (
                                <Ionicons name="qr-code" size={28} color="rgba(255,255,255,0.4)" />
                            ) : (
                                <Text style={[
                                    styles.gridItemText, 
                                    { color: textColor, textShadowColor: shadowColor }
                                ]}>
                                    {displayNumber}
                                </Text>
                            )}
                            
                            {/* Stars for Played Levels */}
                            {isPlayed && (
                                <View style={styles.gridStars}>
                                    {[1, 2, 3].map(star => (
                                        <Ionicons 
                                            key={star}
                                            name={(starsData[level.id] || 0) >= star ? "star" : "star"} 
                                            size={12} 
                                            color={(starsData[level.id] || 0) >= star ? "#fbbf24" : "rgba(0,0,0,0.2)"} 
                                            style={{ marginHorizontal: -1, textShadowColor: 'rgba(0,0,0,0.3)', textShadowRadius: 2 }}
                                        />
                                    ))}
                                </View>
                            )}
                            
                             {/* Lock Icon Overlay for Locked */}
                             {(!isPlayed && !isQrUnlocked) && (
                                <View style={styles.lockIconBadge}>
                                    <Ionicons name="lock-closed" size={12} color="#fff" />
                                </View>
                            )}
                        </View>
                    </LinearGradient>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <DeliceMapBackground>
            <LeaderboardModal visible={showLeaderboard} onClose={() => setShowLeaderboard(false)} />
            <MissionsModal visible={showMissions} onClose={() => setShowMissions(false)} />
            <QRScannerModal 
                visible={showScanner} 
                onClose={() => setShowScanner(false)} 
                onScan={handleScan} 
                loading={scannerLoading}
            />
            <LevelResultModal
                visible={showResult}
                levelId={pendingLevelId}
                stars={pendingLevelId ? (starsData[pendingLevelId] || 0) : 0}
                onClose={() => setShowResult(false)}
                onReplay={() => {
                    setShowResult(false);
                    if (pendingLevelId) nav.navigate('DeliceMatch3Game', { levelId: pendingLevelId });
                }}
            />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#0f172a" />
                </TouchableOpacity>
            </View>

            <ScrollView 
                ref={scrollViewRef}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                bounces={true}
            >
                {/* Category-specific Tint Overlay */}
                 <LinearGradient
                    colors={config.colors}
                    style={styles.sectionBackground}
                    start={{x: 0, y: 0}} end={{x: 1, y: 1}}
                />

                {/* Top Logo */}
                <View style={styles.topLogoContainer}>
                    <View style={styles.glowContainer}>
                        <LinearGradient
                            colors={['rgba(255,255,255,0.6)', 'transparent']}
                            style={styles.logoGlow}
                        />
                    </View>
                    <Image 
                        source={require('@assets/images/logodelicematch.png')}
                        style={styles.logo}
                        resizeMode="contain"
                    />
                </View>

                {/* Missions and Leaderboard Buttons */}
                <View style={styles.menuButtonsRow}>
                    <TouchableOpacity 
                        style={styles.menuBtn}
                        onPress={() => setShowMissions(true)}
                    >
                        <Image source={require('@assets/images/maham.png')} style={styles.menuBtnImage} resizeMode="contain" />
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={styles.menuBtn}
                        onPress={() => setShowLeaderboard(true)}
                    >
                        <Image source={require('@assets/images/tartib.png')} style={styles.menuBtnImage} resizeMode="contain" />
                    </TouchableOpacity>
                </View>
                
                {/* Category Header */}
                <View style={styles.categoryHeader}>
                    <LinearGradient
                        colors={['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.1)']}
                        style={styles.categoryBadge}
                    >
                        <Ionicons name={config.icon} size={24} color="#fff" />
                        <Text style={styles.categoryTitle}>{config.name}</Text>
                    </LinearGradient>
                </View>

                {/* Grid Container */}
                <View style={styles.gridContainer}>
                    {levels.map(renderLevelItem)}
                </View>
                
            </ScrollView>
        </DeliceMapBackground>
    );
}

const styles = StyleSheet.create({
    header: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 100,
        paddingTop: 40,
        paddingHorizontal: 20,
        zIndex: 100,
        alignItems: 'flex-start',
    },
    backBtn: {
        width: 40,
        height: 40,
        backgroundColor: '#fff',
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 5,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 5,
    },
    scrollContent: {
        minHeight: '100%',
        paddingBottom: 120,
    },
    topLogoContainer: {
        width: '100%',
        alignItems: 'center',
        marginTop: 60,
        marginBottom: 10, // Fixed negative margin
        zIndex: 10,
    },
    glowContainer: {
        position: 'absolute',
        width: 300,
        height: 150,
        justifyContent: 'center',
        alignItems: 'center',
    },
    logoGlow: {
        width: 220,
        height: 110,
        borderRadius: 55,
        opacity: 0.3,
    },
    logo: {
        width: 200,
        height: 100,
        zIndex: 2,
    },
    menuButtonsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 20, // Consistent with Map
        marginBottom: 20,
        zIndex: 10,
    },
    menuBtn: {
        width: 140, // Consistent with Map
        height: 70,
        justifyContent: 'center',
        alignItems: 'center',
    },
    menuBtnImage: {
        width: '100%',
        height: '100%',
    },
    sectionBackground: {
        ...StyleSheet.absoluteFillObject,
        opacity: 0.3, // Increased opacity for richer color
    },
    categoryHeader: {
        alignItems: 'center',
        marginBottom: 30,
        zIndex: 10,
    },
    categoryBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 25,
        paddingVertical: 12,
        borderRadius: 30,
        gap: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.6)',
        backgroundColor: 'rgba(255,255,255,0.2)', // Glassy background
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
    },
    categoryTitle: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 22,
        textShadowColor: 'rgba(0,0,0,0.3)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
    },
    levelsContainer: {
        width: '100%',
        alignItems: 'center',
        zIndex: 10,
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 20, // Increased gap
        paddingHorizontal: 10,
        zIndex: 10,
        paddingBottom: 40,
    },
    gridItemContainer: {
        width: (width - 40 - 40) / 4, // 4 columns with gap
        aspectRatio: 1,
        marginBottom: 10,
    },
    gridItem3D: {
        flex: 1,
        borderRadius: 16,
        borderBottomWidth: 4, // The 3D depth
        elevation: 4,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 2,
    },
    gridItemSurface: {
        flex: 1,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden', // Clip the gloss
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    gridItemGloss: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '40%',
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
    },
    gridItemContent: {
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        width: '100%',
    },
    gridItemText: {
        fontSize: 22,
        fontWeight: '900',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 1,
        marginBottom: 2,
    },
    gridStars: {
        flexDirection: 'row',
        position: 'absolute',
        bottom: 6,
        gap: 0,
    },
    lockIconBadge: {
        position: 'absolute',
        bottom: 4,
        right: 4,
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderRadius: 8,
        padding: 2,
    },
    // Keep old styles for reference if needed, but they are mostly replaced
    gridItemLocked: {},
    gridItemUnlocked: {},
    gridItemPlayed: {
        elevation: 10,
        shadowColor: '#0071BC',
        shadowOpacity: 0.6,
        shadowRadius: 10,
        borderWidth: 2,
        borderColor: '#29ABE2',
    },
});