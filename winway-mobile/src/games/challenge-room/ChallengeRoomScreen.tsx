import React, { useEffect, useMemo, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Alert, LayoutAnimation, Platform, UIManager, StatusBar, ScrollView } from 'react-native';
import { Screen } from '@components/Screen';
import { Input } from '@components/Input';
import { Button } from '@components/Button';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSelector } from 'react-redux';
import { RootState } from '@app/store';
import { io } from 'socket.io-client';
import { SERVER_URL } from '../../config';
import { MCQGame } from './components/MCQGame';
import { ImageWordGame } from './components/ImageWordGame';
import { PuzzleGame } from './components/PuzzleGame';
import { MemoryGame } from './components/MemoryGame';
import QRCode from 'react-native-qrcode-svg';
import { SpaceBackground } from '@components/SpaceBackground';

type Player = { id: string; name: string; score: number; avatar?: string; isHost?: boolean };
type Stage =
  | { id: number; type: 'mcq'; data: { question: string; options: string[] }; timeLimit: number }
  | { id: number; type: 'image_word'; data: { image: string; options: string[] }; timeLimit: number }
  | { id: number; type: 'puzzle'; data: any; timeLimit: number }
  | { id: number; type: 'memory'; data: any; timeLimit: number };

if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

const FEATURED_CHALLENGES = [
    { id: 'football', name: 'تحدي الكورة', points: '+50', time: 'جاوب في 30 ثانية', icon: 'football', color: '#3b82f6', rating: 3 },
    { id: 'quiz', name: 'تحدي كويز', points: '+75', time: 'جاوب في 45 ثانية', icon: 'bulb', color: '#f59e0b', rating: 3 },
    { id: 'speed', name: 'تحدي السرعة', points: '+40', time: 'جاوب في 20 ثانية', icon: 'stopwatch', color: '#ef4444', rating: 3 },
];

