"use client";

import { signOut, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Leaderboard from "@/components/Leaderboard";
import Link from "next/link";
import { ArrowLeft, Clock, Trophy, LayoutGrid, MapPin, Globe, Activity, Clapperboard, Star, BookOpen, Landmark, Smartphone } from "lucide-react";


interface QuestionStatus {
    questionSet?: {
        id: string;
        category: string;
        activeAt: string;
        expiresAt: string;
    };
    played: boolean;
    score?: {
        totalScore: number;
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
        return <div className="min-h-screen bg-retro-dark flex items-center justify-center text-white font-pixel text-xs">MEMUAT...</div>;
    }

    if (!session) return null;

    return (
        <div className="min-h-screen bg-retro-dark p-4 md:p-8 font-retro">
            <div className="max-w-6xl mx-auto">
                <div className="mb-8 flex items-center justify-between">
                    <Link href="/" className="text-gray-400 hover:text-white flex items-center gap-2 transition-colors font-pixel text-xs">
                        <ArrowLeft className="w-4 h-4" />
                        KEMBALI
                    </Link>
                    <div className="flex items-center gap-4">
                        <div className="text-right">
                            <div className="text-md text-yellow-400 font-pixel">{session.user?.name}</div>
                            <button className="font-bold text-white text-sm uppercase hover:text-blue-300 cursor-pointer" onClick={() => signOut()}>
                                Keluar
                            </button>

                        </div>
                        {session.user?.image && (
                            <img src={session.user.image} alt="Profile" className="w-10 h-10 border-2 border-white" />
                        )}
                    </div>
                </div>

                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Left Column: Action Area */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* Hourly Challenge Section */}
                        <div className="bg-blue-900 p-8 pixel-border relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-20">
                                <Trophy className="w-32 h-32 text-white" />
                            </div>

                            <h1 className="text-2xl font-bold text-white mb-2 font-pixel tracking-tighter text-yellow-400 drop-shadow-md">TANTANGAN PER JAM</h1>
                            <p className="text-blue-200 mb-6 text-lg">SELESAIKAN 5 SOAL. BERSAING SECARA GLOBAL!</p>

                            {questionStatus?.questionSet && !questionStatus.played ? (
                                <div>
                                    <div className="bg-black/30 p-4 border-2 border-white/20 mb-6">
                                        <div className="flex items-center gap-2 text-yellow-400 mb-2 font-pixel text-xs animate-pulse">
                                            <Clock className="w-4 h-4" />
                                            <span>SEDANG AKTIF</span>
                                        </div>
                                        <h2 className="text-2xl font-bold text-white font-pixel uppercase">{questionStatus.questionSet.category}</h2>
                                        <p className="text-blue-200 text-sm font-pixel mt-2">5 SOAL • 5 MENIT</p>
                                    </div>

                                    <Link
                                        href="/solo/play"
                                        className="w-full bg-pixel-green hover:bg-green-500 text-white font-bold py-4 px-6 pixel-btn flex items-center justify-center gap-2 font-pixel text-sm"
                                    >
                                        MAIN PERINGKAT
                                    </Link>
                                </div>
                            ) : questionStatus?.played ? (
                                <div>
                                    <div className="bg-green-900/50 p-6 border-2 border-green-500 mb-6 text-center">
                                        <div className="text-green-400 font-bold mb-1 font-pixel text-xs">SESI SELESAI!</div>
                                        <div className="text-5xl font-bold text-white mb-2 font-pixel">{questionStatus.score?.totalScore} PTS</div>
                                        <div className="text-sm text-green-300 font-pixel">{questionStatus.score?.timeTaken}s</div>
                                    </div>
                                    <p className="text-gray-400 text-center font-pixel text-xs animate-pulse">TANTANGAN BERIKUTNYA MEMUAT...</p>
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <p className="text-gray-400 mb-2 font-pixel text-xs">TIDAK ADA MISI AKTIF</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column: Leaderboard */}
                    <div>
                        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2 font-pixel text-yellow-400">
                            <Trophy className="w-5 h-5" />
                            PAPAN PERINGKAT
                        </h2>
                        <Leaderboard />
                    </div>
                </div>
            </div>
        </div>
    );
}
