"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { SortableItem } from "@/components/SortableItem";
import { Button } from "@/components/Button";
import { GameMusic } from "@/components/GameMusic";
import { SurveyItem } from "@/types";
import { Clock, ArrowLeft, ChevronRight, Trophy } from "lucide-react";
import Link from "next/link";

export default function SoloPlayPage() {
    const { data: session, status } = useSession();
    const router = useRouter();

    // QuestionSet state
    const [loading, setLoading] = useState(true);
    const [questionSet, setQuestionSet] = useState<any>(null);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [userOrder, setUserOrder] = useState<SurveyItem[]>([]);
    const [questionScores, setQuestionScores] = useState<number[]>([]);
    const [showQuestionResult, setShowQuestionResult] = useState(false);
    const [currentQuestionScore, setCurrentQuestionScore] = useState(0);
    const [timeLeft, setTimeLeft] = useState(300); // 5 minutes total
    const [submitting, setSubmitting] = useState(false);
    const [sessionComplete, setSessionComplete] = useState(false);

    const dragItem = useRef<number | null>(null);
    const dragOverItem = useRef<number | null>(null);

    // Auth check
    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
        }
    }, [status, router]);

    // Fetch QuestionSet
    useEffect(() => {
        const fetchQuestionSet = async () => {
            try {
                const res = await fetch("/api/solo/question");
                const data = await res.json();

                if (data.played) {
                    router.push("/solo");
                    return;
                }

                if (data.questionSet) {
                    setQuestionSet(data.questionSet);

                    // Initialize with first question shuffled
                    const firstQuestion = data.questionSet.questions[0];
                    const shuffled = [...firstQuestion.items].sort(() => Math.random() - 0.5).map((item, index) => ({
                        ...item,
                        initialIndex: index,
                    }));
                    setUserOrder(shuffled);
                } else {
                    router.push("/solo");
                }
            } catch (error) {
                console.error("Failed to fetch question set", error);
                router.push("/solo");
            } finally {
                setLoading(false);
            }
        };

        if (session) {
            fetchQuestionSet();
        }
    }, [session, router]);

    // Timer
    useEffect(() => {
        if (!loading && timeLeft > 0 && !submitting && !sessionComplete) {
            const timer = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        handleSessionEnd();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
            return () => clearInterval(timer);
        }
    }, [loading, timeLeft, submitting, sessionComplete]);

    // Drag handlers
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

    // Submit current question
    const handleSubmitQuestion = () => {
        if (submitting || !questionSet) return;
        setSubmitting(true);

        const currentQuestion = questionSet.questions[currentQuestionIndex];
        const correctOrder = currentQuestion.items;

        let correctPositions = 0;
        userOrder.forEach((item, index) => {
            if (item.id === correctOrder[index].id) {
                correctPositions++;
            }
        });

        const accuracy = Math.round((correctPositions / correctOrder.length) * 100);
        const isPerfect = accuracy === 100;
        const points = (correctPositions * 10) + (isPerfect ? 50 : 0);

        setCurrentQuestionScore(points);
        setQuestionScores([...questionScores, points]);
        setShowQuestionResult(true);
        setSubmitting(false);
    };

    // Move to next question
    const handleNextQuestion = () => {
        if (currentQuestionIndex < 4) {
            const nextIndex = currentQuestionIndex + 1;
            const nextQuestion = questionSet.questions[nextIndex];
            const shuffled = [...nextQuestion.items].sort(() => Math.random() - 0.5).map((item, index) => ({
                ...item,
                initialIndex: index,
            }));

            setUserOrder(shuffled);
            setCurrentQuestionIndex(nextIndex);
            setShowQuestionResult(false);
        } else {
            // Last question, end session
            handleSessionEnd();
        }
    };

    // End session and submit total score
    const handleSessionEnd = async () => {
        if (!questionSet) return;
        setSessionComplete(true);

        const totalScore = questionScores.reduce((sum, score) => sum + score, 0);
        const timeTaken = 300 - timeLeft;

        // Submit to backend
        try {
            await fetch("/api/solo/submit", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    questionSetId: questionSet.id,
                    totalScore: totalScore,
                    timeTaken: timeTaken,
                    category: questionSet.category
                }),
            });
        } catch (error) {
            console.error("Failed to submit score", error);
        }
    };

    if (loading || !questionSet) {
        return (
            <div className="min-h-screen bg-retro-dark flex items-center justify-center text-white font-pixel text-xs">
                <>
                    <span className="animate-spin mr-2 animate-bounce">⏳</span>
                    MEMUAT...
                </>
            </div>
        );
    }

    const currentQuestion = questionSet.questions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / 5) * 100;
    const totalScore = questionScores.reduce((sum, score) => sum + score, 0);

    return (
        <div className="min-h-screen bg-retro-dark p-4 md:p-8 font-retro">
            <GameMusic autoPlay={!sessionComplete} />

            <div className="max-w-2xl mx-auto">
                {sessionComplete ? (
                    // Final Session Result Screen
                    <>
                        <div className="mb-6 flex items-center justify-between">
                            <Link href="/solo" className="text-gray-400 hover:text-white flex items-center gap-2 transition-colors font-pixel text-xs">
                                <ArrowLeft className="w-4 h-4" />
                                KEMBALI KE MENU
                            </Link>
                        </div>

                        <div className="bg-gradient-to-br from-indigo-900 to-purple-900 p-8 mb-6 pixel-border relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-400 opacity-10 rounded-full -mr-16 -mt-16"></div>

                            <div className="text-center relative z-10">
                                <div className="text-yellow-400 font-pixel text-xs mb-2 animate-pulse uppercase">
                                    SESI SELESAI!
                                </div>
                                <div className="text-6xl font-bold text-white mb-4 font-pixel">
                                    {totalScore} PTS
                                </div>

                                <div className="grid grid-cols-3 gap-4 mt-6">
                                    <div className="bg-black/30 p-4 pixel-border">
                                        <div className="text-gray-400 text-xs font-pixel mb-1">KATEGORI</div>
                                        <div className="text-lg font-bold text-white font-pixel uppercase">{questionSet.category}</div>
                                    </div>
                                    <div className="bg-black/30 p-4 pixel-border">
                                        <div className="text-gray-400 text-xs font-pixel mb-1">WAKTU</div>
                                        <div className="text-2xl font-bold text-white font-pixel">{300 - timeLeft}s</div>
                                    </div>
                                    <div className="bg-black/30 p-4 pixel-border">
                                        <div className="text-gray-400 text-xs font-pixel mb-1">SOAL</div>
                                        <div className="text-2xl font-bold text-white font-pixel">5/5</div>
                                    </div>
                                </div>

                                <div className="mt-6 bg-black/30 p-4 pixel-border text-left">
                                    <div className="text-yellow-400 font-pixel text-xs mb-3">RINCIAN SKOR</div>
                                    <div className="space-y-2 text-sm">
                                        {questionScores.map((score: number, index: number) => (
                                            <div key={index} className="flex justify-between text-white">
                                                <span className="font-pixel text-xs">Soal {index + 1}</span>
                                                <span className="font-pixel text-xs">{score} pts</span>
                                            </div>
                                        ))}
                                        <div className="border-t border-gray-600 pt-2 flex justify-between text-white font-bold">
                                            <span className="font-pixel text-xs">TOTAL</span>
                                            <span className="font-pixel text-xs">{totalScore} pts</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <Button
                            onClick={() => router.push("/solo")}
                            className="w-full py-4 text-lg bg-pixel-green hover:bg-green-500 text-white font-bold pixel-btn shadow-none font-pixel"
                        >
                            LANJUT
                        </Button>
                    </>
                ) : showQuestionResult ? (
                    // Question Result Screen
                    <>
                        <div className="mb-6 flex items-center justify-between">
                            <div className="text-yellow-400 font-pixel text-xs">
                                SOAL {currentQuestionIndex + 1}/5
                            </div>
                            <div className="text-gray-400 font-pixel text-xs">
                                TOTAL: {totalScore} PTS
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-green-900 to-teal-900 p-8 mb-6 pixel-border text-center">
                            <div className="text-green-400 font-pixel text-xs mb-2 uppercase">
                                {currentQuestionScore >= 50 ? 'SEMPURNA!' : 'SELESAI'}
                            </div>
                            <div className="text-5xl font-bold text-white mb-2 font-pixel">
                                +{currentQuestionScore} PTS
                            </div>
                            <div className="text-sm text-green-300 font-pixel">
                                Total: {totalScore} pts
                            </div>
                        </div>

                        <div className="bg-white p-6 mb-6 pixel-border">
                            <h3 className="font-bold text-black mb-4 font-pixel text-xs uppercase">URUTAN BENAR:</h3>
                            <div className="space-y-2">
                                {currentQuestion.items.map((item: any, index: number) => {
                                    const userIndex = userOrder.findIndex(u => u.id === item.id);
                                    const isCorrect = userIndex === index;

                                    return (
                                        <SortableItem
                                            key={item.id}
                                            item={item}
                                            index={index}
                                            initialIndex={index}
                                            totalItems={currentQuestion.items.length}
                                            onMoveUp={() => { }}
                                            onMoveDown={() => { }}
                                            onDragStart={() => { }}
                                            onDragEnter={() => { }}
                                            onDragEnd={() => { }}
                                            onDragOver={() => { }}
                                            isResultMode={true}
                                            correctIndex={isCorrect ? index : userIndex}
                                        />
                                    );
                                })}
                            </div>
                        </div>

                        <Button
                            onClick={handleNextQuestion}
                            className="w-full py-4 text-lg bg-pixel-blue hover:bg-indigo-600 text-white font-bold pixel-btn shadow-none font-pixel"
                        >
                            {currentQuestionIndex < 4 ? 'SOAL BERIKUTNYA' : 'LIHAT HASIL'} <ChevronRight size={20} className="inline" />
                        </Button>
                    </>
                ) : (
                    // Game Screen
                    <>
                        <div className="mb-6 flex items-center justify-between">
                            <Link href="/solo" className="text-gray-400 hover:text-white flex items-center gap-2 transition-colors font-pixel text-xs">
                                <ArrowLeft className="w-4 h-4" />
                                KELUAR GAME
                            </Link>
                            <div className={`flex items-center gap-2 font-pixel font-bold text-xl ${timeLeft < 30 ? 'text-red-500 animate-pulse' : 'text-yellow-400'}`}>
                                <Clock size={20} />
                                {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                            </div>
                        </div>

                        <div className="mb-6">
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-yellow-400 font-pixel text-xs">SOAL {currentQuestionIndex + 1}/5</span>
                                <span className="text-gray-400 font-pixel text-xs">SKOR: {totalScore} PTS</span>
                            </div>
                            <div className="w-full h-3 bg-gray-800 pixel-border">
                                <div
                                    className="h-full bg-pixel-green transition-all duration-300"
                                    style={{ width: `${progress}%` }}
                                ></div>
                            </div>
                        </div>

                        <div className="bg-white p-6 mb-6 pixel-border relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-2 h-full bg-pixel-blue"></div>
                            <div className="flex items-center gap-2 mb-2 text-pixel-blue font-bold text-xs tracking-wide uppercase font-pixel">
                                {questionSet.category}
                            </div>
                            <h2 className="text-3xl font-bold text-black mb-2 font-retro uppercase">{currentQuestion.question}</h2>
                            <p className="text-gray-500 text-lg italic">{currentQuestion.context}</p>
                        </div>

                        <div className="mb-8">
                            {userOrder.map((item, index) => (
                                <SortableItem
                                    key={item.id}
                                    item={item}
                                    index={index}
                                    initialIndex={index}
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
                            onClick={handleSubmitQuestion}
                            disabled={submitting}
                            className="w-full py-4 text-lg bg-pixel-green hover:bg-green-500 text-white font-bold pixel-btn shadow-none font-pixel"
                        >
                            {submitting ? 'MENGIRIM...' : 'KIRIM JAWABAN'}
                        </Button>
                    </>
                )}
            </div>
        </div>
    );
}
