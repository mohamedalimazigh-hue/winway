import {ImageSourcePropType} from 'react-native';

// Base URL for production (CDN or Server)
const ASSETS_BASE_URL = 'https://cdn.winway.com/images/';

// Mapping of image keys to local require statements
// Add new images here as they are added to src/assets/images
export const LOCAL_IMAGES: Record<string, ImageSourcePropType> = {
  'danao_bottle': require('../assets/images/danao.jpg'),
  'car': require('../assets/images/car.jpg'),
  'bmw': require('../assets/images/bmw.jpg'),
  'cheval': require('../assets/images/cheval.jpg'),
  'dog': require('../assets/images/dog.jpg'),
  'kats': require('../assets/images/kats.jpg'),
  'merce': require('../assets/images/merce.jpg'),
  'volk': require('../assets/images/volk.webp'),
  'tunisia': require('../assets/images/tunisia.png'),
  'france': require('../assets/images/france.png'),
  'spain': { uri: 'https://flagcdn.com/w320/es.png' },
  // Jalal mascot (single base image mapped to all moods for now)
  'jalal': require('../assets/images/jalel.png'),
  'jalal_happy': require('../assets/images/jalel.png'),
  'jalal_celebrate': require('../assets/images/jalel.png'),
  'jalal_think': require('../assets/images/jalel.png'),
  'jalal_encourage': require('../assets/images/jalel.png'),
  'jalal_sad': require('../assets/images/jalel.png'),
  'logo': require('../assets/images/logo.png'),
  
  // Delice Products
  'delice_lait': require('../assets/images/delice/lait.png'),
  'delice_yaourt': require('../assets/images/delice/delice_max.png'),
  'delice_danao': require('../assets/images/delice/danao_abricot.png'), // Using banner as placeholder for juice
  'delice_lben': require('../assets/images/delice/lben.png'),
  'delice_raieb': require('../assets/images/delice/raieb_1.png'),
  'delice_boire': require('../assets/images/delice/delice_a_boire.png'),
  
  // Extra Delice for Memory Game & Others
  'delice_max_fruits': require('../assets/images/delice/max1.png'),
  'delice_max_vanille': require('../assets/images/delice/max2.png'),
  'delice_delisso': require('../assets/images/delice/lait1.png'),
  'delice_mamzouj': require('../assets/images/delice/mamzouj.png'),
  'delice_yaourt_6194043001651': require('../assets/images/delice/yaourt_pot.jpg'),
  'delice_boire_panache': require('../assets/images/delice/delicepanache.png'),
  'delice_layer_3': require('../assets/images/delice/layer_3.png'),
  'delice_ananas': require('../assets/images/delice/ananas.png'),
  'delice_aro_vanille': require('../assets/images/delice/aro.webp'),
  'delice_cerise_1': require('../assets/images/delice/cerise_1.png'),
  'delice_cerise': require('../assets/images/delice/cerise.png'),
  'delice_lait_delisso_fraise': require('../assets/images/delice/lait3.webp'),
  'delice_lait_delisso_mounet': require('../assets/images/delice/lait2.png'),
  'delice_lben_webp': require('../assets/images/delice/lben.webp'),
  'delice_lenature': require('../assets/images/delice/lenature_2.png'),
  'delice_peche_1': require('../assets/images/delice/peche_1.png'),
  'delice_peche': require('../assets/images/delice/peche.png'),
};

export type ImageKey = keyof typeof LOCAL_IMAGES;

/**
 * Get the image source based on the environment.
 * In DEV, returns the local require.
 * In PROD, returns a URI object pointing to the CDN.
 */
export function getImageSource(imageKey?: string | null): ImageSourcePropType | undefined {
  if (!imageKey) {return undefined;}

  // Check if it's a raw URL (legacy support)
  if (imageKey.startsWith('http') || imageKey.startsWith('file://')) {
      return { uri: imageKey };
  }

  // Always check local images first (Bundled assets)
  const local = LOCAL_IMAGES[imageKey];
  if (local) { return local; }

  if (__DEV__) {
    console.warn(`Local image key not found: ${imageKey}`);
    return undefined; // Or a placeholder
  }

  // Production fallback for dynamic keys not in registry
  return { uri: `${ASSETS_BASE_URL}${imageKey}.png` };
}

/**
 * Get a list of available image keys for the Admin UI
 */
export function getAvailableImages() {
    return Object.keys(LOCAL_IMAGES);
}
