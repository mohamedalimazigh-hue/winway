import { apiFetch } from './client';
import { UserProfile } from './users';

export const getDeliceLeaderboard = async (): Promise<UserProfile[]> => {
    return apiFetch('/users?sort=delice');
};
