import { apiFetch } from '../client';

export interface DeliceQuestion {
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
}

export const getDeliceQuestions = async (): Promise<DeliceQuestion[]> => {
    return apiFetch('/delice-quiz');
};

export const addDeliceQuestion = async (data: Omit<DeliceQuestion, 'id'>) => {
    return apiFetch('/delice-quiz', {
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const deleteDeliceQuestion = async (id: string) => {
    return apiFetch(`/delice-quiz/${id}`, {
        method: 'DELETE',
    });
};
