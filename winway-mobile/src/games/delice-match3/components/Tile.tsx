import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Image, TouchableOpacity, Text, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ProductType, PRODUCTS } from '../data/products';
import { getImageSource } from '@services/imageRegistry';

import { Ionicons } from '@expo/vector-icons';

interface TileProps {
    type: ProductType;
    size: number;
    isSelected?: boolean;
    isMatched?: boolean;
    special?: 'striped_h' | 'striped_v' | 'wrapped' | 'color_bomb';
    onPress?: () => void;
}

export function Tile({ type, size, isSelected, isMatched, special, onPress }: TileProps) {
    const product = PRODUCTS.find(p => p.id === type);
    const imageSource = getImageSource(product?.imageKey);
    const baseColor = product?.color || '#ccc';
    
    const [imageError, setImageError] = useState(false);
    const scaleAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        Animated.spring(scaleAnim, {
            toValue: isSelected ? 1.15 : 1,
            useNativeDriver: true,
            friction: 5,
            tension: 40
        }).start();
    }, [isSelected]);
    
    if (isMatched) {
        return <View style={[styles.container, { width: size, height: size }]} />;
    }

    return (
        <TouchableOpacity 
            activeOpacity={0.8} 
            onPress={onPress}
            style={[
                styles.container, 
                { width: size, height: size, padding: 3 }, 
                isSelected && { zIndex: 10 }
            ]}
        >
            <Animated.View style={[
                styles.outerFrame,
                { 
                    transform: [{ scale: scaleAnim }],
                    borderColor: isSelected ? '#fff' : (special ? '#ffd700' : 'rgba(255,255,255,0.6)'),
                    borderWidth: special ? 3 : 2,
                    shadowColor: baseColor,
                    backgroundColor: baseColor,
                }
            ]}>
                <LinearGradient
                    colors={special === 'color_bomb' ? ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff'] : [baseColor, '#fff']}
                    style={StyleSheet.absoluteFill}
                    start={{x: 0, y: 0}} end={{x: 1, y: 1}}
                    locations={special === 'color_bomb' ? undefined : [0.3, 1]}
                />
                
                <LinearGradient
                    colors={['rgba(255,255,255,0.7)', 'transparent']}
                    style={styles.gloss}
                />

                <View style={styles.innerContent}>
                    {!imageError && imageSource ? (
                        <Image 
                            source={imageSource} 
                            style={styles.image} 
                            resizeMode="contain" 
                            onError={() => setImageError(true)}
                        />
                    ) : (
                         <View style={{justifyContent: 'center', alignItems: 'center'}}>
                            <Text style={{fontSize: size * 0.5}}>🥛</Text>
                         </View>
                    )}
                    
                    {/* Special Candy Overlays */}
                    {special === 'striped_h' && (
                        <View style={styles.stripedH}>
                            <Ionicons name="resize" size={size * 0.5} color="rgba(255,255,255,0.8)" style={{transform: [{rotate: '90deg'}]}} />
                        </View>
                    )}
                    {special === 'striped_v' && (
                        <View style={styles.stripedV}>
                             <Ionicons name="resize" size={size * 0.5} color="rgba(255,255,255,0.8)" />
                        </View>
                    )}
                    {special === 'wrapped' && (
                        <View style={styles.wrappedOverlay}>
                             <Ionicons name="cube-outline" size={size * 0.6} color="rgba(255,255,255,0.9)" />
                        </View>
                    )}
                     {special === 'color_bomb' && (
                        <View style={styles.wrappedOverlay}>
                             <Ionicons name="sparkles" size={size * 0.6} color="#fff" />
                        </View>
                    )}
                </View>
            </Animated.View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    outerFrame: {
        flex: 1,
        width: '100%',
        borderRadius: 14,
        borderWidth: 2,
        borderBottomWidth: 5, // Thicker bottom for 3D effect
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff', // fallback
        elevation: 4,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
    },
    gloss: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '50%',
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
        zIndex: 1,
        opacity: 0.8,
    },
    innerContent: {
        flex: 1,
        width: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
        padding: 2,
    },
    selected: {
        transform: [{ scale: 1.15 }],
        zIndex: 10,
    },
    image: {
        width: '85%',
        height: '85%',
    },
    stripedH: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    stripedV: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    wrappedOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.1)',
        borderRadius: 10,
    },
});
