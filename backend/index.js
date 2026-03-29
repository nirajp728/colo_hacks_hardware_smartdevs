import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
dotenv.config();

import connectDB from "./db_connect/db.js";
import { getIO, initSocket } from "./socket.js"; 
import { GoogleGenerativeAI } from '@google/generative-ai';
import SecurityLog from './model/SecurityLog.js'; // 👈 1. Import the new MongoDB Model

// Notification utilities
import { sendEmail } from "./utils/sendEmail.js";
import { sendWhatsApp } from "./utils/sendNotification.js";

// Routes
import authRoutes from "./routes/auth.routes.js";
import patientRoutes from "./routes/patient.routes.js";
import sensorRoutes from "./routes/sensor.routes.js";

const app = express();
const port = process.env.PORT || 4000;

connectDB();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/patients", patientRoutes);
app.use('/api/sensordata', sensorRoutes);

// ==========================================
// 🛡️ SECURITY STATE & RATE LIMITING
// ==========================================
let currentSecurityState = [0, 0];
let lastIntruderAlertTime = 0; 
const COOLDOWN_PERIOD_MS = 60000; // 1 minute

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "niraj.mahajan23@spit.ac.in"; 
const ADMIN_PHONE = process.env.ADMIN_PHONE || "+911234567890"; 

// ==========================================
// 📥 ESP32 SENSOR POST ENDPOINT
// ==========================================
app.post('/api/security', async (req, res) => { // 👈 Make sure this is async!
  const incomingState = req.body; 

  const stateChanged = 
    currentSecurityState[0] !== incomingState[0] || 
    currentSecurityState[1] !== incomingState[1];

  if (stateChanged) {
    console.log(`\n🚨 SECURITY STATE CHANGED: [RFID: ${incomingState[0]}, IR: ${incomingState[1]}]`);
    
    const rfid = incomingState[0];
    const ir = incomingState[1];
    const now = Date.now();
    const timeSinceLastAlert = now - lastIntruderAlertTime;

    try {
      // 🚨 1. INTRUDER (IR) LOGIC & DB SAVING
      if (ir === 1) {
        if (timeSinceLastAlert >= COOLDOWN_PERIOD_MS) {
          console.log("⚠️ Sending Intruder Notifications to Admin...");
          
          const alertMsg = `CRITICAL ALERT: Unauthorized motion (IR) detected at the DBIT facility! Time: ${new Date().toLocaleString()}`;

          // Save to MongoDB
          await SecurityLog.create({ 
            sensorArray: incomingState, 
            message: alertMsg, 
            alertType: 'INTRUDER' 
          });

          sendEmail({
            to: ADMIN_EMAIL,
            subject: "🚨 SECURITY BREACH DETECTED",
            text: alertMsg,
            html: `<h1 style="color:red;">CRITICAL ALERT</h1><p>${alertMsg}</p>`
          });

          sendWhatsApp(ADMIN_PHONE, alertMsg);
          lastIntruderAlertTime = now;
        } else {
          const secondsLeft = Math.round((COOLDOWN_PERIOD_MS - timeSinceLastAlert) / 1000);
          console.log(`⏳ Intruder detected, but notifications are on cooldown for ${secondsLeft} more seconds.`);
        }
      }

      // 🛑 2. UNAUTHORIZED RFID LOGIC & DB SAVING
      if (rfid === 1) {
        await SecurityLog.create({ 
          sensorArray: incomingState, 
          message: "Access Denied: Unrecognized RFID tag scanned.", 
          alertType: 'UNAUTHORIZED' 
        });
      }

      // 🟢 3. AUTHORIZED RFID LOGIC & DB SAVING
      if (rfid === 2) {
        await SecurityLog.create({ 
          sensorArray: incomingState, 
          message: "Access Granted: Authorized personnel entered.", 
          alertType: 'AUTHORIZED' 
        });
      }
    } catch (dbError) {
      console.error("Failed to save security log to MongoDB:", dbError);
    }

    currentSecurityState = incomingState;
  } else {
    process.stdout.write('.');
  }

  // Broadcast to frontend
  try {
    const io = getIO();
    io.emit('security:update', incomingState);
  } catch (error) {
    // Socket not initialized yet
  }

  res.status(200).json({ message: "Data received and processed" });
});

// ==========================================
// 📤 FETCH LATEST SECURITY LOGS FOR FRONTEND
// ==========================================
app.get('/api/security/logs', async (req, res) => {
  try {
    // Fetch the 5 most recent logs, sorted by newest first
    const logs = await SecurityLog.find().sort({ createdAt: -1 }).limit(5);
    res.status(200).json(logs);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch logs" });
  }
});

// ==========================================
// 🤖 GEMINI AI REPORT GENERATOR
// ==========================================
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.post('/api/reports/generate', async (req, res) => {
  try {
    const { bpm, spo2, temp, cardioStress, respiratory, stability } = req.body;

    const prompt = `
      You are an expert AI clinical assistant monitoring a patient. 
      Here are the 5-minute rolling averages: Heart Rate: ${bpm} bpm, SpO2: ${spo2}%, Temperature: ${temp}°C.
      Here are the AI-derived analytics: Cardio Stress Index: ${cardioStress}/100, Respiratory Quality: ${respiratory}, Systemic Stability: ${stability}%.
      
      Write a highly professional, 3-paragraph clinical summary assessing the patient's current status and providing immediate recommendations based on these exact vitals. Do not use markdown syntax like asterisks, write it in plain text formatted for a formal report.
    `;

    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const aiText = response.text();

    res.status(200).json({ summary: aiText });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "AI Generation failed" });
  }
});

// Health check
app.get("/", (req, res) => {
  res.send("Server is running");
});

// 🔥 SOCKET + SERVER
const server = http.createServer(app);
initSocket(server);

server.listen(port, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${port}`);
});