import React, {useState, useEffect} from 'react';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {Input} from '@components/Input';
import {View, StyleSheet, Image, ScrollView, Alert, Switch, TouchableOpacity} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
// import {uploadImage} from '@services/firebase/storage';
// import {addLevel, updateLevel, checkLevelExists, Level} from '@services/firebase/admin/levels';
// import {addLevel, updateLevel, checkLevelExists, Level} from '@services/local/admin/levels';
import {addLevel, updateLevel, checkLevelExists, Level} from '@services/api/admin/levels';
// import {getThemes, Theme} from '@services/local/admin/themes';
import {getThemes, Theme} from '@services/api/admin/themes';
import {useNavigation, useRoute} from '@react-navigation/native';
import {AdminLayout} from './components/AdminLayout';
import {ImageSelector} from './components/ImageSelector';
import {getImageSource} from '@services/imageRegistry';

// Mock uploadImage for local (Connects to server)
const uploadImage = async (uri: string, path: string) => {
    if (!uri) {return '';}

    let base64 = '';
    if (uri.startsWith('data:')) {
        base64 = uri.split(',')[1];
    } else {
        console.warn('URI is not base64, ensure ImagePicker returns base64');
        return uri;
    }

    const fileName = path.split('/').pop() || `level_${Date.now()}.png`;

    try {
        const res = await fetch('http://localhost:3001/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: fileName, base64 }),
        });
        const data = await res.json();
        if (data.success) {return data.imageKey;}
        throw new Error(data.error);
    } catch (e) {
        console.error('Local Upload Failed', e);
        return uri;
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
        if (data.success) {return data.imageKey;}
        throw new Error(data.error);
    } catch (e) {
        console.error('Localize Failed', e);
        Alert.alert('Error', 'Failed to localize image');
        return null;
    }
};

