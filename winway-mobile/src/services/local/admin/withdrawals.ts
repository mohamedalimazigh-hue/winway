import AsyncStorage from '@react-native-async-storage/async-storage';

export type WithdrawalRequest = {
  id: string;
  uid: string;
  userName: string;
  amount: number;
  method: 'bank' | 'paypal' | 'mobile_money';
  details: string; // Account number, phone, etc.
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
};

const STORAGE_KEY = 'WITHDRAWAL_REQUESTS';

// Seed Data
const SEED_REQUESTS: WithdrawalRequest[] = [
  {
    id: 'req_1',
    uid: 'user_1',
    userName: 'Mohamed Ali',
    amount: 50,
    method: 'mobile_money',
    details: '20 123 456',
    status: 'pending',
    createdAt: Date.now() - 1000000,
  },
  {
    id: 'req_2',
    uid: 'user_2',
    userName: 'Sarah Ben Ahmed',
    amount: 100,
    method: 'bank',
    details: 'RIB: 12345678901234567890',
    status: 'approved',
    createdAt: Date.now() - 5000000,
  },
  {
    id: 'req_3',
    uid: 'user_3',
    userName: 'Foulen Ben Foulen',
    amount: 25,
    method: 'paypal',
    details: 'foulen@example.com',
    status: 'rejected',
    createdAt: Date.now() - 8000000,
  }
];

export async function getWithdrawals(): Promise<WithdrawalRequest[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_REQUESTS));
    return SEED_REQUESTS;
  }
  return JSON.parse(raw);
}

export async function updateWithdrawalStatus(id: string, status: WithdrawalRequest['status']) {
  const requests = await getWithdrawals();
  const updated = requests.map(r => r.id === id ? {...r, status} : r);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}
