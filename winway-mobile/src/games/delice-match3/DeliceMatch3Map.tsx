import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Image, Dimensions, Animated, Easing, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Text } from '@components/Text';
import { LEVELS, LevelCategory } from './data/levels';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeliceMapBackground } from './components/DeliceMapBackground';
import { LinearGradient } from 'expo-linear-gradient';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MissionsModal } from './components/MissionsModal';
import { SERVER_URL } from '../../config';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const CATEGORIES: { id: LevelCategory; name: string; image: any }[] = [
    { id: 'juice', name: 'تحدي العصائر', image: require('@assets/images/14.png') },
    { id: 'dairy', name: 'تحدي الحليب', image: require('@assets/images/15.png') },
    { id: 'cheese', name: 'تحدي الجبن', image: require('@assets/images/16.png') },
    { id: 'water', name: 'تحدي المياه', image: require('@assets/images/17.png') },
    { id: 'dessert', name: 'تحدي الديسير', image: require('@assets/images/18.png') },
    { id: 'yogurt', name: 'تحدي الياغورت', image: require('@assets/images/19.png') }
];

const CategoryCard = ({ category, name, image, progress, totalLevels, onPress }: { category: string, name: string, image: any, progress: number, totalLevels: number, onPress: () => void }) => {
    return (
        <TouchableOpacity 
            style={styles.cardContainer} 
            onPress={onPress}
            activeOpacity={0.9}
        >
            <LinearGradient
                colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.8)']}
                style={styles.cardGradient}
            >
                {/* Product Image (Left) */}
                <View style={styles.cardImageContainer}>
                    <Image source={image} style={styles.cardImage} resizeMode="contain" />
                </View>

                {/* Content (Right) */}
                <View style={styles.cardContent}>
                    <View style={styles.cardHeader}>
                        <Text style={styles.cardTitle}>{name}</Text>
                        <Text style={styles.cardSubtitle}>{progress}/{totalLevels} عدد المراحل</Text>
                    </View>

                    {/* Progress Bar */}
                    <View style={styles.progressBarContainer}>
                        <View style={[styles.progressBarFill, { width: `${(progress / Math.max(totalLevels, 1)) * 100}%` }]} />
                    </View>

                    {/* Play Button */}
                    <TouchableOpacity style={styles.playButtonSmall} onPress={onPress}>
                        <LinearGradient
                            colors={['#3b82f6', '#1d4ed8']}
                            style={styles.playButtonGradient}
                            start={{x: 0, y: 0}} end={{x: 0, y: 1}}
                        >
                            {/* Gloss */}
                            <LinearGradient
                                colors={['rgba(255,255,255,0.4)', 'transparent']}
                                style={styles.buttonGloss}
                            />
                            <Text style={styles.playButtonText}>إلعب</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </LinearGradient>
        </TouchableOpacity>
    );
};

