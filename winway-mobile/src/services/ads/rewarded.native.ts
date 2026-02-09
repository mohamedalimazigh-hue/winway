let rewarded: any = null;

function isExpoGo(): boolean {
  try {
    const Constants = require('expo-constants').default;
    return Constants?.appOwnership === 'expo';
  } catch {
    return false;
  }
}

export function loadRewarded() {
  if (isExpoGo()) {
    rewarded = null;
    return;
  }
  try {
    const gma = require('react-native-google-mobile-ads');
    rewarded = gma.RewardedAd.createForAdRequest(gma.TestIds.REWARDED);
    rewarded.load();
  } catch {
    rewarded = null;
  }
}

export function showRewarded(): Promise<boolean> {
  return new Promise(resolve => {
    if (isExpoGo()) {
      resolve(true);
      return;
    }
    try {
      if (!rewarded) {return resolve(false);}
      const gma = require('react-native-google-mobile-ads');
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
