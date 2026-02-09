import React, { useEffect } from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useSelector} from 'react-redux';
import {RootState} from '@app/store';
import {AuthScreen} from '@features/auth/AuthScreen';
import {NavigationContainer} from '@react-navigation/native';
import {MainTabNavigator} from './MainTabNavigator';
import {View, Text} from 'react-native';
import * as Linking from 'expo-linking';

// Admin Imports
import {AdminLoginScreen} from '@features/admin/AdminLoginScreen';
import {AdminDashboard} from '@features/admin/AdminDashboard';
import {AdminImageWordMenu} from '@features/admin/AdminImageWordMenu';
import {AdminImageWord} from '@features/admin/AdminImageWord';
import {AdminLevelEditor} from '@features/admin/AdminLevelEditor';
import {AdminQuestionsList} from '@features/admin/AdminQuestionsList';
import {AdminLevelsScreen} from '@features/admin/AdminLevelsScreen';
import {AdminMusicList} from '@features/admin/AdminMusicList';
import {AdminMusicEditor} from '@features/admin/AdminMusicEditor';
import {AdminMCQList} from '@features/admin/AdminMCQList';
import {AdminMCQEditor} from '@features/admin/AdminMCQEditor';
import {AdminMemoryList} from '@features/admin/AdminMemoryList';
import {AdminMemoryEditor} from '@features/admin/AdminMemoryEditor';
import {AdminPuzzleList} from '@features/admin/AdminPuzzleList';
import {AdminPuzzleEditor} from '@features/admin/AdminPuzzleEditor';
import {AdminDailyQuiz} from '@features/admin/AdminDailyQuiz';
import {AdminDailyReward} from '@features/admin/AdminDailyReward';
import {AdminUsersScreen} from '@features/admin/AdminUsersScreen';
import {AdminPeoplesChoice} from '@features/admin/AdminPeoplesChoice';
import {AdminPeoplesChoiceList} from '@features/admin/AdminPeoplesChoiceList';
import {AdminPeoplesChoiceEditor} from '@features/admin/AdminPeoplesChoiceEditor';
import {AdminGuessList} from '@features/admin/AdminGuessList';
import {AdminGuessEditor} from '@features/admin/AdminGuessEditor';
import {AdminSponsorsScreen} from '@features/admin/AdminSponsorsScreen';
import {AdminSponsorGameEditor} from '@features/admin/AdminSponsorGameEditor';
import {AdminActivityTracker} from '@features/admin/AdminActivityTracker';
import {AdminUserStatsScreen} from '@features/admin/AdminUserStatsScreen';
import {AdminNotificationsScreen} from '@features/admin/AdminNotificationsScreen';
import {SettingsScreen} from '@features/settings/SettingsScreen';
import {NotificationsScreen} from '@features/notifications/NotificationsScreen';
import {AdminChallengeThemes} from '@features/admin/AdminChallengeThemes';
import {AdminChallengeQuestions} from '@features/admin/AdminChallengeQuestions';
import {AdminTitlesScreen} from '@features/admin/AdminTitlesScreen';
import {AdminApiKeysScreen} from '@features/admin/AdminApiKeysScreen';
import {AdminDeliceMatch3} from '@features/admin/AdminDeliceMatch3';
import {AdminDeliceMatch3Editor} from '@features/admin/AdminDeliceMatch3Editor';
import {AdminDeliceQuizScreen} from '@features/admin/AdminDeliceQuizScreen';

const Stack = createNativeStackNavigator();

