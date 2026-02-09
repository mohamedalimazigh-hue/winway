import AsyncStorage from '@react-native-async-storage/async-storage';

export const PUZZLE_STORAGE_KEY = 'LOCAL_PUZZLE_LEVELS';

export type PuzzleLevel = {
  id: string;
  theme: string; // 'cars', 'flags', 'landmarks', 'cartoons', 'educational'
  imageKey: string; // Key in imageRegistry or URL
  gridSize: number; // 3 means 3x3, 4 means 4x4
  timeLimit: number; // seconds
  rewardCoins: number;
  isActive: boolean;
  order: number;
};

// Seed Data
const SEED_LEVELS: PuzzleLevel[] = [
  // Level 1: 3x3 (Easy) - Animal
  {
    id: 'puz_1',
    theme: 'animals',
    imageKey: 'cheval', // From imageRegistry
    gridSize: 3,
    timeLimit: 60,
    rewardCoins: 50,
    isActive: true,
    order: 1
  },
  // Level 2: 3x3 (Easy) - Flag
  {
    id: 'puz_2',
    theme: 'flags',
    imageKey: 'tunisia',
    gridSize: 3,
    timeLimit: 60,
    rewardCoins: 50,
    isActive: true,
    order: 2
  },
  // Level 3: 4x4 (Medium) - Car
  {
    id: 'puz_3',
    theme: 'cars',
    imageKey: 'bmw',
    gridSize: 4,
    timeLimit: 90,
    rewardCoins: 100,
    isActive: true,
    order: 3
  },
  // Level 4: 4x4 (Medium) - Landmark
  {
    id: 'puz_4',
    theme: 'landmarks',
    imageKey: 'france', // Using france flag as placeholder or france image if available
    gridSize: 4,
    timeLimit: 80,
    rewardCoins: 100,
    isActive: true,
    order: 4
  },
   // Level 5: 5x5 (Hard)
   {
    id: 'puz_5',
    theme: 'animals',
    imageKey: 'dog',
    gridSize: 5,
    timeLimit: 120,
    rewardCoins: 150,
    isActive: true,
    order: 5
  },
];

export async function getPuzzleLevels(): Promise<PuzzleLevel[]> {
  try {
    const json = await AsyncStorage.getItem(PUZZLE_STORAGE_KEY);
    if (json) {
      return JSON.parse(json);
    }
    // Initialize with seed
    await AsyncStorage.setItem(PUZZLE_STORAGE_KEY, JSON.stringify(SEED_LEVELS));
    return SEED_LEVELS;
  } catch (e) {
    console.error('Failed to load puzzle levels', e);
    return [];
  }
}

export async function savePuzzleLevel(level: PuzzleLevel): Promise<void> {
  const levels = await getPuzzleLevels();
  const index = levels.findIndex(l => l.id === level.id);
  if (index >= 0) {
    levels[index] = level;
  } else {
    levels.push(level);
  }
  await AsyncStorage.setItem(PUZZLE_STORAGE_KEY, JSON.stringify(levels));
}

export async function deletePuzzleLevel(id: string): Promise<void> {
  const levels = await getPuzzleLevels();
  const filtered = levels.filter(l => l.id !== id);
  await AsyncStorage.setItem(PUZZLE_STORAGE_KEY, JSON.stringify(filtered));
}

export const PUZZLE_THEMES = [
  { id: 'animals', title: { ar: 'حيوانات', fr: 'Animaux', en: 'Animals' } },
  { id: 'cars', title: { ar: 'سيارات', fr: 'Voitures', en: 'Cars' } },
  { id: 'flags', title: { ar: 'أعلام', fr: 'Drapeaux', en: 'Flags' } },
  { id: 'landmarks', title: { ar: 'معالم', fr: 'Monuments', en: 'Landmarks' } },
  { id: 'cartoons', title: { ar: 'كرتون', fr: 'Dessins Animés', en: 'Cartoons' } },
  { id: 'educational', title: { ar: 'تعليمي', fr: 'Éducatif', en: 'Educational' } },
];
