import React, { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Send, User, Video } from "lucide-react";

export default function HelperMessaging({ helper, userIssue, onBack, onStartVideo }) {
  const [message, setMessage] = useState('');
  const messagesEndRef = useRef(null);
  const [requestId, setRequestId] = useState(null);

  const queryClient = useQueryClient();

  useEffect(() => {
    // Create a help request when messaging starts
    const createRequest = async () => {
      const user = await base44.auth.me();
      const request = await base44.entities.HelpRequest.create({
        user_email: user.email,
        helper_id: helper.id,
        description: userIssue,
        category: 'iphone_help', // This should be determined from the issue
        urgency: 'now',
        session_duration: '60',
        status: 'matched'
      });
      setRequestId(request.id);
    };
    createRequest();
  }, [helper, userIssue]);

  const { data: messages = [] } = useQuery({
    queryKey: ['messages', requestId],
    queryFn: () => base44.entities.Message.filter({ request_id: requestId }),
    enabled: !!requestId,
    refetchInterval: 2000
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content) => {
      const user = await base44.auth.me();
      return base44.entities.Message.create({
        request_id: requestId,
        sender_email: user.email,
        recipient_email: helper.user_email,
        content,
        message_type: 'text'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['messages', requestId]);
      setMessage('');
    }
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!message.trim() || !requestId) return;
    sendMessageMutation.mutate(message);
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-gray-200">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        
        <div className="w-10 h-10 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
          {helper.profile_picture_url ? (
            <img src={helper.profile_picture_url} alt={helper.display_name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <User className="w-5 h-5 text-gray-400" />
            </div>
          )}
        </div>
        
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900">{helper.display_name}</h3>
          <p className="text-xs text-gray-500">Typically responds in minutes</p>
        </div>

        <Button
          onClick={() => onStartVideo(requestId)}
          className="bg-emerald-600 hover:bg-emerald-700 gap-2 rounded-xl"
        >
          <Video className="w-4 h-4" />
          Start Video Session
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Initial issue */}
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
          <p className="text-sm text-blue-900 font-medium mb-1">Your issue:</p>
          <p className="text-sm text-blue-700">{userIssue}</p>
        </div>

        {messages.map((msg, i) => {
          const isUser = msg.sender_email !== helper.user_email;
          return (
            <div key={i} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div className={`
                max-w-[75%] rounded-2xl px-4 py-3
                ${isUser ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-900'}
              `}>
                <p className="text-sm">{msg.content}</p>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex gap-2">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type your message..."
            className="flex-1 rounded-xl"
          />
          <Button
            onClick={handleSend}
            disabled={!message.trim()}
            className="bg-gray-900 hover:bg-gray-800 rounded-xl px-6"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}