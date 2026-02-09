import AsyncStorage from '@react-native-async-storage/async-storage';
import {v4 as uuidv4} from 'uuid';

export type MusicLevel = {
  id: string;
  audioKey?: string;
  audioUrl?: string;
  correctAnswer: string;
  options: string[]; // 3 options: 1 correct + 2 wrong
  coins: number;
  language: 'ar' | 'fr';
  isActive: boolean;
  createdAt?: any;
}

const STORAGE_KEY = 'LOCAL_MUSIC_LEVELS';

const SEED_MUSIC: MusicLevel[] = [
  {
    id: 'm1',
    audioKey: 'song1',
    correctAnswer: 'Shape of You',
    options: ['Shape of You', 'Perfect', 'Bad Habits'],
    coins: 20,
    language: 'ar',
    isActive: true,
  },
  {
    id: 'm2',
    audioKey: 'song2',
    correctAnswer: 'Blinding Lights',
    options: ['Save Your Tears', 'Blinding Lights', 'Starboy'],
    coins: 20,
    language: 'ar',
    isActive: true,
  },
];

export async function getMusicLevels(): Promise<MusicLevel[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    let levels: MusicLevel[] = json != null ? JSON.parse(json) : [];

    if (levels.length === 0) {
        levels = SEED_MUSIC;
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(levels));
    }
    return levels;
  } catch (e) {
    console.error('Failed to load music levels', e);
    return [];
  }
}

export async function addMusicLevel(level: Omit<MusicLevel, 'id'>) {
  const levels = await getMusicLevels();
  const newLevel = {...level, id: uuidv4(), createdAt: new Date().toISOString()};
  levels.push(newLevel);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(levels));
  return newLevel.id;
}

export async function updateMusicLevel(id: string, data: Partial<MusicLevel>) {
  const levels = await getMusicLevels();
  const index = levels.findIndex(l => l.id === id);
  if (index !== -1) {
    levels[index] = {...levels[index], ...data};
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(levels));
  }
}

export async function deleteMusicLevel(id: string) {
  const levels = await getMusicLevels();
  const filtered = levels.filter(l => l.id !== id);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}
