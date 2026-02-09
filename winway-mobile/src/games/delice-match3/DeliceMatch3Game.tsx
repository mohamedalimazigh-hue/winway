import React, { useEffect, useState, Component } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, Modal, Image, Text } from 'react-native'; // Added Text
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute } from '@react-navigation/native';
// import { Screen } from '@components/Screen';
// import { Text } from '@components/Text'; // Use RN Text for debug safety
import { Button } from '@components/Button';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getImageSource } from '@services/imageRegistry';
import { PRODUCTS } from './data/products';
import { useMatch3Logic } from './hooks/useMatch3Logic';
import { useGameSounds } from './hooks/useGameSounds';
import { Grid } from './components/Grid';
import { LEVELS } from './data/levels';
import { Jalal } from '@components/Jalal';
import { BoosterQuizModal } from './components/BoosterQuizModal';
import { MissionsModal } from './components/MissionsModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MemoryMiniGameModal } from './components/MemoryMiniGameModal';
import { PuzzleMiniGameModal } from './components/PuzzleMiniGameModal';
import { QRScannerModal } from './components/QRScannerModal';
import { upsertUserProfile } from '@services/local/users';
import { getCurrentUid } from '@services/local/functions';
import { useDispatch, useSelector } from 'react-redux';
import { loadProfile } from '@features/profile/profileSlice';

// Milk Wave Component
const MilkWave = () => (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {/* Deep Blue Background Gradient */}
        <LinearGradient
            colors={['#1e3a8a', '#2563eb', '#60a5fa', '#dbeafe', '#ffffff']}
            style={StyleSheet.absoluteFill}
            start={{x: 0.5, y: 0}} end={{x: 0.5, y: 1}}
            locations={[0, 0.3, 0.6, 0.85, 1]}
        />
        
        {/* Bubbles / Particles */}
        <View style={{position: 'absolute', top: '10%', left: '10%', width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.2)'}} />
        <View style={{position: 'absolute', top: '20%', right: '15%', width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.15)'}} />
        <View style={{position: 'absolute', top: '50%', left: '5%', width: 10, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.3)'}} />
        
        {/* Milk Splash at Bottom */}
        <View style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: '35%'}}>
            {/* Back Wave */}
            <View style={{
                position: 'absolute',
                bottom: -50,
                left: -100,
                right: -100,
                height: 300,
                backgroundColor: 'rgba(255,255,255,0.3)',
                borderTopLeftRadius: 1000,
                borderTopRightRadius: 1000,
                transform: [{scaleX: 1.5}]
            }} />
            
            {/* Front Wave (Milk) */}
            <View style={{
                position: 'absolute',
                bottom: -80,
                left: -50,
                right: -50,
                height: 280,
                backgroundColor: '#fff',
                borderTopLeftRadius: 800,
                borderTopRightRadius: 800,
                transform: [{scaleX: 1.2}],
                shadowColor: "#000",
                shadowOffset: { width: 0, height: -10 },
                shadowOpacity: 0.1,
                shadowRadius: 20,
                elevation: 10
            }} />
            
            {/* Splash Droplets */}
            <View style={{position: 'absolute', top: 20, left: '20%', width: 15, height: 15, borderRadius: 10, backgroundColor: '#fff'}} />
            <View style={{position: 'absolute', top: 40, right: '25%', width: 20, height: 20, borderRadius: 12, backgroundColor: '#fff'}} />
            <View style={{position: 'absolute', top: 10, right: '40%', width: 10, height: 10, borderRadius: 5, backgroundColor: '#fff'}} />
        </View>
    </View>
);

class ErrorBoundary extends Component<{children: React.ReactNode}, {hasError: boolean, error: string}> {
    constructor(props: any) {
        super(props);
        this.state = { hasError: false, error: '' };
    }

    static getDerivedStateFromError(error: any) {
        return { hasError: true, error: error.toString() };
    }

    componentDidCatch(error: any, errorInfo: any) {
        console.error("DeliceMatch3Game Error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff'}}>
                    <Text style={{color: 'red', fontSize: 20, fontWeight: 'bold'}}>Game Crashed!</Text>
                    <Text style={{color: '#333', padding: 20}}>{this.state.error}</Text>
                    <TouchableOpacity onPress={() => this.setState({hasError: false})} style={{padding: 10, backgroundColor: '#ddd'}}>
                        <Text>Try Again</Text>
                    </TouchableOpacity>
                </View>
            );
        }
        return this.props.children;
    }
}

