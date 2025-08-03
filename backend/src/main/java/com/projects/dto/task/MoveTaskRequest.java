package com.projects.dto.task;

import lombok.Data;
import lombok.Builder;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class MoveTaskRequest {
    private Long kanbanColumnId;
    private Integer position;
}