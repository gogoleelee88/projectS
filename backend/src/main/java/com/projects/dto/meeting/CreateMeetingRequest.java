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
public class CreateMeetingRequest {
    private String title;
    private String description;
    private LocalDateTime scheduledAt;
    private Long projectId;
}