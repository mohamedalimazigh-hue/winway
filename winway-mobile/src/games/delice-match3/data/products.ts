export type ProductType = 
    | 'delice_lait' 
    | 'delice_yaourt' 
    | 'delice_danao' 
    | 'delice_lben' 
    | 'delice_raieb' 
    | 'delice_boire'
    | 'delice_max_fruits'
    | 'delice_max_vanille'
    | 'delice_delisso'
    | 'delice_mamzouj'
    | 'delice_yaourt_pot'
    | 'delice_boire_panache'
    | 'delice_layer_3'
    | 'delice_ananas'
    | 'delice_aro_vanille'
    | 'delice_cerise_1'
    | 'delice_cerise'
    | 'delice_lait_delisso_fraise'
    | 'delice_lait_delisso_mounet'
    | 'delice_lben_webp'
    | 'delice_lenature'
    | 'delice_peche_1'
    | 'delice_peche';

export interface Product {
    id: ProductType;
    name: string;
    imageKey: string;
    color: string;
}

export const PRODUCTS: Product[] = [
    { id: 'delice_lait', name: 'Lait', imageKey: 'delice_lait', color: '#3b82f6' },
    { id: 'delice_yaourt', name: 'Yaourt', imageKey: 'delice_yaourt', color: '#ec4899' },
    { id: 'delice_danao', name: 'Danao', imageKey: 'delice_danao', color: '#f97316' },
    { id: 'delice_lben', name: 'Lben', imageKey: 'delice_lben', color: '#10b981' },
    { id: 'delice_raieb', name: 'Raieb', imageKey: 'delice_raieb', color: '#6366f1' },
    { id: 'delice_boire', name: 'À Boire', imageKey: 'delice_boire', color: '#8b5cf6' },
    { id: 'delice_max_fruits', name: 'Max Fruits', imageKey: 'delice_max_fruits', color: '#ec4899' },
    { id: 'delice_max_vanille', name: 'Max Vanille', imageKey: 'delice_max_vanille', color: '#fcd34d' },
    { id: 'delice_delisso', name: 'Delisso', imageKey: 'delice_delisso', color: '#fbbf24' },
    { id: 'delice_mamzouj', name: 'Mamzouj', imageKey: 'delice_mamzouj', color: '#a855f7' },
    { id: 'delice_yaourt_pot', name: 'Yaourt Pot', imageKey: 'delice_yaourt_6194043001651', color: '#3b82f6' },
    { id: 'delice_boire_panache', name: 'Boire Panache', imageKey: 'delice_boire_panache', color: '#22c55e' },
    { id: 'delice_layer_3', name: 'Layer 3', imageKey: 'delice_layer_3', color: '#6366f1' },
    { id: 'delice_ananas', name: 'Ananas', imageKey: 'delice_ananas', color: '#facc15' },
    { id: 'delice_aro_vanille', name: 'Aro Vanille', imageKey: 'delice_aro_vanille', color: '#fde047' },
    { id: 'delice_cerise_1', name: 'Cerise 1', imageKey: 'delice_cerise_1', color: '#ef4444' },
    { id: 'delice_cerise', name: 'Cerise', imageKey: 'delice_cerise', color: '#dc2626' },
    { id: 'delice_lait_delisso_fraise', name: 'Delisso Fraise', imageKey: 'delice_lait_delisso_fraise', color: '#f43f5e' },
    { id: 'delice_lait_delisso_mounet', name: 'Delisso Mounet', imageKey: 'delice_lait_delisso_mounet', color: '#0ea5e9' },
    { id: 'delice_lben_webp', name: 'Lben Webp', imageKey: 'delice_lben_webp', color: '#10b981' },
    { id: 'delice_lenature', name: 'Le Nature', imageKey: 'delice_lenature', color: '#06b6d4' },
    { id: 'delice_peche_1', name: 'Peche 1', imageKey: 'delice_peche_1', color: '#f97316' },
    { id: 'delice_peche', name: 'Peche', imageKey: 'delice_peche', color: '#ea580c' },
];
