import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session || !session.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { questionSetId, totalScore, timeTaken, category } = await request.json();

        if (!questionSetId || totalScore === undefined || timeTaken === undefined || !category) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // Verify questionSet exists
        const questionSet = await prisma.questionSet.findUnique({
            where: { id: questionSetId },
        });

        if (!questionSet) {
            return NextResponse.json({ error: 'Question set not found' }, { status: 404 });
        }

        // Check if already played
        const existingScore = await prisma.score.findUnique({
            where: {
                userId_questionSetId: {
                    userId: session.user.id,
                    questionSetId: questionSetId,
                },
            },
        });

        if (existingScore) {
            return NextResponse.json({ error: 'You have already submitted a score for this question set' }, { status: 400 });
        }

        // Save score
        const newScore = await prisma.score.create({
            data: {
                userId: session.user.id,
                questionSetId: questionSetId,
                category: category,
                totalScore: totalScore,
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
