import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

export default function Layout() {
  return (
    <div className="flex h-screen w-full p-4 gap-6 bg-[#E8EEF2] dark:bg-slate-900 transition-colors duration-300 overflow-hidden box-border font-sans text-gray-800 dark:text-gray-100">
      <Sidebar />
      <div className="flex-1 overflow-hidden relative">
        <Outlet />
      </div>
    </div>
  );
}