import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, Animated, ScrollView } from 'react-native';
// Fixed ScrollView import
import { Text } from '@components/Text';
import { Screen } from '@components/Screen';
import { io, Socket } from 'socket.io-client';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@app/store';
import { SERVER_URL } from '../../config';
import { refreshProfile } from '@features/profile/profileSlice';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

export function PeoplesChoiceScreen() {
  console.log('PeoplesChoiceScreen loaded, ScrollView:', !!ScrollView);
  const dispatch = useDispatch();
  const user = useSelector((s: RootState) => s.profile.profile);
  const uid = useSelector((s: RootState) => s.auth.uid);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [gameState, setGameState] = useState<any>(null);
  const [myVote, setMyVote] = useState<'A' | 'B' | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [roundResult, setRoundResult] = useState<any>(null);
  const [remainMs, setRemainMs] = useState<number>(0);
  const remainRef = useRef<any>(null);
  const pulse = useRef(new Animated.Value(1)).current;
  const resultProgressRef = useRef<any>(null);
  const [resultPct, setResultPct] = useState<number>(0);

  useEffect(() => {
    let loop: any = null;
    if (gameState?.status === 'scheduled') {
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.06, duration: 350, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1.0, duration: 350, useNativeDriver: true }),
        ])
      );
      loop.start();
    } else {
      pulse.setValue(1);
    }
    return () => {
      if (loop) loop.stop();
    };
  }, [gameState?.status, pulse]);

  useEffect(() => {
    const newSocket = io(`${SERVER_URL}/peoples`, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 20,
      reconnectionDelay: 1000,
    });
    
    newSocket.on('connect', () => {
      setIsConnected(true);
      console.log('Connected to Live Event');
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    newSocket.on('connect_error', () => {
      setIsConnected(false);
    });

    newSocket.on('reconnect', () => {
      setIsConnected(true);
    });

    newSocket.on('game_state', (state) => {
      setGameState((prev: any) => {
        if (state.status === 'voting' && state.startTime > (prev?.startTime || 0)) {
          setMyVote(null);
          setRoundResult(null);
          if (resultProgressRef.current) {
            clearInterval(resultProgressRef.current);
            resultProgressRef.current = null;
          }
          setResultPct(0);
        }
        return state;
      });
      if (state.status === 'voting' && state.endTime) {
        if (remainRef.current) {
          clearInterval(remainRef.current);
          remainRef.current = null;
        }
        const endTs = state.endTime;
        remainRef.current = setInterval(() => {
          const r = Math.max(0, endTs - Date.now());
          setRemainMs(r);
          if (r <= 0 && remainRef.current) {
            clearInterval(remainRef.current);
            remainRef.current = null;
          }
        }, 250);
      } else if (state.status === 'scheduled' && state.scheduledEnd) {
        if (remainRef.current) {
          clearInterval(remainRef.current);
          remainRef.current = null;
        }
        const endTs = state.scheduledEnd;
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
        if (resultProgressRef.current) {
          clearInterval(resultProgressRef.current);
          resultProgressRef.current = null;
        }
        setResultPct(0);
      }
    });

    newSocket.on('round_result', (result) => {
        setRoundResult(result);
        if (uid) {
          dispatch(refreshProfile(uid) as any);
        }
        if (resultProgressRef.current) {
          clearInterval(resultProgressRef.current);
          resultProgressRef.current = null;
        }
        setResultPct(0);
        const startTs = Date.now();
        resultProgressRef.current = setInterval(() => {
          const elapsed = Date.now() - startTs;
          const p = Math.min(1, elapsed / 10000);
          setResultPct(Math.round(p * 100));
          if (p >= 1 && resultProgressRef.current) {
            clearInterval(resultProgressRef.current);
            resultProgressRef.current = null;
            newSocket.emit('client_ready_next');
          }
        }, 100);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
      if (remainRef.current) {
        clearInterval(remainRef.current);
        remainRef.current = null;
      }
      if (resultProgressRef.current) {
        clearInterval(resultProgressRef.current);
        resultProgressRef.current = null;
      }
    };
  }, []);

  function handleVote(choice: 'A' | 'B') {
    if (!socket || !gameState || gameState.status !== 'voting') return;
    if (myVote) return;

    setMyVote(choice);
    socket.emit('submit_vote', {
      user: { uid, username: user?.username || 'Guest' },
      choice
    });
  }

  if (!isConnected) {
    return (
      <Screen>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={{ marginTop: 20, color: '#fff' }}>Connecting to Live Event...</Text>
        </View>
      </Screen>
    );
  }

  if (!gameState || gameState.status === 'idle') {
    return (
      <Screen>
        <LinearGradient colors={['#1e293b', '#0f172a']} style={StyleSheet.absoluteFillObject} />
        <View style={{flex: 1, padding: 20}}>
          <View style={{flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 20}}>
             <View style={{width: 10, height: 10, borderRadius: 5, backgroundColor: '#22c55e', marginRight: 8}} />
             <Text style={styles.waitingText}>في انتظار الجولة القادمة...</Text>
          </View>

          {roundResult ? (
            <ScrollView contentContainerStyle={{paddingBottom: 40}}>
              <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 20, justifyContent: 'center'}}>
              <View style={[styles.resultPanel, {flex: 1, minWidth: 300}]}>
                <Text style={styles.panelTitle}>نتيجة الجولة</Text>
                {(() => {
                  const total = Math.max(1, (roundResult.votes?.A || 0) + (roundResult.votes?.B || 0));
                  const perA = Math.round(((roundResult.votes?.A || 0) / total) * 100);
                  const perB = Math.round(((roundResult.votes?.B || 0) / total) * 100);
                  return (
                    <View style={styles.resultBarsWrap}>
                      <View style={styles.resultBarRow}>
                        <View style={styles.resultBarLabelA}>
                          <Text style={styles.resultBarLabelText}>A</Text>
                        </View>
                        <View style={styles.resultBarTrack}>
                          <View style={[styles.resultBarFillA, {width: `${perA}%`}]}>
                            <LinearGradient colors={['#3b82f6', '#60a5fa']} start={{x:0, y:0}} end={{x:1, y:0}} style={{flex: 1, borderRadius: 999}} />
                          </View>
                        </View>
                        <Text style={styles.resultBarPct}>{perA}%</Text>
                      </View>
                      <View style={styles.resultBarRow}>
                        <View style={styles.resultBarLabelB}>
                          <Text style={styles.resultBarLabelText}>B</Text>
                        </View>
                        <View style={styles.resultBarTrack}>
                          <View style={[styles.resultBarFillB, {width: `${perB}%`}]}>
                            <LinearGradient colors={['#ef4444', '#f87171']} start={{x:0, y:0}} end={{x:1, y:0}} style={{flex: 1, borderRadius: 999}} />
                          </View>
                        </View>
                        <Text style={styles.resultBarPct}>{perB}%</Text>
                      </View>
                    </View>
                  );
                })()}
                <View style={{marginTop: 16, padding: 12, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 8}}>
                    <Text style={{color: '#94a3b8', textAlign: 'center'}}>اختيارك</Text>
                    <Text style={{color: '#fff', fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginVertical: 4}}>{myVote || '-'}</Text>
                    <Text style={{color: myVote === roundResult.majority || !roundResult.majority ? '#4ade80' : '#f87171', fontWeight: 'bold', fontSize: 16, textAlign: 'center'}}>
                    {roundResult.majority
                        ? (myVote === roundResult.majority ? '+3 نقاط' : '0 نقاط')
                        : '+1 نقطة (تعادل)'}
                    </Text>
                </View>
                
                <View style={styles.resultCountdownWrap}>
                  <Text style={styles.resultCountdownMsg}>تجهّز للسؤال الجاي…</Text>
                  <View style={styles.resultCountdownTrack}>
                    <View style={[styles.resultCountdownFill, {width: `${resultPct}%`}]}>
                      <LinearGradient colors={['#22c55e', '#f59e0b']} start={{x:0, y:0}} end={{x:1, y:0}} style={{flex: 1, borderRadius: 999}} />
                    </View>
                  </View>
                </View>
              </View>
              <View style={[styles.resultPanel, {width: '100%', maxWidth: 400, flex: 1, minWidth: 300}]}>
                <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 12}}>
                  <Ionicons name="trophy" size={24} color="#fbbf24" />
                  <Text style={[styles.panelTitle, {fontSize: 20}]}>أفضل 10</Text>
                </View>
                <View style={{marginTop: 0}}>
                  {(roundResult.leaderboard || []).slice(0, 10).map((item: any, i: number) => (
                    <View key={i} style={[styles.lbRow, i === 0 ? {backgroundColor: 'rgba(251,191,36,0.1)'} : i === 1 ? {backgroundColor: 'rgba(148,163,184,0.1)'} : i === 2 ? {backgroundColor: 'rgba(244,114,182,0.1)'} : null]}>
                      <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                          <Text style={[styles.lbRank, i === 0 ? {color: '#fbbf24', fontSize: 18} : i === 1 ? {color: '#94a3b8', fontSize: 16} : i === 2 ? {color: '#f472b6', fontSize: 16} : {color: '#64748b'}]}>#{i + 1}</Text>
                          <Text style={[styles.lbName, i < 3 && {fontWeight: 'bold', color: '#fff'}]}>{item.username || item.uid}</Text>
                      </View>
                      <Text style={styles.lbScore}>{item.score}</Text>
                    </View>
                  ))}
                  {(roundResult.leaderboard || []).length === 0 && (
                    <View style={{padding: 20, alignItems: 'center'}}>
                        <Text style={{color: '#cbd5e1'}}>لا توجد بيانات ترتيب بعد</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
            </ScrollView>
          ) : (
            <View style={styles.center}>
              <View style={{width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center', marginBottom: 20}}>
                <Text style={{ fontSize: 60 }}>⏳</Text>
              </View>
              <Text style={[styles.waitingText, {fontSize: 24, fontWeight: 'bold'}]}>في انتظار الجولة القادمة...</Text>
              <Text style={{color: '#94a3b8', marginTop: 10}}>خليك مستعد، الأسئلة جاية!</Text>
            </View>
          )}
        </View>
      </Screen>
    );
  }

  if (gameState.status === 'scheduled') {
    const mins = String(Math.floor(remainMs / 60000)).padStart(2, '0');
    const secs = String(Math.floor((remainMs % 60000) / 1000)).padStart(2, '0');
    return (
      <Screen>
        <View style={{flex: 1}}>
          <LinearGradient colors={['#0ea5e9', '#6d28d9']} start={{x:0, y:0}} end={{x:1, y:1}} style={StyleSheet.absoluteFillObject} />
          <View style={styles.center}>
            <View style={styles.countdownCard}>
              <View style={styles.liveBadge}>
                <Text style={styles.liveText}>LIVE</Text>
              </View>
              <View style={{alignItems: 'center'}}>
                <Text style={styles.countdownTitle}>التحدّي يبدأ بعد قليل</Text>
                <Animated.Text style={[styles.countdownTimer, {transform: [{scale: pulse}]}]}>
                  {mins}:{secs}
                </Animated.Text>
                <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 10}}>
                  <Ionicons name="time-outline" size={18} color="#93c5fd" style={{marginRight: 6}} />
                  <Text style={styles.countdownSub}>{gameState.scheduledTitle || 'حدث مباشر'}</Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </Screen>
    );
  }

  if (gameState.status === 'voting' && gameState.question) {
    const { text, options } = gameState.question;
    const mins = String(Math.floor(remainMs / 60000)).padStart(2, '0');
    const secs = String(Math.floor((remainMs % 60000) / 1000)).padStart(2, '0');
    const totalMs = Math.max(1, (gameState.endTime || Date.now()) - (gameState.startTime || Date.now()));
    const pctLeft = Math.max(0, Math.min(100, Math.round((remainMs / totalMs) * 100)));
    return (
      <Screen>
        <View style={styles.container}>
          <View style={styles.questionBox}>
             <Text style={styles.questionText}>{text}</Text>
             <Text style={{textAlign: 'center', marginTop: 8, color: '#64748b'}}>{mins}:{secs}</Text>
             <View style={styles.timeBarWrap}>
               <View style={styles.timeBarTrack}>
                 <View style={[styles.timeBarFill, {width: `${pctLeft}%`}]}>
                   <LinearGradient colors={['#22c55e', '#f59e0b']} start={{x:0, y:0}} end={{x:1, y:0}} style={{flex: 1, borderRadius: 999}} />
                 </View>
               </View>
               <Text style={styles.timeBarLabel}>وقتك يطير…</Text>
             </View>
          </View>

          <View style={styles.optionsContainer}>
             {/* Option A */}
             <TouchableOpacity 
                style={[styles.optionBtn, myVote === 'A' && styles.selectedOption, myVote && myVote !== 'A' && styles.disabledOption]} 
                onPress={() => handleVote('A')}
                disabled={!!myVote}
             >
                 <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.gradientBtn}>
                     <Text style={styles.optionLabel}>A</Text>
                     <Text style={styles.optionText}>{options.A}</Text>
                 </LinearGradient>
             </TouchableOpacity>

             {/* Option B */}
             <TouchableOpacity 
                style={[styles.optionBtn, myVote === 'B' && styles.selectedOption, myVote && myVote !== 'B' && styles.disabledOption]} 
                onPress={() => handleVote('B')}
                disabled={!!myVote}
             >
                 <LinearGradient colors={['#ef4444', '#dc2626']} style={styles.gradientBtn}>
                     <Text style={styles.optionLabel}>B</Text>
                     <Text style={styles.optionText}>{options.B}</Text>
                 </LinearGradient>
             </TouchableOpacity>
          </View>
          
          {myVote && (
              <Text style={styles.votedText}>صوّتّ لـ {myVote}</Text>
          )}
        </View>
      </Screen>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  container: { flex: 1, padding: 20, justifyContent: 'center' },
  waitingText: { color: '#fff', fontSize: 20, marginTop: 20, textAlign: 'center' },
  
  questionBox: { backgroundColor: '#fff', padding: 20, borderRadius: 16, marginBottom: 40, elevation: 5 },
  questionText: { fontSize: 24, fontWeight: 'bold', color: '#1e293b', textAlign: 'center' },

  optionsContainer: { gap: 20 },
  optionBtn: { height: 100, borderRadius: 16, elevation: 5 },
  gradientBtn: { flex: 1, borderRadius: 16, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 },
  optionLabel: { fontSize: 40, fontWeight: '900', color: 'rgba(255,255,255,0.3)', marginRight: 20 },
  optionText: { fontSize: 24, fontWeight: 'bold', color: '#fff', flex: 1 },

  selectedOption: { transform: [{ scale: 1.05 }], borderWidth: 4, borderColor: '#fbbf24' },
  disabledOption: { opacity: 0.5 },
  votedText: { color: '#fbbf24', fontSize: 18, textAlign: 'center', marginTop: 30, fontWeight: 'bold' },

  resultBox: { marginTop: 40, backgroundColor: 'rgba(0,0,0,0.5)', padding: 20, borderRadius: 12, width: '100%', alignItems: 'center' },
  resultTitle: { color: '#fbbf24', fontSize: 20, fontWeight: 'bold', marginBottom: 10 },
  resultPanel: { backgroundColor: 'rgba(30, 41, 59, 0.7)', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  panelTitle: { color: '#fbbf24', fontSize: 18, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },
  percBox: { flex: 1, borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
  percLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 20, fontWeight: '900' },
  percValue: { color: '#fff', fontSize: 28, fontWeight: 'bold' },
  lbRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  lbRank: { color: '#fbbf24', fontWeight: 'bold', width: 24, textAlign: 'center' },
  lbName: { color: '#fff', flex: 1, marginLeft: 8 },
  lbScore: { color: '#22c55e', fontWeight: 'bold', width: 50, textAlign: 'right' },
  countdownTitle: { color: '#fff', fontSize: 22, marginBottom: 10, textAlign: 'center' },
  countdownTimer: { color: '#fbbf24', fontSize: 48, fontWeight: 'bold', textAlign: 'center' },
  countdownSub: { color: '#cbd5e1', fontSize: 16, marginTop: 8, textAlign: 'center' },
  countdownCard: { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', paddingVertical: 24, paddingHorizontal: 20, width: '88%', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: {width: 0, height: 6} },
  liveBadge: { position: 'absolute', top: -12, right: -12, backgroundColor: '#ef4444', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, elevation: 6 },
  liveText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
  timeBarWrap: { marginTop: 12, alignItems: 'center' },
  timeBarTrack: { width: '100%', height: 12, backgroundColor: '#e2e8f0', borderRadius: 999, overflow: 'hidden' },
  timeBarFill: { height: '100%', borderRadius: 999 },
  timeBarLabel: { color: '#64748b', fontSize: 12, marginTop: 6 },
  resultCountdownWrap: { marginTop: 16 },
  resultCountdownMsg: { color: '#cbd5e1', fontSize: 14, textAlign: 'center', marginBottom: 8 },
  resultCountdownTrack: { width: '100%', height: 12, backgroundColor: '#e2e8f0', borderRadius: 999, overflow: 'hidden' },
  resultCountdownFill: { height: '100%', borderRadius: 999 },
  resultBarsWrap: { marginTop: 12, gap: 12 },
  resultBarRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  resultBarLabelA: { width: 36, height: 36, borderRadius: 999, backgroundColor: '#2563eb', alignItems: 'center', justifyContent: 'center' },
  resultBarLabelB: { width: 36, height: 36, borderRadius: 999, backgroundColor: '#dc2626', alignItems: 'center', justifyContent: 'center' },
  resultBarLabelText: { color: '#fff', fontWeight: '900', fontSize: 18 },
  resultBarTrack: { flex: 1, height: 14, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 999, overflow: 'hidden' },
  resultBarFillA: { height: '100%', borderRadius: 999 },
  resultBarFillB: { height: '100%', borderRadius: 999 },
  resultBarPct: { color: '#fff', fontWeight: 'bold', width: 60, textAlign: 'right' },
});
