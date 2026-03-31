import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, ArrowLeft, Users, Globe } from 'lucide-react';
import { Card, CardContent } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Switch } from '@/app/components/ui/switch';
import { Label } from '@/app/components/ui/label';
import { Avatar, AvatarFallback } from '@/app/components/ui/avatar';
import { Badge } from '@/app/components/ui/badge';
import { toast } from 'sonner';
import { translate } from '@/utils/gemini-client';

interface Message {
  id: string;
  senderId: string;
  recipientId: string;
  message: string;
  timestamp: string;
  read: boolean;
  autoTranslate?: boolean;
}

interface Conversation {
  userId: string;
  userName: string;
  lastMessage: string;
  timestamp: string;
  unread: number;
}

interface MessengerScreenProps {
  currentUserId: string;
  currentUserName: string;
}

export const MessengerScreen: React.FC<MessengerScreenProps> = ({ 
  currentUserId, 
  currentUserName 
}) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [autoTranslate, setAutoTranslate] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      loadMessages(selectedConversation.userId);
    }
  }, [selectedConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadConversations = async () => {
    // Mock conversations for demo
    const mockConversations: Conversation[] = [
      {
        userId: 'user1',
        userName: 'Priya',
        lastMessage: 'வணக்கம்! How are you?',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        unread: 2,
      },
      {
        userId: 'user2',
        userName: 'Ravi',
        lastMessage: 'Let\'s practice Tamil together!',
        timestamp: new Date(Date.now() - 7200000).toISOString(),
        unread: 0,
      },
      {
        userId: 'user3',
        userName: 'Meena',
        lastMessage: 'Thanks for the translation help!',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        unread: 1,
      },
    ];

    setConversations(mockConversations);
  };

  const loadMessages = async (otherUserId: string) => {
    setIsLoading(true);
    // Mock messages for demo
    const mockMessages: Message[] = [
      {
        id: '1',
        senderId: otherUserId,
        recipientId: currentUserId,
        message: 'வணக்கம்! Hello!',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        read: true,
      },
      {
        id: '2',
        senderId: currentUserId,
        recipientId: otherUserId,
        message: 'Hi! நான் தமிழ் கற்றுக்கொண்டிருக்கிறேன்',
        timestamp: new Date(Date.now() - 3300000).toISOString(),
        read: true,
      },
      {
        id: '3',
        senderId: otherUserId,
        recipientId: currentUserId,
        message: 'That\'s great! Keep practicing!',
        timestamp: new Date(Date.now() - 3000000).toISOString(),
        read: true,
      },
    ];

    setMessages(mockMessages);
    setIsLoading(false);
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !selectedConversation) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      senderId: currentUserId,
      recipientId: selectedConversation.userId,
      message: inputMessage,
      timestamp: new Date().toISOString(),
      read: false,
      autoTranslate,
    };

    setMessages(prev => [...prev, newMessage]);
    setInputMessage('');
    toast.success('Message sent! 💌');
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (selectedConversation) {
    return (
      <div className="flex flex-col h-screen pb-20">
        {/* Chat Header */}
        <div className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-4 py-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSelectedConversation(null)}
              className="text-white hover:bg-white/20"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <Avatar className="w-10 h-10 bg-white">
              <AvatarFallback className="bg-gradient-to-br from-purple-400 to-pink-400 text-white">
                {getInitials(selectedConversation.userName)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h2 className="font-semibold">{selectedConversation.userName}</h2>
              <p className="text-xs text-white/80">Active now</p>
            </div>
          </div>

          {/* Auto-translate toggle */}
          <div className="flex items-center justify-center gap-2 mt-3 pt-3 border-t border-white/20">
            <Globe className="w-4 h-4" />
            <Label htmlFor="auto-translate" className="text-sm cursor-pointer">
              Auto-translate messages
            </Label>
            <Switch
              id="auto-translate"
              checked={autoTranslate}
              onCheckedChange={setAutoTranslate}
              className="data-[state=checked]:bg-white"
            />
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-gray-50">
          {isLoading ? (
            <div className="flex justify-center items-center h-full">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-purple-500 border-t-transparent" />
            </div>
          ) : (
            <>
              <AnimatePresence>
                {messages.map((message) => {
                  const isOwn = message.senderId === currentUserId;
                  return (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                          isOwn
                            ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white'
                            : 'bg-white text-gray-800 shadow-sm'
                        }`}
                      >
                        <p className="text-sm">{message.message}</p>
                        {message.autoTranslate && (
                          <p className={`text-xs mt-1 pt-1 border-t ${
                            isOwn ? 'border-white/30 text-white/80' : 'border-gray-200 text-gray-500'
                          }`}>
                            🌐 [Auto-translated]
                          </p>
                        )}
                        <p className={`text-xs mt-1 ${isOwn ? 'text-white/70' : 'text-gray-400'}`}>
                          {formatTime(message.timestamp)}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Area */}
        <div className="border-t bg-white p-4">
          <div className="flex gap-2">
            <Input
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder={autoTranslate ? 'Type in any language...' : 'Type a message...'}
              className="flex-1"
            />
            <Button
              onClick={handleSendMessage}
              disabled={!inputMessage.trim()}
              className="bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600"
              size="icon"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-20 px-4 pt-4 space-y-4">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-2">
          Messages 💬
        </h1>
        <p className="text-gray-600">Connect with fellow learners</p>
      </motion.div>

      {/* Conversations List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-3"
      >
        {conversations.length === 0 ? (
          <Card>
            <CardContent className="pt-6 pb-6 text-center">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600">No conversations yet</p>
              <p className="text-sm text-gray-500 mt-2">
                Connect with other learners to start chatting!
              </p>
            </CardContent>
          </Card>
        ) : (
          conversations.map((conversation, index) => (
            <motion.div
              key={conversation.userId}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => setSelectedConversation(conversation)}
              >
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="w-12 h-12">
                      <AvatarFallback className="bg-gradient-to-br from-indigo-400 to-purple-400 text-white">
                        {getInitials(conversation.userName)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-semibold text-sm">{conversation.userName}</h3>
                        <span className="text-xs text-gray-500">{formatTime(conversation.timestamp)}</span>
                      </div>
                      <p className="text-sm text-gray-600 truncate">{conversation.lastMessage}</p>
                    </div>
                    {conversation.unread > 0 && (
                      <Badge className="bg-indigo-500">{conversation.unread}</Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))
        )}
      </motion.div>

      {/* Info Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card className="bg-gradient-to-r from-blue-50 to-purple-50">
          <CardContent className="pt-6 pb-6">
            <div className="flex gap-3">
              <div className="text-2xl">🌟</div>
              <div>
                <h3 className="font-semibold text-purple-800 mb-1">Safe & Friendly</h3>
                <p className="text-sm text-purple-700">
                  Our messenger is moderated to keep everyone safe. Practice languages together! 🤝
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};
