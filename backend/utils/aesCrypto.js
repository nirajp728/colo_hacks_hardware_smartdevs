import crypto from "crypto";

// 16 bytes = AES-128
const AES_KEY = Buffer.from("30313233343536373839414243444546", "hex");
const AES_IV = Buffer.alloc(16, 0); // ZERO IV (must match ESP32)

export function decryptAES(encryptedBase64) {
  try {
    const encryptedBuffer = Buffer.from(encryptedBase64, "base64");

    const decipher = crypto.createDecipheriv(
      "aes-128-cbc",
      AES_KEY,
      AES_IV
    );

    // 🚨 VERY IMPORTANT — ESP32 uses ZERO padding
    decipher.setAutoPadding(false);

    let decrypted = decipher.update(encryptedBuffer);
    decrypted = Buffer.concat([decrypted, decipher.final()]);

    // Remove zero padding
    const plaintext = decrypted.toString("utf8").replace(/\0+$/, "");

    return JSON.parse(plaintext);
  } catch (err) {
    console.error("❌ AES DECRYPT ERROR:", err.message);
    throw err;
  }
}
