import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Image, Dimensions, Animated, PanResponder, Alert, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { useNavigation, useRoute } from '@react-navigation/native';
import { t, isRTL } from '@app/i18n';
import { Screen } from '@components/Screen';
import { Text } from '@components/Text';
import { Button } from '@components/Button';
import { Jalal } from '@components/Jalal';
import { getImageSource } from '@services/imageRegistry';
import { getPuzzleLevels, PuzzleLevel, savePuzzleLevel } from '@services/local/admin/puzzle';
import { getUserProfile, upsertUserProfile, syncUserFromCloud } from '@services/sync/userSync';
import { getCurrentUid } from '@services/local/functions';
import { callGrantGameReward } from '@services/local/functions';
import { setBestScore } from '@features/games/gamesSlice';

const { width } = Dimensions.get('window');

// --- Helper Types ---
type Piece = {
  id: number; // original index (0 to N-1)
  currentPos: number; // current grid index (0 to N-1)
  anim: Animated.ValueXY;
  zIndex: Animated.Value;
};

// --- Puzzle Piece Component ---
const PuzzlePiece = ({
  piece,
  size,
  fullSize,
  imageSource,
  gridSize,
  panHandlers,
  isLocked
}: {
  piece: Piece;
  size: number;
  fullSize: number;
  imageSource: any;
  gridSize: number;
  panHandlers: any;
  isLocked: boolean;
}) => {
  // Calculate original row/col to show correct image part
  const originalRow = Math.floor(piece.id / gridSize);
  const originalCol = piece.id % gridSize;

  return (
    <Animated.View
      {...(!isLocked ? panHandlers : {})}
      style={[
        styles.pieceContainer,
        {
          width: size,
          height: size,
          zIndex: piece.zIndex,
          transform: piece.anim.getTranslateTransform(),
          position: 'absolute',
        }
      ]}
    >
      <View style={{ width: size, height: size, overflow: 'hidden' }}>
        <Image
          source={imageSource}
          style={{
            width: fullSize,
            height: fullSize,
            transform: [
              { translateX: -originalCol * size },
              { translateY: -originalRow * size }
            ]
          }}
          resizeMode="cover"
        />
        {/* Border for better visibility */}
        <View style={styles.pieceBorder} />
        
        {/* Number Overlay */}
        <View style={styles.numberBadge}>
           <Text style={styles.numberText}>{piece.id + 1}</Text>
        </View>
      </View>
    </Animated.View>
  );
};

