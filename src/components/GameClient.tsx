'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSession, signIn, signOut } from "next-auth/react";
import { fetchSurveyQuestion } from '@/services/geminiService';
import { socketService } from '@/services/socketService';
import {
    SurveyQuestion, SurveyItem, GameState, ScoreBoard, CategoryId, Category, LeaderboardEntry,
    MPRoom, MPPlayer
} from '@/types';
import { Button } from './Button';
import { SortableItem } from './SortableItem';
import { ResultChart } from './ResultChart';
import {
    Trophy, AlertTriangle, Award,
    Clapperboard, Globe, Smartphone, Star, LayoutGrid, ArrowLeft,
    MapPin, Landmark, BookOpen, Activity, Users, Clock, Play, Copy, Hourglass,
    PencilLineIcon
} from 'lucide-react';

import { CATEGORIES } from '@/lib/constants';


const INITIAL_LEADERBOARD: LeaderboardEntry[] = [
    { id: 'bot1', name: 'Budi Stats', score: 1200, isUser: false },
    { id: 'bot2', name: 'Siti Data', score: 950, isUser: false },
    { id: 'bot3', name: 'Andi Rank', score: 800, isUser: false },
    { id: 'bot4', name: 'Mega Mind', score: 650, isUser: false },
    { id: 'bot5', name: 'Quiz Master', score: 500, isUser: false },
];

const GAME_DURATION = 60;

