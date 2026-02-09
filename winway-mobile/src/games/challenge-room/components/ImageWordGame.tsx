import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, Dimensions } from 'react-native';
import { getImageSource } from '@services/imageRegistry';

const { width } = Dimensions.get('window');

export type ImageWordData = {
  image: string; // key or url
  options: string[];
  answer?: string; // Optional now
};

export function ImageWordGame({
  data,
  onAnswer
}: {
  data: ImageWordData;
  onAnswer: (answer: string) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);

  const imageSource = getImageSource(data.image);
  
  console.log('[ImageWordGame] Rendering image:', data.image, 'Source:', imageSource);

  function handleSelect(opt: string, idx: number) {
    if (answered) return;
    setSelected(idx);
    setAnswered(true);
    
    setTimeout(() => {
        onAnswer(opt);
    }, 1000);
  }

  return (
    <View style={styles.container}>
      <View style={styles.imageContainer}>
          {imageSource ? (
            <Image source={imageSource} style={styles.image} resizeMode="contain" />
          ) : (
            <View style={[styles.image, {backgroundColor: '#1e293b', justifyContent: 'center', alignItems: 'center'}]}>
                <Text style={{color: '#fff'}}>No Image</Text>
            </View>
          )}
      </View>

      <View style={styles.optionsContainer}>
        {data.options.map((opt, i) => {
          let bg = 'rgba(255,255,255,0.1)';
          let borderColor = 'rgba(255,255,255,0.1)';
          
          if (answered) {
             if (i === selected) {
                bg = '#22d3ee';
                borderColor = '#22d3ee';
             }
          } else if (selected === i) {
             bg = 'rgba(34, 211, 238, 0.2)';
             borderColor = '#22d3ee';
          }

          return (
            <TouchableOpacity 
              key={i} 
              style={[styles.optionBtn, {backgroundColor: bg, borderColor: borderColor}]} 
              onPress={() => handleSelect(opt, i)}
              activeOpacity={0.8}
            >
              <Text style={[styles.optionText, answered && i === selected && {color: '#0f172a'}]}>{opt}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {width: '100%', padding: 20, alignItems: 'center'},
  imageContainer: {
      width: width - 60,
      height: 200,
      marginBottom: 30,
      borderRadius: 16,
      overflow: 'hidden',
      backgroundColor: 'rgba(255,255,255,0.05)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.1)',
      elevation: 5,
      shadowColor: '#000',
      shadowOpacity: 0.3,
      shadowRadius: 10
  },
  image: {width: '100%', height: '100%'},
  optionsContainer: {width: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: 15, justifyContent: 'center'},
  optionBtn: {
      width: '45%', 
      padding: 15, 
      borderRadius: 12, 
      alignItems: 'center', 
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.1)'
  },
  optionText: {fontSize: 18, fontWeight: '600', color: '#cbd5e1'}
});
