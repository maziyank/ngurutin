import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getOrGenerateActiveQuestionSet } from '@/services/questionService';
import { prisma } from '@/lib/prisma';

export async function GET() {
    try {
        const session = await getServerSession(authOptions);

        if (!session || !session.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const questionSet = await getOrGenerateActiveQuestionSet();

        if (!questionSet) {
            return NextResponse.json({ message: 'No active question set found' }, { status: 404 });
        }

        // Check if user has already played this question set
        const existingScore = await prisma.score.findUnique({
            where: {
                userId_questionSetId: {
                    userId: session.user.id,
                    questionSetId: questionSet.id,
                },
            },
        });

        if (existingScore) {
            return NextResponse.json({
                message: 'You have already played this question set',
                played: true,
                score: existingScore
            });
        }

        return NextResponse.json({
            questionSet,
            played: false
        });

    } catch (error) {
        console.error('Error fetching solo question set:', error);
        return NextResponse.json(
            { error: 'Internal Server Error' },
            { status: 500 }
        );
    }
}
