import { useState, useEffect, useCallback, useRef } from 'react';
import { LayoutAnimation, UIManager, Platform, Animated, Dimensions } from 'react-native';
import { ProductType, PRODUCTS } from '../data/products';
import { LevelConfig } from '../data/levels';

const { width } = Dimensions.get('window');
const GRID_PADDING = 20;

if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

export type GridItem = {
    id: string; // Unique ID for keying (animations)
    type: ProductType;
    isMatched?: boolean;
    isNew?: boolean;
    special?: 'striped_h' | 'striped_v' | 'wrapped' | 'color_bomb';
    anim?: Animated.ValueXY; // For smooth movement
    scale?: Animated.Value; // For spawn/destroy
    row: number; // Current logical row
    col: number; // Current logical col
};

export type GridState = (GridItem | null)[][];

export function useMatch3Logic(
    level: LevelConfig, 
    onWin: () => void, 
    onLose: () => void, 
    onCombo?: (combo: number) => void,
    onPlaySound?: (name: string) => void
) {
    const [grid, setGrid] = useState<GridState>([]);
    const [score, setScore] = useState(0);
    const [movesLeft, setMovesLeft] = useState(level.moves);
    const [isProcessing, setIsProcessing] = useState(false);
    const [collectedCount, setCollectedCount] = useState(0);
    const [earnedStars, setEarnedStars] = useState(0);
    // scoreBonusPerTile replaced by dynamic calc based on turns
    const [scoreBoosterTurns, setScoreBoosterTurns] = useState(0);
    const [isBoosterUsed, setIsBoosterUsed] = useState(false);

    const processingRef = useRef(false);
    const isMounted = useRef(true);
    const lastSwapRef = useRef<{r: number, c: number} | null>(null);

    useEffect(() => {
        isMounted.current = true;
        return () => { isMounted.current = false; };
    }, []);

    // Initialize Grid
    useEffect(() => {
        startLevel();
    }, [level]);

    // Star Calculation
    useEffect(() => {
        let stars = 0;
        const thresholds = level.stars || {
            1: level.targetType === 'score' ? level.targetValue : 1000,
            2: level.targetType === 'score' ? level.targetValue * 1.2 : 1800,
            3: level.targetType === 'score' ? level.targetValue * 1.5 : 2500,
        };

        if (score >= thresholds[3]) stars = 3;
        else if (score >= thresholds[2]) stars = 2;
        else if (score >= thresholds[1]) stars = 1;
        
        // Ensure at least 1 star if won by objective
        if (stars === 0 && checkObjectiveMet()) {
             stars = 1;
        }

        setEarnedStars(stars);
    }, [score, level]);

    function checkObjectiveMet() {
        if (level.targetType === 'score' && score >= level.targetValue) return true;
        if (level.targetType === 'collect' && collectedCount >= level.targetValue) return true;
        return false;
    }

    function startLevel() {
        const newGrid = createGrid(level.gridSize, level.availableProducts);
        setGrid(newGrid);
        setScore(0);
        setMovesLeft(level.moves);
        setCollectedCount(0);
        setIsProcessing(false);
        processingRef.current = false;
        
        // Initial check for matches
        setTimeout(() => resolveMatches(newGrid, true), 500);
    }

    function createGrid(size: number, types: ProductType[]): GridState {
        const g: GridState = [];
        for (let r = 0; r < size; r++) {
            const row: (GridItem | null)[] = [];
            for (let c = 0; c < size; c++) {
                row.push(spawnItem(types, r, c));
            }
            g.push(row);
        }
        return g;
    }

    function spawnItem(types: ProductType[], r: number, c: number): GridItem {
        const type = types[Math.floor(Math.random() * types.length)];
        return {
            id: Math.random().toString(36).substr(2, 9),
            type,
            isNew: true,
            row: r,
            col: c,
            anim: new Animated.ValueXY({ x: 0, y: 0 }),
            scale: new Animated.Value(0), // Start small
        };
    }

    const swap = useCallback(async (r1: number, c1: number, r2: number, c2: number) => {
        if (processingRef.current || movesLeft <= 0) return;
        
        // Validate adjacency
        const diffR = Math.abs(r1 - r2);
        const diffC = Math.abs(c1 - c2);
        if (diffR + diffC !== 1) return;

        processingRef.current = true;
        setIsProcessing(true);

        const item1 = grid[r1][c1];
        const item2 = grid[r2][c2];

        if (!item1 || !item2) return;

        // Calculate Tile Size for Animation
        const containerWidth = width - (GRID_PADDING * 2);
        const tileSize = containerWidth / grid.length;

        // Determine direction in pixels
        const xDiff = (c2 - c1) * tileSize;
        const yDiff = (r2 - r1) * tileSize;

        // 1. Animate Swap
        await new Promise<void>(resolve => {
            Animated.parallel([
                Animated.timing(item1.anim!, {
                    toValue: { x: xDiff, y: yDiff },
                    duration: 250,
                    useNativeDriver: false, // Layout props
                }),
                Animated.timing(item2.anim!, {
                    toValue: { x: -xDiff, y: -yDiff },
                    duration: 250,
                    useNativeDriver: false,
                })
            ]).start(() => resolve());
        });

        // 2. Optimistic Logical Swap
        const newGrid = [...grid.map(row => [...row])];
        
        // Swap logical positions in grid
        newGrid[r1][c1] = item2;
        newGrid[r2][c2] = item1;
        item1.row = r2; item1.col = c2;
        item2.row = r1; item2.col = c1;

        // Track last swap for special candy placement
        lastSwapRef.current = { r: r2, c: c2 }; // We prefer the destination as "active"

        // Reset animations immediately (since they are now in new logical positions)
        item1.anim?.setValue({ x: 0, y: 0 });
        item2.anim?.setValue({ x: 0, y: 0 });

        setGrid(newGrid);

        // Check Matches
        const matchGroups = findMatchGroups(newGrid);
        
        if (matchGroups.length > 0) {
            // Valid Swap
            setMovesLeft(m => m - 1);
            if (scoreBoosterTurns > 0) {
                setScoreBoosterTurns(t => Math.max(0, t - 1));
            }
            onPlaySound?.('match');
            await processMatches(newGrid, matchGroups, 1);
        } else {
            // Invalid Swap - Animate Back (Reverse)
            // We need to animate from 0 to previous relative pos?
            // Actually, we just swapped them physically.
            // If we want to show "swap back", we should animate them swapping again.
            
            // NOTE: We already updated state to new positions.
            // So visually they ARE at new positions.
            // We need to swap them back.
            
            // Animate Reverse
            await new Promise<void>(resolve => {
                Animated.parallel([
                    Animated.timing(item1.anim!, {
                        toValue: { x: -xDiff, y: -yDiff }, // Move back to original relative to current
                        duration: 250,
                        useNativeDriver: false,
                    }),
                    Animated.timing(item2.anim!, {
                        toValue: { x: xDiff, y: yDiff },
                        duration: 250,
                        useNativeDriver: false,
                    })
                ]).start(() => resolve());
            });

            // Revert Logic
            const revertGrid = [...newGrid.map(row => [...row])];
            revertGrid[r1][c1] = item1; // Put item1 back to r1,c1
            revertGrid[r2][c2] = item2; // Put item2 back to r2,c2
            
            item1.row = r1; item1.col = c1;
            item2.row = r2; item2.col = c2;

            // Reset anims
            item1.anim?.setValue({ x: 0, y: 0 });
            item2.anim?.setValue({ x: 0, y: 0 });

            setGrid(revertGrid);
            
            processingRef.current = false;
            setIsProcessing(false);
        }
    }, [grid, movesLeft, level, scoreBoosterTurns]);

    async function processMatches(currentGrid: GridState, matchGroups: {cells: {r:number, c:number}[], type: ProductType}[], combo: number = 1) {
        if (!isMounted.current) return;
        
        if (onCombo && combo > 1) {
            onCombo(combo);
        }

        const markedGrid = [...currentGrid.map(row => [...row])];
        let scoreAdd = 0;
        let collectedAdd = 0;
        const baseScore = 20;
        const comboBonus = combo * 10; 
        const activeBonus = scoreBoosterTurns > 0 ? 10 : 0;

        const cellsToClear = new Set<string>();
        const specialCreations: {r:number, c:number, type: 'striped_h'|'striped_v'|'wrapped'|'color_bomb'}[] = [];

        // 1. Analyze Groups for Special Candies
        matchGroups.forEach(group => {
            const count = group.cells.length;
            let specialType: 'striped_h'|'striped_v'|'wrapped'|'color_bomb' | null = null;

            const rows = new Set(group.cells.map(c => c.r));
            const cols = new Set(group.cells.map(c => c.c));
            const isHorizontal = rows.size === 1;
            const isVertical = cols.size === 1;

            if (count >= 5) {
                if (isHorizontal || isVertical) specialType = 'color_bomb';
                else specialType = 'wrapped';
            } else if (count === 4) {
                if (isHorizontal) specialType = 'striped_v'; // Horizontal match -> Vertical Stripe (clears column) - Standard Match3 rule
                else specialType = 'striped_h'; // Vertical match -> Horizontal Stripe (clears row)
            } else if (!isHorizontal && !isVertical) {
                specialType = 'wrapped'; // L/T shape
            }

            // Determine Target Cell for Special Creation
            let targetCell = group.cells[0];
            if (lastSwapRef.current) {
                const swap = lastSwapRef.current;
                const found = group.cells.find(c => c.r === swap.r && c.c === swap.c);
                if (found) targetCell = found;
                else {
                    // If last swap not in this group, pick middle
                    targetCell = group.cells[Math.floor(group.cells.length / 2)];
                }
            } else {
                targetCell = group.cells[Math.floor(group.cells.length / 2)];
            }

            group.cells.forEach(c => {
                if (specialType && c.r === targetCell.r && c.c === targetCell.c) {
                    specialCreations.push({ r: c.r, c: c.c, type: specialType });
                } else {
                    cellsToClear.add(`${c.r},${c.c}`);
                }
            });
        });

        // 2. Expand Effects (Cascade Special Candies)
        const processedCells = new Set<string>();
        const queue = Array.from(cellsToClear);
        
        while(queue.length > 0) {
            const key = queue.shift()!;
            if (processedCells.has(key)) continue;
            processedCells.add(key);
            cellsToClear.add(key);

            const [r, c] = key.split(',').map(Number);
            const item = markedGrid[r][c];
            if (!item) continue;

            // Mark as matched
            if (!item.isMatched) {
                markedGrid[r][c] = { ...item, isMatched: true };
                scoreAdd += (baseScore + comboBonus + activeBonus);
                if (level.targetType === 'collect' && item.type === level.targetProduct) {
                    collectedAdd++;
                }
            }

            // Trigger Special Effect
            if (item.special) {
                if (item.special === 'striped_h') {
                    // Clear Row
                    for(let k=0; k<markedGrid.length; k++) queue.push(`${r},${k}`);
                } else if (item.special === 'striped_v') {
                    // Clear Col
                    for(let k=0; k<markedGrid.length; k++) queue.push(`${k},${c}`);
                } else if (item.special === 'wrapped') {
                    // Clear 3x3
                    for(let dr=-1; dr<=1; dr++) {
                        for(let dc=-1; dc<=1; dc++) {
                            const nr = r+dr, nc = c+dc;
                            if(nr>=0 && nr<markedGrid.length && nc>=0 && nc<markedGrid.length) {
                                queue.push(`${nr},${nc}`);
                            }
                        }
                    }
                } else if (item.special === 'color_bomb') {
                     // Pick a random type to clear
                     const types = level.availableProducts;
                     const randomType = types[Math.floor(Math.random()*types.length)];
                     for(let rr=0; rr<markedGrid.length; rr++) {
                        for(let cc=0; cc<markedGrid.length; cc++) {
                            if(markedGrid[rr][cc]?.type === randomType && !markedGrid[rr][cc]?.isMatched) {
                                queue.push(`${rr},${cc}`);
                            }
                        }
                     }
                }
            }
        }

        // 3. Create Special Candies
        specialCreations.forEach(sc => {
            if (markedGrid[sc.r][sc.c]) {
                markedGrid[sc.r][sc.c] = {
                    ...markedGrid[sc.r][sc.c]!,
                    isMatched: false, // It survives!
                    special: sc.type
                };
            }
        });

        setGrid(markedGrid);
        setScore(s => s + scoreAdd);
        setCollectedCount(c => c + collectedAdd);

        // Wait for destroy animation
        await new Promise(r => setTimeout(r, 400));

        // Remove
        const clearedGrid = markedGrid.map(row => row.map(cell => cell?.isMatched ? null : cell));
        setGrid(clearedGrid);

        // Apply Gravity
        await new Promise(r => setTimeout(r, 100));
        applyGravity(clearedGrid, combo + 1);
    }

    function applyGravity(currentGrid: GridState, nextCombo: number) {
        if (Platform.OS !== 'web') {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        }
        
        const size = currentGrid.length;
        const newGrid = [...currentGrid.map(row => [...row])];

        for (let c = 0; c < size; c++) {
            let emptySlots = 0;
            for (let r = size - 1; r >= 0; r--) {
                if (newGrid[r][c] === null) {
                    emptySlots++;
                } else if (emptySlots > 0) {
                    const item = newGrid[r][c]!;
                    item.row = r + emptySlots; 
                    newGrid[r + emptySlots][c] = item;
                    newGrid[r][c] = null;
                }
            }

            for (let r = 0; r < emptySlots; r++) {
                newGrid[r][c] = spawnItem(level.availableProducts, r, c);
            }
        }

        setGrid(newGrid);
        setTimeout(() => resolveMatches(newGrid, false, nextCombo), 500);
    }

    function resolveMatches(currentGrid: GridState, initial = false, combo = 1) {
        if (!isMounted.current) return;

        if (combo > 20) {
            console.warn("Safety break: infinite combo loop detected");
            processingRef.current = false;
            setIsProcessing(false);
            return;
        }

        const matchGroups = findMatchGroups(currentGrid);
        if (matchGroups.length > 0) {
            processMatches(currentGrid, matchGroups, combo);
        } else {
            processingRef.current = false;
            setIsProcessing(false);
        }
    }

    // Win/Lose Condition Check
    useEffect(() => {
        if (isProcessing) return;

        // Modified: Game only ends when moves run out
        if (movesLeft <= 0) {
            // Check if objective was met to determine win/lose, OR just always win if moves run out but score > 0
            // Based on user request "ekmal 3adad alharakat", it seems they want to play full moves.
            // Let's assume if score > 0 or stars > 0 it's a win, otherwise lose?
            // Or maybe just strictly check objective at the end.
            
            // Actually, if we remove target system, maybe we just want to maximize score?
            // "Remove target system" implies there is no specific target to fail.
            // So if moves <= 0, we finish. If score > threshold -> Win, else -> Lose?
            // For now, let's keep it simple: If moves <= 0, it's a win if you have at least 1 star (which we calculate based on score).
            // But wait, user said "remove target system".
            // Let's assume any score > 0 is a win, or maybe just "Level Complete".
            
            // Let's stick to the previous logic for stars, but only trigger "onWin" when moves are 0.
            // And maybe we treat it as a Win if stars >= 1.
            
            if (earnedStars >= 1) {
                onWin();
            } else {
                onLose();
            }
        }
    }, [isProcessing, movesLeft, earnedStars]);


    function findMatchGroups(g: GridState) {
        const size = g.length;
        const groups: { cells: {r:number, c:number}[], type: ProductType }[] = [];
        const cellGroupMap: Record<string, number> = {};

        const addMatch = (cells: {r:number, c:number}[], type: ProductType) => {
            const intersectingGroups = new Set<number>();
            cells.forEach(cell => {
                const key = `${cell.r},${cell.c}`;
                if (cellGroupMap[key] !== undefined) {
                     if (groups[cellGroupMap[key]].type === type) {
                        intersectingGroups.add(cellGroupMap[key]);
                     }
                }
            });

            if (intersectingGroups.size === 0) {
                const newIdx = groups.length;
                groups.push({ cells: [...cells], type });
                cells.forEach(cell => cellGroupMap[`${cell.r},${cell.c}`] = newIdx);
            } else {
                const indices = Array.from(intersectingGroups).sort((a,b) => a-b);
                const targetIdx = indices[0];
                const targetGroup = groups[targetIdx];

                cells.forEach(cell => {
                    const key = `${cell.r},${cell.c}`;
                    if (!targetGroup.cells.some(c => c.r === cell.r && c.c === cell.c)) {
                        targetGroup.cells.push(cell);
                        cellGroupMap[key] = targetIdx;
                    }
                });

                for (let i = 1; i < indices.length; i++) {
                    const otherIdx = indices[i];
                    const otherGroup = groups[otherIdx];
                    otherGroup.cells.forEach(cell => {
                        const key = `${cell.r},${cell.c}`;
                        if (!targetGroup.cells.some(c => c.r === cell.r && c.c === cell.c)) {
                            targetGroup.cells.push(cell);
                            cellGroupMap[key] = targetIdx;
                        }
                    });
                    otherGroup.cells = []; 
                }
            }
        };

        // Horizontal Scan
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size - 2; c++) {
                const type = g[r][c]?.type;
                if (!type) continue;
                if (g[r][c+1]?.type === type && g[r][c+2]?.type === type) {
                    let k = c + 3;
                    while (k < size && g[r][k]?.type === type) k++;
                    const cells = [];
                    for (let j = c; j < k; j++) cells.push({r, c: j});
                    addMatch(cells, type);
                    c = k - 1;
                }
            }
        }

        // Vertical Scan
        for (let c = 0; c < size; c++) {
            for (let r = 0; r < size - 2; r++) {
                const type = g[r][c]?.type;
                if (!type) continue;
                if (g[r+1][c]?.type === type && g[r+2][c]?.type === type) {
                    let k = r + 3;
                    while (k < size && g[k][c]?.type === type) k++;
                    const cells = [];
                    for (let j = r; j < k; j++) cells.push({r: j, c});
                    addMatch(cells, type);
                    r = k - 1;
                }
            }
        }

        return groups.filter(g => g.cells.length > 0);
    }

    const shuffleGrid = useCallback(() => {
        if (isProcessing) return;
        
        setIsProcessing(true);
        const size = grid.length;
        // Flatten, shuffle, reshape
        const flat: GridItem[] = [];
        grid.forEach(row => row.forEach(item => { if(item) flat.push(item) }));
        
        // Fisher-Yates shuffle
        for (let i = flat.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [flat[i], flat[j]] = [flat[j], flat[i]];
        }

        const newGrid: GridState = [];
        let idx = 0;
        for (let r = 0; r < size; r++) {
            const row: (GridItem | null)[] = [];
            for (let c = 0; c < size; c++) {
                const item = flat[idx++];
                if (item) {
                    item.row = r;
                    item.col = c;
                    // Reset anims
                    item.anim = new Animated.ValueXY({ x: 0, y: 0 });
                }
                row.push(item || null);
            }
            newGrid.push(row);
        }

        if (Platform.OS !== 'web') {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
        }
        setGrid(newGrid);

        setTimeout(() => {
            setIsProcessing(false);
            // Check if matches created by shuffle
            resolveMatches(newGrid, true);
        }, 500);
    }, [grid, isProcessing]);

    const addMoves = useCallback((amount: number) => {
        setMovesLeft(m => m + amount);
    }, []);

    const activateScoreBooster = useCallback(() => {
        if (!isBoosterUsed) {
            setScoreBoosterTurns(5);
            setIsBoosterUsed(true);
        }
    }, [isBoosterUsed]);

    const destroyTile = useCallback(async (r: number, c: number) => {
        if (processingRef.current) return; // Allow even if 0 moves if it's a paid booster? Let's keep it strict for now
        if (!grid[r][c]) return;

        processingRef.current = true;
        setIsProcessing(true);
        // setMovesLeft(m => m - 1); // Boosters shouldn't cost moves usually
        
        const newGrid = [...grid.map(row => [...row])];
        
        // Mark as matched to trigger destroy
        newGrid[r][c] = { ...newGrid[r][c]!, isMatched: true };
        setGrid(newGrid);
        
        // Wait for destroy
        await new Promise(res => setTimeout(res, 400));
        
        // Remove
        const clearedGrid = newGrid.map(row => row.map(cell => cell?.isMatched ? null : cell));
        setGrid(clearedGrid);
        
        // Gravity
        await new Promise(res => setTimeout(res, 100));
        applyGravity(clearedGrid, 1);
    }, [grid]);

    return {
        grid,
        score,
        movesLeft,
        isProcessing,
        collectedCount,
        earnedStars,
        swap,
        shuffleGrid,
        addMoves,
        destroyTile,
        activateScoreBooster,
        scoreBoosterTurns,
        isBoosterUsed,
    };
}
