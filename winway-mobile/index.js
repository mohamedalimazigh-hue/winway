import 'react-native-gesture-handler'; // Required for React Navigation on Web
import {registerRootComponent} from 'expo';
import {LogBox, Platform} from 'react-native';
import App from './App';

// Polyfill for Web (required by socket.io-client and others)
if (Platform.OS === 'web') {
  if (typeof setImmediate === 'undefined') {
    // @ts-ignore
    global.setImmediate = (callback) => setTimeout(callback, 0);
  }
}

LogBox.ignoreLogs(['new NativeEventEmitter']);

registerRootComponent(App);
