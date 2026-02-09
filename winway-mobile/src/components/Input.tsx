import React from 'react';
import {TextInput, StyleSheet, View, Text, ViewStyle, KeyboardTypeOptions, StyleProp, TextStyle} from 'react-native';

type Props = {
  label?: string
  value: string
  onChangeText: (v: string) => void
  secureTextEntry?: boolean
  placeholder?: string
  keyboardType?: KeyboardTypeOptions
  style?: StyleProp<TextStyle>
  labelStyle?: StyleProp<TextStyle>
  multiline?: boolean
  numberOfLines?: number
  maxLength?: number
  placeholderTextColor?: string
  containerStyle?: StyleProp<ViewStyle>
}

export function Input({label, value, onChangeText, secureTextEntry, placeholder, keyboardType, style, labelStyle, multiline, numberOfLines, maxLength, placeholderTextColor, containerStyle}: Props) {
  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? <Text style={[styles.label, labelStyle]}>{label}</Text> : null}
      <TextInput
        style={[styles.input, style]}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        placeholder={placeholder}
        placeholderTextColor={placeholderTextColor}
        keyboardType={keyboardType}
        multiline={multiline}
        numberOfLines={numberOfLines}
        maxLength={maxLength}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {marginBottom: 12},
  label: {marginBottom: 6, color: '#374151'},
  input: {borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: '#fff'},
});
