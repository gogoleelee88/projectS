import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mic, 
  MicOff, 
  Video, 
  VideoOff, 
  Phone, 
  Share, 
  MessageSquare,
  Settings,
  Users,
  Clock,
  Square,
  Circle,
  MoreVertical
} from 'lucide-react';
import toast from 'react-hot-toast';

import { useWebRTC } from '../hooks/useWebRTC';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useQuery, useMutation } from 'react-query';
import { meetingAPI } from '../api/meeting';

// Components
import VideoGrid from '../components/Meeting/VideoGrid';
import ChatPanel from '../components/Meeting/ChatPanel';
import ParticipantsList from '../components/Meeting/ParticipantsList';
import MeetingControls from '../components/Meeting/MeetingControls';
import ScreenShareView from '../components/Meeting/ScreenShareView';
import TranscriptionPanel from '../components/Meeting/TranscriptionPanel';
import LoadingSpinner from '../components/UI/LoadingSpinner';

interface MeetingData {
  id: number;
  title: string;
  roomId: string;
  status: string;
  participants: Array<{
    id: number;
    name: string;
    email: string;
    isOnline: boolean;
  }>;
  organizer: {
    id: number;
    name: string;
    email: string;
  };
  agenda?: string;
  scheduledStartTime: string;
  project?: {
    id: number;
    name: string;
  };
}

