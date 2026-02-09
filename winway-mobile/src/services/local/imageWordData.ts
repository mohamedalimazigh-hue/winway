// Mock Data Structure for Image Word Game

export type Level = {
  id: string;
  imageUrl: string;
  answer: string; // The correct word
  coins: number;
  difficulty: 'easy' | 'medium' | 'hard';
  active: boolean;
};

export type Theme = {
  id: string;
  title: {ar: string; fr: string};
  icon: string; // Emoji or Image URL
  levels: Level[];
};

export const MOCK_THEMES: Theme[] = [
  {
    id: 'animals',
    title: {ar: 'حيوانات', fr: 'Animaux'},
    icon: '🐶',
    levels: [
      {id: 'l1', imageUrl: 'kats', answer: 'قطة', coins: 10, difficulty: 'easy', active: true},
      {id: 'l2', imageUrl: 'dog', answer: 'كلب', coins: 10, difficulty: 'easy', active: true},
      {id: 'l3', imageUrl: 'cheval', answer: 'حصان', coins: 20, difficulty: 'medium', active: true},
    ],
  },
  {
    id: 'cars',
    title: {ar: 'سيارات', fr: 'Voitures'},
    icon: '🚗',
    levels: [
      {id: 'c1', imageUrl: 'merce', answer: 'مرسيدس', coins: 15, difficulty: 'medium', active: true},
      {id: 'c2', imageUrl: 'bmw', answer: 'بي ام دبليو', coins: 20, difficulty: 'hard', active: true},
    ],
  },
  {
    id: 'flags',
    title: {ar: 'أعلام', fr: 'Drapeaux'},
    icon: '🌍',
    levels: [
      {id: 'f1', imageUrl: 'tunisia', answer: 'تونس', coins: 10, difficulty: 'easy', active: true},
      {id: 'f2', imageUrl: 'france', answer: 'فرنسا', coins: 10, difficulty: 'easy', active: true},
    ],
  },
];

// Helper to get all themes
export function getThemes(): Theme[] {
  return MOCK_THEMES;
}

// Helper to get a specific theme
export function getTheme(id: string): Theme | undefined {
  return MOCK_THEMES.find(t => t.id === id);
}
