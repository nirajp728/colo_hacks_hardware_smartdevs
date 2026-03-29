import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, Video, PhoneCall, AlertTriangle } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Intruder() {
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#E8EEF2] dark:bg-slate-900 transition-colors duration-300 relative overflow-hidden">
      
      {/* Background Pulsing Red Glow */}
      <motion.div 
        animate={{ opacity: [0.1, 0.3, 0.1], scale: [1, 1.2, 1] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        className="absolute w-[800px] h-[800px] bg-red-600/30 rounded-full blur-[120px] pointer-events-none"
      />

      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }} 
        animate={{ opacity: 1, scale: 1 }} 
        transition={{ duration: 0.4, type: "spring", bounce: 0.5 }}
        className="relative z-10 w-full max-w-2xl bg-white dark:bg-slate-800 rounded-[2.5rem] shadow-[0_20px_60px_rgba(220,38,38,0.15)] dark:shadow-[0_20px_60px_rgba(220,38,38,0.3)] flex flex-col items-center text-center overflow-hidden border border-red-100 dark:border-red-900/50 transition-colors"
      >
        {/* Top Red Bar */}
        <div className="w-full bg-gradient-to-r from-red-600 to-red-700 p-8 flex flex-col items-center">
          <motion.div 
            animate={{ rotate: [0, -10, 10, -10, 10, 0] }}
            transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 2 }}
            className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center text-white mb-4 shadow-lg border border-white/30"
          >
            <ShieldAlert size={40} />
          </motion.div>
          <h1 className="text-3xl font-extrabold text-white tracking-widest uppercase">Intruder Detected</h1>
          <p className="text-red-100 font-medium mt-2">Security breach in progress. System locked.</p>
        </div>

        {/* Content Area */}
        <div className="p-10 w-full flex flex-col items-center">
          <div className="bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-2xl p-6 flex items-start gap-4 mb-8 text-left w-full">
            <AlertTriangle className="text-red-600 dark:text-red-400 mt-1 flex-shrink-0" size={24} />
            <div>
              <h3 className="text-red-800 dark:text-red-400 font-bold text-lg">Unrecognized presence in Zone A</h3>
              <p className="text-red-600/80 dark:text-red-300/70 text-sm mt-1 font-medium">The visual pose-detection system has identified a person not matching any registered patient or staff profiles.</p>
              <p className="text-xs text-red-500 dark:text-red-400/50 mt-3 font-bold">Timestamp: {new Date().toLocaleTimeString()}</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 w-full">
            <button className="flex-1 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-[#1e293b] dark:text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2">
              <Video size={20} />
              View Cameras
            </button>
            <button className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-red-600/30 transition-all flex items-center justify-center gap-2">
              <PhoneCall size={20} />
              Alert Security
            </button>
          </div>
          
          <button onClick={() => navigate('/')} className="mt-6 text-sm font-bold text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
            Dismiss Alarm (Admin Only)
          </button>
        </div>
      </motion.div>
    </div>
  );
}