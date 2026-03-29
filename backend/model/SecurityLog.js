import mongoose from 'mongoose';

const securityLogSchema = new mongoose.Schema({
  sensorArray: { 
    type: [Number], 
    required: true // Expecting [RFID, IR] like [0, 1]
  }, 
  message: { 
    type: String, 
    required: true 
  },
  alertType: { 
    type: String, 
    required: true,
    enum: ['INTRUDER', 'UNAUTHORIZED', 'AUTHORIZED']
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

export default mongoose.model('SecurityLog', securityLogSchema);