function DeliceMatch3GameContent() {
    console.log("DeliceMatch3Game: Mounting Content..."); // Debug Log

    const nav = useNavigation<any>();
    const route = useRoute<any>();
    const { levelId } = route.params || {};
    
    console.log("DeliceMatch3Game: Received levelId", levelId);

    const level = LEVELS.find(l => l.id === levelId);
    
    if (!level) {
        console.error("DeliceMatch3Game: Level not found!", levelId);
        return <View style={{flex: 1, backgroundColor: 'red', justifyContent: 'center', alignItems: 'center'}}><Text style={{color: 'white', fontSize: 24}}>Level Not Found: {levelId}</Text></View>;
    }
    
    console.log("DeliceMatch3Game: Level loaded", level.id); // Debug Log

    // Identify if this is one of the 5 levels with +10 reward (Score levels)
    const isRewardLevel = level.targetType === 'score';

    const [gameState, setGameState] = useState<'playing' | 'won' | 'lost'>('playing');
    const [showQuizModal, setShowQuizModal] = useState(false);
    const [showMissions, setShowMissions] = useState(false);
    const [showLeaderboard, setShowLeaderboard] = useState(false);
    const [showMemoryModal, setShowMemoryModal] = useState(false);
    const [showPuzzleModal, setShowPuzzleModal] = useState(false);
    const [showQRScanner, setShowQRScanner] = useState(false);
    const [isScanning, setIsScanning] = useState(false);

    const [rank, setRank] = useState(0);
    const [earnedCoins, setEarnedCoins] = useState(0);
    const [combo, setCombo] = useState(0);

    const dispatch = useDispatch<any>();
    const { profile } = useSelector((state: any) => state.profile);
    const { playSound, isMuted, toggleMute } = useGameSounds();

    const { grid, score, movesLeft, isProcessing, collectedCount, earnedStars, swap, shuffleGrid, addMoves, destroyTile, activateScoreBooster, scoreBoosterTurns, isBoosterUsed } = useMatch3Logic(
        level,
        () => { setGameState('won'); playSound('win'); },
        () => { setGameState('lost'); playSound('lose'); },
        (c) => setCombo(c),
        (name) => playSound(name as any)
    );

    useEffect(() => {
        if (combo > 0) {
            // Track Max Combo
            AsyncStorage.getItem('delice_max_combo').then(saved => {
                const max = saved ? parseInt(saved, 10) : 0;
                if (combo > max) {
                    AsyncStorage.setItem('delice_max_combo', combo.toString());
                }
            });

            const t = setTimeout(() => setCombo(0), 1500);
            return () => clearTimeout(t);
        }
    }, [combo]);

    useEffect(() => {
        // Track Daily Plays
        trackDailyStats();
    }, []);

    const trackDailyStats = async () => {
        try {
            const today = new Date().toISOString().split('T')[0];
            const lastDate = await AsyncStorage.getItem('delice_last_play_date');
            
            let dailyPlays = 0;
            let dailyWins = 0;

            if (lastDate !== today) {
                // Reset counters if new day
                await AsyncStorage.setItem('delice_last_play_date', today);
                await AsyncStorage.setItem('delice_daily_plays', '1');
                await AsyncStorage.setItem('delice_daily_wins', '0');
            } else {
                const playsStr = await AsyncStorage.getItem('delice_daily_plays');
                dailyPlays = playsStr ? parseInt(playsStr, 10) : 0;
                await AsyncStorage.setItem('delice_daily_plays', (dailyPlays + 1).toString());
            }
        } catch (e) {
            console.error('Failed to track daily stats', e);
        }
    };

    useEffect(() => {
        if (gameState === 'won') {
            // Track Total Collected
            AsyncStorage.getItem('delice_total_collected').then(saved => {
                const total = saved ? parseInt(saved, 10) : 0;
                AsyncStorage.setItem('delice_total_collected', (total + collectedCount).toString());
            });

            // Track Daily Wins
            const trackWin = async () => {
                try {
                    const winsStr = await AsyncStorage.getItem('delice_daily_wins');
                    const dailyWins = winsStr ? parseInt(winsStr, 10) : 0;
                    await AsyncStorage.setItem('delice_daily_wins', (dailyWins + 1).toString());
                } catch (e) { console.error(e); }
            };
            trackWin();

            // Calculate rank based on score
            // Example: Rank improves with higher score. 
            // Formula: A base rank minus score contribution, clamped to 1.
            // Assuming a good score is around 3000-5000.
            const calculatedRank = Math.max(1, 100 - Math.floor(score / 50));
            setRank(calculatedRank);
            saveProgress();
        }
    }, [gameState]);

    const saveProgress = async () => {
        try {
            const nextLevelId = level.id + 1;
            const nextLevel = LEVELS.find(l => l.id === nextLevelId);
            const category = level.category;
            
            // Get current max for this category
            const saved = await AsyncStorage.getItem(`delice_max_level_${category}`);
            // Find start ID for defaults
            const categoryStartId = LEVELS.find(l => l.category === category)?.id || 1;
            const currentMax = saved ? parseInt(saved, 10) : categoryStartId;
            
            let newMax = currentMax;
            
            // Only update if next level is in the same category
            if (nextLevel && nextLevel.category === category) {
                if (nextLevelId > currentMax) {
                    await AsyncStorage.setItem(`delice_max_level_${category}`, nextLevelId.toString());
                    newMax = nextLevelId;
                }
            }

            // Save Stars
            const starsKey = `delice_stars_${level.id}`;
            const savedStars = await AsyncStorage.getItem(starsKey);
            const currentStars = savedStars ? parseInt(savedStars, 10) : 0;
            
            if (earnedStars > currentStars) {
                await AsyncStorage.setItem(starsKey, earnedStars.toString());
            }

            // Calculate Coins Reward
            let coinsReward = 0;
            // Base reward for completing level
            coinsReward += 50;
            // Star bonus (10 per star)
            coinsReward += earnedStars * 10;
            // Reward Level Bonus
            if (isRewardLevel) {
                coinsReward += 100;
            }
            
            setEarnedCoins(coinsReward);

            // Sync to server/local profile
            const uid = await getCurrentUid();
            if (uid) {
                let totalStars = 0;
                for (const l of LEVELS) {
                    const s = await AsyncStorage.getItem(`delice_stars_${l.id}`);
                    totalStars += s ? parseInt(s, 10) : 0;
                }
                
                // Get current coins from profile or storage
                const currentCoins = profile?.coins || 0;
                const newTotalCoins = currentCoins + coinsReward;

                await upsertUserProfile({
                    uid,
                    // delice_max_level: newMax, // Disabled single max level sync to avoid category conflict
                    delice_stars: totalStars,
                    coins: newTotalCoins
                });

                // Update Redux
                dispatch(loadProfile(uid));
            }

        } catch (e) {
            console.error('Failed to save progress', e);
        }
    };

    function handleNextLevelPress() {
        // Open QR Scanner instead of direct navigation
        setShowQRScanner(true);
    }

    function handleQRScanned(data: string) {
        if (isScanning) return;
        setIsScanning(true);
        
        // Simulate verification delay
        setTimeout(() => {
            setIsScanning(false);
            setShowQRScanner(false);
            
            // Assuming any QR is valid for now, or check specific content
            // if (data.includes('delice')) ... 
            
            if (!level) return;
            const nextId = level.id + 1;
            const nextLevel = LEVELS.find(l => l.id === nextId);
            if (nextLevel) {
                Alert.alert('تم فتح المستوى! 🔓', 'استعد للتحدي القادم', [
                    { text: 'انطلاق 🚀', onPress: () => nav.replace('DeliceMatch3Game', { levelId: nextId }) }
                ]);
            } else {
                Alert.alert('Congratulations!', 'You completed all available levels!');
                nav.goBack();
            }
        }, 1500);
    }

    function handleQuizSuccess() {
        setShowQuizModal(false);
        activateScoreBooster();
    }

    function handleMemorySuccess() {
        setShowMemoryModal(false);
        addMoves(5);
    }

    function handlePuzzleSuccess() {
        setShowPuzzleModal(false);
        shuffleGrid();
    }

    return (
        <View style={{flex: 1, backgroundColor: '#0284c7'}}>
            <BoosterQuizModal 
                visible={showQuizModal} 
                onClose={() => setShowQuizModal(false)}
                onSuccess={handleQuizSuccess}
            />
            <MemoryMiniGameModal
                visible={showMemoryModal}
                onClose={() => setShowMemoryModal(false)}
                onSuccess={handleMemorySuccess}
            />
            <PuzzleMiniGameModal
                visible={showPuzzleModal}
                onClose={() => setShowPuzzleModal(false)}
                onSuccess={handlePuzzleSuccess}
            />
            <MissionsModal 
                visible={showMissions} 
                onClose={() => setShowMissions(false)}
            />
            <LeaderboardModal 
                visible={showLeaderboard} 
                onClose={() => setShowLeaderboard(false)}
            />

            {/* Background Theme */}
            <MilkWave />
            
            {/* Header */}
            <View style={styles.header}>
                {/* Left Column: Buttons + Score */}
                <View style={styles.headerLeftColumn}>
                    {/* Top Row: Buttons */}
                    <View style={styles.headerButtonsRow}>
                        <TouchableOpacity onPress={() => nav.goBack()} style={[styles.headerBtn, { backgroundColor: '#ef4444' }]}>
                            <Ionicons name="close" size={24} color="#fff" />
                        </TouchableOpacity>
                        
                        <TouchableOpacity onPress={() => setShowMissions(true)} style={[styles.headerBtn, { backgroundColor: '#0ea5e9' }]}>
                            <Ionicons name="list" size={24} color="#fff" />
                        </TouchableOpacity>
                        
                        <TouchableOpacity onPress={() => setShowLeaderboard(true)} style={[styles.headerBtn, { backgroundColor: '#f59e0b' }]}>
                            <Ionicons name="trophy" size={24} color="#fff" />
                        </TouchableOpacity>

                        <TouchableOpacity onPress={toggleMute} style={[styles.headerBtn, { backgroundColor: isMuted ? '#94a3b8' : '#6366f1' }]}>
                            <Ionicons name={isMuted ? "volume-mute" : "volume-high"} size={24} color="#fff" />
                        </TouchableOpacity>
                    </View>

                    {/* Bottom Row: Target Bar */}
                    <View style={styles.targetBarContainer}>
                        <LinearGradient
                            colors={['#0054A6', '#2563eb']}
                            style={styles.targetBarFill}
                            start={{x: 0, y: 0}} end={{x: 1, y: 0}}
                        >
                            {/* Gloss Overlay */}
                            <LinearGradient
                                colors={['rgba(255,255,255,0.4)', 'rgba(255,255,255,0)']}
                                style={styles.glossOverlay}
                            />
                            <View style={styles.targetContent}>
                                <Text style={styles.targetLabel}>SCORE</Text>
                                <Text style={styles.targetValue}>{score}</Text>
                                <Ionicons name="star" size={16} color="#FFD700" style={{marginLeft: 5}} />
                            </View>
                        </LinearGradient>
                    </View>
                </View>

                {/* Right Column: Moves Badge */}
                <View style={[
                    styles.movesContainer, 
                    scoreBoosterTurns > 0 ? { shadowColor: '#8b5cf6', borderColor: '#8b5cf6' } : (movesLeft <= 5 && { shadowColor: '#ef4444', borderColor: '#ef4444' })
                ]}>
                     <LinearGradient
                        colors={
                            scoreBoosterTurns > 0 ? ['#8b5cf6', '#6d28d9'] : 
                            (movesLeft <= 5 ? ['#ef4444', '#b91c1c'] : ['#0054A6', '#2563eb'])
                        }
                        style={styles.movesBadge}
                     >
                        {/* Gloss Overlay */}
                         <LinearGradient
                            colors={['rgba(255,255,255,0.4)', 'rgba(255,255,255,0)']}
                            style={styles.glossOverlay}
                        />
                        <Text style={styles.movesLabel}>MOVES</Text>
                        <Text style={styles.movesValue}>{movesLeft}</Text>
                    </LinearGradient>
                </View>
            </View>

            {/* Game Area */}
            <View style={styles.gameArea}>
                <View style={styles.gridBackground}>
                    <Grid 
                        grid={grid} 
                        onSwap={swap} 
                        disabled={isProcessing || gameState !== 'playing'} 
                    />
                    {combo > 1 && (
                        <View style={styles.comboOverlay} pointerEvents="none">
                            <Text style={styles.comboText}>{combo}x COMBO!</Text>
                        </View>
                    )}
                </View>
            </View>

            {/* Boosters / Footer */}
            <View style={styles.footer}>
                 <View style={styles.boostersRow}>
                    <TouchableOpacity style={styles.boosterBtn} onPress={() => setShowPuzzleModal(true)}>
                        <Image 
                            source={require('@assets/images/+11.png')}
                            style={styles.boosterImage}
                            resizeMode="contain"
                        />
                    </TouchableOpacity>
                    
                    <TouchableOpacity style={[styles.boosterBtn, styles.mainBooster]} onPress={() => setShowMemoryModal(true)}>
                        <Image 
                            source={require('@assets/images/+5.png')}
                            style={styles.boosterImageMain}
                            resizeMode="contain"
                        />
                    </TouchableOpacity>

                    {/* Button +10 is now available in all levels */}
                    <TouchableOpacity 
                        style={[styles.boosterBtn, isBoosterUsed && styles.boosterDisabled]} 
                        onPress={() => setShowQuizModal(true)} 
                        disabled={isBoosterUsed}
                    >
                        <Image 
                            source={require('@assets/images/+10.png')}
                            style={[styles.boosterImage, isBoosterUsed && { opacity: 0.5 }]}
                            resizeMode="contain"
                        />
                    </TouchableOpacity>
                 </View>
            </View>

            {/* Jalal Assistant Removed as requested */}
            {/* <View style={{position: 'absolute', top: 110, left: 10, zIndex: 5}} pointerEvents="box-none">
                 <Jalal 
                    context="game" 
                    mood={gameState === 'won' ? 'celebrate' : gameState === 'lost' ? 'sad' : 'encourage'} 
                    size={100}
                 />
            </View> */}

            {/* Win Modal */}
            <Modal visible={gameState === 'won'} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalCard, { borderColor: '#fbbf24', borderWidth: 3 }]}>
                        <LinearGradient
                            colors={['#fff', '#f0f9ff']}
                            style={StyleSheet.absoluteFill}
                        />
                        <View style={styles.modalInner}>
                            <Image 
                                source={require('@assets/images/logodelicematch.png')}
                                style={styles.modalLogo}
                                resizeMode="contain"
                            />
                            <Ionicons name="trophy" size={64} color="#f59e0b" style={{marginBottom: 10}} />
                            <Text style={[styles.modalTitle, { color: '#d97706' }]}>أحسنت يا بطل! 🌟</Text>
                            <Text style={styles.modalSubtitle}>
                                شكراً لمجهودك الرائع! 🎉{'\n'}
                                لقد أظهرت مهارة استثنائية في اللعب.{'\n'}
                                استمر في التألق مع ديليس! 💪
                            </Text>
                            
                            <View style={styles.starsContainer}>
                                <Ionicons name={earnedStars >= 1 ? "star" : "star-outline"} size={48} color="#f59e0b" style={styles.starShadow} />
                                <Ionicons name={earnedStars >= 2 ? "star" : "star-outline"} size={64} color="#f59e0b" style={[styles.starShadow, {marginTop: -15}]} />
                                <Ionicons name={earnedStars >= 3 ? "star" : "star-outline"} size={48} color="#f59e0b" style={styles.starShadow} />
                            </View>

                            <View style={styles.scoreRow}>
                                <View style={styles.scoreItem}>
                                    <Text style={styles.scoreLabel}>النقاط</Text>
                                    <Text style={styles.scoreValue}>{score}</Text>
                                </View>
                                <View style={styles.scoreDivider} />
                                <View style={styles.scoreItem}>
                                    <Text style={styles.scoreLabel}>الترتيب العالمي</Text>
                                    <Text style={styles.scoreValue}>#{rank}</Text>
                                </View>
                                <View style={styles.scoreDivider} />
                                <View style={styles.scoreItem}>
                                    <Text style={styles.scoreLabel}>مكافأة</Text>
                                    <Text style={[styles.scoreValue, { color: '#eab308' }]}>+{earnedCoins} 🪙</Text>
                                </View>
                            </View>
                            
                            <View style={styles.modalButtons}>
                                <Button 
                                    title="المستوى التالي (QR) 📸" 
                                    onPress={handleNextLevelPress}
                                    variant="success"
                                    style={styles.mainBtn}
                                />
                                <Button 
                                    title="خروج" 
                                    onPress={() => nav.goBack()}
                                    variant="outline"
                                    style={styles.subBtn}
                                    textStyle={{color: '#d97706'}}
                                />
                            </View>
                        </View>
                    </View>
                </View>
            </Modal>

            <QRScannerModal 
                visible={showQRScanner}
                onClose={() => setShowQRScanner(false)}
                onScan={handleQRScanned}
                loading={isScanning}
            />

            {/* Lose Modal */}
            <Modal visible={gameState === 'lost'} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalCard, { borderColor: '#ef4444', borderWidth: 3 }]}>
                        <LinearGradient
                            colors={['#fff', '#fef2f2']}
                            style={StyleSheet.absoluteFill}
                        />
                        <View style={styles.modalInner}>
                            <Image 
                                source={require('@assets/images/logodelicematch.png')}
                                style={styles.modalLogo}
                                resizeMode="contain"
                            />
                            <Ionicons name="sad" size={64} color="#ef4444" style={{marginBottom: 10}} />
                            <Text style={[styles.modalTitle, { color: '#ef4444' }]}>انتهت المحاولات 😔</Text>
                            <Text style={styles.modalSubtitle}>
                                لا تيأس! حاول مرة أخرى{'\n'}
                                لتثبت مهارتك
                            </Text>
                            
                            <View style={styles.modalButtons}>
                                <Button 
                                    title="إعادة المحاولة 🔄" 
                                    onPress={() => nav.replace('DeliceMatch3Game', { levelId: level.id })}
                                    style={styles.mainBtn}
                                />
                                <Button 
                                    title="خروج" 
                                    onPress={() => nav.goBack()}
                                    variant="outline"
                                    style={styles.subBtn}
                                    textStyle={{color: '#64748b'}}
                                />
                            </View>
                        </View>
                    </View>
                </View>
            </Modal>

        </View>
    );
}

