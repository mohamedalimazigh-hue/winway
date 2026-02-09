import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {HomeScreen} from '@features/home/HomeScreen';
import {LeaderboardScreen} from '@features/leaderboard/LeaderboardScreen';
import {ProfileScreen} from '@features/profile/ProfileScreen';
import {RewardsScreen} from '@features/rewards/RewardsScreen';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import {t} from '@app/i18n';
import {LinearGradient} from 'expo-linear-gradient';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {Ionicons} from '@expo/vector-icons';

import {ImageWordScreen} from '@games/image-word/ImageWordScreen';
import {MusicQuizScreen} from '@games/music-quiz/MusicQuizScreen';
import {MCQuizScreen} from '@games/mc-quiz/MCQuizScreen';
import {MemoryGameScreen} from '@games/memory/MemoryGameScreen';
import {DeliceQuizScreen} from '@games/sponsored/DeliceQuizScreen';
import {DeliceMemoryScreen} from '@games/sponsored/DeliceMemoryScreen';
import {DailyQuizScreen} from '@games/daily/DailyQuizScreen';
import {DailyRewardModal} from '@features/rewards/DailyRewardModal';
import {LiveGameScreen} from '@games/live/LiveGameScreen';
import {PuzzleGameScreen} from '@games/puzzle/PuzzleGameScreen';
import {PeoplesChoiceScreen} from '@games/peoples-choice/PeoplesChoiceScreen';
import {DeliceFarmMapScreen} from '@features/delice-farm/DeliceFarmMapScreen';
import {DeliceLevelSelectScreen} from '@features/delice-farm/DeliceLevelSelectScreen';
import {DeliceLandingScreen} from '@features/delice-farm/DeliceLandingScreen';
import {FarmGameScreen} from '@features/delice-farm/FarmGameScreen';
import {ChallengeRoomScreen} from '@games/challenge-room/ChallengeRoomScreen';
import {QuizGameScreen} from '@games/quiz/QuizGameScreen';
import {DeliceMatch3Map} from '@games/delice-match3/DeliceMatch3Map';
import {DeliceMatch3LevelSelect} from '@games/delice-match3/DeliceMatch3LevelSelect';
import {DeliceMatch3Game} from '@games/delice-match3/DeliceMatch3Game';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

import {SpaceBackground} from '@components/SpaceBackground';

