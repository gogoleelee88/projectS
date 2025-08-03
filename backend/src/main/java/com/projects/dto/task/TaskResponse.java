package com.projects.dto.task;

import com.projects.entity.TaskStatus;
import com.projects.entity.TaskPriority;
import lombok.Data;
import lombok.Builder;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class TaskResponse {
    private Long id;
    private String title;
    private String description;
    private TaskStatus status;
    private TaskPriority priority;
    private LocalDateTime dueDate;
    private LocalDateTime startDate;
    private LocalDateTime completedAt;
    private Double estimatedHours;
    private Double actualHours;
    private Integer position;
    private String labels;
    private Long projectId;
    private Long kanbanColumnId;
    private Long assigneeId;
    private Long creatorId;
    private Long parentTaskId;
    private Boolean isAiGenerated;
    private Long sourceMeetingId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}