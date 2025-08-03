package com.projects.dto.meeting;

import lombok.Data;
import lombok.Builder;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class MeetingResponse {
    private Long id;
    private String title;
    private String description;
    private LocalDateTime scheduledAt;
    private LocalDateTime startedAt;
    private LocalDateTime endedAt;
    private String status;
    private String roomId;
    private Long projectId;
    private Long organizerId;
    private String transcription;
    private String summary;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}