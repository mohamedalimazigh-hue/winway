import { apiFetch } from './client';
import { DeliceQuestion } from './admin/deliceQuiz';

export const getRandomDeliceQuestion = async (): Promise<DeliceQuestion | null> => {
    return apiFetch('/delice-quiz/random');
};
