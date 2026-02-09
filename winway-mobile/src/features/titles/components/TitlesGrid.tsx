import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from '@components/Text';
import { Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@app/store';
import { activateTitle } from '../titlesSlice';
import { LinearGradient } from 'expo-linear-gradient';

export const TitlesGrid = () => {
  const dispatch = useDispatch<any>();
  const { myTitles, availableTitles } = useSelector((s: RootState) => s.titles);

  // Merge myTitles with available info
  const displayTitles = availableTitles.map(t => {
      const owned = myTitles.find(ut => ut.title_id === t.id || ut.id === t.id); // Check both formats
      return {
          ...t,
          owned: !!owned,
          active: owned?.is_active || false,
          earnedAt: owned?.earned_at
      };
  });
  
  // Sort: Active first, then Owned, then Locked
  displayTitles.sort((a, b) => {
      if (a.active) return -1;
      if (b.active) return 1;
      if (a.owned && !b.owned) return -1;
      if (!a.owned && b.owned) return 1;
      return 0;
  });

  const handleActivate = (titleId: string) => {
      dispatch(activateTitle(titleId));
  };

  return (
    <View style={styles.grid}>
        {displayTitles.map(t => (
            <TouchableOpacity 
                key={t.id} 
                style={[
                    styles.cardWrapper,
                    !t.owned && styles.lockedCardWrapper
                ]}
                onPress={() => t.owned && !t.active && handleActivate(t.id)}
                disabled={!t.owned || t.active}
            >
                <LinearGradient
                    colors={t.active 
                        ? ['rgba(59, 130, 246, 0.2)', 'rgba(37, 99, 235, 0.2)'] 
                        : ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)']}
                    style={[
                        styles.card,
                        t.active && styles.activeCard
                    ]}
                >
                    {t.active && (
                         <View style={styles.activeBadge}>
                             <Text style={{color: '#fff', fontSize: 9, fontWeight: 'bold'}}>نشط</Text>
                         </View>
                    )}
                    
                    <View style={[styles.iconBox, {backgroundColor: t.owned ? (t.color || '#3b82f6') + '20' : 'rgba(255,255,255,0.05)'}]}>
                         <Ionicons name={(t.icon as any) || 'ribbon'} size={24} color={t.owned ? (t.color || '#3b82f6') : '#64748b'} />
                    </View>
                    
                    <Text style={[styles.name, !t.owned && {color: '#64748b'}]} numberOfLines={2}>{t.name_ar}</Text>
                    
                    {t.category === 'jalel' && (
                        <Text style={styles.jalelTag}>جلال</Text>
                    )}
                    {!t.owned && (
                        <View style={styles.lockIcon}>
                            <Ionicons name="lock-closed" size={12} color="#64748b" />
                        </View>
                    )}
                </LinearGradient>
            </TouchableOpacity>
        ))}
    </View>
  );
};

const styles = StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    cardWrapper: {
        width: '31%',
        marginBottom: 10,
    },
    lockedCardWrapper: {
        opacity: 0.7
    },
    card: { 
        width: '100%', 
        borderRadius: 16, 
        padding: 10, 
        alignItems: 'center', 
        borderWidth: 1, 
        borderColor: 'rgba(255,255,255,0.1)',
        minHeight: 110,
        justifyContent: 'center'
    },
    activeCard: { 
        borderColor: '#3b82f6', 
        borderWidth: 1.5,
        shadowColor: '#3b82f6',
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    iconBox: { 
        width: 44, height: 44, 
        borderRadius: 22, 
        alignItems: 'center', 
        justifyContent: 'center', 
        marginBottom: 8 
    },
    name: { fontSize: 11, fontWeight: 'bold', textAlign: 'center', color: '#e2e8f0' },
    activeBadge: { 
        position: 'absolute', top: 6, right: 6, 
        backgroundColor: '#3b82f6', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 
    },
    jalelTag: { fontSize: 8, color: '#f59e0b', marginTop: 4, fontWeight: 'bold' },
    lockIcon: { marginTop: 6 }
});
