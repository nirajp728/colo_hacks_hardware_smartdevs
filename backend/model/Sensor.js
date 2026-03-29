import mongoose from 'mongoose';

const sensorDataSchema = new mongoose.Schema({
  // Patient Reference
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient', // 👈 Updated to match your Patient model name
    required: true,
    index: true
  },

  // --- ACTIVITY FLAGS (0 = False, 1 = True) ---
  sleep: { type: Number, enum: [0, 1], default: 0 }, 
  move:  { type: Number, enum: [0, 1], default: 0 }, 
  sit:   { type: Number, enum: [0, 1], default: 0 }, 
  fall:  { type: Number, enum: [0, 1], default: 0 }, 

  // --- ANALOG VITALS ---
  bpm:   { type: Number, min: 0 },          
  spo2:  { type: Number, min: 0, max: 100 },
  ecg:   { type: Number, min: 0 },          

  // --- STATUS & ALERTS ---
  status: { type: Number, enum: [0, 1], default: 0 }, 
  alert:  { type: Number, enum: [0, 1, 2], default: 0 }, // 0=normal, 1=warn, 2=critical

  // --- ENVIRONMENTAL ANALOGS ---
  temp:  { type: Number },                   
  hum:   { type: Number, min: 0, max: 100 }, 
  moist: { type: Number, min: 0 },           

  // --- EMERGENCY FLAGS (0 = False, 1 = True) ---
  EMERGENCY:  { type: Number, enum: [0, 1], default: 0 }, 
  TEMP_ALERT: { type: Number, enum: [0, 1], default: 0 }, 

  // --- COMPUTED ---
  healthScore: { type: Number, min: 0, max: 100 } 

}, {
  timestamps: true 
});

const SensorData = mongoose.model('SensorData', sensorDataSchema);
export default SensorData;