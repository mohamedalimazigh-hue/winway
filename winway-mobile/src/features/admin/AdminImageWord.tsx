import React, {useState, useEffect} from 'react';
import {View, Text, StyleSheet, Image, TouchableOpacity, Switch, Alert, ScrollView} from 'react-native';
import {AdminLayout} from './components/AdminLayout';
import {Input} from '@components/Input';
import {Button} from '@components/Button';
import * as ImagePicker from 'expo-image-picker';
// import {getThemes, addTheme, updateTheme, deleteTheme, Theme} from '@services/firebase/admin/themes';
// import {getThemes, addTheme, updateTheme, deleteTheme, Theme} from '@services/local/admin/themes';
import {getThemes, addTheme, updateTheme, deleteTheme, Theme} from '@services/api/admin/themes';
// import {uploadImage} from '@services/firebase/storage';
import {useNavigation} from '@react-navigation/native';
import {ImageSelector} from './components/ImageSelector';
import {getImageSource} from '@services/imageRegistry';

// Mock uploadImage for local dev (Now connects to local node server)
const uploadImage = async (uri: string, path: string) => {
    if (!uri) {return '';}

    // Check if it's base64 data URI
    // expo-image-picker returns uri like "data:image/jpeg;base64,..." if base64: true
    // But on web it returns blob:http://...
    // We need base64.

    // For this to work, we need to ask ImagePicker for Base64.
    // Assuming ImagePicker is called with { base64: true }

    // If we have just URI, we might need to fetch it to get blob/base64
    let base64 = '';
    if (uri.startsWith('data:')) {
        base64 = uri.split(',')[1];
    } else {
        // Try to fetch (works on web and sometimes native for file://)
        // But for file:// on native we usually need FileSystem.readAsStringAsync
        // Since we are in Expo managed workflow, we should use that if available, or ask ImagePicker to provide it.
        console.warn('URI is not base64, ensure ImagePicker returns base64');
        return uri;
    }

    const fileName = path.split('/').pop() || `image_${Date.now()}.png`;

    try {
        const res = await fetch('http://localhost:3001/upload', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                name: fileName,
                base64: base64,
            }),
        });
        const data = await res.json();
        if (data.success) {
            return data.imageKey; // Return the key, not the URL
        }
        throw new Error(data.error);
    } catch (e) {
        console.error('Local Upload Failed', e);
        return uri; // Fallback
    }
};

const localizeImage = async (url: string) => {
    try {
        const res = await fetch('http://localhost:3001/upload-url', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url }),
        });
        const data = await res.json();
        if (data.success) {
            return data.imageKey;
        }
        throw new Error(data.error);
    } catch (e) {
        console.error('Localize Failed', e);
        Alert.alert('Error', 'Failed to localize image');
        return null;
    }
};

const LANGUAGES = [
  {code: 'en', label: 'English (US)'},
  {code: 'ar', label: 'Arabic'},
  {code: 'fr', label: 'French'},
  {code: 'es', label: 'Spanish'},
];

