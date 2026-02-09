import {apiFetch} from '../client';

export async function getAdminSettings() {
  return apiFetch('/settings');
}

export async function saveAdminSetting(key: string, value: string) {
  return apiFetch('/settings', {
    method: 'POST',
    body: JSON.stringify({key, value}),
  });
}
