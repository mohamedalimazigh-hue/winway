import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export type MCQQuestion = {
  question: string;
  options: string[];
  correctIndex?: number; // Optional now as it might be sanitized
};

export function MCQGame({
  question,
  onAnswer
}: {
  question: MCQQuestion;
  onAnswer: (answer: number) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);

  function handleSelect(idx: number) {
    if (answered) return;
    setSelected(idx);
    setAnswered(true);
    
    // Short delay to show feedback
    setTimeout(() => {
        onAnswer(idx);
    }, 1000);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.questionText}>{question.question}</Text>
      <View style={styles.optionsContainer}>
        {question.options.map((opt, i) => {
          let bg = 'rgba(255,255,255,0.1)';
          let borderColor = 'rgba(255,255,255,0.1)';
          
          if (answered) {
             if (i === selected) {
                bg = '#22d3ee'; // Neon Cyan for selected
                borderColor = '#22d3ee';
             }
          } else if (selected === i) {
             bg = 'rgba(34, 211, 238, 0.2)';
             borderColor = '#22d3ee';
          }

          return (
            <TouchableOpacity 
              key={i} 
              style={[
                  styles.optionBtn, 
                  { backgroundColor: bg, borderColor: borderColor }
              ]} 
              onPress={() => handleSelect(i)}
              activeOpacity={0.8}
            >
              <Text style={[
                  styles.optionText, 
                  answered && i === selected && {color: '#0f172a'} // Dark text on bright selection
              ]}>{opt}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {width: '100%', padding: 20, alignItems: 'center'},
  questionText: {fontSize: 22, fontWeight: '900', color: '#fff', marginBottom: 30, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: {width: 0, height: 2}, textShadowRadius: 4},
  optionsContainer: {width: '100%', gap: 15},
  optionBtn: {padding: 18, borderRadius: 16, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'},
  optionText: {fontSize: 18, fontWeight: '700', color: '#cbd5e1'}
});
