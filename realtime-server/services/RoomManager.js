const logger = require('../utils/logger');

class RoomManager {
  constructor(redisClient) {
    this.redis = redisClient;
  }

  /**
   * 방에 사용자 추가
   */
  async addUserToRoom(roomId, userInfo) {
    try {
      const key = `room:${roomId}:users`;
      const userKey = `user:${userInfo.userId}`;
      
      // 사용자 정보를 Redis Hash에 저장
      await this.redis.hset(key, userKey, JSON.stringify({
        userId: userInfo.userId,
        socketId: userInfo.socketId,
        email: userInfo.email,
        name: userInfo.name,
        joinedAt: userInfo.joinedAt,
        status: 'active'
      }));

      // 방 메타데이터 업데이트
      await this.updateRoomMetadata(roomId);
      
      logger.info(`User ${userInfo.userId} added to room ${roomId}`);
      return true;
      
    } catch (error) {
      logger.error('Error adding user to room:', error);
      throw error;
    }
  }

  /**
   * 방에서 사용자 제거
   */
  async removeUserFromRoom(roomId, userId) {
    try {
      const key = `room:${roomId}:users`;
      const userKey = `user:${userId}`;
      
      // 사용자 정보 삭제
      await this.redis.hdel(key, userKey);
      
      // 방이 비어있는지 확인하고 정리
      const remainingUsers = await this.redis.hlen(key);
      if (remainingUsers === 0) {
        await this.cleanupEmptyRoom(roomId);
      } else {
        await this.updateRoomMetadata(roomId);
      }
      
      logger.info(`User ${userId} removed from room ${roomId}`);
      return true;
      
    } catch (error) {
      logger.error('Error removing user from room:', error);
      throw error;
    }
  }

  /**
   * 방의 사용자 목록 조회
   */
  async getRoomUsers(roomId) {
    try {
      const key = `room:${roomId}:users`;
      const users = await this.redis.hgetall(key);
      
      return Object.values(users).map(userStr => JSON.parse(userStr));
      
    } catch (error) {
      logger.error('Error getting room users:', error);
      throw error;
    }
  }

  /**
   * 사용자가 속한 방 목록 조회
   */
  async getUserRooms(userId) {
    try {
      const pattern = 'room:*:users';
      const keys = await this.redis.keys(pattern);
      const userRooms = [];
      
      for (const key of keys) {
        const roomId = key.split(':')[1];
        const userKey = `user:${userId}`;
        
        const userExists = await this.redis.hexists(key, userKey);
        if (userExists) {
          userRooms.push(roomId);
        }
      }
      
      return userRooms;
      
    } catch (error) {
      logger.error('Error getting user rooms:', error);
      throw error;
    }
  }

  /**
   * 방 메타데이터 업데이트
   */
  async updateRoomMetadata(roomId) {
    try {
      const users = await this.getRoomUsers(roomId);
      const metadata = {
        roomId,
        participantCount: users.length,
        participants: users.map(user => ({
          userId: user.userId,
          name: user.name,
          email: user.email,
          joinedAt: user.joinedAt
        })),
        lastActivity: new Date().toISOString()
      };
      
      await this.redis.setex(
        `room:${roomId}:metadata`, 
        3600, // 1시간 TTL
        JSON.stringify(metadata)
      );
      
      return metadata;
      
    } catch (error) {
      logger.error('Error updating room metadata:', error);
      throw error;
    }
  }

  /**
   * 방 메타데이터 조회
   */
  async getRoomMetadata(roomId) {
    try {
      const metadataStr = await this.redis.get(`room:${roomId}:metadata`);
      return metadataStr ? JSON.parse(metadataStr) : null;
      
    } catch (error) {
      logger.error('Error getting room metadata:', error);
      throw error;
    }
  }

  /**
   * 빈 방 정리
   */
  async cleanupEmptyRoom(roomId) {
    try {
      const keys = [
        `room:${roomId}:users`,
        `room:${roomId}:metadata`,
        `chat:${roomId}`,
        `transcript:${roomId}`
      ];
      
      // 모든 관련 키 삭제
      const pipeline = this.redis.pipeline();
      keys.forEach(key => pipeline.del(key));
      await pipeline.exec();
      
      logger.info(`Cleaned up empty room ${roomId}`);
      return true;
      
    } catch (error) {
      logger.error('Error cleaning up empty room:', error);
      throw error;
    }
  }

  /**
   * 활성 방 목록 조회
   */
  async getActiveRooms() {
    try {
      const pattern = 'room:*:metadata';
      const keys = await this.redis.keys(pattern);
      const rooms = [];
      
      for (const key of keys) {
        const metadataStr = await this.redis.get(key);
        if (metadataStr) {
          rooms.push(JSON.parse(metadataStr));
        }
      }
      
      // 마지막 활동 시간으로 정렬
      rooms.sort((a, b) => new Date(b.lastActivity) - new Date(a.lastActivity));
      
      return rooms;
      
    } catch (error) {
      logger.error('Error getting active rooms:', error);
      throw error;
    }
  }

  /**
   * 방 통계 조회
   */
  async getRoomStats(roomId, timeRange = '1h') {
    try {
      const statsKey = `room:${roomId}:stats`;
      
      // 기본 통계 생성
      const users = await this.getRoomUsers(roomId);
      const metadata = await this.getRoomMetadata(roomId);
      
      const stats = {
        roomId,
        currentParticipants: users.length,
        totalJoins: await this.redis.get(`${statsKey}:total_joins`) || 0,
        totalMessages: await this.redis.llen(`chat:${roomId}`) || 0,
        averageSessionTime: 0, // 추후 구현
        metadata
      };
      
      return stats;
      
    } catch (error) {
      logger.error('Error getting room stats:', error);
      throw error;
    }
  }

  /**
   * 사용자 상태 업데이트
   */
  async updateUserStatus(roomId, userId, status) {
    try {
      const key = `room:${roomId}:users`;
      const userKey = `user:${userId}`;
      
      const userStr = await this.redis.hget(key, userKey);
      if (userStr) {
        const user = JSON.parse(userStr);
        user.status = status;
        user.lastActivity = new Date().toISOString();
        
        await this.redis.hset(key, userKey, JSON.stringify(user));
        
        logger.debug(`Updated user ${userId} status to ${status} in room ${roomId}`);
        return true;
      }
      
      return false;
      
    } catch (error) {
      logger.error('Error updating user status:', error);
      throw error;
    }
  }

  /**
   * 비활성 사용자 정리 (크론 작업으로 실행)
   */
  async cleanupInactiveUsers(inactiveThreshold = 5 * 60 * 1000) { // 5분
    try {
      const pattern = 'room:*:users';
      const keys = await this.redis.keys(pattern);
      let cleanedCount = 0;
      
      for (const key of keys) {
        const users = await this.redis.hgetall(key);
        const roomId = key.split(':')[1];
        
        for (const [userKey, userStr] of Object.entries(users)) {
          const user = JSON.parse(userStr);
          const lastActivity = new Date(user.lastActivity || user.joinedAt);
          const now = new Date();
          
          if (now - lastActivity > inactiveThreshold) {
            await this.redis.hdel(key, userKey);
            cleanedCount++;
            
            logger.info(`Cleaned up inactive user ${user.userId} from room ${roomId}`);
          }
        }
      }
      
      logger.info(`Cleaned up ${cleanedCount} inactive users`);
      return cleanedCount;
      
    } catch (error) {
      logger.error('Error cleaning up inactive users:', error);
      throw error;
    }
  }
}

module.exports = RoomManager;