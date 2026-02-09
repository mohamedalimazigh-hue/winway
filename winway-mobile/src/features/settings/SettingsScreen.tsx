import React from 'react';
import {Screen} from '@components/Screen';
import {Button} from '@components/Button';
import {Text} from '@components/Text';
import {useDispatch, useSelector} from 'react-redux';
import {setLanguage} from '@app/i18n';
import {updateLanguage} from '@features/profile/profileSlice';
import {signOutThunk} from '@features/auth/authSlice';
import {RootState} from '@app/store';
import {t} from '@app/i18n';
import {View} from 'react-native';

export function SettingsScreen() {
  const dispatch = useDispatch<any>();
  const uid = useSelector((s: RootState) => s.auth.uid)!;

  async function changeLang(lang: 'fr' | 'ar') {
    setLanguage(lang);
    dispatch(updateLanguage({uid, lang}));
  }

  return (
    <Screen>
      <Text style={{fontSize: 22, fontWeight: '700', marginBottom: 16}}>{t('settings.title')}</Text>
      <Text style={{marginBottom: 8}}>{t('settings.language')}</Text>
      <View style={{flexDirection: 'row', gap: 10, marginBottom: 20}}>
        <Button title={t('settings.french')} onPress={() => changeLang('fr')} style={{flex: 1}} />
        <Button title={t('settings.arabic')} onPress={() => changeLang('ar')} style={{flex: 1}} />
      </View>
      <Button title={t('auth.logout')} onPress={() => dispatch(signOutThunk())} variant="danger" />
    </Screen>
  );
}
