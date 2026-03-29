import Patient from "../model/Patient.js";

/**
 * GET /api/patients/:id
 * Get single patient by ID
 */
export const getPatientById = async (req, res) => {
  try {
    const patient = await Patient
      .findById(req.params.id)
      .select("-password");

    if (!patient) {
      return res.status(404).json({ message: "Patient not found" });
    }

    res.json(patient);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/patients
 * Get all patients
 */
export const getAllPatients = async (req, res) => {
  try {
    const patients = await Patient
      .find()
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({
      count: patients.length,
      patients
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
