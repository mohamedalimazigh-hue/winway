import AsyncStorage from '@react-native-async-storage/async-storage';
import {v4 as uuidv4} from 'uuid';

export type MemoryLevel = {
  id: string;
  pairsCount: number; // Number of pairs (e.g., 6 pairs = 12 cards)
  timeLimit: number; // Seconds
  reward: number; // Coins
  theme: 'animals' | 'fruits' | 'sports' | 'objects' | 'flags' | 'delice';
  order: number;
  isActive: boolean;
}

const STORAGE_KEY = 'LOCAL_MEMORY_LEVELS';

// Helper to get icons based on theme
export const MEMORY_THEMES = {
  fruits: ['🍎', '🍌', '🍇', '🍉', '🍓', '🍒', '🍑', '🍍', '🥥', '🥝', '🥭', '🥑', '🍐', '🍋', '🍊'],
  animals: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵'],
  sports: ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🎱', '🏓', '🏸', '🥊', '⛳', '⛸️', '🎣'],
  objects: ['⌚', '📱', '💻', '⌨️', '🖥️', '🖨️', '🖱️', '🖲️', '🕹️', '🗜️', '💽', '💾', '💿', '📷', '📹'],
  flags: ['🇹🇳', '🇩🇿', '🇲🇦', '🇪🇬', '🇸🇦', '🇦🇪', '🇶🇦', '🇰🇼', '🇵🇸', '🇯🇴', '🇱🇧', '🇮🇶', '🇴🇲', '🇧🇭', '🇸🇾'],
  delice: [
    require('@assets/images/delice/aro.webp'),
    require('@assets/images/delice/danao_abricot.png'),
    require('@assets/images/delice/delice_a_boire.png'),
    require('@assets/images/delice/lenature_2.png'),
    require('@assets/images/delice/mamzouj.png'),
  ],
};

// Generate 50 Levels
const THEME_KEYS = Object.keys(MEMORY_THEMES) as Array<keyof typeof MEMORY_THEMES>;

const SEED_LEVELS: MemoryLevel[] = Array.from({length: 50}, (_, i) => {
    const levelNum = i + 1;
    let pairs = 4;
    let time = 30;

    // Difficulty Progression
    if (levelNum <= 10) {
        pairs = 6 + Math.floor((levelNum - 1) / 3); // Starts at 6 pairs (12 cards)
        time = 40 + (pairs - 6) * 5;
    } else if (levelNum <= 20) {
        pairs = 8 + Math.floor((levelNum - 11) / 2); // 8 to 12
        time = 50 + (pairs - 8) * 5;
    } else if (levelNum <= 30) {
        pairs = 8 + Math.floor((levelNum - 21) / 2); // 8 to 12
        time = 50 + (pairs - 8) * 4; // Tighter time
    } else if (levelNum <= 40) {
        pairs = 10 + Math.floor((levelNum - 31) / 3); // 10 to 13
        time = 60 + (pairs - 10) * 3;
    } else {
        pairs = 12; // Max convenient for mobile grid
        time = 60 - (levelNum - 41); // Time decreases!
    }

    // Cap pairs to 15 (30 cards) max to fit screen, though 12 (24 cards) is safer
    if (pairs > 12) {pairs = 12;}

    return {
        id: `mem_lvl_${levelNum}`,
        order: levelNum,
        pairsCount: pairs,
        timeLimit: Math.max(20, time),
        reward: 10 + Math.floor(levelNum / 5) * 5, // Reward increases every 5 levels
        theme: THEME_KEYS[i % THEME_KEYS.length],
        isActive: true,
    };
});

export async function getMemoryLevels(): Promise<MemoryLevel[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    let levels: MemoryLevel[] = json != null ? JSON.parse(json) : [];

    if (levels.length === 0 || (levels.length > 0 && levels[0].pairsCount < 6)) {
        levels = SEED_LEVELS;
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(levels));
    }
    return levels.sort((a, b) => a.order - b.order);
  } catch (e) {
    console.error('Failed to load memory levels', e);
    return [];
  }
}

export async function addMemoryLevel(level: Omit<MemoryLevel, 'id'>) {
  const levels = await getMemoryLevels();
  const newLevel = {...level, id: uuidv4()};
  levels.push(newLevel);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(levels));
  return newLevel.id;
}

export async function updateMemoryLevel(id: string, data: Partial<MemoryLevel>) {
  const levels = await getMemoryLevels();
  const index = levels.findIndex(l => l.id === id);
  if (index !== -1) {
    levels[index] = {...levels[index], ...data};
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(levels));
  }
}

export async function deleteMemoryLevel(id: string) {
  const levels = await getMemoryLevels();
  const filtered = levels.filter(l => l.id !== id);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}