export function DeliceMatch3Map() {
    const nav = useNavigation<any>();
    
    const [showLeaderboard, setShowLeaderboard] = useState(false);
    const [showMissions, setShowMissions] = useState(false);
    
    const [categoryProgress, setCategoryProgress] = useState<Record<string, {completed: number, total: number}>>({});

    // Animation Values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(50)).current;

    const loadProgress = async () => {
        const progress: Record<string, {completed: number, total: number}> = {};
        for (const cat of CATEGORIES) {
            // Count stars or completed levels. 
            const catLevels = LEVELS.filter(l => l.category === cat.id);
            const total = catLevels.length;
            let completedCount = 0;
            for (const l of catLevels) {
                const s = await AsyncStorage.getItem(`delice_stars_${l.id}`);
                if (s && parseInt(s) > 0) completedCount++;
            }
            progress[cat.id] = { completed: completedCount, total: total };
        }
        setCategoryProgress(progress);
    };

    useEffect(() => {
        loadProgress();
        // Entrance Animation
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.timing(translateY, {
                toValue: 0,
                duration: 800,
                easing: Easing.out(Easing.back(1.5)),
                useNativeDriver: true,
            })
        ]).start();
    }, []);

    const handleCategoryPress = (category: LevelCategory) => {
        AsyncStorage.setItem('delice_last_category', category);
        nav.navigate('DeliceMatch3LevelSelect', { category });
    };

    return (
        <DeliceMapBackground>
            <LeaderboardModal visible={showLeaderboard} onClose={() => setShowLeaderboard(false)} />
            <MissionsModal visible={showMissions} onClose={() => setShowMissions(false)} />
            
            <TouchableOpacity 
                style={{ position: 'absolute', top: 50, left: 20, zIndex: 10 }}
                onPress={() => nav.goBack()}
            >
                <Ionicons name="arrow-back" size={24} color="#FFF" />
            </TouchableOpacity>

            <ScrollView 
                style={styles.container}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                bounces={true}
            >
                {/* Top Logo */}
                <Animated.View style={[styles.logoContainer, { opacity: fadeAnim, transform: [{ translateY }] }]}>
                    <Image 
                        source={require('@assets/images/logodelicematch.png')}
                        style={styles.logo}
                        resizeMode="contain"
                    />
                </Animated.View>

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

                {/* Categories List (Vertical Cards) */}
                <Animated.View style={[styles.listContainer, { opacity: fadeAnim, transform: [{ translateY }] }]}>
                    {CATEGORIES.map((cat, index) => {
                        const prog = categoryProgress[cat.id] || { completed: 0, total: 15 };
                        return (
                            <CategoryCard
                                key={cat.id}
                                category={cat.id}
                                name={cat.name}
                                image={cat.image}
                                progress={prog.completed}
                                totalLevels={prog.total}
                                onPress={() => handleCategoryPress(cat.id)}
                            />
                        );
                    })}
                </Animated.View>

                {/* Bottom Space */}
                <View style={{height: 100}} />
            </ScrollView>
        </DeliceMapBackground>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        alignItems: 'center',
        paddingTop: 60,
        paddingBottom: 40,
    },
    logoContainer: {
        marginBottom: -30, // Pushed further down/negative to pull buttons
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2, 
    },
    // glowContainer and logoGlow removed
    logo: {
        width: width * 0.8, 
        height: width * 0.4,
        zIndex: 2,
    },
    menuButtonsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 15, 
        marginBottom: 20,
        zIndex: 1, 
        marginTop: 30, // Increased from 10 to 30 to lower buttons more
    },
    menuBtn: {
        width: 120, 
        height: 60, 
        justifyContent: 'center',
        alignItems: 'center',
    },
    menuBtnImage: {
        width: '100%',
        height: '100%',
    },
    listContainer: {
        width: '100%',
        paddingHorizontal: 20,
        marginTop: 10,
        gap: 15,
    },
    // Card Styles
    cardContainer: {
        width: '100%',
        height: 130,
        borderRadius: 24,
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        marginBottom: 10,
    },
    cardGradient: {
        flex: 1,
        borderRadius: 24,
        flexDirection: 'row', // Left to Right default
        padding: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.6)',
    },
    cardImageContainer: {
        width: '30%',
        height: '110%', // Slightly larger to pop out?
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: -10, // Pop up effect
    },
    cardImage: {
        width: '100%',
        height: '100%',
    },
    cardContent: {
        flex: 1,
        paddingLeft: 10,
        justifyContent: 'space-between',
        height: '100%',
        paddingVertical: 5,
    },
    cardHeader: {
        alignItems: 'flex-end', // RTL alignment visual
    },
    cardTitle: {
        fontSize: 20,
        fontWeight: '900',
        color: '#1e3a8a', // Deep Blue
        marginBottom: 4,
    },
    cardSubtitle: {
        fontSize: 12,
        color: '#64748b',
        fontWeight: '600',
    },
    progressBarContainer: {
        height: 8,
        backgroundColor: '#e2e8f0',
        borderRadius: 4,
        width: '100%',
        marginVertical: 8,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: '#3b82f6', // Blue progress
        borderRadius: 4,
    },
    playButtonSmall: {
        alignSelf: 'flex-end', // Right align
        width: 100,
        height: 36,
        borderRadius: 18,
        elevation: 4,
        shadowColor: '#3b82f6',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
    },
    playButtonGradient: {
        flex: 1,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    buttonGloss: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '50%',
        borderTopLeftRadius: 18,
        borderTopRightRadius: 18,
    },
    playButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    }
});
