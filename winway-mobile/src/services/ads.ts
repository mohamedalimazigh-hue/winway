let rewarded: any = null;

function getGMA(): any | null {
  try {
    return require('react-native-google-mobile-ads');
  } catch {
    return null;
  }
}

export function loadRewardedAd() {
  const gma = getGMA();
  if (!gma) {
    rewarded = null;
    return;
  }
  if (!rewarded) {
    rewarded = gma.RewardedAd.createForAdRequest(gma.TestIds.REWARDED);
  }
  try {
    rewarded.load();
  } catch {}
}

export function showRewardedAd(): Promise<boolean> {
  return new Promise((resolve) => {
    const gma = getGMA();
    if (!gma) {
      setTimeout(() => resolve(true), 300);
      return;
    }
    if (!rewarded) {
      rewarded = gma.RewardedAd.createForAdRequest(gma.TestIds.REWARDED);
      try { rewarded.load(); } catch {}
    }
    let earned = false;
    const offEarn = rewarded.addAdEventListener(gma.RewardedAdEventType.EARNED_REWARD, () => {
      earned = true;
      resolve(true);
    });
    const offClosed = rewarded.addAdEventListener(gma.AdEventType.CLOSED, () => {
      try { offEarn(); } catch {}
      try { offClosed(); } catch {}
      rewarded = gma.RewardedAd.createForAdRequest(gma.TestIds.REWARDED);
      try { rewarded.load(); } catch {}
      if (!earned) {resolve(false);}
    });
    try {
      rewarded.show().catch(() => resolve(false));
    } catch {
      resolve(false);
    }
  });
}

export function showAdWithCallback(onReward: () => void, onCancel: () => void) {
  const gma = getGMA();
  if (!gma) {
    setTimeout(() => onReward(), 300);
    return;
  }
  if (!rewarded) {
    rewarded = gma.RewardedAd.createForAdRequest(gma.TestIds.REWARDED);
    try { rewarded.load(); } catch {}
  }
  let earned = false;
  const offEarn = rewarded.addAdEventListener(gma.RewardedAdEventType.EARNED_REWARD, () => {
    earned = true;
    onReward();
  });
  const offClosed = rewarded.addAdEventListener(gma.AdEventType.CLOSED, () => {
    try { offEarn(); } catch {}
    try { offClosed(); } catch {}
    rewarded = gma.RewardedAd.createForAdRequest(gma.TestIds.REWARDED);
    try { rewarded.load(); } catch {}
    if (!earned) {onCancel();}
  });
  try {
    rewarded.show().catch(() => onCancel());
  } catch {
    onCancel();
  }
}
