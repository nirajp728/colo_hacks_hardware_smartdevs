import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { Toaster } from 'react-hot-toast';

import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import AlertsLogs from './pages/AlertsLogs';
import Chatbot from './pages/Chatbot';
import BlankPage from './pages/BlankPage';

import Login from './pages/Login';
import Register from './pages/Register';
import Intruder from './pages/Intruder';       
import Unauthorized from './pages/Unauthorized'; 
import AuthorizeYourself from './pages/AuthorizeYourself'; // 👈 NEW
import SecurityMonitor from './components/SecurityMonitor';

// ==========================================
// 🔒 PROTECTED ROUTE (Requires Login)
// ==========================================
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/login" replace />;
  return children;
};

// ==========================================
// 🚪 DOOR GUARD (Requires RFID = 2 to see Login)
// ==========================================
const DoorGuard = ({ children }) => {
  const token = localStorage.getItem('token');
  const isUnlocked = sessionStorage.getItem('doorUnlocked') === 'true';

  if (token) return <Navigate to="/" replace />; // Already logged in
  if (!isUnlocked) return <Navigate to="/authorizeYourself" replace />; // Hasn't scanned RFID yet

  return children; 
};

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Toaster position="top-right" reverseOrder={false} />
        
        {/* 🕵️ Security Observer running in the background */}
        <SecurityMonitor /> 
        
        <Routes>
          {/* INITIAL SECURITY GATE */}
          <Route path="/authorizeYourself" element={<AuthorizeYourself />} />

          {/* PUBLIC AUTH ROUTES (Protected by DoorGuard) */}
          <Route path="/login" element={<DoorGuard><Login /></DoorGuard>} />
          <Route path="/register" element={<DoorGuard><Register /></DoorGuard>} />
          
          {/* EMERGENCY ROUTES */}
          <Route path="/intruder" element={<Intruder />} />        
          <Route path="/unauthorized" element={<Unauthorized />} /> 

          {/* MAIN APP ROUTES */}
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="alerts" element={<AlertsLogs />} />
            <Route path="chatbot" element={<Chatbot />} />
            <Route path="blank" element={<BlankPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}