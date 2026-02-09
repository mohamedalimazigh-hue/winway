import { apiFetch } from './client';
import { store } from '../../app/store';

// Helper to get current user ID from store
function getUserId() {
  return store.getState().auth.user?.uid;
}

export async function fetchAllTitles() {
  return apiFetch('/titles');
}

export async function fetchMyTitles() {
  const uid = getUserId();
  if (!uid) return [];
  return apiFetch('/titles/my', {
    headers: { 'x-user-id': uid }
  });
}

export async function setActiveTitle(titleId: string | null) {
  const uid = getUserId();
  if (!uid) throw new Error('Not logged in');
  return apiFetch('/titles/active', {
    method: 'POST',
    headers: { 'x-user-id': uid },
    body: JSON.stringify({ titleId })
  });
}

// Admin
export async function createTitle(data: any) {
  return apiFetch('/titles', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

export async function updateTitle(id: string, data: any) {
  return apiFetch(`/titles/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  });
}

export async function deleteTitle(id: string) {
  return apiFetch(`/titles/${id}`, {
    method: 'DELETE'
  });
}
