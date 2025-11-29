"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { SortableItem } from "@/components/SortableItem";
import { Button } from "@/components/Button";
import { GameMusic } from "@/components/GameMusic";
import { SurveyItem } from "@/types";
import { Clock, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function SoloPlayPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [questionData, setQuestionData] = useState<any>(null);
    const [userOrder, setUserOrder] = useState<SurveyItem[]>([]);
    const [timeLeft, setTimeLeft] = useState(60);
    const [submitting, setSubmitting] = useState(false);
    const [showResult, setShowResult] = useState(false);
    const [resultData, setResultData] = useState<any>(null);

    const dragItem = useRef<number | null>(null);
    const dragOverItem = useRef<number | null>(null);

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
        }
    }, [status, router]);

    useEffect(() => {
        const fetchQuestion = async () => {
            try {
                // Check for category param
                const urlParams = new URLSearchParams(window.location.search);
                const categoryParam = urlParams.get('category');

                if (categoryParam) {
                    // Free Play Mode: Generate question on the fly
                    const res = await fetch('/api/question', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ category: categoryParam })
                    });
                    const data = await res.json();

                    if (data.question) {
                        // Transform API response to match expected format
                        // The /api/question returns { question: "...", items: [...] }
                        // We need to adapt it if necessary.
                        // Actually, /api/question returns the question object directly or inside a wrapper?
                        // Let's check /api/question response format.
                        // It returns { question: string, items: SurveyItem[], context: string, category: string }
                        // We need to add a fake dbId for submission or handle it differently.
                        // For Free Play, maybe we don't submit to the main leaderboard?
                        // Or we submit with a special flag?
                        // For now, let's just play without submission or submit to a "practice" endpoint?
                        // The current submit endpoint expects a questionId (dbId).
                        // If we generate on the fly, we don't have a dbId unless we save it.
                        // Let's assume for now we just play and maybe show score locally.

                        setQuestionData({
                            ...data,
                            dbId: 'practice-' + Date.now(), // Temporary ID
                            isPractice: true
                        });

                        // Shuffle items for the user
                        const shuffled = [...data.items].sort(() => Math.random() - 0.5);
                        setUserOrder(shuffled);
                    }
                } else {
                    // Ranked Mode: Fetch active hourly question
                    const res = await fetch("/api/solo/question");
                    const data = await res.json();

                    if (data.played) {
                        router.push("/solo");
                        return;
                    }

                    if (data.question) {
                        setQuestionData(data.question);
                        // Shuffle items for the user
                        const shuffled = [...data.question.items].sort(() => Math.random() - 0.5);
                        setUserOrder(shuffled);
                    } else {
                        // No active question
                        router.push("/solo");
                    }
                }
            } catch (error) {
                console.error("Failed to fetch question", error);
            } finally {
                setLoading(false);
            }
        };

        if (session) {
            fetchQuestion();
        }
    }, [session, router]);

    // Timer
    useEffect(() => {
        if (!loading && timeLeft > 0 && !submitting) {
            const timer = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        handleSubmit(true);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
            return () => clearInterval(timer);
        }
    }, [loading, timeLeft, submitting]);

    const handleMove = (index: number, direction: 'up' | 'down') => {
        const newOrder = [...userOrder];
        const newIndex = direction === 'up' ? index - 1 : index + 1;
        if (newIndex >= 0 && newIndex < newOrder.length) {
            [newOrder[index], newOrder[newIndex]] = [newOrder[newIndex], newOrder[index]];
            setUserOrder(newOrder);
        }
    };

    const handleDragStart = (e: React.DragEvent<HTMLDivElement>, index: number) => {
        dragItem.current = index;
    };

    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>, index: number) => {
        if (dragItem.current === null || dragItem.current === index) return;
        const newOrder = [...userOrder];
        const draggedItem = newOrder[dragItem.current];
        newOrder.splice(dragItem.current, 1);
        newOrder.splice(index, 0, draggedItem);
        setUserOrder(newOrder);
        dragItem.current = index;
    };

    const handleDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
        dragItem.current = null;
        dragOverItem.current = null;
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
    };

    const handleSubmit = async (autoSubmit = false) => {
        if (submitting || !questionData) return;
        setSubmitting(true);

        const correctOrder = questionData.items;

        let correctPositions = 0;
        userOrder.forEach((item, index) => {
            if (item.id === correctOrder[index].id) {
                correctPositions++;
            }
        });

        const accuracy = Math.round((correctPositions / correctOrder.length) * 100);
        const isPerfect = accuracy === 100;
        const pointsGained = (correctPositions * 10) + (isPerfect ? 50 : 0);
        const timeTaken = 60 - timeLeft;

        // Prepare result data
        const result = {
            userOrder,
            correctOrder,
            correctPositions,
            totalItems: correctOrder.length,
            accuracy,
            isPerfect,
            pointsGained,
            timeTaken,
            isPractice: questionData.isPractice
        };

        setResultData(result);
        setShowResult(true);

        // Submit to backend if not practice mode
        if (!questionData.isPractice) {
            try {
                await fetch("/api/solo/submit", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        questionId: questionData.dbId,
                        score: pointsGained,
                        timeTaken: timeTaken
                    }),
                });
            } catch (error) {
                console.error("Failed to submit score", error);
            }
        }

        setSubmitting(false);
    };

    if (loading || !questionData) {
        return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white text-xl">Loading...</div>;
    }

    return (
        <div className="min-h-screen bg-retro-dark p-4 md:p-8 font-retro">
            {/* Retro BGM Music */}
            <GameMusic autoPlay={true} />

            <div className="max-w-2xl mx-auto">
                {showResult && resultData ? (
                    // Result Screen
                    <>
                        <div className="mb-6 flex items-center justify-between">
                            <Link href="/solo" className="text-gray-400 hover:text-white flex items-center gap-2 transition-colors font-pixel text-xs">
                                <ArrowLeft className="w-4 h-4" />
                                BACK TO MENU
                            </Link>
                        </div>

                        {/* Score Summary */}
                        <div className="bg-gradient-to-br from-indigo-900 to-purple-900 p-8 mb-6 pixel-border relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-400 opacity-10 rounded-full -mr-16 -mt-16"></div>

                            <div className="text-center relative z-10">
                                <div className="text-yellow-400 font-pixel text-xs mb-2 animate-pulse">
                                    {resultData.isPerfect ? '★ PERFECT SCORE! ★' : resultData.isPractice ? 'PRACTICE MODE' : 'GAME COMPLETE'}
                                </div>
                                <div className="text-6xl font-bold text-white mb-4 font-pixel">
                                    {resultData.pointsGained} PTS
                                </div>

                                {/* Statistics Grid */}
                                <div className="grid grid-cols-3 gap-4 mt-6">
                                    <div className="bg-black/30 p-4 pixel-border">
                                        <div className="text-gray-400 text-xs font-pixel mb-1">ACCURACY</div>
                                        <div className="text-2xl font-bold text-white font-pixel">{resultData.accuracy}%</div>
                                    </div>
                                    <div className="bg-black/30 p-4 pixel-border">
                                        <div className="text-gray-400 text-xs font-pixel mb-1">TIME</div>
                                        <div className="text-2xl font-bold text-white font-pixel">{resultData.timeTaken}s</div>
                                    </div>
                                    <div className="bg-black/30 p-4 pixel-border">
                                        <div className="text-gray-400 text-xs font-pixel mb-1">CORRECT</div>
                                        <div className="text-2xl font-bold text-white font-pixel">{resultData.correctPositions}/{resultData.totalItems}</div>
                                    </div>
                                </div>

                                {/* Score Breakdown */}
                                <div className="mt-6 bg-black/30 p-4 pixel-border text-left">
                                    <div className="text-yellow-400 font-pixel text-xs mb-3">SCORE BREAKDOWN</div>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex justify-between text-white">
                                            <span className="font-pixel text-xs">Correct Positions ({resultData.correctPositions} × 10)</span>
                                            <span className="font-pixel text-xs">{resultData.correctPositions * 10} pts</span>
                                        </div>
                                        {resultData.isPerfect && (
                                            <div className="flex justify-between text-yellow-400">
                                                <span className="font-pixel text-xs">Perfect Bonus</span>
                                                <span className="font-pixel text-xs">+50 pts</span>
                                            </div>
                                        )}
                                        <div className="border-t border-gray-600 pt-2 flex justify-between text-white font-bold">
                                            <span className="font-pixel text-xs">TOTAL</span>
                                            <span className="font-pixel text-xs">{resultData.pointsGained} pts</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Question Info */}
                        <div className="bg-white p-6 mb-6 pixel-border relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-2 h-full bg-pixel-blue"></div>
                            <div className="flex items-center gap-2 mb-2 text-pixel-blue font-bold text-xs tracking-wide uppercase font-pixel">
                                {questionData.category}
                            </div>
                            <h2 className="text-3xl font-bold text-black mb-2 font-retro uppercase">{questionData.question}</h2>
                            <p className="text-gray-500 text-lg italic">{questionData.context}</p>
                        </div>

                        {/* Results with Correct Answers */}
                        <div className="mb-6">
                            <h3 className="text-yellow-400 font-pixel text-sm mb-4">YOUR ANSWERS:</h3>
                            {resultData.userOrder.map((item: SurveyItem, index: number) => {
                                const correctIndex = resultData.correctOrder.findIndex((ci: SurveyItem) => ci.id === item.id);
                                return (
                                    <SortableItem
                                        key={item.id}
                                        item={item}
                                        index={index}
                                        totalItems={resultData.userOrder.length}
                                        onMoveUp={() => { }}
                                        onMoveDown={() => { }}
                                        onDragStart={() => { }}
                                        onDragEnter={() => { }}
                                        onDragEnd={() => { }}
                                        onDragOver={() => { }}
                                        isResultMode={true}
                                        correctIndex={correctIndex}
                                    />
                                );
                            })}
                        </div>

                        {/* Back Button */}
                        <Button
                            onClick={() => router.push("/solo")}
                            className="w-full py-4 text-lg bg-pixel-green hover:bg-green-500 text-white font-bold pixel-btn shadow-none font-pixel"
                        >
                            CONTINUE
                        </Button>
                    </>
                ) : (
                    // Game Screen
                    <>
                        <div className="mb-6 flex items-center justify-between">
                            <Link href="/solo" className="text-gray-400 hover:text-white flex items-center gap-2 transition-colors font-pixel text-xs">
                                <ArrowLeft className="w-4 h-4" />
                                QUIT GAME
                            </Link>
                            <div className={`flex items-center gap-2 font-pixel font-bold text-xl ${timeLeft < 10 ? 'text-red-500 animate-pulse' : 'text-yellow-400'}`}>
                                <Clock size={20} />
                                00:{timeLeft.toString().padStart(2, '0')}
                            </div>
                        </div>

                        <div className="bg-white p-6 mb-6 pixel-border relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-2 h-full bg-pixel-blue"></div>
                            <div className="flex items-center gap-2 mb-2 text-pixel-blue font-bold text-xs tracking-wide uppercase font-pixel">
                                {questionData.category}
                            </div>
                            <h2 className="text-3xl font-bold text-black mb-2 font-retro uppercase">{questionData.question}</h2>
                            <p className="text-gray-500 text-lg italic">{questionData.context}</p>
                        </div>

                        <div className="mb-8">
                            {userOrder.map((item, index) => (
                                <SortableItem
                                    key={item.id}
                                    item={item}
                                    index={index}
                                    totalItems={userOrder.length}
                                    onMoveUp={() => handleMove(index, 'up')}
                                    onMoveDown={() => handleMove(index, 'down')}
                                    onDragStart={handleDragStart}
                                    onDragEnter={handleDragEnter}
                                    onDragEnd={handleDragEnd}
                                    onDragOver={handleDragOver}
                                />
                            ))}
                        </div>

                        <Button
                            onClick={() => handleSubmit(false)}
                            className="w-full py-4 text-lg bg-pixel-blue hover:bg-indigo-600 text-white font-bold pixel-btn shadow-none font-pixel"
                            disabled={submitting}
                        >
                            {submitting ? 'SUBMITTING...' : 'SUBMIT ANSWER'}
                        </Button>
                    </>
                )}
            </div>
        </div>
    );
}