export function AdminLevelEditor() {
  const nav = useNavigation();
  const route = useRoute<any>();
  const {level} = route.params || {}; // level is passed if editing
  const passedThemeId = route.params?.themeId;

  const [themeId, setThemeId] = useState(passedThemeId || level?.themeId || '');
  const [themes, setThemes] = useState<Theme[]>([]);

  const [levelNumber, setLevelNumber] = useState(level?.levelNumber?.toString() || '1');
  const [image, setImage] = useState(level?.imageUrl || null);
  const [imageKey, setImageKey] = useState<string | null>(level?.imageKey || null);
  const [correctAnswer, setCorrectAnswer] = useState(level?.correctAnswer || '');
  const [letters, setLetters] = useState(level?.letters?.join(',') || '');
  const [rewardCoins, setRewardCoins] = useState(level?.rewardCoins?.toString() || '10');
  const [difficulty, setDifficulty] = useState(level?.difficulty || 'easy');
  const [language, _setLanguage] = useState<'ar' | 'fr'>(level?.language || 'ar');
  const [isActive, setIsActive] = useState(level?.isActive ?? true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!passedThemeId) {
        getThemes().then(setThemes).catch(console.error);
    }
  }, [passedThemeId]);



  function generateLettersFromAnswer() {
    const s = (correctAnswer || '').trim();
    if (!s) {
      Alert.alert('Error', 'Please enter Correct Answer first');
      return;
    }
    // Simple shuffle logic
    const arr = s.split('');
    // Add some random letters
    const randoms = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzابتثجحخدذرزسشصضطظعغفقكلمنهوي';
    while (arr.length < 14) {
        arr.push(randoms[Math.floor(Math.random() * randoms.length)]);
    }
    // Shuffle
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    setLetters(arr.join(','));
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
      setImage(uri);
      setImageKey(null); // Reset key if manually picking
    }
  }

  async function handleSubmit() {
    if (!themeId) {
        Alert.alert('Error', 'Please select a category');
        return;
    }
    if (!levelNumber || (!image && !imageKey) || !correctAnswer) {
        Alert.alert('Error', 'Please fill all required fields (Level, Image, Answer)');
        return;
    }

    // Auto-generate letters if empty
    let finalLetters = letters;
    if (!finalLetters) {
        const s = correctAnswer.trim();
        const arr = s.split('');
        const randoms = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzابتثجحخدذرزسشصضطظعغفقكلمنهوي';
        while (arr.length < 14) {
            arr.push(randoms[Math.floor(Math.random() * randoms.length)]);
        }
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        finalLetters = arr.join(',');
        setLetters(finalLetters); // Update state too
    }

    try {
        setLoading(true);

        // Check duplication
        const exists = await checkLevelExists(themeId, parseInt(levelNumber), level?.id);
        if (exists) {
            Alert.alert('Error', `Level ${levelNumber} already exists for this theme`);
            setLoading(false);
            return;
        }

        let imageUrl = image;
        let finalImageKey = imageKey;

        console.log('[AdminLevelEditor] Saving...', { image, imageKey });

        if (image && !image.startsWith('http') && !imageKey) {
            // Upload
            const filename = `levels/${themeId}/${Date.now()}.jpg`;
            const result = await uploadImage(image, filename);
            console.log('[AdminLevelEditor] Upload Result:', result);
            
            // ALWAYS use full URL for display safety, but keep key if it's an internal asset
            if (result.startsWith('srv_') || result.includes('/') || result.length > 20) {
                // It's a key or relative path from local server
                finalImageKey = result;
                imageUrl = `http://localhost:3001/uploads/${result}`; // Direct link to local server
            } else {
                imageUrl = result;
            }
        }

        const data: Partial<Level> = {
            themeId,
            levelNumber: parseInt(levelNumber),
            imageUrl: imageUrl || '',
            imageKey: finalImageKey || null, 
            correctAnswer,
            letters: finalLetters.split(',').map((l: string) => l.trim()).filter(Boolean),
            rewardCoins: parseInt(rewardCoins),
            difficulty,
            language,
            isActive,
        };

        // FORCE FIX: Ensure imageKey is sent even if null, so backend can clear it.
        // Only delete if undefined.
        if (data.imageKey === undefined) delete (data as any).imageKey; 

        console.log('[AdminLevelEditor] Sending Data:', JSON.stringify(data, null, 2));

        if (level) {
            await updateLevel(level.id, data);
            Alert.alert('Success', 'Level updated');
        } else {
            await addLevel(data as any);
            Alert.alert('Success', 'Level created');
        }
        nav.goBack();
    } catch (e: any) {
        Alert.alert('Error', e.message || 'Failed to save level');
    } finally {
        setLoading(false);
    }
  }

  return (
    <AdminLayout title={level ? 'Edit Level' : 'New Level'} showBack>
        <ScrollView contentContainerStyle={styles.container}>
            <View style={styles.card}>

                {!passedThemeId && (
                    <View style={styles.row}>
                        <View style={{flex: 1}}>
                            <Text style={styles.label}>Select Category</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexDirection: 'row'}}>
                                {themes.map(t => (
                                    <TouchableOpacity
                                        key={t.id}
                                        style={[styles.badge, themeId === t.id && styles.badgeActive, {marginRight: 5}]}
                                        onPress={() => setThemeId(t.id)}
                                    >
                                        <Text style={[styles.badgeText, themeId === t.id && styles.badgeTextActive]}>
                                            {t.title.en || t.title.ar || t.title.fr}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    </View>
                )}

                <View style={styles.row}>
                    <View style={{flex: 1}}>
                        <Text style={styles.label}>Level Number</Text>
                        <Input value={levelNumber} onChangeText={setLevelNumber} keyboardType="numeric" />
                    </View>
                    <View style={{flex: 1}}>
                        <Text style={styles.label}>Difficulty</Text>
                        {/* Simple Selector */}
                        <View style={{flexDirection: 'row', gap: 5}}>
                            {['easy', 'medium', 'hard'].map(d => (
                                <TouchableOpacity
                                    key={d}
                                    style={[styles.badge, difficulty === d && styles.badgeActive]}
                                    onPress={() => setDifficulty(d)}
                                >
                                    <Text style={[styles.badgeText, difficulty === d && styles.badgeTextActive]}>{d}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View>

                <View style={{marginTop: 15}}>
                    <Text style={styles.label}>Level Image</Text>
                    
                    <View style={{gap: 15}}>
                        {/* Option 1: Select from built-in assets */}
                        <View>
                            <Text style={{fontSize: 12, color: '#64748b', marginBottom: 5}}>Option 1: Select Built-in Asset</Text>
                            <ImageSelector
                                selectedKey={imageKey}
                                onSelect={(key) => {
                                    setImageKey(key);
                                    setImage(null);
                                }}
                            />
                        </View>

                        <Text style={{textAlign: 'center', color: '#cbd5e1'}}>- OR -</Text>

                        {/* Option 2: Upload custom image */}
                        <View>
                            <Text style={{fontSize: 12, color: '#64748b', marginBottom: 5}}>Option 2: Upload Custom Image</Text>
                            <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                                <Button title="Pick from Gallery" onPress={pickImage} variant="secondary" size="small" />
                                {image && !imageKey && <Text style={{color: 'green', fontSize: 12}}>Custom Image Selected</Text>}
                            </View>
                        </View>

                        {/* Helper: Download to local (Dev only) */}
                        {__DEV__ && !imageKey && image && image.startsWith('http') && (
                            <TouchableOpacity
                                onPress={async () => {
                                    setLoading(true);
                                    const key = await localizeImage(image);
                                    setLoading(false);
                                    if (key) {
                                        setImageKey(key);
                                        setImage(null);
                                        Alert.alert('Success', 'Image downloaded locally!');
                                    }
                                }}
                                style={{backgroundColor: '#10b981', padding: 8, borderRadius: 6, alignSelf: 'flex-start'}}
                            >
                                <Text style={{color: 'white', fontSize: 12}}>Download & Use Local</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* Preview of whatever is selected */}
                    {(image || imageKey) && (
                        <View style={{marginTop: 10, alignItems: 'center'}}>
                            <Image
                                source={getImageSource(imageKey) || {uri: image!}}
                                style={{width: 120, height: 120, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0'}}
                                resizeMode="contain"
                            />
                        </View>
                    )}
                </View>

                <View style={{marginTop: 15}}>
                    <Text style={styles.label}>Correct Answer</Text>
                    <Input value={correctAnswer} onChangeText={setCorrectAnswer} placeholder="e.g. CAT" />
                </View>

                <View style={{marginTop: 15}}>
                    <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
                        <Text style={styles.label}>Letters (comma separated)</Text>
                        <TouchableOpacity onPress={generateLettersFromAnswer}>
                            <Text style={{color: '#3b82f6', fontWeight: 'bold'}}>Auto Generate</Text>
                        </TouchableOpacity>
                    </View>
                    <Input value={letters} onChangeText={setLetters} placeholder="C,A,T,X,Y,Z..." multiline />
                </View>

                <View style={styles.row}>
                    <View style={{flex: 1}}>
                        <Text style={styles.label}>Reward Coins</Text>
                        <Input value={rewardCoins} onChangeText={setRewardCoins} keyboardType="numeric" />
                    </View>
                    <View style={{flex: 1, alignItems: 'center'}}>
                        <Text style={styles.label}>Active</Text>
                        <Switch value={isActive} onValueChange={setIsActive} />
                    </View>
                </View>

                <Button
                    title={loading ? 'Saving...' : 'Save Level'}
                    onPress={handleSubmit}
                    style={{marginTop: 30}}
                    disabled={loading}
                />

            </View>
        </ScrollView>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
    container: {paddingBottom: 40},
    card: {backgroundColor: 'white', padding: 20, borderRadius: 12},
    row: {flexDirection: 'row', gap: 15, marginTop: 15},
    label: {fontSize: 14, fontWeight: 'bold', color: '#334155', marginBottom: 5},
    badge: {paddingHorizontal: 10, paddingVertical: 5, borderRadius: 15, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0'},
    badgeActive: {backgroundColor: '#3b82f6', borderColor: '#3b82f6'},
    badgeText: {fontSize: 12, color: '#64748b'},
    badgeTextActive: {color: 'white'},
});
