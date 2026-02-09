// Short "pop" sound (Base64) to avoid loading large placeholder files
// This is a short PCM WAV (click/pop)
const CLICK_SOUND = { uri: 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=' }; 

import { useEffect, useState } from 'react';
import { Audio } from 'expo-av';

// Map of sound effects
const SOUND_FILES = {
    // using base64 for now to avoid net::ERR_ABORTED on large song files in web preview
    swap: CLICK_SOUND, 
    match: CLICK_SOUND,
    win: CLICK_SOUND,
    lose: CLICK_SOUND,
    click: CLICK_SOUND,
    // Original files (uncomment when replaced with smaller assets):
    // swap: require('../../../assets/audio/song1.mp3'), 
    // match: require('../../../assets/audio/song1.mp3'),
    // win: require('../../../assets/audio/song2.mp3'),
    // lose: require('../../../assets/audio/song2.mp3'),
    // click: require('../../../assets/audio/song1.mp3'),
};

export function useGameSounds() {
    const [sounds, setSounds] = useState<Record<string, Audio.Sound>>({});
    const [isMuted, setIsMuted] = useState(false);

    useEffect(() => {
        loadSounds();
        return () => {
            unloadSounds();
        };
    }, []);

    const loadSounds = async () => {
        const loaded: Record<string, Audio.Sound> = {};
        
        await Promise.all(Object.entries(SOUND_FILES).map(async ([key, source]) => {
            try {
                // On web, large files might fail to load via require if not served correctly.
                // We add a timeout to avoid hanging indefinitely
                const { sound } = await Promise.race([
                    Audio.Sound.createAsync(source),
                    new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000))
                ]) as any;
                
                loaded[key] = sound;
            } catch (e) {
                console.warn(`Failed to load sound: ${key}`, e);
            }
        }));

        setSounds(loaded);
    };

    const unloadSounds = async () => {
        for (const sound of Object.values(sounds)) {
            await sound.unloadAsync();
        }
    };

    const playSound = async (name: keyof typeof SOUND_FILES) => {
        if (isMuted) return;
        try {
            const sound = sounds[name];
            if (sound) {
                await sound.replayAsync();
            }
        } catch (e) {
            // Ignore errors for rapid playback
        }
    };

    const toggleMute = () => {
        setIsMuted(prev => !prev);
    };

    return { playSound, isMuted, toggleMute };
}