function AdminStack() {
    return (
        <Stack.Navigator>
            <Stack.Screen name="AdminLogin" component={AdminLoginScreen} options={{headerShown: false}} />
            <Stack.Screen name="AdminDashboard" component={AdminDashboard} options={{headerTitle: 'WinWay Admin'}} />
            <Stack.Screen name="AdminPeoplesChoice" component={AdminPeoplesChoice} />
            <Stack.Screen name="AdminPeoplesChoiceList" component={AdminPeoplesChoiceList} />
            <Stack.Screen name="AdminPeoplesChoiceEditor" component={AdminPeoplesChoiceEditor} />
            <Stack.Screen name="AdminImageWordMenu" component={AdminImageWordMenu} />
            <Stack.Screen name="AdminImageWord" component={AdminImageWord} />
            <Stack.Screen name="AdminLevelEditor" component={AdminLevelEditor} />
            <Stack.Screen name="AdminQuestionsList" component={AdminQuestionsList} />
            <Stack.Screen name="AdminLevelsScreen" component={AdminLevelsScreen} />
            <Stack.Screen name="AdminMusicList" component={AdminMusicList} />
            <Stack.Screen name="AdminMusicEditor" component={AdminMusicEditor} />
            <Stack.Screen name="AdminMCQList" component={AdminMCQList} />
            <Stack.Screen name="AdminMCQEditor" component={AdminMCQEditor} />
            <Stack.Screen name="AdminMemoryList" component={AdminMemoryList} />
            <Stack.Screen name="AdminMemoryEditor" component={AdminMemoryEditor} />
            <Stack.Screen name="AdminPuzzleList" component={AdminPuzzleList} />
            <Stack.Screen name="AdminPuzzleEditor" component={AdminPuzzleEditor} />
            <Stack.Screen name="AdminDailyQuiz" component={AdminDailyQuiz} />
            <Stack.Screen name="AdminDailyReward" component={AdminDailyReward} />
            <Stack.Screen name="AdminUsersScreen" component={AdminUsersScreen} />
            <Stack.Screen name="AdminGuessList" component={AdminGuessList} />
            <Stack.Screen name="AdminGuessEditor" component={AdminGuessEditor} />
            <Stack.Screen name="AdminSponsorsScreen" component={AdminSponsorsScreen} />
            <Stack.Screen name="AdminSponsorGameEditor" component={AdminSponsorGameEditor} />
            <Stack.Screen name="AdminActivityTracker" component={AdminActivityTracker} />
            <Stack.Screen name="AdminUserStatsScreen" component={AdminUserStatsScreen} />
            <Stack.Screen name="AdminNotificationsScreen" component={AdminNotificationsScreen} />
            <Stack.Screen name="AdminChallengeThemes" component={AdminChallengeThemes} />
            <Stack.Screen name="AdminChallengeQuestions" component={AdminChallengeQuestions} />
            <Stack.Screen name="AdminTitlesScreen" component={AdminTitlesScreen} />
            <Stack.Screen name="AdminApiKeysScreen" component={AdminApiKeysScreen} />
            <Stack.Screen name="AdminDeliceMatch3" component={AdminDeliceMatch3} />
            <Stack.Screen name="AdminDeliceMatch3Editor" component={AdminDeliceMatch3Editor} />
            <Stack.Screen name="AdminDeliceQuizScreen" component={AdminDeliceQuizScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
        </Stack.Navigator>
    );
}

const prefix = Linking.createURL('/');

export function AppNavigator() {
  const uid = useSelector((s: RootState) => s.auth.uid);

  const linking = {
    prefixes: [prefix],
    config: {
      screens: {
        Admin: {
            path: 'admin',
            screens: {
                AdminLogin: '',
                AdminDashboard: 'dashboard',
            }
        },
        Auth: 'auth',
        Main: {
            path: '',
            screens: {
                GamesTab: {
                    screens: {
                        HomeScreen: '',
                    }
                }
            }
        }
      },
    },
  };

  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator
        screenOptions={{headerShown: false}}
        initialRouteName={uid ? 'Main' : 'Auth'}
      >
        {!uid ? (
          <>
            <Stack.Screen name="Auth" component={AuthScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabNavigator} />
          </>
        )}
        <Stack.Screen name="Admin" component={AdminStack} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
