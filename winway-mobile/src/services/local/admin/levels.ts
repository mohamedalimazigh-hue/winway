import AsyncStorage from '@react-native-async-storage/async-storage';
import {v4 as uuidv4} from 'uuid';

export type Level = {
  id: string;
  themeId: string;
  levelNumber: number;
  imageUrl: string;
  imageKey?: string; // New field for local/server asset mapping
  correctAnswer: string;
  letters: string[];
  rewardCoins: number;
  difficulty: 'easy' | 'medium' | 'hard';
  language: 'ar' | 'fr';
  isActive: boolean;
  createdAt?: any;
}

const STORAGE_KEY = 'LOCAL_LEVELS';

const SEED_LEVELS: Level[] = [
  // Animals
  {id: 'l1', themeId: 'animals', levelNumber: 1, imageUrl: 'kats', correctAnswer: 'قطة', letters: [], rewardCoins: 10, difficulty: 'easy', language: 'ar', isActive: true},
  {id: 'l2', themeId: 'animals', levelNumber: 2, imageUrl: 'dog', correctAnswer: 'كلب', letters: [], rewardCoins: 10, difficulty: 'easy', language: 'ar', isActive: true},
  {id: 'l3', themeId: 'animals', levelNumber: 3, imageUrl: 'cheval', correctAnswer: 'حصان', letters: [], rewardCoins: 20, difficulty: 'medium', language: 'ar', isActive: true},
  // New Animals
  {id: 'l4', themeId: 'animals', levelNumber: 4, imageUrl: 'kats', correctAnswer: 'قط', letters: [], rewardCoins: 10, difficulty: 'easy', language: 'ar', isActive: true},
  {id: 'l5', themeId: 'animals', levelNumber: 5, imageUrl: 'dog', correctAnswer: 'جرو', letters: [], rewardCoins: 15, difficulty: 'medium', language: 'ar', isActive: true},
  {id: 'l6', themeId: 'animals', levelNumber: 6, imageUrl: 'cheval', correctAnswer: 'مهر', letters: [], rewardCoins: 20, difficulty: 'hard', language: 'ar', isActive: true},
  // Cars
  {id: 'c1', themeId: 'cars', levelNumber: 1, imageUrl: 'merce', correctAnswer: 'مرسيدس', letters: [], rewardCoins: 15, difficulty: 'medium', language: 'ar', isActive: true},
  {id: 'c2', themeId: 'cars', levelNumber: 2, imageUrl: 'bmw', correctAnswer: 'بي ام دبليو', letters: [], rewardCoins: 20, difficulty: 'hard', language: 'ar', isActive: true},
  // Flags
  {id: 'f1', themeId: 'flags', levelNumber: 1, imageUrl: 'tunisia', correctAnswer: 'تونس', letters: [], rewardCoins: 10, difficulty: 'easy', language: 'ar', isActive: true},
  {id: 'f2', themeId: 'flags', levelNumber: 2, imageUrl: 'france', correctAnswer: 'فرنسا', letters: [], rewardCoins: 10, difficulty: 'easy', language: 'ar', isActive: true},
];

export async function getLevels(themeId?: string): Promise<Level[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    let levels: Level[] = json != null ? JSON.parse(json) : [];

    // Filter out invalid levels (missing core data) to prevent crashes
    levels = levels.filter(l => l && l.correctAnswer && (l.imageUrl || l.imageKey));

    if (levels.length === 0) {
        levels = SEED_LEVELS;
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(levels));
    }

    if (themeId) {
      return levels.filter(l => l.themeId === themeId).sort((a, b) => a.levelNumber - b.levelNumber);
    }
    return levels.sort((a, b) => {
      if (a.themeId !== b.themeId) {return a.themeId.localeCompare(b.themeId);}
      return a.levelNumber - b.levelNumber;
    });
  } catch (e) {
    console.error('Failed to load local levels', e);
    return [];
  }
}

export async function checkLevelExists(themeId: string, levelNumber: number, excludeId?: string): Promise<boolean> {
  if (!themeId) {return false;}
  const levels = await getLevels(themeId);
  return levels.some(l => l.levelNumber === levelNumber && l.id !== excludeId);
}

export async function addLevel(level: Omit<Level, 'id'>) {
  const levels = await getLevels(); // Get all levels
  const newLevel = {...level, id: uuidv4(), createdAt: new Date().toISOString()};
  levels.push(newLevel);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(levels));
  return newLevel.id;
}

export async function updateLevel(id: string, data: Partial<Level>) {
  const levels = await getLevels();
  const index = levels.findIndex(l => l.id === id);
  if (index !== -1) {
    levels[index] = {...levels[index], ...data};
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(levels));
  }
}

export async function deleteLevel(id: string) {
  const levels = await getLevels();
  const filtered = levels.filter(l => l.id !== id);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}
