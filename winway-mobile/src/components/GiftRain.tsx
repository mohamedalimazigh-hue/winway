import React, {useMemo, useEffect, useRef} from 'react';
import {View, StyleSheet, Text, useWindowDimensions, Animated, Easing, Platform} from 'react-native';

type ItemProps = {
  left: number;
  size: number;
  duration: number;
  height: number;
  emoji?: string;
  tint: string;
  drift: number;
  rotateDeg: number;
};

function GiftItem({left, size, duration, height, emoji = '🎁', tint, drift, rotateDeg}: ItemProps) {
  const y = useRef(new Animated.Value(-size)).current;
  const x = useRef(new Animated.Value(0)).current;
  const r = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === 'web') return;
    
    const fall = Animated.loop(
      Animated.sequence([
        Animated.timing(y, {toValue: height + size, duration, easing: Easing.linear, useNativeDriver: true}),
        Animated.timing(y, {toValue: -size, duration: 0, useNativeDriver: true}),
      ])
    );
    const sway = Animated.loop(
      Animated.sequence([
        Animated.timing(x, {toValue: drift, duration: Math.max(2000, duration * 0.6), easing: Easing.inOut(Easing.quad), useNativeDriver: true}),
        Animated.timing(x, {toValue: -drift, duration: Math.max(2000, duration * 0.6), easing: Easing.inOut(Easing.quad), useNativeDriver: true}),
      ])
    );
    const spin = Animated.loop(
      Animated.sequence([
        Animated.timing(r, {toValue: rotateDeg, duration: Math.max(2500, duration * 0.7), easing: Easing.inOut(Easing.quad), useNativeDriver: true}),
        Animated.timing(r, {toValue: -rotateDeg, duration: Math.max(2500, duration * 0.7), easing: Easing.inOut(Easing.quad), useNativeDriver: true}),
      ])
    );
    fall.start();
    sway.start();
    spin.start();
    return () => {
      y.stopAnimation();
      x.stopAnimation();
      r.stopAnimation();
    };
  }, [height, size, duration, drift, rotateDeg, y, x, r]);

  const rotate = r.interpolate({inputRange: [-180, 180], outputRange: ['-180deg', '180deg']});

  return (
    <Animated.View
      style={[
        styles.item,
        {
          width: size,
          height: size,
          left,
          borderRadius: size * 0.3,
          backgroundColor: tint,
          transform: [{translateX: x}, {translateY: y}, {rotate}],
          opacity: 0.9,
        },
      ]}
    >
      <Text style={{fontSize: size * 0.7}}>{emoji}</Text>
    </Animated.View>
  );
}

type Props = {
  density?: number;
  emoji?: string;
};

export function GiftRain({density = 14, emoji = '🎁'}: Props) {
  const {width, height} = useWindowDimensions();
  const items = useMemo(() => {
    const palette = ['#fef3c7', '#fde68a', '#fbd34d', '#cffafe', '#bae6fd', '#a7f3d0', '#fecaca', '#e9d5ff'];
    return Array.from({length: density}).map((_, i) => {
      const size = Math.floor(26 + Math.random() * 28);
      const left = Math.floor(Math.random() * Math.max(10, (width - size)));
      const duration = Math.floor(5500 + Math.random() * 4500);
      const tint = palette[Math.floor(Math.random() * palette.length)];
      const drift = (Math.random() > 0.5 ? 1 : -1) * Math.floor(10 + Math.random() * 30);
      const rotateDeg = (Math.random() > 0.5 ? 1 : -1) * Math.floor(4 + Math.random() * 12);
      return {key: `g${i}`, size, left, duration, tint, drift, rotateDeg};
    });
  }, [width, density]);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.container]}>
      {items.map(it => (
        <GiftItem key={it.key} left={it.left} size={it.size} duration={it.duration} height={height} emoji={emoji} tint={it.tint} drift={it.drift} rotateDeg={it.rotateDeg} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {position: 'absolute', top: 0, left: 0, right: 0, bottom: 0},
  item: {position: 'absolute', top: -40, alignItems: 'center', justifyContent: 'center', elevation: 2},
});
