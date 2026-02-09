import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity, ScrollView, useWindowDimensions} from 'react-native';
import {useNavigation} from '@react-navigation/native';

type MenuItem = {
  id: string;
  title: string;
  icon: string;
  screen?: string;
  children?: MenuItem[];
};

const MENU_ITEMS: MenuItem[] = [
  {id: 'dashboard', title: 'Dashboard', icon: '🏠', screen: 'AdminDashboard'},
  {id: 'quiz_zone', title: 'Games Zone', icon: '🎮', children: [
    {id: 'daily_quiz', title: 'Daily Quiz', icon: '📅', screen: 'AdminDailyQuiz'},
    {id: 'image_word', title: 'Image Word', icon: '🖼️', screen: 'AdminImageWordMenu'},
    {id: 'music_quiz', title: 'Music Quiz', icon: '🎵', screen: 'AdminMusicList'},
    {id: 'mcq_quiz', title: 'Quiz QCM', icon: '📝', screen: 'AdminMCQList'},
    {id: 'memory_game', title: 'Memory Game', icon: '🧩', screen: 'AdminMemoryList'},
    {id: 'puzzle_game', title: 'Puzzle Game', icon: '🧩', screen: 'AdminPuzzleList'},
    {id: 'sponsors', title: 'Sponsors', icon: '🤝', screen: 'AdminSponsorsScreen'},
    {id: 'live_guess', title: 'تخمين مباشر', icon: '🎙️', screen: 'AdminGuessList'},
    {id: 'peoples_choice', title: "People's Choice", icon: '🗳️', screen: 'AdminPeoplesChoiceList'},
    {id: 'peoples_choice_live', title: "Live Control", icon: '🎙️', screen: 'AdminPeoplesChoice'},
    {id: 'challenge_room', title: 'Challenge Room', icon: '⚔️', screen: 'AdminChallengeThemes'},
    {id: 'delice_match3', title: 'Delice Match-3', icon: '🥛', screen: 'AdminDeliceMatch3'},
  ]},
  {id: 'users', title: 'Users', icon: '👥', screen: 'AdminUsersScreen'},
  {id: 'notifications', title: 'Notifications', icon: '🔔', screen: 'AdminNotificationsScreen'},
  {id: 'rewards', title: 'Rewards', icon: '🎁', screen: 'AdminDailyReward'},
  {id: 'settings', title: 'Settings', icon: '⚙️', screen: 'Settings'},
];

type Props = {
  activeId?: string;
};

export function AdminSidebar({activeId}: Props) {
  const nav = useNavigation<any>();
  const {width} = useWindowDimensions();
  const isLargeScreen = width >= 768;

  if (!isLargeScreen) {return null;}

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logoText}>WinWay<Text style={{color: '#f43f5e'}}>Admin</Text></Text>
      </View>

      <ScrollView style={styles.menu}>
        {MENU_ITEMS.map(item => (
          <View key={item.id}>
            <TouchableOpacity
              style={[styles.item, activeId === item.id && styles.activeItem]}
              onPress={() => item.screen && nav.navigate(item.screen)}
            >
              <Text style={styles.icon}>{item.icon}</Text>
              <Text style={[styles.title, activeId === item.id && styles.activeTitle]}>{item.title}</Text>
            </TouchableOpacity>

            {item.children?.map(child => (
              <TouchableOpacity
                key={child.id}
                style={[styles.subItem, activeId === child.id && styles.activeSubItem]}
                onPress={() => child.screen && nav.navigate(child.screen)}
              >
                <Text style={styles.subIcon}>{child.icon}</Text>
                <Text style={[styles.subTitle, activeId === child.id && styles.activeTitle]}>{child.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.footerText}>v1.0.0</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 250,
    backgroundColor: '#1e293b',
    height: '100%',
    paddingVertical: 20,
    borderRightWidth: 1,
    borderRightColor: '#334155',
  },
  header: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  logoText: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
  },
  menu: {
    flex: 1,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginBottom: 2,
  },
  activeItem: {
    backgroundColor: '#334155',
    borderLeftWidth: 4,
    borderLeftColor: '#f43f5e',
  },
  icon: {
    fontSize: 18,
    marginRight: 10,
    width: 24,
    textAlign: 'center',
  },
  title: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '600',
  },
  activeTitle: {
    color: '#fff',
  },
  subItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingLeft: 54,
    paddingRight: 20,
  },
  activeSubItem: {
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
  },
  subIcon: {
    fontSize: 14,
    marginRight: 8,
  },
  subTitle: {
    color: '#64748b',
    fontSize: 13,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  footerText: {
    color: '#475569',
    fontSize: 12,
  },
});
