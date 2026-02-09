import AsyncStorage from '@react-native-async-storage/async-storage';
import {v4 as uuidv4} from 'uuid';

export type Theme = {
  id: string;
  title: {ar: string; fr: string; en?: string; [key: string]: string | undefined};
  icon: string;
  imageUrl?: string;
  imageKey?: string; // New field for local/server asset mapping
  isActive: boolean;
  isPremium?: boolean;
  sortOrder?: number;
  language?: string; // If specific to a language
}

const STORAGE_KEY = 'LOCAL_THEMES';

const SEED_THEMES: Theme[] = [
  {id: 'animals', title: {ar: 'حيوانات', fr: 'Animaux', en: 'Animals'}, icon: '🐶', isActive: true, sortOrder: 1, language: 'ar'},
  {id: 'cars', title: {ar: 'سيارات', fr: 'Voitures', en: 'Cars'}, icon: '🚗', isActive: true, sortOrder: 2, language: 'ar'},
  {id: 'flags', title: {ar: 'أعلام', fr: 'Drapeaux', en: 'Flags'}, icon: '🌍', isActive: true, sortOrder: 3, language: 'ar'},
];

export async function getThemes(): Promise<Theme[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    let themes: Theme[] = json != null ? JSON.parse(json) : [];

    if (themes.length === 0) {
        // Seed initial data if empty
        themes = SEED_THEMES;
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(themes));
    }
    return themes;
  } catch (e) {
    console.error('Failed to load local themes', e);
    return [];
  }
}

export async function getThemeByTitleAr(titleAr: string): Promise<Theme | null> {
  const themes = await getThemes();
  return themes.find(t => t.title.ar === titleAr) || null;
}

export async function addTheme(theme: Omit<Theme, 'id'>): Promise<string> {
  const themes = await getThemes();
  const newTheme = {...theme, id: uuidv4()};
  themes.push(newTheme);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(themes));
  return newTheme.id;
}

export async function updateTheme(id: string, data: Partial<Theme>): Promise<void> {
  const themes = await getThemes();
  const index = themes.findIndex(t => t.id === id);
  if (index !== -1) {
    themes[index] = {...themes[index], ...data};
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(themes));
  }
}

export async function deleteTheme(id: string): Promise<void> {
  const themes = await getThemes();
  const filtered = themes.filter(t => t.id !== id);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}
