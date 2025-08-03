package com.projects.service;

import com.projects.dto.meeting.*;
import com.projects.entity.Meeting;
import com.projects.repository.MeetingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MeetingService {
    
    private final MeetingRepository meetingRepository;
    
    public List<MeetingResponse> getAllMeetings() {
        return meetingRepository.findAll().stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }
    
    public MeetingResponse getMeetingById(Long id) {
        Meeting meeting = meetingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Meeting not found"));
        return convertToResponse(meeting);
    }
    
    public MeetingResponse createMeeting(CreateMeetingRequest request) {
        Meeting meeting = Meeting.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .scheduledStartTime(request.getScheduledAt())
                .build();
        
        Meeting savedMeeting = meetingRepository.save(meeting);
        return convertToResponse(savedMeeting);
    }
    
    public MeetingResponse updateMeeting(Long id, UpdateMeetingRequest request) {
        Meeting meeting = meetingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Meeting not found"));
        
        if (request.getTitle() != null) meeting.setTitle(request.getTitle());
        if (request.getDescription() != null) meeting.setDescription(request.getDescription());
        if (request.getScheduledAt() != null) meeting.setScheduledStartTime(request.getScheduledAt());
        if (request.getTranscription() != null) meeting.setTranscript(request.getTranscription());
        if (request.getSummary() != null) meeting.setAiSummary(request.getSummary());
        
        Meeting savedMeeting = meetingRepository.save(meeting);
        return convertToResponse(savedMeeting);
    }
    
    public void deleteMeeting(Long id) {
        meetingRepository.deleteById(id);
    }
    
    private MeetingResponse convertToResponse(Meeting meeting) {
        return MeetingResponse.builder()
                .id(meeting.getId())
                .title(meeting.getTitle())
                .description(meeting.getDescription())
                .scheduledAt(meeting.getScheduledStartTime())
                .startedAt(meeting.getActualStartTime())
                .endedAt(meeting.getActualEndTime())
                .status(meeting.getStatus() != null ? meeting.getStatus().toString() : null)
                .roomId(meeting.getRoomId())
                .projectId(meeting.getProject() != null ? meeting.getProject().getId() : null)
                .organizerId(meeting.getOrganizer() != null ? meeting.getOrganizer().getId() : null)
                .transcription(meeting.getTranscript())
                .summary(meeting.getAiSummary())
                .createdAt(meeting.getCreatedAt())
                .updatedAt(meeting.getUpdatedAt())
                .build();
    }
}