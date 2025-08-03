package com.projects.service;

import com.corundumstudio.socketio.SocketIOServer;
import com.corundumstudio.socketio.listener.ConnectListener;
import com.corundumstudio.socketio.listener.DataListener;
import com.corundumstudio.socketio.listener.DisconnectListener;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
public class SocketService {

    @Autowired
    private SocketIOServer server;

    private Map<String, String> connectedUsers = new ConcurrentHashMap<>();

    @PostConstruct
    private void autoStartup() {
        startServer();
    }

    @PreDestroy
    private void autoStop() {
        stopServer();
    }

    public void startServer() {
        server.addConnectListener(onConnected());
        server.addDisconnectListener(onDisconnected());
        server.addEventListener("send_message", ChatMessage.class, onChatReceived());
        server.addEventListener("join_room", String.class, onJoinRoom());
        
        // WebRTC 시그널링 이벤트 리스너 추가
        server.addEventListener("offer", WebRTCSignal.class, onWebRTCOffer());
        server.addEventListener("answer", WebRTCSignal.class, onWebRTCAnswer());
        server.addEventListener("ice_candidate", WebRTCSignal.class, onIceCandidate());
        server.addEventListener("join_video_room", String.class, onJoinVideoRoom());
        server.addEventListener("leave_video_room", String.class, onLeaveVideoRoom());
        
        server.start();
        log.info("Socket.IO 서버가 시작되었습니다. (WebRTC 지원)");
    }

    public void stopServer() {
        if (server != null) {
            server.stop();
            log.info("Socket.IO 서버가 종료되었습니다.");
        }
    }

    private ConnectListener onConnected() {
        return (client) -> {
            String clientId = client.getSessionId().toString();
            log.info("클라이언트 연결됨: {}", clientId);
            
            // 연결된 사용자 수 전송
            server.getBroadcastOperations().sendEvent("user_count", connectedUsers.size());
        };
    }

    private DisconnectListener onDisconnected() {
        return client -> {
            String clientId = client.getSessionId().toString();
            connectedUsers.remove(clientId);
            log.info("클라이언트 연결 해제됨: {}", clientId);
            
            // 연결된 사용자 수 전송
            server.getBroadcastOperations().sendEvent("user_count", connectedUsers.size());
        };
    }

    private DataListener<ChatMessage> onChatReceived() {
        return (senderClient, data, ackSender) -> {
            log.info("메시지 수신: {}", data.getMessage());
            
            // 모든 클라이언트에게 메시지 브로드캐스트
            server.getBroadcastOperations().sendEvent("receive_message", data);
        };
    }

    private DataListener<String> onJoinRoom() {
        return (client, room, ackSender) -> {
            client.joinRoom(room);
            log.info("클라이언트 {}가 방 {}에 참가했습니다.", client.getSessionId(), room);
            
            // 방에 있는 다른 사용자들에게 알림
            server.getRoomOperations(room).sendEvent("user_joined", 
                Map.of("userId", client.getSessionId().toString(), "room", room));
        };
    }

    // WebRTC 시그널링 핸들러들
    private DataListener<WebRTCSignal> onWebRTCOffer() {
        return (client, data, ackSender) -> {
            log.info("WebRTC Offer 수신: {} -> {}", client.getSessionId(), data.getTargetId());
            
            if (data.getTargetId() != null) {
                // 특정 클라이언트에게 offer 전송
                server.getClient(UUID.fromString(data.getTargetId())).sendEvent("offer", 
                    new WebRTCSignal(client.getSessionId().toString(), data.getTargetId(), data.getSdp(), data.getType()));
            } else {
                // 방의 다른 사용자들에게 offer 브로드캐스트
                server.getRoomOperations(data.getRoom()).sendEvent("offer", 
                    new WebRTCSignal(client.getSessionId().toString(), null, data.getSdp(), data.getType()));
            }
        };
    }

    private DataListener<WebRTCSignal> onWebRTCAnswer() {
        return (client, data, ackSender) -> {
            log.info("WebRTC Answer 수신: {} -> {}", client.getSessionId(), data.getTargetId());
            
            if (data.getTargetId() != null) {
                // 특정 클라이언트에게 answer 전송
                server.getClient(UUID.fromString(data.getTargetId())).sendEvent("answer", 
                    new WebRTCSignal(client.getSessionId().toString(), data.getTargetId(), data.getSdp(), data.getType()));
            }
        };
    }

