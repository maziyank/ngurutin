import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const questionSetId = searchParams.get('questionId'); // Keeping param name for compatibility or change to questionSetId? Let's check frontend. Frontend sends questionId.
        // Actually frontend sends questionId={questionStatus.questionSet.id} which is correct ID but prop name is questionId.
        // Let's support both or just use questionSetId in query param if I change frontend.
        // Let's check frontend call: fetch(`/api/leaderboard?questionId=${questionId}`);
        // So I should look for 'questionId' param but map it to 'questionSetId' in DB query.

        const type = searchParams.get('type');

        if (type === 'global') {
            // Global Leaderboard: Top scores across all sessions grouped by user
            const groupedScores = await prisma.score.groupBy({
                by: ['userId'],
                _sum: {
                    totalScore: true,
                },
                orderBy: {
                    _sum: {
                        totalScore: 'desc',
                    },
                },
                take: 10,
            });

            // Fetch user details for the top scorers
            const scoresWithUser = await Promise.all(groupedScores.map(async (score) => {
                const user = await prisma.user.findUnique({
                    where: { id: score.userId },
                    select: {
                        name: true,
                        image: true,
                    },
                });

                return {
                    id: score.userId, // Use userId as unique key
                    totalScore: score._sum.totalScore || 0,
                    timeTaken: 0, // Not relevant for aggregated global score
                    user: user || { name: 'Unknown', image: null },
                    // No specific questionSet category for aggregated score
                };
            }));

            return NextResponse.json({ scores: scoresWithUser });
        }

        let targetQuestionSetId = questionSetId;

        // If no ID provided, get the latest active QuestionSet
        if (!targetQuestionSetId) {
            const latestQuestionSet = await prisma.questionSet.findFirst({
                orderBy: {
                    activeAt: 'desc',
                },
            });

            if (latestQuestionSet) {
                targetQuestionSetId = latestQuestionSet.id;
            } else {
                return NextResponse.json({ scores: [] }); // No active set, return empty
            }
        }

        // Session Leaderboard
        const scores = await prisma.score.findMany({
            where: {
                questionSetId: targetQuestionSetId,
            },
            include: {
                user: {
                    select: {
                        name: true,
                        image: true,
                    },
                },
            },
            orderBy: [
                { totalScore: 'desc' },
                { timeTaken: 'asc' },
            ],
            take: 50,
        });

        return NextResponse.json({ scores });

    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        return NextResponse.json(
            { error: 'Internal Server Error' },
            { status: 500 }
        );
    }
}
