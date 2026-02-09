import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

const Bubble = ({ size, color, duration, delay, startX, endX }: any) => {
    const translateY = useRef(new Animated.Value(height + 100)).current;
    const translateX = useRef(new Animated.Value(startX)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const loop = () => {
            translateY.setValue(height + 100);
            translateX.setValue(startX);
            opacity.setValue(0);

            Animated.parallel([
                Animated.sequence([
                    Animated.timing(opacity, {
                        toValue: 0.6,
                        duration: duration * 0.2,
                        useNativeDriver: true,
                    }),
                    Animated.delay(duration * 0.6),
                    Animated.timing(opacity, {
                        toValue: 0,
                        duration: duration * 0.2,
                        useNativeDriver: true,
                    }),
                ]),
                Animated.timing(translateY, {
                    toValue: -100,
                    duration: duration,
                    easing: Easing.linear,
                    useNativeDriver: true,
                }),
                Animated.timing(translateX, {
                    toValue: endX,
                    duration: duration,
                    easing: Easing.sin,
                    useNativeDriver: true,
                })
            ]).start(() => loop());
        };

        const timer = setTimeout(loop, delay);
        return () => clearTimeout(timer);
    }, []);

    return (
        <Animated.View
            style={[
                styles.bubble,
                {
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor: color,
                    transform: [{ translateY }, { translateX }],
                    opacity
                }
            ]}
        />
    );
};

export function DeliceMapBackground({ children }: { children: React.ReactNode }) {
    return (
        <View style={styles.container}>
            {/* Fresh Delice Gradient (Sky Blue to White/Milk) */}
            <LinearGradient
                colors={['#60a5fa', '#93c5fd', '#bfdbfe', '#eff6ff', '#ffffff']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={StyleSheet.absoluteFill}
                locations={[0, 0.3, 0.6, 0.85, 1]}
            />
            
            {/* Subtle Overlay for depth */}
            <LinearGradient
                colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.4)', 'rgba(255,255,255,0)']}
                style={StyleSheet.absoluteFill}
                start={{x: 0.5, y: 0}} end={{x: 0.5, y: 1}}
            />

            {/* Floating Particles/Bubbles - Adjusted colors for new theme */}
            {/* White/Milk Bubbles */}
            <Bubble size={60} color="rgba(255,255,255,0.6)" duration={8000} delay={0} startX={width * 0.2} endX={width * 0.3} />
            <Bubble size={40} color="rgba(255,255,255,0.4)" duration={12000} delay={2000} startX={width * 0.8} endX={width * 0.7} />
            
            {/* Soft Blue Bubbles */}
            <Bubble size={80} color="rgba(191, 219, 254, 0.4)" duration={15000} delay={1000} startX={width * 0.5} endX={width * 0.6} />
            <Bubble size={50} color="rgba(147, 197, 253, 0.4)" duration={10000} delay={4000} startX={width * 0.1} endX={width * 0.2} />

            {/* Hint of Gold for warmth */}
            <Bubble size={70} color="rgba(253, 224, 71, 0.15)" duration={18000} delay={3000} startX={width * 0.9} endX={width * 0.8} />

            <View style={styles.content}>
                {children}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#1a2a6c',
    },
    content: {
        flex: 1,
        zIndex: 10,
    },
    bubble: {
        position: 'absolute',
    }
});
