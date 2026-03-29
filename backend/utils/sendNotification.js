import twilio from "twilio";

export const sendWhatsApp = async (to, message) => {
  try {
   
    const client = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );

    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
      throw new Error("Twilio credentials not loaded");
    }

    if (!to.startsWith("+")) {
      throw new Error("Phone number must be in E.164 format");
    }

    await client.messages.create({
      from: "whatsapp:+14155238886",
      to: `whatsapp:${to}`,
      body: message
    });

    console.log("✅ WhatsApp message sent to", to);
  } catch (err) {
    console.error("❌ WhatsApp send failed:", err.message);
  }
};