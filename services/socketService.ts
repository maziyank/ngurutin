import { MPPlayer, MPRoom, CategoryId, SurveyQuestion } from "../types";
import { fetchSurveyQuestion } from "./geminiService";

// This is a MOCK service to simulate WebSocket behavior in the browser.
// In a real app, this would be replaced by socket.io-client connecting to a Node.js server.

type Listener = (data: any) => void;

class MockSocketService {
  private listeners: Record<string, Listener[]> = {};
  private currentRoom: MPRoom | null = null;
  private myPlayerId: string = '';
  private mockInterval: any = null;

  constructor() {
    this.myPlayerId = 'user_' + Math.random().toString(36).substr(2, 5);
  }

  // --- Public API (mimics socket.io) ---

  on(event: string, callback: Listener) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(callback);
  }

  off(event: string, callback: Listener) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
  }

  private emitLocal(event: string, data: any) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(cb => cb(data));
    }
  }

  // --- Actions ---

  async createRoom(playerName: string, category: CategoryId) {
    // Simulate server delay
    await new Promise(r => setTimeout(r, 500));

    const roomId = Math.random().toString(36).substr(2, 4).toUpperCase();
    
    this.currentRoom = {
      roomId,
      category,
      status: 'WAITING',
      players: [{
        id: this.myPlayerId,
        name: playerName,
        isReady: true,
        progress: 0,
        score: 0,
        finished: false,
        isHost: true
      }]
    };

    this.emitLocal('room_updated', this.currentRoom);
    this.startMockBotJoiner(); // Simulate others joining
    return roomId;
  }

  async joinRoom(roomId: string, playerName: string) {
    await new Promise(r => setTimeout(r, 800));

    // In a real app, we would validate ID. Here we just mock a successful join to a "fake" room if it doesn't exist locally
    if (!this.currentRoom) {
       this.currentRoom = {
        roomId,
        category: 'general',
        status: 'WAITING',
        players: [
            { id: 'host_bot', name: 'Room Host', isReady: true, progress: 0, score: 0, finished: false, isHost: true },
            { id: this.myPlayerId, name: playerName, isReady: true, progress: 0, score: 0, finished: false }
        ]
      };
    } else {
        // Joining existing local room (rare in this single-client mock, but handled)
        this.currentRoom.players.push({
            id: this.myPlayerId, name: playerName, isReady: true, progress: 0, score: 0, finished: false
        });
    }

    this.emitLocal('room_joined', this.currentRoom);
  }

  async findMatch(playerName: string) {
      await new Promise(r => setTimeout(r, 1500)); // Searching...
      return this.createRoom(playerName, 'general'); // Just fallback to create for now
  }

  async startGame() {
    if (!this.currentRoom) return;

    this.emitLocal('game_starting', {});

    try {
        // The host fetches the question and "sends" it to server
        const question = await fetchSurveyQuestion(this.currentRoom.category);
        
        this.currentRoom.status = 'PLAYING';
        this.currentRoom.questionData = question;

        this.emitLocal('game_started', { room: this.currentRoom, question });
        this.startMockBotGameplay(); // Start bots playing
    } catch (e) {
        console.error(e);
    }
  }

  updateProgress(percent: number) {
    if (!this.currentRoom) return;
    const me = this.currentRoom.players.find(p => p.id === this.myPlayerId);
    if (me) me.progress = percent;
    // No emit needed, the app handles local state, but normally we'd emit to server
  }

  submitScore(score: number) {
      if (!this.currentRoom) return;
      const me = this.currentRoom.players.find(p => p.id === this.myPlayerId);
      if (me) {
          me.score = score;
          me.finished = true;
          me.progress = 100;
      }
      this.checkGameEnd();
  }

  leaveRoom() {
      this.currentRoom = null;
      if (this.mockInterval) clearInterval(this.mockInterval);
  }

  // --- Internal Simulations ---

  private startMockBotJoiner() {
    let botCount = 0;
    const maxBots = 3;
    const names = ['Rizky', 'Sarah', 'Dimas', 'Putri'];

    this.mockInterval = setInterval(() => {
        if (!this.currentRoom || this.currentRoom.status !== 'WAITING' || botCount >= maxBots) {
            clearInterval(this.mockInterval);
            return;
        }

        const newBot: MPPlayer = {
            id: `bot_${Math.random()}`,
            name: names[botCount % names.length],
            isReady: true,
            progress: 0,
            score: 0,
            finished: false
        };

        this.currentRoom.players.push(newBot);
        this.emitLocal('player_joined', newBot);
        this.emitLocal('room_updated', { ...this.currentRoom });
        botCount++;

    }, 2000); // New bot every 2 seconds
  }

  private startMockBotGameplay() {
      // Simulate bots solving the puzzle
      if (!this.currentRoom) return;
      
      const bots = this.currentRoom.players.filter(p => p.id !== this.myPlayerId);
      
      const interval = setInterval(() => {
          if (!this.currentRoom || this.currentRoom.status === 'FINISHED') {
              clearInterval(interval);
              return;
          }

          let allFinished = true;

          bots.forEach(bot => {
              if (bot.finished) return;

              // Random progress increment
              const increment = Math.floor(Math.random() * 15) + 5;
              bot.progress = Math.min(100, bot.progress + increment);

              // Check if bot finishes
              if (bot.progress === 100) {
                  bot.finished = true;
                  // Random score between 50 and 150
                  bot.score = Math.floor(Math.random() * 100) + 50; 
              } else {
                  allFinished = false;
              }
          });

          this.emitLocal('room_updated', { ...this.currentRoom });

          // Also check if human is finished
          const human = this.currentRoom.players.find(p => p.id === this.myPlayerId);
          if (allFinished && human?.finished) {
              this.currentRoom.status = 'FINISHED';
              this.emitLocal('game_ended', this.currentRoom);
              clearInterval(interval);
          }

      }, 1000);
  }

  private checkGameEnd() {
      if (!this.currentRoom) return;
      const allDone = this.currentRoom.players.every(p => p.finished);
      if (allDone) {
          this.currentRoom.status = 'FINISHED';
          this.emitLocal('game_ended', this.currentRoom);
      } else {
          // Just update UI
           this.emitLocal('room_updated', { ...this.currentRoom });
      }
  }
}

export const socketService = new MockSocketService();
