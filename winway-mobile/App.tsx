import React, {useEffect} from 'react';
import {I18nManager, View, Text} from 'react-native';
import {Provider} from 'react-redux';
import {store} from './src/app/store';
import {AppNavigator} from './src/app/navigation/AppNavigator';
import {initAuthObserver} from './src/features/auth/authSlice';
import {isRTL} from './src/app/i18n';
import {SafeAreaProvider} from 'react-native-safe-area-context';

export default function App() {
  useEffect(() => {
    // Temporarily disabled RTL enforcement to rule out recursion
    /*
    if (I18nManager.isRTL !== isRTL()) {
      I18nManager.allowRTL(isRTL());
      I18nManager.forceRTL(isRTL());
    }
    */
    initAuthObserver(store.dispatch);
  }, []);

  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <AppNavigator />
      </SafeAreaProvider>
    </Provider>
  );
}
