'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { fetchSurveyQuestion } from './services/geminiService';
import { socketService } from './services/socketService';
import { 
  SurveyQuestion, SurveyItem, GameState, ScoreBoard, CategoryId, Category, LeaderboardEntry, 
  MPRoom, MPPlayer 
} from './types';
import { Button } from './components/Button';
import { SortableItem } from './components/SortableItem';
import { ResultChart } from './components/ResultChart';
import { 
  Trophy, AlertTriangle, RefreshCw, Award, 
  Clapperboard, Globe, Smartphone, Star, LayoutGrid, ArrowLeft,
  MapPin, Landmark, BookOpen, Activity, Users, Clock, Play, Copy, Hourglass
} from 'lucide-react';

// --- Constants & Data ---

const CATEGORIES: Category[] = [
  { id: 'general', label: 'Umum', description: 'Acak & Seru', iconName: 'LayoutGrid', color: 'bg-indigo-500' },
  { id: 'geo_indo', label: 'Geo Indonesia', description: 'Provinsi & Alam', iconName: 'MapPin', color: 'bg-red-600' },
  { id: 'geo_world', label: 'Geo Dunia', description: 'Negara & Kota', iconName: 'Globe', color: 'bg-teal-500' },
  { id: 'football', label: 'Sepak Bola', description: 'Gol & Klub', iconName: 'Trophy', color: 'bg-emerald-600' },
  { id: 'basketball', label: 'Basket', description: 'NBA & Statistik', iconName: 'Activity', color: 'bg-orange-600' },
  { id: 'badminton', label: 'Badminton', description: 'BWF & Atlet', iconName: 'Activity', color: 'bg-yellow-500' },
  { id: 'tennis', label: 'Tenis', description: 'Grand Slam', iconName: 'Activity', color: 'bg-lime-500' },
  { id: 'movies', label: 'Film & TV', description: 'Box Office', iconName: 'Clapperboard', color: 'bg-rose-500' },
  { id: 'celebrity', label: 'Selebriti', description: 'Sosmed & Hits', iconName: 'Star', color: 'bg-purple-500' },
  { id: 'history', label: 'Sejarah', description: 'Peristiwa Masa Lalu', iconName: 'BookOpen', color: 'bg-amber-700' },
  { id: 'politics', label: 'Politik Dunia', description: 'Pemimpin & Negara', iconName: 'Landmark', color: 'bg-slate-600' },
  { id: 'technology', label: 'Teknologi', description: 'Inovasi Digital', iconName: 'Smartphone', color: 'bg-blue-500' },
];

const INITIAL_LEADERBOARD: LeaderboardEntry[] = [
  { id: 'bot1', name: 'Budi Stats', score: 1200, isUser: false },
  { id: 'bot2', name: 'Siti Data', score: 950, isUser: false },
  { id: 'bot3', name: 'Andi Rank', score: 800, isUser: false },
  { id: 'bot4', name: 'Mega Mind', score: 650, isUser: false },
  { id: 'bot5', name: 'Quiz Master', score: 500, isUser: false },
];

const GAME_DURATION = 60; // 60 seconds

// --- Main Component ---

