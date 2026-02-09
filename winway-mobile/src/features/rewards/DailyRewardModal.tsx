import React from 'react';
// import {Screen} from '@components/Screen';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {useDispatch, useSelector} from 'react-redux';
import {claimDailyReward} from './rewardsSlice';
import {RootState} from '@app/store';
import {t} from '@app/i18n';
import {View, StyleSheet} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {useNavigation} from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Jalal} from '@components/Jalal';
import {isRTL} from '@app/i18n';

export function DailyRewardModal() {
  const dispatch = useDispatch<any>();
  const nav = useNavigation<any>();
  const uid = useSelector((s: RootState) => s.auth.uid);
  const streak = useSelector((s: RootState) => s.rewards.streak);

  const [claimedToday, setClaimedToday] = React.useState(false);

  React.useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    AsyncStorage.getItem('lastDailyClaim').then(lastClaim => {
      if (lastClaim === today) {setClaimedToday(true);}
    });
    AsyncStorage.setItem('lastDailySeen', today).catch(() => {});
  }, []);

  async function handleClaim() {
    if (!uid) {return;}
    if (claimedToday) {
      if (nav.canGoBack()) {nav.goBack();}
      else {nav.replace('Main');}
      return;
    }

    const res = await dispatch(claimDailyReward(uid));

    // Check if the action was fulfilled and payload indicates success
    if (claimDailyReward.fulfilled.match(res)) {
       const today = new Date().toISOString().split('T')[0];
       await AsyncStorage.setItem('lastDailyClaim', today).catch(() => {});
       await AsyncStorage.setItem('lastDailySeen', today).catch(() => {});
       // Redirect to Main/Games tab or go back
       if (nav.canGoBack()) {
          nav.goBack();
       } else {
          nav.replace('Main');
       }
    }
  }

  function handleClose() {
    const today = new Date().toISOString().split('T')[0];
    AsyncStorage.setItem('lastDailySeen', today).catch(() => {});
    if (nav.canGoBack()) {nav.goBack();}
    else {nav.replace('Main');}
  }

  return (
    <View style={styles.center}>
        <LinearGradient colors={['#ffffff', '#fef3c7']} style={styles.card}>
          
          {/* Header Gift Icon */}
          <View style={styles.giftIconContainer}>
             <Text style={{fontSize: 80}}>🎁</Text>
          </View>

          {/* Jalal Character */}
          <View style={styles.jalalWrapper}>
            <Jalal 
                context="daily_reward" 
                mood="celebrate" 
                lang={isRTL() ? 'ar' : 'fr'} 
                size={130}
                showBubble={true}
            />
          </View>

          <Text style={styles.title}>{t('rewards.dailyTitle')} 🌟</Text>
          <Text style={styles.streak}>{t('rewards.streak')}: {streak} 🔥</Text>
          
          <View style={styles.rewardBox}>
             <Text style={styles.amount}>+50 🪙</Text>
          </View>

          {claimedToday ? (
             <View style={{width: '100%'}}>
               <View style={styles.successBadge}>
                 <Text style={styles.successText}>✅ تم الاستلام</Text>
               </View>
               <Button title="إغلاق" onPress={handleClose} style={styles.btn} variant="secondary" />
             </View>
          ) : (
             <View style={{width: '100%'}}>
               <Button 
                title={t('rewards.claim')} 
                onPress={handleClaim} 
                style={styles.btn}
                gradient={['#f59e0b', '#d97706']}
               />
               <Button title="لاحقاً" onPress={handleClose} style={[styles.btn, {marginTop: 10, backgroundColor: 'transparent'}]} textStyle={{color: '#94a3b8'}} />
             </View>
          )}
        </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(15, 23, 42, 0.85)'},
  card: {
    width: '90%', 
    padding: 24, 
    borderRadius: 30, 
    alignItems: 'center',
    shadowColor: '#000', 
    shadowOffset: {width: 0, height: 10}, 
    shadowOpacity: 0.3, 
    shadowRadius: 20, 
    elevation: 10,
    borderWidth: 2,
    borderColor: '#fcd34d'
  },
  giftIconContainer: {
    position: 'absolute',
    top: -50,
    backgroundColor: '#fff',
    borderRadius: 60,
    width: 100,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: '#f59e0b',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    borderWidth: 4,
    borderColor: '#fcd34d'
  },
  jalalWrapper: {
    marginTop: 40,
    marginBottom: 10,
    zIndex: 10
  },
  title: {
    fontSize: 26, 
    fontWeight: '900', 
    marginBottom: 5, 
    color: '#1e293b', 
    textAlign: 'center'
  },
  streak: {
    fontSize: 16, 
    marginBottom: 20, 
    color: '#f59e0b', 
    fontWeight: '700',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12
  },
  rewardBox: {
    backgroundColor: '#fffbeb',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#fcd34d',
    marginBottom: 30,
    alignItems: 'center',
    width: '100%'
  },
  amount: {
    fontSize: 36, 
    fontWeight: '900', 
    color: '#d97706',
    textShadowColor: 'rgba(217, 119, 6, 0.2)',
    textShadowOffset: {width: 1, height: 1},
    textShadowRadius: 1
  },
  btn: {width: '100%', borderRadius: 16, height: 50},
  successBadge: {
    backgroundColor: '#dcfce7',
    padding: 10,
    borderRadius: 12,
    marginBottom: 15,
    alignItems: 'center'
  },
  successText: {
    color: '#166534',
    fontWeight: 'bold',
    fontSize: 16
  }
});
