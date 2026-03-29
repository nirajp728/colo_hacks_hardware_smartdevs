import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
// 🟢 IMPORTED 'Footprints' and 'User' for the new motion component
import { Search, Bell, Thermometer, Heart, Activity, Moon, ShieldCheck, Footprints, User } from 'lucide-react';
import SoftCard from '../components/SoftCard';
import '@google/model-viewer';
import socket from '../socket'; 
import toast from 'react-hot-toast';
import html2pdf from 'html2pdf.js';
import { Download, FileText } from 'lucide-react';

// ==========================================
// 📈 SVG PATH GENERATOR ALGORITHM
// ==========================================
const generatePath = (dataArray, min, max, smooth = false) => {
  if (!dataArray || dataArray.length === 0) return "";
  const width = 100;
  const height = 40;
  const step = width / (Math.max(dataArray.length - 1, 1));
  
  const getY = (val) => {
    const clamped = Math.max(min, Math.min(max, val));
    const normalized = (clamped - min) / (max - min);
    return height - (normalized * height); 
  };

  let path = `M 0,${getY(dataArray[0])}`;
  
  if (smooth) {
    for (let i = 1; i < dataArray.length; i++) {
      const x0 = (i - 1) * step;
      const y0 = getY(dataArray[i - 1]);
      const x1 = i * step;
      const y1 = getY(dataArray[i]);
      const cx = (x0 + x1) / 2;
      path += ` C ${cx},${y0} ${cx},${y1} ${x1},${y1}`;
    }
  } else {
    for (let i = 1; i < dataArray.length; i++) {
      path += ` L ${i * step},${getY(dataArray[i])}`;
    }
  }
  return path;
};

