import app from './app.js';
import { connectDB } from './config/database.js';
import { ENV } from './config/env.js';

const startServer = async () => {
  await connectDB();

  app.listen(ENV.PORT, () => {
    console.log(`[ChemSepT Backend API] Server running on port ${ENV.PORT} in ${ENV.NODE_ENV} mode`);
    console.log(`API Base URL: http://localhost:${ENV.PORT}/api/v1`);
  });
};

startServer();

