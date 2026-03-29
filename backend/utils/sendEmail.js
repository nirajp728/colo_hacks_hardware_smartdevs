import nodemailer from "nodemailer";

export const sendEmail = async ({ to, subject, text, html, attachments = [] }) => {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    await transporter.sendMail({
      from: `"Smart Devs" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html,
      attachments // 🟢 ADDED: Nodemailer will process the attached PDF here
    });

    console.log("✅ Email sent to", to);
  } catch (err) {
    console.error("❌ Email send failed:", err.message);
  }
};