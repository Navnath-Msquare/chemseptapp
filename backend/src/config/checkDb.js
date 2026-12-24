import mongoose from 'mongoose';
import { ENV } from './env.js';

async function checkCounts() {
  await mongoose.connect(ENV.MONGODB_URI);
  console.log('--- ChemSepT MongoDB Collections & Record Count ---');
  const collections = await mongoose.connection.db.listCollections().toArray();
  for (const c of collections) {
    const count = await mongoose.connection.db.collection(c.name).countDocuments();
    console.log(`${c.name.padEnd(25)} : ${count} records`);
  }
  console.log('----------------------------------------------------');
  await mongoose.disconnect();
}

checkCounts();

