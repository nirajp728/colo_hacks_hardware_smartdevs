import React from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Unauthorized() {
  const navigate = useNavigate();

  const handleManualDismiss = () => {
    // If they click dismiss, send them back to login (or authorize if not unlocked)
    const token = localStorage.getItem('token');
    navigate(token ? '/' : '/login');
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-red-50 dark:bg-red-950/20 transition-colors duration-300">
      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }} 
        className="w-full max-w-lg bg-white dark:bg-slate-800 rounded-[2.5rem] shadow-[0_30px_80px_rgba(239,68,68,0.15)] border-2 border-red-500/20 p-10 flex flex-col items-center text-center transition-colors"
      >
        <div className="w-20 h-20 bg-red-100 dark:bg-red-500/10 rounded-full flex items-center justify-center mb-6 shadow-inner">
          <ShieldAlert size={36} className="text-red-500" />
        </div>

        <h1 className="text-3xl font-black text-slate-800 dark:text-white tracking-tight mb-2">Access Denied</h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mb-8">
          The scanned RFID tag does not have the required permissions to access this facility. This incident has been logged.
        </p>

        {/* 🚨 Manual Shutdown Button */}
        <button 
          onClick={handleManualDismiss}
          className="w-full py-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-white font-black rounded-2xl transition-colors flex items-center justify-center gap-2"
        >
          <X size={18} />
          Acknowledge & Dismiss
        </button>
      </motion.div>
    </div>
  );
}