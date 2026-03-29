import mongoose from "mongoose";

const PatientSchema = new mongoose.Schema({
  first_name: {
    type: String,
    required: true
  },

  last_name: {
    type: String,
    required: true
  },

  email: {
    type: String,
    required: true,
    unique: true
  },

  password: {
    type: String,
    required: true // hashed password
  },
  
}, {
  timestamps: true
});

export default mongoose.model("Patient", PatientSchema);
