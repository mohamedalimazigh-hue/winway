import React, {useState} from 'react';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {View, StyleSheet, FlatList, Image, TouchableOpacity, Alert, ScrollView} from 'react-native';
import {getLevels, deleteLevel, Level} from '@services/local/admin/levels';
import {getThemes, Theme} from '@services/local/admin/themes';
import {getImageSource} from '@services/imageRegistry';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import {AdminLayout} from './components/AdminLayout';
import {Input} from '@components/Input';

export function AdminQuestionsList() {
  const nav = useNavigation<any>();
  const [levels, setLevels] = useState<Level[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [filterThemeId, setFilterThemeId] = useState<string>('all');
  const [search, setSearch] = useState('');

  const load = React.useCallback(() => {
    let active = true;
    (async () => {
      try {
        const [l, t] = await Promise.all([getLevels(), getThemes()]);
        if (!active) {return;}
        setLevels(l);
        setThemes(t);
      } catch (e) {
        console.error(e);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(load);

  async function remove(id: string) {
    Alert.alert('Confirm', 'Delete this question?', [
      {text: 'Cancel'},
      {text: 'Delete', style: 'destructive', onPress: async () => {
        await deleteLevel(id);
        try {
          const [l, t] = await Promise.all([getLevels(), getThemes()]);
          setLevels(l);
          setThemes(t);
        } catch (e) {
          console.error(e);
        }
      }},
    ]);
  }


  const filteredLevels = levels.filter(l => {
    const matchesTheme = filterThemeId === 'all' || l.themeId === filterThemeId;
    const matchesSearch = !search ||
      l.correctAnswer.toLowerCase().includes(search.toLowerCase()) ||
      l.levelNumber.toString().includes(search);
    return matchesTheme && matchesSearch;
  });

  function getThemeName(id: string) {
    const t = themes.find(x => x.id === id);
    return t ? (t.title.en || t.title.ar || t.title.fr) : id;
  }

  return (
    <AdminLayout
      activeId="image_word"
      title="All Questions"
      subtitle="View and manage all image word questions"
      actions={
        <Button title="+ New Question" onPress={() => nav.navigate('AdminLevelEditor')} size="small" />
      }
    >
      {/* Filters */}
      <View style={styles.filters}>
        <Input
            value={search}
            onChangeText={setSearch}
            placeholder="Search answer or number..."
            style={{marginBottom: 10}}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom: 10}}>
            <TouchableOpacity
                style={[styles.badge, filterThemeId === 'all' && styles.badgeActive]}
                onPress={() => setFilterThemeId('all')}
            >
                <Text style={[styles.badgeText, filterThemeId === 'all' && styles.badgeTextActive]}>All</Text>
            </TouchableOpacity>
            {themes.map(t => (
                <TouchableOpacity
                    key={t.id}
                    style={[styles.badge, filterThemeId === t.id && styles.badgeActive]}
                    onPress={() => setFilterThemeId(t.id)}
                >
                    <Text style={[styles.badgeText, filterThemeId === t.id && styles.badgeTextActive]}>
                        {t.title.en || t.title.ar || t.title.fr}
                    </Text>
                </TouchableOpacity>
            ))}
        </ScrollView>
      </View>

      <FlatList
        data={filteredLevels}
        keyExtractor={i => i.id}
        contentContainerStyle={{paddingBottom: 20}}
        renderItem={({item}) => (
          <View style={styles.row}>
            <Image
                source={getImageSource(item.imageKey || item.imageUrl)}
                style={styles.thumb}
                resizeMode="contain"
            />
            <View style={{flex: 1, marginLeft: 10}}>
              <Text style={{fontWeight: 'bold', fontSize: 16}}>{item.correctAnswer}</Text>
              <Text style={{color: '#64748b', fontSize: 12}}>
                {getThemeName(item.themeId)} • Lvl {item.levelNumber}
              </Text>
              <Text style={{color: '#94a3b8', fontSize: 10}}>
                {item.rewardCoins} coins • {item.difficulty}
              </Text>
            </View>
            <View style={{flexDirection: 'row', gap: 5}}>
              <Button title="Edit" onPress={() => nav.navigate('AdminLevelEditor', {level: item})} size="small" variant="secondary" />
              <Button title="🗑️" onPress={() => remove(item.id)} size="small" variant="danger" />
            </View>
          </View>
        )}
      />
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  filters: {backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 15},
  row: {flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 10, borderRadius: 10, marginBottom: 10, elevation: 2},
  thumb: {width: 60, height: 60, borderRadius: 8, backgroundColor: '#f1f5f9'},
  badge: {paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#f1f5f9', marginRight: 8, borderWidth: 1, borderColor: '#e2e8f0'},
  badgeActive: {backgroundColor: '#3b82f6', borderColor: '#3b82f6'},
  badgeText: {fontSize: 12, color: '#64748b', fontWeight: '500'},
  badgeTextActive: {color: 'white'},
});
