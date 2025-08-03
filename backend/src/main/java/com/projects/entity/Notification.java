package com.projects.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(AuditingEntityListener.class)
public class Notification {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    private String title;
    
    @Column(columnDefinition = "TEXT")
    private String message;
    
    @Enumerated(EnumType.STRING)
    private NotificationType type;
    
    @Builder.Default
    private Boolean isRead = false;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;
    
    private String entityType;
    private Long entityId;
    
    @CreatedDate
    private LocalDateTime createdAt;
    
    public enum NotificationType {
        TASK_ASSIGNED, TASK_UPDATED, TASK_COMPLETED,
        MEETING_SCHEDULED, MEETING_REMINDER, MEETING_STARTED,
        PROJECT_CREATED, PROJECT_UPDATED,
        SYSTEM
    }
}