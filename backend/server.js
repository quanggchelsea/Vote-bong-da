import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// In-memory state for rooms
const rooms = {};

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Host creates a new voting session
  socket.on('create-room', (data, callback) => {
    // Generate simple 6-char alphanumeric room code
    const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
    rooms[roomId] = {
      id: roomId,
      title: data.title,
      description: data.description || '',
      time: data.time || '',
      location: data.location || '',
      participants: {},
      hostId: socket.id,
      isOpen: true,
      createdAt: new Date().toISOString()
    };
    socket.join(roomId);
    if(callback) callback({ success: true, roomId });
  });

  // User joins existing session by ID
  socket.on('join-room', ({ roomId, username }, callback) => {
    if (!rooms[roomId]) {
      if(callback) callback({ success: false, message: 'Room not found' });
      return;
    }
    
    socket.join(roomId);
    rooms[roomId].participants[socket.id] = {
      id: socket.id,
      name: username,
      vote: null,
      joinedAt: new Date().toISOString()
    };
    
    // Broadcast state to all users in room
    io.to(roomId).emit('room-updated', rooms[roomId]);
    if(callback) callback({ success: true, room: rooms[roomId] });
  });

  // User casts or changes vote
  socket.on('vote', ({ roomId, vote }) => {
    if (rooms[roomId] && rooms[roomId].participants[socket.id] && rooms[roomId].isOpen) {
      rooms[roomId].participants[socket.id].vote = vote;
      io.to(roomId).emit('room-updated', rooms[roomId]);
    }
  });

  // Admin action: reset all votes
  socket.on('reset-votes', ({ roomId }) => {
    if (rooms[roomId] && rooms[roomId].hostId === socket.id) {
      Object.values(rooms[roomId].participants).forEach(p => p.vote = null);
      io.to(roomId).emit('room-updated', rooms[roomId]);
    }
  });

  // Admin action: close voting
  socket.on('close-voting', ({ roomId }) => {
    if (rooms[roomId] && rooms[roomId].hostId === socket.id) {
      rooms[roomId].isOpen = false;
      io.to(roomId).emit('room-updated', rooms[roomId]);
    }
  });

  // Admin action: remove participant
  socket.on('remove-participant', ({ roomId, participantId }) => {
    if (rooms[roomId] && rooms[roomId].hostId === socket.id) {
      delete rooms[roomId].participants[participantId];
      // Force left the room
      io.sockets.sockets.get(participantId)?.leave(roomId);
      io.sockets.sockets.get(participantId)?.emit('kicked-from-room');
      io.to(roomId).emit('room-updated', rooms[roomId]);
    }
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    // Clear user from any active rooms
    for (const roomId in rooms) {
      if (rooms[roomId].participants[socket.id]) {
        delete rooms[roomId].participants[socket.id];
        io.to(roomId).emit('room-updated', rooms[roomId]);
      }
      
      // If host disconnected, room remains open but unmanaged, 
      // or we could close it. We'll leave it alive for simplicity.
    }
  });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Real-time Voting Backend running on http://localhost:${PORT}`);
});
