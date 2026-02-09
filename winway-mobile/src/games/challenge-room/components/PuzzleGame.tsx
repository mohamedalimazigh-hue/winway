import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Image, Dimensions, Animated, PanResponder, Alert } from 'react-native';
import { Text } from 'react-native';
import { getImageSource } from '@services/imageRegistry';
import { PuzzleLevel } from '@services/local/admin/puzzle';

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
        <View style={styles.pieceBorder} />
        <View style={styles.numberBadge}>
           <Text style={styles.numberText}>{piece.id + 1}</Text>
        </View>
      </View>
    </Animated.View>
  );
};

export function PuzzleGame({
  level,
  onComplete
}: {
  level: PuzzleLevel;
  onComplete: () => void;
}) {
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [gridSize, setGridSize] = useState(3);
  const [containerSize, setContainerSize] = useState(width - 40);
  const [pieceSize, setPieceSize] = useState((width - 40) / 3);
  const [isSolved, setIsSolved] = useState(false);

  const piecesRef = useRef<Piece[]>([]); // Mutable ref for PanResponder

  useEffect(() => {
    startLevel();
  }, [level]);

  function startLevel() {
    const size = level.gridSize || 3;
    setGridSize(size);
    const pSize = (width - 40) / size;
    setPieceSize(pSize);
    setContainerSize(width - 40);
    setIsSolved(false);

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

    // Shuffle logic
    const shuffled = [...newPieces];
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
  }

  function checkWin(currentPieces: Piece[]) {
    if (isSolved) return;
    const isWin = currentPieces.every(p => p.id === p.currentPos);
    if (isWin) {
      setIsSolved(true);
      onComplete();
    }
  }

  // --- Pan Responder Creator ---
  const createPanResponder = (piece: Piece, index: number) => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        piece.zIndex.setValue(10);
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
        
        const row = Math.floor(piece.currentPos / gridSize);
        const col = piece.currentPos % gridSize;
        const startX = col * pieceSize;
        const startY = row * pieceSize;
        
        const endX = startX + gesture.dx + (pieceSize / 2);
        const endY = startY + gesture.dy + (pieceSize / 2);

        const targetCol = Math.floor(endX / pieceSize);
        const targetRow = Math.floor(endY / pieceSize);

        if (
          targetCol >= 0 && targetCol < gridSize &&
          targetRow >= 0 && targetRow < gridSize
        ) {
          const targetPos = targetRow * gridSize + targetCol;
          
          if (targetPos !== piece.currentPos) {
            const targetPieceIndex = piecesRef.current.findIndex(p => p.currentPos === targetPos);
            
            if (targetPieceIndex !== -1) {
              const targetPiece = piecesRef.current[targetPieceIndex];
              
              // SWAP
              const oldPos = piece.currentPos;
              
              piece.currentPos = targetPos;
              targetPiece.currentPos = oldPos;
              
              const oldRow = Math.floor(oldPos / gridSize);
              const oldCol = oldPos % gridSize;
              
              Animated.spring(targetPiece.anim, {
                toValue: { x: oldCol * pieceSize, y: oldRow * pieceSize },
                useNativeDriver: false,
              }).start();
            }
          }
        }

        const newRow = Math.floor(piece.currentPos / gridSize);
        const newCol = piece.currentPos % gridSize;
        
        Animated.spring(piece.anim, {
          toValue: { x: newCol * pieceSize, y: newRow * pieceSize },
          useNativeDriver: false,
        }).start(() => {
          piece.zIndex.setValue(1);
          checkWin(piecesRef.current);
        });
      }
    });
  };

  return (
    <View style={styles.container}>
        <Text style={styles.hintText}>رتب التصويرة!</Text>
        <View 
            style={[styles.puzzleContainer, { width: containerSize, height: containerSize }]}
        >
            {pieces.map((p, i) => (
                <PuzzlePiece
                    key={p.id}
                    piece={p}
                    size={pieceSize}
                    fullSize={containerSize}
                    imageSource={getImageSource(level.imageKey)}
                    gridSize={gridSize}
                    panHandlers={createPanResponder(p, i).panHandlers}
                    isLocked={isSolved}
                />
            ))}
        </View>
        
        {/* Helper Image */}
        <View style={styles.previewContainer}>
            <Text style={styles.smallText}>الصورة الأصلية:</Text>
            <Image 
                source={getImageSource(level.imageKey)} 
                style={styles.previewImage}
                resizeMode="contain"
            />
        </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', width: '100%' },
  puzzleContainer: { backgroundColor: '#0f172a', borderRadius: 8, overflow: 'hidden', position: 'relative', borderWidth: 2, borderColor: '#22d3ee' },
  pieceContainer: {
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 3.84, elevation: 5,
  },
  pieceBorder: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)'
  },
  numberBadge: {
      position: 'absolute', top: 2, left: 2, backgroundColor: 'rgba(0,0,0,0.5)', 
      width: 20, height: 20, borderRadius: 10, justifyContent: 'center', alignItems: 'center'
  },
  numberText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  hintText: { fontSize: 18, color: '#fff', marginBottom: 20, fontWeight: '900', textShadowColor: '#22d3ee', textShadowRadius: 10 },
  previewContainer: { marginTop: 20, alignItems: 'center' },
  smallText: { color: '#cbd5e1', marginBottom: 5 },
  previewImage: { width: 80, height: 80, borderRadius: 8, borderWidth: 1, borderColor: '#22d3ee' }
});
