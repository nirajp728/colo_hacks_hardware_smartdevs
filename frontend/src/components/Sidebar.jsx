import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
// Imported the LogOut icon
import { LayoutGrid, Activity, MessageSquare, Brain, SquareActivity, Sun, Moon, LogOut } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate(); // <-- Added for redirection
  const { isDarkMode, toggleTheme } = useTheme();

  const navItems = [
    { path: '/', icon: LayoutGrid },
    { path: '/alerts', icon: Activity },
    { path: '/chatbot', icon: MessageSquare },
    { path: '/blank', icon: Brain }, 
  ];

  // --- NEW: Logout Function ---
  const handleLogout = () => {
    // 1. Clear the local storage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    // 2. Show a toast notification
    toast.success('Logged out successfully');
    
    // 3. Redirect to the login page
    navigate('/login');
  };

  return (
    <nav className="w-[84px] flex-shrink-0 rounded-[2rem] bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/80 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] flex flex-col items-center py-8 gap-8 z-20 transition-colors duration-300">
      
      <div className="w-12 h-12 bg-[#0F172A] dark:bg-blue-500 rounded-2xl flex items-center justify-center text-white shadow-lg mb-4 transition-colors">
        <SquareActivity size={22} />
      </div>
      
      <div className="flex flex-col gap-4 w-full px-4">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link 
              key={item.path} to={item.path}
              className={`w-full aspect-square flex items-center justify-center rounded-[1.25rem] transition-all duration-300 ${
                isActive 
                  ? 'bg-[#2563EB] text-white shadow-[0_8px_20px_rgba(37,99,235,0.3)] scale-105' 
                  : 'text-[#94a3b8] hover:bg-white dark:hover:bg-slate-700 hover:text-[#1e293b] dark:hover:text-white hover:shadow-sm'
              }`}
            >
              <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
            </Link>
          );
        })}
      </div>

      <div className="mt-auto flex flex-col items-center gap-6">
        
        {/* THEME TOGGLE BUTTON */}
        <button 
          onClick={toggleTheme}
          title="Toggle Theme"
          className="text-[#94a3b8] hover:text-amber-500 dark:hover:text-blue-400 transition-colors p-2 cursor-pointer"
        >
          {isDarkMode ? <Sun size={22} /> : <Moon size={22} />}
        </button>

        {/* LOGOUT BUTTON */}
        <button 
          onClick={handleLogout}
          title="Logout"
          className="text-[#94a3b8] hover:text-red-500 dark:hover:text-red-400 transition-colors p-2 cursor-pointer"
        >
          <LogOut size={22} />
        </button>

        <img src="https://i.pravatar.cc/150?img=11" alt="Profile" className="w-12 h-12 rounded-full border-[3px] border-white dark:border-slate-700 shadow-sm transition-colors" />
      </div>
    </nav>
  );
}