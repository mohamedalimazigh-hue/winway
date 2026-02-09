import React, {useState, useEffect} from 'react';
import {View, StyleSheet, ScrollView, Alert, Image, TouchableOpacity} from 'react-native';
import {AdminLayout} from './components/AdminLayout';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {Input} from '@components/Input';
import {useNavigation, useRoute} from '@react-navigation/native';
import {getSponsorGames, saveSponsorGame, SponsorGame} from '@services/local/admin/sponsors';
import {ImageSelector} from './components/ImageSelector';
import {Ionicons} from '@expo/vector-icons';
import {getImageSource} from '@services/imageRegistry';

export function AdminSponsorGameEditor() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const {gameId} = route.params || {};

  const [game, setGame] = useState<SponsorGame | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Memory Game State
  const [memoryImages, setMemoryImages] = useState<string[]>([]);
  
  // Quiz Game State
  type QuizQuestion = {
    question: string;
    options: string[];
    answer: string;
  };
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);

  useEffect(() => {
    if (gameId) loadGame();
  }, [gameId]);

  async function loadGame() {
    setLoading(true);
    const games = await getSponsorGames();
    const target = games.find(g => g.id === gameId);
    if (target) {
        setGame(target);
        if (target.type === 'memory') {
            setMemoryImages(target.config?.images || []);
        } else if (target.type === 'quiz') {
            setQuizQuestions(target.config?.questions || []);
        }
    } else {
        Alert.alert('Error', 'Game not found');
        nav.goBack();
    }
    setLoading(false);
  }

  async function handleSave() {
    if (!game) return;
    
    console.log('[AdminSponsor] Saving game:', game.id, game.type);
    console.log('[AdminSponsor] Memory Images:', memoryImages);
    console.log('[AdminSponsor] Quiz Questions:', quizQuestions);

    try {
        const updatedConfig = {
            ...game.config,
            images: game.type === 'memory' ? memoryImages : undefined,
            questions: game.type === 'quiz' ? quizQuestions : undefined,
        };
        
        console.log('[AdminSponsor] Updated Config:', updatedConfig);

        const updatedGame = { ...game, config: updatedConfig };
        await saveSponsorGame(updatedGame);
        Alert.alert('Success', 'Game content updated!');
    } catch (e) {
        console.error('[AdminSponsor] Save Error:', e);
        Alert.alert('Error', 'Failed to save changes');
    }
  }

  // --- Memory Game Helpers ---
  function addMemoryImage(key: string) {
    if (memoryImages.includes(key)) {
        Alert.alert('Info', 'Image already added');
        return;
    }
    setMemoryImages([...memoryImages, key]);
  }

  function removeMemoryImage(index: number) {
    const next = [...memoryImages];
    next.splice(index, 1);
    setMemoryImages(next);
  }

  // --- Quiz Game Helpers ---
  function addQuestion() {
    setQuizQuestions(prev => [
      ...prev,
      { question: '', options: ['', '', '', ''], answer: '' },
    ]);
  }

  function removeQuestion(index: number) {
    setQuizQuestions(prev => prev.filter((_, i) => i !== index));
  }

  function updateQuestion(index: number, field: 'question' | 'answer', value: string) {
    setQuizQuestions(prev =>
      prev.map((q, i) => (i === index ? { ...q, [field]: value } : q))
    );
  }

  function updateOption(index: number, optIdx: number, value: string) {
    setQuizQuestions(prev =>
      prev.map((q, i) =>
        i === index
          ? { ...q, options: q.options.map((opt, j) => (j === optIdx ? value : opt)) }
          : q
      )
    );
  }

  if (loading || !game) return <AdminLayout title="Loading..." activeId="sponsors"><Text>Loading...</Text></AdminLayout>;

  return (
    <AdminLayout 
        activeId="sponsors" 
        title={`Edit Content: ${game.name}`} 
        subtitle={`Type: ${game.type.toUpperCase()}`}
        actions={<Button title="Save Changes" onPress={handleSave} />}
    >
        <ScrollView contentContainerStyle={styles.content}>
            
            {/* Memory Game Editor */}
            {game.type === 'memory' && (
                <View>
                    <Text style={styles.sectionTitle}>Game Images (Pairs)</Text>
                    <Text style={styles.hint}>Add images that will be used as pairs in the memory game.</Text>
                    
                    <View style={styles.grid}>
                        {memoryImages.map((imgKey, i) => (
                            <View key={i} style={styles.imageCard}>
                                <Image source={getImageSource(imgKey)} style={styles.previewImage} resizeMode="contain" />
                                <TouchableOpacity onPress={() => removeMemoryImage(i)} style={styles.removeBtn}>
                                    <Ionicons name="close-circle" size={24} color="#ef4444" />
                                </TouchableOpacity>
                                <Text style={styles.imageLabel}>{imgKey}</Text>
                            </View>
                        ))}
                        
                        {/* Add Image */}
                        <View style={[styles.imageCard, {justifyContent: 'center', borderStyle: 'dashed'}]}>
                            <ImageSelector onSelect={addMemoryImage} />
                        </View>
                    </View>
                </View>
            )}

            {/* Quiz Game Editor */}
            {game.type === 'quiz' && (
                <View>
                    <Text style={styles.sectionTitle}>Quiz Questions</Text>
                    <Text style={styles.hint}>Add multiple choice questions for the competition.</Text>
                    
                    {quizQuestions.map((q, i) => (
                        <View key={i} style={styles.questionCard}>
                            <View style={styles.qHeader}>
                                <Text style={styles.qIndex}>Q{i + 1}</Text>
                                <TouchableOpacity onPress={() => removeQuestion(i)}>
                                    <Ionicons name="trash-outline" size={20} color="#ef4444" />
                                </TouchableOpacity>
                            </View>
                            
                            <Input 
                                placeholder="Question Text" 
                                value={q.question} 
                                onChangeText={t => updateQuestion(i, 'question', t)} 
                            />
                            
                            <View style={styles.optionsGrid}>
                                {[0, 1, 2, 3].map(optIdx => (
                                    <View key={optIdx} style={styles.optionRow}>
                                        <Input 
                                            placeholder={`Option ${optIdx + 1}`} 
                                            value={q.options?.[optIdx] || ''} 
                                            onChangeText={t => updateOption(i, optIdx, t)}
                                            style={{flex: 1, marginBottom: 0}}
                                        />
                                        <TouchableOpacity 
                                            onPress={() => updateQuestion(i, 'answer', q.options?.[optIdx] || '')}
                                            style={[styles.radio, q.answer === q.options?.[optIdx] && q.answer ? styles.radioSelected : null]}
                                        >
                                            {q.answer === q.options?.[optIdx] && q.answer ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}
                                        </TouchableOpacity>
                                    </View>
                                ))}
                            </View>
                        </View>
                    ))}

                    <Button title="+ Add Question" onPress={addQuestion} style={{marginTop: 10}} />
                </View>
            )}

        </ScrollView>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 5 },
  hint: { color: '#64748b', marginBottom: 20 },
  
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 15 },
  imageCard: {
      width: 100, height: 120, 
      backgroundColor: '#fff', borderRadius: 12, 
      alignItems: 'center', padding: 10,
      borderWidth: 1, borderColor: '#e2e8f0',
      position: 'relative'
  },
  previewImage: { width: 60, height: 60, marginBottom: 10 },
  imageLabel: { fontSize: 10, color: '#64748b', textAlign: 'center' },
  removeBtn: { position: 'absolute', top: -5, right: -5, backgroundColor: '#fff', borderRadius: 12 },
  
  questionCard: { backgroundColor: '#f8fafc', padding: 15, borderRadius: 12, marginBottom: 15, borderWidth: 1, borderColor: '#e2e8f0' },
  qHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  qIndex: { fontWeight: 'bold', color: '#64748b' },
  optionsGrid: { gap: 8, marginTop: 10 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#cbd5e1', alignItems: 'center', justifyContent: 'center' },
  radioSelected: { backgroundColor: '#22c55e', borderColor: '#22c55e' },
});
