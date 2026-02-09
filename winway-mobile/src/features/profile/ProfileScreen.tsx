import React, {useCallback} from 'react';
import {Screen} from '@components/Screen';
import {Text} from '@components/Text';
import {useDispatch, useSelector} from 'react-redux';
import {useFocusEffect} from '@react-navigation/native';
import {RootState} from '@app/store';
import {t, setLanguage} from '@app/i18n';
import {Button} from '@components/Button';
import {generateReferralCode} from '@features/referral/referralSlice';
import {loadRewarded, showRewarded} from '@services/ads/rewarded';
import {callGrantAdReward} from '@services/api/rewards';
import {updateLanguage, loadProfile} from './profileSlice';
import {loadTitles, loadMyTitles} from '@features/titles/titlesSlice';
import {TitlesGrid} from '@features/titles/components/TitlesGrid';
import {signOutThunk} from '@features/auth/authSlice';
import {View, StyleSheet, ScrollView, Alert, Image, TouchableOpacity, Modal, TextInput, Linking} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {SpaceBackground} from '@components/SpaceBackground';
import {LinearGradient} from 'expo-linear-gradient';
import {Ionicons} from '@expo/vector-icons';
import { SERVER_URL } from '../../config';

export function ProfileScreen() {
  const dispatch = useDispatch<any>();
  const profile = useSelector((s: RootState) => s.profile.profile);
  const uid = useSelector((s: RootState) => s.auth.uid)!;
  const referralCode = useSelector((s: RootState) => s.referral.code) || profile?.referralCode;
  const myTitles = useSelector((s: RootState) => s.titles.myTitles);
  const activeTitle = myTitles.find(t => t.is_active);

  const [showEmailVerifyModal, setShowEmailVerifyModal] = React.useState(false);
  const [showMyDataModal, setShowMyDataModal] = React.useState(false);
  const [verificationCode, setVerificationCode] = React.useState('');
  const [isSendingCode, setIsSendingCode] = React.useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = React.useState(false);
  const [codeSent, setCodeSent] = React.useState(false);

  useFocusEffect(
    useCallback(() => {
      if (uid) {
        dispatch(loadProfile(uid));
        dispatch(loadTitles());
        dispatch(loadMyTitles());
      }
    }, [uid, dispatch])
  );

  async function genCode() {
    await dispatch(generateReferralCode());
  }
  
  async function handleWatchAd() {
    loadRewarded();
    const ok = await showRewarded();
    if (ok) {
        await callGrantAdReward();
        if (uid) {
            dispatch(loadProfile(uid));
        }
    }
  }

  async function changeLang(lang: 'fr' | 'ar') {
    setLanguage(lang);
    dispatch(updateLanguage({uid, lang}));
  }

  async function handleClearCache() {
    Alert.alert(
      'مسح الذاكرة المؤقتة',
      'هل أنت متأكد؟ سيتم تسجيل الخروج ومسح البيانات المحلية.',
      [
        {text: 'إلغاء', style: 'cancel'},
        {
          text: 'مسح',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.clear();
            await dispatch(signOutThunk());
            Alert.alert('تم', 'تم مسح البيانات بنجاح.');
          },
        },
      ]
    );
  }

  const handleFacebookFollow = async () => {
      // Open FB
      Linking.openURL('https://www.facebook.com/DeliceTunisie'); // Example URL
      
      // Show Alert
      Alert.alert(
          "متابعة فيسبوك",
          "هل قمت بمتابعة الصفحة؟",
          [
              { text: "ليس بعد", style: "cancel" },
              { text: "نعم، تحقق", onPress: verifyFacebookFollow }
          ]
      );
  };

  const verifyFacebookFollow = async () => {
      if (!profile?.uid) return;
      try {
          const res = await fetch(`${SERVER_URL}/users/${profile.uid}/verify-facebook`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json'
              }
          });
          
          if (!res.ok) {
              const errorData = await res.json().catch(() => ({}));
              throw new Error(errorData.error || 'Server error');
          }

          const data = await res.json();
          if (data.success) {
              dispatch(loadProfile(profile.uid));
              Alert.alert("مبروك! 🎉", "تم تأكيد المتابعة وحصلت على المكافأة.");
          } else {
               if (data.error === 'already_claimed') {
                   Alert.alert("تنبيه", "لقد حصلت على هذه المكافأة مسبقاً.");
               } else {
                   Alert.alert("خطأ", "حدث خطأ أثناء التحقق.");
               }
          }
      } catch (e: any) {
          console.error('Verify error:', e);
          if (e.message === 'already_claimed') {
              Alert.alert("تنبيه", "لقد حصلت على هذه المكافأة مسبقاً.");
          } else {
              Alert.alert("خطأ", "فشل الاتصال بالسيرفر. تأكد من اتصالك بالإنترنت.");
          }
      }
  };

  async function handleSendVerification() {
    setIsSendingCode(true);
    try {
        const res = await fetch(`${SERVER_URL}/auth/send-email-verification`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({uid})
        });
        const data = await res.json();
        if (data.success) {
            setCodeSent(true);
            Alert.alert('تم الإرسال', 'تم إرسال رمز التحقق إلى بريدك الإلكتروني.');
        } else {
            Alert.alert('خطأ', data.message || 'فشل في إرسال الرمز.');
        }
    } catch (e) {
        Alert.alert('خطأ', 'فشل الاتصال بالسيرفر.');
    } finally {
        setIsSendingCode(false);
    }
  }

  async function handleVerifyCode() {
    if (!verificationCode) return;
    setIsVerifyingCode(true);
    try {
        const res = await fetch(`${SERVER_URL}/auth/verify-email`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({uid, otp: verificationCode})
        });
        const data = await res.json();
        if (data.success) {
            setShowEmailVerifyModal(false);
            dispatch(loadProfile(uid));
            Alert.alert('تم التفعيل', 'تم تفعيل حسابك بنجاح ✅');
        } else {
            Alert.alert('خطأ', data.message || 'رمز التحقق غير صحيح.');
        }
    } catch (e) {
        Alert.alert('خطأ', 'فشل الاتصال بالسيرفر.');
    } finally {
        setIsVerifyingCode(false);
    }
  }

  return (
    <View style={{flex: 1}}>
      {/* My Data Modal */}
      <Modal visible={showMyDataModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
              <View style={styles.modalCard}>
                  <View style={styles.modalHeader}>
                      <Text style={styles.modalTitle}>بياناتي</Text>
                      <TouchableOpacity onPress={() => setShowMyDataModal(false)}>
                          <Ionicons name="close" size={24} color="#64748b" />
                      </TouchableOpacity>
                  </View>
                  <ScrollView contentContainerStyle={{paddingVertical: 10}}>
                      <View style={styles.dataRow}>
                          <Text style={styles.dataLabel}>الاسم:</Text>
                          <Text style={styles.dataValue}>{profile?.username}</Text>
                      </View>
                      <View style={styles.dataRow}>
                          <Text style={styles.dataLabel}>البريد الإلكتروني:</Text>
                          <View style={{alignItems: 'flex-end'}}>
                              <Text style={styles.dataValue}>{profile?.email}</Text>
                              <Text style={{fontSize: 12, fontWeight: 'bold', color: profile?.email_verified ? '#16a34a' : '#f59e0b', marginTop: 2}}>
                                  {profile?.email_verified ? 'تم التفعيل ✅' : 'غير مفعل ⚠️'}
                              </Text>
                          </View>
                      </View>
                      <View style={styles.dataRow}>
                          <Text style={styles.dataLabel}>المعرف (UID):</Text>
                          <Text style={[styles.dataValue, {fontSize: 10, maxWidth: 200}]} numberOfLines={1}>{uid}</Text>
                      </View>
                      <View style={styles.divider} />
                      <View style={styles.dataRow}>
                          <Text style={styles.dataLabel}>المستوى:</Text>
                          <Text style={styles.dataValue}>{profile?.totalScore} نقطة</Text>
                      </View>
                      <View style={styles.dataRow}>
                          <Text style={styles.dataLabel}>العملات:</Text>
                          <Text style={styles.dataValue}>{profile?.coins} 🪙</Text>
                      </View>
                      <View style={styles.dataRow}>
                          <Text style={styles.dataLabel}>الترتيب العالمي:</Text>
                          <Text style={styles.dataValue}>#{profile?.rank ?? '-'}</Text>
                      </View>
                      <View style={styles.divider} />
                      <View style={styles.dataRow}>
                          <Text style={styles.dataLabel}>حالة فيسبوك:</Text>
                          {profile?.facebook_follow_reward_claimed ? (
                              <Text style={{fontWeight: 'bold', color: '#16a34a'}}>مرتبط ✅</Text>
                          ) : (
                              <TouchableOpacity onPress={handleFacebookFollow}>
                                  <Text style={{fontWeight: 'bold', color: '#3b82f6', textDecorationLine: 'underline'}}>
                                      غير مرتبط (اضغط للربط)
                                  </Text>
                              </TouchableOpacity>
                          )}
                      </View>
                      <View style={styles.dataRow}>
                          <Text style={styles.dataLabel}>كود الدعوة:</Text>
                          <Text style={styles.dataValue}>{referralCode || '...'}</Text>
                      </View>
                  </ScrollView>
              </View>
          </View>
      </Modal>

      {/* Email Verification Modal */}
      <Modal visible={showEmailVerifyModal} transparent animationType="slide">
          <View style={styles.modalOverlay}>
              <View style={styles.modalCard}>
                  <View style={styles.modalHeader}>
                      <Text style={styles.modalTitle}>تفعيل الحساب</Text>
                      <TouchableOpacity onPress={() => setShowEmailVerifyModal(false)}>
                          <Ionicons name="close" size={24} color="#64748b" />
                      </TouchableOpacity>
                  </View>
                  
                  {!codeSent ? (
                      <View style={styles.modalBody}>
                          <Ionicons name="mail-open-outline" size={48} color="#f59e0b" style={{marginBottom: 10}} />
                          <Text style={styles.modalText}>
                              سيتم إرسال رمز تحقق إلى بريدك الإلكتروني لتفعيل حسابك.
                          </Text>
                          <Button 
                              title={isSendingCode ? "جاري الإرسال..." : "إرسال الرمز"} 
                              onPress={handleSendVerification}
                              disabled={isSendingCode}
                              style={{width: '100%', marginTop: 20}}
                          />
                      </View>
                  ) : (
                      <View style={styles.modalBody}>
                          <Text style={styles.modalText}>أدخل الرمز المكون من 6 أرقام:</Text>
                          <TextInput 
                              style={styles.otpInput}
                              placeholder="XXXXXX"
                              placeholderTextColor="#cbd5e1"
                              keyboardType="number-pad"
                              maxLength={6}
                              value={verificationCode}
                              onChangeText={setVerificationCode}
                          />
                          <Button 
                              title={isVerifyingCode ? "جاري التحقق..." : "تفعيل"} 
                              onPress={handleVerifyCode}
                              disabled={isVerifyingCode}
                              style={{width: '100%', marginTop: 20}}
                          />
                          <TouchableOpacity onPress={() => setCodeSent(false)} style={{marginTop: 15}}>
                              <Text style={{color: '#3b82f6'}}>إعادة الإرسال</Text>
                          </TouchableOpacity>
                      </View>
                  )}
              </View>
          </View>
      </Modal>

      <SpaceBackground>
        <Screen gradient={false} style={{backgroundColor: 'transparent', padding: 0}}>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            
            {/* Header Section */}
            <View style={styles.header}>
               <View style={styles.avatarWrapper}>
                 <LinearGradient
                    colors={['#3b82f6', '#8b5cf6']}
                    style={styles.avatarGradient}
                 >
                   <View style={styles.avatarContainer}>
                     <Text style={styles.avatar}>{profile?.avatar || '👤'}</Text>
                   </View>
                 </LinearGradient>
                 <View style={styles.editIcon}>
                    <Ionicons name="pencil" size={14} color="#fff" />
                 </View>
               </View>

               <Text style={styles.username}>{profile?.username || 'Player'}</Text>
               
               {activeTitle && (
                   <LinearGradient
                     colors={activeTitle.color ? [activeTitle.color, '#00000000'] : ['#3b82f6', '#1d4ed8']}
                     start={{x: 0, y: 0}} end={{x: 1, y: 0}}
                     style={styles.activeTitleBadge}
                   >
                       <Text style={styles.activeTitleText}>
                           {activeTitle.name_ar}
                       </Text>
                   </LinearGradient>
               )}
            </View>

            {/* Stats Card */}
            <LinearGradient 
              colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']} 
              style={styles.statsCard}
            >
              <View style={styles.statItem}>
                <View style={[styles.statIcon, {backgroundColor: 'rgba(59, 130, 246, 0.2)'}]}>
                    <Ionicons name="star" size={20} color="#60a5fa" />
                </View>
                <Text style={styles.statVal}>{profile?.totalScore ?? 0}</Text>
                <Text style={styles.statLabel}>{t('profile.totalScore')}</Text>
              </View>
              
              <View style={styles.divider} />
              
              <View style={styles.statItem}>
                <View style={[styles.statIcon, {backgroundColor: 'rgba(250, 204, 21, 0.2)'}]}>
                    <Ionicons name="wallet" size={20} color="#facc15" />
                </View>
                <Text style={styles.statVal}>{profile?.coins ?? 0}</Text>
                <Text style={styles.statLabel}>{t('profile.coins')}</Text>
              </View>
              
              <View style={styles.divider} />
              
              <View style={styles.statItem}>
                <View style={[styles.statIcon, {backgroundColor: 'rgba(236, 72, 153, 0.2)'}]}>
                    <Ionicons name="trophy" size={20} color="#f472b6" />
                </View>
                <Text style={styles.statVal}>{profile?.rank ?? '-'}</Text>
                <Text style={styles.statLabel}>{t('profile.rank')}</Text>
              </View>
            </LinearGradient>

            {/* NEW: My Data Button */}
            <TouchableOpacity onPress={() => setShowMyDataModal(true)} style={styles.myDataBtn}>
                <LinearGradient
                    colors={['#3b82f6', '#2563eb']}
                    style={styles.myDataGradient}
                    start={{x:0, y:0}} end={{x:1, y:0}}
                >
                    <Ionicons name="person-circle" size={28} color="#fff" />
                    <Text style={styles.myDataText}>بياناتي</Text>
                    <View style={{flex: 1}} />
                    <Ionicons name="chevron-forward" size={20} color="#fff" style={{opacity: 0.7}} />
                </LinearGradient>
            </TouchableOpacity>

            {/* Verification Alert (If needed) */}
            {!profile?.email_verified && (
                 <TouchableOpacity onPress={() => setShowEmailVerifyModal(true)} style={styles.alertBox}>
                    <View style={[styles.alertIcon, {backgroundColor: 'rgba(245, 158, 11, 0.2)'}]}>
                         <Ionicons name="warning" size={24} color="#f59e0b" />
                    </View>
                    <View style={{flex: 1}}>
                        <Text style={styles.alertTitle}>الحساب غير مفعل</Text>
                        <Text style={styles.alertText}>اضغط لتفعيل الحساب وحماية بياناتك</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#f59e0b" />
                 </TouchableOpacity>
            )}



            {/* Titles Section */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>ألقابي</Text>
                <Ionicons name="ribbon" size={20} color="#cbd5e1" />
              </View>
              <TitlesGrid />
            </View>

            {/* Referral Section */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{t('referral.code')}</Text>
                <Ionicons name="people" size={20} color="#cbd5e1" />
              </View>
              <LinearGradient
                colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)']}
                style={styles.referralBox}
              >
                 <Text style={styles.referralCode}>{referralCode || 'No Code'}</Text>
                 <TouchableOpacity onPress={genCode} style={styles.copyBtn}>
                    <Ionicons name="copy-outline" size={20} color="#fff" />
                 </TouchableOpacity>
                 {!referralCode && <Button title={t('referral.invite')} onPress={genCode} size="small" />}
              </LinearGradient>
            </View>

            {/* Extra Rewards & Ads */}
            <View style={styles.section}>
              <TouchableOpacity onPress={handleWatchAd}>
                <LinearGradient
                    colors={['#10b981', '#059669']}
                    style={styles.adButton}
                >
                    <Ionicons name="play-circle" size={24} color="#fff" />
                    <Text style={styles.adButtonText}>شاهد إعلان (+20 🪙)</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {/* Quick Actions Grid (Language, Cache, Logout) */}
            <View style={styles.gridRow}>
                {/* Language Toggle */}
                <TouchableOpacity onPress={() => changeLang(profile?.selectedLanguage === 'ar' ? 'fr' : 'ar')} style={styles.gridItem}>
                    <Ionicons name="language" size={24} color="#cbd5e1" />
                    <Text style={styles.gridLabel}>
                        {profile?.selectedLanguage === 'ar' ? 'العربية' : 'Français'}
                    </Text>
                </TouchableOpacity>

                {/* Clear Cache */}
                <TouchableOpacity onPress={handleClearCache} style={styles.gridItem}>
                    <Ionicons name="trash-outline" size={24} color="#cbd5e1" />
                    <Text style={styles.gridLabel}>تنظيف</Text>
                </TouchableOpacity>

                {/* Logout */}
                <TouchableOpacity onPress={() => dispatch(signOutThunk())} style={[styles.gridItem, {backgroundColor: 'rgba(239, 68, 68, 0.1)'}]}>
                    <Ionicons name="log-out-outline" size={24} color="#f87171" />
                    <Text style={[styles.gridLabel, {color: '#f87171'}]}>{t('auth.logout')}</Text>
                </TouchableOpacity>
            </View>
            
            <View style={{height: 20}} />

          </ScrollView>
        </Screen>
      </SpaceBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {paddingBottom: 100, paddingHorizontal: 20},
  header: {alignItems: 'center', marginVertical: 30},
  
  avatarWrapper: {
    marginBottom: 16,
    position: 'relative',
  },
  avatarGradient: {
    padding: 3,
    borderRadius: 60,
  },
  avatarContainer: {
    width: 100, 
    height: 100, 
    borderRadius: 50, 
    backgroundColor: '#0f172a', 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 2, 
    borderColor: '#0f172a'
  },
  avatar: {fontSize: 50},
  editIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#3b82f6',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#0f172a'
  },
  
  username: {fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 8},
  
  activeTitleBadge: { 
      paddingHorizontal: 16, paddingVertical: 6, 
      borderRadius: 20,
      borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' 
  },
  activeTitleText: { fontSize: 14, fontWeight: 'bold', color: '#fff' },
  
  statsCard: {
    flexDirection: 'row', 
    borderRadius: 24, 
    padding: 20, 
    marginBottom: 30, 
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  statItem: {flex: 1, alignItems: 'center'},
  statIcon: {
      width: 40, height: 40, borderRadius: 20, 
      alignItems: 'center', justifyContent: 'center', marginBottom: 8
  },
  statVal: {fontSize: 20, fontWeight: '900', color: '#fff'},
  statLabel: {color: '#94a3b8', fontSize: 12, fontWeight: '600'},
  divider: {width: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginHorizontal: 10},
  
  section: {marginBottom: 25},
  sectionHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12},
  sectionTitle: {fontSize: 18, fontWeight: 'bold', color: '#e2e8f0'},
  
  referralBox: {
      padding: 16, 
      borderRadius: 16, 
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.1)'
  },
  
  socialRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: 'rgba(255,255,255,0.05)',
      padding: 16,
      borderRadius: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.1)'
  },
  socialInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12
  },
  socialLabel: {
      fontSize: 16,
      fontWeight: 'bold',
      color: '#fff'
  },
  linkedBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: 'rgba(34, 197, 94, 0.1)',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'rgba(34, 197, 94, 0.3)'
  },
  linkedText: {
      color: '#22c55e',
      fontSize: 12,
      fontWeight: 'bold'
  },
  notLinkedText: {
      color: '#94a3b8',
      fontSize: 12
  },
  inviteBtn: {
      width: '100%',
      borderRadius: 16,
      overflow: 'hidden',
      marginTop: 8
  },
  inviteGradient: {
      paddingVertical: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8
  },
  inviteText: {
      color: '#fff',
      fontWeight: 'bold',
      fontSize: 16
  },

  verifyBtn: {
      backgroundColor: '#f59e0b',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 12,
  },
  verifyBtnText: {
      color: '#fff',
      fontSize: 12,
      fontWeight: 'bold',
  },
  modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      padding: 20
  },
  modalCard: {
      backgroundColor: '#fff',
      borderRadius: 24,
      padding: 20,
      elevation: 10
  },
  modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20
  },
  modalTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: '#0f172a'
  },
  modalBody: {
      alignItems: 'center',
      paddingVertical: 10
  },
  modalText: {
      textAlign: 'center',
      color: '#64748b',
      marginBottom: 10,
      fontSize: 16
  },
  otpInput: {
      width: '80%',
      height: 50,
      borderWidth: 2,
      borderColor: '#e2e8f0',
      borderRadius: 12,
      textAlign: 'center',
      fontSize: 24,
      fontWeight: 'bold',
      color: '#0f172a',
      letterSpacing: 8,
      backgroundColor: '#f8fafc'
  },
  copyBtn: {padding: 8},
  
  adButton: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
      padding: 16, borderRadius: 16
  },
  adButtonText: {color: '#fff', fontWeight: 'bold', fontSize: 16},
  
  langBtn: {
      padding: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  langText: {color: '#94a3b8', fontWeight: 'bold'},

  myDataBtn: {
      marginBottom: 20,
      borderRadius: 20,
      overflow: 'hidden',
      elevation: 4,
      shadowColor: '#3b82f6',
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.3,
      shadowRadius: 8
  },
  myDataGradient: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 20,
      gap: 15
  },
  myDataText: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#fff'
  },
  
  alertBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'rgba(245, 158, 11, 0.1)',
      borderWidth: 1,
      borderColor: 'rgba(245, 158, 11, 0.3)',
      padding: 16,
      borderRadius: 16,
      marginBottom: 25,
      gap: 12
  },
  alertIcon: {
      width: 40, height: 40, borderRadius: 20,
      alignItems: 'center', justifyContent: 'center'
  },
  alertTitle: {
      color: '#f59e0b',
      fontWeight: 'bold',
      fontSize: 16,
      marginBottom: 2
  },
  alertText: {
      color: '#cbd5e1',
      fontSize: 12
  },

  gridRow: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 30
  },
  gridItem: {
      flex: 1,
      backgroundColor: 'rgba(255,255,255,0.05)',
      borderRadius: 16,
      padding: 16,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.1)',
      gap: 8
  },
  gridLabel: {
      color: '#cbd5e1',
      fontSize: 12,
      fontWeight: '600'
  },

  dataRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 5
  },
  dataLabel: {
      color: '#64748b',
      fontSize: 16,
      fontWeight: '600'
  },
  dataValue: {
      color: '#0f172a',
      fontSize: 16,
      fontWeight: 'bold'
  }
});
