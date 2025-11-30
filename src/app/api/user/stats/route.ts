import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session || !session.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const stats = await prisma.score.aggregate({
            where: {
                userId: session.user.id,
            },
            _sum: {
                totalScore: true,
            },
            _count: {
                id: true,
            },
        });

        return NextResponse.json({
            totalScore: stats._sum.totalScore || 0,
            gamesPlayed: stats._count.id || 0,
        });

    } catch (error) {
        console.error('Error fetching user stats:', error);
        return NextResponse.json(
            { error: 'Internal Server Error' },
            { status: 500 }
        );
    }
}
