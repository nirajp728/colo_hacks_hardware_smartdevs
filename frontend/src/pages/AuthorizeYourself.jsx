import React from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, Fingerprint } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function AuthorizeYourself() {
  const { isDarkMode } = useTheme();

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#E8EEF2] dark:bg-slate-900 transition-colors duration-300">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }} 
        animate={{ opacity: 1, scale: 1 }} 
        className="w-full max-w-md bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-[2.5rem] shadow-[0_20px_60px_rgba(0,0,0,0.05)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.3)] border border-white/80 dark:border-slate-700/50 p-10 flex flex-col items-center text-center transition-colors"
      >
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-blue-500 rounded-full animate-ping opacity-20"></div>
          <div className="w-24 h-24 bg-[#F8FAFC] dark:bg-slate-700/50 rounded-full shadow-inner border border-gray-100 dark:border-slate-600 flex items-center justify-center relative z-10">
            <Fingerprint size={40} className="text-blue-500" />
          </div>
        </div>

        <h1 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight mb-2">System Locked</h1>
        <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] leading-relaxed">
          Please scan an authorized RFID tag to access the control panel.
        </p>
      </motion.div>
    </div>
  );
}