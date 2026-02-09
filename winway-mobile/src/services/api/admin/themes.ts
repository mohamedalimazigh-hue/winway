import {apiFetch} from '../client';

export type Theme = {
  id: string;
  title: {ar: string; fr: string; en?: string; [key: string]: string | undefined};
  icon: string;
  imageUrl?: string;
  imageKey?: string;
  isActive: boolean;
  isPremium?: boolean;
  sortOrder?: number;
  language?: string;
}

export async function getThemes(): Promise<Theme[]> {
  const rows = await apiFetch('/image-word/themes', {method: 'GET'});
  return rows.map((r: any) => ({
    id: r.id,
    title: { [r.language || 'en']: r.name, ar: r.language === 'ar' ? r.name : '', fr: r.language === 'fr' ? r.name : '' },
    icon: '🖼️',
    imageUrl: r.image_url || undefined,
    imageKey: r.image_key || undefined,
    isActive: true,
    isPremium: !!r.is_premium,
    sortOrder: r.sort_order || 0,
    language: r.language || 'en',
  }));
}

export async function addTheme(theme: Omit<Theme, 'id'>): Promise<string> {
  const lang = theme.language || 'en';
  const name = theme.title[lang] || theme.title.ar || theme.title.fr || '';
  const row = await apiFetch('/image-word/themes', {
    method: 'POST',
    body: JSON.stringify({
      language: theme.language || 'en',
      name,
      image_key: theme.imageKey,
      image_url: theme.imageUrl,
      sort_order: theme.sortOrder || 0,
      is_premium: !!theme.isPremium,
    }),
  });
  return row.id;
}

export async function updateTheme(id: string, data: Partial<Theme>): Promise<void> {
  const lang = data.language || 'en';
  const name = data.title ? (data.title[lang] || data.title.ar || data.title.fr || '') : undefined;
  await apiFetch(`/image-word/themes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      language: data.language,
      name,
      image_key: data.imageKey,
      image_url: data.imageUrl,
      sort_order: data.sortOrder,
      is_premium: data.isPremium,
    }),
  });
}

export async function deleteTheme(id: string): Promise<void> {
  await apiFetch(`/image-word/themes/${id}`, {method: 'DELETE'});
}
