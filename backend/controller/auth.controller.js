import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Patient from "../model/Patient.js";
import { sendEmail } from "../utils/sendEmail.js";
import { sendWhatsApp } from "../utils/sendNotification.js"; // 👈 1. Import WhatsApp utility

const generateToken = (patient) => {
  return jwt.sign(
    {
      id: patient._id,
      email: patient.email
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d"
    }
  );
};

export const register = async (req, res) => {
  try {
    const { first_name, last_name, email, password } = req.body;

    // Check existing user
    const existingUser = await Patient.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create patient
    const patient = await Patient.create({
      first_name,
      last_name,
      email,
      password: hashedPassword
    });

    const token = generateToken(patient);

    /* =========================
       Notifications (NON-BLOCKING)
       ========================= */

    // Combine names for a friendly email greeting
    const fullName = `${first_name} ${last_name}`;
    const welcomeTextMsg = `Hi ${fullName}, your DBIT Security account has been created successfully. Welcome to Smart Devs!`;

    // Email Welcome
    sendEmail({
      to: email,
      subject: "Welcome to Smart Devs",
      text: welcomeTextMsg,
      html: `
        <h2>Welcome, ${fullName} 👋</h2>
        <p>Your account has been created successfully.</p>
        <p>You can now log in and start using the platform.</p>
      `
    });

    // 🟢 2. Send WhatsApp Welcome
    // NOTE: If you don't collect a phone number during registration, 
    // you might need to send this to a hardcoded admin number for now, 
    // or add 'phone' to your req.body and Patient schema!
    const ADMIN_PHONE = process.env.ADMIN_PHONE || "+911234567890"; // Fallback to your number
    sendWhatsApp(ADMIN_PHONE, welcomeTextMsg);

    return res.status(201).json({
      message: "Registered successfully",
      token,
      user: {
        id: patient._id,
        first_name: patient.first_name,
        last_name: patient.last_name,
        email: patient.email
      }
    });
  } catch (err) {
    console.error("Register Error:", err);
    return res.status(500).json({
      message: "Server error",
      error: err.message
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const patient = await Patient.findOne({ email });
    if (!patient) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, patient.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = generateToken(patient);
    const time = new Date().toLocaleString();

    /* =========================
       Notifications (NON-BLOCKING)
       ========================= */

    const loginTextMsg = `Security Alert: A new login to your DBIT account was detected at ${time}.`;

    // Email Login Alert
    sendEmail({
      to: patient.email,
      subject: "New Login Alert",
      text: loginTextMsg,
      html: `
        <h3>Login Alert 🔐</h3>
        <p>A new login to your account was detected.</p>
        <p><strong>Time:</strong> ${time}</p>
        <p>If this wasn’t you, please reset your password immediately.</p>
      `
    });

    // 🟢 3. Send WhatsApp Login Alert
    const ADMIN_PHONE = process.env.ADMIN_PHONE || "+911234567890";
    sendWhatsApp(ADMIN_PHONE, loginTextMsg);

    return res.json({
      message: "Login successful",
      token,
      user: {
        id: patient._id,
        first_name: patient.first_name,
        last_name: patient.last_name,
        email: patient.email
      }
    });
  } catch (err) {
    console.error("Login Error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};