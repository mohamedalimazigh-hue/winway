export interface MissionConfig {
    id: string;
    title: string;
    target: number;
    type: 'level' | 'stars' | 'score'; 
    icon: string;
}

export interface GameSettings {
    memoryGameTime: number;
    puzzleGameTime: number;
    movesReward: number;
    maxLives: number;
    lifeRegenMinutes: number;
}

export const DEFAULT_MISSIONS: MissionConfig[] = [
    {
        id: '1',
        title: 'الوصول للمستوى 5',
        target: 5,
        type: 'level',
        icon: 'flag'
    },
    {
        id: '2',
        title: 'الوصول للمستوى 10',
        target: 10,
        type: 'level',
        icon: 'trophy'
    },
    {
        id: '3',
        title: 'جمع 20 نجمة',
        target: 20,
        type: 'stars',
        icon: 'star'
    }
];

export const DEFAULT_SETTINGS: GameSettings = {
    memoryGameTime: 60,
    puzzleGameTime: 60,
    movesReward: 5,
    maxLives: 5,
    lifeRegenMinutes: 30
};
