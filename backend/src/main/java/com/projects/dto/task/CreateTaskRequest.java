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
public class CreateTaskRequest {
    private String title;
    private String description;
    private TaskStatus status;
    private TaskPriority priority;
    private LocalDateTime dueDate;
    private LocalDateTime startDate;
    private Double estimatedHours;
    private String labels;
    private Long projectId;
    private Long kanbanColumnId;
    private Long assigneeId;
    private Long parentTaskId;
    private Boolean isAiGenerated;
    private Long sourceMeetingId;
}