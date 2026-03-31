import React from 'react';
import { motion } from 'motion/react';
import { Home, Languages, Camera, Bot, MessageCircle, User, Video } from 'lucide-react';

interface BottomNavigationProps {
  currentScreen: string;
  onNavigate: (screen: string) => void;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({ 
  currentScreen, 
  onNavigate 
}) => {
  const navItems = [
    { id: 'home', icon: Home, label: 'Home', color: 'from-purple-500 to-pink-500' },
    { id: 'translate', icon: Languages, label: 'Translate', color: 'from-blue-500 to-purple-500' },
    { id: 'scan', icon: Camera, label: 'Scan', color: 'from-green-500 to-teal-500' },
    { id: 'classes', icon: Video, label: 'Classes', color: 'from-red-500 to-orange-500' },
    { id: 'chatbot', icon: Bot, label: 'AI Chat', color: 'from-pink-500 to-purple-500' },
    { id: 'messenger', icon: MessageCircle, label: 'Messages', color: 'from-blue-500 to-indigo-500' },
    { id: 'profile', icon: User, label: 'Profile', color: 'from-purple-500 to-indigo-500' },
  ];

  // Show only 5 items at a time on mobile
  const displayItems = navItems.slice(0, 5);

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
      <div className="flex justify-around items-center h-16 px-2">
        {displayItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentScreen === item.id;

          return (
            <motion.button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="flex flex-col items-center justify-center flex-1 h-full relative"
              whileTap={{ scale: 0.95 }}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-gradient-to-r rounded-lg opacity-10"
                  style={{
                    backgroundImage: `linear-gradient(to right, ${item.color})`,
                  }}
                  initial={false}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              )}
              
              <div className={`relative ${
                isActive 
                  ? `bg-gradient-to-r ${item.color} bg-clip-text text-transparent` 
                  : 'text-gray-400'
              }`}>
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[2]'}`} 
                  style={isActive ? {
                    stroke: 'url(#gradient)',
                  } : {}} 
                />
                <svg width="0" height="0">
                  <defs>
                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" style={{ stopColor: '#a855f7', stopOpacity: 1 }} />
                      <stop offset="100%" style={{ stopColor: '#ec4899', stopOpacity: 1 }} />
                    </linearGradient>
                  </defs>
                </svg>
              </div>

              <span className={`text-xs mt-1 font-medium ${
                isActive 
                  ? `bg-gradient-to-r ${item.color} bg-clip-text text-transparent` 
                  : 'text-gray-400'
              }`}>
                {item.label}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Additional nav items accessible via horizontal scroll on mobile */}
      {navItems.length > 5 && (
        <div className="flex overflow-x-auto px-4 pb-2 gap-2 scrollbar-hide">
          {navItems.slice(5).map((item) => {
            const Icon = item.icon;
            const isActive = currentScreen === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap ${
                  isActive
                    ? `bg-gradient-to-r ${item.color} text-white`
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
