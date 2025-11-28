import { io, Socket } from 'socket.io-client';
import { MPRoom, CategoryId, SurveyQuestion } from '@/types';

type Listener = (data: any) => void;

class SocketService {
    private socket: Socket | null = null;
    private listeners: Record<string, Listener[]> = {};

    connect() {
        if (this.socket?.connected) return;

        this.socket = io({
            path: '/socket.io',
            transports: ['websocket', 'polling'],
        });

        this.socket.on('connect', () => {
            console.log('Connected to server:', this.socket?.id);
        });

        this.socket.on('disconnect', () => {
            console.log('Disconnected from server');
        });

        // Forward all events to local listeners
        this.socket.onAny((event, data) => {
            this.emitLocal(event, data);
        });
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
    }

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

    private emit(event: string, data?: any) {
        if (!this.socket?.connected) {
            console.error('Socket not connected');
            return;
        }
        this.socket.emit(event, data);
    }

    // Room operations
    async createRoom(playerName: string, category: CategoryId): Promise<void> {
        return new Promise((resolve, reject) => {
            this.emit('create_room', { playerName, category });

            const timeout = setTimeout(() => {
                reject(new Error('Room creation timeout'));
            }, 5000);

            const handler = (room: MPRoom) => {
                clearTimeout(timeout);
                this.off('room_created', handler);
                resolve();
            };

            this.on('room_created', handler);
        });
    }

    async joinRoom(roomId: string, playerName: string): Promise<void> {
        return new Promise((resolve, reject) => {
            this.emit('join_room', { roomId, playerName });

            const timeout = setTimeout(() => {
                reject(new Error('Join room timeout'));
            }, 5000);

            const successHandler = () => {
                clearTimeout(timeout);
                this.off('room_updated', successHandler);
                this.off('error', errorHandler);
                resolve();
            };

            const errorHandler = (error: { message: string }) => {
                clearTimeout(timeout);
                this.off('room_updated', successHandler);
                this.off('error', errorHandler);
                reject(new Error(error.message));
            };

            this.on('room_updated', successHandler);
            this.on('error', errorHandler);
        });
    }

    async findMatch(playerName: string): Promise<void> {
        return new Promise((resolve, reject) => {
            this.emit('find_match', { playerName });

            const timeout = setTimeout(() => {
                reject(new Error('Matchmaking timeout'));
            }, 30000);

            const handler = () => {
                clearTimeout(timeout);
                this.off('room_updated', handler);
                this.off('room_created', handler);
                resolve();
            };

            this.on('room_updated', handler);
            this.on('room_created', handler);
        });
    }

    startGame(questionData: SurveyQuestion) {
        this.emit('start_game', { questionData });
    }

    updateProgress(progress: number) {
        this.emit('update_progress', { progress });
    }

    submitScore(score: number) {
        this.emit('submit_score', { score });
    }

    leaveRoom() {
        this.emit('leave_room');
    }
}

export const socketService = new SocketService();
