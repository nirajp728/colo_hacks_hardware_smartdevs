import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// Import Layout
import Layout from './components/Layout';

// Import Pages
import Dashboard from './pages/Dashboard';
import AlertsLogs from './pages/AlertsLogs';
import Chatbot from './pages/Chatbot';
import BlankPage from './pages/BlankPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="alerts" element={<AlertsLogs />} />
          <Route path="chatbot" element={<Chatbot />} />
          <Route path="blank" element={<BlankPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}