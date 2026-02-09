// Similar to imageRegistry but for audio
const AUDIO_BASE_URL = 'https://cdn.winway.com/audio/';

export const LOCAL_AUDIO: Record<string, any> = {
  'song1': require('../assets/audio/song1.mp3'),
  'song2': require('../assets/audio/song2.mp3'),
};

export type AudioKey = keyof typeof LOCAL_AUDIO;

export function getAudioSource(key?: string | null): any | undefined {
  if (!key) {return undefined;}

  // Check if it's a raw URL
  if (key.startsWith('http') || key.startsWith('file://')) {
      return { uri: key };
  }

  if (__DEV__) {
    const local = LOCAL_AUDIO[key];
    if (local) {return local;}
    console.warn(`Local audio key not found: ${key}`);
    return undefined;
  }

  // Production
  return { uri: `${AUDIO_BASE_URL}${key}.mp3` };
}

export function getAvailableAudio() {
    return Object.keys(LOCAL_AUDIO);
}
