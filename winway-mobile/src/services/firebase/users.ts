import {getFirebaseApp} from './app';
import {getFirestore, doc, setDoc, getDoc, serverTimestamp, updateDoc, collection, getDocs, query, limit, increment} from 'firebase/firestore';

export type UserProfile = {
  uid: string
  username: string
  avatar?: string
  coins: number
  totalScore: number
  rank?: number
  selectedLanguage: 'fr' | 'ar'
  createdAt: any
  referralCode?: string
  isAdmin?: boolean
  role?: 'user' | 'admin' | 'super_admin'
}

export async function addCoins(uid: string, amount: number) {
  const db = getFirestore(getFirebaseApp());
  const ref = doc(db, 'users', uid);
  await updateDoc(ref, {
    coins: increment(amount),
  });
}

export async function upsertUserProfile(profile: Partial<UserProfile> & {uid: string}) {
  const db = getFirestore(getFirebaseApp());
  const ref = doc(db, 'users', profile.uid);
  const existing = await getDoc(ref);
  if (existing.exists()) {
    await updateDoc(ref, {...profile});
  } else {
    await setDoc(ref, {
      username: profile.username || 'Player',
      avatar: profile.avatar || '',
      coins: profile.coins ?? 0,
      totalScore: profile.totalScore ?? 0,
      rank: profile.rank ?? 0,
      selectedLanguage: profile.selectedLanguage || 'fr',
      createdAt: serverTimestamp(),
      referralCode: profile.referralCode || '',
    });
  }
}

export async function getUserProfile(uid: string) {
  const db = getFirestore(getFirebaseApp());
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function getAllUsers(limitCount = 50): Promise<UserProfile[]> {
  const db = getFirestore(getFirebaseApp());
  const q = query(collection(db, 'users'), limit(limitCount));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({uid: d.id, ...d.data()} as UserProfile));
}

export async function searchUsers(searchTerm: string): Promise<UserProfile[]> {
  // Firestore doesn't support full text search natively.
  // We'll do a simple prefix search on username if provided, or just return all for now.
  // For production, use Algolia or similar.
  // Here we will just fetch recent users and filter client side for simplicity in this MVP.
  const all = await getAllUsers(100);
  const lower = searchTerm.toLowerCase();
  return all.filter(u =>
    u.username.toLowerCase().includes(lower) ||
    u.uid.includes(lower) ||
    (u.referralCode && u.referralCode.toLowerCase().includes(lower))
  );
}
