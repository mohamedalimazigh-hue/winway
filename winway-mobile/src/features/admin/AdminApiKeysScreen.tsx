import React, {useState, useEffect} from 'react';
import {View, ScrollView, StyleSheet, TouchableOpacity, Alert} from 'react-native';
import {Text} from '@components/Text';
import {Input} from '@components/Input';
import {AdminLayout} from './components/AdminLayout';
import {Ionicons} from '@expo/vector-icons';
import {getAdminSettings, saveAdminSetting} from '@services/api/admin/settings';

export function AdminApiKeysScreen({navigation}: any) {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    
    // Keys State
    const [googleWebClientId, setGoogleWebClientId] = useState('');
    const [facebookAppId, setFacebookAppId] = useState('');
    const [facebookClientToken, setFacebookClientToken] = useState('');

    // SMTP State
    const [smtpHost, setSmtpHost] = useState('');
    const [smtpPort, setSmtpPort] = useState('');
    const [smtpSecure, setSmtpSecure] = useState('');
    const [smtpUser, setSmtpUser] = useState('');
    const [smtpPass, setSmtpPass] = useState('');
    const [smtpFrom, setSmtpFrom] = useState('');

    useEffect(() => {
        loadSettings();
    }, []);

    async function loadSettings() {
        setLoading(true);
        try {
            const settings = await getAdminSettings();
            if (settings) {
                setGoogleWebClientId(settings['GOOGLE_WEB_CLIENT_ID'] || '');
                setFacebookAppId(settings['FACEBOOK_APP_ID'] || '');
                setFacebookClientToken(settings['FACEBOOK_CLIENT_TOKEN'] || '');
                
                // SMTP
                setSmtpHost(settings['SMTP_HOST'] || 'smtp.gmail.com');
                setSmtpPort(settings['SMTP_PORT'] || '587');
                setSmtpSecure(settings['SMTP_SECURE'] || 'false');
                setSmtpUser(settings['SMTP_USER'] || '');
                setSmtpPass(settings['SMTP_PASS'] || '');
                setSmtpFrom(settings['SMTP_FROM'] || 'no-reply@winway.com');
            }
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'Failed to load settings');
        } finally {
            setLoading(false);
        }
    }

    async function handleSave() {
        setSaving(true);
        try {
            await saveAdminSetting('GOOGLE_WEB_CLIENT_ID', googleWebClientId);
            await saveAdminSetting('FACEBOOK_APP_ID', facebookAppId);
            await saveAdminSetting('FACEBOOK_CLIENT_TOKEN', facebookClientToken);
            
            // Save SMTP
            await saveAdminSetting('SMTP_HOST', smtpHost);
            await saveAdminSetting('SMTP_PORT', smtpPort);
            await saveAdminSetting('SMTP_SECURE', smtpSecure);
            await saveAdminSetting('SMTP_USER', smtpUser);
            await saveAdminSetting('SMTP_PASS', smtpPass);
            await saveAdminSetting('SMTP_FROM', smtpFrom);

            Alert.alert('Success', 'Settings saved successfully!');
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'Failed to save settings');
        } finally {
            setSaving(false);
        }
    }

    return (
        <AdminLayout title="إعدادات API & Keys" showBack onBack={() => navigation.goBack()}>
            <ScrollView contentContainerStyle={styles.container}>
                
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="mail-outline" size={24} color="#f59e0b" />
                        <Text style={styles.sectionTitle}>Email SMTP Settings</Text>
                    </View>
                    
                    <View style={styles.row}>
                        <View style={{flex: 1, marginRight: 10}}>
                            <Text style={styles.label}>SMTP Host</Text>
                            <Input value={smtpHost} onChangeText={setSmtpHost} placeholder="smtp.gmail.com" style={styles.input} />
                            <Text style={styles.hint}>e.g. smtp.gmail.com</Text>
                        </View>
                        <View style={{width: 100}}>
                            <Text style={styles.label}>Port</Text>
                            <Input value={smtpPort} onChangeText={setSmtpPort} placeholder="587" style={styles.input} keyboardType="numeric" />
                            <Text style={styles.hint}>587 (TLS) / 465 (SSL)</Text>
                        </View>
                    </View>

                    <View style={styles.row}>
                        <View style={{flex: 1, marginRight: 10}}>
                            <Text style={styles.label}>Email User</Text>
                            <Input value={smtpUser} onChangeText={setSmtpUser} placeholder="email@gmail.com" style={styles.input} />
                            <Text style={styles.hint}>Your full email address</Text>
                        </View>
                        <View style={{flex: 1}}>
                            <Text style={styles.label}>App Password</Text>
                            <Input value={smtpPass} onChangeText={setSmtpPass} placeholder="App Password" secureTextEntry style={styles.input} />
                            <Text style={styles.hint}>Google App Password (16 chars)</Text>
                        </View>
                    </View>

                    <View style={styles.row}>
                        <View style={{flex: 1, marginRight: 10}}>
                            <Text style={styles.label}>Secure (SSL/TLS)</Text>
                            <Input value={smtpSecure} onChangeText={setSmtpSecure} placeholder="false" style={styles.input} />
                            <Text style={styles.hint}>true for 465, false for 587</Text>
                        </View>
                        <View style={{flex: 1}}>
                            <Text style={styles.label}>From Address</Text>
                            <Input value={smtpFrom} onChangeText={setSmtpFrom} placeholder="no-reply@winway.com" style={styles.input} />
                            <Text style={styles.hint}>Sender email address</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="logo-google" size={24} color="#db4437" />
                        <Text style={styles.sectionTitle}>Google Sign-In</Text>
                    </View>
                    <Text style={styles.label}>Web Client ID (from Google Cloud Console)</Text>
                    <Input 
                        value={googleWebClientId}
                        onChangeText={setGoogleWebClientId}
                        placeholder="Enter Web Client ID"
                        style={styles.input}
                    />
                    <Text style={styles.hint}>
                        Used for Android/iOS Google Sign-In configuration.
                    </Text>
                </View>

                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="logo-facebook" size={24} color="#1877f2" />
                        <Text style={styles.sectionTitle}>Facebook Login</Text>
                    </View>
                    
                    <Text style={styles.label}>App ID</Text>
                    <Input 
                        value={facebookAppId}
                        onChangeText={setFacebookAppId}
                        placeholder="Enter Facebook App ID"
                        style={styles.input}
                        keyboardType="numeric"
                    />

                    <Text style={styles.label}>Client Token</Text>
                    <Input 
                        value={facebookClientToken}
                        onChangeText={setFacebookClientToken}
                        placeholder="Enter Facebook Client Token"
                        style={styles.input}
                    />
                </View>

                <TouchableOpacity 
                    style={[styles.saveBtn, saving && {opacity: 0.7}]} 
                    onPress={handleSave}
                    disabled={saving}
                >
                    <Ionicons name="save-outline" size={20} color="#fff" />
                    <Text style={styles.saveBtnText}>{saving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}</Text>
                </TouchableOpacity>

            </ScrollView>
        </AdminLayout>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 20,
    },
    section: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 20,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
        gap: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
        paddingBottom: 10
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1e293b'
    },
    label: {
        fontSize: 14,
        color: '#64748b',
        marginBottom: 8,
        marginTop: 10
    },
    input: {
        backgroundColor: '#f8fafc',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        borderRadius: 8,
        color: '#334155'
    },
    hint: {
        fontSize: 12,
        color: '#94a3b8',
        marginTop: 5,
        fontStyle: 'italic'
    },
    saveBtn: {
        backgroundColor: '#10b981',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 15,
        borderRadius: 12,
        gap: 8,
        marginTop: 10
    },
    saveBtnText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16
    }
});
