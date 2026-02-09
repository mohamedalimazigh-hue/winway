import React, {ReactNode} from 'react';
import {StyleSheet, View, ViewStyle} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {LinearGradient} from 'expo-linear-gradient';

type Props = {children: ReactNode; gradient?: boolean; style?: ViewStyle}

export function Screen({children, gradient = true, style}: Props) {
  if (gradient) {
    return (
      <LinearGradient colors={['#f8fafc', '#e2e8f0']} style={styles.grad}>
        <SafeAreaView style={styles.safe}>
          <View style={[styles.container, style]}>{children}</View>
        </SafeAreaView>
      </LinearGradient>
    );
  }
  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.container, style]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  grad: {flex: 1},
  safe: {flex: 1},
  container: {flex: 1, padding: 16},
});
