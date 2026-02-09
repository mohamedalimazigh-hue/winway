import {MockAds} from './MockAds';

let rewarded: any = null;

function getGMA() {
  try {
    return require('react-native-google-mobile-ads');
  } catch {
    return MockAds;
  }
}

export function loadRewarded() {
  try {
    const gma = getGMA();
    if (gma === MockAds) {return;} // Skip loading in mock mode

    rewarded = gma.RewardedAd.createForAdRequest(gma.TestIds.REWARDED);
    rewarded.load();
  } catch {
    rewarded = null;
  }
}

export function showRewarded(): Promise<boolean> {
  return new Promise(resolve => {
    try {
      const gma = getGMA();
      if (gma === MockAds) {
        // In Expo Go, simulate success instantly for testing
        console.log('Simulating rewarded ad success (Expo Go)');
        return resolve(true);
      }

      if (!rewarded) {return resolve(false);}

      const onEarn = rewarded.addAdEventListener(gma.RewardedAdEventType.EARNED_REWARD, () => resolve(true));
      const onClosed = rewarded.addAdEventListener(gma.AdEventType.CLOSED, () => {
        try { onEarn(); } catch {}
        try { onClosed(); } catch {}
        rewarded = gma.RewardedAd.createForAdRequest(gma.TestIds.REWARDED);
        resolve(false);
      });
      rewarded.show().catch(() => resolve(false));
    } catch {
      resolve(false);
    }
  });
}
