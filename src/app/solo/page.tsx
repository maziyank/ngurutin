"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Leaderboard from "@/components/Leaderboard";
import Link from "next/link";
import { ArrowLeft, Clock, Trophy, LayoutGrid, MapPin, Globe, Activity, Clapperboard, Star, BookOpen, Landmark, Smartphone } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";

interface QuestionStatus {
    question?: {
        id: string;
        dbId: string;
        category: string;
        question: string;
        activeAt: string;
        expiresAt: string;
    };
    played: boolean;
    score?: {
        score: number;
        timeTaken: number;
    };
    message?: string;
}

export default function SoloPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [questionStatus, setQuestionStatus] = useState<QuestionStatus | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
        }
    }, [status, router]);

    useEffect(() => {
        const fetchStatus = async () => {
            try {
                const res = await fetch("/api/solo/question");
                if (res.ok) {
                    const data = await res.json();
                    setQuestionStatus(data);
                } else {
                    const data = await res.json();
                    setQuestionStatus({ played: false, message: data.message });
                }
            } catch (error) {
                console.error("Failed to fetch question status", error);
            } finally {
                setLoading(false);
            }
        };

        if (session) {
            fetchStatus();
        }
    }, [session]);

    const getCategoryIcon = (iconName: string, size: number = 24) => {
        switch (iconName) {
            case 'Clapperboard': return <Clapperboard size={size} />;
            case 'Trophy': return <Trophy size={size} />;
            case 'Star': return <Star size={size} />;
            case 'Globe': return <Globe size={size} />;
            case 'Smartphone': return <Smartphone size={size} />;
            case 'MapPin': return <MapPin size={size} />;
            case 'Landmark': return <Landmark size={size} />;
            case 'BookOpen': return <BookOpen size={size} />;
            case 'Activity': return <Activity size={size} />;
            default: return <LayoutGrid size={size} />;
        }
    };

    if (status === "loading" || loading) {
        return <div className="min-h-screen bg-retro-dark flex items-center justify-center text-white font-pixel text-xs">LOADING...</div>;
    }

    if (!session) return null;

    return (
        <div className="min-h-screen bg-retro-dark p-4 md:p-8 font-retro">
            <div className="max-w-6xl mx-auto">
                <div className="mb-8 flex items-center justify-between">
                    <Link href="/" className="text-gray-400 hover:text-white flex items-center gap-2 transition-colors font-pixel text-xs">
                        <ArrowLeft className="w-4 h-4" />
                        BACK TO HOME
                    </Link>
                    <div className="flex items-center gap-4">
                        <div className="text-right">
                            <div className="text-xs text-gray-400 font-pixel">PLAYER 1</div>
                            <div className="font-bold text-white text-xl uppercase">{session.user?.name}</div>
                        </div>
                        {session.user?.image && (
                            <img src={session.user.image} alt="Profile" className="w-10 h-10 border-2 border-white" />
                        )}
                    </div>
                </div>

                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Left Column: Action Area & Categories */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* Hourly Challenge Section */}
                        <div className="bg-blue-900 p-8 pixel-border relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-20">
                                <Trophy className="w-32 h-32 text-white" />
                            </div>

                            <h1 className="text-2xl font-bold text-white mb-2 font-pixel tracking-tighter text-yellow-400 drop-shadow-md">HOURLY CHALLENGE</h1>
                            <p className="text-blue-200 mb-6 text-lg">COMPETE GLOBALLY ON THE HOURLY QUESTION.</p>

                            {questionStatus?.question && !questionStatus.played ? (
                                <div>
                                    <div className="bg-black/30 p-4 border-2 border-white/20 mb-6">
                                        <div className="flex items-center gap-2 text-yellow-400 mb-2 font-pixel text-xs animate-pulse">
                                            <Clock className="w-4 h-4" />
                                            <span>ACTIVE NOW</span>
                                        </div>
                                        <h2 className="text-2xl font-bold text-white font-pixel uppercase">{questionStatus.question.category}</h2>
                                    </div>

                                    <Link
                                        href="/solo/play"
                                        className="w-full bg-pixel-green hover:bg-green-500 text-white font-bold py-4 px-6 pixel-btn flex items-center justify-center gap-2 font-pixel text-sm"
                                    >
                                        PLAY RANKED
                                    </Link>
                                </div>
                            ) : questionStatus?.played ? (
                                <div>
                                    <div className="bg-green-900/50 p-6 border-2 border-green-500 mb-6 text-center">
                                        <div className="text-green-400 font-bold mb-1 font-pixel text-xs">STAGE CLEARED!</div>
                                        <div className="text-5xl font-bold text-white mb-2 font-pixel">{questionStatus.score?.score} PTS</div>
                                    </div>
                                    <p className="text-gray-400 text-center font-pixel text-xs animate-pulse">NEXT CHALLENGE LOADING...</p>
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <p className="text-gray-400 mb-2 font-pixel text-xs">NO ACTIVE QUEST</p>
                                </div>
                            )}
                        </div>

                        {/* Free Play / Practice Section */}
                        <div>
                            <h2 className="text-xl font-bold text-white mb-4 font-pixel text-yellow-400 flex items-center gap-2">
                                <LayoutGrid className="w-5 h-5" />
                                SELECT TOPIC (FREE PLAY)
                            </h2>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                {CATEGORIES.map((cat) => (
                                    <Link
                                        key={cat.id}
                                        href={`/solo/play?category=${cat.id}`}
                                        className="bg-yellow-400 p-4 pixel-border hover:bg-gray-100 transition-all group relative overflow-hidden"
                                    >
                                        <div className={`absolute top-0 right-0 w-16 h-16 transform translate-x-4 -translate-y-4 rotate-12 opacity-10 ${cat.color}`}></div>
                                        <div className="flex flex-col items-center text-center">
                                            <div className={`mb-3 p-2 border-2 border-black ${cat.color} text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]`}>
                                                {getCategoryIcon(cat.iconName, 24)}
                                            </div>
                                            <h3 className="font-bold text-black font-pixel text-lg mb-1">{cat.label}</h3>
                                            <p className="text-gray-500 text-md font-retro uppercase">{cat.description}</p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Leaderboard */}
                    <div>
                        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2 font-pixel text-yellow-400">
                            <Trophy className="w-5 h-5" />
                            LEADERBOARD
                        </h2>
                        {questionStatus?.question ? (
                            <Leaderboard questionId={questionStatus.question.dbId} />
                        ) : (
                            <div className="bg-retro-dark pixel-border p-8 text-center text-gray-500 font-pixel text-xs">
                                LEADERBOARD UNAVAILABLE
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
