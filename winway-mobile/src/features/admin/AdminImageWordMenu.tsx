import React from 'react';
import {Text} from '@components/Text';
import {View, StyleSheet, TouchableOpacity} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {AdminLayout} from './components/AdminLayout';

export function AdminImageWordMenu() {
  const nav = useNavigation<any>();

  const MENU_ITEMS = [
    {
      id: 'categories',
      title: 'Create and Manage Main Category',
      subtitle: 'Add, edit or delete game categories',
      icon: 'albums-outline',
      color: '#6366f1',
      target: 'AdminImageWord',
    },
    {
      id: 'create_question',
      title: 'Create New Question',
      subtitle: 'Add a new puzzle with image and answer',
      icon: 'add-circle-outline',
      color: '#10b981',
      target: 'AdminLevelEditor',
    },
    {
      id: 'view_questions',
      title: 'View Questions',
      subtitle: 'List all questions and edit them',
      icon: 'list-outline',
      color: '#f59e0b',
      target: 'AdminQuestionsList',
    },
  ];

  return (
    <AdminLayout
      activeId="image_word"
      title="Image Word Game"
      subtitle="Manage categories and questions"
      showBack
    >
      <View style={styles.grid}>
        {MENU_ITEMS.map(item => (
          <TouchableOpacity
            key={item.id}
            style={styles.card}
            onPress={() => nav.navigate(item.target)}
          >
            <View style={[styles.iconBox, {backgroundColor: item.color + '20'}]}>
              <Text style={{fontSize: 28}}>
                {item.id === 'categories' ? '🖼️' : item.id === 'create_question' ? '➕' : '📋'}
              </Text>
            </View>
            <View style={styles.content}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.subtitle}>{item.subtitle}</Text>
            </View>
            <Text style={{fontSize: 18, color: '#cbd5e1'}}>›</Text>
          </TouchableOpacity>
        ))}
      </View>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  grid: {gap: 15},
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: {width: 0, height: 2},
  },
  iconBox: {
    width: 60, height: 60, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 15,
  },
  content: {flex: 1},
  title: {fontSize: 16, fontWeight: 'bold', color: '#1e293b', marginBottom: 4},
  subtitle: {fontSize: 13, color: '#64748b'},
});