function QuickActionsModal({navigation}: any) {
  return (
    <View style={{flex: 1}}>
      <SpaceBackground>
        <View style={{flex: 1, justifyContent: 'center', padding: 24}}>
          <View style={{
            backgroundColor: 'rgba(15, 23, 42, 0.7)', 
            borderRadius: 24, 
            padding: 24, 
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.2)',
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 10},
            shadowOpacity: 0.3,
            shadowRadius: 20,
            elevation: 10
          }}>
            <Text style={{fontSize: 22, fontWeight: '700', color: '#fff', textAlign: 'center', marginBottom: 20, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 10}}>إجراءات سريعة</Text>
            
            <View style={{flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12}}>
              
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => navigation.navigate('DailyReward')}
              >
                <LinearGradient colors={['rgba(239, 68, 68, 0.2)', 'rgba(239, 68, 68, 0.1)']} style={styles.actionGradient}>
                  <Ionicons name="gift" size={32} color="#f87171" />
                  <Text style={styles.actionText}>مكافأة يومية</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => navigation.navigate('PeoplesChoice')}
              >
                <LinearGradient colors={['rgba(59, 130, 246, 0.2)', 'rgba(59, 130, 246, 0.1)']} style={styles.actionGradient}>
                  <Ionicons name="people" size={32} color="#60a5fa" />
                  <Text style={styles.actionText}>كيف الناس</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => navigation.navigate('DeliceLanding')}
              >
                <LinearGradient colors={['rgba(139, 92, 246, 0.2)', 'rgba(139, 92, 246, 0.1)']} style={styles.actionGradient}>
                  <Ionicons name="sparkles" size={32} color="#a78bfa" />
                  <Text style={styles.actionText}>ألعاب الراعي</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => navigation.navigate('HomeScreen')}
              >
                <LinearGradient colors={['rgba(16, 185, 129, 0.2)', 'rgba(16, 185, 129, 0.1)']} style={styles.actionGradient}>
                  <Ionicons name="grid" size={32} color="#34d399" />
                  <Text style={styles.actionText}>كل الألعاب</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => navigation.navigate('QuizGame')}
              >
                <LinearGradient colors={['rgba(234, 179, 8, 0.2)', 'rgba(234, 179, 8, 0.1)']} style={styles.actionGradient}>
                  <Ionicons name="flash" size={32} color="#facc15" />
                  <Text style={styles.actionText}>تحدي سريع</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => navigation.navigate('DeliceMatch3Map')}
              >
                <LinearGradient colors={['rgba(219, 39, 119, 0.2)', 'rgba(219, 39, 119, 0.1)']} style={styles.actionGradient}>
                  <Ionicons name="cube" size={32} color="#f472b6" />
                  <Text style={styles.actionText}>Match 3</Text>
                </LinearGradient>
              </TouchableOpacity>

            </View>

            <TouchableOpacity
              style={{marginTop: 24, alignSelf: 'center', paddingHorizontal: 32, paddingVertical: 12, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)'}}
              onPress={() => navigation.goBack()}
            >
              <Text style={{color: '#fff', fontWeight: '600'}}>إغلاق</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SpaceBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  actionBtn: {
    width: '48%',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  actionGradient: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    marginTop: 10,
    color: '#e2e8f0',
    fontWeight: '600',
    fontSize: 14,
    textAlign: 'center'
  }
});

// Stack for the Home Tab (to allow navigation within the tab)
function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="HomeScreen" component={HomeScreen} />
      <Stack.Screen name="ImageWord" component={ImageWordScreen} options={{headerShown: false}} />
      <Stack.Screen name="MusicQuiz" component={MusicQuizScreen} />
      <Stack.Screen name="MCQuiz" component={MCQuizScreen} />
      <Stack.Screen name="Memory" component={MemoryGameScreen} />
      <Stack.Screen name="Puzzle" component={PuzzleGameScreen} />
      <Stack.Screen name="DeliceQuiz" component={DeliceQuizScreen} options={{headerTitle: 'Délice Quiz', headerShown: true}} />
      <Stack.Screen name="DeliceMemory" component={DeliceMemoryScreen} options={{headerShown: false}} />
      <Stack.Screen name="DailyQuiz" component={DailyQuizScreen} options={{headerTitle: 'Daily Quiz', headerShown: true}} />
      <Stack.Screen name="DailyReward" component={DailyRewardModal} options={{presentation: 'transparentModal', headerShown: false}} />
      <Stack.Screen name="LiveGame" component={LiveGameScreen} options={{headerShown: false}} />
      <Stack.Screen name="PeoplesChoice" component={PeoplesChoiceScreen} options={{headerTitle: "People's Choice"}} />
      
      <Stack.Screen name="DeliceLanding" component={DeliceLandingScreen} options={{headerShown: false}} />
      <Stack.Screen name="DeliceFarmMap" component={DeliceFarmMapScreen} options={{headerShown: false}} />
      <Stack.Screen name="DeliceLevelSelect" component={DeliceLevelSelectScreen} options={{headerShown: false}} />
      <Stack.Screen name="DeliceGameScreen" component={FarmGameScreen} options={{headerShown: false}} />
      <Stack.Screen name="DeliceMatch3Map" component={DeliceMatch3Map} options={{headerShown: false}} />
      <Stack.Screen name="DeliceMatch3LevelSelect" component={DeliceMatch3LevelSelect} options={{headerShown: false}} />
      <Stack.Screen name="DeliceMatch3Game" component={DeliceMatch3Game} options={{headerShown: false}} />
      <Stack.Screen name="QuickActions" component={QuickActionsModal} options={{presentation: 'modal'}} />
      <Stack.Screen name="ChallengeRoom" component={ChallengeRoomScreen} options={{headerTitle: 'تحدّي راس راس'}} />
      <Stack.Screen name="QuizGame" component={QuizGameScreen} options={{headerShown: false}} />
    </Stack.Navigator>
  );
}

