import {useRef} from 'react';
import {Animated as RNAnimated, Easing as RNEasing, View as RNView, Text as RNText, Image as RNImage, ScrollView as RNScrollView, FlatList as RNFlatList} from 'react-native';

console.log('>>> REANIMATED SHIM LOADED (SUPER SAFE MODE - NATIVE COMPONENTS) <<<');

// 1. Types & Helper Functions
type SharedValue<T> = {value: T};

export function useSharedValue<T>(initial: T): SharedValue<T> {
  const ref = useRef<SharedValue<T>>({value: initial});
  return ref.current;
}

export function withTiming<T>(toValue: T, _config?: any): T {
  return toValue;
}

export function withSpring<T>(toValue: T, _config?: any): T {
  return toValue;
}

export function withRepeat<T>(animation: T, _count?: number, _reverse?: boolean): T {
  return animation;
}

export function withSequence<T>(...animations: T[]): T {
  if (animations.length > 0) return animations[animations.length - 1];
  return 0 as unknown as T;
}

export function withDelay<T>(_delay: number, animation: T): T {
  return animation;
}

export function useAnimatedStyle(factory: () => any, _deps?: any[]): any {
  return factory();
}

export function useAnimatedProps(factory: () => any, _deps?: any[]): any {
  return factory();
}

export function useDerivedValue(factory: () => any, _deps?: any[]): any {
  return { value: factory() };
}

export function useAnimatedReaction(_prepare: any, _react: any, _deps?: any[]) {
  // No-op
}

export function runOnJS(fn: Function) {
  return fn;
}

export function runOnUI(fn: Function) {
  return fn;
}

export function cancelAnimation(_val: any) {
  // No-op
}

export function makeMutable(init: any) {
  return { value: init };
}

export function interpolate(x: number, _input: number[], _output: number[], _type?: string) {
  return x; // Mock interpolation
}

// 2. Components (Named Exports)
// CRITICAL FIX: Use standard RN components (RNView, RNText) instead of RNAnimated.View
// This prevents any potential recursion if RNAnimated is patched or wrapped.
// Since useAnimatedStyle returns plain styles in this shim, standard views work fine.
export const View = RNView;
export const Text = RNText;
export const Image = RNImage;
export const ScrollView = RNScrollView;
export const FlatList = RNFlatList;
export const createAnimatedComponent = (c: any) => c; // Return the component as-is

// 3. Easing
export const Easing = RNEasing;

// 4. Extrapolation
export const Extrapolation = {
  CLAMP: 'clamp',
  EXTEND: 'extend',
  IDENTITY: 'identity',
};

// 5. Default Export (Shim Object)
const Shim = {
  // Components
  View,
  Text,
  Image,
  ScrollView,
  FlatList,
  createAnimatedComponent,
  
  // Methods - keeping RNAnimated methods for compatibility if used directly
  timing: RNAnimated.timing,
  spring: RNAnimated.spring,
  decay: RNAnimated.decay,
  sequence: RNAnimated.sequence,
  parallel: RNAnimated.parallel,
  stagger: RNAnimated.stagger,
  loop: RNAnimated.loop,
  event: RNAnimated.event,
  
  // Hooks/Functions (mocked above)
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  useDerivedValue,
  useAnimatedReaction,
  withTiming,
  withSpring,
  withRepeat,
  withSequence,
  withDelay,
  runOnJS,
  runOnUI,
  cancelAnimation,
  makeMutable,
  interpolate,
  
  // Constants
  Easing,
  Extrapolation,
  
  // Native Props mocks
  addWhitelistedNativeProps: () => {},
  addWhitelistedUIProps: () => {},
  
  // Value
  Value: RNAnimated.Value,
  ValueXY: RNAnimated.ValueXY,
};

export default Shim;
