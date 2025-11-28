"use client";

import { useEffect, useState } from "react";

interface Score {
    id: string;
    score: number;
    timeTaken: number;
    user: {
        name: string | null;
        image: string | null;
    };
}

export default function Leaderboard({ questionId }: { questionId: string }) {
    const [scores, setScores] = useState<Score[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLeaderboard = async () => {
            try {
                const res = await fetch(`/api/leaderboard?questionId=${questionId}`);
                const data = await res.json();
                if (data.scores) {
                    setScores(data.scores);
                }
            } catch (error) {
                console.error("Failed to fetch leaderboard", error);
            } finally {
                setLoading(false);
            }
        };

        if (questionId) {
            fetchLeaderboard();
        }
    }, [questionId]);

    if (loading) return <div className="text-center text-slate-400 font-pixel text-xs">LOADING SCORES...</div>;

    return (
        <div className="bg-retro-dark pixel-border overflow-hidden">
            <div className="p-4 bg-black border-b-4 border-white">
                <h3 className="font-bold text-white font-pixel text-center text-yellow-400 tracking-widest">HIGH SCORES</h3>
            </div>
            <div className="divide-y-2 divide-gray-700">
                {scores.length === 0 ? (
                    <div className="p-4 text-center text-gray-400 font-retro text-xl">NO SCORES YET. INSERT COIN!</div>
                ) : (
                    scores.map((score, index) => (
                        <div key={score.id} className="p-3 flex items-center justify-between hover:bg-gray-800 transition-colors">
                            <div className="flex items-center gap-4">
                                <div className={`w-8 h-8 flex items-center justify-center font-bold font-pixel text-sm ${index === 0 ? 'text-yellow-400' :
                                    index === 1 ? 'text-gray-300' :
                                        index === 2 ? 'text-orange-400' :
                                            'text-gray-500'
                                    }`}>
                                    {index + 1}
                                </div>
                                <div className="flex items-center gap-3">
                                    {score.user.image ? (
                                        <img src={score.user.image} alt={score.user.name || 'User'} className="w-8 h-8 border-2 border-white" />
                                    ) : (
                                        <div className="w-8 h-8 bg-blue-500 border-2 border-white" />
                                    )}
                                    <span className="font-bold text-white font-retro text-xl uppercase tracking-wider">{score.user.name || 'UNKNOWN'}</span>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="font-bold text-green-400 font-pixel text-sm">{score.score} PTS</div>
                                <div className="text-xs text-gray-500 font-mono">{score.timeTaken}s</div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
