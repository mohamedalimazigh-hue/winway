import React, {useState, useEffect} from 'react';
import {Screen} from '@components/Screen';
import {Text} from '@components/Text';
import {Button} from '@components/Button';
import {Input} from '@components/Input';
import {View, StyleSheet, Platform, Alert, Image} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {upsertUserProfile, getUserProfile} from '@services/local/users';
import {emailLogin, emailSignup} from '@services/local/auth';
import {getImageSource} from '@services/imageRegistry';

export function AdminLoginScreen() {
  const nav = useNavigation<any>();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [uid, setUid] = useState<string | null>(null);

  useEffect(() => {
    checkUser();
  }, []);

  async function checkUser() {
    const current = await AsyncStorage.getItem('api_current_uid');
    if (current) {
       setUid(current);
    }
    // No redirect - Allow login here directly
  }

  // Enforce Web Only
  if (Platform.OS !== 'web') {
    return (
      <Screen>
        <View style={styles.center}>
          <Text style={{fontSize: 20, color: 'red'}}>Admin Access is Web Only</Text>
        </View>
      </Screen>
    );
  }

  async function handleLogin() {
    const userTrim = username.trim();
    const passTrim = password.trim();

    // 1. Master Admin Login
    if (userTrim === 'admin' && passTrim === 'admin123') {
      let targetUid = uid;

      if (!targetUid) {
        // Auto-create/login a master admin user
        try {
          let res;
          try {
            res = await emailLogin('master@admin.com', 'admin123');
          } catch {
            res = await emailSignup('master@admin.com', 'admin123');
          }
          targetUid = res.uid;
        } catch (e) {
          return Alert.alert('Error', 'Login failed');
        }
      }

      if (targetUid) {
        const update = {uid: targetUid, isAdmin: true, role: 'super_admin' as const, username: 'Master Admin'};
        await upsertUserProfile(update);
        // Use navigate instead of replace to ensure stack history works
        nav.navigate('AdminDashboard');
      }
      return;
    }

    // 2. Regular Admin Login with email/password
    try {
      const {uid} = await emailLogin(userTrim, passTrim);
      const me = await getUserProfile(uid);
      const role = me?.role || 'user';
      if (role === 'admin' || role === 'super_admin') {
        nav.navigate('AdminDashboard');
      } else {
        Alert.alert('Error', 'Invalid credentials or not an admin');
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Login failed');
    }
  }

  return (
    <Screen gradient={true}>
      <View style={styles.center}>
        <View style={styles.card}>
          <Image source={getImageSource('logo')} style={{width: 80, height: 80, resizeMode: 'contain', marginBottom: 20}} />
          <Text style={styles.title}>🔒 Admin Login</Text>
          <View style={{width: '100%', marginBottom: 15}}>
            <Text style={styles.label}>Email</Text>
            <Input value={username} onChangeText={setUsername} placeholder="admin or email@example.com" style={{backgroundColor: '#f1f5f9'}} />
          </View>
          <View style={{width: '100%', marginBottom: 25}}>
            <Text style={styles.label}>Password</Text>
            <Input value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••" style={{backgroundColor: '#f1f5f9'}} />
          </View>
          <Button title="Login" onPress={handleLogin} style={{width: '100%'}} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  card: {
    backgroundColor: '#fff', padding: 40, borderRadius: 20, width: '100%', maxWidth: 400,
    alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 20, elevation: 10,
  },
  title: {fontSize: 32, fontWeight: '900', color: '#1e3a8a', marginBottom: 30},
  label: {alignSelf: 'flex-start', marginBottom: 5, fontWeight: 'bold', color: '#475569'},
});
