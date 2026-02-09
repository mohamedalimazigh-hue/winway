import {getFirebaseApp} from './app';
import {getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, User} from 'firebase/auth';

export async function emailLogin(email: string, password: string) {
  const auth = getAuth(getFirebaseApp());
  const res = await signInWithEmailAndPassword(auth, email, password);
  return res.user;
}

export async function emailSignup(email: string, password: string) {
  const auth = getAuth(getFirebaseApp());
  const res = await createUserWithEmailAndPassword(auth, email, password);
  return res.user;
}

export async function logout() {
  const auth = getAuth(getFirebaseApp());
  await signOut(auth);
}

export function observeAuth(callback: (user: User | null) => void) {
  const auth = getAuth(getFirebaseApp());
  return onAuthStateChanged(auth, callback);
}