export function AdminImageWord() {
  const nav = useNavigation<any>();
  const [themes, setThemes] = useState<Theme[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterLang, setFilterLang] = useState<string>('all');

  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    language: 'en',
    name: '',
    order: '0',
    isPremium: false,
    imageUri: null as string | null, // Used for actual file upload (legacy/prod)
    imageKey: null as string | null, // Used for local assets
    currentImageUrl: null as string | null, // For existing image URL
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const data = await getThemes();
      // Sort by order
      data.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      setThemes(data);
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Failed to load themes');
    } finally {
      setLoading(false);
    }
  }

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true, // Request base64 for local upload
    });

    if (!result.canceled) {
      // If we have base64, construct a data URI so we can display it and send it
      const asset = result.assets[0];
      const uri = asset.base64
        ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
        : asset.uri;

      setFormData({...formData, imageUri: uri, imageKey: null});
    }
  }

  async function handleSubmit() {
    console.log('Submitting form...', formData);
    if (!formData.name) {
      Alert.alert('Error', 'Category Name is required');
      return;
    }

    try {
      setLoading(true);

      let imageUrl = formData.currentImageUrl;
      let imageKey = formData.imageKey;

      // If uploading a real file (Prod scenario or legacy)
      if (formData.imageUri) {
        console.log('Uploading image...', formData.imageUri.substring(0, 50) + '...');
        const filename = `themes/${Date.now()}.jpg`;
        // In local dev, uploadImage now returns the KEY
        const result = await uploadImage(formData.imageUri, filename);
        if (__DEV__) {
            imageKey = result;
            imageUrl = null;
        } else {
            imageUrl = result;
        }
        console.log('Image uploaded/saved:', result);
      }

      const titleObj: any = {
          ar: formData.language === 'ar' ? formData.name : '',
          fr: formData.language === 'fr' ? formData.name : '',
          en: formData.language === 'en' ? formData.name : '',
          es: formData.language === 'es' ? formData.name : '',
      };

      // If editing, preserve existing titles for other languages
      if (editingId) {
          const existingTheme = themes.find(t => t.id === editingId);
          if (existingTheme) {
              titleObj.ar = titleObj.ar || existingTheme.title.ar || '';
              titleObj.fr = titleObj.fr || existingTheme.title.fr || '';
              titleObj.en = titleObj.en || existingTheme.title.en || '';
              titleObj.es = titleObj.es || existingTheme.title.es || '';
          }
      }

      // Ensure the selected language is definitely set
      titleObj[formData.language] = formData.name;

      const themeData: Partial<Theme> = {
        title: titleObj,
        icon: '📝',
        imageUrl: imageUrl || undefined,
        imageKey: imageKey || undefined, // Save the key
        isActive: true,
        isPremium: formData.isPremium,
        sortOrder: parseInt(formData.order) || 0,
        language: formData.language,
      };

      console.log('Saving theme data:', themeData);

      if (editingId) {
        await updateTheme(editingId, themeData);
        Alert.alert('Success', 'Category updated');
      } else {
        await addTheme(themeData as any);
        Alert.alert('Success', 'Category created');
      }

      resetForm();
      loadData();
    } catch (e: any) {
      console.error('Submit Error:', e);
      Alert.alert('Error', e.message || 'Failed to save');
    } finally {
      setLoading(false);
    }
  }

  function handleEdit(theme: Theme) {
    setEditingId(theme.id);
    const lang = theme.language || 'en';
    const name = theme.title[lang] || theme.title.ar || theme.title.fr || '';
    setFormData({
      language: lang,
      name: name,
      order: (theme.sortOrder || 0).toString(),
      isPremium: !!theme.isPremium,
      imageUri: null,
      imageKey: theme.imageKey || null,
      currentImageUrl: theme.imageUrl || null,
    });
  }

  async function handleDelete(id: string) {
    Alert.alert('Confirm', 'Delete this category?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: async () => {
        await deleteTheme(id);
        loadData();
      }},
    ]);
  }

  function resetForm() {
    setEditingId(null);
    setFormData({
      language: 'en',
      name: '',
      order: '0',
      isPremium: false,
      imageUri: null,
      imageKey: null,
      currentImageUrl: null,
    });
  }

  const filteredThemes = themes.filter(t => filterLang === 'all' || t.language === filterLang);

  return (
    <AdminLayout
      activeId="image_word"
      title="Create and Manage Main Category"
      subtitle="Organize your image-word competitions"
      contentContainerStyle={{paddingBottom: 40}}
    >
      {/* Create / Edit Form */}
      <View style={{flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 10}}>
        <Button
            title="+ Create New Question"
            onPress={() => nav.navigate('AdminLevelEditor')}
            style={{backgroundColor: '#10b981'}}
            size="small"
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{editingId ? 'Update Category' : 'Create Main Category'}</Text>

        <View style={styles.formRow}>
            {/* Language */}
            <View style={styles.inputGroup}>
                <Text style={styles.label}>Language *</Text>
                <View style={styles.langSelector}>
                    {LANGUAGES.map(l => (
                        <TouchableOpacity
                            key={l.code}
                            style={[styles.langBadge, formData.language === l.code && styles.langBadgeActive]}
                            onPress={() => setFormData({...formData, language: l.code})}
                        >
                            <Text style={[styles.langText, formData.language === l.code && styles.langTextActive]}>{l.label}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>
        </View>

        <View style={styles.formRow}>
            {/* Name */}
            <View style={[styles.inputGroup, {flex: 2}]}>
                <Text style={styles.label}>Category Name *</Text>
                <Input
                    value={formData.name}
                    onChangeText={t => setFormData({...formData, name: t})}
                    placeholder="Enter category name"
                />
            </View>

            {/* Order */}
            <View style={[styles.inputGroup, {flex: 1}]}>
                <Text style={styles.label}>Order</Text>
                <Input
                    value={formData.order}
                    onChangeText={t => setFormData({...formData, order: t})}
                    keyboardType="numeric"
                    placeholder="0"
                />
            </View>
        </View>

        <View style={styles.formRow}>
            {/* Image */}
            <View style={[styles.inputGroup, {flex: 2}]}>
                <Text style={styles.label}>Image</Text>

                {__DEV__ ? (
                    // Development Mode: Select Local Asset
                    <View>
                        <ImageSelector
                            selectedKey={formData.imageKey}
                            onSelect={(key) => setFormData({...formData, imageKey: key, imageUri: null, currentImageUrl: null})}
                        />
                         {/* Show existing remote image if no local key selected yet */}
                        {!formData.imageKey && formData.currentImageUrl && (
                            <View style={{marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 10}}>
                                <Image source={{uri: formData.currentImageUrl}} style={{width: 50, height: 50, borderRadius: 4}} />
                                <View>
                                    <Text style={{fontSize: 12, color: '#666'}}>Remote Image</Text>
                                    <TouchableOpacity
                                        onPress={async () => {
                                            setLoading(true);
                                            const key = await localizeImage(formData.currentImageUrl!);
                                            setLoading(false);
                                            if (key) {
                                                setFormData({...formData, imageKey: key, currentImageUrl: null});
                                                Alert.alert('Success', 'Image downloaded locally!');
                                            }
                                        }}
                                        style={{marginTop: 5, backgroundColor: '#10b981', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 4, alignSelf: 'flex-start'}}
                                    >
                                        <Text style={{color: 'white', fontSize: 10, fontWeight: 'bold'}}>Download & Use Local</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}
                    </View>
                ) : (
                    // Production Mode: Upload File
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                        <TouchableOpacity onPress={pickImage} style={styles.imagePicker}>
                            <Text style={{color: '#666'}}>Choose File</Text>
                        </TouchableOpacity>
                        {(formData.imageUri || formData.currentImageUrl) && (
                            <Image
                                source={{uri: formData.imageUri || formData.currentImageUrl!}}
                                style={{width: 40, height: 40, borderRadius: 4}}
                            />
                        )}
                        <Text style={{fontSize: 12, color: '#999'}}>{formData.imageUri ? 'New image selected' : 'No new image'}</Text>
                    </View>
                )}
            </View>

            {/* Premium Switch */}
            <View style={[styles.inputGroup, {flex: 1, alignItems: 'flex-start'}]}>
                <Text style={styles.label}>Is Premium?</Text>
                <Switch
                    value={formData.isPremium}
                    onValueChange={v => setFormData({...formData, isPremium: v})}
                    trackColor={{false: '#e2e8f0', true: '#f43f5e'}}
                />
            </View>
        </View>

        <View style={{marginTop: 20, flexDirection: 'row', gap: 10}}>
            <Button
                title={loading ? 'Saving...' : (editingId ? 'Update' : 'Submit')}
                onPress={handleSubmit}
                disabled={loading}
                style={{backgroundColor: '#f43f5e', minWidth: 100, opacity: loading ? 0.7 : 1}}
            />
            {editingId && <Button title="Cancel" onPress={resetForm} variant="secondary" disabled={loading} />}
        </View>
      </View>

      {/* Table Section */}
      <View style={[styles.card, {marginTop: 20}]}>
        <View style={styles.tableHeaderRow}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                <Text style={styles.sectionTitle}>Categories View</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{maxHeight: 40}}>
                <TouchableOpacity
                    style={[styles.filterBadge, filterLang === 'all' && styles.filterBadgeActive]}
                    onPress={() => setFilterLang('all')}
                >
                    <Text style={[styles.filterText, filterLang === 'all' && styles.filterTextActive]}>All</Text>
                </TouchableOpacity>
                {LANGUAGES.map(l => (
                    <TouchableOpacity
                        key={l.code}
                        style={[styles.filterBadge, filterLang === l.code && styles.filterBadgeActive]}
                        onPress={() => setFilterLang(l.code)}
                    >
                        <Text style={[styles.filterText, filterLang === l.code && styles.filterTextActive]}>{l.label}</Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>
        </View>

        {/* Table Header */}
        <View style={styles.thead}>
            <Text style={[styles.th, {flex: 0.5}]}>#</Text>
            <Text style={[styles.th, {flex: 1}]}>Language</Text>
            <Text style={[styles.th, {flex: 2}]}>Name</Text>
            <Text style={[styles.th, {flex: 1}]}>Image</Text>
            <Text style={[styles.th, {flex: 1}]}>Premium</Text>
            <Text style={[styles.th, {flex: 1}]}>Order</Text>
            <Text style={[styles.th, {flex: 1}]}>Action</Text>
        </View>

        {/* Table Body */}
        {filteredThemes.map((theme, idx) => (
            <View key={theme.id} style={styles.tr}>
                <Text style={[styles.td, {flex: 0.5}]}>{idx + 1}</Text>
                <Text style={[styles.td, {flex: 1}]}>
                    {LANGUAGES.find(l => l.code === theme.language)?.label || theme.language || 'N/A'}
                </Text>
                <Text style={[styles.td, {flex: 2, fontWeight: 'bold'}]}>
                    {theme.title[theme.language || 'ar'] || theme.title.ar || theme.title.fr || 'No Name'}
                </Text>
                <View style={[styles.td, {flex: 1}]}>
                    {/* Display Image using helper */}
                    {(theme.imageKey || theme.imageUrl) ? (
                        <Image
                            source={getImageSource(theme.imageKey) || {uri: theme.imageUrl}}
                            style={{width: 30, height: 30, borderRadius: 4}}
                            resizeMode="contain"
                        />
                    ) : (
                        <Text style={{fontSize: 20}}>{theme.icon}</Text>
                    )}
                </View>
                <View style={[styles.td, {flex: 1}]}>
                     <View style={[styles.statusBadge, {backgroundColor: theme.isPremium ? '#f43f5e' : '#22c55e'}]}>
                         <Text style={{color: 'white', fontSize: 10}}>{theme.isPremium ? 'Yes' : 'No'}</Text>
                     </View>
                </View>
                <Text style={[styles.td, {flex: 1}]}>{theme.sortOrder || 0}</Text>
                <View style={[styles.td, {flex: 1, flexDirection: 'row', gap: 5}]}>
                    <TouchableOpacity onPress={() => nav.navigate('AdminLevelsScreen', {themeId: theme.id})} style={[styles.actionBtn, {backgroundColor: '#8b5cf6'}]}>
                        <Text style={{color: 'white', fontSize: 12}}>📋</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleEdit(theme)} style={[styles.actionBtn, {backgroundColor: '#3b82f6'}]}>
                        <Text style={{color: 'white', fontSize: 12}}>✏️</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDelete(theme.id)} style={[styles.actionBtn, {backgroundColor: '#ef4444'}]}>
                        <Text style={{color: 'white', fontSize: 12}}>🗑️</Text>
                    </TouchableOpacity>
                </View>
            </View>
        ))}

        {filteredThemes.length === 0 && (
            <Text style={{padding: 20, textAlign: 'center', color: '#999'}}>No categories found.</Text>
        )}
      </View>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  card: {backgroundColor: '#fff', padding: 20, borderRadius: 12, elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5},
  sectionTitle: {fontSize: 18, fontWeight: 'bold', color: '#f43f5e', marginBottom: 20},
  formRow: {flexDirection: 'row', gap: 15, marginBottom: 15, flexWrap: 'wrap'},
  inputGroup: {flex: 1, minWidth: 200},
  label: {fontSize: 14, color: '#334155', marginBottom: 5, fontWeight: '600'},

  langSelector: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  langBadge: {paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0'},
  langBadgeActive: {backgroundColor: '#f43f5e', borderColor: '#f43f5e'},
  langText: {fontSize: 12, color: '#64748b'},
  langTextActive: {color: 'white'},

  imagePicker: {padding: 10, borderWidth: 1, borderColor: '#ccc', borderRadius: 6, backgroundColor: '#f8fafc'},

  tableHeaderRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15},
  filterBadge: {marginRight: 10, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4, backgroundColor: '#f1f5f9'},
  filterBadgeActive: {backgroundColor: '#f43f5e'},
  filterText: {fontSize: 12, color: '#64748b'},
  filterTextActive: {color: 'white'},

  thead: {flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#e2e8f0', backgroundColor: '#f8fafc'},
  th: {fontWeight: 'bold', color: '#475569', fontSize: 13, paddingHorizontal: 5},
  tr: {flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', alignItems: 'center'},
  td: {fontSize: 13, color: '#334155', paddingHorizontal: 5},

  statusBadge: {paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10},
  actionBtn: {width: 24, height: 24, borderRadius: 4, justifyContent: 'center', alignItems: 'center'},
});
