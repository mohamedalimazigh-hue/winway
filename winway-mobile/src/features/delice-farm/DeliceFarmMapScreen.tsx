import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, Animated, ImageBackground } from 'react-native';
import { Screen } from '@components/Screen';
import { Text } from '@components/Text';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getFarmRegions, getFarmLevels, FarmRegion, FarmLevel } from '@services/local/farm';

// Dummy data for visual layout (since we need to match the "Lait Region" look)
// We will overlay levels on top of the fro1.png background
const LEVEL_POSITIONS = [
    { top: 550, left: 20 },  // Level 1
    { top: 480, left: 50 },  // Level 2
    { top: 400, left: 75 },  // Level 3
    { top: 320, left: 50 },  // Level 4
    { top: 250, left: 25 },  // Level 5
    { top: 180, left: 50 },  // Level 6
    { top: 100, left: 75 },  // Level 7
];

export function DeliceFarmMapScreen() {
    const nav = useNavigation<any>();
    const [levels, setLevels] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    
    // For demo purposes, we will assume we are in "Lait Region" (or just show levels directly)
    // In a real app, you'd fetch levels for the current active region.
    
    // Hide standard Tab Bar when this screen is focused
    React.useLayoutEffect(() => {
        const parent = nav.getParent();
        if (parent) {
            parent.setOptions({
                tabBarStyle: { display: 'none' }
            });
        }
        return () => {
            if (parent) {
                parent.setOptions({
                    tabBarStyle: {
                        position: 'absolute',
                        bottom: 20,
                        left: 20,
                        right: 20,
                        elevation: 5,
                        backgroundColor: '#ffffff',
                        borderRadius: 15,
                        height: 70,
                        shadowColor: '#000',
                        shadowOpacity: 0.1,
                        shadowOffset: {width: 0, height: 5},
                    }
                });
            }
        };
    }, [nav]);

    useEffect(() => {
        // Mock levels
        const mockLevels = Array.from({length: 7}, (_, i) => ({
            id: `lvl_${i+1}`,
            level_number: i + 1,
            is_locked: i > 2, // First 3 unlocked
            type: i % 2 === 0 ? 'memory' : 'quiz'
        }));
        setLevels(mockLevels);
    }, []);

    function handleLevelPress(level: any) {
        if (level.is_locked) {
            Alert.alert('Locked', 'Complete previous levels to unlock this one!');
            return;
        }
        
        // Navigate to Game Screen (Logic will be handled there)
        // We pass the level type so the Game Screen knows what to render
        nav.navigate('DeliceGameScreen', { levelId: level.id, type: level.type });
    }

    return (
        <Screen>
            <ImageBackground 
                source={require('@assets/images/fro1.png')} 
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
            >
                <ScrollView contentContainerStyle={styles.container}>
                    {/* Header Spacer */}
                    <View style={{height: 100}} /> 

                    <View style={styles.mapContainer}>
                        {levels.map((level, index) => {
                            const pos = LEVEL_POSITIONS[index] || {top: 0, left: 0};
                            return (
                                <TouchableOpacity 
                                    key={level.id}
                                    style={[styles.levelNode, {top: pos.top, left: `${pos.left}%`}]}
                                    onPress={() => handleLevelPress(level)}
                                    activeOpacity={0.8}
                                >
                                    {/* Wooden Platform Look */}
                                    <View
                                        style={[styles.nodeBg, {backgroundColor: '#78350f', borderRadius: 25, borderWidth: 2, borderColor: '#fbbf24'}]}
                                    >
                                        <LinearGradient
                                            colors={level.is_locked ? ['#64748b', '#475569'] : ['#f59e0b', '#b45309']}
                                            style={[styles.nodeInner, level.is_locked && {opacity: 0.8}]}
                                        >
                                            {level.is_locked ? (
                                                <Ionicons name="lock-closed" size={20} color="#cbd5e1" />
                                            ) : (
                                                <Text style={styles.levelNum}>{level.level_number}</Text>
                                            )}
                                        </LinearGradient>
                                    </View>
                                    
                                    {/* Label Below */}
                                    {!level.is_locked && (
                                        <View style={styles.labelContainer}>
                                            <Text style={styles.labelText}>Level {level.level_number}</Text>
                                        </View>
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                    
                </ScrollView>
                
                {/* Bottom Back Button */}
                <View style={styles.bottomNav}>
                    <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
                         <Image source={require('@assets/images/back.png')} style={styles.backImg} resizeMode="contain" />
                    </TouchableOpacity>
                </View>
            </ImageBackground>
        </Screen>
    );
}

const styles = StyleSheet.create({
    container: { flexGrow: 1, paddingBottom: 100 },
    
    mapContainer: { 
        height: 800, // Enough height to scroll
        position: 'relative',
    },
    
    levelNode: {
        position: 'absolute',
        width: 60, height: 60,
        marginLeft: -30, // Center based on left %
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10
    },
    
    nodeBg: {
        width: 50, height: 50,
        justifyContent: 'center', alignItems: 'center',
        elevation: 5,
        shadowColor: '#000', shadowOffset: {width:0, height:4}, shadowOpacity:0.3, shadowRadius:4
    },
    
    nodeInner: {
        width: 44, height: 44,
        borderRadius: 22,
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 2, borderColor: '#fff'
    },
    
    levelNum: { fontSize: 20, fontWeight: 'bold', color: '#fff', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 2 },
    
    labelContainer: {
        position: 'absolute',
        bottom: -20,
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10
    },
    labelText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },

    bottomNav: {
        position: 'absolute', bottom: 10, left: 10,
        zIndex: 999, elevation: 20,
    },
    backBtn: { width: 140, height: 140 },
    backImg: { width: '100%', height: '100%' },
});
