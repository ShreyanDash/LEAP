import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Trophy, Flame, Star, TrendingUp, BookOpen, MessageCircle, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Progress } from '@/app/components/ui/progress';

interface HomeScreenProps {
  userProfile: any;
  onRefresh: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ userProfile, onRefresh }) => {
  const [recentActivities, setRecentActivities] = useState<any[]>([]);

  useEffect(() => {
    // Load recent activities (mock for now)
    const mockActivities = [
      { icon: '📖', text: 'Read "The Little Star"', xp: 50, time: '2 hours ago' },
      { icon: '🔤', text: 'Translated 5 sentences', xp: 25, time: '5 hours ago' },
      { icon: '📸', text: 'Scanned an image', xp: 30, time: 'Yesterday' },
    ];
    setRecentActivities(mockActivities);
  }, []);

  const xpToNextLevel = ((userProfile?.level || 1) * 100);
  const currentLevelXP = (userProfile?.xp || 0) % 100;
  const progressPercentage = (currentLevelXP / 100) * 100;

  const getLevelTitle = (level: number) => {
    if (level < 5) return 'Beginner Explorer';
    if (level < 10) return 'Language Learner';
    if (level < 20) return 'Word Wizard';
    if (level < 30) return 'Translation Master';
    return 'Language Legend';
  };

  return (
    <div className="pb-20 px-4 pt-4 space-y-4">
      {/* Welcome Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="bg-gradient-to-br from-purple-500 to-pink-500 text-white border-none shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center gap-2">
              <span className="text-3xl">👋</span>
              Welcome back, {userProfile?.name || 'Learner'}!
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-white/90 text-lg">
              Ready to continue your amazing learning journey? ✨
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="grid grid-cols-2 gap-4"
      >
        {/* XP Card */}
        <Card className="bg-gradient-to-br from-yellow-400 to-orange-400 text-white border-none">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <Star className="w-8 h-8 mb-2" />
              <p className="text-3xl font-bold">{userProfile?.xp || 0}</p>
              <p className="text-sm text-white/90">Total XP</p>
            </div>
          </CardContent>
        </Card>

        {/* Streak Card */}
        <Card className="bg-gradient-to-br from-red-400 to-pink-400 text-white border-none">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <Flame className="w-8 h-8 mb-2" />
              <p className="text-3xl font-bold">{userProfile?.streak || 0}</p>
              <p className="text-sm text-white/90">Day Streak</p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Level Progress */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-500" />
              Level {userProfile?.level || 1} - {getLevelTitle(userProfile?.level || 1)}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Progress to Level {(userProfile?.level || 1) + 1}</span>
                <span className="font-semibold text-purple-600">{currentLevelXP}/100 XP</span>
              </div>
              <Progress value={progressPercentage} className="h-3" />
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <TrendingUp className="w-4 h-4" />
              <span>Keep learning to reach the next level! 🎯</span>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Badges Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-500" />
              Your Badges
            </CardTitle>
          </CardHeader>
          <CardContent>
            {userProfile?.badges && userProfile.badges.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {userProfile.badges.map((badge: any, index: number) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="text-sm py-2 px-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white"
                  >
                    🏆 {badge.name}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">
                Start learning to earn your first badge! 🌟
              </p>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentActivities.map((activity, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{activity.icon}</span>
                    <div>
                      <p className="font-medium text-sm">{activity.text}</p>
                      <p className="text-xs text-gray-500">{activity.time}</p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="bg-yellow-100 text-yellow-700">
                    +{activity.xp} XP
                  </Badge>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Quick Start</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col items-center text-center p-4 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg">
                <BookOpen className="w-8 h-8 text-blue-600 mb-2" />
                <p className="text-sm font-medium text-blue-800">Read a Book</p>
              </div>
              <div className="flex flex-col items-center text-center p-4 bg-gradient-to-br from-green-100 to-green-200 rounded-lg">
                <MessageCircle className="w-8 h-8 text-green-600 mb-2" />
                <p className="text-sm font-medium text-green-800">Chat with AI</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};
