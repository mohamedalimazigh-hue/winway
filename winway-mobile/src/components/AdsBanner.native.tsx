import React from 'react';
import {View} from 'react-native';

export function AdsBanner() {
  let gma: any;
  let isExpoGo = false;
  try {
    const Constants = require('expo-constants').default;
    isExpoGo = Constants?.appOwnership === 'expo';
  } catch {}
  if (!isExpoGo) {
    try {
      gma = require('react-native-google-mobile-ads');
    } catch {
      gma = null;
    }
  } else {
    gma = null;
  }

  if (!gma || !gma.BannerAd || !gma.TestIds || !gma.BannerAdSize) {
    return null;
  }

  const BannerAd = gma.BannerAd;

  return (
    <View>
      <BannerAd unitId={gma.TestIds.BANNER} size={gma.BannerAdSize.BANNER} />
    </View>
  );
}
