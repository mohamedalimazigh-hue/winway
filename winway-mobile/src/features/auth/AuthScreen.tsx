import React, {useState, useEffect} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {Screen} from '@components/Screen';
import {Input} from '@components/Input';
import {Button} from '@components/Button';
import {Text} from '@components/Text';
import {loginWithEmail, signupWithEmail, loginWithSocial} from './authSlice';
import {RootState} from '@app/store';
import {Jalal} from '@components/Jalal';
import {isRTL, t} from '@app/i18n';
import {LinearGradient} from 'expo-linear-gradient';
import {View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, Dimensions, Image, Modal, Alert} from 'react-native';
import {requestPasswordReset} from '@services/api/auth';
import {Ionicons} from '@expo/vector-icons';
import {getImageSource} from '@services/imageRegistry';
import {SERVER_URL, isServerReachable} from '@services/api/client';

const {width} = Dimensions.get('window');

const WELCOME_MESSAGES = [
  "وينك يا غالي! ❤️ التطبيق من غيرك ظلام، هيّا شعّل اللعب 🔥",
  "يا مرحبا يا مرحبا! 🌹 ليك وحشة كبيرة، إيجا نربحو شوية جوائز 🎁",
  "أهلاً بالزين! 🤩 WinWay يستنّى فيك، حضّر روحك للربح 🚀",
  "على سلامتك! 🇹🇳 نورتنا، المرة هذي الربحة مضمونة بقدرة ربي 💪"
];

