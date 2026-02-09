import { SERVER_URL } from '../../config';

export type FarmRegion = {
  id: string;
  name: string;
  sort_order: number;
  image_url?: string;
  is_locked: boolean;
};

export type FarmLevel = {
  id: string;
  region_id: string;
  level_number: number;
  type: 'memory' | 'puzzle' | 'quiz' | 'word_image';
  config: any;
  reward_coins: number;
  reward_stars: number;
};

export async function getFarmRegions(): Promise<FarmRegion[]> {
    try {
        const res = await fetch(`${SERVER_URL}/farm/regions`);
        if(!res.ok) throw new Error('Failed to fetch regions');
        return await res.json();
    } catch(e) {
        console.warn(e);
        return [];
    }
}

export async function getFarmLevels(regionId: string): Promise<FarmLevel[]> {
    try {
        const res = await fetch(`${SERVER_URL}/farm/levels?regionId=${regionId}`);
        if(!res.ok) throw new Error('Failed to fetch levels');
        const items = await res.json();
        return items.map((l: any) => {
            const cfg = l.config || {};
            if (l.type === 'quiz' && !cfg.options && cfg.ooptions) {
                cfg.options = cfg.ooptions;
            }
            return {...l, config: cfg};
        });
    } catch(e) {
        console.warn(e);
        return [];
    }
}
