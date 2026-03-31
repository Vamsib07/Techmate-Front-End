import React, { useState, useEffect, useRef } from 'react';
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Video, VideoOff, Mic, MicOff, Monitor, MonitorOff, Phone,
  Send, Paperclip, Image, MoreVertical, MessageSquare, FileText,
  User, Clock, X, Circle
} from "lucide-react";
import PostSessionModal from "@/components/session/PostSessionModal";

export default function Session() {
  const navigate = useNavigate();
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [showChat, setShowChat] = useState(true);
  const [showNotes, setShowNotes] = useState(false);
  const [message, setMessage] = useState('');
  const [notes, setNotes] = useState('');
  const [sessionTime, setSessionTime] = useState(0);
  const [showPostSessionModal, setShowPostSessionModal] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const messagesEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);

  const urlParams = new URLSearchParams(window.location.search);
  const requestId = urlParams.get('id');

  const { data: request, isLoading: requestLoading } = useQuery({
    queryKey: ['request', requestId],
    queryFn: () => base44.entities.HelpRequest.filter({ id: requestId }),
    enabled: !!requestId
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['messages', requestId],
    queryFn: () => base44.entities.Message.filter({ request_id: requestId }),
    enabled: !!requestId,
    refetchInterval: 3000
  });

  // Error state - no request ID
  if (!requestId) {
    return (
      <div className="h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 bg-red-500/20 rounded-full mx-auto mb-4 flex items-center justify-center">
            <X className="w-10 h-10 text-red-400" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Session Not Found</h2>
          <p className="text-gray-400 mb-6">No session ID provided in URL</p>
          <Button onClick={() => window.location.href = '/Dashboard'} className="bg-blue-600 hover:bg-blue-700">
            Go to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const queryClient = useQueryClient();
  const sendMessageMutation = useMutation({
    mutationFn: async (content) => {
      const user = await base44.auth.me();
      return base44.entities.Message.create({
        request_id: requestId,
        sender_email: user.email,
        content,
        message_type: 'text'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['messages', requestId]);
      setMessage('');
    }
  });

  // Timer
  useEffect(() => {
    const timer = setInterval(() => setSessionTime(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // Recording timer
  useEffect(() => {
    if (!isRecording) return;
    const timer = setInterval(() => setRecordingTime(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, [isRecording]);

  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { mediaSource: 'screen' },
        audio: true
      });

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp8,opus'
      });

      recordedChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const file = new File([blob], `recording-${Date.now()}.webm`, { type: 'video/webm' });
        
        // Upload to private storage
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
        
        // Create recording record
        const user = await base44.auth.me();
        const requestData = request?.[0];
        
        const retentionDate = new Date();
        retentionDate.setDate(retentionDate.getDate() + 90);
        
        await base44.entities.SessionRecording.create({
          request_id: requestId,
          helper_email: user.email,
          user_email: requestData?.user_email,
          recording_url: file_uri,
          duration_seconds: recordingTime,
          file_size_mb: (blob.size / (1024 * 1024)).toFixed(2),
          status: 'available',
          started_at: new Date(Date.now() - recordingTime * 1000).toISOString(),
          ended_at: new Date().toISOString(),
          retention_until: retentionDate.toISOString().split('T')[0]
        });

        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
      setRecordingTime(0);
    } catch (error) {
      console.error('Failed to start recording:', error);
      alert('Failed to start recording. Please allow screen sharing.');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSendMessage = () => {
    if (!message.trim()) return;
    sendMessageMutation.mutate(message);
  };

  const handleEndSession = async () => {
    // Update session status to completed
    await base44.entities.HelpRequest.update(requestId, { status: 'completed' });
    setShowPostSessionModal(true);
  };

  const handlePostSessionSubmit = async (data) => {
    try {
      // Route back to the active chat with the helper after the session ends.
      // `HelpRequest.helper_id` is used throughout the codebase as the helper identifier (email/phone).
      const helperEmail = request?.[0]?.helper_id || request?.[0]?.helper_email || null;
      const inboxUrl = helperEmail
        ? `${createPageUrl("Inbox")}?helperEmail=${encodeURIComponent(helperEmail)}`
        : createPageUrl("Inbox");

      // If skipped (rating is 0), just update status and redirect
      if (data.rating === 0) {
        await base44.entities.HelpRequest.update(requestId, { status: 'completed' });
        setShowPostSessionModal(false);
        navigate(inboxUrl);
        return;
      }

      const user = await base44.auth.me();
      
      // Update request status and rating
      await base44.entities.HelpRequest.update(requestId, {
        rating: data.rating,
        review: data.review,
        status: 'completed'
      });

      // Check and complete referral if this was the first session
      try {
        await base44.functions.invoke('completeReferral', {
          request_id: requestId
        });
      } catch (error) {
        console.log('Referral completion check:', error);
      }
      
      // Create testimonial (pending moderation)
      if (data.createTestimonial && data.review) {
        const requestData = request?.[0];
        await base44.entities.Testimonial.create({
          helper_id: requestData?.helper_id,
          user_email: user.email,
          user_name: user.full_name || 'Anonymous User',
          request_id: requestId,
          rating: data.rating,
          review_text: data.review,
          moderation_status: 'pending',
          session_date: new Date().toISOString()
        });
      }
      
      setShowPostSessionModal(false);
      navigate(inboxUrl);
    } catch (error) {
      console.error('Failed to submit review:', error);
      alert('Failed to submit review. Please try again.');
    }
  };

  return (
    <div className="h-screen bg-gray-900 flex flex-col">
      {/* Top bar */}
      <header className="bg-gray-800 border-b border-gray-700 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-xl flex items-center justify-center">
              <Monitor className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white">TechBuddy</span>
          </div>
          <div className="h-8 w-px bg-gray-700" />
          <div className="flex items-center gap-2 text-gray-300">
            <Clock className="w-4 h-4" />
            <span className="font-mono">{formatTime(sessionTime)}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-3 py-1 bg-emerald-500/20 text-emerald-400 rounded-full text-sm font-medium flex items-center gap-2">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
              Session Active
            </div>
            {isRecording && (
              <div className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-sm font-medium flex items-center gap-2">
                <Circle className="w-2 h-2 fill-red-400 animate-pulse" />
                Recording {formatTime(recordingTime)}
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowChat(!showChat)}
            className={`text-gray-400 hover:text-white ${showChat ? 'bg-gray-700' : ''}`}
          >
            <MessageSquare className="w-5 h-5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowNotes(!showNotes)}
            className={`text-gray-400 hover:text-white ${showNotes ? 'bg-gray-700' : ''}`}
          >
            <FileText className="w-5 h-5" />
          </Button>
          {isRecording ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleStopRecording}
              className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
            >
              <Circle className="w-5 h-5 fill-current" />
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleStartRecording}
              className="text-gray-400 hover:text-white"
            >
              <Circle className="w-5 h-5" />
            </Button>
          )}
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Main video area */}
        <div className="flex-1 relative p-6">
          {/* Remote video (main) */}
          <div className="h-full bg-gray-800 rounded-3xl overflow-hidden flex items-center justify-center relative">
            <div className="text-center">
              <div className="w-32 h-32 bg-gray-700 rounded-full mx-auto mb-6 flex items-center justify-center">
                <User className="w-16 h-16 text-gray-500" />
              </div>
              <p className="text-gray-400 text-lg">Waiting for helper to join...</p>
              <p className="text-gray-500 text-sm mt-2">Your helper will appear here</p>
            </div>

            {/* Local video (picture-in-picture) */}
            <motion.div 
              drag
              dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
              className="absolute bottom-6 right-6 w-48 h-36 bg-gray-700 rounded-2xl overflow-hidden shadow-2xl border-2 border-gray-600"
            >
              <div className="h-full flex items-center justify-center">
                {isVideoOff ? (
                  <VideoOff className="w-8 h-8 text-gray-500" />
                ) : (
                  <div className="text-center">
                    <User className="w-12 h-12 text-gray-500 mx-auto" />
                    <p className="text-xs text-gray-500 mt-1">You</p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          {/* Control bar */}
          <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-gray-800/90 backdrop-blur-lg rounded-2xl p-3 shadow-2xl border border-gray-700">
            <Button
              onClick={() => setIsMuted(!isMuted)}
              className={`
                w-14 h-14 rounded-xl transition-all
                ${isMuted 
                  ? 'bg-red-500 hover:bg-red-600 text-white' 
                  : 'bg-gray-700 hover:bg-gray-600 text-white'
                }
              `}
            >
              {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </Button>
            
            <Button
              onClick={() => setIsVideoOff(!isVideoOff)}
              className={`
                w-14 h-14 rounded-xl transition-all
                ${isVideoOff 
                  ? 'bg-red-500 hover:bg-red-600 text-white' 
                  : 'bg-gray-700 hover:bg-gray-600 text-white'
                }
              `}
            >
              {isVideoOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
            </Button>
            
            <Button
              onClick={() => setIsScreenSharing(!isScreenSharing)}
              className={`
                w-14 h-14 rounded-xl transition-all
                ${isScreenSharing 
                  ? 'bg-blue-500 hover:bg-blue-600 text-white' 
                  : 'bg-gray-700 hover:bg-gray-600 text-white'
                }
              `}
            >
              {isScreenSharing ? <MonitorOff className="w-6 h-6" /> : <Monitor className="w-6 h-6" />}
            </Button>
            
            <div className="w-px h-10 bg-gray-600 mx-2" />
            
            <Button
              onClick={handleEndSession}
              className="w-14 h-14 rounded-xl bg-red-500 hover:bg-red-600 text-white"
            >
              <Phone className="w-6 h-6 rotate-[135deg]" />
            </Button>
          </div>
        </div>

        {/* Sidebar */}
        {(showChat || showNotes) && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 380, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="bg-gray-800 border-l border-gray-700 flex flex-col"
          >
            {/* Sidebar tabs */}
            <div className="flex border-b border-gray-700">
              <button
                onClick={() => { setShowChat(true); setShowNotes(false); }}
                className={`flex-1 py-4 text-sm font-medium transition-colors ${showChat && !showNotes ? 'text-white border-b-2 border-blue-500' : 'text-gray-400'}`}
              >
                Chat
              </button>
              <button
                onClick={() => { setShowNotes(true); setShowChat(false); }}
                className={`flex-1 py-4 text-sm font-medium transition-colors ${showNotes && !showChat ? 'text-white border-b-2 border-blue-500' : 'text-gray-400'}`}
              >
                Notes
              </button>
            </div>

            {/* Chat messages */}
            {showChat && !showNotes && (
              <>
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-4">
                    {messages.length === 0 ? (
                      <div className="text-center py-12">
                        <MessageSquare className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                        <p className="text-gray-500">No messages yet</p>
                        <p className="text-gray-600 text-sm">Start the conversation!</p>
                      </div>
                    ) : (
                      messages.map((msg, i) => (
                        <div key={i} className={`flex ${msg.sender_email === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`
                            max-w-[80%] rounded-2xl px-4 py-3
                            ${msg.sender_email === 'user' 
                              ? 'bg-blue-600 text-white rounded-br-md' 
                              : 'bg-gray-700 text-white rounded-bl-md'
                            }
                          `}>
                            <p>{msg.content}</p>
                          </div>
                        </div>
                      ))
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>

                {/* Message input */}
                <div className="p-4 border-t border-gray-700">
                  <div className="flex items-center gap-2 bg-gray-700 rounded-xl p-2">
                    <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
                      <Paperclip className="w-5 h-5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
                      <Image className="w-5 h-5" />
                    </Button>
                    <Input
                      placeholder="Type a message...++"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      className="flex-1 bg-transparent border-0 text-white placeholder:text-gray-500 focus-visible:ring-0"
                    />
                    <Button 
                      onClick={handleSendMessage}
                      disabled={!message.trim()}
                      className="bg-blue-600 hover:bg-blue-700 rounded-lg"
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </>
            )}

            {/* Notes */}
            {showNotes && !showChat && (
              <div className="flex-1 p-4 flex flex-col">
                <Textarea
                  placeholder="Take notes during the session... These will be included in the session summary."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="flex-1 bg-gray-700 border-gray-600 text-white placeholder:text-gray-500 rounded-xl resize-none"
                />
                <Button className="mt-4 bg-emerald-600 hover:bg-emerald-700">
                  Save Notes
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </div>

      {/* Post-Session Modal */}
      <PostSessionModal
        isOpen={showPostSessionModal}
        onClose={() => setShowPostSessionModal(false)}
        helperName={request?.[0]?.helper_id || 'Your helper'}
        request={request?.[0]}
        onSubmit={handlePostSessionSubmit}
      />
    </div>
  );
}