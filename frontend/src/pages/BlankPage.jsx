import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Camera } from 'lucide-react';
import SoftCard from '../components/SoftCard';

export default function BlankPage() {
  const [videoSrc, setVideoSrc] = useState("");

  useEffect(() => {
    // Fetch the URL from your .env file
    const API_URL = import.meta.env.VITE_FLASK_API_URL;

    if (!API_URL) {
      console.error("❌ VITE_FLASK_API_URL is undefined. Check your .env file.");
      return;
    }

    // Cache-busting to ensure a fresh stream
    setVideoSrc(`${API_URL}/video_feed?ts=${Date.now()}`);
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }} 
      animate={{ opacity: 1, x: 0 }} 
      className="flex-1 flex flex-col h-full gap-6 transition-colors duration-300 min-w-0"
    >
      <header className="pt-2 px-2 flex-shrink-0">
        <h1 className="text-[28px] font-bold text-[#1e293b] dark:text-white tracking-tight transition-colors">Live Security Feed</h1>
        <p className="text-[#94a3b8] dark:text-slate-400 text-sm mt-0.5 font-medium transition-colors">Real-time YOLOv8 pose detection and action tracking.</p>
      </header>
      
      {/* Video Feed Container */}
      <SoftCard delay={0.2} className="flex-1 flex flex-col overflow-hidden p-0 relative border border-gray-100 dark:border-slate-700/50 transition-colors bg-black dark:bg-black">
        
        {/* Top Bar of the video player (Overlay) */}
        <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/80 to-transparent p-5 z-10 flex justify-between items-start pointer-events-none">
          <div className="flex items-center gap-2 text-white">
            <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse shadow-[0_0_10px_red]"></div>
            <span className="font-bold text-sm tracking-widest uppercase text-white shadow-black drop-shadow-md">Live</span>
          </div>
          <div className="bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 flex items-center gap-2">
            <Camera size={14} className="text-white" />
            <span className="text-xs font-bold text-white">Cam 01 - Zone A</span>
          </div>
        </div>

        {/* The Actual Video Stream */}
        <div className="w-full h-full bg-[#0F172A] flex items-center justify-center relative">
          
          {videoSrc && (
            <img 
              src={videoSrc} 
              alt="Live YOLO Pose Feed" 
              className="w-full h-full object-cover relative z-0"
              // If the Flask server is off, hide the broken image and show the fallback div
              onError={(e) => {
                  e.target.style.display = 'none';
                  if (e.target.nextElementSibling) {
                      e.target.nextElementSibling.style.display = 'flex';
                  }
              }}
            />
          )}
          
          {/* Fallback UI if backend is offline or loading */}
          <div className={`${videoSrc ? 'hidden' : 'flex'} flex-col items-center justify-center text-slate-500 absolute inset-0 z-0`}>
              <Camera size={48} className="mb-4 opacity-50 text-slate-400" />
              <p className="font-semibold text-lg text-slate-300">Camera Offline</p>
              <p className="text-sm mt-1 text-slate-500">Ensure Flask backend is running at {import.meta.env.VITE_FLASK_API_URL || 'your API URL'}</p>
          </div>
        </div>
        
      </SoftCard>
    </motion.div>
  );
}