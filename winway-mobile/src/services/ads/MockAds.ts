// Mock service to prevent crashes on Expo Go
export const MockAds = {
  BannerAd: () => null,
  BannerAdSize: {BANNER: 'BANNER'},
  TestIds: {BANNER: 'ca-app-pub-3940256099942544/6300978111', REWARDED: 'ca-app-pub-3940256099942544/5224354917'},
  RewardedAd: {
    createForAdRequest: () => ({
      load: () => {},
      show: () => Promise.resolve(),
      addAdEventListener: () => {},
    }),
  },
  RewardedAdEventType: {EARNED_REWARD: 'EARNED_REWARD'},
  AdEventType: {CLOSED: 'CLOSED'},
};
