import React, { useState, useRef } from 'react';
import { StyleSheet, View, Dimensions, PanResponder, Animated } from 'react-native';
import { GridState, GridItem } from '../hooks/useMatch3Logic';
import { Tile } from './Tile';

const { width } = Dimensions.get('window');

interface GridProps {
    grid: GridState;
    onSwap: (r1: number, c1: number, r2: number, c2: number) => void;
    onPressCell?: (r: number, c: number) => void;
    disabled?: boolean;
}

export function Grid({ grid, onSwap, onPressCell, disabled }: GridProps) {
    const size = grid.length;
    if (size === 0) return null; // Prevent division by zero

    const padding = 20;
    const containerWidth = width - (padding * 2);
    const tileSize = containerWidth / size;

    const [selected, setSelected] = useState<{r: number, c: number} | null>(null);
    const [draggingId, setDraggingId] = useState<string | null>(null);

    function handlePress(r: number, c: number) {
        if (disabled) return;

        if (onPressCell) {
            onPressCell(r, c);
            return;
        }

        if (!selected) {
            setSelected({r, c});
        } else {
            // Check if same
            if (selected.r === r && selected.c === c) {
                setSelected(null);
                return;
            }
            
            // Check adjacency
            const diff = Math.abs(selected.r - r) + Math.abs(selected.c - c);
            if (diff === 1) {
                // Simplified: Direct swap without LayoutAnimation to avoid crashes
                onSwap(selected.r, selected.c, r, c);
                setSelected(null);
            } else {
                // Select new
                setSelected({r, c});
            }
        }
    }

    // Helper to safe swap with bounds check
    const attemptSwap = (r1: number, c1: number, r2: number, c2: number): boolean => {
        if (disabled) return false;
        if (r2 < 0 || r2 >= size || c2 < 0 || c2 >= size) return false;
        onSwap(r1, c1, r2, c2);
        setSelected(null); // Clear selection on swipe
        return true;
    };

    // Flatten grid for absolute rendering
    const flatItems: GridItem[] = [];
    grid.forEach((row) => {
        row.forEach((item) => {
            if (item) flatItems.push(item);
        });
    });

    return (
        <View style={[styles.container, { width: containerWidth, height: containerWidth }]}>
            {flatItems.map((item) => {
                // Calculate position based on current logical row/col
                const top = item.row * tileSize;
                const left = item.col * tileSize;

                // Create PanResponder for this item
                // We recreate it per render which is acceptable for this grid size
                const panResponder = PanResponder.create({
                    onStartShouldSetPanResponder: () => false, // Let child handle taps initially
                    onMoveShouldSetPanResponder: (_, gs) => {
                        // Capture if moved significantly
                        return !disabled && (Math.abs(gs.dx) > 10 || Math.abs(gs.dy) > 10);
                    },
                    onPanResponderGrant: () => {
                        setDraggingId(item.id);
                        // Reset offset to avoid jumps if value wasn't reset cleanly
                        item.anim?.setOffset({x: 0, y: 0});
                        item.anim?.setValue({x: 0, y: 0});
                    },
                    onPanResponderMove: Animated.event([
                        null, { dx: item.anim!.x, dy: item.anim!.y }
                    ], { useNativeDriver: false }),
                    onPanResponderRelease: (_, gs) => {
                        setDraggingId(null);
                        
                        const { dx, dy } = gs;
                        const SWIPE_THRESHOLD = 30;
                        let swapped = false;

                        if (Math.abs(dx) > Math.abs(dy)) {
                            // Horizontal
                            if (Math.abs(dx) > SWIPE_THRESHOLD) {
                                if (dx > 0) swapped = attemptSwap(item.row, item.col, item.row, item.col + 1);
                                else swapped = attemptSwap(item.row, item.col, item.row, item.col - 1);
                            }
                        } else {
                            // Vertical
                            if (Math.abs(dy) > SWIPE_THRESHOLD) {
                                if (dy > 0) swapped = attemptSwap(item.row, item.col, item.row + 1, item.col);
                                else swapped = attemptSwap(item.row, item.col, item.row - 1, item.col);
                            }
                        }

                        // Only snap back if NO swap was attempted
                        // If swap was attempted, the hook handles the animation
                        if (!swapped && item.anim) {
                            Animated.spring(item.anim, {
                                toValue: { x: 0, y: 0 },
                                useNativeDriver: false,
                                friction: 5,
                                tension: 40
                            }).start();
                        }
                    },
                    onPanResponderTerminate: () => {
                        setDraggingId(null);
                        if (item.anim) {
                            Animated.spring(item.anim, {
                                toValue: { x: 0, y: 0 },
                                useNativeDriver: false
                            }).start();
                        }
                    }
                });

                const isDragging = draggingId === item.id;
                const isSelected = selected?.r === item.row && selected?.c === item.col;

                return (
                    <Animated.View 
                        key={item.id}
                        style={{
                            position: 'absolute',
                            width: tileSize,
                            height: tileSize,
                            top,
                            left,
                            zIndex: isDragging ? 100 : (isSelected ? 10 : 1),
                            transform: item.anim ? item.anim.getTranslateTransform() : []
                        }}
                        {...panResponder.panHandlers}
                    >
                        <Tile 
                            type={item.type}
                            size={tileSize}
                            isSelected={isSelected}
                            isMatched={item.isMatched}
                            special={item.special}
                            onPress={() => handlePress(item.row, item.col)}
                        />
                    </Animated.View>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: 'transparent',
        borderRadius: 16,
        overflow: 'hidden',
    },
});

