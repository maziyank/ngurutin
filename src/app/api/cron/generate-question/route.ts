import { NextResponse } from 'next/server';
import { generateQuestion, saveQuestionToDb } from '@/services/questionService';

export async function GET(request: Request) {
    try {
        // Basic security: only allow calls from localhost or with a secret
        // For now, we'll rely on the fact that the cron runs locally on the server
        // In production, you should check for a CRON_SECRET header

        const authHeader = request.headers.get('authorization');
        if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const categories = [
            'movies', 'football', 'basketball', 'badminton', 'tennis',
            'celebrity', 'geo_indo', 'geo_world', 'history', 'politics',
            'technology', 'general'
        ] as const;

        // Pick a random category
        const randomCategory = categories[Math.floor(Math.random() * categories.length)];

        // Generate question
        const questionData = await generateQuestion(randomCategory);

        // Save to DB
        const savedQuestion = await saveQuestionToDb(questionData);

        return NextResponse.json({ success: true, questionId: savedQuestion.id });
    } catch (error) {
        console.error('Cron Job Error:', error);
        return NextResponse.json(
            { error: 'Failed to generate question', details: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        );
    }
}
