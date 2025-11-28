import { NextRequest, NextResponse } from 'next/server';
import { generateQuestion } from '@/services/questionService';

export async function POST(request: NextRequest) {
    try {
        const { category, previousTopics = [] } = await request.json();

        const questionData = await generateQuestion(category, previousTopics);

        return NextResponse.json(questionData);
    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch question', details: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        );
    }
}
