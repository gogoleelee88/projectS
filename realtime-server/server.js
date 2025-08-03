const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const Redis = require('ioredis');
const path = require('path');
require('dotenv').config();

// Utils
const logger = require('./utils/logger');
const { validateJWT } = require('./middleware/auth');
const RoomManager = require('./services/RoomManager');
const MeetingService = require('./services/MeetingService');

const app = express();
const server = http.createServer(app);

// Redis 연결
const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  retryDelayOnFailure: 100,
  maxRetriesPerRequest: 3,
});

// Socket.IO 설정
const io = socketIO(server, {
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ["http://localhost:3000"],
    methods: ["GET", "POST"],
    credentials: true
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  maxHttpBufferSize: 1e6, // 1MB
  transports: ['websocket', 'polling']
});

// 미들웨어 설정
app.use(helmet({
  crossOriginEmbedderPolicy: false, // WebRTC를 위해 비활성화
}));
app.use(compression());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ["http://localhost:3000"],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15분
  max: 1000, // 최대 1000 요청
  message: 'Too many requests from this IP',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// 서비스 초기화
const roomManager = new RoomManager(redis);
const meetingService = new MeetingService(redis);

// Socket.IO 인증 미들웨어
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication error'));
  }
  
  try {
    const decoded = validateJWT(token);
    socket.userId = decoded.id;
    socket.userEmail = decoded.email;
    socket.userName = decoded.name;
    next();
  } catch (err) {
    next(new Error('Authentication error'));
  }
});

