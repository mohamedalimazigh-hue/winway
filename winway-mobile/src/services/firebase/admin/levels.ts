import {getFirebaseApp} from '../app';
import {getFirestore, collection, addDoc, updateDoc, deleteDoc, doc, getDocs, getDoc, query, where, orderBy, serverTimestamp} from 'firebase/firestore';
import {getStorage, ref as storageRef, deleteObject} from 'firebase/storage';

export type Level = {
  id: string;
  themeId: string;
  levelNumber: number;
  imageUrl: string;
  correctAnswer: string;
  letters: string[];
  rewardCoins: number;
  difficulty: 'easy' | 'medium' | 'hard';
  language: 'ar' | 'fr';
  isActive: boolean;
  createdAt?: any;
}

const COLLECTION = 'levels';

export async function getLevels(themeId?: string): Promise<Level[]> {
  const db = getFirestore(getFirebaseApp());
  let q;
  if (themeId) {
    q = query(collection(db, COLLECTION), where('themeId', '==', themeId), orderBy('levelNumber', 'asc'));
  } else {
    q = query(collection(db, COLLECTION), orderBy('themeId'), orderBy('levelNumber', 'asc'));
  }

  const snap = await getDocs(q);
  return snap.docs.map(d => ({id: d.id, ...d.data()} as Level));
}

export async function checkLevelExists(themeId: string, levelNumber: number, excludeId?: string): Promise<boolean> {
  const db = getFirestore(getFirebaseApp());
  const q = query(
    collection(db, COLLECTION),
    where('themeId', '==', themeId),
    where('levelNumber', '==', levelNumber)
  );
  const snap = await getDocs(q);

  if (snap.empty) {return false;}

  // If we are editing, we might find our own document.
  if (excludeId) {
    return snap.docs.some(d => d.id !== excludeId);
  }

  return true;
}

export async function addLevel(level: Omit<Level, 'id'>) {
  const db = getFirestore(getFirebaseApp());
  const ref = await addDoc(collection(db, COLLECTION), {
    ...level,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateLevel(id: string, data: Partial<Level>) {
  const db = getFirestore(getFirebaseApp());
  await updateDoc(doc(db, COLLECTION, id), data);
}

export async function deleteLevel(id: string) {
  const app = getFirebaseApp();
  const db = getFirestore(app);
  const levelRef = doc(db, COLLECTION, id);
  let imageUrl: string | null = null;
  try {
    const snap = await getDoc(levelRef);
    if (snap.exists()) {
      const data = snap.data() as any;
      imageUrl = typeof data.imageUrl === 'string' ? data.imageUrl : null;
    }
  } catch {}
  if (imageUrl && imageUrl.startsWith('http')) {
    try {
      const storage = getStorage(app);
      const pathMatch = imageUrl.match(/\/o\/([^?]+)/);
      const fullPath = pathMatch ? decodeURIComponent(pathMatch[1]) : null;
      if (fullPath) {
        const ref = storageRef(storage, fullPath);
        await deleteObject(ref);
      }
    } catch {}
  }
  await deleteDoc(levelRef);
}
