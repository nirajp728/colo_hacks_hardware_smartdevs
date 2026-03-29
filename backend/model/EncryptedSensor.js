import mongoose from "mongoose";

const EncryptedSensorSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },

    windowStart: Date,
    windowEnd: Date,

    payloads: [
      {
        cipher: String,
        timestamp: Date
      }
    ]
  },
  { timestamps: true }
);

export default mongoose.model(
  "EncryptedSensor", EncryptedSensorSchema
);
