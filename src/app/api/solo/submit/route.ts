import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session || !session.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { questionId, score, timeTaken } = await request.json();

        if (!questionId || score === undefined || timeTaken === undefined) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // Verify question exists and is active (optional, but good practice)
        // For now, we just check if it exists to link the score
        const question = await prisma.question.findUnique({
            where: { id: questionId },
        });

        if (!question) {
            return NextResponse.json({ error: 'Question not found' }, { status: 404 });
        }

        // Check if already played
        const existingScore = await prisma.score.findUnique({
            where: {
                userId_questionId: {
                    userId: session.user.id,
                    questionId: questionId,
                },
            },
        });

        if (existingScore) {
            return NextResponse.json({ error: 'You have already submitted a score for this question' }, { status: 400 });
        }

        // Save score
        const newScore = await prisma.score.create({
            data: {
                userId: session.user.id,
                questionId: questionId,
                score: score,
                timeTaken: timeTaken,
            },
        });

        return NextResponse.json({ success: true, score: newScore });

    } catch (error) {
        console.error('Error submitting score:', error);
        return NextResponse.json(
            { error: 'Internal Server Error' },
            { status: 500 }
        );
    }
}
