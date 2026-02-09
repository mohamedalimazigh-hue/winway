import React, {useState, useEffect} from 'react';
import {View, Text, StyleSheet, FlatList, Alert, TouchableOpacity, Platform} from 'react-native';
import {AdminLayout} from './components/AdminLayout';
import {Input} from '@components/Input';
import {Button} from '@components/Button';
import {useRoute} from '@react-navigation/native';
import {SERVER_URL} from '../../config';
import {Ionicons} from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { read, utils, write } from 'xlsx';

export function AdminChallengeQuestions() {
  const {params} = useRoute<any>();
  const themeId = params?.themeId;
  const [questions, setQuestions] = useState<any[]>([]);
  const [qText, setQText] = useState('');
  const [option1, setOption1] = useState('');
  const [option2, setOption2] = useState('');
  const [option3, setOption3] = useState('');
  const [option4, setOption4] = useState('');
  const [correctIdx, setCorrectIdx] = useState<number>(-1);
  const [submitting, setSubmitting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<{name: string, uri: string} | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const scrollRef = React.useRef<FlatList>(null);

  useEffect(() => {
    if (themeId) load();
  }, [themeId]);

  async function load() {
    try {
        const res = await fetch(`${SERVER_URL}/challenge/questions?themeId=${themeId}`);
        const data = await res.json();
        if (Array.isArray(data)) {
            setQuestions(data);
        }
    } catch (e) {
        // Silent fail or alert if needed
        console.log('Failed to load questions', e);
    }
  }

  async function handleSelectFile() {
      try {
        console.log('[Select] Starting picker...');
        const res = await DocumentPicker.getDocumentAsync({
            type: '*/*', 
            copyToCacheDirectory: true
        });
        
        console.log('[Select] Result:', res);
        if (res.canceled) return;
        
        const asset = res.assets[0];
        if (!asset) {
            Alert.alert('Error', 'No file selected');
            return;
        }

        // Validate Extension manually
        if (!asset.name.endsWith('.xlsx') && !asset.name.endsWith('.xls')) {
            Alert.alert('Error', 'Please select an Excel file (.xlsx or .xls)');
            return;
        }

        setSelectedFile({name: asset.name, uri: asset.uri});

      } catch (e: any) {
          console.error('[Select Error]', e);
          Alert.alert('Error', 'Failed to select file');
      }
  }

  async function handleUploadFile() {
    if (!selectedFile) return;

    try {
        setImporting(true);
        console.log('[Upload] Processing file:', selectedFile.uri);

        let wb;
        try {
            if (Platform.OS === 'web') {
                const response = await fetch(selectedFile.uri);
                const blob = await response.blob();
                const buffer = await blob.arrayBuffer();
                wb = read(buffer, { type: 'array' });
            } else {
                const b64 = await FileSystem.readAsStringAsync(selectedFile.uri, { encoding: FileSystem.EncodingType.Base64 });
                wb = read(b64, { type: 'base64' });
            }
            console.log('[Upload] Workbook read success');
        } catch (readErr: any) {
             Alert.alert('Error', 'Failed to read file: ' + (readErr.message || 'Unknown error'));
             console.error('[Upload Read Error]', readErr);
             setImporting(false);
             return;
        }

        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = utils.sheet_to_json(ws, { header: 1 }); // Array of arrays

        console.log('[Upload] Raw Data Rows:', data.length);
        const payload: any[] = [];
        let skippedCount = 0;
        
        // Skip header row (index 0)
        for (let i = 1; i < data.length; i++) {
            const row: any = data[i];
            
            // Check basic row validity
            if (!Array.isArray(row) || row.length === 0) {
                console.log(`[Upload] Row ${i} skipped: Empty or not array`);
                skippedCount++;
                continue;
            }
            
            // Expected: Col A=Question, B=Option1, C=Option2, D=Option3, E=Option4, F=Answer
            // We use safe access instead of destructuring to handle sparse arrays
            const q = row[0];
            const o1 = row[1];
            const o2 = row[2];
            const o3 = row[3];
            const o4 = row[4];
            const ans = row[5];

            // Strict check for required fields
            if (!q || !o1 || !o2 || !o3 || !o4 || ans === undefined || ans === null || ans === '') {
                console.log(`[Upload] Row ${i} skipped: Missing fields. Q="${q}", Ans="${ans}"`);
                skippedCount++;
                continue;
            }

            // Handle Answer: 
            // If it's a number 1-4, pick corresponding option.
            // If it's text, use it directly (must match exactly one option usually, but we store string).
            let finalAns = ans;
            let matched = false;
            
            if (typeof ans === 'number') {
                const idx = ans - 1;
                if (idx >= 0 && idx <= 3) {
                    finalAns = [o1, o2, o3, o4][idx];
                    matched = true;
                }
            } else {
                // Try parsing as number first ("1", "2")
                const idx = parseInt(ans) - 1;
                if (!isNaN(idx) && idx >= 0 && idx <= 3) {
                    finalAns = [o1, o2, o3, o4][idx];
                    matched = true;
                } else {
                    // Assume it's the text itself
                    finalAns = ans.toString().trim();
                    // Optional: Check if it matches one of the options?
                    // For flexibility, we allow it, but let's try to find exact match
                    if ([o1, o2, o3, o4].some(o => o == finalAns)) matched = true;
                }
            }

            // Optional: If you want to enforce answer must be one of options or valid index
            // if (!matched) { ... }

            payload.push({
                theme_id: themeId,
                type: 'mcq',
                data: {
                    question: q,
                    options: [o1, o2, o3, o4],
                    answer: finalAns
                },
                time_limit: 30
            });
        }

        console.log(`[Upload] Processed: ${payload.length} valid, ${skippedCount} skipped`);

        if (payload.length === 0) {
            Alert.alert('Error', `No valid questions found in ${data.length - 1} rows. Check logs for details.`);
            setImporting(false);
            return;
        }

        // Send Bulk
        console.log('[Upload] Sending to server...');
        const resp = await fetch(`${SERVER_URL}/challenge/questions/bulk`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(payload)
        });

        if (resp.ok) {
            const json = await resp.json();
            Alert.alert('Success', `Imported ${json.count} questions`);
            setSelectedFile(null); // Reset after success
            load();
        } else {
            const err = await resp.text();
            console.error('[Upload Server Error]', err);
            Alert.alert('Error', 'Import failed: ' + err);
        }

    } catch (e: any) {
        console.error('[Upload Global Error]', e);
        Alert.alert('Error', 'Failed to import: ' + e.message);
    } finally {
        setImporting(false);
    }
  }

  async function handleDownloadTemplate() {
      try {
          const data = [
              ["Question", "Option 1", "Option 2", "Option 3", "Option 4", "Correct Answer (1-4)"],
              ["ما هي عاصمة تونس؟", "صفاقس", "سوسة", "تونس", "بنزرت", "3"],
              ["Example Question?", "Opt1", "Opt2", "Opt3", "Opt4", "1"]
          ];

          const ws = utils.aoa_to_sheet(data);
          const wb = utils.book_new();
          utils.book_append_sheet(wb, ws, "Template");

          if (Platform.OS === 'web') {
              // Web Download Logic
              const wbout = write(wb, { type: 'array', bookType: 'xlsx' });
              const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
              
              // Create download link
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "challenge_template.xlsx";
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              URL.revokeObjectURL(url);
          } else {
              // Native Download Logic (Share)
              const wbout = write(wb, { type: 'base64', bookType: 'xlsx' });
              const uri = FileSystem.cacheDirectory + 'challenge_template.xlsx';
              
              await FileSystem.writeAsStringAsync(uri, wbout, {
                  encoding: FileSystem.EncodingType.Base64
              });

              if (await Sharing.isAvailableAsync()) {
                  await Sharing.shareAsync(uri, {
                      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                      dialogTitle: 'Download Template',
                      UTI: 'com.microsoft.excel.xlsx'
                  });
              } else {
                  Alert.alert('Info', 'Sharing not available on this device');
              }
          }
      } catch (e: any) {
          Alert.alert('Error', 'Failed to generate template: ' + e.message);
          console.error(e);
      }
  }

  async function handleAdd() {
    const opts = [option1, option2, option3, option4].map(o => o.trim());
    const question = qText.trim();
    
    if (!question) return Alert.alert('Error', 'Question text is required');
    if (opts.some(o => !o)) return Alert.alert('Error', 'All 4 options are required');
    if (correctIdx === -1) return Alert.alert('Error', 'Please select the correct answer');

    const correct = opts[correctIdx];

    const payload = {
        theme_id: themeId,
        type: 'mcq',
        data: {
            question,
            options: opts,
            answer: correct
        },
        time_limit: 30
    };

    setSubmitting(true);
    try {
        const url = editingId 
            ? `${SERVER_URL}/challenge/questions/${editingId}`
            : `${SERVER_URL}/challenge/questions`;
            
        const method = editingId ? 'PATCH' : 'POST';

        const res = await fetch(url, {
            method,
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(payload)
        });
        if (res.ok) {
            setQText('');
            setOption1(''); setOption2(''); setOption3(''); setOption4('');
            setCorrectIdx(-1);
            setEditingId(null);
            load();
            Alert.alert('Success', editingId ? 'Question updated' : 'Question added');
        } else {
            const err = await res.text();
            Alert.alert('Error', 'Failed: ' + err);
        }
    } catch (e: any) {
        Alert.alert('Error', 'Network error');
    } finally {
        setSubmitting(false);
    }
  }

  function handleEdit(item: any) {
      setEditingId(item.id);
      setQText(item.data.question);
      setOption1(item.data.options[0] || '');
      setOption2(item.data.options[1] || '');
      setOption3(item.data.options[2] || '');
      setOption4(item.data.options[3] || '');
      
      const idx = item.data.options.indexOf(item.data.answer);
      setCorrectIdx(idx >= 0 ? idx : -1);
      
      // Scroll to top
      scrollRef.current?.scrollToOffset({ offset: 0, animated: true });
  }

  function handleCancelEdit() {
      setEditingId(null);
      setQText('');
      setOption1(''); setOption2(''); setOption3(''); setOption4('');
      setCorrectIdx(-1);
  }

  async function handleDelete(id: string) {
      try {
          await fetch(`${SERVER_URL}/challenge/questions/${id}`, {method: 'DELETE'});
          load();
      } catch (e) {}
  }

  const renderOptionInput = (val: string, setVal: (t: string) => void, idx: number, placeholder: string) => (
      <View style={{flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10}}>
          <TouchableOpacity onPress={() => setCorrectIdx(idx)}>
              <Ionicons 
                  name={correctIdx === idx ? "radio-button-on" : "radio-button-off"} 
                  size={24} 
                  color={correctIdx === idx ? "#10b981" : "#cbd5e1"} 
              />
          </TouchableOpacity>
          <View style={{flex: 1}}>
              <Input placeholder={placeholder} value={val} onChangeText={setVal} style={{marginBottom: 0}} />
          </View>
      </View>
  );

  return (
    <AdminLayout activeId="challenge" title="Manage Questions" subtitle={`Theme ID: ${themeId}`}>
       <View style={{flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 10, gap: 10, alignItems: 'center'}}>
           {selectedFile && <Text style={{fontSize: 12, color: '#666'}}>Selected: {selectedFile.name}</Text>}
           <Button title="Download Template" onPress={handleDownloadTemplate} variant="secondary" size="small" />
           <Button title="Select File" onPress={handleSelectFile} variant="primary" size="small" disabled={importing} />
           {selectedFile && (
               <Button title={importing ? "Uploading..." : "Upload"} onPress={handleUploadFile} variant="success" size="small" disabled={importing} />
           )}
       </View>

       <View style={styles.card}>
           <Text style={styles.h2}>{editingId ? 'Edit Question' : 'Add New MCQ'}</Text>
           <Input placeholder="Question Text" value={qText} onChangeText={setQText} style={{marginBottom: 15}} />
           
           <Text style={styles.label}>Options (Select the correct one):</Text>
           
           <View style={{flexDirection: 'row', gap: 10}}>
               {renderOptionInput(option1, setOption1, 0, "Option 1")}
               {renderOptionInput(option2, setOption2, 1, "Option 2")}
           </View>
           <View style={{flexDirection: 'row', gap: 10}}>
               {renderOptionInput(option3, setOption3, 2, "Option 3")}
               {renderOptionInput(option4, setOption4, 3, "Option 4")}
           </View>
           
           <View style={{flexDirection: 'row', gap: 10, marginTop: 15}}>
               <Button 
                   title={submitting ? "Saving..." : (editingId ? "Update Question" : "Add Question")} 
                   onPress={handleAdd} 
                   style={{flex: 1}} 
                   disabled={submitting} 
               />
               {editingId && (
                   <Button 
                       title="Cancel" 
                       onPress={handleCancelEdit} 
                       variant="secondary" 
                       style={{width: 100}} 
                   />
               )}
           </View>
       </View>

       <FlatList
           ref={scrollRef}
           data={questions}
           keyExtractor={item => item.id}
           contentContainerStyle={{paddingBottom: 20}}
           renderItem={({item}) => (
               <View style={styles.item}>
                   <View style={{flex: 1}}>
                       <Text style={styles.qText}>{item.data.question}</Text>
                       <Text style={styles.subText}>Ans: {item.data.answer}</Text>
                       <Text style={{fontSize: 12, color: '#999'}}>Options: {item.data.options.join(', ')}</Text>
                   </View>
                   <View style={{gap: 5}}>
                       <Button title="Edit" onPress={() => handleEdit(item)} variant="secondary" size="small" />
                       <Button title="Delete" onPress={() => handleDelete(item.id)} variant="danger" size="small" />
                   </View>
               </View>
           )}
       />
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  card: {backgroundColor: '#fff', padding: 20, borderRadius: 10, marginBottom: 20},
  h2: {fontSize: 18, fontWeight: 'bold', marginBottom: 15},
  item: {backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 10, flexDirection: 'row', alignItems: 'center'},
  qText: {fontWeight: 'bold', fontSize: 16},
  subText: {color: '#666', marginTop: 5, marginBottom: 5},
  label: {marginBottom: 10, fontWeight: 'bold', color: '#666'}
});
