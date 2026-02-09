import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Image } from 'react-native';
import { Screen } from '@components/Screen';
import { Text } from '@components/Text';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getFarmLevels, FarmLevel, FarmRegion } from '@services/local/farm';

export function DeliceLevelSelectScreen() {
    const nav = useNavigation<any>();
    const route = useRoute<any>();
    const { region } = route.params as { region: FarmRegion };
    
    const [levels, setLevels] = useState<FarmLevel[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if(region) loadLevels();
    }, [region]);

    async function loadLevels() {
        setLoading(true);
        const data = await getFarmLevels(region.id);
        setLevels(data);
        setLoading(false);
    }

    function handleLevelPress(level: FarmLevel) {
        if (level.type === 'memory') {
            nav.navigate('DeliceMemory', { levelId: level.id, config: level.config, isFarmLevel: true });
        } else if (level.type === 'quiz') {
            nav.navigate('DeliceQuiz', { levelId: level.id, config: level.config, isFarmLevel: true });
        } else if (level.type === 'puzzle') {
            nav.navigate('Puzzle', { levelId: level.id, config: level.config, rewardCoins: level.reward_coins, isFarmLevel: true });
        } else if (level.type === 'word_image') {
             // Reuse ImageWord but need to pass config
             // Assuming ImageWordScreen can accept route params
             // If not, we might need to adapt it.
             // Let's assume we will build/adapt it.
             Alert.alert('Coming Soon', `Word Image game for farm is under construction.`);
        } else {
            Alert.alert('Coming Soon', `Game type ${level.type} is under construction.`);
        }
    }

    if (!region) return null;

    return (
        <Screen gradient>
            <ScrollView contentContainerStyle={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.title}>{region.name}</Text>
                    <Text style={styles.subtitle}>{levels.length} Levels Available</Text>
                </View>

                {loading ? (
                    <ActivityIndicator size="large" color="#fff" style={{marginTop: 50}} />
                ) : (
                    <View style={styles.levelsGrid}>
                        {levels.length === 0 && (
                            <Text style={{color: '#fff', textAlign: 'center', width: '100%', marginTop: 50}}>
                                No levels found for this region yet.
                            </Text>
                        )}
                        
                        {levels.map((level, index) => (
                            <TouchableOpacity 
                                key={level.id} 
                                style={styles.levelCard}
                                onPress={() => handleLevelPress(level)}
                            >
                                <LinearGradient
                                    colors={['#fff', '#f0f9ff']}
                                    style={styles.levelGradient}
                                >
                                    <View style={styles.levelNumberBadge}>
                                        <Text style={styles.levelNumber}>{level.level_number}</Text>
                                    </View>
                                    
                                    <View style={styles.iconContainer}>
                                        {level.type === 'memory' && <Text style={{fontSize: 30}}>🧩</Text>}
                                        {level.type === 'quiz' && <Text style={{fontSize: 30}}>❓</Text>}
                                        {level.type === 'puzzle' && <Text style={{fontSize: 30}}>🖼️</Text>}
                                        {level.type === 'word_image' && <Text style={{fontSize: 30}}>🔤</Text>}
                                    </View>
                                    
                                    <Text style={styles.levelType}>{level.type.toUpperCase()}</Text>
                                    
                                    <View style={styles.rewards}>
                                        <Text style={styles.rewardText}>+{level.reward_coins} 🪙 · +{level.reward_stars} ⭐</Text>
                                    </View>
                                </LinearGradient>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
            </ScrollView>

            {/* Back Button */}
            <TouchableOpacity style={styles.backBtn} onPress={() => nav.goBack()}>
                <Image source={require('@assets/images/back.png')} style={styles.backImg} resizeMode="contain" />
            </TouchableOpacity>
        </Screen>
    );
}

const styles = StyleSheet.create({
    container: { paddingBottom: 100 },
    header: { padding: 20, alignItems: 'center' },
    title: { fontSize: 24, fontWeight: 'bold', color: '#1e293b', textAlign: 'center' },
    subtitle: { fontSize: 14, color: '#64748b', marginTop: 5 },
    
    levelsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 15, gap: 15, justifyContent: 'center' },
    
    levelCard: {
        width: '30%',
        aspectRatio: 0.8,
        borderRadius: 16,
        elevation: 4, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: {width:0, height: 2},
        overflow: 'hidden'
    },
    levelGradient: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 10
    },
    levelNumberBadge: {
        position: 'absolute', top: 5, left: 5,
        backgroundColor: '#3b82f6', width: 24, height: 24, borderRadius: 12,
        justifyContent: 'center', alignItems: 'center'
    },
    levelNumber: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
    
    iconContainer: { marginBottom: 10 },
    levelType: { fontSize: 10, color: '#64748b', fontWeight: 'bold' },
    
    rewards: {
        marginTop: 5,
        backgroundColor: '#fef3c7',
        paddingHorizontal: 8, paddingVertical: 2,
        borderRadius: 8
    },
    rewardText: { fontSize: 10, fontWeight: 'bold', color: '#d97706' },

    backBtn: { position: 'absolute', bottom: 10, left: 10, width: 140, height: 140, zIndex: 20 },
    backImg: { width: '100%', height: '100%' },
});
