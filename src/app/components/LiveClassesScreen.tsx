import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Video, Users, MessageSquare, Play, Plus, X, Search, Filter, Mic, MicOff, VideoOff, PhoneOff, MonitorUp } from 'lucide-react';
import { db, auth } from '@/utils/firebase-client';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { toast } from 'sonner';

interface LiveClass {
  id: string;
  title: string;
  hostName: string;
  hostId: string;
  language: string;
  participants: number;
  isActive: boolean;
  createdAt: any;
}

interface Message {
  id: string;
  text: string;
  senderName: string;
  senderId: string;
  timestamp: any;
}

interface LiveClassesScreenProps {
  onXPEarned: (xp: number) => void;
}

export const LiveClassesScreen: React.FC<LiveClassesScreenProps> = ({ onXPEarned }) => {
  const [activeTab, setActiveTab] = useState<'learn' | 'teach'>('learn');
  const [classes, setClasses] = useState<LiveClass[]>([]);
  const [activeClass, setActiveClass] = useState<LiveClass | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [filterLang, setFilterLang] = useState('All');
  
  // Create Class State
  const [newClassTitle, setNewClassTitle] = useState('');
  const [newClassLang, setNewClassLang] = useState('Tamil');

  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const currentUser = auth.currentUser;

  // Start Camera & Mic stream when joining
  useEffect(() => {
    if (activeClass && !localStream) {
      navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        .then((s) => {
          setLocalStream(s);
          if (videoRef.current) {
            videoRef.current.srcObject = s;
          }
        })
        .catch(err => {
          console.error("Camera access error:", err);
          toast.error("Please allow Camera and Microphone permissions!");
          setIsVideoOn(false);
          setIsMicOn(false);
        });
    }
  }, [activeClass, localStream]);

  // Handle stream toggles on/off
  useEffect(() => {
    if (localStream) {
      localStream.getVideoTracks().forEach(track => {
        track.enabled = isVideoOn;
      });
      localStream.getAudioTracks().forEach(track => {
        track.enabled = isMicOn;
      });
      // Re-link the video ref when turning video back on, ONLY if we aren't screen sharing
      if (isVideoOn && !isScreenSharing && videoRef.current && videoRef.current.srcObject !== localStream) {
        videoRef.current.srcObject = localStream;
      }
    }
  }, [isVideoOn, isMicOn, localStream, isScreenSharing]);

  const toggleScreenShare = async () => {
    try {
      if (!isScreenSharing) {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        if (videoRef.current) {
          videoRef.current.srcObject = displayStream;
        }
        setIsScreenSharing(true);
        setIsVideoOn(false); // Pause webcam while sharing

        // Detect when user clicks "Stop sharing" on the browser's floating bar
        displayStream.getVideoTracks()[0].onended = () => {
          stopScreenShare();
        };
      } else {
        stopScreenShare();
      }
    } catch (err) {
      console.error("Screen sharing error:", err);
    }
  };

  const stopScreenShare = () => {
    setIsScreenSharing(false);
    setIsVideoOn(true); // Restart webcam
    if (videoRef.current && localStream) {
       videoRef.current.srcObject = localStream;
    }
  };

  useEffect(() => {
    // Listen to live classes
    const q = query(
      collection(db, 'live_classes'),
      orderBy('createdAt', 'desc')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const clsData: LiveClass[] = [];
      snapshot.forEach((doc) => {
        clsData.push({ id: doc.id, ...doc.data() } as LiveClass);
      });
      setClasses(clsData);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (activeClass) {
      // Listen to class messages
      const q = query(
        collection(db, 'live_classes', activeClass.id, 'messages'),
        orderBy('timestamp', 'asc')
      );
      const unsub = onSnapshot(q, (snapshot) => {
        const msgs: Message[] = [];
        snapshot.forEach((doc) => {
          msgs.push({ id: doc.id, ...doc.data() } as Message);
        });
        setMessages(msgs);
      });
      return () => unsub();
    }
  }, [activeClass]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassTitle.trim() || !currentUser) return;

    try {
      const docRef = await addDoc(collection(db, 'live_classes'), {
        title: newClassTitle,
        hostName: currentUser.displayName || 'Teacher',
        hostId: currentUser.uid,
        language: newClassLang,
        participants: 1,
        isActive: true,
        createdAt: serverTimestamp(),
      });
      
      setNewClassTitle('');
      toast.success('Live class created successfully!');
      setActiveClass({
        id: docRef.id,
        title: newClassTitle,
        hostName: currentUser.displayName || 'Teacher',
        hostId: currentUser.uid,
        language: newClassLang,
        participants: 1,
        isActive: true,
        createdAt: new Date(),
      });
    } catch (error) {
      toast.error('Failed to create class');
    }
  };

  const handleJoinClass = async (cls: LiveClass) => {
    try {
      if (!currentUser) return;
      
      // Increment participants
      const clsRef = doc(db, 'live_classes', cls.id);
      await updateDoc(clsRef, {
        participants: cls.participants + 1
      });
      
      setActiveClass(cls);
      onXPEarned(10);
      toast.success('Joined class! +10 XP earned 🌟');
    } catch (error) {
      toast.error('Failed to join class');
    }
  };

  const handleLeaveClass = async () => {
    if (!activeClass) return;
    try {
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
        setLocalStream(null);
      }
      const clsRef = doc(db, 'live_classes', activeClass.id);
      await updateDoc(clsRef, {
        participants: Math.max(0, activeClass.participants - 1)
      });
      setActiveClass(null);
      setMessages([]);
      setIsVideoOn(true);
      setIsMicOn(true);
      setIsScreenSharing(false);
    } catch (error) {
      console.error(error);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeClass || !currentUser) return;

    try {
      await addDoc(collection(db, 'live_classes', activeClass.id, 'messages'), {
        text: newMessage,
        senderName: currentUser.displayName || 'User',
        senderId: currentUser.uid,
        timestamp: serverTimestamp(),
      });
      setNewMessage('');
    } catch (error) {
      toast.error('Failed to send message');
    }
  };

  const filteredClasses = filterLang === 'All' 
    ? classes 
    : classes.filter(c => c.language === filterLang && c.isActive);

  // If inside a class
  if (activeClass) {
    return (
      <div className="flex flex-col h-[calc(100vh-4rem)] bg-gray-50">
        <div className="bg-white px-4 py-3 shadow-sm flex items-center justify-between z-10">
          <div>
            <h2 className="font-bold text-lg">{activeClass.title}</h2>
            <p className="text-xs text-gray-500">
              Host: {activeClass.hostName} • <span className="text-green-500 font-medium">{activeClass.participants} viewing</span>
            </p>
          </div>
          <button 
            onClick={handleLeaveClass}
            className="p-2 bg-red-100 text-red-600 rounded-full hover:bg-red-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Area */}
        <div className="bg-black text-white relative flex-shrink-0 aspect-video flex flex-col items-center justify-center overflow-hidden">
          {isVideoOn || isScreenSharing ? (
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted // Always muted locally so you don't hear your own echo
              className={`w-full h-full object-cover ${isScreenSharing ? '' : 'scale-x-[-1]'}`} // mirrors the webcam, but keeps screen share readable
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-gray-800 flex items-center justify-center text-3xl font-bold bg-gradient-to-br from-indigo-500 to-purple-500 shadow-xl">
              {currentUser?.displayName?.[0] || 'U'}
            </div>
          )}
          {activeClass.hostId === currentUser?.uid && (
            <div className="absolute top-2 left-2 bg-red-600 text-white text-xs px-2 py-1 rounded animate-pulse font-bold">
              LIVE
            </div>
          )}
          
          {/* Controls Bar */}
          <div className="absolute bottom-4 left-0 right-0 flex justify-center items-center gap-3">
            <button 
              onClick={() => setIsMicOn(!isMicOn)}
              className={`p-3 rounded-full shadow-lg transition-colors ${isMicOn ? 'bg-gray-700 hover:bg-gray-600' : 'bg-red-500 hover:bg-red-600'}`}
            >
              {isMicOn ? <Mic className="w-4 h-4 text-white" /> : <MicOff className="w-4 h-4 text-white" />}
            </button>
            <button 
              onClick={() => setIsVideoOn(!isVideoOn)}
              className={`p-3 rounded-full shadow-lg transition-colors ${isVideoOn ? 'bg-gray-700 hover:bg-gray-600' : 'bg-red-500 hover:bg-red-600'}`}
            >
              {isVideoOn ? <Video className="w-4 h-4 text-white" /> : <VideoOff className="w-4 h-4 text-white" />}
            </button>
            {activeClass.hostId === currentUser?.uid && (
              <button 
                onClick={toggleScreenShare}
                className={`p-3 rounded-full shadow-lg transition-colors ${isScreenSharing ? 'bg-green-500 hover:bg-green-600 animate-pulse' : 'bg-gray-700 hover:bg-gray-600'}`}
              >
                <MonitorUp className="w-4 h-4 text-white" />
              </button>
            )}
            <button 
              onClick={handleLeaveClass}
              className="p-3 bg-red-600 hover:bg-red-700 rounded-full shadow-lg transition-colors"
            >
              <PhoneOff className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex flex-col ${msg.senderId === currentUser?.uid ? 'items-end' : 'items-start'}`}>
              <span className="text-[10px] text-gray-500 ml-1">{msg.senderName}</span>
              <div className={`px-3 py-2 rounded-2xl max-w-[85%] text-sm ${
                msg.senderId === currentUser?.uid 
                  ? 'bg-blue-500 text-white rounded-br-none' 
                  : 'bg-white border border-gray-200 rounded-bl-none shadow-sm'
              }`}>
                {msg.text}
              </div>
            </div>
          ))}
        </div>

        {/* Message Input */}
        <div className="bg-white p-3 border-t">
          <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Chat in class..."
              className="flex-1 bg-gray-100 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button 
              type="submit"
              disabled={!newMessage.trim()}
              className="bg-blue-500 text-white p-2 rounded-full disabled:opacity-50"
            >
              <MessageSquare className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24 px-4 pt-6 max-w-md mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          Live Classes
        </h1>
        <p className="text-sm text-gray-500 mt-1">Learn together in real-time</p>
      </div>

      {/* Tabs */}
      <div className="flex bg-gray-200 p-1 rounded-xl mb-6">
        <button
          onClick={() => setActiveTab('learn')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === 'learn' ? 'bg-white shadow text-blue-600' : 'text-gray-600'
          }`}
        >
          Learn
        </button>
        <button
          onClick={() => setActiveTab('teach')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === 'teach' ? 'bg-white shadow text-purple-600' : 'text-gray-600'
          }`}
        >
          Teach
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'learn' ? (
          <motion.div
            key="learn"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-4"
          >
            {/* Filter */}
            <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-2 scrollbar-hide">
              <Filter className="w-4 h-4 text-gray-500 flex-shrink-0" />
              {['All', 'Tamil', 'Hindi', 'Telugu', 'Odia', 'English'].map(lang => (
                <button
                  key={lang}
                  onClick={() => setFilterLang(lang)}
                  className={`px-3 py-1 text-xs rounded-full whitespace-nowrap transition-colors ${
                    filterLang === lang 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-white border border-gray-200 text-gray-600'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>

            {filteredClasses.length === 0 ? (
              <div className="text-center py-10">
                <div className="bg-gray-100 p-4 rounded-full inline-block mb-3">
                  <Video className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-500">No live classes for this language right now.</p>
                <p className="text-sm text-blue-500 mt-2 cursor-pointer" onClick={() => setActiveTab('teach')}>
                  Why not host one?
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredClasses.filter(c => c.isActive).map(cls => (
                  <motion.div
                    key={cls.id}
                    whileHover={{ scale: 1.02 }}
                    className="bg-white p-4 rounded-xl shadow-sm border border-gray-100"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <span className="text-xs font-semibold px-2 py-1 bg-green-100 text-green-700 rounded mb-2 inline-block">
                          {cls.language}
                        </span>
                        <h3 className="font-bold text-gray-800">{cls.title}</h3>
                        <p className="text-xs text-gray-500 mt-1">Host: {cls.hostName}</p>
                      </div>
                      <div className="flex items-center text-xs text-red-500 font-medium bg-red-50 px-2 py-1 rounded-full animate-pulse">
                        <Users className="w-3 h-3 mr-1" />
                        {cls.participants}
                      </div>
                    </div>
                    <button
                      onClick={() => handleJoinClass(cls)}
                      className="w-full mt-3 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-sm font-medium rounded-lg flex items-center justify-center"
                    >
                      <Play className="w-4 h-4 mr-2" fill="white" />
                      Join Class (+10 XP)
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="teach"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 mb-6">
              <h2 className="font-bold text-lg mb-4 text-gray-800">Start a Live Class</h2>
              <form onSubmit={handleCreateClass} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Class Topic</label>
                  <input
                    type="text"
                    required
                    value={newClassTitle}
                    onChange={(e) => setNewClassTitle(e.target.value)}
                    placeholder="e.g. Basic Tamil Greetings"
                    className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Language</label>
                  <select
                    value={newClassLang}
                    onChange={(e) => setNewClassLang(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
                  >
                    <option value="Tamil">Tamil</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Telugu">Telugu</option>
                    <option value="Odia">Odia</option>
                    <option value="English">English</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-medium rounded-lg flex items-center justify-center hover:opacity-90 transition-opacity shadow-md"
                >
                  <Video className="w-5 h-5 mr-2" />
                  Go Live Now
                </button>
              </form>
            </div>
            
            <div className="bg-purple-50 p-4 rounded-lg flex items-start gap-3">
              <div className="bg-purple-100 p-2 rounded-full mt-1">
                <Users className="w-4 h-4 text-purple-600" />
              </div>
              <div>
                <h4 className="font-medium text-sm text-purple-900">Why teach?</h4>
                <p className="text-xs text-purple-700 mt-1 leading-relaxed">
                  Sharing your knowledge is the best way to master a language. Plus, you help others in their learning journey!
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
