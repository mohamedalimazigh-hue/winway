import React from 'react';
import {TouchableOpacity, Text, StyleSheet, ViewStyle, TextStyle} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';

type Props = {
  title: string
  onPress: () => void
  style?: ViewStyle | ViewStyle[]
  textStyle?: TextStyle
  disabled?: boolean
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'outline'
  size?: 'small' | 'medium' | 'large'
}

export function Button({title, onPress, style, textStyle, disabled, variant = 'primary', size = 'medium'}: Props) {
  const colors: readonly [string, string, ...string[]] =
    variant === 'danger' ? ['#ef4444', '#dc2626'] :
    variant === 'success' ? ['#22c55e', '#16a34a'] :
    variant === 'secondary' ? ['#64748b', '#475569'] :
    variant === 'outline' ? ['transparent', 'transparent'] :
    ['#3b82f6', '#2563eb']; // primary

  const paddingVertical = size === 'small' ? 8 : size === 'large' ? 18 : 14;
  const paddingHorizontal = size === 'small' ? 12 : size === 'large' ? 24 : 20;
  const fontSize = size === 'small' ? 14 : size === 'large' ? 18 : 16;
  
  const borderStyle = variant === 'outline' ? {borderWidth: 1, borderColor: '#334155'} : {};
  const defaultTextColor = variant === 'outline' ? '#334155' : '#fff';

  return (
    <TouchableOpacity onPress={onPress} disabled={disabled} style={[style, disabled && styles.disabled]}>
      <LinearGradient colors={colors} style={[styles.grad, borderStyle, {paddingVertical, paddingHorizontal}]} start={{x: 0, y: 0}} end={{x: 1, y: 1}}>
        <Text style={[styles.txt, {fontSize, color: defaultTextColor}, textStyle]}>{title}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  grad: {paddingVertical: 14, paddingHorizontal: 20, borderRadius: 12, alignItems: 'center', shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.25, shadowRadius: 3.84, elevation: 5},
  txt: {color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.5},
  disabled: {opacity: 0.6},
});
