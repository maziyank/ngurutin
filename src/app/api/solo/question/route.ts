import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getLatestActiveQuestion } from '@/services/questionService';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
    try {
        const session = await getServerSession(authOptions);

        if (!session || !session.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const question = await getLatestActiveQuestion();

        if (!question) {
            return NextResponse.json({ message: 'No active question found' }, { status: 404 });
        }

        // Check if user has already played this question
        const existingScore = await prisma.score.findUnique({
            where: {
                userId_questionId: {
                    userId: session.user.id,
                    questionId: question.dbId,
                },
            },
        });

        if (existingScore) {
            return NextResponse.json({
                message: 'You have already played this question',
                played: true,
                score: existingScore
            });
        }

        return NextResponse.json({
            question,
            played: false
        });

    } catch (error) {
        console.error('Error fetching solo question:', error);
        return NextResponse.json(
            { error: 'Internal Server Error' },
            { status: 500 }
        );
    }
}
