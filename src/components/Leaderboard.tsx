"use client";

import { useEffect, useState } from "react";
import { Trophy, Globe } from "lucide-react";

interface Score {
    id: string;
    totalScore: number;
    timeTaken: number;
    user: {
        name: string | null;
        image: string | null;
    };
    questionSet?: {
        category: string;
    };
}

export default function Leaderboard({ questionId }: { questionId?: string }) {
    const [scores, setScores] = useState<Score[]>([]);
    const [globalScores, setGlobalScores] = useState<Score[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLeaderboards = async () => {
            try {
                // Fetch Session Leaderboard
                // If questionId is provided, use it. Otherwise call without param to get latest.
                const url = questionId ? `/api/leaderboard?questionId=${questionId}` : '/api/leaderboard';
                const resSession = await fetch(url);
                const dataSession = await resSession.json();
                if (dataSession.scores) {
                    setScores(dataSession.scores);
                }

                // Fetch Global Leaderboard
                const resGlobal = await fetch(`/api/leaderboard?type=global`);
                const dataGlobal = await resGlobal.json();
                if (dataGlobal.scores) {
                    setGlobalScores(dataGlobal.scores);
                }
            } catch (error) {
                console.error("Failed to fetch leaderboards", error);
            } finally {
                setLoading(false);
            }
        };

        fetchLeaderboards();
    }, [questionId]);

    if (loading) return <div className="text-center text-slate-400 font-pixel text-xs">MEMUAT SKOR...</div>;

    const renderScoreList = (list: Score[], isGlobal: boolean = false) => (
        <div className="divide-y-2 divide-gray-700">
            {list.length === 0 ? (
                <div className="p-4 text-center text-gray-400 font-retro text-sm">BELUM ADA SKOR</div>
            ) : (
                list.map((score, index) => (
                    <div key={score.id} className="p-3 flex items-center justify-between hover:bg-gray-800 transition-colors">
                        <div className="flex items-center gap-4">
                            <div className={`w-6 h-6 flex items-center justify-center font-bold font-pixel text-xs ${index === 0 ? 'text-yellow-400' :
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
                                <div>
                                    <div className="font-bold text-white font-retro text-sm uppercase tracking-wider">{score.user.name || 'TIDAK DIKENAL'}</div>
                                    {isGlobal && score.questionSet && (
                                        <div className="text-[10px] text-gray-400 font-pixel uppercase">{score.questionSet.category}</div>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="font-bold text-green-400 font-pixel text-xs">{score.totalScore} PTS</div>
                            <div className="text-[10px] text-gray-500 font-mono">{score.timeTaken}s</div>
                        </div>
                    </div>
                ))
            )}
        </div>
    );

    return (
        <div className="space-y-8">
            {/* Session Leaderboard */}
            <div className="bg-retro-dark pixel-border overflow-hidden">
                <div className="p-4 bg-black border-b-4 border-white flex items-center justify-center gap-2">
                    <Trophy className="w-4 h-4 text-yellow-400" />
                    <h3 className="font-bold text-white font-pixel text-center text-yellow-400 tracking-widest text-xs">PERINGKAT SESI INI</h3>
                </div>
                {renderScoreList(scores)}
            </div>

            {/* Global Leaderboard */}
            <div className="bg-retro-dark pixel-border overflow-hidden">
                <div className="p-4 bg-blue-900 border-b-4 border-white flex items-center justify-center gap-2">
                    <Globe className="w-4 h-4 text-blue-200" />
                    <h3 className="font-bold text-white font-pixel text-center text-blue-200 tracking-widest text-xs">PERINGKAT GLOBAL</h3>
                </div>
                {renderScoreList(globalScores, true)}
            </div>
        </div>
    );
}
