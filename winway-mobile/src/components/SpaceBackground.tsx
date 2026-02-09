import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions, Easing, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

// Random helper
const random = (min: number, max: number) => Math.random() * (max - min) + min;

const Meteor = ({ delay }: { delay: number }) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === 'web') return;
    
    const loop = () => {
      // Start from top-right or random top position
      anim.setValue(0);
      
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration: random(800, 1500),
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ]).start(() => loop());
    };

    loop();
  }, [delay]);

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [random(0, width), -100] // Move left
  });

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [-100, height * 0.8] // Move down
  });

  const opacity = anim.interpolate({
    inputRange: [0, 0.1, 0.8, 1],
    outputRange: [0, 1, 1, 0]
  });

  return (
    <Animated.View
      style={[
        styles.meteor,
        {
          transform: [{ translateX }, { translateY }, { rotate: '-45deg' }],
          opacity
        }
      ]}
    >
      <LinearGradient
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.8)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.meteorTail}
      />
    </Animated.View>
  );
};

const Star = () => {
  const top = random(0, height);
  const left = random(0, width);
  const size = random(1, 3);
  const opacity = random(0.3, 0.8);
  
  return (
    <View 
        style={[
            styles.star, 
            { top, left, width: size, height: size, opacity }
        ]} 
    />
  );
};

export function SpaceBackground({ children }: { children: React.ReactNode }) {
  // Generate static stars
  const stars = useRef(Array.from({ length: 30 }).map((_, i) => i)).current;
  const meteors = useRef(Array.from({ length: 4 }).map((_, i) => i)).current;

  return (
    <View style={styles.container}>
      {/* Deep Space Gradient Base */}
      <LinearGradient
        colors={['#0f0c29', '#302b63', '#24243e']} // Deep Purple Night
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />
      
      {/* Stars */}
      {stars.map((i) => <Star key={i} />)}

      {/* Meteors */}
      {meteors.map((i) => <Meteor key={i} delay={random(0, 5000)} />)}

      {/* Content */}
      <View style={styles.content}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    flex: 1,
    zIndex: 10,
  },
  star: {
    position: 'absolute',
    backgroundColor: '#fff',
    borderRadius: 50,
  },
  meteor: {
    position: 'absolute',
    width: 100,
    height: 2,
    zIndex: 5,
  },
  meteorTail: {
    flex: 1,
    height: '100%',
    borderRadius: 1,
  }
});
