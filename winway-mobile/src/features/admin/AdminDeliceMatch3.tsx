import React, { useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Alert, ScrollView, Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AdminLayout } from './components/AdminLayout';
import { Text } from '@components/Text';
import { Ionicons } from '@expo/vector-icons';
import { LEVELS, LevelConfig, LevelCategory } from '@games/delice-match3/data/levels';
import { DEFAULT_SETTINGS, DEFAULT_MISSIONS, GameSettings, MissionConfig } from '@games/delice-match3/data/gameConfig';
import { Input } from '@components/Input';
import { Button } from '@components/Button';
import { SERVER_URL } from '../../config';

export function AdminDeliceMatch3() {
    const nav = useNavigation<any>();
    const [activeTab, setActiveTab] = useState<'levels' | 'missions' | 'settings'>('levels');
    const [activeCategory, setActiveCategory] = useState<LevelCategory>('juice');

    // State for Settings
    const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);

    // State for Missions
    const [missions, setMissions] = useState<MissionConfig[]>(DEFAULT_MISSIONS);

    // --- Levels Handlers ---
    function handleDeleteLevel(id: number) {
        Alert.alert('Delete', 'Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => console.log('Delete Level', id) }
        ]);
    }

    const renderLevelItem = ({ item }: { item: LevelConfig }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View>
                    <Text style={styles.cardTitle}>Level {item.id}</Text>
                </View>
                <View style={styles.actions}>
                    <TouchableOpacity 
                        style={styles.actionBtn}
                        onPress={() => nav.navigate('AdminDeliceMatch3Editor', { id: item.id })}
                    >
                        <Ionicons name="create-outline" size={20} color="#3b82f6" />
                    </TouchableOpacity>
                    <TouchableOpacity 
                        style={[styles.actionBtn, { backgroundColor: '#fee2e2' }]}
                        onPress={() => handleDeleteLevel(item.id)}
                    >
                        <Ionicons name="trash-outline" size={20} color="#ef4444" />
                    </TouchableOpacity>
                </View>
            </View>
            <View style={styles.stats}>
                <Text style={styles.stat}>Moves: {item.moves}</Text>
                <Text style={styles.stat}>Grid: {item.gridSize}x{item.gridSize}</Text>
            </View>
        </View>
    );

    // --- Missions Handlers ---
    function handleDeleteMission(id: string) {
        Alert.alert('Delete', 'Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => {
                setMissions(prev => prev.filter(m => m.id !== id));
            }}
        ]);
    }

    const renderMissionItem = ({ item }: { item: MissionConfig }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                    <View style={styles.iconBox}>
                        <Ionicons name={item.icon as any} size={20} color="#0ea5e9" />
                    </View>
                    <View>
                        <Text style={styles.cardTitle}>{item.title}</Text>
                        <Text style={styles.cardSubtitle}>Type: {item.type} | Target: {item.target}</Text>
                    </View>
                </View>
                <View style={styles.actions}>
                    <TouchableOpacity 
                        style={[styles.actionBtn, { backgroundColor: '#fee2e2' }]}
                        onPress={() => handleDeleteMission(item.id)}
                    >
                        <Ionicons name="trash-outline" size={20} color="#ef4444" />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    // --- Settings Handlers ---
    function handleSaveSettings() {
        Alert.alert('Success', 'Settings saved successfully!');
    }

    const renderSettings = () => (
        <ScrollView style={styles.settingsContainer}>
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Boosters Configuration</Text>
                
                <Text style={styles.label}>Memory Game Time (seconds)</Text>
                <Input 
                    value={settings.memoryGameTime.toString()} 
                    onChangeText={(t) => setSettings({...settings, memoryGameTime: parseInt(t) || 0})}
                    keyboardType="numeric" 
                />

                <Text style={styles.label}>Puzzle Game Time (seconds)</Text>
                <Input 
                    value={settings.puzzleGameTime.toString()} 
                    onChangeText={(t) => setSettings({...settings, puzzleGameTime: parseInt(t) || 0})}
                    keyboardType="numeric" 
                />

                <Text style={styles.label}>Moves Reward Amount</Text>
                <Input 
                    value={settings.movesReward.toString()} 
                    onChangeText={(t) => setSettings({...settings, movesReward: parseInt(t) || 0})}
                    keyboardType="numeric" 
                />
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Game Lives</Text>
                
                <Text style={styles.label}>Max Lives</Text>
                <Input 
                    value={settings.maxLives.toString()} 
                    onChangeText={(t) => setSettings({...settings, maxLives: parseInt(t) || 0})}
                    keyboardType="numeric" 
                />

                <Text style={styles.label}>Regeneration Time (minutes)</Text>
                <Input 
                    value={settings.lifeRegenMinutes.toString()} 
                    onChangeText={(t) => setSettings({...settings, lifeRegenMinutes: parseInt(t) || 0})}
                    keyboardType="numeric" 
                />
            </View>

            <Button title="Save Settings" onPress={handleSaveSettings} style={{marginTop: 20}} />
        </ScrollView>
    );

    return (
        <AdminLayout
            activeId="delice_match3"
            title="Delice Match-3 Manager"
            subtitle="Manage levels, missions, and settings"
            showBack
        >
            <View style={styles.container}>
                {/* QR Management Button */}
                <TouchableOpacity 
                    style={styles.qrBtn}
                    onPress={() => Linking.openURL(`${SERVER_URL}/admin_qr.html`)}
                >
                    <Ionicons name="qr-code-outline" size={24} color="#fff" />
                    <Text style={styles.qrBtnText}>Manage QR Codes & Batches</Text>
                </TouchableOpacity>

                {/* Tabs */}
                <View style={styles.tabs}>
                    <TouchableOpacity 
                        style={[styles.tab, activeTab === 'levels' && styles.activeTab]} 
                        onPress={() => setActiveTab('levels')}
                    >
                        <Text style={[styles.tabText, activeTab === 'levels' && styles.activeTabText]}>Levels</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                        style={[styles.tab, activeTab === 'missions' && styles.activeTab]} 
                        onPress={() => setActiveTab('missions')}
                    >
                        <Text style={[styles.tabText, activeTab === 'missions' && styles.activeTabText]}>Missions</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                        style={[styles.tab, activeTab === 'settings' && styles.activeTab]} 
                        onPress={() => setActiveTab('settings')}
                    >
                        <Text style={[styles.tabText, activeTab === 'settings' && styles.activeTabText]}>Settings</Text>
                    </TouchableOpacity>
                </View>

                {/* Content */}
                {activeTab === 'levels' && (
                    <>
                        {/* Category Sub-tabs */}
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subTabs}>
                            {(['juice', 'dairy', 'cheese', 'water', 'dessert', 'yogurt'] as LevelCategory[]).map((cat) => (
                                <TouchableOpacity 
                                    key={cat}
                                    style={[styles.subTab, activeCategory === cat && styles.activeSubTab]}
                                    onPress={() => setActiveCategory(cat)}
                                >
                                    <Text style={[styles.subTabText, activeCategory === cat && styles.activeSubTabText]}>
                                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>

                        <TouchableOpacity 
                            style={styles.addBtn}
                            onPress={() => nav.navigate('AdminDeliceMatch3Editor')}
                        >
                            <Ionicons name="add" size={24} color="#fff" />
                            <Text style={styles.addBtnText}>Add New Level</Text>
                        </TouchableOpacity>

                        <FlatList
                            data={LEVELS.filter(l => l.category === activeCategory)}
                            renderItem={renderLevelItem}
                            keyExtractor={item => item.id.toString()}
                            contentContainerStyle={styles.list}
                        />
                    </>
                )}

                {activeTab === 'missions' && (
                    <>
                        <TouchableOpacity 
                            style={styles.addBtn}
                            onPress={() => Alert.alert('Add Mission', 'Feature coming soon')}
                        >
                            <Ionicons name="add" size={24} color="#fff" />
                            <Text style={styles.addBtnText}>Add New Mission</Text>
                        </TouchableOpacity>

                        <FlatList
                            data={missions}
                            renderItem={renderMissionItem}
                            keyExtractor={item => item.id}
                            contentContainerStyle={styles.list}
                        />
                    </>
                )}

                {activeTab === 'settings' && renderSettings()}
            </View>
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 20,
        flex: 1,
    },
    tabs: {
        flexDirection: 'row',
        backgroundColor: '#f1f5f9',
        borderRadius: 12,
        padding: 4,
        marginBottom: 20,
    },
    subTabs: {
        flexDirection: 'row',
        marginBottom: 20,
        maxHeight: 50,
    },
    subTab: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#fff',
        marginRight: 10,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    activeSubTab: {
        backgroundColor: '#0ea5e9',
        borderColor: '#0ea5e9',
    },
    subTabText: {
        color: '#64748b',
        fontWeight: '600',
    },
    activeSubTabText: {
        color: '#fff',
    },
    tab: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 8,
    },
    activeTab: {
        backgroundColor: '#fff',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    tabText: {
        color: '#64748b',
        fontWeight: '600',
    },
    activeTabText: {
        color: '#0ea5e9',
        fontWeight: 'bold',
    },
    qrBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#6366f1',
        padding: 12,
        borderRadius: 12,
        marginBottom: 20,
        gap: 10,
        elevation: 2,
        shadowColor: '#6366f1',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
    },
    qrBtnText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    addBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#10b981',
        padding: 16,
        borderRadius: 12,
        marginBottom: 20,
    },
    addBtnText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
        marginLeft: 8,
    },
    list: {
        gap: 12,
        paddingBottom: 20,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1e293b',
    },
    cardSubtitle: {
        fontSize: 14,
        color: '#64748b',
    },
    actions: {
        flexDirection: 'row',
        gap: 8,
    },
    actionBtn: {
        padding: 8,
        backgroundColor: '#dbeafe',
        borderRadius: 8,
    },
    stats: {
        flexDirection: 'row',
        gap: 16,
        borderTopWidth: 1,
        borderTopColor: '#f1f5f9',
        paddingTop: 12,
    },
    stat: {
        fontSize: 14,
        color: '#475569',
        backgroundColor: '#f8fafc',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#e0f2fe',
        justifyContent: 'center',
        alignItems: 'center',
    },
    settingsContainer: {
        flex: 1,
    },
    section: {
        marginBottom: 24,
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#0f172a',
        marginBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
        paddingBottom: 8,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#475569',
        marginBottom: 8,
        marginTop: 8,
    },
});