const MeetingRoomPage: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  
  // UI States
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isParticipantsOpen, setIsParticipantsOpen] = useState(false);
  const [isTranscriptionOpen, setIsTranscriptionOpen] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  
  // Meeting state
  const [meetingStarted, setMeetingStarted] = useState(false);
  const [meetingStartTime, setMeetingStartTime] = useState<Date | null>(null);
  
  // Refs
  const recordingTimerRef = useRef<NodeJS.Timeout>();
  const meetingTimerRef = useRef<NodeJS.Timeout>();

  // Get meeting data
  const { 
    data: meeting, 
    isLoading: meetingLoading, 
    error: meetingError 
  } = useQuery<MeetingData>(
    ['meeting', roomId], 
    () => meetingAPI.getMeetingByRoomId(roomId!),
    {
      enabled: !!roomId,
      refetchInterval: 30000, // Refetch every 30 seconds
    }
  );

  // WebRTC Hook
  const {
    localVideo,
    remoteVideos,
    isVideoEnabled,
    isAudioEnabled,
    isScreenSharing,
    toggleVideo,
    toggleAudio,
    startScreenShare,
    stopScreenShare,
    endCall,
    joinRoom,
    participants
  } = useWebRTC(roomId!);

  // Speech Recognition Hook
  const {
    transcript,
    isListening,
    startListening,
    stopListening,
    clearTranscript
  } = useSpeechRecognition();

  // Mutations
  const startMeetingMutation = useMutation(
    (meetingId: number) => meetingAPI.startMeeting(meetingId),
    {
      onSuccess: () => {
        setMeetingStarted(true);
        setMeetingStartTime(new Date());
        toast.success('회의가 시작되었습니다.');
      }
    }
  );

  const endMeetingMutation = useMutation(
    (meetingId: number) => meetingAPI.endMeeting(meetingId),
    {
      onSuccess: () => {
        toast.success('회의가 종료되었습니다.');
        navigate('/meetings');
      }
    }
  );

  const updateTranscriptMutation = useMutation(
    ({ meetingId, transcript }: { meetingId: number; transcript: string }) =>
      meetingAPI.updateTranscript(meetingId, transcript)
  );

  // Effects
  useEffect(() => {
    if (roomId) {
      joinRoom();
    }
    
    return () => {
      endCall();
    };
  }, [roomId, joinRoom, endCall]);

  useEffect(() => {
    if (meetingStarted && meetingStartTime) {
      meetingTimerRef.current = setInterval(() => {
        // Update meeting duration display
      }, 1000);
    }
    
    return () => {
      if (meetingTimerRef.current) {
        clearInterval(meetingTimerRef.current);
      }
    };
  }, [meetingStarted, meetingStartTime]);

  useEffect(() => {
    if (isRecording) {
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    }
    
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    };
  }, [isRecording]);

  // Auto-save transcript
  useEffect(() => {
    if (transcript && meeting?.id) {
      const timeoutId = setTimeout(() => {
        updateTranscriptMutation.mutate({
          meetingId: meeting.id,
          transcript
        });
      }, 2000); // Debounce for 2 seconds
      
      return () => clearTimeout(timeoutId);
    }
  }, [transcript, meeting?.id, updateTranscriptMutation]);

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartMeeting = () => {
    if (meeting?.id) {
      startMeetingMutation.mutate(meeting.id);
      startListening();
    }
  };

  const handleEndMeeting = () => {
    if (meeting?.id) {
      stopListening();
      endMeetingMutation.mutate(meeting.id);
    }
  };

  const handleStartRecording = () => {
    setIsRecording(true);
    setRecordingDuration(0);
    toast.success('녹화가 시작되었습니다.');
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    toast.success('녹화가 중지되었습니다.');
  };

  if (meetingLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center text-white">
          <LoadingSpinner size="lg" />
          <p className="mt-4">회의 정보를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (meetingError || !meeting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center text-white">
          <h1 className="text-2xl font-bold mb-4">회의를 찾을 수 없습니다</h1>
          <button
            onClick={() => navigate('/meetings')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            회의 목록으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      {/* Top Bar */}
      <motion.div 
        className="bg-gray-800 px-6 py-4 flex items-center justify-between"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center space-x-4">
          <h1 className="text-xl font-semibold text-white">{meeting.title}</h1>
          {meeting.project && (
            <span className="px-3 py-1 bg-blue-600 text-white text-sm rounded-full">
              {meeting.project.name}
            </span>
          )}
          {isRecording && (
            <div className="flex items-center space-x-2 px-3 py-1 bg-red-600 text-white text-sm rounded-full">
              <Circle className="w-3 h-3 fill-current animate-pulse" />
              <span>녹화 중 {formatDuration(recordingDuration)}</span>
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-4">
          {meetingStarted && meetingStartTime && (
            <div className="flex items-center space-x-2 text-gray-300">
              <Clock className="w-4 h-4" />
              <span className="text-sm">
                {formatDuration(Math.floor((Date.now() - meetingStartTime.getTime()) / 1000))}
              </span>
            </div>
          )}
          
          <button
            onClick={() => setIsParticipantsOpen(!isParticipantsOpen)}
            className="flex items-center space-x-2 px-3 py-2 text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          >
            <Users className="w-4 h-4" />
            <span>{participants.length}</span>
          </button>
          
          <button
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className="p-2 text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Video Area */}
        <motion.div 
          className="flex-1 flex flex-col"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          {isScreenSharing ? (
            <ScreenShareView />
          ) : (
            <VideoGrid
              localVideo={localVideo}
              remoteVideos={remoteVideos}
              participants={participants}
            />
          )}
          
          {/* Controls */}
          <MeetingControls
            isVideoEnabled={isVideoEnabled}
            isAudioEnabled={isAudioEnabled}
            isScreenSharing={isScreenSharing}
            isRecording={isRecording}
            meetingStarted={meetingStarted}
            onToggleVideo={toggleVideo}
            onToggleAudio={toggleAudio}
            onStartScreenShare={startScreenShare}
            onStopScreenShare={stopScreenShare}
            onStartRecording={handleStartRecording}
            onStopRecording={handleStopRecording}
            onStartMeeting={handleStartMeeting}
            onEndMeeting={handleEndMeeting}
            onToggleChat={() => setIsChatOpen(!isChatOpen)}
            onToggleTranscription={() => setIsTranscriptionOpen(!isTranscriptionOpen)}
          />
        </motion.div>

        {/* Side Panels */}
        <AnimatePresence>
          {/* Chat Panel */}
          {isChatOpen && (
            <motion.div
              className="w-80 bg-white border-l border-gray-200"
              initial={{ x: 320 }}
              animate={{ x: 0 }}
              exit={{ x: 320 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
            >
              <ChatPanel roomId={roomId!} />
            </motion.div>
          )}

          {/* Participants Panel */}
          {isParticipantsOpen && (
            <motion.div
              className="w-80 bg-white border-l border-gray-200"
              initial={{ x: 320 }}
              animate={{ x: 0 }}
              exit={{ x: 320 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
            >
              <ParticipantsList 
                participants={meeting.participants}
                organizer={meeting.organizer}
                onClose={() => setIsParticipantsOpen(false)}
              />
            </motion.div>
          )}

          {/* Transcription Panel */}
          {isTranscriptionOpen && (
            <motion.div
              className="w-96 bg-white border-l border-gray-200"
              initial={{ x: 384 }}
              animate={{ x: 0 }}
              exit={{ x: 384 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
            >
              <TranscriptionPanel
                transcript={transcript}
                isListening={isListening}
                onStartListening={startListening}
                onStopListening={stopListening}
                onClearTranscript={clearTranscript}
                onClose={() => setIsTranscriptionOpen(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default MeetingRoomPage;