const App: React.FC = () => {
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
  
  // Timer State
  const [timeLeft, setTimeLeft] = useState<number>(GAME_DURATION);

  // Multiplayer State
  const [mpRoom, setMpRoom] = useState<MPRoom | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');

  // Drag and Drop Refs
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);

  // Load username and points from local storage on mount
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

  // --- Socket Listeners (Simulated) ---
  useEffect(() => {
    socketService.on('room_updated', (room: MPRoom) => {
      setMpRoom(room);
    });

    socketService.on('game_started', (data: { room: MPRoom, question: SurveyQuestion }) => {
      setMpRoom(data.room);
      setQuestionData(data.question);
      // Shuffle for game
      const shuffled = [...data.question.items].sort(() => Math.random() - 0.5);
      setUserOrder(shuffled);
      setTimeLeft(GAME_DURATION);
      setGameState('MP_PLAYING');
    });

    socketService.on('game_ended', (room: MPRoom) => {
      setMpRoom(room);
      setGameState('MP_RESULT');
    });

    return () => {
      socketService.leaveRoom();
    };
  }, []);

  // --- Timer Logic ---
  useEffect(() => {
    let timer: any;
    if ((gameState === 'PLAYING' || gameState === 'MP_PLAYING') && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            handleSubmit(true); // Auto submit
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [gameState, timeLeft]);


  // --- Game Actions ---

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
      // Update progress roughly based on user activity for MP feeling
      if (gameState === 'MP_PLAYING') {
         socketService.updateProgress(Math.floor(Math.random() * 20)); 
      }
    }
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    dragItem.current = index;
  };
  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    dragOverItem.current = index;
  };
  const handleDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
    if (dragItem.current !== null && dragOverItem.current !== null && dragItem.current !== dragOverItem.current) {
      const newOrder = [...userOrder];
      const draggedItemContent = newOrder[dragItem.current];
      newOrder.splice(dragItem.current, 1);
      newOrder.splice(dragOverItem.current, 0, draggedItemContent);
      setUserOrder(newOrder);
    }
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

    // Score calc
    const pointsGained = (correctPositions * 10) + (currentAccuracy === 100 ? 50 : 0);

    if (gameState === 'MP_PLAYING') {
      socketService.submitScore(pointsGained);
      // Wait for socket 'game_ended' event to change state
    } else {
      // Single Player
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

  // --- Multiplayer Actions ---

  const handleCreateRoom = async (category: CategoryId) => {
    setGameState('LOADING');
    try {
      await socketService.createRoom(userName, category);
      setGameState('MP_ROOM');
    } catch (e) {
      setGameState('START');
    }
  };

  const handleJoinRoom = async () => {
    if(!joinCodeInput) return;
    setGameState('LOADING');
    try {
      await socketService.joinRoom(joinCodeInput, userName);
      setGameState('MP_ROOM');
    } catch (e) {
      setGameState('START');
    }
  };

  const handleQuickMatch = async () => {
    setGameState('LOADING');
    try {
      await socketService.findMatch(userName);
      setGameState('MP_ROOM');
    } catch (e) {
      setGameState('START');
    }
  };

  const handleStartMpGame = () => {
    socketService.startGame();
  };

  // --- Render Helpers ---

  const getCategoryIcon = (iconName: string, size: number = 24) => {
    switch(iconName) {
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

  // --- Render Screens ---

  const renderHeader = () => (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
        <div 
          className="flex items-center gap-2 text-indigo-700 font-extrabold text-xl tracking-tight cursor-pointer hover:opacity-80 transition" 
          onClick={() => {
            socketService.leaveRoom();
            setGameState('START');
          }}
        >
          <Trophy size={24} />
          <span>SurveyRank</span>
        </div>
        <div className="flex items-center gap-4">
          {['START', 'MP_LOBBY'].includes(gameState) && (
             <button 
               onClick={() => setGameState('LEADERBOARD')}
               className="text-slate-500 hover:text-indigo-600 font-medium text-sm flex items-center gap-1"
             >
               <Award size={18} />
               Leaderboard
             </button>
          )}
          {/* Timer Display */}
          {(gameState === 'PLAYING' || gameState === 'MP_PLAYING') && (
            <div className={`flex items-center gap-2 font-mono font-bold text-xl ${timeLeft < 10 ? 'text-red-600 animate-pulse' : 'text-slate-700'}`}>
              <Clock size={20} />
              00:{timeLeft.toString().padStart(2, '0')}
            </div>
          )}
        </div>
      </div>
      {/* Progress Bar for Timer */}
      {(gameState === 'PLAYING' || gameState === 'MP_PLAYING') && (
        <div className="w-full h-1.5 bg-slate-100">
           <div 
             className={`h-full transition-all duration-1000 ease-linear ${timeLeft < 10 ? 'bg-red-500' : 'bg-indigo-500'}`}
             style={{ width: `${(timeLeft / GAME_DURATION) * 100}%` }}
           ></div>
        </div>
      )}
    </nav>
  );

  const renderStartScreen = () => (
    <div className="flex flex-col items-center justify-center min-h-[60vh] p-4 animate-fade-in">
       <div className="text-center mb-10">
         <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-4">
           Survey<span className="text-indigo-600">Rank</span>
         </h1>
         <p className="text-lg text-slate-600 mb-6 max-w-md mx-auto">
           Urutkan statistik real-world sebelum waktu habis!
         </p>
         
         <div className="flex flex-col items-center gap-4 mb-8">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-500">Nama Pemain:</label>
              <input 
                type="text" 
                value={userName}
                onChange={(e) => {
                  setUserName(e.target.value);
                  localStorage.setItem('surveyRank_name', e.target.value);
                }}
                className="bg-white border border-slate-300 rounded-lg px-3 py-1 text-sm font-bold text-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            
            <Button 
               onClick={() => setGameState('MP_LOBBY')}
               variant="secondary"
               className="w-full max-w-xs flex items-center justify-center gap-2"
            >
              <Users size={20} />
              Mode Multiplayer
            </Button>
         </div>
       </div>

       <div className="w-full max-w-4xl">
         <h3 className="text-slate-500 font-bold mb-4 uppercase text-xs tracking-wider">Mode Solo (Pilih Topik)</h3>
         <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
           {CATEGORIES.map(cat => (
             <button
               key={cat.id}
               onClick={() => loadQuestion(cat.id)}
               className={`
                 group relative overflow-hidden rounded-xl p-4 transition-all duration-300 hover:scale-105 hover:shadow-xl text-left border border-slate-200 bg-white flex flex-col items-start
               `}
             >
               <div className={`p-2 rounded-lg ${cat.color} text-white shadow-md mb-3`}>
                 {getCategoryIcon(cat.iconName, 20)}
               </div>
               
               <h3 className="text-sm font-bold text-slate-800 mb-0.5">{cat.label}</h3>
             </button>
           ))}
         </div>
       </div>
    </div>
  );

  const renderMultiplayerLobby = () => (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded-2xl shadow-lg border border-slate-200 text-center">
       <div className="flex justify-start mb-4">
         <button onClick={() => setGameState('START')} className="text-slate-400 hover:text-indigo-600 flex items-center gap-1 text-sm"><ArrowLeft size={16} /> Kembali</button>
       </div>
       
       <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center justify-center gap-2">
         <Users className="text-indigo-600" /> Multiplayer Lobby
       </h2>

       <div className="space-y-4">
         <Button onClick={handleQuickMatch} className="w-full py-4 text-lg" variant="primary">
            Quick Match (Acak)
         </Button>
         
         <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-slate-200"></div>
            <span className="flex-shrink-0 mx-4 text-slate-400 text-xs uppercase">Atau</span>
            <div className="flex-grow border-t border-slate-200"></div>
         </div>

         <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
           <h3 className="text-sm font-bold text-slate-700 mb-2">Buat Room Sendiri</h3>
           <p className="text-xs text-slate-500 mb-3">Pilih kategori dan undang teman.</p>
           <div className="grid grid-cols-2 gap-2 mb-3">
              {CATEGORIES.slice(0, 4).map(c => (
                <button key={c.id} onClick={() => handleCreateRoom(c.id)} className="text-xs bg-white border border-slate-200 hover:border-indigo-500 py-2 rounded-lg">
                  {c.label}
                </button>
              ))}
           </div>
         </div>

         <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="Masukkan Kode Room" 
              className="flex-1 bg-white border border-slate-300 rounded-xl px-4 text-sm"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
            />
            <Button onClick={handleJoinRoom} disabled={!joinCodeInput} variant="secondary">Gabung</Button>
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
                <button className="opacity-50 hover:opacity-100" title="Copy"><Copy size={20}/></button>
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
      
      {/* Main Game Area */}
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

      {/* Multiplayer Sidebar Status */}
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
    // Shared Result Logic
    const isMp = gameState === 'MP_RESULT';
    // For MP Result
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

        {/* Answer Key */}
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
                    onMoveUp={() => {}}
                    onMoveDown={() => {}}
                    onDragStart={() => {}}
                    onDragEnter={() => {}}
                    onDragEnd={() => {}}
                    onDragOver={() => {}}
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
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-10">
      {renderHeader()}

      <main className="max-w-6xl mx-auto px-4 py-8">
        {gameState === 'START' && renderStartScreen()}
        {gameState === 'LEADERBOARD' && <div className="max-w-xl mx-auto">
             <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
                <div className="bg-indigo-600 p-6 text-white text-center">
                   <Award size={48} className="mx-auto mb-2 text-yellow-300" />
                   <h2 className="text-2xl font-bold">Leaderboard Global</h2>
                   <p className="text-indigo-200 text-sm">Top 10 Pemain Terbaik</p>
                </div>
                <div className="divide-y divide-slate-100">
                   {leaderboard.map((entry, index) => (
                     <div key={index} className={`flex items-center justify-between p-4 ${entry.isUser ? 'bg-yellow-50' : 'hover:bg-slate-50'}`}>
                        <div className="flex items-center gap-4">
                           <div className={`w-8 h-8 flex items-center justify-center font-bold rounded-full ${index < 3 ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-100 text-slate-500'}`}>
                              {index + 1}
                           </div>
                           <span className={`font-medium ${entry.isUser ? 'text-indigo-700 font-bold' : 'text-slate-700'}`}>
                              {entry.name}
                           </span>
                        </div>
                        <div className="font-mono font-bold text-slate-600">
                           {entry.score}
                        </div>
                     </div>
                   ))}
                </div>
                <div className="p-4 bg-slate-50 text-center">
                   <Button variant="outline" onClick={() => setGameState('START')}>Kembali</Button>
                </div>
             </div>
        </div>}
        {gameState === 'MP_LOBBY' && renderMultiplayerLobby()}
        {gameState === 'MP_ROOM' && renderMultiplayerRoom()}
        
        {(gameState === 'LOADING') && (
           <div className="flex flex-col items-center justify-center min-h-[50vh]">
             <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-6"></div>
             <p className="text-slate-500 font-medium animate-pulse">Memuat...</p>
           </div>
        )}
        
        {gameState === 'ERROR' && (
           <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-6">
             <AlertTriangle size={48} className="text-red-500 mb-4" />
             <p className="text-slate-600 mb-6">{errorMsg}</p>
             <Button onClick={() => setGameState('START')}>Kembali</Button>
           </div>
        )}
        
        {(gameState === 'PLAYING' || gameState === 'MP_PLAYING') && renderGame()}
        {(gameState === 'RESULT' || gameState === 'MP_RESULT') && renderResult()}
      </main>
    </div>
  );
};

export default App;
