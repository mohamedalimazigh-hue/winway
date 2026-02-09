import React from 'react';
import {Text as RNText, TextProps as RNTP, StyleSheet} from 'react-native';

export function Text({style, ...props}: RNTP) {
  return <RNText style={[styles.default, style]} {...props} />;
}

const styles = StyleSheet.create({
  default: {color: '#1f2937', fontSize: 16},
});
