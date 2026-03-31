import React from 'react';
import { motion } from 'motion/react';
import { LogOut, Award, TrendingUp, Flame, Star, Settings, User as UserIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Progress } from '@/app/components/ui/progress';
import { Avatar, AvatarFallback } from '@/app/components/ui/avatar';
import { Separator } from '@/app/components/ui/separator';
import { toast } from 'sonner';
import { logout } from '@/utils/firebase-client';

interface ProfileScreenProps {
  userProfile: any;
  onLogout: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ userProfile, onLogout }) => {
  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully! 👋');
      onLogout();
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to logout');
    }
  };

  const getLevelTitle = (level: number) => {
    if (level < 5) return 'Beginner Explorer';
    if (level < 10) return 'Language Learner';
    if (level < 20) return 'Word Wizard';
    if (level < 30) return 'Translation Master';
    return 'Language Legend';
  };

  const getAgeGroupLabel = (ageGroup: string) => {
    switch (ageGroup) {
      case 'kids': return 'Kids (6-12)';
      case 'teen': return 'Teenagers (13-17)';
      case 'young-adult': return 'Young Adults (18+)';
      default: return ageGroup;
    }
  };

  const getInitials = (name: string) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U';
  };

  const xpToNextLevel = ((userProfile?.level || 1) * 100);
  const currentLevelXP = (userProfile?.xp || 0) % 100;
  const progressPercentage = (currentLevelXP / 100) * 100;

  return (
    <div className="pb-20 px-4 pt-4 space-y-4">
      {/* Profile Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="bg-gradient-to-br from-purple-500 to-pink-500 text-white border-none">
          <CardContent className="pt-6 pb-6">
            <div className="flex flex-col items-center text-center">
              <Avatar className="w-24 h-24 mb-4 border-4 border-white">
                <AvatarFallback className="bg-gradient-to-br from-yellow-400 to-orange-400 text-white text-3xl font-bold">
                  {getInitials(userProfile?.name)}
                </AvatarFallback>
              </Avatar>
              <h1 className="text-2xl font-bold mb-1">{userProfile?.name || 'Learner'}</h1>
              <p className="text-white/90 text-sm mb-3">{userProfile?.email}</p>
              <Badge className="bg-white text-purple-600 hover:bg-white/90">
                {getAgeGroupLabel(userProfile?.ageGroup)}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-3 gap-3"
      >
        <Card className="text-center">
          <CardContent className="pt-4 pb-4">
            <div className="flex flex-col items-center">
              <Star className="w-6 h-6 text-yellow-500 mb-2" />
              <p className="text-2xl font-bold">{userProfile?.xp || 0}</p>
              <p className="text-xs text-gray-600">Total XP</p>
            </div>
          </CardContent>
        </Card>

        <Card className="text-center">
          <CardContent className="pt-4 pb-4">
            <div className="flex flex-col items-center">
              <Flame className="w-6 h-6 text-red-500 mb-2" />
              <p className="text-2xl font-bold">{userProfile?.streak || 0}</p>
              <p className="text-xs text-gray-600">Day Streak</p>
            </div>
          </CardContent>
        </Card>

        <Card className="text-center">
          <CardContent className="pt-4 pb-4">
            <div className="flex flex-col items-center">
              <TrendingUp className="w-6 h-6 text-green-500 mb-2" />
              <p className="text-2xl font-bold">{userProfile?.level || 1}</p>
              <p className="text-xs text-gray-600">Level</p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Level Progress */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Award className="w-5 h-5 text-purple-500" />
              Your Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-purple-600">Level {userProfile?.level || 1}</p>
                <p className="text-sm text-gray-600">{getLevelTitle(userProfile?.level || 1)}</p>
              </div>
              <Badge variant="secondary" className="text-sm">
                {currentLevelXP}/{xpToNextLevel} XP
              </Badge>
            </div>
            <Progress value={progressPercentage} className="h-3" />
            <p className="text-xs text-gray-500 text-center">
              {100 - currentLevelXP} XP to Level {(userProfile?.level || 1) + 1}
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Badges */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Award className="w-5 h-5 text-yellow-500" />
              Achievements ({userProfile?.badges?.length || 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {userProfile?.badges && userProfile.badges.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {userProfile.badges.map((badge: any, index: number) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.4 + index * 0.05 }}
                  >
                    <Card className="bg-gradient-to-br from-yellow-50 to-orange-50 border-yellow-200">
                      <CardContent className="pt-4 pb-4 text-center">
                        <div className="text-3xl mb-2">🏆</div>
                        <p className="font-semibold text-sm text-yellow-800">{badge.name}</p>
                        <p className="text-xs text-yellow-600 mt-1">{badge.description}</p>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <Award className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">No badges earned yet</p>
                <p className="text-gray-400 text-xs mt-1">Keep learning to unlock achievements!</p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Account Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserIcon className="w-5 h-5 text-blue-500" />
              Account Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Name</span>
              <span className="font-medium text-sm">{userProfile?.name}</span>
            </div>
            <Separator />
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Email</span>
              <span className="font-medium text-sm">{userProfile?.email}</span>
            </div>
            <Separator />
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Age Group</span>
              <span className="font-medium text-sm">{getAgeGroupLabel(userProfile?.ageGroup)}</span>
            </div>
            <Separator />
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Member Since</span>
              <span className="font-medium text-sm">
                {new Date(userProfile?.createdAt).toLocaleDateString()}
              </span>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="space-y-3 pb-4"
      >
        <Button
          variant="outline"
          className="w-full"
          onClick={() => toast.info('Settings coming soon!')}
        >
          <Settings className="w-4 h-4 mr-2" />
          Settings
        </Button>

        <Button
          variant="destructive"
          className="w-full"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Logout
        </Button>
      </motion.div>
    </div>
  );
};
