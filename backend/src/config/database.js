import mongoose from 'mongoose';
import { ENV } from './env.js';

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(ENV.MONGODB_URI);
    console.log(`[ChemSepT Database] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[ChemSepT Database Error]: ${error.message}`);
    // Don't exit process in development to allow graceful fallback/mock or retries
    if (ENV.NODE_ENV === 'production') {
      process.exit(1);
    }
  }
};

