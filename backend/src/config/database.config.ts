import mongoose from "mongoose";
import { config } from "./app.config";

const connectDatabase = async () => {
  try {
    await mongoose.connect(config.MONGO_URI);
    console.log("✅ Connected to Mongo database");
  } catch (error: any) {
    console.error("❌ Error connecting to Mongo database:");
    console.error("Error details:", error.message);
    console.log("\n⚠️  Server will continue running, but database operations will fail.");
    console.log("Please check your MONGO_URI in the .env file and MongoDB Atlas settings.\n");
    // Don't exit - let the server run so we can debug
    // process.exit(1);
  }
};

export default connectDatabase;
