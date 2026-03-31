import React, { useEffect, useState } from 'react';
import { Toaster } from '@/app/components/ui/sonner';
import { AuthScreen } from '@/app/components/AuthScreen';
import { HomeScreen } from '@/app/components/HomeScreen';
import { TranslateScreen } from '@/app/components/TranslateScreen';
import { ScanScreen } from '@/app/components/ScanScreen';
import { ChatbotScreen } from '@/app/components/ChatbotScreen';
import { MessengerScreen } from '@/app/components/MessengerScreen';
import { ProfileScreen } from '@/app/components/ProfileScreen';
import { LiveClassesScreen } from '@/app/components/LiveClassesScreen';
import { BottomNavigation } from '@/app/components/BottomNavigation';
import { onAuthChange, getUserProfile, updateStreak, logout, addXP } from '@/utils/firebase-client';
import { resetChatHistory } from '@/utils/gemini-client';
import { toast } from 'sonner';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentScreen, setCurrentScreen] = useState('home');
  const [userProfile, setUserProfile] = useState<any>(null);
  const [userId, setUserId] = useState<string>('');

  useEffect(() => {
    const unsubscribe = onAuthChange(async (user) => {
      if (user) {
        setIsAuthenticated(true);
        setUserId(user.uid);
        // Load profile from Firestore
        try {
          const profile = await getUserProfile(user.uid);
          setUserProfile(profile || {
            name: user.displayName || 'User',
            email: user.email || '',
            xp: 0,
            level: 'Beginner Explorer',
            streak: 0,
          });
          // Update streak
          const streakResult = await updateStreak(user.uid);
          if (streakResult.streak > 1) {
            toast.success(`🔥 ${streakResult.streak} day streak! Keep it up!`);
          }
        } catch (error) {
          console.error('Profile load error:', error);
        }
      } else {
        setIsAuthenticated(false);
        setUserProfile(null);
        setUserId('');
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAuthSuccess = () => {
    // onAuthChange listener will handle the state update
  };

  const loadUserProfile = async () => {
    if (!userId) return;
    try {
      const profile = await getUserProfile(userId);
      if (profile) setUserProfile(profile);
    } catch (error) {
      console.error('Refresh profile error:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      resetChatHistory();
      setCurrentScreen('home');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleXPEarned = async (xp: number) => {
    if (!userId) return;
    try {
      await addXP(userId, xp, 'activity');
      await loadUserProfile();
    } catch (error) {
      console.error('XP error:', error);
    }
  };

  const handleNavigate = (screen: string) => {
    setCurrentScreen(screen);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-400 via-pink-400 to-blue-400 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-4 border-white border-t-transparent mb-4"></div>
          <p className="text-white text-xl font-semibold">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <AuthScreen onAuthSuccess={handleAuthSuccess} />
        <Toaster richColors position="top-center" />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Main Content */}
      {currentScreen === 'home' && (
        <HomeScreen userProfile={userProfile} onRefresh={loadUserProfile} />
      )}
      {currentScreen === 'translate' && (
        <TranslateScreen onXPEarned={handleXPEarned} />
      )}
      {currentScreen === 'scan' && (
        <ScanScreen onXPEarned={handleXPEarned} />
      )}
      {currentScreen === 'chatbot' && (
        <ChatbotScreen onXPEarned={handleXPEarned} />
      )}
      {currentScreen === 'messenger' && (
        <MessengerScreen 
          currentUserId={userId} 
          currentUserName={userProfile?.name || 'User'} 
        />
      )}
      {currentScreen === 'classes' && (
        <LiveClassesScreen onXPEarned={handleXPEarned} />
      )}
      {currentScreen === 'profile' && (
        <ProfileScreen userProfile={userProfile} onLogout={handleLogout} />
      )}

      {/* Bottom Navigation */}
      <BottomNavigation currentScreen={currentScreen} onNavigate={handleNavigate} />

      {/* Toast Notifications */}
      <Toaster richColors position="top-center" />
    </div>
  );
}
