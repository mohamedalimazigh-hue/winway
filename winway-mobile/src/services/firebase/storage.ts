import {getFirebaseApp} from './app';
import {getStorage, ref, uploadBytes, getDownloadURL} from 'firebase/storage';

export async function uploadImage(uri: string, path: string): Promise<string> {
  const storage = getStorage(getFirebaseApp());
  const storageRef = ref(storage, path);

  const response = await fetch(uri);
  const blob = await response.blob();

  await uploadBytes(storageRef, blob);
  const downloadUrl = await getDownloadURL(storageRef);
  return downloadUrl;
}
