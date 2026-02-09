import { ProductType } from './products';

export type LevelCategory = 'juice' | 'dairy' | 'cheese' | 'water' | 'dessert' | 'yogurt';

export interface LevelConfig {
    id: number;
    category: LevelCategory;
    targetType: 'score' | 'collect';
    targetValue?: number;
    targetProduct?: ProductType;
    moves: number;
    gridSize: number;
    availableProducts: ProductType[];
    stars?: { 1: number; 2: number; 3: number };
}

// Generate 100 levels (25 per category)
export const LEVELS: LevelConfig[] = [];

const CATEGORIES: { type: LevelCategory; products: ProductType[] }[] = [
    { type: 'juice', products: ['delice_boire', 'delice_danao', 'delice_boire_panache', 'delice_max_fruits', 'delice_ananas', 'delice_peche'] },
    { type: 'dairy', products: ['delice_lait', 'delice_yaourt', 'delice_lben', 'delice_raieb', 'delice_delisso', 'delice_mamzouj'] },
    { type: 'cheese', products: ['delice_lait_delisso_mounet', 'delice_yaourt_pot', 'delice_layer_3', 'delice_aro_vanille', 'delice_cerise'] },
    { type: 'water', products: ['delice_lait', 'delice_lenature', 'delice_lben_webp', 'delice_max_vanille', 'delice_peche_1'] },
    { type: 'dessert', products: ['delice_delisso', 'delice_mamzouj', 'delice_yaourt_pot', 'delice_layer_3', 'delice_aro_vanille', 'delice_cerise'] },
    { type: 'yogurt', products: ['delice_yaourt', 'delice_lben', 'delice_raieb', 'delice_lben_webp', 'delice_lenature', 'delice_peche'] }
];

let levelIdCounter = 1;

CATEGORIES.forEach((cat) => {
    // Generate 50 levels per category
    for (let i = 1; i <= 50; i++) {
        const difficultyMultiplier = Math.ceil(i / 10); // Increases every 10 levels
        const isScoreLevel = i % 2 !== 0; // Alternate between score and collect
        
        LEVELS.push({
            id: levelIdCounter++,
            category: cat.type,
            targetType: isScoreLevel ? 'score' : 'collect',
            targetValue: isScoreLevel ? 1000 * difficultyMultiplier : 5 + difficultyMultiplier * 2,
            targetProduct: !isScoreLevel ? cat.products[Math.floor(Math.random() * cat.products.length)] : undefined,
            moves: 15 + difficultyMultiplier + (i > 30 ? 5 : 0),
            gridSize: i > 40 ? 8 : (i > 20 ? 7 : 6),
            availableProducts: cat.products,
            stars: {
                1: 1000 * difficultyMultiplier,
                2: 2000 * difficultyMultiplier,
                3: 3000 * difficultyMultiplier
            }
        });
    }
});