export default function Dashboard() {
  const [liveData, setLiveData] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiReportText, setAiReportText] = useState("");
  
  // Rolling Arrays for Graphs
  const [graphHistory, setGraphHistory] = useState({
    bpm: Array(20).fill(72),
    temp: Array(20).fill(36.5),
    spo2: Array(20).fill(98),
    ecg: Array(80).fill(512) 
  });

  // ==========================================
  // ⏱️ 10-MINUTE ROLLING AVERAGE STATE
  // ==========================================
  const [avgMetrics, setAvgMetrics] = useState({ bpm: 0, temp: 0, spo2: 0, count: 0 });

  useEffect(() => {
    const handleSensorData = (data) => {
      setLiveData(data);

      // Update Graph Arrays
      setGraphHistory(prev => ({
        bpm: [...prev.bpm.slice(1), data.bpm > 10 ? data.bpm : prev.bpm[prev.bpm.length - 1]],
        temp: [...prev.temp.slice(1), data.temp > 10 ? data.temp : prev.temp[prev.temp.length - 1]],
        spo2: [...prev.spo2.slice(1), data.spo2 > 10 ? data.spo2 : prev.spo2[prev.spo2.length - 1]],
        ecg: [...prev.ecg.slice(1), data.ecg !== undefined ? data.ecg : prev.ecg[prev.ecg.length - 1]]
      }));

      // Calculate 10-Minute Moving Average
      setAvgMetrics(prev => {
        const newCount = prev.count + 1;
        const windowSize = Math.min(newCount, 600); 
        
        const validBpm = data.bpm > 10 ? data.bpm : prev.bpm || 72;
        const validTemp = data.temp > 10 ? data.temp : prev.temp || 36.5;
        const validSpo2 = data.spo2 > 10 ? data.spo2 : prev.spo2 || 98;

        return {
          bpm: prev.bpm === 0 ? validBpm : prev.bpm + (validBpm - prev.bpm) / windowSize,
          temp: prev.temp === 0 ? validTemp : prev.temp + (validTemp - prev.temp) / windowSize,
          spo2: prev.spo2 === 0 ? validSpo2 : prev.spo2 + (validSpo2 - prev.spo2) / windowSize,
          count: newCount
        };
      });

      if (data.EMERGENCY === 1) toast.error("🚨 Critical condition detected!", { id: "emergency-toast" });
      if (data.fall === 1) toast.error("⚠️ Fall Detected!", { id: "fall-toast" });
    };

    socket.on("sensor:data", handleSensorData);
    return () => socket.off("sensor:data", handleSensorData);
  }, []);

  // --- AI PREDICTIVE CLINICAL METRICS ---
  const cardioStress = useMemo(() => {
    if (!liveData) return { score: 0, status: "Loading..." };
    let stress = ((liveData.bpm - 60) / 120) * 100; 
    if (liveData.move === 1) stress *= 0.4; 
    else if (liveData.sit === 1) stress *= 0.8; 
    else if (liveData.sleep === 1) stress *= 1.5; 
    const finalScore = Math.min(100, Math.max(0, stress)).toFixed(0);
    let status = "Normal";
    if (finalScore > 75) status = "Critical Stress";
    else if (finalScore > 50) status = "Elevated";
    return { score: finalScore, status };
  }, [liveData]);

  const respiratoryStatus = useMemo(() => {
    if (!liveData) return { text: "Calibrating...", color: "text-slate-400" };
    if (liveData.sleep === 0) return { text: "Normal (Awake)", color: "text-blue-500 dark:text-blue-400" };
    if (liveData.spo2 >= 95) return { text: "Optimal Breathing", color: "text-emerald-500" };
    if (liveData.spo2 >= 92) return { text: "Mild Desaturation", color: "text-orange-500" };
    return { text: "Apnea Risk Detected 🚨", color: "text-red-500 font-bold" };
  }, [liveData]);

  const systemicStability = useMemo(() => {
    if (!liveData) return 100;
    let score = 100;
    if (liveData.move === 0) {
      if (liveData.spo2 < 95) score -= (95 - liveData.spo2) * 3; 
      if (liveData.bpm > 85) score -= (liveData.bpm - 85) * 1.5; 
      if (liveData.temp > 37.5) score -= (liveData.temp - 37.5) * 8; 
    }
    return Math.min(100, Math.max(0, score)).toFixed(0);
  }, [liveData]);

  // 🟢 NEW: PATIENT MOTION STATE EVALUATOR
  const patientMotionState = useMemo(() => {
    if (!liveData) return { text: "Calibrating", icon: Activity, color: "text-slate-400", bg: "bg-slate-50 dark:bg-slate-800/10" };
    if (liveData.move === 1) return { text: "Moving", icon: Footprints, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-500/10" };
    if (liveData.sit === 1) return { text: "Sitting", icon: User, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-500/10" };
    if (liveData.sleep === 1) return { text: "Sleeping", icon: Moon, color: "text-indigo-500", bg: "bg-indigo-50 dark:bg-indigo-500/10" };
    return { text: "Resting", icon: User, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-500/10" }; // Default idle state
  }, [liveData]);

  // ==========================================
  // 📄 GEMINI PDF GENERATION & EMAIL LOGIC
  // ==========================================
  const generatePDFReport = async () => {
    setIsGenerating(true);
    const toastId = toast.loading("🤖 Gemini is analyzing vitals...");

    try {
      const res = await fetch('http://localhost:4000/api/reports/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bpm: avgMetrics.bpm.toFixed(0),
          spo2: avgMetrics.spo2.toFixed(0),
          temp: avgMetrics.temp.toFixed(1),
          cardioStress: cardioStress.score,
          respiratory: respiratoryStatus.text,
          stability: systemicStability
        })
      });
      
      const data = await res.json();
      setAiReportText(data.summary);
      toast.success("Analysis complete! Generating PDF...", { id: toastId });

      setTimeout(() => {
        const element = document.getElementById('pdf-report-template');
        element.style.display = 'block'; 

        const opt = {
          margin: 0.5,
          filename: `Clinical_Report_${new Date().toISOString().split('T')[0]}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
        };

        html2pdf().set(opt).from(element).save().outputPdf('datauristring').then(async (pdfBase64) => {
          element.style.display = 'none'; 
          toast.loading("Emailing report to Admin...", { id: toastId });
          try {
            await fetch('http://localhost:4000/api/reports/email', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ pdfBase64 })
            });
            toast.success("PDF Downloaded & Emailed Successfully!", { id: toastId });
          } catch (err) {
            toast.error("Downloaded, but failed to email.", { id: toastId });
          }
          setIsGenerating(false);
        });
      }, 500);

    } catch (error) {
      toast.error("Failed to generate report", { id: toastId });
      setIsGenerating(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex-1 flex flex-col h-full gap-6 min-w-0 transition-colors duration-300">
      
      {/* HEADER */}
      <header className="flex justify-between items-start w-full z-10 pt-2 px-2 flex-shrink-0">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <h1 className="text-[28px] font-bold text-slate-800 dark:text-white tracking-tight transition-colors">Good Morning, Don Bosco Institute of Technology!</h1>
          <p className="text-slate-400 text-sm mt-0.5 font-medium transition-colors uppercase tracking-widest">Here are your vitals</p>
        </motion.div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={generatePDFReport}
            disabled={isGenerating}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-full font-bold text-sm shadow-[0_4px_15px_rgba(37,99,235,0.3)] transition-all disabled:opacity-50"
          >
            {isGenerating ? <FileText className="animate-pulse" size={16} /> : <Download size={16} />}
            {isGenerating ? "Processing..." : "Export AI Report"}
          </button>
          
          <div className="relative w-72">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-400" size={18} />
            <input type="text" placeholder="Search" className="w-full bg-[#F3F6F9] dark:bg-slate-800 border border-transparent focus:border-white dark:focus:border-slate-600 focus:bg-white dark:focus:bg-slate-700 transition-all rounded-full py-2.5 pl-11 pr-4 outline-none focus:ring-4 focus:ring-blue-500/10 shadow-[0_4px_10px_rgb(0,0,0,0.03)] text-sm font-medium text-gray-700 dark:text-gray-200" />
          </div>
          <div className="w-11 h-11 bg-[#F3F6F9] dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 transition-colors rounded-full flex items-center justify-center cursor-pointer border border-transparent shadow-[0_4px_10px_rgb(0,0,0,0.03)]">
            <Bell size={18} className="text-gray-500 dark:text-slate-400" />
            <div className="absolute top-2.5 right-3 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-[#F3F6F9] dark:border-slate-800"></div>
          </div>
        </div>
      </header>

      {/* DASHBOARD 3-COLUMN LAYOUT */}
      <div className="flex-1 flex gap-6 overflow-hidden pb-2 min-h-0">
        
        {/* ================= LEFT COLUMN ================= */}
        <div className="w-[320px] xl:w-[360px] flex flex-col gap-6 overflow-y-auto pr-2 scrollbar-hide flex-shrink-0">
          
          {/* 🧠 CLINICAL ANALYTICS */}
          <SoftCard delay={0.1} className="flex-shrink-0 flex flex-col p-6">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-800 dark:text-white transition-colors">Clinical Analytics</h2>
              <p className="text-[10px] text-slate-400 font-bold mt-0.5 transition-colors uppercase tracking-widest">AI-derived health predictions</p>
            </div>
            <div className="flex flex-col gap-4">
              <div className="bg-[#F8FAFC] dark:bg-slate-700/50 rounded-3xl p-4 border border-gray-100 dark:border-slate-600 transition-colors shadow-inner">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-white text-sm">Cardio Stress Index</h4>
                    <p className={`text-[10px] uppercase tracking-widest font-bold mt-0.5 ${cardioStress.score > 75 ? 'text-red-500' : 'text-slate-400'}`}>{cardioStress.status}</p>
                  </div>
                  <div className="bg-white dark:bg-slate-800 px-2 py-1 rounded-lg shadow-sm border border-gray-50 dark:border-slate-600">
                    <span className="font-black text-[14px] text-slate-800 dark:text-white leading-none">{cardioStress.score}</span>
                    <span className="text-[9px] font-bold text-slate-400 ml-1 uppercase">/100</span>
                  </div>
                </div>
                <div className="w-full h-2 bg-gray-200 dark:bg-slate-600 rounded-full overflow-hidden shadow-inner">
                  <div className={`h-full rounded-full transition-all duration-500 ${cardioStress.score > 75 ? 'bg-red-500' : cardioStress.score > 50 ? 'bg-orange-400' : 'bg-blue-500'}`} style={{ width: `${cardioStress.score}%` }}></div>
                </div>
              </div>

              <div className="bg-[#F8FAFC] dark:bg-slate-700/50 rounded-3xl p-4 border border-gray-100 dark:border-slate-600 flex flex-col justify-between transition-colors shadow-inner">
                <h4 className="font-bold text-slate-800 dark:text-white text-sm">Respiratory Quality</h4>
                <div className="mt-2 flex items-center justify-between">
                  <p className={`text-[11px] uppercase tracking-widest font-bold ${respiratoryStatus.color}`}>{respiratoryStatus.text}</p>
                  <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 shadow-sm border border-gray-50 dark:border-slate-600 flex items-center justify-center">
                    <Moon size={14} className={liveData?.sleep === 1 ? "text-indigo-500" : "text-gray-400 dark:text-slate-500"} />
                  </div>
                </div>
              </div>

              <div className="bg-[#F8FAFC] dark:bg-slate-700/50 rounded-3xl p-4 border border-gray-100 dark:border-slate-600 flex items-center justify-between transition-colors shadow-inner">
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-white text-sm">Systemic Stability</h4>
                  <p className="text-[10px] text-slate-400 font-bold mt-0.5 uppercase tracking-widest">Temp + SpO2 + ECG</p>
                </div>
                <div className="relative w-14 h-14">
                  <svg className="w-full h-full transform -rotate-90 drop-shadow-md" viewBox="0 0 36 36">
                    <path className="stroke-gray-200 dark:stroke-slate-600 stroke-[3] fill-none transition-colors" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                    <path className={`${systemicStability < 80 ? 'stroke-red-500' : 'stroke-emerald-500'} stroke-[3] fill-none transition-all duration-500`} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" strokeDasharray={`${systemicStability}, 100`} />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-[12px] font-black text-slate-800 dark:text-white transition-colors">{systemicStability}%</span>
                  </div>
                </div>
              </div>
            </div>
          </SoftCard>

          {/* --- LIVE ECG WAVEFORM --- */}
          <SoftCard delay={0.2} className="relative h-48 flex flex-col p-5 overflow-hidden flex-shrink-0 bg-slate-900 border-none transition-colors shadow-[0_15px_40px_rgba(0,0,0,0.2)]">
            <div className="flex justify-between items-start z-10 mb-2">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.3)]"><Activity size={16} className="text-emerald-400" /></div>
                <div>
                  <h3 className="font-bold text-white text-sm">Electrocardiogram</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]"></div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Live Feed</p>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">HRV Status</p>
                <p className="text-[13px] font-black text-emerald-400 leading-tight">Optimal</p>
              </div>
            </div>
            <div className="absolute inset-0 top-16 opacity-20 pointer-events-none" style={{ backgroundImage: `linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)`, backgroundSize: '20px 20px' }}></div>
            <div className="flex-1 w-full relative z-0 -mx-2">
              <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 40">
                <path d={generatePath(graphHistory.ecg, 0, 1023, false)} className="stroke-emerald-400 stroke-[1.5] fill-none" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'drop-shadow(0px 0px 6px rgba(52, 211, 153, 0.8))' }} />
              </svg>
            </div>
            <div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-slate-900 to-transparent pointer-events-none z-10"></div>
          </SoftCard>
        </div>

        {/* ================= MIDDLE COLUMN (3D Body Image & CONNECTED CALLOUTS) ================= */}
        <div className="flex-1 flex flex-col z-10 min-w-[300px]">
          <SoftCard delay={0.3} className="flex-1 relative flex flex-col overflow-hidden p-0 transition-colors bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-50/50 to-slate-100/50 dark:from-slate-800 dark:to-slate-900 border border-white/60 dark:border-slate-700/50">
             
            <div className="absolute inset-0 flex items-center justify-center -mt-2 pb-20">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] bg-blue-400/10 dark:bg-blue-500/10 rounded-full blur-3xl pointer-events-none z-0 transition-colors" />
              <model-viewer src="/anatomy3.glb" auto-rotate camera-controls disable-zoom rotation-per-second="15deg" shadow-intensity="1" style={{ width: '100%', height: '100%', outline: 'none' }} className="drop-shadow-[0_30px_50px_rgba(0,0,0,0.2)] dark:drop-shadow-[0_20px_40px_rgba(0,0,0,0.5)] transition-all z-10"></model-viewer>
            </div>

            {/* The SVG Lines connecting cards to the body parts */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none z-10" preserveAspectRatio="none" viewBox="0 0 100 100">
              <path d="M 10 20 L 40 20 L 50 15" className="stroke-orange-400/80 dark:stroke-orange-400/80 stroke-[1.5] fill-none" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'drop-shadow(0px 0px 3px rgba(249, 115, 22, 0.4))' }} />
              <path d="M 10 60 L 35 60 L 45 32" className="stroke-blue-400/80 dark:stroke-blue-400/80 stroke-[1.5] fill-none" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'drop-shadow(0px 0px 3px rgba(59, 130, 246, 0.4))' }} />
              <path d="M 90 20 L 65 20 L 52 32" className="stroke-red-400/80 dark:stroke-red-400/80 stroke-[1.5] fill-none" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'drop-shadow(0px 0px 3px rgba(239, 68, 68, 0.4))' }} />
              {/* 🟢 NEW: Avg Activity Line */}
              <path d="M 90 55 L 65 55 L 50 55" className="stroke-indigo-400/80 dark:stroke-indigo-400/80 stroke-[1.5] fill-none" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'drop-shadow(0px 0px 3px rgba(99, 102, 241, 0.4))' }} />
            </svg>

            {/* Bullseye Targets on the Body (Positioned anatomically) */}
            <div className="absolute top-[15%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-orange-400/80 flex items-center justify-center z-10 pointer-events-none shadow-[0_0_10px_rgba(249,115,22,0.3)]">
              <div className="w-1.5 h-1.5 bg-orange-500 rounded-full shadow-[0_0_8px_#f97316]"></div>
            </div>
            
            <div className="absolute top-[32%] left-[45%] -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-blue-400/80 flex items-center justify-center z-10 pointer-events-none shadow-[0_0_10px_rgba(59,130,246,0.3)]">
              <div className="w-1.5 h-1.5 bg-blue-500 rounded-full shadow-[0_0_8px_#3b82f6]"></div>
            </div>
            
            <div className="absolute top-[32%] left-[52%] -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-red-400/80 flex items-center justify-center z-10 pointer-events-none shadow-[0_0_10px_rgba(239,68,68,0.3)]">
              <div className="w-1.5 h-1.5 bg-red-500 rounded-full shadow-[0_0_8px_#ef4444]"></div>
            </div>

            {/* 🟢 NEW: Target 4 - Anatomical Pelvis/Legs (For Activity) */}
            <div className="absolute top-[55%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-indigo-400/80 flex items-center justify-center z-10 pointer-events-none shadow-[0_0_10px_rgba(99,102,241,0.3)]">
              <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full shadow-[0_0_8px_#6366f1]"></div>
            </div>

            {/* CALLOUT CARDS */}
            <div className="absolute top-[15%] left-[5%] w-[35%] max-w-[150px] bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl rounded-2xl p-2.5 xl:p-3 border border-white/80 dark:border-slate-600/50 shadow-[0_8px_25px_rgba(0,0,0,0.06)] flex items-center gap-3 z-20 pointer-events-none transition-colors">
              <div className="w-8 h-8 rounded-full bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center flex-shrink-0 shadow-inner">
                <Thermometer size={16} className="text-orange-500" />
              </div>
              <div>
                <p className="text-[8px] xl:text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">10-Min Avg Temp</p>
                <p className="text-[14px] xl:text-[16px] font-black text-slate-800 dark:text-white leading-tight mt-0.5">{avgMetrics.temp.toFixed(1)} <span className="text-[10px] font-bold text-slate-400">°C</span></p>
              </div>
            </div>

            <div className="absolute top-[55%] left-[5%] w-[35%] max-w-[150px] bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl rounded-2xl p-2.5 xl:p-3 border border-white/80 dark:border-slate-600/50 shadow-[0_8px_25px_rgba(0,0,0,0.06)] flex items-center gap-3 z-20 pointer-events-none transition-colors">
              <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center flex-shrink-0 shadow-inner">
                <Activity size={16} className="text-blue-500" />
              </div>
              <div>
                <p className="text-[8px] xl:text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">10-Min Avg SpO2</p>
                <p className="text-[14px] xl:text-[16px] font-black text-slate-800 dark:text-white leading-tight mt-0.5">{Math.round(avgMetrics.spo2)} <span className="text-[10px] font-bold text-slate-400">%</span></p>
              </div>
            </div>

            <div className="absolute top-[20%] right-[5%] w-[35%] max-w-[150px] bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl rounded-2xl p-2.5 xl:p-3 border border-white/80 dark:border-slate-600/50 shadow-[0_8px_25px_rgba(0,0,0,0.06)] flex items-center gap-3 z-20 pointer-events-none transition-colors flex-row-reverse text-right">
              <div className="w-8 h-8 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center flex-shrink-0 shadow-inner">
                <Heart size={16} className="text-red-500 fill-red-500/20" />
              </div>
              <div>
                <p className="text-[8px] xl:text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">10-Min Avg HR</p>
                <p className="text-[14px] xl:text-[16px] font-black text-slate-800 dark:text-white leading-tight mt-0.5">{Math.round(avgMetrics.bpm)} <span className="text-[10px] font-bold text-slate-400">bpm</span></p>
              </div>
            </div>

            {/* 🟢 NEW: Callout 4 - Patient Motion Activity (Middle-Bottom Right) */}
            <div className="absolute top-[55%] right-[5%] w-[35%] max-w-[150px] bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl rounded-2xl p-2.5 xl:p-3 border border-white/80 dark:border-slate-600/50 shadow-[0_8px_25px_rgba(0,0,0,0.06)] flex items-center gap-3 z-20 pointer-events-none transition-colors flex-row-reverse text-right">
              <div className={`w-8 h-8 rounded-full ${patientMotionState.bg} flex items-center justify-center flex-shrink-0 shadow-inner`}>
                <patientMotionState.icon size={16} className={patientMotionState.color} />
              </div>
              <div>
                <p className="text-[8px] xl:text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">Activity</p>
                <p className="text-[14px] xl:text-[16px] font-black text-slate-800 dark:text-white leading-tight mt-0.5">{patientMotionState.text}</p>
              </div>
            </div>

            {/* Floating Bottom Card (Heart Rate Graph) */}
            <div className="absolute bottom-6 left-6 right-6 bg-white/70 dark:bg-slate-800/80 backdrop-blur-2xl rounded-[1.5rem] p-5 shadow-[0_15px_40px_rgba(0,0,0,0.08)] dark:shadow-[0_15px_40px_rgba(0,0,0,0.4)] border border-white/80 dark:border-slate-600/50 flex items-center justify-between z-20 pointer-events-none transition-colors">
               <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white dark:bg-red-500/10 rounded-2xl flex items-center justify-center transition-colors shadow-[0_4px_15px_rgba(239,68,68,0.15)]">
                     <Heart size={26} className="text-red-500 fill-red-500 drop-shadow-sm" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-white text-base transition-colors">Heart Rate Monitor</h4>
                    <p className="text-[11px] text-slate-400 font-bold mt-0.5 transition-colors uppercase tracking-widest">
                      Current: <span className="text-slate-800 dark:text-white font-black">{liveData?.bpm ?? '--'}</span> bpm
                    </p>
                  </div>
               </div>
               <svg className="w-24 h-12 transition-colors drop-shadow-md" preserveAspectRatio="none" viewBox="0 0 100 40">
                  <path d={generatePath(graphHistory.bpm, 40, 160, false)} className="stroke-[#1e3a8a] dark:stroke-blue-400 stroke-[2.5] fill-none" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'drop-shadow(0px 4px 6px rgba(30, 58, 138, 0.2))' }} />
               </svg>
            </div>
          </SoftCard>
        </div>

        {/* ================= RIGHT COLUMN ================= */}
        <div className="w-[300px] xl:w-[340px] flex flex-col gap-6 overflow-y-auto pr-2 scrollbar-hide flex-shrink-0">
          
          {/* LIVE DATA: Heart Rate */}
          <SoftCard delay={0.4} className="relative h-40 xl:h-44 flex flex-col p-5 overflow-hidden flex-shrink-0">
            <div className="flex items-center gap-3 z-10">
              <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center shadow-inner"><Heart size={18} className="text-red-500 fill-red-500" /></div>
              <div>
                <h3 className="font-bold text-slate-800 dark:text-white text-sm transition-colors">Heart Rate</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest transition-colors">Live reading</p>
              </div>
            </div>
            <div className="flex-1 w-full relative mt-2 z-0">
              <svg className="absolute inset-0 w-full h-full drop-shadow-sm" preserveAspectRatio="none" viewBox="0 0 100 40">
                <defs>
                  <linearGradient id="blueGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={`${generatePath(graphHistory.bpm, 40, 160, false)} L 100,40 L 0,40 Z`} fill="url(#blueGradient)" vectorEffect="non-scaling-stroke" />
                <path d={generatePath(graphHistory.bpm, 40, 160, false)} className="stroke-[#1e3a8a] dark:stroke-blue-400 stroke-[2.5] fill-none opacity-90" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'drop-shadow(0px 2px 4px rgba(30, 58, 138, 0.2))' }} />
              </svg>
            </div>
            <div className="absolute bottom-4 right-4 bg-white dark:bg-slate-800 shadow-[0_4px_15px_rgb(0,0,0,0.06)] dark:shadow-none border border-white/80 dark:border-slate-700 rounded-[14px] px-4 py-2 flex items-baseline gap-1 z-10 transition-colors">
              <span className="text-[22px] font-black text-slate-800 dark:text-white leading-none">{liveData?.bpm ?? '--'}</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase">bpm</span>
            </div>
          </SoftCard>

          {/* LIVE DATA: Temperature */}
          <SoftCard delay={0.5} className="relative h-40 xl:h-44 flex flex-col p-5 overflow-hidden flex-shrink-0">
            <div className="flex items-center gap-3 z-10">
              <div className="w-10 h-10 rounded-full bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center shadow-inner"><Thermometer size={18} className="text-orange-500" /></div>
              <div>
                <h3 className="font-bold text-slate-800 dark:text-white text-sm transition-colors">Temperature</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest transition-colors">Surface body temp</p>
              </div>
            </div>
            <div className="flex-1 w-full relative mt-2 z-0">
              <svg className="absolute inset-0 w-full h-full drop-shadow-sm" preserveAspectRatio="none" viewBox="0 0 100 40">
                <defs>
                  <linearGradient id="orangeGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#fb923c" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={`${generatePath(graphHistory.temp, 28, 42, true)} L 100,40 L 0,40 Z`} fill="url(#orangeGradient)" vectorEffect="non-scaling-stroke" />
                <path d={generatePath(graphHistory.temp, 28, 42, true)} className="stroke-orange-400 stroke-[2.5] fill-none opacity-90" vectorEffect="non-scaling-stroke" strokeLinecap="round" style={{ filter: 'drop-shadow(0px 2px 4px rgba(249, 115, 22, 0.2))' }} />
              </svg>
            </div>
            <div className="absolute bottom-4 right-4 bg-white dark:bg-slate-800 shadow-[0_4px_15px_rgb(0,0,0,0.06)] dark:shadow-none border border-white/80 dark:border-slate-700 rounded-[14px] px-4 py-2 flex items-baseline gap-1 z-10 transition-colors">
              <span className="text-[22px] font-black text-slate-800 dark:text-white leading-none">
                {liveData?.temp !== undefined ? Number(liveData.temp).toFixed(1) : '--'}
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase">°C</span>
            </div>
          </SoftCard>

          {/* LIVE DATA: SpO2 Level */}
          <SoftCard delay={0.6} className="relative h-40 xl:h-44 flex flex-col p-5 overflow-hidden flex-shrink-0">
            <div className="flex items-center gap-3 z-10">
              <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center shadow-inner"><Activity size={18} className="text-blue-500" /></div>
              <div>
                <h3 className="font-bold text-slate-800 dark:text-white text-sm transition-colors">SpO2 Level</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest transition-colors">
                  {liveData?.spo2 >= 95 ? "Healthy" : liveData?.spo2 < 90 ? "Warning" : "Monitoring"}
                </p>
              </div>
            </div>
            <div className="flex-1 w-full relative mt-2 z-0">
              <svg className="absolute inset-0 w-full h-full drop-shadow-sm" preserveAspectRatio="none" viewBox="0 0 100 40">
                <defs>
                  <linearGradient id="cyanGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={`${generatePath(graphHistory.spo2, 85, 100, true)} L 100,40 L 0,40 Z`} fill="url(#cyanGradient)" vectorEffect="non-scaling-stroke" />
                <path d={generatePath(graphHistory.spo2, 85, 100, true)} className="stroke-blue-400 stroke-[2.5] fill-none opacity-90" vectorEffect="non-scaling-stroke" strokeLinecap="round" style={{ filter: 'drop-shadow(0px 2px 4px rgba(59, 130, 246, 0.2))' }} />
              </svg>
            </div>
            <div className="absolute bottom-4 right-4 bg-white dark:bg-slate-800 shadow-[0_4px_15px_rgb(0,0,0,0.06)] dark:shadow-none border border-white/80 dark:border-slate-700 rounded-[14px] px-4 py-2 flex items-baseline gap-1 z-10 transition-colors">
              <span className="text-[22px] font-black text-slate-800 dark:text-white leading-none">{liveData?.spo2 ?? '--'}</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase">%</span>
            </div>
          </SoftCard>

        </div>
      </div>

      {/* ========================================== */}
      {/* 📄 HIDDEN PDF TEMPLATE (Only visible during export) */}
      {/* ========================================== */}
      <div id="pdf-report-template" className="hidden bg-white text-slate-800 p-10 w-[8.5in] min-h-[11in]">
        <div className="border-b-2 border-slate-200 pb-6 mb-6 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-black text-blue-900 tracking-tight">Clinical Vitals Summary</h1>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-widest mt-1">Don Bosco Institute of Technology</p>
          </div>
          <p className="text-sm font-bold text-slate-400">{new Date().toLocaleString()}</p>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">5-Min Avg Heart Rate</p>
            <p className="text-2xl font-black text-red-500 mt-1">{avgMetrics.bpm.toFixed(0)} <span className="text-sm">bpm</span></p>
          </div>
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">5-Min Avg SpO2</p>
            <p className="text-2xl font-black text-blue-500 mt-1">{avgMetrics.spo2.toFixed(0)} <span className="text-sm">%</span></p>
          </div>
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">5-Min Avg Temp</p>
            <p className="text-2xl font-black text-orange-500 mt-1">{avgMetrics.temp.toFixed(1)} <span className="text-sm">°C</span></p>
          </div>
        </div>

        <div className="bg-blue-50/50 p-6 rounded-3xl border border-blue-100 mb-8">
          <h2 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
            <ShieldCheck size={20} className="text-blue-500" />
            AI-Derived Analytics
          </h2>
          <div className="grid grid-cols-3 gap-6">
             <div>
               <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Cardio Stress</p>
               <p className="font-black text-slate-800">{cardioStress.score} /100</p>
             </div>
             <div>
               <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Respiratory Quality</p>
               <p className="font-black text-slate-800">{respiratoryStatus.text}</p>
             </div>
             <div>
               <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Systemic Stability</p>
               <p className="font-black text-slate-800">{systemicStability}%</p>
             </div>
          </div>
        </div>

        <h2 className="text-xl font-black text-slate-800 mb-4">Gemini Clinical Assessment</h2>
        <div className="text-sm text-slate-600 leading-relaxed space-y-4">
          {aiReportText ? aiReportText.split('\n\n').map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          )) : <p>Loading AI assessment...</p>}
        </div>
        
        <div className="mt-12 pt-6 border-t border-slate-200 text-center">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Generated by DBIT Smart Security & Health System • Powered by Google Gemini</p>
        </div>
      </div>
    </motion.div>
  );
}