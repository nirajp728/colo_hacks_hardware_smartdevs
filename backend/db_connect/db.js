import mongoose from "mongoose";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_DB_URI, {
      autoIndex: true
    });

    console.log("✅ MongoDB Atlas connected");
  } catch (err) {
    console.error("❌ MongoDB Atlas connection error:", err.message);
    process.exit(1);
  }
};

export default connectDB;
