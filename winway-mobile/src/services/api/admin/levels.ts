import {apiFetch} from '../client';

export type Level = {
  id: string;
  themeId: string;
  levelNumber: number;
  imageUrl: string;
  imageKey?: string;
  correctAnswer: string;
  letters: string[];
  rewardCoins: number;
  difficulty: 'easy' | 'medium' | 'hard';
  language: 'ar' | 'fr';
  isActive: boolean;
  createdAt?: any;
}

export async function getLevels(themeId?: string): Promise<Level[]> {
  const rows = await apiFetch(`/image-word/levels${themeId ? `?themeId=${encodeURIComponent(themeId)}` : ''}`, {method: 'GET'});
  return rows.map((r: any) => ({
    id: r.id,
    themeId: r.theme_id,
    levelNumber: r.level_number,
    imageUrl: r.image_url || '',
    imageKey: r.image_key || undefined,
    correctAnswer: r.correct_answer,
    letters: typeof r.letters === 'string' ? r.letters.split(',') : r.letters,
    rewardCoins: r.reward_coins || 10,
    difficulty: r.difficulty || 'easy',
    language: (r.language || 'ar'),
    isActive: r.is_active ?? true,
  }));
}

export async function checkLevelExists(themeId: string, levelNumber: number, excludeId?: string): Promise<boolean> {
  const levels = await getLevels(themeId);
  return levels.some(l => l.levelNumber === levelNumber && l.id !== excludeId);
}

export async function addLevel(level: Omit<Level, 'id'>) {
  const row = await apiFetch('/image-word/levels', {
    method: 'POST',
    body: JSON.stringify({
      theme_id: level.themeId,
      level_number: level.levelNumber,
      image_key: level.imageKey,
      image_url: level.imageUrl,
      correct_answer: level.correctAnswer,
      letters: Array.isArray(level.letters) ? level.letters.join(',') : level.letters,
      reward_coins: level.rewardCoins,
      difficulty: level.difficulty,
      language: level.language,
      is_active: level.isActive,
    }),
  });
  return row.id;
}

export async function updateLevel(id: string, data: Partial<Level>) {
  await apiFetch(`/image-word/levels/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      theme_id: data.themeId,
      level_number: data.levelNumber,
      image_key: data.imageKey,
      image_url: data.imageUrl,
      correct_answer: data.correctAnswer,
      letters: data.letters ? data.letters.join(',') : undefined,
      reward_coins: data.rewardCoins,
      difficulty: data.difficulty,
      language: data.language,
      is_active: data.isActive,
    }),
  });
}

export async function deleteLevel(id: string) {
  await apiFetch(`/image-word/levels/${id}`, {method: 'DELETE'});
}
