import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, ShieldCheck, UserX, Clock } from 'lucide-react';

export default function AlertsLogs() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await fetch('http://localhost:4000/api/security/logs'); // Adjust URL if needed
        const data = await res.json();
        setLogs(data);
      } catch (err) {
        console.error("Failed to fetch logs", err);
      }
    };
    
    fetchLogs();
    // Optional: Set up an interval to refresh logs every few seconds, 
    // or listen to your 'security:update' socket event to trigger a re-fetch!
    const interval = setInterval(fetchLogs, 2000); 
    return () => clearInterval(interval);
  }, []);

  const getIcon = (type) => {
    if (type === 'INTRUDER') return <ShieldAlert className="text-red-500" size={24} />;
    if (type === 'UNAUTHORIZED') return <UserX className="text-orange-500" size={24} />;
    return <ShieldCheck className="text-emerald-500" size={24} />;
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      <h1 className="text-3xl font-black text-slate-800 dark:text-white mb-2">System Alerts & Logs</h1>
      <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mb-8">Recent Security Events</p>

      <div className="flex flex-col gap-4 max-w-4xl">
        {logs.length === 0 ? (
          <p className="text-slate-500">No recent security logs found.</p>
        ) : (
          logs.map((log, index) => (
            <motion.div 
              key={log._id || index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white dark:bg-slate-800 rounded-3xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] border border-white/80 dark:border-slate-700/50 flex items-center gap-5"
            >
              <div className={`w-12 h-12 rounded-full flex items-center justify-center shadow-inner ${
                log.alertType === 'INTRUDER' ? 'bg-red-50 dark:bg-red-500/10' : 
                log.alertType === 'UNAUTHORIZED' ? 'bg-orange-50 dark:bg-orange-500/10' : 
                'bg-emerald-50 dark:bg-emerald-500/10'
              }`}>
                {getIcon(log.alertType)}
              </div>
              
              <div className="flex-1">
                <h3 className="font-bold text-slate-800 dark:text-white text-lg">{log.alertType} ALERT</h3>
                <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">{log.message}</p>
                <p className="text-xs text-slate-400 font-bold mt-2 font-mono bg-slate-100 dark:bg-slate-900 inline-block px-2 py-1 rounded-md">
                  Sensor Array: [{log.sensorArray.join(', ')}]
                </p>
              </div>

              <div className="text-right flex flex-col items-end justify-center">
                <div className="flex items-center gap-1 text-slate-400 mb-1">
                  <Clock size={14} />
                  <span className="text-xs font-bold uppercase">{new Date(log.createdAt).toLocaleDateString()}</span>
                </div>
                <span className="text-sm font-black text-slate-700 dark:text-slate-300">
                  {new Date(log.createdAt).toLocaleTimeString()}
                </span>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}