function RedirectToChallenge({navigation}: any) {
  /*
  useFocusEffect(
    React.useCallback(() => {
      navigation.navigate('GamesTab', {screen: 'ChallengeRoom'});
    }, [navigation])
  );
  */
  return <View style={{flex: 1, backgroundColor: '#fff'}} />;
}

const MiddleButton = () => {
  const navigation = useNavigation<any>();
  return (
    <TouchableOpacity
      style={{
        top: -30, // Higher up
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
      }}
      onPress={() => {
         navigation.navigate('GamesTab', {screen: 'QuickActions'});
      }}
      activeOpacity={0.9}
    >
      <View style={{
          width: 76, height: 76, borderRadius: 38, 
          backgroundColor: '#fff', 
          justifyContent: 'center', alignItems: 'center',
          elevation: 10, 
          shadowColor: '#d946ef', 
          shadowOpacity: 0.6, 
          shadowRadius: 15, 
          shadowOffset: {width:0, height:4},
          borderWidth: 4,
          borderColor: 'rgba(255,255,255,0.2)'
      }}>
        <LinearGradient
            colors={['#d946ef', '#a21caf']}
            style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                justifyContent: 'center',
                alignItems: 'center',
                borderWidth: 2,
                borderColor: '#f5d0fe'
            }}
            start={{x:0, y:0}} end={{x:1, y:1}}
        >
             {/* Glow Effect */}
             <View style={{
                 position: 'absolute',
                 width: 80, height: 80, borderRadius: 40,
                 backgroundColor: '#d946ef',
                 opacity: 0.3,
                 zIndex: -1
             }} />
             
             {/* Top Shine */}
             <LinearGradient 
                colors={['rgba(255,255,255,0.8)', 'transparent']}
                style={{
                    position: 'absolute', top: 5, left: 15, 
                    width: 34, height: 15, borderRadius: 10,
                    opacity: 0.6
                }}
             />

             {/* Star Sparkles */}
             <Ionicons name="star" size={10} color="#fff" style={{position: 'absolute', top: 12, right: 14, opacity: 0.8}} />
             <Ionicons name="star" size={6} color="#fff" style={{position: 'absolute', bottom: 16, left: 12, opacity: 0.6}} />

            <Ionicons name="add" size={36} color="#fff" style={{textShadowColor: 'rgba(0,0,0,0.3)', textShadowRadius: 4}} />
        </LinearGradient>
      </View>
    </TouchableOpacity>
  );
};

