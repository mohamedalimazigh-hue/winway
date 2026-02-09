import React, {useEffect} from 'react';
import {View, Image, StyleSheet, ViewStyle, Text} from 'react-native';
import {getImageSource} from '@services/imageRegistry';
import {isRTL} from '@app/i18n';
import {JALAL_ENABLED, getJalalMessage, JalalContext} from './jalalConfig';
import Animated, {useSharedValue, useAnimatedStyle, withSpring, withSequence, withDelay} from 'react-native-reanimated';

type Props = {
  context?: JalalContext;
  mood?: 'happy' | 'celebrate' | 'think' | 'encourage' | 'sad';
  text?: string;
  lang?: 'ar' | 'fr';
  size?: number;
  style?: ViewStyle;
  showBubble?: boolean;
};

export function Jalal({
  context = 'login',
  mood = 'happy',
  text,
  lang = 'ar',
  size = 120, // Slightly larger default for better character presence
  style,
  showBubble = true,
}: Props) {
  if (!JALAL_ENABLED) {return null;}

  const scale = useSharedValue(0);
  const bubbleOpacity = useSharedValue(0);

  useEffect(() => {
    // Entrance Animation: Pop in
    scale.value = withSequence(withSpring(1.1), withSpring(1));
    // Bubble appears slightly after
    bubbleOpacity.value = withDelay(400, withSpring(1));
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  const bubbleStyle = useAnimatedStyle(() => ({
    opacity: bubbleOpacity.value,
    transform: [{translateX: withSpring(bubbleOpacity.value === 1 ? 0 : (isRTL() ? -10 : 10))}],
  }));

  const msg = text || getJalalMessage(context, lang);
  const key = mood === 'celebrate' ? 'jalal_celebrate' :
              mood === 'think' ? 'jalal_think' :
              mood === 'encourage' ? 'jalal_encourage' :
              mood === 'sad' ? 'jalal_sad' : 'jalal_happy';
  
  // Use generic 'jalal' if specific mood not found (fallback handled in registry usually, but good to be safe)
  const src = getImageSource(key) || getImageSource('jalal');
  
  const emoji = mood === 'celebrate' ? '🎉' :
                mood === 'think' ? '🤔' :
                mood === 'encourage' ? '💪' :
                mood === 'sad' ? '😔' : '🙂';

  return (
    <View style={[styles.container, style]} pointerEvents="none">
      <View style={[styles.row, {flexDirection: isRTL() ? 'row' : 'row-reverse'}]}>
        <Animated.View style={[styles.avatarBox, animatedStyle, {width: size, height: size}]}>
          {src ? (
            <Image source={src} style={{width: '100%', height: '100%'}} resizeMode="contain" />
          ) : (
            <View style={[styles.fallback, {width: size, height: size, borderRadius: size / 2}]}>
              <Text style={{fontSize: size * 0.4}}>{emoji}</Text>
            </View>
          )}
        </Animated.View>
        
        {showBubble && !!msg && (
          <Animated.View style={[styles.bubbleWrapper, bubbleStyle]}>
            <View style={[styles.bubble, isRTL() ? styles.bubbleRTL : styles.bubbleLTR]}>
              <Text style={styles.bubbleText}>{msg}</Text>
            </View>
             {/* Little triangle for speech bubble */}
             <View style={[
                styles.triangle, 
                isRTL() ? styles.triangleRTL : styles.triangleLTR,
                {borderTopColor: '#fff'}
             ]} />
          </Animated.View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {alignItems: 'center', marginVertical: 10, zIndex: 50},
  row: {alignItems: 'center', gap: 0}, // Center vertically so bubble is side-by-side
  avatarBox: {alignItems: 'center', justifyContent: 'center'},
  fallback: {alignItems: 'center', justifyContent: 'center', backgroundColor: '#e2e8f0', borderWidth: 2, borderColor: '#fff'},
  
  bubbleWrapper: {
      marginBottom: 0,
      maxWidth: 180,
      marginHorizontal: 10,
      justifyContent: 'center'
  },
  bubble: {
    backgroundColor: '#fff', 
    paddingHorizontal: 16, 
    paddingVertical: 12, 
    borderRadius: 16, 
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f1f5f9'
  },
  bubbleText: {color: '#1e293b', fontWeight: '700', fontSize: 13, lineHeight: 18, textAlign: 'center'},
  
  // Specific styling for direction
  bubbleRTL: {borderTopLeftRadius: 4}, // Changed to point side
  bubbleLTR: {borderTopRightRadius: 4}, // Changed to point side
  
  triangle: {
    width: 0, 
    height: 0, 
    backgroundColor: 'transparent', 
    borderStyle: 'solid', 
    position: 'absolute',
    top: '50%',
    marginTop: -8,
  },
  // Arrow pointing RIGHT (for LTR, bubble on left of Jalal)
  triangleLTR: {
      right: -10,
      borderTopWidth: 8,
      borderBottomWidth: 8,
      borderLeftWidth: 12,
      borderTopColor: 'transparent',
      borderBottomColor: 'transparent',
      borderLeftColor: '#fff'
  },
  // Arrow pointing LEFT (for RTL, bubble on right of Jalal)
  triangleRTL: {
      left: -10,
      borderTopWidth: 8,
      borderBottomWidth: 8,
      borderRightWidth: 12,
      borderTopColor: 'transparent',
      borderBottomColor: 'transparent',
      borderRightColor: '#fff'
  },
});