export function PuzzleGameScreen() {
  const dispatch = useDispatch();
  const nav = useNavigation();
  const route = useRoute<any>();
  const { isFarmLevel, config, levelId, rewardCoins } = route?.params || {};
  const [levels, setLevels] = useState<PuzzleLevel[]>([]);
  const [currentLevelIdx, setCurrentLevelIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // Game State
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [moves, setMoves] = useState(0);
  const [showWinModal, setShowWinModal] = useState(false);
  const [gridSize, setGridSize] = useState(3);
  const [containerSize, setContainerSize] = useState(width - 40);
  const [pieceSize, setPieceSize] = useState((width - 40) / 3);

  // Refs for logic
  const piecesRef = useRef<Piece[]>([]); // Mutable ref for PanResponder
  const containerLayout = useRef({ x: 0, y: 0, width: 0, height: 0 });

  useEffect(() => {
    loadLevels();
  }, []);

  async function loadLevels() {
    setLoading(true);
    
    // Sync User Profile to ensure coin rewards are additive to server balance
    const uid = await getCurrentUid();
    if (uid) {
       await syncUserFromCloud(uid);
    }

    if (isFarmLevel && config) {
      const farmLevel: PuzzleLevel = {
        id: levelId || 'farm_puzzle',
        theme: 'delice',
        imageKey: (config.imageKey || config.image || 'bmw'),
        gridSize: (config.gridSize || config.grid || 3),
        timeLimit: (config.timeLimit || config.time || 60),
        rewardCoins: (typeof rewardCoins === 'number' ? rewardCoins : 20),
        isActive: true,
        order: 1,
      };
      setLevels([farmLevel]);
      startLevel(farmLevel);
    } else {
      const all = await getPuzzleLevels();
      const active = all.filter(l => l.isActive).sort((a, b) => (a.order || 0) - (b.order || 0));
      setLevels(active);
      if (active.length > 0) {
        startLevel(active[0]);
      }
    }
    setLoading(false);
  }

  function startLevel(level: PuzzleLevel) {
    const size = level.gridSize || 3;
    setGridSize(size);
    const pSize = (width - 40) / size;
    setPieceSize(pSize);
    setContainerSize(width - 40);
    setTimeLeft(level.timeLimit);
    setMoves(0);
    setShowWinModal(false);

    // Create Pieces
    const total = size * size;
    const newPieces: Piece[] = [];
    for (let i = 0; i < total; i++) {
      const row = Math.floor(i / size);
      const col = i % size;
      newPieces.push({
        id: i,
        currentPos: i,
        anim: new Animated.ValueXY({ x: col * pSize, y: row * pSize }),
        zIndex: new Animated.Value(1),
      });
    }

    // Shuffle logic: perform random swaps
    const shuffled = [...newPieces];
    // Simple shuffle by swapping positions
    // We update 'currentPos' and 'anim' to match
    // Ideally we shuffle the array order but keep IDs
    // But here 'pieces' array index is not position. 'currentPos' is position.
    
    // Let's shuffle positions
    const positions = Array.from({ length: total }, (_, i) => i);
    positions.sort(() => Math.random() - 0.5);

    shuffled.forEach((p, i) => {
      p.currentPos = positions[i];
      const row = Math.floor(positions[i] / size);
      const col = positions[i] % size;
      p.anim.setValue({ x: col * pSize, y: row * pSize });
    });

    setPieces(shuffled);
    piecesRef.current = shuffled;
    setIsPlaying(true);
  }

  // Timer
  useEffect(() => {
    if (!isPlaying || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timer);
          handleTimeUp();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlaying, timeLeft]);

  function handleTimeUp() {
    setIsPlaying(false);
    Alert.alert(t('common.timeUp'), t('common.tryAgain'), [
      { text: t('common.retry'), onPress: () => levels[currentLevelIdx] && startLevel(levels[currentLevelIdx]) },
      { text: t('common.back'), onPress: () => nav.goBack(), style: 'cancel' }
    ]);
  }

  function checkWin(currentPieces: Piece[]) {
    const isWin = currentPieces.every(p => p.id === p.currentPos);
    if (isWin) {
      setIsPlaying(false);
      handleWin();
    }
  }

  async function handleWin() {
    const level = levels[currentLevelIdx];
    // Reward
    callGrantGameReward('puzzle', 1, level.rewardCoins);
    const uid = await getCurrentUid();
    if (uid) {
        // Save progress
        upsertUserProfile({uid, coins: (await getUserProfile(uid))?.coins! + level.rewardCoins}).catch(console.error);
    }
    
    setShowWinModal(true);
  }

  function nextLevel() {
    if (currentLevelIdx + 1 < levels.length) {
      setCurrentLevelIdx(prev => prev + 1);
      startLevel(levels[currentLevelIdx + 1]);
    } else {
      Alert.alert('Congratulations!', 'You completed all puzzle levels!');
      nav.goBack();
    }
  }

  // --- Pan Responder Creator ---
  const createPanResponder = (piece: Piece, index: number) => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        piece.zIndex.setValue(10); // Bring to front
        // Store initial offset
        const row = Math.floor(piece.currentPos / gridSize);
        const col = piece.currentPos % gridSize;
        piece.anim.setOffset({ x: col * pieceSize, y: row * pieceSize });
        piece.anim.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event(
        [null, { dx: piece.anim.x, dy: piece.anim.y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: (e, gesture) => {
        piece.anim.flattenOffset();
        
        // Calculate Drop Position relative to container
        // We assume container is at (0,0) relative to gesture for simplicity or use gesture.moveX/Y logic if needed.
        // Better: logic based on dx/dy from start.
        
        // Current actual position
        const row = Math.floor(piece.currentPos / gridSize);
        const col = piece.currentPos % gridSize;
        const startX = col * pieceSize;
        const startY = row * pieceSize;
        
        const endX = startX + gesture.dx + (pieceSize / 2);
        const endY = startY + gesture.dy + (pieceSize / 2);

        // Convert to grid index
        const targetCol = Math.floor(endX / pieceSize);
        const targetRow = Math.floor(endY / pieceSize);

        // Check bounds
        if (
          targetCol >= 0 && targetCol < gridSize &&
          targetRow >= 0 && targetRow < gridSize
        ) {
          const targetPos = targetRow * gridSize + targetCol;
          
          if (targetPos !== piece.currentPos) {
            // Find the piece at targetPos
            const targetPieceIndex = piecesRef.current.findIndex(p => p.currentPos === targetPos);
            
            if (targetPieceIndex !== -1) {
              const targetPiece = piecesRef.current[targetPieceIndex];
              
              // SWAP
              const oldPos = piece.currentPos;
              
              // Update local state references
              piece.currentPos = targetPos;
              targetPiece.currentPos = oldPos;
              
              setMoves(m => m + 1);
              
              // Animate Target to Old Pos
              const oldRow = Math.floor(oldPos / gridSize);
              const oldCol = oldPos % gridSize;
              
              Animated.spring(targetPiece.anim, {
                toValue: { x: oldCol * pieceSize, y: oldRow * pieceSize },
                useNativeDriver: false,
              }).start();
            }
          }
        }

        // Snap Dragged Piece to its (potentially new) grid slot
        const newRow = Math.floor(piece.currentPos / gridSize);
        const newCol = piece.currentPos % gridSize;
        
        Animated.spring(piece.anim, {
          toValue: { x: newCol * pieceSize, y: newRow * pieceSize },
          useNativeDriver: false,
        }).start(() => {
          piece.zIndex.setValue(1);
          // Check Win
          checkWin(piecesRef.current);
        });
      }
    });
  };

  if (loading || levels.length === 0) {
    return (
      <View style={styles.center}>
        <Text>Loading Puzzles...</Text>
      </View>
    );
  }

  const currentLevel = levels[currentLevelIdx];

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient colors={['#1e1b4b', '#4c1d95']} style={{ flex: 1 }}>
        {/* Header */}
        <View style={styles.header}>
            {!isFarmLevel && (
            <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
                <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            )}
            <Text style={styles.title}>{t(currentLevel.theme as any) || currentLevel.theme}</Text>
            <View style={styles.stats}>
                <View style={styles.badge}>
                    <Ionicons name="time" size={16} color="#fff" />
                    <Text style={styles.badgeText}>{timeLeft}s</Text>
                </View>
                <View style={styles.badge}>
                    <Ionicons name="move" size={16} color="#fff" />
                    <Text style={styles.badgeText}>{moves}</Text>
                </View>
            </View>
        </View>

        {/* Game Area */}
        <View style={styles.gameArea}>
            <View 
                style={[styles.puzzleContainer, { width: containerSize, height: containerSize }]}
                onLayout={(e) => {
                    containerLayout.current = e.nativeEvent.layout;
                }}
            >
                {pieces.map((p, i) => (
                    <PuzzlePiece
                        key={p.id}
                        piece={p}
                        size={pieceSize}
                        fullSize={containerSize}
                        imageSource={getImageSource(currentLevel.imageKey)}
                        gridSize={gridSize}
                        panHandlers={createPanResponder(p, i).panHandlers}
                        isLocked={!isPlaying}
                    />
                ))}
            </View>

            {/* Preview / Hint */}
            <View style={styles.hintContainer}>
                <Text style={styles.hintText}>الهدف:</Text>
                <Image 
                    source={getImageSource(currentLevel.imageKey)} 
                    style={styles.previewImage} 
                    resizeMode="contain"
                />
            </View>
        </View>

        {/* Win Modal */}
        <Modal visible={showWinModal} transparent animationType="fade">
             <View style={styles.modalOverlay}>
                <View style={styles.modalCard}>
                    <Jalal context="win" mood="celebrate" />
                    <Text style={styles.modalTitle}>أحسنت!</Text>
                    <Text style={styles.modalSubtitle}>لقد أكملت الصورة بنجاح</Text>
                    <Text style={{fontSize: 24, fontWeight: 'bold', color: '#d97706', marginBottom: 20}}>+{currentLevel.rewardCoins} 🪙</Text>
                    
                    <TouchableOpacity onPress={nextLevel} style={{width: '100%'}}>
                        <LinearGradient colors={['#10b981', '#059669']} style={styles.nextBtn}>
                            <Text style={{color: '#fff', fontSize: 18, fontWeight: 'bold'}}>المستوى التالي</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
             </View>
        </Modal>

        {isFarmLevel && (
            <TouchableOpacity style={styles.farmBackBtn} onPress={() => nav.goBack()}>
                <Image source={require('@assets/images/back.png')} style={styles.farmBackImg} resizeMode="contain" />
            </TouchableOpacity>
        )}

      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingTop: 50 },
  backBtn: { padding: 10, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10 },
  title: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  stats: { flexDirection: 'row', gap: 10 },
  badge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', padding: 8, borderRadius: 15, gap: 5 },
  badgeText: { color: '#fff', fontWeight: 'bold' },
  
  gameArea: { flex: 1, alignItems: 'center', paddingTop: 20 },
  puzzleContainer: { backgroundColor: '#333', borderRadius: 8, overflow: 'hidden', position: 'relative' },
  
  pieceContainer: {
    // shadow for depth
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  pieceBorder: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)'
  },

  hintContainer: { marginTop: 30, alignItems: 'center' },
  hintText: { color: '#fff', marginBottom: 10 },
  previewImage: { width: 100, height: 100, borderRadius: 10, borderWidth: 2, borderColor: '#fff' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { backgroundColor: '#fff', borderRadius: 24, padding: 30, alignItems: 'center', width: '90%' },
  modalTitle: { fontSize: 28, fontWeight: 'bold', marginVertical: 10 },
  modalSubtitle: { fontSize: 16, color: '#666', marginBottom: 20 },
  nextBtn: { padding: 15, borderRadius: 15, alignItems: 'center', justifyContent: 'center', width: '100%' },

  numberBadge: {
    position: 'absolute',
    top: 5,
    left: 5,
    backgroundColor: '#fff',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100, // Increased zIndex
    elevation: 10, // Added elevation for Android
    borderWidth: 1,
    borderColor: '#000',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  numberText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  farmBackBtn: { position: 'absolute', bottom: 10, left: 10, width: 140, height: 140, zIndex: 999 },
  farmBackImg: { width: '100%', height: '100%' },
});