export function ChallengeRoomScreen() {
  const uid = useSelector((s: RootState) => s.auth.uid);
  const profile = useSelector((s: RootState) => s.profile.profile);
  const defaultName = profile?.username || 'لاعب';

  const [socket, setSocket] = useState<any>(null);
  const [roomId, setRoomId] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [roomName, setRoomName] = useState('غرفة التحدّي');
  const [players, setPlayers] = useState<Player[]>([]);
  const [isHost, setIsHost] = useState(false);
  const [currentStage, setCurrentStage] = useState<Stage | null>(null);
  const [leaderboard, setLeaderboard] = useState<Player[]>([]);
  const [stageMessage, setStageMessage] = useState<string | null>(null);
  const [themes, setThemes] = useState<any[]>([]);
  const [selectedThemeId, setSelectedThemeId] = useState<string | null>(null);
  
  // Timer & Score Logic
  const [timeLeft, setTimeLeft] = useState(0);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const prevScoresRef = useRef<Record<string, number>>({});

  useEffect(() => {
    if (currentStage?.timeLimit) {
        setTimeLeft(currentStage.timeLimit);
    }
  }, [currentStage]);

  useEffect(() => {
    if (!timeLeft || !currentStage || stageMessage === 'انتهت المرحلة') return;
    const timer = setInterval(() => {
        setTimeLeft(t => t > 0 ? t - 1 : 0);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, currentStage, stageMessage]);

  useEffect(() => {
    console.log('Initializing Challenge Socket with URL:', SERVER_URL);
    const s = io(`${SERVER_URL}/challenge`, {
       transports: ['websocket', 'polling'], // Allow polling fallback
       forceNew: true,
    });
    setSocket(s);

    s.on('connect', () => {
        console.log('Connected to Challenge Socket:', s.id);
        s.emit('get_themes', {}, (data: any[]) => {
            console.log('Themes loaded:', data);
            setThemes(data || []);
        });
    });

    s.on('connect_error', (err) => {
        console.error('Challenge Socket Connection Error:', err);
    });

    s.on('room_update', (payload: { players: Player[] }) => {
      console.log('Room Update:', payload);
      setPlayers(payload.players || []);
      const hostId = payload.players.find(p => (p as any).isHost)?.id;
      // We rely on uid for host check primarily, fallback to socket.id
      const myId = uid || s.id;
      setIsHost(Boolean(hostId && hostId === myId));
    });
    s.on('game_started', () => {
      console.log('Game Started');
      setStageMessage('بدأت اللعبة');
      setLeaderboard([]);
    });
    s.on('stage_data', ({ stage }: { stage: Stage }) => {
      console.log('Stage Data:', stage);
      setCurrentStage(stage);
      setStageMessage(null);
    });
    s.on('next_stage', ({ stage }: { stage: Stage }) => {
      console.log('Next Stage:', stage);
      setCurrentStage(stage);
      setStageMessage(null);
    });
    s.on('stage_result', (data: any) => {
      console.log('Stage Result:', data);
      setStageMessage('انتهت المرحلة');
      if (data?.leaderboard) {
          const newScores: Record<string, number> = {};
          data.leaderboard.forEach((p: Player) => newScores[p.id] = p.score);
          
          const myId = uid || s.id || '';
          const oldScore = prevScoresRef.current[myId] || 0;
          const newScore = newScores[myId] || 0;
          setEarnedPoints(newScore - oldScore);
          
          prevScoresRef.current = newScores;
          
          if (Platform.OS !== 'web') {
             LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          }
          setLeaderboard(data.leaderboard);
      }
    });
    s.on('game_finished', ({ leaderboard }: { leaderboard: Player[] }) => {
      console.log('Game Finished:', leaderboard);
      setStageMessage('انتهت اللعبة');
      setLeaderboard(leaderboard || []);
      setCurrentStage(null);
    });
    return () => {
      console.log('Disconnecting Challenge Socket');
      s.disconnect();
    };
  }, [uid]);

  function handleCreateRoom() {
    if (!socket) return;
    if (!socket.connected) {
        console.warn('Cannot create room: Socket not connected');
        return Alert.alert('خطأ', 'غير متصل بالسيرفر');
    }
    
    console.log('Creating Room:', { userId: uid, roomName, themeId: selectedThemeId });
    socket.emit(
      'create_room',
      { userId: uid, hostName: defaultName, roomName: roomName || 'غرفة', themeId: selectedThemeId },
      (res: any) => {
        console.log('Create Room Response:', res);
        if (!res?.success) return Alert.alert('خطأ', 'تعذّر إنشاء الغرفة');
        setRoomId(res.roomId);
        setLeaderboard([]);
        setStageMessage(null);
        setIsHost(true);
        
        // Optimistic host set
        setPlayers([{
            id: uid || socket.id,
            name: defaultName,
            score: 0,
            isHost: true
        }]);
      }
    );
  }

  function handleJoinRoom() {
    if (!socket || !joinCode) return;
    if (!socket.connected) {
        console.warn('Cannot join room: Socket not connected');
        return Alert.alert('خطأ', 'غير متصل بالسيرفر');
    }
    
    console.log('Joining Room:', { roomId: joinCode, userId: uid });
    socket.emit('join_room', { roomId: joinCode, userId: uid, playerName: defaultName }, (res: any) => {
      console.log('Join Room Response:', res);
      if (!res?.success) {
        return Alert.alert('خطأ', res?.error || 'تعذّر الانضمام');
      }
      setRoomId(joinCode);
      setLeaderboard([]);
      setStageMessage(null);
      const playersList = (res.room?.players as any[]) || [];
      setPlayers(playersList);
      const hostId = playersList.find(p => p.isHost)?.id;
      const myId = uid || socket.id;
      setIsHost(Boolean(hostId && hostId === myId));
    });
  }

  function handleStartGame() {
    if (!socket || !roomId) return;
    socket.emit('start_game', { roomId });
  }

  function submitAnswer(answer: any) {
    if (!socket || !roomId || !currentStage) return;
    socket.emit('submit_answer', { roomId, stageId: currentStage.id, answer, timeSpent: 0 });
  }

  const header = useMemo(() => {
    // If inside a room/game, show simple header or custom one
    if (roomId) {
      return (
        <View style={styles.headerSimple}>
           <TouchableOpacity onPress={() => {
                   setRoomId('');
                   setJoinCode('');
                   setCurrentStage(null);
                   setPlayers([]);
                   setLeaderboard([]);
                   setStageMessage(null);
                   socket?.emit('leave_room', { roomId });
               }} style={styles.closeBtn}>
                   <Ionicons name="arrow-back" size={24} color="#fff" />
               </TouchableOpacity>
               <Text style={styles.headerTitleSimple}>قاعة الانتظار</Text>
               <View style={{width: 24}} /> 
            </View>
          );
    }
    return (
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={styles.headerIconContainer}>
            <Ionicons name="game-controller" size={24} color="#fff" />
          </View>
          <Text style={styles.headerTitle}>تحدي راس</Text>
        </View>
        
        <View style={styles.proBadge}>
             <View style={styles.proPill}>
                 <Ionicons name="flash" size={14} color="#facc15" />
                 <Text style={{color: '#fff', fontWeight: 'bold', marginLeft: 4}}>Pro</Text>
             </View>
             <View style={styles.trophyPill}>
                 <Ionicons name="trophy" size={16} color="#facc15" />
                 <Text style={{color: '#fff', fontWeight: 'bold', marginLeft: 4}}>150</Text>
             </View>
        </View>
      </View>
    );
  }, [roomId]);

  return (
    <View style={{flex: 1}}>
      <StatusBar barStyle="light-content" />
      <SpaceBackground>
        <Screen gradient={false} style={{backgroundColor: 'transparent', padding: 0}}>
          {header}
          {!roomId ? (
            <ScrollView style={styles.section} contentContainerStyle={{paddingBottom: 40}}>
              {/* Create Room Card */}
              <LinearGradient
                colors={['rgba(59, 130, 246, 0.2)', 'rgba(37, 99, 235, 0.1)']}
                style={styles.neonCard}
                start={{x:0, y:0}} end={{x:1, y:1}}
              >
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12}}>
                    <Ionicons name="sparkles" size={18} color="#facc15" />
                    <Text style={styles.cardTitle}>إسنع غرفة</Text>
                </View>
                
                <Text style={styles.labelTitle}>إنشاء غرفة</Text>
                <Input 
                    value={roomName} 
                    onChangeText={setRoomName} 
                    style={styles.darkInput}
                    labelStyle={styles.darkLabel}
                    placeholder="غرفة التحدي"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                />
                
                <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 15, marginBottom: 15}}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 10}}>
                        <TouchableOpacity 
                            onPress={() => setSelectedThemeId(null)}
                        >
                             <LinearGradient
                                colors={!selectedThemeId ? ['#3b82f6', '#2563eb'] : ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
                                style={styles.themeCapsule}
                             >
                                <Ionicons name="shuffle" size={16} color={!selectedThemeId ? '#fff' : '#94a3b8'} />
                                <Text style={[styles.themeCapsuleText, !selectedThemeId && {color: '#fff'}]}>متنوع (اغشوا)</Text>
                             </LinearGradient>
                        </TouchableOpacity>

                        {themes.map(t => (
                            <TouchableOpacity 
                                key={t.id}
                                onPress={() => setSelectedThemeId(t.id)}
                            >
                                <LinearGradient
                                    colors={selectedThemeId === t.id ? ['#3b82f6', '#2563eb'] : ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
                                    style={styles.themeCapsule}
                                >
                                    <Ionicons name={t.id === 'football' ? 'football' : 'planet'} size={16} color={selectedThemeId === t.id ? '#fff' : '#94a3b8'} />
                                    <Text style={[styles.themeCapsuleText, selectedThemeId === t.id && {color: '#fff'}]}>{t.name}</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        ))}
                        
                        {!themes.find(t => t.id === 'koora') && (
                            <TouchableOpacity 
                                onPress={() => setSelectedThemeId('koora')}
                            >
                                <LinearGradient
                                    colors={selectedThemeId === 'koora' ? ['#3b82f6', '#2563eb'] : ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
                                    style={styles.themeCapsule}
                                >
                                    <Ionicons name="football" size={16} color={selectedThemeId === 'koora' ? '#fff' : '#94a3b8'} />
                                    <Text style={[styles.themeCapsuleText, selectedThemeId === 'koora' && {color: '#fff'}]}>koora</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        )}
                    </ScrollView>
                    
                    <View style={styles.timeCapsule}>
                        <Ionicons name="play-circle-outline" size={16} color="#fff" />
                        <Text style={{color: '#fff', fontSize: 12, marginLeft: 4}}>2 دقيقة</Text>
                    </View>
                </View>

                <TouchableOpacity onPress={handleCreateRoom} activeOpacity={0.8}>
                    <LinearGradient
                        colors={['#3b82f6', '#1d4ed8']}
                        style={styles.createBtnGradient}
                        start={{x:0, y:0}} end={{x:0, y:1}}
                    >
                        {/* Top Highlight for 3D effect */}
                        <LinearGradient
                           colors={['rgba(255,255,255,0.4)', 'rgba(255,255,255,0)']}
                           style={{position: 'absolute', top: 0, left: 0, right: 0, height: 20}}
                        />
                        
                        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                             <Text style={styles.createBtnText}>إنشاء</Text>
                             <Ionicons name="sparkles" size={18} color="#fff" style={{opacity: 0.8}} />
                        </View>
                        
                        {/* Shine Effect */}
                        <View style={styles.shineEffect} />
                        
                        {/* Bottom Glow */}
                        <LinearGradient
                            colors={['rgba(59, 130, 246, 0)', 'rgba(59, 130, 246, 0.6)']}
                            style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: 10}}
                        />
                    </LinearGradient>
                </TouchableOpacity>
              </LinearGradient>
              
              <LinearGradient
                colors={['rgba(168, 85, 247, 0.1)', 'rgba(147, 51, 234, 0.05)']}
                style={[styles.neonCard, {borderColor: 'rgba(168, 85, 247, 0.3)'}]}
                start={{x:0, y:0}} end={{x:1, y:1}}
              >
                <Text style={styles.labelTitle}>الانضمام لغرفة</Text>
                <View style={{flexDirection: 'row', gap: 10}}>
                    <View style={{flex: 1}}>
                        <Input 
                            value={joinCode} 
                            onChangeText={setJoinCode} 
                            placeholder="أدخل الرمز هنا .."
                            style={styles.darkInput}
                            labelStyle={styles.darkLabel}
                            placeholderTextColor="rgba(255,255,255,0.4)"
                        />
                    </View>
                    <TouchableOpacity style={styles.qrBtn}>
                        <Ionicons name="qr-code" size={24} color="#fff" />
                    </TouchableOpacity>
                </View>
                
                <View style={{flexDirection: 'row', gap: 10, marginTop: 15}}>
                    <TouchableOpacity style={{flex: 1}} onPress={handleJoinRoom} activeOpacity={0.8}>
                         <LinearGradient
                            colors={['#10b981', '#059669']}
                            style={styles.actionBtn}
                            start={{x:0, y:0}} end={{x:0, y:1}}
                         >
                             {/* Highlight */}
                             <LinearGradient colors={['rgba(255,255,255,0.4)', 'rgba(255,255,255,0)']} style={{position: 'absolute', top: 0, left: 0, right: 0, height: 15}} />
                             
                             <Text style={styles.actionBtnText}>انضمام</Text>
                             
                             {/* Shine */}
                             <View style={styles.smallShineEffect} />
                         </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={{flex: 1}} onPress={() => {}} activeOpacity={0.8}>
                         <LinearGradient
                            colors={['#d946ef', '#c026d3']}
                            style={styles.actionBtn}
                            start={{x:0, y:0}} end={{x:0, y:1}}
                         >
                             {/* Highlight */}
                             <LinearGradient colors={['rgba(255,255,255,0.4)', 'rgba(255,255,255,0)']} style={{position: 'absolute', top: 0, left: 0, right: 0, height: 15}} />
                             
                             <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                                <Text style={styles.actionBtnText}>مسح QR</Text>
                                <Ionicons name="scan" size={16} color="#fff" />
                             </View>

                             {/* Shine */}
                             <View style={styles.smallShineEffect} />
                         </LinearGradient>
                    </TouchableOpacity>
                </View>
              </LinearGradient>

              <Text style={styles.sectionHeader}>التحديات</Text>
              
              <View style={{gap: 12}}>
                  {FEATURED_CHALLENGES.map((challenge) => (
                      <LinearGradient
                          key={challenge.id}
                          colors={['rgba(30, 41, 59, 0.6)', 'rgba(15, 23, 42, 0.8)']}
                          style={styles.challengeRow}
                      >
                        <TouchableOpacity style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                          <View style={styles.challengeIconBox}>
                              <Ionicons name={challenge.icon as any} size={32} color="#fff" />
                          </View>
                          <View style={{flex: 1}}>
                              <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
                                  <Text style={styles.challengeName}>{challenge.name}</Text>
                                  <View style={{flexDirection: 'row'}}>
                                      {[1,2,3].map(i => <Ionicons key={i} name="star" size={12} color="#facc15" />)}
                                  </View>
                              </View>
                              <Text style={styles.challengeTime}>{challenge.time}</Text>
                              <View style={styles.progressBar}>
                                  <View style={[styles.progressFill, {width: '60%', backgroundColor: challenge.color}]} />
                              </View>
                          </View>
                          <View style={{alignItems: 'flex-end', justifyContent: 'center'}}>
                               <Text style={styles.pointsLabel}>{challenge.points}</Text>
                          </View>
                        </TouchableOpacity>
                      </LinearGradient>
                  ))}
              </View>

            </ScrollView>
          ) : (
            <View style={styles.containerFull}>
              {!currentStage && !leaderboard.length && (
                 <View style={styles.lobbyContainer}>
                    <View style={styles.roomCard}>
                        <Text style={styles.roomNameTitle}>{roomName}</Text>
                        <Text style={styles.roomCodeLabel}>رمز الغرفة</Text>
                        <TouchableOpacity style={styles.codeContainer} onPress={() => {
                            Alert.alert('تم النسخ', `Room Code: ${roomId}`);
                        }}>
                            <Text style={styles.codeText}>{roomId}</Text>
                            <Ionicons name="copy-outline" size={24} color="#22d3ee" />
                        </TouchableOpacity>
                        <Text style={styles.shareHint}>شارك هذا الرمز مع أصدقائك</Text>
                        
                        {roomId ? (
                            <View style={{ marginTop: 20, padding: 12, backgroundColor: '#fff', borderRadius: 16 }}>
                                <QRCode value={roomId} size={140} color="black" backgroundColor="white" />
                            </View>
                        ) : null}
                    </View>
                    
                    <Text style={styles.playersTitle}>اللاعبون ({players.length})</Text>
                    <FlatList
                        data={players}
                        keyExtractor={(p) => p.id}
                        contentContainerStyle={{ gap: 12, paddingBottom: 180 }}
                        renderItem={({ item }) => {
                            const isMe = item.id === (uid || socket?.id);
                            return (
                                <View style={styles.playerCard}>
                                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                                        <View style={styles.avatarCircle}>
                                            <Ionicons name="person" size={20} color="#0f172a" />
                                        </View>
                                        <View>
                                            <Text style={styles.playerName}>
                                                {item.name} {isMe ? '(أنت)' : ''}
                                            </Text>
                                            {item.isHost && <Text style={styles.hostLabel}>مضيف</Text>}
                                        </View>
                                    </View>
                                    <View style={{alignItems: 'flex-end', gap: 4}}>
                                        <View style={[styles.statusBadge, {backgroundColor: item.isHost ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255,255,255,0.1)'}]}>
                                            <Text style={[styles.statusText, {color: item.isHost ? '#4ade80' : '#94a3b8'}]}>
                                                {item.isHost ? 'جاهز' : 'انتظار'}
                                            </Text>
                                        </View>
                                        <Text style={{color: '#facc15', fontSize: 12, fontWeight: '700'}}>{item.score} 🏆</Text>
                                    </View>
                                </View>
                            );
                        }}
                    />
                    
                    {isHost && (
                        <View style={styles.footerBtn}>
                            <Button 
                                title="إطلاق التحدي 🚀" 
                                onPress={handleStartGame} 
                                style={{borderRadius: 30, shadowColor: '#d946ef', shadowOpacity: 0.5, shadowRadius: 15, elevation: 10}} 
                                size="large" 
                            />
                        </View>
                    )}
                 </View>
              )}

              {currentStage && stageMessage !== 'انتهت المرحلة' ? (
                <View style={styles.stageContainer}>
                  <View style={styles.stageHeader}>
                     <Text style={styles.stageTitle}>المرحلة {currentStage.id}</Text>
                     <View style={styles.timerBadge}>
                        <Ionicons name="time-outline" size={18} color="#fff" />
                        <Text style={{color: '#fff', fontWeight: '800', fontSize: 16}}>{timeLeft}s</Text>
                     </View>
                  </View>
                  
                  <View style={styles.gameContent}>
                      {currentStage.type === 'mcq' && (
                        <MCQGame
                          question={{
                            question: (currentStage as any).data.question,
                            options: (currentStage as any).data.options
                          }}
                          onAnswer={(idx) => submitAnswer(idx)}
                        />
                      )}
                      {currentStage.type === 'image_word' && (
                        <ImageWordGame
                          data={{
                            image: (currentStage as any).data.image,
                            options: (currentStage as any).data.options
                          }}
                          onAnswer={(txt) => submitAnswer(txt)}
                        />
                      )}
                      {currentStage.type === 'puzzle' && (
                        <View style={{ alignItems: 'center' }}>
                          <PuzzleGame
                            level={(currentStage as any).data}
                            onComplete={() => submitAnswer(true)}
                          />
                        </View>
                      )}
                      {currentStage.type === 'memory' && (
                        <View style={{ alignItems: 'center' }}>
                          <MemoryGame
                            level={(currentStage as any).data}
                            onComplete={() => submitAnswer(true)}
                          />
                        </View>
                      )}
                  </View>
                </View>
              ) : null}

              {stageMessage === 'انتهت المرحلة' && leaderboard.length > 0 && (
                <View style={styles.resultContainer}>
                     <View style={{alignItems: 'center', marginTop: 40, marginBottom: 30}}>
                        {earnedPoints > 0 ? (
                             <>
                                <Ionicons name="checkmark-circle" size={80} color="#4ade80" />
                                <Text style={[styles.resultTitle, {color: '#4ade80'}]}>إجابة صحيحة!</Text>
                                <Text style={styles.pointsEarned}>+{earnedPoints} نقطة</Text>
                             </>
                        ) : (
                            <>
                                <Ionicons name="close-circle" size={80} color="#f43f5e" />
                                <Text style={[styles.resultTitle, {color: '#f43f5e'}]}>حظ أوفر!</Text>
                                <Text style={styles.pointsEarned}>0 نقطة</Text>
                            </>
                        )}
                    </View>

                    <Text style={styles.lbHeader}>ترتيب اللاعبين:</Text>
                    <FlatList
                        data={leaderboard}
                        keyExtractor={(p) => p.id}
                        contentContainerStyle={{ gap: 10 }}
                        renderItem={({ item, index }) => (
                            <View style={[styles.lbRow, item.id === (uid || socket?.id) && styles.myLbRow]}>
                                <Text style={styles.lbRank}>#{index + 1}</Text>
                                <Text style={styles.lbName}>{item.name}</Text>
                                <Text style={styles.lbScore}>{item.score}</Text>
                            </View>
                        )}
                    />
                </View>
              )}

              {leaderboard && leaderboard.length > 0 && !currentStage && stageMessage !== 'انتهت المرحلة' ? (
                <View style={styles.resultContainer}>
                    <View style={{alignItems: 'center', marginTop: 40, marginBottom: 30}}>
                        <Ionicons name="trophy" size={80} color="#facc15" />
                        <Text style={styles.resultTitle}>Challenge Complete!</Text>
                        <Text style={styles.resultSub}>
                            Total Score: {leaderboard.find(p => p.id === (uid || socket?.id))?.score || 0}
                        </Text>
                    </View>

                    <View style={styles.titleCard}>
                        <Text style={styles.titleLabel}>Your Title</Text>
                        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                            <Text style={styles.titleValue}>Warrior</Text>
                            <Text style={{fontSize: 24}}>⚔️</Text>
                        </View>
                    </View>

                    <Text style={styles.lbHeader}>Leaderboard:</Text>
                    <FlatList
                        data={leaderboard}
                        keyExtractor={(p) => p.id}
                        contentContainerStyle={{ gap: 10 }}
                        renderItem={({ item, index }) => (
                            <View style={styles.lbRow}>
                                <Text style={styles.lbRank}>#{index + 1}</Text>
                                <Text style={styles.lbName}>{item.name}</Text>
                                <Text style={styles.lbScore}>{item.score}</Text>
                            </View>
                        )}
                    />

                    <Button 
                        title="Back to Home" 
                        onPress={() => {
                            setRoomId('');
                            setLeaderboard([]);
                            setPlayers([]);
                        }} 
                        style={{marginTop: 30, backgroundColor: '#3b82f6'}}
                    />
                </View>
              ) : null}
            </View>
          )}
        </Screen>
      </SpaceBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1 },
  header: { padding: 20, paddingTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerIconContainer: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '900', letterSpacing: 0.5 },
  
  proBadge: { flexDirection: 'row', gap: 8 },
  proPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#4c1d95', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#a78bfa', shadowColor: '#a78bfa', shadowOpacity: 0.5, shadowRadius: 10, elevation: 5 },
  trophyPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#facc15' },

  section: { flex: 1, paddingHorizontal: 16, paddingTop: 10 },
  sectionHeader: { fontSize: 18, fontWeight: '900', color: '#fff', marginTop: 20, marginBottom: 12 },
  
  neonCard: { borderRadius: 24, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: 'rgba(59, 130, 246, 0.3)', shadowColor: '#3b82f6', shadowOpacity: 0.15, shadowRadius: 20, elevation: 10 },
  cardTitle: { fontSize: 18, fontWeight: '800', color: '#fff' },
  labelTitle: { fontSize: 14, fontWeight: '700', color: '#93c5fd', marginBottom: 12, marginLeft: 4 },
  
  darkInput: { backgroundColor: 'rgba(0,0,0,0.4)', borderColor: 'rgba(255,255,255,0.1)', color: '#fff', borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16 },
  darkLabel: { color: '#cbd5e1' },
  
  themeCapsule: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  themeCapsuleActive: { }, // Deprecated, handled by gradient
  themeCapsuleText: { color: '#94a3b8', fontWeight: '700', fontSize: 14 },
  
  timeCapsule: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', marginLeft: 6 },

  createBtn: { marginTop: 20 },
  createBtnGradient: { 
      paddingVertical: 12, 
      borderRadius: 12, 
      alignItems: 'center', 
      justifyContent: 'center', 
      shadowColor: '#60a5fa', 
      shadowOpacity: 0.8, 
      shadowRadius: 10, 
      shadowOffset: {width: 0, height: 0}, 
      elevation: 8, 
      overflow: 'hidden', 
      borderWidth: 1.5, 
      borderColor: '#93c5fd' 
  },
  createBtnText: { 
      color: '#fff', 
      fontSize: 20, 
      fontWeight: '900', 
      letterSpacing: 1, 
      textShadowColor: 'rgba(0,0,0,0.5)', 
      textShadowOffset: {width: 0, height: 2}, 
      textShadowRadius: 4 
  },
  
  shineEffect: { 
      position: 'absolute', 
      top: -30, 
      right: -20, 
      width: 60, 
      height: 100, 
      backgroundColor: 'rgba(255,255,255,0.4)', 
      transform: [{ rotate: '25deg' }], 
      opacity: 0.6,
      shadowColor: '#fff',
      shadowOpacity: 1,
      shadowRadius: 10
  },

  qrBtn: { width: 54, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },

  actionBtn: { 
      paddingVertical: 12, 
      borderRadius: 12, 
      alignItems: 'center', 
      justifyContent: 'center', 
      borderWidth: 1, 
      borderColor: 'rgba(255,255,255,0.2)',
      elevation: 4,
      shadowColor: '#000',
      shadowOpacity: 0.3,
      shadowRadius: 5,
      overflow: 'hidden'
  },
  actionBtnText: { 
      color: '#fff', 
      fontWeight: '800', 
      fontSize: 14,
      textShadowColor: 'rgba(0,0,0,0.3)',
      textShadowRadius: 2
  },

  smallShineEffect: {
      position: 'absolute', 
      top: -20, 
      right: -10, 
      width: 30, 
      height: 80, 
      backgroundColor: 'rgba(255,255,255,0.3)', 
      transform: [{ rotate: '25deg' }], 
      opacity: 0.5
  },

  challengeRow: { padding: 4, borderRadius: 20, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  // Inner touchable adds padding
  challengeIconBox: { width: 50, height: 50, borderRadius: 16, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', marginLeft: 12, marginVertical: 12 },
  challengeName: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  challengeTime: { fontSize: 12, color: '#94a3b8', marginTop: 4 },
  progressBar: { height: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 3, marginTop: 8, overflow: 'hidden', width: '90%' },
  progressFill: { height: '100%', borderRadius: 3 },
  pointsLabel: { fontSize: 20, fontWeight: '900', color: '#fff', marginRight: 16 },

  headerSimple: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: 'transparent' },
  closeBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12 },
  headerTitleSimple: { fontSize: 18, fontWeight: '800', color: '#fff' },
  containerFull: { flex: 1 },
  
  // Lobby
  lobbyContainer: { flex: 1, padding: 20 },
  roomCard: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 24, padding: 24, alignItems: 'center', marginBottom: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  roomNameTitle: { fontSize: 22, fontWeight: '800', color: '#fff', marginBottom: 16 },
  roomCodeLabel: { fontSize: 14, color: '#94a3b8', marginBottom: 8 },
  codeContainer: { backgroundColor: 'rgba(34, 211, 238, 0.1)', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(34, 211, 238, 0.3)' },
  codeText: { fontSize: 32, fontWeight: '900', color: '#22d3ee', letterSpacing: 2 },
  shareHint: { fontSize: 13, color: '#64748b' },
  
  playersTitle: { fontSize: 16, fontWeight: '700', color: '#cbd5e1', marginBottom: 12 },
  playerCard: { backgroundColor: 'rgba(255,255,255,0.05)', padding: 16, borderRadius: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  avatarCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#22d3ee', justifyContent: 'center', alignItems: 'center' },
  playerName: { fontSize: 16, fontWeight: '700', color: '#fff' },
  hostLabel: { fontSize: 10, fontWeight: '800', color: '#facc15', marginTop: 2 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  statusText: { fontSize: 12, fontWeight: '800' },
  footerBtn: { position: 'absolute', bottom: 40, left: 20, right: 20 },

  // Stage
  stageContainer: { flex: 1 },
  stageHeader: { padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stageTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },
  timerBadge: { backgroundColor: '#f43f5e', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, flexDirection: 'row', gap: 6, alignItems: 'center', shadowColor: '#f43f5e', shadowOpacity: 0.4, shadowRadius: 8, elevation: 5 },
  gameContent: { flex: 1, justifyContent: 'center' },

  // Results
  resultContainer: { flex: 1, padding: 20 },
  resultTitle: { fontSize: 28, fontWeight: '900', color: '#fff', marginTop: 16, marginBottom: 8 },
  pointsEarned: { fontSize: 32, fontWeight: '900', color: '#facc15', marginTop: 8 },
  resultSub: { fontSize: 18, color: '#94a3b8' },
  titleCard: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 20, padding: 20, alignItems: 'center', marginBottom: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  titleLabel: { fontSize: 14, color: '#94a3b8', marginBottom: 8 },
  titleValue: { fontSize: 32, fontWeight: '900', color: '#d946ef' },
  
  lbHeader: { fontSize: 16, fontWeight: '700', color: '#cbd5e1', marginBottom: 12 },
  lbRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', padding: 16, borderRadius: 16, marginBottom: 8 },
  myLbRow: { backgroundColor: 'rgba(34, 211, 238, 0.1)', borderColor: '#22d3ee', borderWidth: 1 },
  lbRank: { width: 40, fontSize: 16, fontWeight: '800', color: '#64748b' },
  lbName: { flex: 1, fontSize: 16, fontWeight: '700', color: '#fff' },
  lbScore: { fontSize: 18, fontWeight: '800', color: '#22d3ee' },
});
