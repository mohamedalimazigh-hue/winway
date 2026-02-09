import {getFirebaseApp} from '../app';
import {getFirestore, collection, addDoc, updateDoc, deleteDoc, doc, getDocs, query, where} from 'firebase/firestore';

export type Theme = {
  id: string;
  title: {ar: string; fr: string; en?: string; [key: string]: string | undefined};
  icon: string;
  imageUrl?: string;
  isActive: boolean;
  isPremium?: boolean;
  sortOrder?: number;
  language?: string; // If specific to a language
}

const COLLECTION = 'themes';

export async function getThemes(): Promise<Theme[]> {
  const db = getFirestore(getFirebaseApp());
  const q = query(collection(db, COLLECTION));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({id: d.id, ...d.data()} as Theme));
}

export async function getThemeByTitleAr(titleAr: string): Promise<Theme | null> {
  const db = getFirestore(getFirebaseApp());
  const q = query(collection(db, COLLECTION), where('title.ar', '==', titleAr));
  const snap = await getDocs(q);
  if (snap.empty) {return null;}
  const d = snap.docs[0];
  return {id: d.id, ...(d.data() as any)} as Theme;
}

export async function addTheme(theme: Omit<Theme, 'id'>) {
  const db = getFirestore(getFirebaseApp());
  const ref = await addDoc(collection(db, COLLECTION), theme);
  return ref.id;
}

export async function updateTheme(id: string, data: Partial<Theme>) {
  const db = getFirestore(getFirebaseApp());
  await updateDoc(doc(db, COLLECTION, id), data);
}

export async function deleteTheme(id: string) {
  const db = getFirestore(getFirebaseApp());
  await deleteDoc(doc(db, COLLECTION, id));
}