export function DeliceMatch3Game() {
    return (
        <ErrorBoundary>
            <DeliceMatch3GameContent />
        </ErrorBoundary>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        paddingHorizontal: 24, 
        paddingTop: 60,        // Increased back slightly for balance
        height: 160,           // Increased back slightly
        zIndex: 10,
    },
    headerLeftColumn: {
        flexDirection: 'column',
        flex: 1,
        marginRight: 20,
    },
    headerButtonsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 8,
    },
    headerBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#fff',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    targetBarContainer: {
        width: '100%',
        maxWidth: 220,
        height: 50,
        backgroundColor: 'rgba(0, 84, 166, 0.1)',
        borderRadius: 25,
        padding: 4,
        borderWidth: 2,
        borderColor: '#0054A6',
        elevation: 3,
    },
    comboOverlay: {
        position: 'absolute',
        top: '40%',
        alignSelf: 'center',
        backgroundColor: 'rgba(0, 84, 166, 0.9)',
        paddingHorizontal: 30,
        paddingVertical: 15,
        borderRadius: 20,
        zIndex: 20,
        transform: [{ rotate: '-5deg' }, { scale: 1.2 }],
        borderWidth: 3,
        borderColor: '#FFD700',
        elevation: 10,
    },
    comboText: {
        fontSize: 40,
        fontWeight: '900',
        color: '#FFD700',
        textShadowColor: '#0054A6',
        textShadowRadius: 4,
        textAlign: 'center',
    },
    targetBarFill: {
        flex: 1,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    targetContent: {
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: 2,
    },
    targetLabel: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 12,
        fontWeight: 'bold',
        marginRight: 8,
        letterSpacing: 1,
    },
    targetValue: {
        color: '#fff',
        fontSize: 22,
        fontWeight: '900',
        textShadowColor: 'rgba(0,0,0,0.2)',
        textShadowRadius: 2,
    },
    movesContainer: {
        width: 80,
        height: 80,
        borderRadius: 22,
        backgroundColor: '#fff',
        padding: 4,
        elevation: 6,
        shadowColor: '#0054A6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        borderWidth: 2,
        borderColor: '#0054A6',
    },
    movesBadge: {
        flex: 1,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    movesLabel: {
        color: '#fff',
        fontSize: 11,
        fontWeight: 'bold',
        textTransform: 'uppercase',
        marginBottom: 2,
    },
    movesValue: {
        color: '#fff',
        fontSize: 32,
        fontWeight: '900',
        lineHeight: 36,
    },
    glossOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '50%',
        opacity: 0.5,
        zIndex: 1,
    },
    gameArea: {
        flex: 1,
        justifyContent: 'center', // Changed back to center for better balance
        alignItems: 'center',
        zIndex: 1,
        paddingTop: 0, 
        marginTop: 0, 
    },
    gridBackground: {
        padding: 12,
        backgroundColor: 'rgba(255,255,255,0.3)',
        borderRadius: 24,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.8)',
        shadowColor: '#0054A6',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
        elevation: 10,
    },
    footer: {
        paddingBottom: 140, // Increased further to ensure buttons clear the bottom menu
        paddingHorizontal: 20,
    },
    boostersRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'flex-end',
        width: '100%',
    },
    boosterBtn: {
        width: 80,
        height: 80,
        borderRadius: 16,
        backgroundColor: '#fff',
        padding: 4,
        elevation: 4,
    },
    mainBooster: {
        width: 100,
        height: 90,
        marginTop: -20,
        zIndex: 5,
        elevation: 8,
    },
    boosterInner: {
        flex: 1,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    boosterInnerMain: {
        flex: 1,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#fff',
    },
    boosterText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
        marginTop: 4,
    },
    boosterTextMain: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '900',
        letterSpacing: 1,
    },
    boosterImage: {
        width: '100%',
        height: '100%',
    },
    boosterImageMain: {
        width: '100%',
        height: '100%',
    },
    boosterDisabled: {
        opacity: 0.7,
        backgroundColor: '#e5e7eb',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalCard: {
        borderRadius: 24,
        width: '90%',
        elevation: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        overflow: 'hidden',
    },
    modalInner: {
        padding: 30,
        alignItems: 'center',
        width: '100%',
    },
    iconContainer: {
        marginBottom: 10,
        padding: 10,
        backgroundColor: 'rgba(255,255,255,0.5)',
        borderRadius: 50,
    },
    modalTitle: {
        fontSize: 32,
        fontWeight: '900',
        color: '#1e293b',
        marginTop: 10,
        marginBottom: 8,
        textAlign: 'center',
    },
    modalSubtitle: {
        fontSize: 16,
        color: '#475569',
        marginBottom: 20,
        textAlign: 'center',
        lineHeight: 24,
        fontWeight: '500',
    },
    starsContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        marginVertical: 15,
        height: 80,
    },
    starShadow: {
        textShadowColor: 'rgba(245, 158, 11, 0.4)',
        textShadowOffset: { width: 0, height: 4 },
        textShadowRadius: 8,
    },
    modalButtons: {
        width: '100%',
        marginTop: 20,
        gap: 12,
    },
    mainBtn: {
        width: '100%',
        elevation: 4,
    },
    subBtn: {
        width: '100%',
        borderWidth: 1,
    },
    scoreRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        backgroundColor: '#fef3c7',
        padding: 10,
        borderRadius: 12,
        width: '100%',
    },
    scoreItem: {
        alignItems: 'center',
        flex: 1,
    },
    scoreDivider: {
        width: 1,
        height: 40,
        backgroundColor: '#d97706',
        marginHorizontal: 10,
    },
    scoreLabel: {
        fontSize: 14,
        color: '#d97706',
        fontWeight: 'bold',
        marginBottom: 4,
    },
    scoreValue: {
        fontSize: 24,
        fontWeight: '900',
        color: '#b45309',
    },
    modalLogo: {
        width: 150,
        height: 80,
        marginBottom: 10,
    },
});