const GameClient: React.FC = () => {
    const [gameState, setGameState] = useState<GameState>('START');
    const [questionData, setQuestionData] = useState<SurveyQuestion | null>(null);
    const [userOrder, setUserOrder] = useState<SurveyItem[]>([]);
    const [scoreBoard, setScoreBoard] = useState<ScoreBoard>({ correct: 0, total: 0, streak: 0, points: 0 });
    const [errorMsg, setErrorMsg] = useState<string>('');
    const [previousTopics, setPreviousTopics] = useState<string[]>([]);
    const [accuracy, setAccuracy] = useState<number>(0);
    const [selectedCategory, setSelectedCategory] = useState<CategoryId>('general');
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(INITIAL_LEADERBOARD);
    const [userName, setUserName] = useState<string>('Player 1');
    const [timeLeft, setTimeLeft] = useState<number>(GAME_DURATION);
    const [mpRoom, setMpRoom] = useState<MPRoom | null>(null);
    const [joinCodeInput, setJoinCodeInput] = useState('');

    const dragItem = useRef<number | null>(null);
    const dragOverItem = useRef<number | null>(null);

    // Connect to socket on mount
    useEffect(() => {
        socketService.connect();

        return () => {
            socketService.disconnect();
        };
    }, []);

    // Load username and points from local storage
    useEffect(() => {
        const savedName = localStorage.getItem('surveyRank_name');
        const savedPoints = localStorage.getItem('surveyRank_points');

        if (savedName) setUserName(savedName);
        if (savedPoints) {
            setScoreBoard(prev => ({ ...prev, points: parseInt(savedPoints, 10) }));
        }
    }, []);

    // Update leaderboard
    useEffect(() => {
        const userEntry: LeaderboardEntry = {
            id: 'user_me',
            name: userName + ' (Kamu)',
            score: scoreBoard.points,
            isUser: true
        };
        const cleanBoard = leaderboard.filter(p => !p.isUser);
        const newBoard = [...cleanBoard, userEntry].sort((a, b) => b.score - a.score).slice(0, 10);
        setLeaderboard(newBoard);
    }, [scoreBoard.points, userName]);

    // Socket listeners
    useEffect(() => {
        const handleRoomCreated = (room: MPRoom) => {
            setMpRoom(room);
            setGameState('MP_ROOM');
        };

        const handleRoomUpdated = (room: MPRoom) => {
            setMpRoom(room);
        };

        const handleGameStarted = (data: { room: MPRoom, question: SurveyQuestion }) => {
            setMpRoom(data.room);
            setQuestionData(data.question);
            const shuffled = [...data.question.items].sort(() => Math.random() - 0.5);
            setUserOrder(shuffled);
            setTimeLeft(GAME_DURATION);
            setGameState('MP_PLAYING');
        };

        const handleGameEnded = (room: MPRoom) => {
            setMpRoom(room);
            setGameState('MP_RESULT');
        };

        const handleError = (error: { message: string }) => {
            setErrorMsg(error.message);
            setGameState('ERROR');
        };

        socketService.on('room_created', handleRoomCreated);
        socketService.on('room_updated', handleRoomUpdated);
        socketService.on('game_started', handleGameStarted);
        socketService.on('game_ended', handleGameEnded);
        socketService.on('error', handleError);

        return () => {
            socketService.off('room_created', handleRoomCreated);
            socketService.off('room_updated', handleRoomUpdated);
            socketService.off('game_started', handleGameStarted);
            socketService.off('game_ended', handleGameEnded);
            socketService.off('error', handleError);
        };
    }, []);

    // Timer logic
    useEffect(() => {
        let timer: any;
        if ((gameState === 'PLAYING' || gameState === 'MP_PLAYING') && timeLeft > 0) {
            timer = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        handleSubmit(true);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(timer);
    }, [gameState, timeLeft]);

    // Game actions
    const loadQuestion = useCallback(async (categoryId: CategoryId) => {
        setGameState('LOADING');
        setSelectedCategory(categoryId);
        setErrorMsg('');
        try {
            const data = await fetchSurveyQuestion(categoryId, previousTopics);
            const shuffled = [...data.items].sort(() => Math.random() - 0.5);

            setQuestionData(data);
            setUserOrder(shuffled);
            setPreviousTopics(prev => [...prev, data.question]);
            setTimeLeft(GAME_DURATION);
            setGameState('PLAYING');
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : 'Unknown error');
            setGameState('ERROR');
        }
    }, [previousTopics]);

    const handleNextQuestion = () => {
        loadQuestion(selectedCategory);
    };

    const handleMove = (index: number, direction: 'up' | 'down') => {
        const newOrder = [...userOrder];
        const newIndex = direction === 'up' ? index - 1 : index + 1;
        if (newIndex >= 0 && newIndex < newOrder.length) {
            [newOrder[index], newOrder[newIndex]] = [newOrder[newIndex], newOrder[index]];
            setUserOrder(newOrder);
            if (gameState === 'MP_PLAYING') {
                socketService.updateProgress(Math.floor(Math.random() * 20));
            }
        }
    };

    const handleDragStart = (e: React.DragEvent<HTMLDivElement>, index: number) => {
        dragItem.current = index;
    };

    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>, index: number) => {
        if (dragItem.current === null || dragItem.current === index) return;

        // Reorder items in real-time as we drag over them
        const newOrder = [...userOrder];
        const draggedItem = newOrder[dragItem.current];

        // Remove the dragged item from its current position
        newOrder.splice(dragItem.current, 1);

        // Insert it at the new position
        newOrder.splice(index, 0, draggedItem);

        // Update the order
        setUserOrder(newOrder);

        // Update the drag item reference to the new position
        dragItem.current = index;

        // Update progress for multiplayer
        if (gameState === 'MP_PLAYING') {
            socketService.updateProgress(Math.floor(Math.random() * 20));
        }
    };

    const handleDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
        // Clean up refs
        dragItem.current = null;
        dragOverItem.current = null;
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
    };

    const handleSubmit = (autoSubmit = false) => {
        if (!questionData) return;

        const correctOrder = questionData.items;
        let correctPositions = 0;
        userOrder.forEach((item, index) => {
            if (item.id === correctOrder[index].id) {
                correctPositions++;
            }
        });

        const currentAccuracy = Math.round((correctPositions / correctOrder.length) * 100);
        setAccuracy(currentAccuracy);

        const pointsGained = (correctPositions * 10) + (currentAccuracy === 100 ? 50 : 0);

        if (gameState === 'MP_PLAYING') {
            socketService.submitScore(pointsGained);
        } else {
            setScoreBoard(prev => {
                const isPerfect = currentAccuracy === 100;
                const newPoints = prev.points + pointsGained;
                localStorage.setItem('surveyRank_points', newPoints.toString());
                return {
                    correct: prev.correct + (isPerfect ? 1 : 0),
                    total: prev.total + 1,
                    streak: isPerfect ? prev.streak + 1 : 0,
                    points: newPoints
                };
            });
            setGameState('RESULT');
        }
    };

    // Multiplayer actions
    const handleCreateRoom = async (category: CategoryId) => {
        setGameState('LOADING');
        try {
            await socketService.createRoom(userName, category);
        } catch (e) {
            setGameState('START');
        }
    };

    const handleJoinRoom = async () => {
        if (!joinCodeInput) return;
        setGameState('LOADING');
        try {
            await socketService.joinRoom(joinCodeInput, userName);
            setGameState('MP_ROOM');
        } catch (e) {
            setErrorMsg('Failed to join room');
            setGameState('ERROR');
        }
    };

    const handleQuickMatch = async () => {
        setGameState('LOADING');
        try {
            await socketService.findMatch(userName);
        } catch (e) {
            setGameState('START');
        }
    };

    const handleStartMpGame = async () => {
        if (!questionData && mpRoom) {
            try {
                const data = await fetchSurveyQuestion(mpRoom.category, []);
                socketService.startGame(data);
            } catch (err) {
                console.error('Failed to load question for multiplayer');
            }
        } else if (questionData) {
            socketService.startGame(questionData);
        }
    };

    // Helper functions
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

    // Render functions
    const renderHeader = () => (
        <nav className="bg-white border-b-4 border-black sticky top-0 z-50 font-pixel">
            <div className="max-w-6xl mx-auto px-4 h-20 flex items-center justify-between">
                <div
                    className="flex items-center gap-2 text-black font-extrabold text-xl tracking-tight cursor-pointer hover:opacity-80 transition"
                    onClick={() => {
                        socketService.leaveRoom();
                        setGameState('START');
                    }}
                >
                    <Trophy size={24} className="text-pixel-yellow" />
                    <span>SURVEY<span className="text-pixel-blue">RANK</span></span>
                </div>
                <div className="flex items-center gap-4">
                    {['START', 'MP_LOBBY'].includes(gameState) && (
                        <button
                            onClick={() => setGameState('LEADERBOARD')}
                            className="text-gray-500 hover:text-black font-medium text-xs flex items-center gap-1 uppercase"
                        >
                            <Award size={18} />
                            Leaderboard
                        </button>
                    )}
                    {(gameState === 'PLAYING' || gameState === 'MP_PLAYING') && (
                        <div className={`flex items-center gap-2 font-bold text-xl ${timeLeft < 10 ? 'text-red-600 animate-pulse' : 'text-black'}`}>
                            <Clock size={20} />
                            00:{timeLeft.toString().padStart(2, '0')}
                        </div>
                    )}
                </div>
            </div>
            {(gameState === 'PLAYING' || gameState === 'MP_PLAYING') && (
                <div className="w-full h-4 bg-gray-200 border-b-4 border-black">
                    <div
                        className={`h-full transition-all duration-1000 ease-linear ${timeLeft < 10 ? 'bg-red-500' : 'bg-pixel-blue'}`}
                        style={{ width: `${(timeLeft / GAME_DURATION) * 100}%` }}
                    ></div>
                </div>
            )}
        </nav>
    );

    const { data: session, status } = useSession();
    const [isEditingName, setIsEditingName] = useState(false);
    const [tempName, setTempName] = useState('');

    useEffect(() => {
        if (session?.user?.name) {
            setUserName(session.user.name);
        }
    }, [session]);

    const handleUpdateName = async () => {
        if (!tempName.trim()) return;

        try {
            const res = await fetch('/api/user/profile', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: tempName })
            });

            if (res.ok) {
                setUserName(tempName);
                setIsEditingName(false);
                // Optionally reload session to reflect changes globally if needed, 
                // but local state update is faster for UI.
            }
        } catch (error) {
            console.error("Failed to update name", error);
        }
    };

    const renderStartScreen = () => (
        <div className="flex flex-col items-center justify-center min-h-[60vh] p-4 animate-fade-in font-retro">
            <div className="text-center mb-10">
                <h1 className="text-4xl md:text-6xl font-extrabold text-black mb-4 font-pixel tracking-tighter drop-shadow-[4px_4px_0_rgba(0,0,0,0.2)]">
                    SURVEY<span className="text-pixel-blue">RANK</span>
                </h1>
                <p className="text-xl text-gray-600 mb-8 max-w-md mx-auto font-pixel uppercase">
                    RANK REAL-WORLD STATS BEFORE TIME RUNS OUT!
                </p>

                {status === 'loading' ? (
                    <div className="text-black font-pixel animate-pulse">LOADING...</div>
                ) : !session ? (
                    <div className="flex flex-col items-center gap-6 mb-8 p-8 pixel-border">
                        <p className="text-black font-pixel text-sm mb-2">PLEASE LOGIN TO PLAY</p>
                        <Button
                            onClick={() => signIn('google')}
                            className="w-full pixel-btn text-black font-pixel py-4 flex items-center justify-center gap-2"
                        >
                            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
                            LOGIN WITH GOOGLE
                        </Button>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-6 mb-8 p-8 pixel-border w-full">
                        <div className="flex flex-col items-center gap-2 w-full">
                            <label className="text-sm font-bold text-black font-pixel">WELCOME, PLAYER!</label>

                            {isEditingName ? (
                                <div className="flex gap-2 w-full">
                                    <input
                                        type="text"
                                        value={tempName}
                                        onChange={(e) => setTempName(e.target.value)}
                                        className="flex-1 bg-gray-100 border-4 border-black p-2 text-lg font-bold text-black focus:outline-none font-pixel"
                                        autoFocus
                                    />
                                    <button
                                        onClick={handleUpdateName}
                                        className="bg-green-500 text-white p-2 border-4 border-black hover:bg-green-600"
                                    >
                                        OK
                                    </button>
                                    <button
                                        onClick={() => setIsEditingName(false)}
                                        className="bg-red-500 text-white p-2 border-4 border-black hover:bg-red-600"
                                    >
                                        X
                                    </button>
                                </div>
                            ) : (
                                <div className="flex items-center gap-2">
                                    <span className="text-2xl font-bold text-black font-pixel">{userName}</span>
                                    <button
                                        onClick={() => {
                                            setTempName(userName);
                                            setIsEditingName(true);
                                        }}
                                        className="text-red-800 hover:text-black"
                                        title="Edit Name"
                                    >
                                        <PencilLineIcon size={24} />
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col md:flex-row gap-4 w-full mt-4">
                            <Button
                                onClick={() => setGameState('MP_LOBBY')}
                                variant="secondary"
                                className="flex-1 flex items-center justify-center gap-2 pixel-btn bg-pixel-red text-black font-pixel py-4"
                            >
                                <PencilLineIcon size={20} />
                                MULTIPLAYER
                            </Button>
                            <Button
                                onClick={() => window.location.href = '/solo'}
                                variant="primary"
                                className="flex-1 flex items-center justify-center gap-2 pixel-btn bg-pixel-blue text-white font-pixel py-4"
                            >
                                <Trophy size={20} />
                                SOLO RANKED
                            </Button>
                        </div>

                        <button
                            onClick={() => signOut()}
                            className="text-xs text-red-500 hover:text-red-700 font-pixel mt-4 underline"
                        >
                            LOGOUT
                        </button>
                    </div>
                )}
            </div>
        </div>
    );

    const renderMultiplayerLobby = () => (
        <div className="max-w-4xl mx-auto mt-10 p-6 bg-white pixel-border text-center">
            <div className="flex justify-start mb-4">
                <button onClick={() => setGameState('START')} className="text-gray-500 hover:text-black flex items-center gap-1 text-xs font-pixel"><ArrowLeft size={16} /> BACK</button>
            </div>

            <h2 className="text-2xl font-bold text-black mb-6 flex items-center justify-center gap-2 font-pixel">
                <Users className="text-pixel-blue" /> MULTIPLAYER LOBBY
            </h2>

            <div className="space-y-8">
                <Button onClick={handleQuickMatch} className="w-full py-4 text-lg pixel-btn bg-pixel-blue text-white font-pixel" variant="primary">
                    QUICK MATCH (RANDOM)
                </Button>

                <div className="relative flex py-2 items-center">
                    <div className="flex-grow border-t-4 border-black"></div>
                    <span className="flex-shrink-0 mx-4 text-gray-400 text-xs uppercase font-pixel">OR CREATE ROOM</span>
                    <div className="flex-grow border-t-4 border-black"></div>
                </div>

                <div className="bg-gray-50 p-6 pixel-border">
                    <h3 className="text-sm font-bold text-black mb-4 font-pixel uppercase">SELECT CATEGORY TO CREATE ROOM</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        {CATEGORIES.map(c => (
                            <button
                                key={c.id}
                                onClick={() => handleCreateRoom(c.id)}
                                className="group relative overflow-hidden p-4 bg-white pixel-border hover:bg-yellow-50 transition-all text-center"
                            >
                                <div className="flex flex-col items-center">
                                    <div className={`mb-2 p-2 border-2 border-black ${c.color} text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]`}>
                                        {getCategoryIcon(c.iconName, 20)}
                                    </div>
                                    <span className="text-xs font-bold font-pixel text-black">{c.label}</span>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex gap-2">
                    <input
                        type="text"
                        placeholder="ENTER ROOM CODE"
                        className="flex-1 bg-white border-4 border-black p-3 text-sm font-pixel focus:outline-none"
                        value={joinCodeInput}
                        onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    />
                    <Button onClick={handleJoinRoom} disabled={!joinCodeInput} variant="secondary" className="pixel-btn bg-pixel-green text-white font-pixel">JOIN</Button>
                </div>
            </div>
        </div>
    );

    const renderMultiplayerRoom = () => {
        if (!mpRoom) return <div>Loading Room...</div>;
        const isHost = mpRoom.players.find(p => p.name === userName)?.isHost;

        return (
            <div className="max-w-md mx-auto mt-10">
                <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200">
                    <div className="bg-indigo-600 p-6 text-white text-center">
                        <h3 className="text-sm opacity-80 uppercase tracking-widest mb-1">Room Code</h3>
                        <div className="text-4xl font-mono font-extrabold tracking-wider flex justify-center items-center gap-3">
                            {mpRoom.roomId}
                            <button
                                className="opacity-50 hover:opacity-100"
                                title="Copy"
                                onClick={() => navigator.clipboard.writeText(mpRoom.roomId)}
                            >
                                <Copy size={20} />
                            </button>
                        </div>
                        <p className="mt-2 text-sm text-indigo-200">Bagikan kode ini ke temanmu</p>
                    </div>

                    <div className="p-6">
                        <h4 className="font-bold text-slate-700 mb-4 flex items-center justify-between">
                            Pemain ({mpRoom.players.length}/4)
                            {mpRoom.players.length < 2 && <span className="text-xs text-orange-500 animate-pulse">Menunggu pemain lain...</span>}
                        </h4>
                        <div className="space-y-3 mb-8">
                            {mpRoom.players.map((p, idx) => (
                                <div key={idx} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
                                        {p.name.charAt(0)}
                                    </div>
                                    <span className="font-medium text-slate-700">{p.name} {p.isHost && '👑'}</span>
                                </div>
                            ))}
                        </div>

                        {isHost ? (
                            <Button onClick={handleStartMpGame} disabled={mpRoom.players.length < 2} className="w-full">
                                Mulai Game <Play size={18} />
                            </Button>
                        ) : (
                            <div className="text-center text-slate-500 flex flex-col items-center gap-2">
                                <Hourglass className="animate-spin text-indigo-500" />
                                Menunggu Host memulai...
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    const renderGame = () => (
        <div className="w-full max-w-4xl mx-auto flex flex-col lg:flex-row gap-6">
            <div className="flex-grow max-w-2xl">
                <div className="bg-white rounded-2xl shadow-sm p-6 mb-6 border border-slate-100 relative overflow-hidden">
                    <div className={`absolute top-0 left-0 w-1 h-full ${CATEGORIES.find(c => c.id === selectedCategory)?.color || 'bg-indigo-500'}`}></div>
                    <div className="flex items-center gap-2 mb-2 text-indigo-600 font-bold text-sm tracking-wide uppercase">
                        {getCategoryIcon(CATEGORIES.find(c => c.id === selectedCategory)?.iconName || 'LayoutGrid', 16)}
                        {questionData?.category || 'Umum'}
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">{questionData?.question}</h2>
                    <p className="text-slate-500 text-sm italic">{questionData?.context}</p>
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

                <Button onClick={() => handleSubmit(false)} className="w-full py-4 text-lg">
                    Kunci Jawaban
                </Button>
            </div>

            {gameState === 'MP_PLAYING' && mpRoom && (
                <div className="w-full lg:w-64 flex-shrink-0">
                    <div className="bg-white rounded-2xl shadow-sm p-4 border border-slate-200 sticky top-24">
                        <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
                            <Users size={18} /> Live Status
                        </h3>
                        <div className="space-y-4">
                            {mpRoom.players.map(p => (
                                <div key={p.id} className="relative">
                                    <div className="flex justify-between text-xs font-bold mb-1">
                                        <span className={p.name === userName ? 'text-indigo-600' : 'text-slate-600'}>
                                            {p.name} {p.name === userName && '(Kamu)'}
                                        </span>
                                        {p.finished && <span className="text-green-500">Selesai!</span>}
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-2">
                                        <div
                                            className={`h-2 rounded-full transition-all duration-500 ${p.finished ? 'bg-green-500' : 'bg-indigo-400'}`}
                                            style={{ width: `${p.finished ? 100 : p.progress}%` }}
                                        ></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

    const renderResult = () => {
        const isMp = gameState === 'MP_RESULT';
        let sortedPlayers: MPPlayer[] = [];
        if (isMp && mpRoom) {
            sortedPlayers = [...mpRoom.players].sort((a, b) => b.score - a.score);
        }

        return (
            <div className="w-full max-w-2xl mx-auto">
                {isMp && (
                    <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 mb-8">
                        <h2 className="text-2xl font-bold text-center mb-6">🏆 Peringkat Match</h2>
                        <div className="space-y-3">
                            {sortedPlayers.map((p, idx) => (
                                <div key={idx} className={`flex items-center justify-between p-4 rounded-xl ${p.name === userName ? 'bg-indigo-50 border border-indigo-200' : 'bg-slate-50'}`}>
                                    <div className="flex items-center gap-4">
                                        <span className="font-bold text-xl w-6 text-center text-slate-400">#{idx + 1}</span>
                                        <div>
                                            <div className="font-bold text-slate-800">{p.name}</div>
                                            <div className="text-xs text-slate-500">{p.score} Poin</div>
                                        </div>
                                    </div>
                                    {idx === 0 && <Trophy className="text-yellow-500" />}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className={`
          rounded-2xl p-8 mb-8 text-center text-white shadow-xl relative overflow-hidden
          ${accuracy === 100 ? 'bg-gradient-to-br from-green-500 to-teal-600' : 'bg-gradient-to-br from-indigo-500 to-purple-600'}
        `}>
                    <div className="relative z-10">
                        <h2 className="text-3xl font-bold mb-2">{isMp ? 'Akurasi Kamu' : 'Hasil'}</h2>
                        <div className="text-6xl font-extrabold mb-2">{accuracy}%</div>
                        {!isMp && <div className="inline-block bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg font-mono">Simpan Poin</div>}
                    </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Award className="text-indigo-500" /> Kunci Jawaban
                    </h3>
                    <div className="space-y-2">
                        {userOrder.map((item, index) => {
                            const trueIndex = questionData!.items.findIndex(i => i.id === item.id);
                            return (
                                <SortableItem
                                    key={item.id}
                                    item={item}
                                    index={index}
                                    totalItems={userOrder.length}
                                    onMoveUp={() => { }}
                                    onMoveDown={() => { }}
                                    onDragStart={() => { }}
                                    onDragEnter={() => { }}
                                    onDragEnd={() => { }}
                                    onDragOver={() => { }}
                                    isResultMode={true}
                                    correctIndex={trueIndex}
                                />
                            );
                        })}
                    </div>
                </div>

                {questionData && <ResultChart data={questionData.items} />}

                <div className="mt-8 flex flex-col md:flex-row gap-4 justify-center">
                    {isMp ? (
                        <Button onClick={() => setGameState('MP_LOBBY')} variant="primary">Kembali ke Lobby</Button>
                    ) : (
                        <>
                            <Button onClick={handleNextQuestion} variant="primary">Main Lagi</Button>
                            <Button onClick={() => setGameState('START')} variant="outline">Ganti Kategori</Button>
                        </>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-retro-bg text-black font-retro pb-10">
            {renderHeader()}

            <main className="max-w-6xl mx-auto px-4 py-8">
                {gameState === 'START' && renderStartScreen()}
                {gameState === 'LEADERBOARD' && <div className="max-w-xl mx-auto">
                    <div className="bg-white pixel-border overflow-hidden">
                        <div className="bg-retro-dark p-6 text-white text-center border-b-4 border-black">
                            <Award size={48} className="mx-auto mb-2 text-yellow-400" />
                            <h2 className="text-2xl font-bold font-pixel uppercase">Global Leaderboard</h2>
                            <p className="text-gray-400 text-xs font-pixel uppercase">Top 10 Players</p>
                        </div>
                        <div className="divide-y-4 divide-black">
                            {leaderboard.map((entry, index) => (
                                <div key={index} className={`flex items-center justify-between p-4 ${entry.isUser ? 'bg-yellow-100' : 'bg-white'}`}>
                                    <div className="flex items-center gap-4">
                                        <div className={`w-8 h-8 flex items-center justify-center font-bold border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] ${index < 3 ? 'bg-yellow-400 text-black' : 'bg-gray-200 text-gray-600'}`}>
                                            {index + 1}
                                        </div>
                                        <span className={`font-bold font-pixel text-sm ${entry.isUser ? 'text-black' : 'text-gray-800'}`}>
                                            {entry.name}
                                        </span>
                                    </div>
                                    <div className="font-bold font-pixel text-black">
                                        {entry.score}
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="p-4 bg-gray-100 text-center border-t-4 border-black">
                            <Button variant="outline" onClick={() => setGameState('START')} className="pixel-btn bg-white text-black font-pixel">BACK</Button>
                        </div>
                    </div>
                </div>}
                {gameState === 'MP_LOBBY' && renderMultiplayerLobby()}
                {gameState === 'MP_ROOM' && renderMultiplayerRoom()}

                {(gameState === 'LOADING') && (
                    <div className="flex flex-col items-center justify-center min-h-[50vh]">
                        <div className="w-16 h-16 border-4 border-gray-300 border-t-black rounded-none animate-spin mb-6"></div>
                        <p className="text-black font-bold font-pixel animate-pulse">LOADING...</p>
                    </div>
                )}

                {gameState === 'ERROR' && (
                    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-6">
                        <AlertTriangle size={48} className="text-red-500 mb-4" />
                        <p className="text-black font-bold font-pixel mb-6 uppercase">{errorMsg}</p>
                        <Button onClick={() => setGameState('START')} className="pixel-btn bg-white text-black font-pixel">BACK</Button>
                    </div>
                )}

                {(gameState === 'PLAYING' || gameState === 'MP_PLAYING') && renderGame()}
                {(gameState === 'RESULT' || gameState === 'MP_RESULT') && renderResult()}
            </main>
        </div>
    );
};

export default GameClient;
