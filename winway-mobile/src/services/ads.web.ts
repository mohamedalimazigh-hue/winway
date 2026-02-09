// Web implementation of Ads service (Mock)
// react-native-google-mobile-ads does not support web.

export function loadRewardedAd() {
    console.log('[Web] AdMob not supported on web. Mocking load.');
}

export function showRewardedAd(): Promise<boolean> {
    console.log('[Web] AdMob not supported on web. Mocking success.');
    return Promise.resolve(true);
}

export function showAdWithCallback(onReward: () => void, onCancel: () => void) {
    console.log('[Web] AdMob not supported on web. Mocking reward.');
    // Simulate watching ad
    setTimeout(() => {
        const userCancelled = false; // Mock scenario
        if (userCancelled) {
            onCancel();
        } else {
            onReward();
        }
    }, 1000);
}
