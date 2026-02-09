import React, {useEffect, useState, useRef} from 'react';
import {Screen} from '@components/Screen';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {View, StyleSheet, TextInput, Alert, KeyboardAvoidingView, Platform, ScrollView} from 'react-native';
import {io, Socket} from 'socket.io-client';
import {useSelector} from 'react-redux';
import {RootState} from '@app/store';
import {Jalal} from '@components/Jalal';
import {isRTL, t} from '@app/i18n';
import {SERVER_URL} from '../../config';

export function LiveGameScreen() {
  const user = useSelector((s: RootState) => s.profile.profile);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [gameState, setGameState] = useState<any>({status: 'idle'});
  const [guess, setGuess] = useState('');
  const [lastGuess, setLastGuess] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [remainMs, setRemainMs] = useState<number>(0);
  const remainRef = useRef<any>(null);

  useEffect(() => {
    const newSocket = io(`${SERVER_URL}/guess`, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 20,
      reconnectionDelay: 1000,
    });
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to Live Game Server');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected');
      setIsConnected(false);
    });

    newSocket.on('connect_error', () => {
      setIsConnected(false);
    });

    newSocket.on('reconnect', () => {
      setIsConnected(true);
    });

    newSocket.on('game_state', (state) => {
      setGameState(state);
      if (state.status === 'active') {
        setLastGuess(null);
      }
      if (state.status === 'scheduled') {
        const endTs = state.scheduledEnd || Date.now();
        if (remainRef.current) {
          clearInterval(remainRef.current);
          remainRef.current = null;
        }
        remainRef.current = setInterval(() => {
          const r = Math.max(0, endTs - Date.now());
          setRemainMs(r);
          if (r <= 0 && remainRef.current) {
            clearInterval(remainRef.current);
            remainRef.current = null;
          }
        }, 250);
      } else {
        if (remainRef.current) {
          clearInterval(remainRef.current);
          remainRef.current = null;
        }
        setRemainMs(0);
      }
    });

    newSocket.on('game_winner', ({user: winner, answer}) => {
      Alert.alert('🏆 We have a Winner!', `${winner.username} guessed correctly: ${answer}`);
    });

    return () => {
      newSocket.disconnect();
    };
  }, []);

  function sendGuess() {
    if (!socket || !guess.trim()) return;
    
    if (gameState.status !== 'active') {
      Alert.alert('Not Active', 'Wait for the round to start.');
      return;
    }

    socket.emit('submit_guess', {
      user: {
        uid: user?.uid || 'anon',
        username: user?.username || 'Guest',
        avatar: user?.avatar,
      },
      text: guess
    });

    setLastGuess(guess);
    setGuess('');
  }

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{flex: 1}}>
        <ScrollView contentContainerStyle={styles.container}>
          
          <View style={styles.header}>
            <Text style={styles.title}>{t('live.title')}</Text>
            <View style={[styles.statusBadge, {backgroundColor: isConnected ? '#22c55e' : '#ef4444'}]}>
              <Text style={styles.statusText}>{isConnected ? t('live.online') : t('live.connecting')}</Text>
            </View>
          </View>

          <View style={styles.jalalArea}>
            <Jalal 
              context={
                gameState.status === 'active' ? 'live_active' : 
                gameState.status === 'finished' ? 'live_win' : 
                'live_idle'
              } 
              mood={
                gameState.status === 'active' ? 'think' : 
                gameState.status === 'finished' ? 'celebrate' : 
                'happy'
              }
              lang={isRTL() ? 'ar' : 'fr'} 
            />
            <View style={styles.speechBubble}>
              <Text style={styles.speechText}>
                {gameState.status === 'idle' 
                  ? 'المنشّط يحضّر في روحه... استنى شوية 😉' 
                  : gameState.status === 'active' 
                    ? 'ركّز مليح مع المنشّط واكتب الإجابة!' 
                    : `الفائز هو ${gameState.winner?.username || 'Unknown'}! 🎉`}
              </Text>
            </View>
          </View>

          {gameState.status === 'active' && (
            <View style={styles.gameArea}>
              <Text style={styles.questionHint}>
                {gameState.question?.text || 'شاهد المنشّط على المسرح!'}
              </Text>
              
              <TextInput
                style={styles.input}
                placeholder="اكتب تخمينك هنا..."
                placeholderTextColor="#94a3b8"
                value={guess}
                onChangeText={setGuess}
                onSubmitEditing={sendGuess}
                returnKeyType="send"
              />
              
              <Button 
                title="إرسال 🚀" 
                onPress={sendGuess} 
                style={{width: '100%', marginTop: 10}}
                disabled={!guess.trim()} 
              />

              {lastGuess && (
                <Text style={styles.lastGuess}>
                  قلت: {lastGuess} ⏳
                </Text>
              )}
            </View>
          )}

          {(gameState.status === 'idle' || gameState.status === 'scheduled') && (
            <View style={styles.idleArea}>
              <Text style={styles.idleText}>
                {gameState.status === 'scheduled'
                  ? `⏳ الإستعداد للحدث "${gameState.scheduledTitle || 'LIVE EVENT'}"`
                  : t('live.waitingRound')}
              </Text>
              <Text style={{fontSize: 40, marginTop: 20}}>⏳</Text>
              {gameState.status === 'scheduled' && (
                <View style={{marginTop: 10, backgroundColor: '#fff', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 12}}>
                  <Text style={{fontSize: 22, color: '#0f172a', fontWeight: 'bold'}}>
                    {String(Math.floor(remainMs/60000)).padStart(2, '0')}:{String(Math.floor((remainMs%60000)/1000)).padStart(2, '0')}
                  </Text>
                </View>
              )}
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {padding: 20, paddingBottom: 100, alignItems: 'center'},
  header: {width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30},
  title: {fontSize: 24, fontWeight: 'bold', color: '#1e293b'},
  statusBadge: {paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12},
  statusText: {color: '#fff', fontSize: 12, fontWeight: 'bold'},
  
  jalalArea: {alignItems: 'center', marginBottom: 30, width: '100%'},
  speechBubble: {backgroundColor: '#fff', padding: 15, borderRadius: 16, marginTop: 10, borderWidth: 2, borderColor: '#e2e8f0', width: '90%'},
  speechText: {fontSize: 16, color: '#334155', textAlign: 'center', fontWeight: '600'},

  gameArea: {width: '100%', backgroundColor: '#fff', padding: 20, borderRadius: 20, elevation: 5},
  questionHint: {fontSize: 18, color: '#6366f1', textAlign: 'center', marginBottom: 20, fontWeight: 'bold'},
  input: {backgroundColor: '#f1f5f9', padding: 15, borderRadius: 12, fontSize: 18, color: '#1e293b', textAlign: 'center', borderWidth: 1, borderColor: '#cbd5e1'},
  lastGuess: {marginTop: 15, textAlign: 'center', color: '#64748b', fontSize: 14},

  idleArea: {alignItems: 'center', marginTop: 50, opacity: 0.6},
  idleText: {fontSize: 18, color: '#64748b'},
});
