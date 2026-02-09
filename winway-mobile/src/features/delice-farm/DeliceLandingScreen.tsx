import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Image, TouchableOpacity, Animated, ImageBackground, Dimensions, Alert, Platform } from 'react-native';
import { Screen } from '@components/Screen';
import { Text } from '@components/Text';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { RootState } from '@app/store';

const { width } = Dimensions.get('window');

export function DeliceLandingScreen() {
    const nav = useNavigation<any>();
    const profile = useSelector((s: RootState) => s.profile.profile);
    
    // Animation Values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;
    const scaleAnim = useRef(new Animated.Value(1)).current;

    // Derived Stats
    const totalBadges = profile?.badges?.length || 0;
    // Assuming 7 regions for now based on UI description "3/7"
    const totalRegions = 7;
    const unlockedRegions = profile?.unlockedRegions?.length || 1; // Default to 1
    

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
        // Entry Animation
        if (Platform.OS !== 'web') {
            Animated.parallel([
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 800,
                    useNativeDriver: true,
                }),
                Animated.timing(slideAnim, {
                    toValue: 0,
                    duration: 800,
                    useNativeDriver: true,
                })
            ]).start();
        } else {
            fadeAnim.setValue(1);
            slideAnim.setValue(0);
        }
    }, []);

    const handleStartPress = () => {
        // Scale Animation
        if (Platform.OS !== 'web') {
            Animated.sequence([
                Animated.timing(scaleAnim, { toValue: 0.9, duration: 100, useNativeDriver: true }),
                Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true })
            ]).start(() => {
                // Navigate after animation
                nav.navigate('DeliceFarmMap');
            });
        } else {
            nav.navigate('DeliceFarmMap');
        }
    };

    const handleNextAreaPress = () => {
         // Logic for next area - currently navigating to map as placeholder
         nav.navigate('HomeScreen');
    };

    return (
        <Screen>
            {/* Background */}
            <ImageBackground
                source={require('@assets/images/frooo.png')}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
            />
            
            {/* Main Content */}
            <View style={styles.container}>
                
                {/* Header Area - Logo */}
                <Animated.View style={[styles.header, {opacity: fadeAnim, transform: [{translateY: slideAnim}]}]}>
                    <Image source={require('@assets/images/delicefarmadventure.png')} style={styles.logo} resizeMode="contain" />
                </Animated.View>

                

                <View style={styles.bottomSection}>
                    <TouchableOpacity activeOpacity={0.9} onPress={handleStartPress} style={{width: '100%', alignItems: 'center', zIndex: 20}}>
                        <Animated.View style={[styles.characterContainer, {opacity: fadeAnim}]}>
                            <Image 
                                source={require('@assets/images/jalel_farmer.png')} 
                                style={styles.character} 
                                resizeMode="contain" 
                            />
                        </Animated.View>
                        <Animated.View style={[styles.startBtnContainer, {transform: [{scale: scaleAnim}]}]}>
                            <LinearGradient
                                colors={['#f59e0b', '#b45309']}
                                style={styles.startBtn}
                                start={{x: 0, y: 0}}
                                end={{x: 0, y: 1}}
                            >
                                <View style={styles.startBtnInner}>
                                    <Text style={styles.startBtnText}>START</Text>
                                    <View style={styles.startBtnDots}>
                                        <View style={styles.dot} />
                                        <View style={styles.dot} />
                                    </View>
                                </View>
                            </LinearGradient>
                        </Animated.View>
                    </TouchableOpacity>

                    <View style={styles.footer}>
                        <View style={styles.footerBg}>
                            <LinearGradient 
                                colors={['#78350f', '#451a03']} 
                                style={[StyleSheet.absoluteFill, {borderRadius: 20}]} 
                            />
                            
                            <View style={styles.footerContent}>
                                {/* Badges */}
                                <View style={styles.statItem}>
                                    <Ionicons name="trophy" size={20} color="#fcd34d" />
                                    <View style={{marginLeft: 4}}>
                                        <Text style={styles.statLabel}>Badges</Text>
                                        <Text style={styles.statValue}>{totalBadges}/4</Text>
                                    </View>
                                </View>

                                <View style={styles.separator} />

                                {/* Stage */}
                                <View style={styles.statItem}>
                                    <Ionicons name="map" size={20} color="#86efac" />
                                    <View style={{marginLeft: 4}}>
                                        <Text style={styles.statLabel}>Stage</Text>
                                        <Text style={styles.statValue}>{unlockedRegions}/{totalRegions}</Text>
                                    </View>
                                </View>

                                <View style={styles.separator} />

                                {/* Classement */}
                                <View style={styles.statItem}>
                                    <Ionicons name="podium" size={20} color="#93c5fd" />
                                    <View style={{marginLeft: 4}}>
                                        <Text style={styles.statLabel}>Rank</Text>
                                        <Text style={styles.statValue}>#12</Text> 
                                    </View>
                                </View>
                            </View>
                        </View>
                    </View>

                    <View style={styles.bottomButtons}>
                        <TouchableOpacity style={styles.backBtn} onPress={() => nav.goBack()}>
                            <Image source={require('@assets/images/back.png')} style={styles.backImg} resizeMode="contain" />
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.nextAreaBtn} onPress={handleNextAreaPress}>
                            <Image source={require('@assets/images/nextarea.png')} style={styles.nextAreaImg} resizeMode="contain" />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Screen>
    );
}

