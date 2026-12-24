import dns from 'node:dns';
import mongoose from 'mongoose';
import { ENV } from './env.js';

export const connectMongoWithSrvFallback = async (uri = ENV.MONGODB_URI) => {
  try {
    return await mongoose.connect(uri);
  } catch (error) {
    if (error?.message?.includes('querySrv') && uri.startsWith('mongodb+srv://')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      return await mongoose.connect(uri);
    }
    throw error;
  }
};

export const connectDB = async () => {
  try {
    const conn = await connectMongoWithSrvFallback(ENV.MONGODB_URI);
    console.log(`[ChemSepT Database] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[ChemSepT Database Error]: ${error.message}`);
    // Don't exit process in development to allow graceful fallback/mock or retries
    if (ENV.NODE_ENV === 'production') {
      process.exit(1);
    }
  }
};