export function AuthScreen() {
  const dispatch = useDispatch<any>();
  const status = useSelector((s: RootState) => s.auth.status);
  const error = useSelector((s: RootState) => s.auth.error);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [isSignup, setIsSignup] = useState(false);
  const [welcomeMsg, setWelcomeMsg] = useState(WELCOME_MESSAGES[0]);

  // Forgot Password State
  const [forgotVisible, setForgotVisible] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  // Social Login Mock State
  const [socialModalVisible, setSocialModalVisible] = useState(false);
  const [socialProvider, setSocialProvider] = useState<'google'|'facebook'|null>(null);
  const [socialEmail, setSocialEmail] = useState('');

  useEffect(() => {
    const randomMsg = WELCOME_MESSAGES[Math.floor(Math.random() * WELCOME_MESSAGES.length)];
    setWelcomeMsg(randomMsg);
  }, []);

  async function testConnection() {
      try {
          const res = await fetch(`${SERVER_URL}/health`);
          const text = await res.text();
          Alert.alert('Connection Test', `URL: ${SERVER_URL}\nStatus: ${res.status}\nResponse: ${text}`);
      } catch (e: any) {
          Alert.alert('Connection Failed', `URL: ${SERVER_URL}\nError: ${e.message}`);
      }
  }

  function handleLogin() {
    if (!email && !username) {
      alert('الرجاء إدخال البريد الإلكتروني أو الهاتف');
      return;
    }
    if (!password) {
        alert('الرجاء إدخال كلمة المرور');
        return;
    }
    dispatch(loginWithEmail({email, password}));
  }

  function handleSignup() {
    if ((!email) || !username || !password) {
      alert('الرجاء تعبئة جميع الحقول المطلوبة (الهاتف/البريد، الاسم، كلمة المرور)');
      return;
    }
    dispatch(signupWithEmail({email, password, referralCode}));
  }

  async function handleForgotPassword() {
    if (!forgotEmail) {
        Alert.alert('تنبيه', 'الرجاء إدخال البريد الإلكتروني');
        return;
    }
    setForgotLoading(true);
    try {
        await requestPasswordReset(forgotEmail);
        setForgotVisible(false);
        setForgotEmail('');
        Alert.alert('تم الإرسال', 'تم إرسال كلمة المرور الجديدة إلى بريدك الإلكتروني. تفقد صندوق الوارد (أو الرسائل غير المرغوب فيها).');
    } catch (e) {
        Alert.alert('خطأ', 'فشل في إرسال البريد الإلكتروني. تأكد من صحة البريد أو حاول لاحقاً.');
    } finally {
        setForgotLoading(false);
    }
  }

  async function handleSocialSubmit() {
    if (!socialEmail || !socialProvider) return;
    
    // Simulate loading
    setForgotLoading(true);
    setTimeout(() => {
        dispatch(loginWithSocial({
            provider: socialProvider, 
            email: socialEmail, 
            username: socialEmail.split('@')[0]
        }));
        setForgotLoading(false);
        setSocialModalVisible(false);
    }, 1500);
  }

  function openSocialMock(provider: 'google' | 'facebook') {
      setSocialProvider(provider);
      setSocialEmail('');
      setSocialModalVisible(true);
  }

  return (
    <View style={{flex: 1}}>
      <LinearGradient
        colors={['#4c1d95', '#2e1065', '#0f172a']}
        style={StyleSheet.absoluteFill}
        start={{x: 0, y: 0}} end={{x: 1, y: 1}}
      />
      
      {/* Background Ornaments */}
      <View style={styles.ornament1} />
      <View style={styles.ornament2} />
      
      {/* Debug Button (Temporary) */}
      <TouchableOpacity 
        style={{position: 'absolute', top: 50, left: 20, zIndex: 999, backgroundColor: 'red', padding: 5, borderRadius: 5}}
        onPress={testConnection}
      >
        <Text style={{color: 'white', fontSize: 10}}>Test Conn</Text>
      </TouchableOpacity>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
        style={{flex: 1}}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          {/* Header Section */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
                <Image 
                    source={getImageSource('logo')} 
                    style={styles.mainLogo} 
                />
            </View>
            
            <Text style={styles.subTitle}>ألعب، جاوب، و اربح جوائز قيمة 🎁</Text>
            
            <View style={styles.jalalWrapper}>
                <Jalal 
                  context="login" 
                  mood="celebrate" 
                  lang={isRTL() ? 'ar' : 'fr'} 
                  size={160}
                  showBubble={true}
                  text={welcomeMsg}
                />
            </View>
          </View>

          {/* Form Card */}
          <View style={styles.cardContainer}>
            <LinearGradient
                colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
                style={styles.card}
            >
                <Text style={styles.cardTitle}>{isSignup ? 'إنشاء حساب جديد 🚀' : 'مرحباً بيك 👋'}</Text>
                
                {isSignup && (
                    <View style={styles.inputWrapper}>
                        <Ionicons name="person-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                        <Input 
                          value={username} 
                          onChangeText={setUsername} 
                          placeholder="الاسم الكامل"
                          placeholderTextColor="rgba(255,255,255,0.7)"
                          style={styles.input}
                          containerStyle={{flex: 1, marginBottom: 0}}
                        />
                    </View>
                )}

                <View style={styles.inputWrapper}>
                    <Ionicons name="mail-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                    <Input 
                      value={email} 
                      onChangeText={setEmail} 
                      placeholder="البريد الإلكتروني أو الهاتف"
                      placeholderTextColor="rgba(255,255,255,0.7)"
                      style={styles.input}
                      containerStyle={{flex: 1, marginBottom: 0}}
                    />
                </View>

                <View style={styles.inputWrapper}>
                    <Ionicons name="lock-closed-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                    <Input 
                      value={password} 
                      onChangeText={setPassword} 
                      secureTextEntry 
                      placeholder="كلمة المرور"
                      placeholderTextColor="rgba(255,255,255,0.4)"
                      style={styles.input}
                      containerStyle={{flex: 1, marginBottom: 0}}
                    />
                </View>

                {isSignup && (
                    <View style={styles.inputWrapper}>
                        <Ionicons name="people-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                        <Input 
                          value={referralCode} 
                          onChangeText={setReferralCode} 
                          placeholder="رمز الإحالة (اختياري)"
                          placeholderTextColor="rgba(255,255,255,0.4)"
                          style={styles.input}
                          containerStyle={{flex: 1, marginBottom: 0}}
                        />
                    </View>
                )}

                <View style={styles.buttonGroup}>
                  {isSignup ? (
                      <>
                        <TouchableOpacity onPress={handleSignup} activeOpacity={0.8}>
                            <LinearGradient
                                colors={['#d946ef', '#c026d3']}
                                style={styles.mainButton}
                                start={{x: 0, y: 0}} end={{x: 1, y: 0}}
                            >
                                <Text style={styles.mainButtonText}>تسجيل حساب</Text>
                                <Ionicons name="arrow-forward" size={20} color="#fff" />
                            </LinearGradient>
                        </TouchableOpacity>
                        
                        <TouchableOpacity onPress={() => setIsSignup(false)} style={styles.switchBtn}>
                            <Text style={styles.switchText}>عندك حساب؟ <Text style={styles.switchHighlight}>سجّل دخولك</Text></Text>
                        </TouchableOpacity>
                      </>
                  ) : (
                      <>
                        <TouchableOpacity onPress={handleLogin} activeOpacity={0.8}>
                            <LinearGradient
                                colors={['#3b82f6', '#2563eb']}
                                style={styles.mainButton}
                                start={{x: 0, y: 0}} end={{x: 1, y: 0}}
                            >
                                <Text style={styles.mainButtonText}>{status === 'loading' ? 'جاري التحميل...' : 'دخول'}</Text>
                                <Ionicons name="log-in-outline" size={24} color="#fff" />
                            </LinearGradient>
                        </TouchableOpacity>
                        
                        <TouchableOpacity onPress={() => setIsSignup(true)} style={styles.switchBtn}>
                            <Text style={styles.switchText}>ما عندكش حساب؟ <Text style={styles.switchHighlight}>اصنع حساب جديد</Text></Text>
                        </TouchableOpacity>
                      </>
                  )}
                </View>

                {/* Social Login Separator */}
                <View style={styles.socialDivider}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>أو</Text>
                    <View style={styles.dividerLine} />
                </View>

                {/* Social Buttons */}
                <View style={styles.socialRow}>
                    <TouchableOpacity 
                        style={styles.socialBtn} 
                        activeOpacity={0.7}
                        onPress={() => openSocialMock('google')}
                    >
                        <Ionicons name="logo-google" size={24} color="#db4437" />
                        <Text style={styles.socialBtnText}>Google</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.socialBtn, {backgroundColor: '#1877f2', borderWidth: 0}]} 
                        activeOpacity={0.7}
                        onPress={() => openSocialMock('facebook')}
                    >
                        <Ionicons name="logo-facebook" size={24} color="#fff" />
                        <Text style={[styles.socialBtnText, {color: '#fff'}]}>Facebook</Text>
                    </TouchableOpacity>
                </View>

            </LinearGradient>
          </View>

          {/* Error Message */}
          {error && (
            <View style={styles.errorBox}>
                <Ionicons name="warning" size={24} color="#fca5a5" />
                <View style={{flex: 1}}>
                    <Text style={styles.errorTitle}>صار خطأ صغير!</Text>
                    <Text style={styles.errorText}>{error}</Text>
                </View>
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>
      
      {/* Forgot Password Modal */}
      <Modal visible={forgotVisible} transparent animationType="fade" onRequestClose={() => setForgotVisible(false)}>
        <View style={styles.modalOverlay}>
            <LinearGradient
                colors={['#1e1b4b', '#312e81']}
                style={styles.modalCard}
            >
                <TouchableOpacity style={styles.closeBtn} onPress={() => setForgotVisible(false)}>
                    <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>

                <Text style={styles.modalTitle}>استعادة كلمة المرور</Text>
                <Text style={styles.modalSub}>أدخل بريدك الإلكتروني وسنرسل لك كلمة مرور جديدة.</Text>

                <View style={[styles.inputWrapper, {marginBottom: 20, backgroundColor: 'rgba(0,0,0,0.2)'}]}>
                    <Ionicons name="mail-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                    <Input 
                        value={forgotEmail} 
                        onChangeText={setForgotEmail} 
                        placeholder="البريد الإلكتروني"
                        placeholderTextColor="rgba(255,255,255,0.4)"
                        style={styles.input}
                        containerStyle={{flex: 1, marginBottom: 0}}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />
                </View>

                <TouchableOpacity onPress={handleForgotPassword} activeOpacity={0.8} disabled={forgotLoading}>
                    <LinearGradient
                        colors={['#f59e0b', '#d97706']}
                        style={styles.mainButton}
                        start={{x: 0, y: 0}} end={{x: 1, y: 0}}
                    >
                        <Text style={styles.mainButtonText}>{forgotLoading ? 'جاري الإرسال...' : 'إرسال كلمة المرور'}</Text>
                        {!forgotLoading && <Ionicons name="send" size={20} color="#fff" />}
                    </LinearGradient>
                </TouchableOpacity>
            </LinearGradient>
        </View>
      </Modal>
      {/* Social Login Mock Modal */}
      <Modal visible={socialModalVisible} transparent animationType="fade" onRequestClose={() => setSocialModalVisible(false)}>
        <View style={styles.modalOverlay}>
            <LinearGradient
                colors={['#1e1b4b', '#312e81']}
                style={styles.modalCard}
            >
                <TouchableOpacity style={styles.closeBtn} onPress={() => setSocialModalVisible(false)}>
                    <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>

                <View style={{alignItems: 'center', marginBottom: 20}}>
                    <Ionicons 
                        name={socialProvider === 'google' ? 'logo-google' : 'logo-facebook'} 
                        size={50} 
                        color={socialProvider === 'google' ? '#db4437' : '#1877f2'} 
                    />
                </View>

                <Text style={styles.modalTitle}>تسجيل الدخول عبر {socialProvider === 'google' ? 'Google' : 'Facebook'}</Text>
                <Text style={styles.modalSub}>هذه بيئة تجريبية. أدخل بريداً إلكترونياً للمحاكاة:</Text>

                <View style={[styles.inputWrapper, {marginBottom: 20, backgroundColor: 'rgba(0,0,0,0.2)'}]}>
                    <Ionicons name="mail-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                    <Input 
                        value={socialEmail} 
                        onChangeText={setSocialEmail} 
                        placeholder="البريد الإلكتروني (مثال: ali@gmail.com)"
                        placeholderTextColor="rgba(255,255,255,0.4)"
                        style={styles.input}
                        containerStyle={{flex: 1, marginBottom: 0}}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />
                </View>

                <TouchableOpacity onPress={handleSocialSubmit} activeOpacity={0.8} disabled={forgotLoading}>
                    <LinearGradient
                        colors={socialProvider === 'google' ? ['#db4437', '#b91c1c'] : ['#1877f2', '#1e40af']}
                        style={styles.mainButton}
                        start={{x: 0, y: 0}} end={{x: 1, y: 0}}
                    >
                        <Text style={styles.mainButtonText}>{forgotLoading ? 'جاري الدخول...' : 'متابعة'}</Text>
                        {!forgotLoading && <Ionicons name="arrow-forward" size={20} color="#fff" />}
                    </LinearGradient>
                </TouchableOpacity>
            </LinearGradient>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    padding: 5,
    justifyContent: 'center',
  },
  ornament1: {
      position: 'absolute', top: -100, right: -100, width: 300, height: 300, borderRadius: 150,
      backgroundColor: '#7c3aed', opacity: 0.2, blurRadius: 50
  },
  ornament2: {
      position: 'absolute', bottom: -50, left: -50, width: 200, height: 200, borderRadius: 100,
      backgroundColor: '#db2777', opacity: 0.2, blurRadius: 50
  },
  header: {
    alignItems: 'center',
    marginBottom: 0,
  },
  logoContainer: {
      marginBottom: -10,
      alignItems: 'center',
      shadowColor: '#fff',
      shadowOpacity: 0.3,
      shadowRadius: 15,
      shadowOffset: {width: 0, height: 0},
      elevation: 10,
      zIndex: 10
  },
  mainLogo: {
      width: 220,
      height: 220,
      resizeMode: 'contain'
  },
  subTitle: {
      fontSize: 16, color: '#cbd5e1', marginBottom: 5, fontWeight: '600'
  },
  jalalWrapper: {
      marginTop: -10,
      marginBottom: -10,
      zIndex: 1
  },
  cardContainer: {
      marginVertical: 0
  },
  card: {
    borderRadius: 30,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 15,
    color: '#fff',
    textAlign: 'center',
  },
  inputWrapper: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 12,
      borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
      marginBottom: 8, paddingHorizontal: 10
  },
  inputIcon: {marginRight: 8},
  input: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    color: '#fff',
    fontSize: 14,
    height: 40,
    paddingVertical: 0
  },
  buttonGroup: {
    marginTop: 10,
    gap: 10,
  },
  mainButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderRadius: 12,
    paddingVertical: 12,
    shadowColor: '#3b82f6', shadowOpacity: 0.4, shadowRadius: 10, elevation: 5
  },
  mainButtonText: {
      color: '#fff', fontSize: 18, fontWeight: 'bold'
  },
  switchBtn: {
      alignItems: 'center', padding: 10
  },
  switchText: {
      color: '#94a3b8', fontSize: 14
  },
  switchHighlight: {
      color: '#f472b6', fontWeight: 'bold'
  },
  socialDivider: {
      flexDirection: 'row', alignItems: 'center', marginVertical: 10, width: '100%'
  },
  dividerLine: {
      flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.1)'
  },
  dividerText: {
      color: 'rgba(255,255,255,0.5)', marginHorizontal: 10, fontSize: 14
  },
  socialRow: {
      flexDirection: 'row', gap: 15, justifyContent: 'space-between'
  },
  socialBtn: {
      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      backgroundColor: '#fff', borderRadius: 12, paddingVertical: 12,
      borderWidth: 1, borderColor: '#e2e8f0'
  },
  socialBtnText: {
    marginLeft: 10, fontSize: 16, fontWeight: '600', color: '#555'
  },
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 15,
    marginTop: 20,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  errorTitle: {
    color: '#fca5a5',
    fontWeight: 'bold',
    marginBottom: 2,
  },
  errorText: {
    color: '#fecaca',
    fontSize: 13,
  },
  forgotBtn: {
      alignSelf: 'flex-end', marginBottom: 20
  },
  forgotText: {
      color: '#cbd5e1', fontSize: 14, textDecorationLine: 'underline'
  },
  modalOverlay: {
      flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 20
  },
  modalCard: {
      width: '100%', borderRadius: 20, padding: 25, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  closeBtn: {
      position: 'absolute', top: 15, right: 15, zIndex: 10
  },
  modalTitle: {
      fontSize: 22, fontWeight: 'bold', color: '#fff', marginBottom: 10, textAlign: 'center'
  },
  modalSub: {
      fontSize: 14, color: '#cbd5e1', marginBottom: 20, textAlign: 'center', lineHeight: 22
  },
});