function GameButton({title, icon, color, onPress, delay}: any) {
    const slide = useRef(new Animated.Value(50)).current;
    const fade = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (Platform.OS !== 'web') {
            Animated.parallel([
                Animated.timing(slide, {toValue: 0, duration: 600, delay, useNativeDriver: true}),
                Animated.timing(fade, {toValue: 1, duration: 600, delay, useNativeDriver: true}),
            ]).start();
        } else {
            slide.setValue(0);
            fade.setValue(1);
        }
    }, []);

    return (
        <Animated.View style={{opacity: fade, transform: [{translateX: slide}]}}>
            <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={styles.gameBtnWrapper}>
                <LinearGradient colors={color} style={styles.gameBtn} start={{x:0, y:0}} end={{x:1, y:1}}>
                    <View style={styles.gameBtnIcon}>
                        <Ionicons name={icon} size={20} color="#fff" />
                    </View>
                    <Text style={styles.gameBtnText}>{title}</Text>
                </LinearGradient>
            </TouchableOpacity>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, paddingTop: 40, paddingBottom: 0 },
    header: { alignItems: 'center', marginBottom: 0, marginTop: -40, height: 200, zIndex: 30 },
    logo: { width: width * 0.95, height: 180 },
    // Removed logoBadge styles
    
    centerContent: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 10, paddingBottom: 0 },
    characterContainer: { alignItems: 'center', zIndex: 1, marginBottom: -55, width: '100%' },
    character: { width: width * 0.9, height: width * 1.2 },

    bottomSection: { paddingHorizontal: 20, alignItems: 'center', paddingBottom: 10, zIndex: 10, position: 'relative', marginTop: 20, flex: 1, justifyContent: 'flex-end' },
    
    startBtnContainer: { width: width * 0.9, marginBottom: 10, elevation: 8, marginTop: -30, zIndex: 20 },
    startBtn: {
        borderRadius: 20, padding: 4, borderWidth: 3, borderColor: '#78350f'
    },
    startBtnInner: {
        borderWidth: 2, borderColor: '#fbbf24', borderRadius: 14,
        paddingVertical: 10, alignItems: 'center', justifyContent: 'center',
        borderStyle: 'dashed'
    },
    startBtnText: { fontSize: 32, fontWeight: '900', color: '#fff', textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: {width:1, height:1}, textShadowRadius: 3 },
    startBtnDots: { position: 'absolute', flexDirection: 'row', width: '100%', justifyContent: 'space-between', paddingHorizontal: 10 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#78350f' },

    footer: { width: '90%', height: 60, marginTop: 10, zIndex: 5, marginBottom: 20 },
    footerBg: { flex: 1, borderRadius: 20, justifyContent: 'center' },
    footerContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15 },
    statItem: { flexDirection: 'row', alignItems: 'center' },
    statLabel: { color: '#ccc', fontSize: 10, marginBottom: 0 },
    statValue: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
    separator: { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 5 },
    
    bottomButtons: {
        width: '100%',
        marginTop: 8,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end'
    },
    backBtn: { width: 140, height: 140 },
    backImg: { width: '100%', height: '100%' },

    nextAreaBtn: { width: 140, height: 140 },
    nextAreaImg: { width: '100%', height: '100%' },

    // Legacy styles for removed components (kept to satisfy TypeScript if referenced elsewhere or re-added)
    gameBtnWrapper: { width: '100%', elevation: 4 },
    gameBtn: {
        flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 30,
        borderWidth: 2, borderColor: '#fff'
    },
    gameBtnIcon: { marginRight: 8 },
    gameBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 13, flex: 1, textShadowColor: 'rgba(0,0,0,0.3)', textShadowRadius: 2 },
});