const GradientIcon = ({name, colors, focused, label}: {name: any, colors: string[], focused: boolean, label: string}) => (
    <View style={{alignItems: 'center', justifyContent: 'center', top: 5}}>
        {focused && (
            <LinearGradient
                colors={colors}
                style={{
                    position: 'absolute',
                    width: 50, height: 50,
                    borderRadius: 25,
                    opacity: 0.4,
                    filter: 'blur(15px)',
                    top: -5
                }}
            />
        )}
        <View style={{width: 40, height: 40, alignItems: 'center', justifyContent: 'center'}}>
            <LinearGradient
                colors={focused ? colors : ['transparent', 'transparent']}
                start={{x:0, y:0}} end={{x:1, y:1}}
                style={{
                    borderRadius: 12,
                    padding: 1,
                    width: '100%', height: '100%',
                    shadowColor: focused ? colors[0] : 'transparent',
                    shadowOpacity: 0.6,
                    shadowRadius: 10,
                    elevation: focused ? 8 : 0,
                    borderWidth: focused ? 0 : 0
                }}
            >
                {/* Inner Gradient for Depth */}
                <LinearGradient
                    colors={focused ? [colors[0], colors[1]] : ['transparent', 'transparent']}
                    style={{
                        flex: 1,
                        borderRadius: 11,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 1,
                        borderColor: focused ? 'rgba(255,255,255,0.4)' : 'transparent'
                    }}
                >
                    {/* Top Shine */}
                    {focused && (
                        <LinearGradient 
                            colors={['rgba(255,255,255,0.7)', 'transparent']}
                            style={{
                                position: 'absolute', top: 2, left: 8, 
                                width: 24, height: 10, borderRadius: 10,
                                opacity: 0.5
                            }}
                        />
                    )}
                    
                    <Ionicons name={name} size={24} color={focused ? "#fff" : "#94a3b8"} />
                </LinearGradient>
            </LinearGradient>
            
            {/* Sparkles for focused state */}
            {focused && (
                <>
                    <Ionicons name="sparkles" size={12} color="#fff" style={{position: 'absolute', top: -6, right: -6, opacity: 0.9, textShadowColor: colors[0], textShadowRadius: 4}} />
                    <Ionicons name="star" size={8} color="#fff" style={{position: 'absolute', bottom: -4, left: -4, opacity: 0.7}} />
                </>
            )}
        </View>
        <Text style={{
            fontSize: 11, 
            fontWeight: '700', 
            color: focused ? '#fff' : '#94a3b8', 
            marginTop: 4, 
            textShadowColor: focused ? colors[0] : 'transparent', 
            textShadowRadius: focused ? 8 : 0
        }}>
            {label}
        </Text>
    </View>
);

export function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          bottom: 20,
          left: 20,
          right: 20,
          elevation: 0,
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          height: 80,
        },
        tabBarBackground: () => (
            <LinearGradient
                colors={['rgba(30, 27, 75, 0.95)', 'rgba(15, 23, 42, 0.98)']}
                style={{
                    position: 'absolute',
                    top: 0, left: 0, right: 0, bottom: 0,
                    borderRadius: 40,
                    borderWidth: 1,
                    borderColor: 'rgba(139, 92, 246, 0.3)',
                }}
                start={{x: 0, y: 0}} end={{x: 1, y: 0}}
            >
                {/* Top Light Line */}
                <LinearGradient
                    colors={['transparent', 'rgba(139, 92, 246, 0.8)', 'transparent']}
                    style={{height: 1, width: '100%', position: 'absolute', top: 0}}
                    start={{x:0, y:0}} end={{x:1, y:0}}
                />
            </LinearGradient>
        ),
        tabBarShowLabel: false, // Custom labels inside icon component
        tabBarActiveTintColor: '#fff',
        tabBarInactiveTintColor: '#94a3b8',
      }}
    >
      <Tab.Screen
        name="GamesTab"
        component={HomeStack}
        options={{
          tabBarIcon: ({focused}) => (
              <GradientIcon 
                name="game-controller" 
                colors={['#3b82f6', '#60a5fa']} 
                focused={focused} 
                label="Jeux" 
              />
          ),
        }}
      />
      <Tab.Screen
        name="Leaderboard"
        component={LeaderboardScreen}
        options={{
          tabBarIcon: ({focused}) => (
              <GradientIcon 
                name="trophy" 
                colors={['#facc15', '#fde047']} 
                focused={focused} 
                label="الترتيب" 
              />
          ),
        }}
      />

      <Tab.Screen
        name="New"
        component={View} 
        options={{
          tabBarIcon: () => null,
          tabBarButton: () => <MiddleButton />,
        }}
      />

      <Tab.Screen
        name="Rewards"
        component={RewardsScreen}
        options={{
          tabBarIcon: ({focused}) => (
              <GradientIcon 
                name="gift" 
                colors={['#f43f5e', '#fb7185']} 
                focused={focused} 
                label="مكافآت" 
              />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({focused}) => (
              <GradientIcon 
                name="person" 
                colors={['#a78bfa', '#c084fc']} 
                focused={focused} 
                label="حسابي" 
              />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
