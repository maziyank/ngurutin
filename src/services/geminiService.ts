import { SurveyQuestion, CategoryId } from '@/types';

// This service acts as a client-side bridge to the Server Action
export const fetchSurveyQuestion = async (category: CategoryId, previousTopics: string[] = []): Promise<SurveyQuestion> => {
    try {
        const response = await fetch('/api/question', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ category, previousTopics }),
        });

        if (!response.ok) {
            throw new Error('Failed to fetch question');
        }

        const question = await response.json();
        return question;
    } catch (error) {
        console.error('Error fetching question:', error);
        throw error;
    }
};
