import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, SquareActivity, Sun, Moon, ArrowRight, Heart, Activity, Loader2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';

export default function Login() {
  const { isDarkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();
  
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:4000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok) {
        // Save the JWT token and User object to localStorage
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        
        toast.success('Logged in successfully!');
        navigate('/'); // Redirect to dashboard
      } else {
        // 🚨 NEW: Explicit Invalid Login Toaster
        toast.error('Invalid login! Please check your email and password.', {
          duration: 3000,
          style: {
            background: '#ef4444',
            color: '#fff',
            fontWeight: 'bold'
          }
        });
      }
    } catch (error) {
      console.error('Login Error:', error);
      toast.error('Unable to connect to the server.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#E8EEF2] dark:bg-slate-900 transition-colors duration-300">
      <button onClick={toggleTheme} className="absolute top-6 right-6 p-3 bg-white dark:bg-slate-800 rounded-full shadow-sm text-gray-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors">
        {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
        className="w-full max-w-4xl bg-white dark:bg-slate-800 rounded-[2.5rem] shadow-[0_20px_60px_rgba(0,0,0,0.05)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.3)] flex overflow-hidden border border-gray-100 dark:border-slate-700/50 min-h-[600px] transition-colors"
      >
        {/* LEFT SIDE: Form */}
        <div className="flex-1 p-12 flex flex-col justify-center">
          <div className="mb-10">
            <h1 className="text-3xl font-bold text-[#1e293b] dark:text-white tracking-tight mb-2 transition-colors">Welcome back</h1>
            <p className="text-[#94a3b8] dark:text-slate-400 font-medium text-sm transition-colors">Please enter your details to sign in.</p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-5">
            <div>
              <label className="text-xs font-bold text-[#94a3b8] dark:text-slate-400 ml-1 block mb-1.5 transition-colors">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" size={18} />
                <input 
                  type="email" placeholder="niraj@example.com" required
                  value={email} onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#F8FAFC] dark:bg-slate-700/50 border border-gray-100 dark:border-slate-600 rounded-2xl py-3.5 pl-11 pr-4 outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 dark:focus:border-blue-400 text-sm font-medium text-[#1e293b] dark:text-white transition-all"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#94a3b8] dark:text-slate-400 ml-1 block mb-1.5 transition-colors">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" size={18} />
                <input 
                  type="password" placeholder="••••••••" required
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#F8FAFC] dark:bg-slate-700/50 border border-gray-100 dark:border-slate-600 rounded-2xl py-3.5 pl-11 pr-4 outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 dark:focus:border-blue-400 text-sm font-medium text-[#1e293b] dark:text-white transition-all"
                />
              </div>
              <div className="flex justify-between items-center mt-3 px-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                  <span className="text-xs font-medium text-[#94a3b8] dark:text-slate-400">Remember me</span>
                </label>
                <a href="#" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline">Forgot password?</a>
              </div>
            </div>

            <button type="submit" disabled={isLoading} className="mt-4 w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold py-3.5 rounded-2xl shadow-lg shadow-blue-600/20 transition-all flex items-center justify-center gap-2 group">
              {isLoading ? <Loader2 size={18} className="animate-spin" /> : 'Sign In'}
              {!isLoading && <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />}
            </button>
          </form>

          <p className="mt-8 text-center text-sm font-medium text-[#94a3b8] dark:text-slate-400 transition-colors">
            Don't have an account? <Link to="/register" className="text-blue-600 dark:text-blue-400 font-bold hover:underline">Sign up</Link>
          </p>
        </div>

        {/* RIGHT SIDE: Branding Gradient & Floating Cards */}
        <div className="hidden lg:flex flex-1 bg-gradient-to-br from-blue-600 to-indigo-900 relative p-12 flex-col justify-between items-end text-right overflow-hidden">
          <div className="absolute -top-20 -right-20 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl pointer-events-none" />
          
          <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 flex items-center justify-center text-white shadow-xl relative z-20">
            <SquareActivity size={32} />
          </div>

          <div className="absolute top-[80px] left-0 right-0 h-[300px] flex items-center justify-center pointer-events-none z-10">
            <motion.div animate={{ y: [0, -15, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} className="absolute -ml-24 -mt-20 w-56 bg-white/10 backdrop-blur-lg border border-white/20 rounded-3xl p-5 shadow-[0_20px_40px_rgba(0,0,0,0.2)] text-left">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center"><Heart size={18} className="text-red-300 fill-red-400/50" /></div>
                <div><h4 className="text-white font-bold text-sm">Heart Rate</h4><p className="text-blue-200 text-[10px] font-medium">Real-time sync</p></div>
              </div>
              <div className="flex items-baseline gap-1"><span className="text-3xl font-extrabold text-white leading-none">124</span><span className="text-xs font-bold text-blue-200">bpm</span></div>
              <svg className="w-full h-8 mt-3 stroke-blue-300 stroke-[2] fill-none opacity-80" viewBox="0 0 100 30" preserveAspectRatio="none"><path d="M0,15 L10,15 L15,5 L20,25 L25,15 L35,15 L40,10 L45,20 L50,15 L100,15" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </motion.div>

            <motion.div animate={{ y: [0, 15, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }} className="absolute ml-32 mt-32 w-48 bg-white/10 backdrop-blur-lg border border-white/20 rounded-3xl p-5 shadow-[0_20px_40px_rgba(0,0,0,0.2)] text-left">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-blue-400/20 flex items-center justify-center"><Activity size={18} className="text-blue-300" /></div>
                <div><h4 className="text-white font-bold text-sm">SpO2 Level</h4><p className="text-emerald-300 text-[10px] font-bold uppercase tracking-wider">Healthy</p></div>
              </div>
              <div className="flex items-baseline gap-1"><span className="text-3xl font-extrabold text-white leading-none">98</span><span className="text-xs font-bold text-blue-200">%</span></div>
            </motion.div>
          </div>

          <div className="relative z-20 max-w-sm">
            <h2 className="text-3xl font-bold text-white mb-4">Your health, monitored seamlessly.</h2>
            <p className="text-blue-100/80 font-medium leading-relaxed">Access real-time vitals, intelligent AI insights, and connected device tracking all in one modern workspace.</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}