import React, { useEffect, useState } from 'react';
import { View, FlatList, Alert, StyleSheet, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { AdminLayout } from './components/AdminLayout';
import { Text } from '@components/Text';
import { Button } from '@components/Button';
import { getDeliceQuestions, addDeliceQuestion, deleteDeliceQuestion, DeliceQuestion } from '@services/api/admin/deliceQuiz';
import { Ionicons } from '@expo/vector-icons';

export function AdminDeliceQuizScreen() {
    const [questions, setQuestions] = useState<DeliceQuestion[]>([]);
    const [loading, setLoading] = useState(false);

    // Form
    const [question, setQuestion] = useState('');
    const [opt1, setOpt1] = useState('');
    const [opt2, setOpt2] = useState('');
    const [opt3, setOpt3] = useState('');
    const [opt4, setOpt4] = useState('');
    const [correctIndex, setCorrectIndex] = useState(0);

    useEffect(() => {
        loadQuestions();
    }, []);

    const loadQuestions = async () => {
        setLoading(true);
        try {
            const data = await getDeliceQuestions();
            setQuestions(data);
        } catch (e) {
            Alert.alert('Error', 'Failed to load questions');
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = async () => {
        if (!question || !opt1 || !opt2 || !opt3 || !opt4) {
            Alert.alert('Error', 'Please fill all fields');
            return;
        }

        try {
            await addDeliceQuestion({
                question,
                options: [opt1, opt2, opt3, opt4],
                correctIndex
            });
            Alert.alert('Success', 'Question added!');
            setQuestion('');
            setOpt1('');
            setOpt2('');
            setOpt3('');
            setOpt4('');
            setCorrectIndex(0);
            loadQuestions();
        } catch (e) {
            Alert.alert('Error', 'Failed to add question');
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await deleteDeliceQuestion(id);
            loadQuestions();
        } catch (e) {
            Alert.alert('Error', 'Failed to delete question');
        }
    };

    return (
        <AdminLayout activeId="dashboard" title="Delice Quiz" subtitle="Manage questions for +10 Booster">
            <View style={styles.container}>
                {/* Form */}
                <View style={styles.formCard}>
                    <Text style={styles.cardTitle}>Add New Question</Text>
                    
                    <TextInput 
                        style={styles.input} 
                        placeholder="Question" 
                        value={question} 
                        onChangeText={setQuestion} 
                    />

                    <View style={styles.optionsGrid}>
                        <View style={styles.optionRow}>
                            <TouchableOpacity onPress={() => setCorrectIndex(0)} style={[styles.radio, correctIndex === 0 && styles.radioSelected]} />
                            <TextInput style={styles.inputSmall} placeholder="Option 1" value={opt1} onChangeText={setOpt1} />
                        </View>
                        <View style={styles.optionRow}>
                            <TouchableOpacity onPress={() => setCorrectIndex(1)} style={[styles.radio, correctIndex === 1 && styles.radioSelected]} />
                            <TextInput style={styles.inputSmall} placeholder="Option 2" value={opt2} onChangeText={setOpt2} />
                        </View>
                        <View style={styles.optionRow}>
                            <TouchableOpacity onPress={() => setCorrectIndex(2)} style={[styles.radio, correctIndex === 2 && styles.radioSelected]} />
                            <TextInput style={styles.inputSmall} placeholder="Option 3" value={opt3} onChangeText={setOpt3} />
                        </View>
                        <View style={styles.optionRow}>
                            <TouchableOpacity onPress={() => setCorrectIndex(3)} style={[styles.radio, correctIndex === 3 && styles.radioSelected]} />
                            <TextInput style={styles.inputSmall} placeholder="Option 4" value={opt4} onChangeText={setOpt4} />
                        </View>
                    </View>

                    <Button title="Add Question" onPress={handleAdd} />
                </View>

                {/* List */}
                <Text style={styles.sectionTitle}>Existing Questions ({questions.length})</Text>
                
                {loading ? (
                    <Text>Loading...</Text>
                ) : (
                    <FlatList
                        data={questions}
                        keyExtractor={item => item.id}
                        renderItem={({item}) => (
                            <View style={styles.itemCard}>
                                <View style={{flex: 1}}>
                                    <Text style={styles.qText}>{item.question}</Text>
                                    <Text style={styles.ansText}>Correct: {item.options[item.correctIndex]}</Text>
                                </View>
                                <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
                                    <Ionicons name="trash" size={20} color="#fff" />
                                </TouchableOpacity>
                            </View>
                        )}
                    />
                )}
            </View>
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    formCard: {
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 16,
        marginBottom: 20,
        elevation: 2,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 15,
        color: '#1e293b',
    },
    input: {
        borderWidth: 1,
        borderColor: '#cbd5e1',
        borderRadius: 8,
        padding: 10,
        marginBottom: 10,
        fontSize: 16,
    },
    inputSmall: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#cbd5e1',
        borderRadius: 8,
        padding: 8,
        marginLeft: 10,
    },
    optionsGrid: {
        marginBottom: 15,
    },
    optionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    radio: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#64748b',
    },
    radioSelected: {
        backgroundColor: '#22c55e',
        borderColor: '#22c55e',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 10,
        color: '#334155',
    },
    itemCard: {
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 12,
        marginBottom: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        elevation: 1,
    },
    qText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1e293b',
    },
    ansText: {
        fontSize: 14,
        color: '#22c55e',
        marginTop: 4,
    },
    deleteBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#ef4444',
        justifyContent: 'center',
        alignItems: 'center',
    },
});