// Socket.IO 연결 관리
io.on('connection', (socket) => {
  logger.info(`User connected: ${socket.userId} (${socket.userEmail})`);

  // 사용자를 온라인 상태로 설정
  redis.hset('online_users', socket.userId, JSON.stringify({
    socketId: socket.id,
    email: socket.userEmail,
    name: socket.userName,
    joinedAt: new Date().toISOString()
  }));

  // 방 참가 처리
  socket.on('join-room', async (data) => {
    try {
      const { roomId, meetingId } = data;
      
      logger.info(`User ${socket.userId} joining room ${roomId}`);
      
      // 방에 참가
      await socket.join(roomId);
      
      // 방 정보 업데이트
      await roomManager.addUserToRoom(roomId, {
        userId: socket.userId,
        socketId: socket.id,
        email: socket.userEmail,
        name: socket.userName,
        joinedAt: new Date().toISOString()
      });

      // 회의 정보 업데이트
      if (meetingId) {
        await meetingService.addParticipant(meetingId, socket.userId);
      }

      // 방의 다른 사용자들에게 알림
      socket.to(roomId).emit('user-joined', {
        userId: socket.userId,
        email: socket.userEmail,
        name: socket.userName,
        socketId: socket.id
      });

      // 현재 방 참가자 목록 전송
      const roomUsers = await roomManager.getRoomUsers(roomId);
      socket.emit('room-users', roomUsers);
      
      // 성공 응답
      socket.emit('joined-room', {
        roomId,
        userId: socket.userId,
        participants: roomUsers
      });
      
    } catch (error) {
      logger.error('Error joining room:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  });

  // WebRTC 시그널링 처리
  socket.on('offer', (data) => {
    const { roomId, targetUserId, offer } = data;
    
    socket.to(roomId).emit('offer', {
      fromUserId: socket.userId,
      fromUserName: socket.userName,
      targetUserId,
      offer
    });
    
    logger.debug(`Offer sent from ${socket.userId} to ${targetUserId} in room ${roomId}`);
  });

  socket.on('answer', (data) => {
    const { roomId, targetUserId, answer } = data;
    
    socket.to(roomId).emit('answer', {
      fromUserId: socket.userId,
      fromUserName: socket.userName,
      targetUserId,
      answer
    });
    
    logger.debug(`Answer sent from ${socket.userId} to ${targetUserId} in room ${roomId}`);
  });

  socket.on('ice-candidate', (data) => {
    const { roomId, targetUserId, candidate } = data;
    
    socket.to(roomId).emit('ice-candidate', {
      fromUserId: socket.userId,
      targetUserId,
      candidate
    });
  });

  // 채팅 메시지 처리
  socket.on('chat-message', async (data) => {
    try {
      const { roomId, message, type = 'text' } = data;
      
      const chatMessage = {
        id: Date.now().toString(),
        userId: socket.userId,
        userName: socket.userName,
        userEmail: socket.userEmail,
        message,
        type,
        timestamp: new Date().toISOString()
      };

      // Redis에 채팅 기록 저장
      await redis.lpush(`chat:${roomId}`, JSON.stringify(chatMessage));
      await redis.ltrim(`chat:${roomId}`, 0, 999); // 최대 1000개 메시지 유지

      // 방의 모든 사용자에게 메시지 전송
      io.to(roomId).emit('chat-message', chatMessage);
      
    } catch (error) {
      logger.error('Error handling chat message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // 음성 인식 결과 처리
  socket.on('transcript-update', async (data) => {
    try {
      const { roomId, transcript, isFinal } = data;
      
      const transcriptData = {
        userId: socket.userId,
        userName: socket.userName,
        transcript,
        isFinal,
        timestamp: new Date().toISOString()
      };

      // 최종 결과인 경우 Redis에 저장
      if (isFinal) {
        await redis.lpush(`transcript:${roomId}`, JSON.stringify(transcriptData));
      }

      // 방의 모든 사용자에게 전송
      socket.to(roomId).emit('transcript-update', transcriptData);
      
    } catch (error) {
      logger.error('Error handling transcript update:', error);
    }
  });

  // 화면 공유 상태 변경
  socket.on('screen-share-start', (data) => {
    const { roomId } = data;
    
    socket.to(roomId).emit('screen-share-start', {
      userId: socket.userId,
      userName: socket.userName
    });
  });

  socket.on('screen-share-stop', (data) => {
    const { roomId } = data;
    
    socket.to(roomId).emit('screen-share-stop', {
      userId: socket.userId,
      userName: socket.userName
    });
  });

  // 녹화 상태 변경
  socket.on('recording-start', async (data) => {
    try {
      const { roomId, meetingId } = data;
      
      if (meetingId) {
        await meetingService.updateRecordingStatus(meetingId, true);
      }
      
      socket.to(roomId).emit('recording-start', {
        userId: socket.userId,
        userName: socket.userName
      });
      
    } catch (error) {
      logger.error('Error starting recording:', error);
    }
  });

  socket.on('recording-stop', async (data) => {
    try {
      const { roomId, meetingId } = data;
      
      if (meetingId) {
        await meetingService.updateRecordingStatus(meetingId, false);
      }
      
      socket.to(roomId).emit('recording-stop', {
        userId: socket.userId,
        userName: socket.userName
      });
      
    } catch (error) {
      logger.error('Error stopping recording:', error);
    }
  });

  // 방 나가기 처리
  socket.on('leave-room', async (data) => {
    try {
      const { roomId, meetingId } = data;
      
      await handleUserLeaveRoom(socket, roomId, meetingId);
      
    } catch (error) {
      logger.error('Error leaving room:', error);
    }
  });

  // 연결 해제 처리
  socket.on('disconnect', async (reason) => {
    logger.info(`User disconnected: ${socket.userId} (${reason})`);
    
    try {
      // 온라인 사용자 목록에서 제거
      await redis.hdel('online_users', socket.userId);
      
      // 모든 방에서 사용자 제거
      const rooms = Array.from(socket.rooms);
      for (const roomId of rooms) {
        if (roomId !== socket.id) {
          await handleUserLeaveRoom(socket, roomId);
        }
      }
      
    } catch (error) {
      logger.error('Error handling disconnect:', error);
    }
  });

  // 에러 처리
  socket.on('error', (error) => {
    logger.error(`Socket error for user ${socket.userId}:`, error);
  });
});

// 사용자가 방을 나가는 처리
async function handleUserLeaveRoom(socket, roomId, meetingId = null) {
  try {
    // 방에서 사용자 제거
    await roomManager.removeUserFromRoom(roomId, socket.userId);
    
    // 회의에서 참가자 제거
    if (meetingId) {
      await meetingService.removeParticipant(meetingId, socket.userId);
    }
    
    // 방의 다른 사용자들에게 알림
    socket.to(roomId).emit('user-left', {
      userId: socket.userId,
      userName: socket.userName
    });
    
    // 소켓에서 방 나가기
    socket.leave(roomId);
    
    logger.info(`User ${socket.userId} left room ${roomId}`);
    
  } catch (error) {
    logger.error('Error in handleUserLeaveRoom:', error);
    throw error;
  }
}

// REST API 엔드포인트
app.get('/', (req, res) => {
  res.json({
    message: 'ProjectS Realtime Server',
    version: '1.0.0',
    status: 'running',
    timestamp: new Date().toISOString()
  });
});

// 헬스 체크
app.get('/health', async (req, res) => {
  try {
    // Redis 연결 확인
    await redis.ping();
    
    res.json({
      status: 'healthy',
      redis: 'connected',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      redis: 'disconnected',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// 방 정보 조회
app.get('/api/rooms/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;
    const roomUsers = await roomManager.getRoomUsers(roomId);
    
    res.json({
      roomId,
      participants: roomUsers,
      count: roomUsers.length
    });
    
  } catch (error) {
    logger.error('Error getting room info:', error);
    res.status(500).json({ error: 'Failed to get room info' });
  }
});

// 채팅 기록 조회
app.get('/api/rooms/:roomId/chat', async (req, res) => {
  try {
    const { roomId } = req.params;
    const { limit = 50 } = req.query;
    
    const messages = await redis.lrange(`chat:${roomId}`, 0, limit - 1);
    const parsedMessages = messages.map(msg => JSON.parse(msg)).reverse();
    
    res.json({
      roomId,
      messages: parsedMessages,
      count: parsedMessages.length
    });
    
  } catch (error) {
    logger.error('Error getting chat history:', error);
    res.status(500).json({ error: 'Failed to get chat history' });
  }
});

// 음성 인식 기록 조회
app.get('/api/rooms/:roomId/transcript', async (req, res) => {
  try {
    const { roomId } = req.params;
    
    const transcripts = await redis.lrange(`transcript:${roomId}`, 0, -1);
    const parsedTranscripts = transcripts.map(t => JSON.parse(t)).reverse();
    
    res.json({
      roomId,
      transcripts: parsedTranscripts,
      fullTranscript: parsedTranscripts.map(t => t.transcript).join(' ')
    });
    
  } catch (error) {
    logger.error('Error getting transcript:', error);
    res.status(500).json({ error: 'Failed to get transcript' });
  }
});

// 온라인 사용자 목록
app.get('/api/users/online', async (req, res) => {
  try {
    const onlineUsers = await redis.hgetall('online_users');
    const parsedUsers = Object.entries(onlineUsers).map(([userId, data]) => ({
      userId,
      ...JSON.parse(data)
    }));
    
    res.json({
      users: parsedUsers,
      count: parsedUsers.length
    });
    
  } catch (error) {
    logger.error('Error getting online users:', error);
    res.status(500).json({ error: 'Failed to get online users' });
  }
});

// 에러 핸들링
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// 서버 시작
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  logger.info(`ProjectS Realtime Server running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  
  // Socket.IO 연결 종료
  io.close(() => {
    logger.info('Socket.IO server closed');
  });
  
  // HTTP 서버 종료
  server.close(() => {
    logger.info('HTTP server closed');
  });
  
  // Redis 연결 종료
  await redis.disconnect();
  logger.info('Redis disconnected');
  
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received. Shutting down gracefully...');
  
  io.close();
  server.close();
  await redis.disconnect();
  
  process.exit(0);
});

module.exports = { app, server, io };