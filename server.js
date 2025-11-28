const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');
const cron = require('node-cron');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
    const httpServer = createServer(async (req, res) => {
        try {
            const parsedUrl = parse(req.url, true);
            await handle(req, res, parsedUrl);
        } catch (err) {
            console.error('Error occurred handling', req.url, err);
            res.statusCode = 500;
            res.end('internal server error');
        }
    });

    // Socket.IO setup
    const io = new Server(httpServer, {
        cors: {
            origin: dev ? 'http://localhost:3000' : '*',
            methods: ['GET', 'POST'],
        },
    });

    // Cron Job: Generate new question every hour
    cron.schedule('0 * * * *', async () => {
        console.log('Running cron: Generating new question...');
        try {
            const res = await fetch(`http://${hostname}:${port}/api/cron/generate-question`, {
                headers: {
                    'Authorization': `Bearer ${process.env.CRON_SECRET || ''}`
                }
            });
            const data = await res.json();
            console.log('Cron result:', data);
        } catch (error) {
            console.error('Cron failed:', error);
        }
    });

    // Room management
    const rooms = new Map();
    const waitingPlayers = [];

    io.on('connection', (socket) => {
        console.log('Client connected:', socket.id);

        // Create room
        socket.on('create_room', ({ playerName, category }) => {
            const roomId = generateRoomCode();
            const room = {
                roomId,
                category,
                status: 'WAITING',
                players: [{
                    id: socket.id,
                    name: playerName,
                    isReady: true,
                    progress: 0,
                    score: 0,
                    finished: false,
                    isHost: true,
                }],
            };

            rooms.set(roomId, room);
            socket.join(roomId);
            socket.data.roomId = roomId;
            socket.data.playerName = playerName;

            socket.emit('room_created', room);
            console.log(`Room created: ${roomId} by ${playerName}`);
        });

        // Join room
        socket.on('join_room', ({ roomId, playerName }) => {
            const room = rooms.get(roomId);

            if (!room) {
                socket.emit('error', { message: 'Room not found' });
                return;
            }

            if (room.players.length >= 4) {
                socket.emit('error', { message: 'Room is full' });
                return;
            }

            if (room.status !== 'WAITING') {
                socket.emit('error', { message: 'Game already started' });
                return;
            }

            const player = {
                id: socket.id,
                name: playerName,
                isReady: true,
                progress: 0,
                score: 0,
                finished: false,
                isHost: false,
            };

            room.players.push(player);
            socket.join(roomId);
            socket.data.roomId = roomId;
            socket.data.playerName = playerName;

            io.to(roomId).emit('room_updated', room);
            console.log(`${playerName} joined room: ${roomId}`);
        });

        // Quick match
        socket.on('find_match', ({ playerName }) => {
            if (waitingPlayers.length > 0) {
                // Match with waiting player
                const hostSocket = waitingPlayers.shift();
                const roomId = generateRoomCode();

                const room = {
                    roomId,
                    category: 'general',
                    status: 'WAITING',
                    players: [
                        {
                            id: hostSocket.id,
                            name: hostSocket.data.playerName,
                            isReady: true,
                            progress: 0,
                            score: 0,
                            finished: false,
                            isHost: true,
                        },
                        {
                            id: socket.id,
                            name: playerName,
                            isReady: true,
                            progress: 0,
                            score: 0,
                            finished: false,
                            isHost: false,
                        },
                    ],
                };

                rooms.set(roomId, room);
                socket.join(roomId);
                hostSocket.join(roomId);
                socket.data.roomId = roomId;
                socket.data.playerName = playerName;
                hostSocket.data.roomId = roomId;

                io.to(roomId).emit('room_updated', room);
                console.log(`Quick match created: ${roomId}`);
            } else {
                // Add to waiting list
                socket.data.playerName = playerName;
                waitingPlayers.push(socket);
                socket.emit('waiting_for_match');
            }
        });

        // Start game
        socket.on('start_game', ({ questionData }) => {
            const roomId = socket.data.roomId;
            const room = rooms.get(roomId);

            if (!room) return;

            const player = room.players.find(p => p.id === socket.id);
            if (!player || !player.isHost) {
                socket.emit('error', { message: 'Only host can start the game' });
                return;
            }

            room.status = 'PLAYING';
            room.questionData = questionData;

            io.to(roomId).emit('game_started', { room, question: questionData });
            console.log(`Game started in room: ${roomId}`);
        });

        // Update progress
        socket.on('update_progress', ({ progress }) => {
            const roomId = socket.data.roomId;
            const room = rooms.get(roomId);

            if (!room) return;

            const player = room.players.find(p => p.id === socket.id);
            if (player) {
                player.progress = progress;
                io.to(roomId).emit('room_updated', room);
            }
        });

        // Submit score
        socket.on('submit_score', ({ score }) => {
            const roomId = socket.data.roomId;
            const room = rooms.get(roomId);

            if (!room) return;

            const player = room.players.find(p => p.id === socket.id);
            if (player) {
                player.score = score;
                player.finished = true;
                player.progress = 100;

                // Check if all players finished
                const allFinished = room.players.every(p => p.finished);
                if (allFinished) {
                    room.status = 'FINISHED';
                    io.to(roomId).emit('game_ended', room);
                    console.log(`Game ended in room: ${roomId}`);
                } else {
                    io.to(roomId).emit('room_updated', room);
                }
            }
        });

        // Leave room
        socket.on('leave_room', () => {
            handlePlayerLeave(socket);
        });

        // Disconnect
        socket.on('disconnect', () => {
            console.log('Client disconnected:', socket.id);
            handlePlayerLeave(socket);

            // Remove from waiting list
            const waitingIndex = waitingPlayers.findIndex(s => s.id === socket.id);
            if (waitingIndex !== -1) {
                waitingPlayers.splice(waitingIndex, 1);
            }
        });
    });

    function handlePlayerLeave(socket) {
        const roomId = socket.data.roomId;
        if (!roomId) return;

        const room = rooms.get(roomId);
        if (!room) return;

        room.players = room.players.filter(p => p.id !== socket.id);

        if (room.players.length === 0) {
            // Delete empty room
            rooms.delete(roomId);
            console.log(`Room deleted: ${roomId}`);
        } else {
            // Assign new host if needed
            if (!room.players.some(p => p.isHost)) {
                room.players[0].isHost = true;
            }
            io.to(roomId).emit('room_updated', room);
        }

        socket.leave(roomId);
    }

    function generateRoomCode() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let code = '';
        for (let i = 0; i < 4; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        // Check if code already exists
        if (rooms.has(code)) {
            return generateRoomCode();
        }
        return code;
    }

    httpServer
        .once('error', (err) => {
            console.error(err);
            process.exit(1);
        })
        .listen(port, () => {
            console.log(`> Ready on http://${hostname}:${port}`);
        });
});