    private DataListener<WebRTCSignal> onIceCandidate() {
        return (client, data, ackSender) -> {
            log.info("ICE Candidate 수신: {} -> {}", client.getSessionId(), data.getTargetId());
            
            if (data.getTargetId() != null) {
                // 특정 클라이언트에게 ICE candidate 전송
                server.getClient(UUID.fromString(data.getTargetId())).sendEvent("ice_candidate", 
                    new WebRTCSignal(client.getSessionId().toString(), data.getTargetId(), data.getCandidate(), "ice"));
            } else if (data.getRoom() != null) {
                // 방의 다른 사용자들에게 ICE candidate 브로드캐스트
                server.getRoomOperations(data.getRoom()).sendEvent("ice_candidate", 
                    new WebRTCSignal(client.getSessionId().toString(), null, data.getCandidate(), "ice"));
            }
        };
    }

    private DataListener<String> onJoinVideoRoom() {
        return (client, room, ackSender) -> {
            client.joinRoom(room);
            connectedUsers.put(client.getSessionId().toString(), room);
            log.info("클라이언트 {}가 화상회의 방 {}에 참가했습니다.", client.getSessionId(), room);
            
            // 방에 있는 다른 사용자들에게 새 참가자 알림
            server.getRoomOperations(room).sendEvent("user_joined_video", 
                Map.of("userId", client.getSessionId().toString(), "room", room));
            
            // 현재 방에 있는 사용자 목록 전송
            long roomUserCount = server.getRoomOperations(room).getClients().size();
            server.getRoomOperations(room).sendEvent("room_users", 
                Map.of("count", roomUserCount, "room", room));
        };
    }

    private DataListener<String> onLeaveVideoRoom() {
        return (client, room, ackSender) -> {
            client.leaveRoom(room);
            connectedUsers.remove(client.getSessionId().toString());
            log.info("클라이언트 {}가 화상회의 방 {}에서 나갔습니다.", client.getSessionId(), room);
            
            // 방에 있는 다른 사용자들에게 퇴장 알림
            server.getRoomOperations(room).sendEvent("user_left_video", 
                Map.of("userId", client.getSessionId().toString(), "room", room));
        };
    }

    public void sendMessage(String room, String event, Object data) {
        if (room != null && !room.isEmpty()) {
            server.getRoomOperations(room).sendEvent(event, data);
        } else {
            server.getBroadcastOperations().sendEvent(event, data);
        }
    }

    // 채팅 메시지 DTO
    public static class ChatMessage {
        private String sender;
        private String message;
        private String timestamp;
        private String room;

        public ChatMessage() {}

        public ChatMessage(String sender, String message, String timestamp, String room) {
            this.sender = sender;
            this.message = message;
            this.timestamp = timestamp;
            this.room = room;
        }

        // Getters and Setters
        public String getSender() { return sender; }
        public void setSender(String sender) { this.sender = sender; }
        
        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
        
        public String getTimestamp() { return timestamp; }
        public void setTimestamp(String timestamp) { this.timestamp = timestamp; }
        
        public String getRoom() { return room; }
        public void setRoom(String room) { this.room = room; }
    }

    // WebRTC 시그널링 DTO
    public static class WebRTCSignal {
        private String senderId;
        private String targetId;
        private String room;
        private String sdp;
        private String candidate;
        private String type;

        public WebRTCSignal() {}

        public WebRTCSignal(String senderId, String targetId, String sdp, String type) {
            this.senderId = senderId;
            this.targetId = targetId;
            this.sdp = sdp;
            this.type = type;
        }

        public WebRTCSignal(String senderId, String targetId, String candidate, String type, String room) {
            this.senderId = senderId;
            this.targetId = targetId;
            this.candidate = candidate;
            this.type = type;
            this.room = room;
        }

        // Getters and Setters
        public String getSenderId() { return senderId; }
        public void setSenderId(String senderId) { this.senderId = senderId; }

        public String getTargetId() { return targetId; }
        public void setTargetId(String targetId) { this.targetId = targetId; }

        public String getRoom() { return room; }
        public void setRoom(String room) { this.room = room; }

        public String getSdp() { return sdp; }
        public void setSdp(String sdp) { this.sdp = sdp; }

        public String getCandidate() { return candidate; }
        public void setCandidate(String candidate) { this.candidate = candidate; }

        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
    }
}