import React from 'react';
import { motion } from 'motion/react';

export const LoadingSpinner: React.FC = () => {
  return (
    <div className="flex items-center justify-center">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full"
      />
    </div>
  );
};
