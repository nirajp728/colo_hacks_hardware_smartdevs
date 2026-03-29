import SensorData from '../model/Sensor.js'; 
import EncryptedSensor from '../model/EncryptedSensor.js';
import { decryptAES } from '../utils/aesCrypto.js'; 
import { getIO } from '../socket.js'; // 👈 IMPORTED SOCKET

// --- IN-MEMORY BUFFER ---
// Stores incoming data keyed by patientId
const dataBuffer = {};
const BATCH_SIZE = 50;

export const receiveSensorData = async (req, res) => {
  try {
    const { patientId, encryptedPayload } = req.body; 

    if (!patientId || !encryptedPayload) {
      return res.status(400).json({ success: false, error: "Missing required fields" });
    }

    const timestamp = new Date();

    // 1. Decrypt immediately for real-time validation and socket emission
    const decryptedArray = decryptAES(encryptedPayload);

    // ==========================================
    // 🔍 REAL-TIME TERMINAL LOGS (Every Second)
    // ==========================================
    console.log(`\n⏱️  Time: ${timestamp.toLocaleTimeString()}`);
    console.log(`🔒 Encrypted String: ${encryptedPayload}`);
    console.log(`🔓 Decrypted Array:  [${decryptedArray.join(', ')}]`);
    console.log(`📊 Buffer Status:    ${(dataBuffer[patientId]?.encryptedPayloads.length || 0) + 1} / ${BATCH_SIZE}`);
    console.log('-'.repeat(50));

    // 2. Destructure the array
    const [
      sleep, move, sit, fall, bpm, spo2, status, 
      alert, ecg, temp, hum, moist, EMERGENCY, 
      TEMP_ALERT, healthScore
    ] = decryptedArray;

    // Create the mapped object for the decrypted reading
    const mappedReading = {
      patientId,
      sleep, move, sit, fall, bpm, spo2, status, 
      alert, ecg, temp, hum, moist, EMERGENCY, 
      TEMP_ALERT, healthScore
    };

    // 🔥 3. EMIT TO SOCKET HERE (Real-time updates to React every second)
    try {
      const io = getIO();
      io.emit('sensor:data', mappedReading);
    } catch (socketErr) {
      console.error("Socket emit failed (is a client connected?):", socketErr.message);
    }

    // 4. Initialize the buffer for this patient if it doesn't exist
    if (!dataBuffer[patientId]) {
      dataBuffer[patientId] = {
        windowStart: timestamp,
        encryptedPayloads: [], 
        decryptedReadings: []  
      };
    }

    // 5. Push the new data into the buffer
    dataBuffer[patientId].encryptedPayloads.push({
      cipher: encryptedPayload,
      timestamp: timestamp
    });
    
    dataBuffer[patientId].decryptedReadings.push(mappedReading);

    // 6. Check if the buffer has reached the target size (50)
    if (dataBuffer[patientId].encryptedPayloads.length >= BATCH_SIZE) {
      
      const bufferToSave = dataBuffer[patientId];
      dataBuffer[patientId] = null; // Reset buffer immediately

      const windowEnd = timestamp;

      // 7. Bulk Insert to MongoDB
      Promise.all([
        EncryptedSensor.create({
          patientId,
          windowStart: bufferToSave.windowStart,
          windowEnd: windowEnd,
          payloads: bufferToSave.encryptedPayloads
        }),
        SensorData.insertMany(bufferToSave.decryptedReadings)
      ])
      .then(() => console.log(`\n✅ DATABASE SAVE: Successfully batched and saved ${BATCH_SIZE} readings for patient: ${patientId}\n`))
      .catch((err) => console.error("\n❌ Bulk Save Error:", err));
    }

    // 8. Send immediate success response back to ESP32
    res.status(201).json({ success: true, message: "Data received and buffered" });

  } catch (error) {
    console.error("\n❌ Controller Error:", error.message);
    res.status(500).json({ success: false, error: "Failed to process sensor data" });
  }
};