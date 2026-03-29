import express from "express";
import {
  getPatientById,
  getAllPatients
} from "../controller/patient.controller.js";

const router = express.Router();

// Get all patients
router.get("/", getAllPatients);

// Get patient by ID
router.get("/:id", getPatientById);

export default router;
