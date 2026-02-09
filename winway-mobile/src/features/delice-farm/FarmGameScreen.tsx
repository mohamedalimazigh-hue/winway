import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

export function FarmGameScreen() {
    const nav = useNavigation<any>();
    const route = useRoute<any>();
    const { levelId, type, config } = route.params || {};

    useEffect(() => {
        // Dispatch to appropriate game screen based on type
        // We use 'replace' so the back button goes back to the Map, not this dispatcher
        if (type === 'memory') {
            nav.replace('DeliceMemory', { levelId, isFarmLevel: true, config });
        } else if (type === 'quiz') {
            nav.replace('DeliceQuiz', { levelId, isFarmLevel: true, config });
        } else if (type === 'puzzle') {
            nav.replace('Puzzle', { levelId, isFarmLevel: true, config }); // Assuming Puzzle screen can handle it
        } else {
            // Fallback or coming soon
            console.warn('Unknown game type:', type);
            nav.goBack();
        }
    }, [type, levelId, nav, config]);

    return (
        <View style={{flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center'}}>
            <ActivityIndicator size="large" color="#fff" />
        </View>
    );
}
