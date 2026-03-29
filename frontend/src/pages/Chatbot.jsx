import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
// Added Trash2 icon for the clear chat button
import { SquareActivity, Send, Loader2, Trash2 } from 'lucide-react';
import SoftCard from '../components/SoftCard';
import { GoogleGenAI } from '@google/genai';

// Initialize the SDK using your Vite environment variable
const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });

// We extract the initial greeting so we can easily reuse it when clearing the chat
const INITIAL_GREETING = {
  role: 'model',
  text: 'Hello! I am your AI Health Assistant. How are you feeling today?',
  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
};

export default function Chatbot() {
  const [messages, setMessages] = useState([INITIAL_GREETING]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when messages change
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // --- NEW: Clear Chat Function ---
  const handleClearChat = () => {
    // Reset to only the initial greeting, updating the time
    setMessages([{
      ...INITIAL_GREETING,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }]);
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setIsLoading(true);

    // 1. Add User Message to UI
    setMessages(prev => [
      ...prev,
      {
        role: 'user',
        text: userMessage,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);

    try {
      // 2. Format history for Gemini's generateContent
      const chatHistory = messages.map(msg => ({
        role: msg.role === 'model' ? 'model' : 'user',
        parts: [{ text: msg.text }]
      }));
      
      // Add the current user message to the history payload
      chatHistory.push({ role: 'user', parts: [{ text: userMessage }] });

      // 3. Call the Gemini API
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: chatHistory,
        config: {
          systemInstruction: "You are a helpful, empathetic, and knowledgeable health assistant. You provide general wellness advice but always remind the user to consult a real doctor for serious medical issues.",
        }
      });

      // 4. Add AI Response to UI
      setMessages(prev => [
        ...prev,
        {
          role: 'model',
          text: response.text,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch (error) {
      console.error("Gemini API Error:", error);
      setMessages(prev => [
        ...prev,
        {
          role: 'model',
          text: "I'm sorry, I'm having trouble connecting to the network right now.",
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSend();
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex-1 flex flex-col h-full gap-6 transition-colors duration-300">
      
      <header className="pt-2 px-2 flex justify-between items-start">
        <div>
          <h1 className="text-[28px] font-bold text-[#1e293b] dark:text-white tracking-tight transition-colors">AI Health Assistant</h1>
          <p className="text-[#94a3b8] dark:text-slate-400 text-sm mt-0.5 font-medium transition-colors">Ask questions about your data, symptoms, or schedule.</p>
        </div>
        
        {/* --- NEW: Clear Chat Button --- */}
        <button 
          onClick={handleClearChat}
          title="Clear Conversation"
          className="flex items-center gap-2 px-4 py-2 mt-1 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-red-500 border border-red-100 dark:border-red-500/20 transition-colors shadow-sm cursor-pointer"
        >
          <Trash2 size={16} />
          <span className="text-sm font-bold">Clear Chat</span>
        </button>
      </header>
      
      <SoftCard className="flex-1 flex flex-col p-0 overflow-hidden bg-[#F8FAFC] dark:bg-slate-800 transition-colors">
        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
          
          {messages.map((msg, index) => (
            <div 
              key={index} 
              className={`flex gap-4 max-w-[80%] ${msg.role === 'user' ? 'self-end flex-row-reverse' : ''}`}
            >
              {msg.role === 'model' ? (
                <div className="w-10 h-10 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center flex-shrink-0 shadow-sm">
                  <SquareActivity size={18} className="text-white" />
                </div>
              ) : (
                <img src="https://i.pravatar.cc/150?img=11" alt="User" className="w-10 h-10 rounded-full border border-gray-200 dark:border-slate-600 flex-shrink-0 shadow-sm" />
              )}
              
              <div className={`p-4 rounded-2xl shadow-sm border ${
                msg.role === 'model' 
                  ? 'bg-white dark:bg-slate-700 border-gray-100 dark:border-slate-600 rounded-tl-none transition-colors' 
                  : 'bg-blue-600 dark:bg-blue-500 text-white border-transparent rounded-tr-none transition-colors'
              }`}>
                <p className={`text-sm font-medium leading-relaxed whitespace-pre-wrap ${msg.role === 'model' ? 'text-[#1e293b] dark:text-white' : 'text-white'}`}>
                  {msg.text}
                </p>
                <span className={`text-[10px] mt-2 block ${msg.role === 'model' ? 'text-gray-400 dark:text-slate-400' : 'text-blue-200 text-right'}`}>
                  {msg.time}
                </span>
              </div>
            </div>
          ))}

          {/* Typing Indicator */}
          {isLoading && (
            <div className="flex gap-4 max-w-[80%]">
              <div className="w-10 h-10 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center flex-shrink-0 shadow-sm">
                <SquareActivity size={18} className="text-white" />
              </div>
              <div className="bg-white dark:bg-slate-700 p-4 rounded-2xl rounded-tl-none shadow-sm border border-gray-100 dark:border-slate-600 flex items-center transition-colors">
                <Loader2 size={18} className="text-blue-600 dark:text-blue-400 animate-spin" />
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white dark:bg-slate-800 border-t border-gray-100 dark:border-slate-700 flex gap-4 items-center transition-colors">
          <input 
            type="text" 
            placeholder="Type your message..." 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            className="flex-1 bg-[#F3F6F9] dark:bg-slate-900 border-transparent focus:bg-white dark:focus:bg-slate-800 focus:border-blue-100 dark:focus:border-slate-600 transition-all rounded-full py-3.5 px-6 outline-none focus:ring-4 focus:ring-blue-500/10 text-sm font-medium text-gray-700 dark:text-gray-200 placeholder-gray-400 dark:placeholder-slate-500 disabled:opacity-50"
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="w-12 h-12 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 dark:bg-blue-500 dark:hover:bg-blue-600 dark:disabled:bg-slate-600 transition-colors rounded-full flex items-center justify-center shadow-lg flex-shrink-0 cursor-pointer"
          >
            <Send size={18} className="text-white ml-1" />
          </button>
        </div>
      </SoftCard>
    </motion.div>
  );
}